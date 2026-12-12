const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
  const pageErrors = [];

  // Keep the smoke test isolated from external CMS and authentication services.
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.hostname !== "127.0.0.1") return route.abort();
    return route.continue();
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));

  try {
    const adminResponse = await page.goto("http://127.0.0.1:4173/admin/", {
      waitUntil: "domcontentloaded",
    });
    assert.equal(adminResponse.status(), 200, "The /admin/ page must load");
    assert.match(await page.title(), /Admin Portal/i);

    const builderLink = page.locator('a[href="./#/edit/page_builder/home"]');
    await builderLink.waitFor({ state: "visible" });
    assert.match(await builderLink.innerText(), /Open Visual Page Builder/i);

    const configResponse = await page.request.get(
      "http://127.0.0.1:4173/admin/config.yml"
    );
    assert.equal(configResponse.status(), 200, "The Decap CMS configuration must be served");
    const config = await configResponse.text();
    assert.match(config, /backend:\s*\n\s+name:\s*["']?git-gateway/i);
    assert.match(config, /publish_mode:\s*editorial_workflow/);
    assert.match(config, /name:\s*["']reusable_components["']/);
    assert.match(config, /folder:\s*["']_data\/page_builder\/components["']/);
    assert.match(config, /name:\s*["']page_builder["']/);
    assert.match(config, /file:\s*["']_data\/page_builder\/home\.yml["']/);
    assert.match(config, /widget:\s*["']visual_page_builder["']/);
    assert.match(config, /widget:\s*["']visual_design_tokens["']/);

    const builderScript = await page.request.get(
      "http://127.0.0.1:4173/admin/visual-builder.js"
    );
    assert.equal(builderScript.status(), 200, "The visual builder script must be served");
    const builderSource = await builderScript.text();
    assert.match(builderSource, /registerWidget\(['"]visual_page_builder['"]/);
    assert.match(builderSource, /registerWidget\(['"]visual_design_tokens['"]/);

    const cmsCustomScript = await page.request.get(
      "http://127.0.0.1:4173/admin/cms-custom.js"
    );
    assert.equal(cmsCustomScript.status(), 200, "The CMS custom script must be served");

    const indexResponse = await page.request.get(
      "http://127.0.0.1:4173/assets/data/reusable-components.json"
    );
    assert.equal(indexResponse.status(), 200, "The generated component index must load");
    const index = await indexResponse.json();
    assert.ok(Array.isArray(index.components), "The index must contain a components array");
    assert.ok(
      index.components.some((component) => component.id === "contact-panel"),
      "The generated index must include the sample contact-panel component"
    );

    for (const viewport of [
      { width: 1365, height: 900 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport);
      const box = await builderLink.boundingBox();
      assert.ok(box, "The visual builder link must remain visible");
      assert.ok(box.x >= 0 && box.y >= 0, "The visual builder link must not be off-screen");
      assert.ok(
        box.x + box.width <= viewport.width && box.y + box.height <= viewport.height,
        "The visual builder link must fit within the viewport"
      );
    }

    assert.deepEqual(pageErrors, [], "The admin page must not throw browser JavaScript errors");
    console.log("PASS: admin page, CMS collection contract, visual builder widget registration, component index, and responsive entry link.");
    console.log("LIMIT: authenticated DecapBridge editing, saving, and publishing are not tested.");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
