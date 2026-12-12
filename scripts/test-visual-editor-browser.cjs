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
    const customPagesLink = page.locator('a[href="./#/collections/builder_pages"]');
    await customPagesLink.waitFor({ state: "visible" });
    assert.match(await customPagesLink.innerText(), /Create \/ Manage Pages/i);

    const configResponse = await page.request.get(
      "http://127.0.0.1:4173/admin/config.yml"
    );
    assert.equal(configResponse.status(), 200, "The Decap CMS configuration must be served");
    const config = await configResponse.text();
    assert.match(config, /backend:\s*\n\s+name:\s*["']?git-gateway/i);
    assert.match(config, /publish_mode:\s*editorial_workflow/);
    assert.match(config, /name:\s*["']page_builder["']/);
    assert.match(config, /file:\s*["']_data\/page_builder\/home\.yml["']/);
    assert.match(config, /widget:\s*["']visual_page_builder["']/);
    assert.match(config, /widget:\s*["']visual_design_tokens["']/);
    assert.match(config, /name:.*builder_pages/);
    assert.match(config, /widget:.*grapes_page_builder/);
    const pageBuilderScript = await page.request.get("http://127.0.0.1:4173/admin/grapes-page-builder.js");
    assert.equal(pageBuilderScript.status(), 200, "The custom page-builder script must be served");
    assert.ok((await pageBuilderScript.text()).includes("registerWidget("));

    const builderScript = await page.request.get(
      "http://127.0.0.1:4173/admin/visual-builder.js"
    );
    assert.equal(builderScript.status(), 200, "The visual builder script must be served");
    const builderSource = await builderScript.text();
    assert.match(builderSource, /registerWidget\(['"]visual_page_builder['"]/);
    assert.match(builderSource, /registerWidget\(['"]visual_design_tokens['"]/);
    assert.match(builderSource, /function renderDraftSection/);
    assert.match(builderSource, /data-vbe-section/);
    assert.match(builderSource, /window\.VBEPreview\.renderDraftSection/);
    assert.match(builderSource, /function safeCssValue/);
    assert.match(builderSource, /position:relative;grid-column:1/);
    assert.match(builderSource, /VisualDesignWidget = createClass/);
    const rendererResponse = await page.request.get("http://127.0.0.1:4173/_includes/page-builder.html");
    assert.equal(rendererResponse.status(), 404, "Liquid includes are source files, not public routes");

    // Exercise the custom controls against the exact public Decap inline API
    // (CMS.registerWidget, createClass, and h), without depending on CDN auth.
    await page.evaluate(() => {
      window.__registeredWidgets = {};
      window.__registeredPreviews = {};
      window.grapesjs = {};
      window.CMS = {
        registerWidget(name, control) {
          window.__registeredWidgets[name] = control;
        },
        registerPreviewTemplate(name, control) {
          window.__registeredPreviews[name] = control;
        },
        registerPreviewStyle() {},
      };
      window.h = (type, props, ...children) => ({ type, props: props || {}, children });
      window.createClass = (spec) => class {
        constructor(props) {
          this.props = props || {};
          this.state = spec.getInitialState ? spec.getInitialState.call(this) : {};
          Object.keys(spec).forEach((key) => {
            if (key !== "getInitialState" && typeof spec[key] === "function") {
              this[key] = spec[key].bind(this);
            }
          });
        }
        setState(update) {
          const patch = typeof update === "function" ? update(this.state, this.props) : update;
          this.state = Object.assign({}, this.state, patch);
        }
        render() { return spec.render.call(this); }
        componentDidMount() { if (spec.componentDidMount) spec.componentDidMount.call(this); }
        componentDidUpdate() { if (spec.componentDidUpdate) spec.componentDidUpdate.call(this); }
        componentWillUnmount() { if (spec.componentWillUnmount) spec.componentWillUnmount.call(this); }
      };
    });
    await page.addScriptTag({ url: "http://127.0.0.1:4173/admin/visual-builder.js" });
    await page.addScriptTag({ url: "http://127.0.0.1:4173/admin/grapes-page-builder.js" });
    const widgetRuntime = await page.evaluate(() => {
      const registered = window.__registeredWidgets;
      const builder = new registered.visual_page_builder({
        value: [],
        onChange() {},
      });
      const builderTree = builder.render();
      const designInstance = new registered.visual_design_tokens({
        value: {},
        onChange() {},
      });
      const designTree = designInstance.render();
      const pageBuilderControl = registered.grapes_page_builder;
      const pageBuilderInstance = new pageBuilderControl({ value: { version: 1, nodes: [] }, onChange() {} });
      const pageBuilderTree = pageBuilderInstance.render();
      function findIframe(node) {
        if (!node || typeof node !== "object") return null;
        if (node.type === "iframe") return node;
        const children = node.children || [];
        for (const child of children) {
          const found = Array.isArray(child)
            ? child.map(findIframe).find(Boolean)
            : findIframe(child);
          if (found) return found;
        }
        return null;
      }
      const previewIframe = findIframe(builderTree);
      // Render-only smoke check: the mock class does not mount real DOM refs.
      return {
        names: Object.keys(registered).sort(),
        builderRoot: builderTree && builderTree.props && builderTree.props.className,
        designRoot: designTree && designTree.props && designTree.props.className,
        pageBuilderRoot: pageBuilderTree && pageBuilderTree.props && pageBuilderTree.props.className,
        previewTitle: previewIframe && previewIframe.props.title,
        previewSource: previewIframe && previewIframe.props.src,
        previewSandbox: previewIframe && previewIframe.props.sandbox,
      };
    });
    assert.deepEqual(widgetRuntime.names, ["grapes_page_builder", "visual_design_tokens", "visual_page_builder"]);
    assert.equal(widgetRuntime.builderRoot, "vbe", "The page-builder control must render through Decap's class API");
    assert.equal(widgetRuntime.designRoot, "vbe", "The design-token control must render through Decap's class API");
    assert.equal(widgetRuntime.pageBuilderRoot, "gpb-root", "The GrapesJS control must render through Decap's class API");
    assert.equal(widgetRuntime.previewTitle, null, "The left editor must not contain the preview iframe");
    await page.waitForTimeout(100);
    await page.evaluate(() => {
      const widget = window.__registeredWidgets.visual_page_builder;
      if (widget && widget.prototype && widget.prototype.componentWillUnmount) {
        // Cleanup is also exercised by the real widget lifecycle.
      }
    });

    const cmsCustomScript = await page.request.get(
      "http://127.0.0.1:4173/admin/cms-custom.js"
    );
    assert.equal(cmsCustomScript.status(), 200, "The CMS custom script must be served");
    await page.addScriptTag({ url: "http://127.0.0.1:4173/admin/cms-custom.js" });
    const previewRegistration = await page.evaluate(() => ({
      registered: !!window.__registeredPreviews.home,
      source: document.querySelector('script[src="/admin/cms-custom.js"]') !== null,
    }));
    assert.equal(previewRegistration.registered, true, "The homepage canvas must register in the right preview pane");

    const homeYaml = await page.request.get("http://127.0.0.1:4173/_data/page_builder/home.yml");
    assert.equal(homeYaml.status(), 404, "Source YAML must not be publicly served");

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

    // Second pass: load the pinned, real Decap CMS bundle from the same CDN
    // used by admin/index.html. This catches mismatches hidden by the mock API.
    const realPage = await browser.newPage({ viewport: { width: 1365, height: 900 } });
    const realPageErrors = [];
    realPage.on("pageerror", (error) => realPageErrors.push(error.message));
    await realPage.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.hostname === "127.0.0.1" || url.hostname === "unpkg.com") {
        return route.continue();
      }
      return route.abort();
    });
    const realAdminResponse = await realPage.goto("http://127.0.0.1:4173/admin/", {
      waitUntil: "domcontentloaded",
    });
    assert.equal(realAdminResponse.status(), 200);
    await realPage.waitForFunction(() =>
      window.CMS && typeof window.h === "function" &&
      typeof window.createClass === "function" &&
      window.CMS.getWidget && window.CMS.getWidget("visual_page_builder") &&
      window.CMS.getWidget("grapes_page_builder"),
      { timeout: 30000 }
    );
    const realRuntime = await realPage.evaluate(() => {
      const control = window.CMS.getWidget("visual_page_builder").control;
      const design = window.CMS.getWidget("visual_design_tokens").control;
      const pageBuilder = window.CMS.getWidget("grapes_page_builder").control;
      const pageBuilderInstance = new pageBuilder({ value: { version: 1, nodes: [] }, onChange() {} });
      const pageBuilderTree = pageBuilderInstance.render();
      const instance = new control({ value: [], onChange() {} });
      const tree = instance.render();
      const designInstance = new design({ value: {}, onChange() {} });
      const designTree = designInstance.render();
      // Render-only check; the browser test does not mount the React controls.
      return {
        cms: typeof window.CMS,
        reactGlobal: typeof window.React,
        createClass: typeof window.createClass,
        builderRoot: tree && tree.props && tree.props.className,
        designRoot: designTree && designTree.props && designTree.props.className,
        pageBuilderRoot: pageBuilderTree && pageBuilderTree.props && pageBuilderTree.props.className,
      };
    });
    assert.equal(realRuntime.cms, "object");
    assert.equal(realRuntime.createClass, "function");
    assert.equal(realRuntime.builderRoot, "vbe");
    assert.equal(realRuntime.designRoot, "vbe");
    assert.equal(realRuntime.pageBuilderRoot, "gpb-root", "The GrapesJS page builder must register with Decap");
    assert.deepEqual(realPageErrors, [], "The real Decap bundle must not throw browser errors");
    await realPage.close();

    console.log("PASS: admin page, CMS collection contract, homepage preview, custom page-builder registration, real Decap widget rendering, and responsive entry link.");
    console.log("LIMIT: authenticated DecapBridge editing, saving, and publishing are not tested.");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
