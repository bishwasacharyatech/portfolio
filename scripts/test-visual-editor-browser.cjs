const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
  const pageErrors = [];

  // The CMS authentication/CDN services are deliberately excluded: this is an
  // unauthenticated, non-publishing smoke test of the locally built site.
  await page.route(/^https?:\\/\\/(?!127\\.0\\.0\\.1)/, (route) => route.abort());
  page.on("pageerror", (error) => pageErrors.push(error.message));

  try {
    const adminResponse = await page.goto("http://127.0.0.1:4173/admin/", {
      waitUntil: "domcontentloaded",
    });
    assert.equal(adminResponse.status(), 200, "The /admin/ page must load");

    assert.match(await page.title(), /Admin Portal/i, "The admin page title should be present");

    const builderLink = page.getByRole("link", { name: /Open Visual Page Builder/i });
    await builderLink.waitFor({ state: "visible" });
    assert.equal(await builderLink.getAttribute("href"), "./#/edit/page_builder/home");

    const builderScript = await page.request.get(
      "http://127.0.0.1:4173/admin/visual-builder.js"
    );
    assert.equal(builderScript.status(), 200, "The visual builder script must be served");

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
    console.log("PASS: admin page, visual builder asset, generated component index, and responsive entry link.");
    console.log("LIMIT: authenticated DecapBridge editing, saving, and publishing are not tested.");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
