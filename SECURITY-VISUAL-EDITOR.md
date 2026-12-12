# Visual editor security model

## Threat model

The visual editor is a privileged content-management surface. Treat page content, uploaded media, browser storage, and editor dependencies as untrusted. A successful compromise could alter public content, inject scripts into visitors' browsers, or publish malicious links.

No static-site editor can be made "hack-proof". These controls reduce risk and make unauthorized changes easier to detect and reverse.

## Controls for authenticated CMS writes

1. **No credentials in frontend code.** Never place a GitHub PAT, OAuth client secret, private key, or Actions secret in HTML, JavaScript, YAML, or browser storage.
2. **Use the CMS backend, not a second browser-side Git client.** The schema-backed visual widget runs inside Decap CMS and uses the existing authenticated Git Gateway session. The standalone GrapesJS page must not write directly to GitHub or attempt to reuse CMS credentials.
3. **Least privilege.** DecapBridge's GitHub token should be scoped to this repository only, with Contents read/write and Pull Requests read/write for editorial workflow. Never grant organization-wide or unrelated repository access.
4. **Draft-first publishing.** Save to a dedicated branch or draft commit. Publishing must be a separate explicit action, protected by GitHub branch rules and successful CI.
5. **Server-side validation.** Validate schema, allowed section types, URL schemes, media paths, CSS values, file size and content before any write. Reject unknown fields by default.
6. **HTML/CSS safety.** Do not permit script tags, event-handler attributes, javascript: URLs, arbitrary embeds, CSS url() imports, or untrusted raw HTML. If custom CSS is later supported, scope it to the selected component and validate it.
7. **XSS protection.** Render user text as text or sanitized Markdown. Never interpolate user content into script, style, or Liquid source.
8. **Dependency hygiene.** Pin editor libraries to reviewed versions, monitor advisories, and avoid loading unreviewed plugins from arbitrary CDNs.
9. **Audit and recovery.** Preserve Git commit history, record who published and when, and document rollback to a known-good commit.
10. **Rate and abuse controls.** Apply request limits and CSRF protections to any future write broker. Validate Origin and session state; do not rely on CORS as authentication.
11. **Build permissions.** Workflows use read-only repository permissions unless a job explicitly requires more. Never execute untrusted pull-request code with write secrets.
12. **Backups and review.** Keep the production branch protected, require checks before merge, and review changes to workflows, authentication, and editor security separately.

## Current implementation boundary

The obsolete admin GrapesJS editor page (`admin/visual-editor.html` and `admin/visual-editor.js`) has been removed. The separate `builder-prototype/` directory remains an isolated, disposable demonstration and is not linked to the CMS or production publishing. The schema-backed homepage visual builder is the supported editor: it runs as a Decap CMS custom widget and saves through the existing Git Gateway backend. Decap's editorial workflow is enabled so CMS saves create draft branches and pull requests rather than committing directly to `main`. The pull request must pass validation and be reviewed before merge. GitHub branch protection requiring the relevant checks has not yet been verified, and the DecapBridge token's Pull Requests permission has not yet been verified. Do not treat the workflow as production-ready until both are confirmed.


## Editorial workflow requirement

The CMS is configured to use Decap's editorial workflow so saves create GitHub draft branches and pull requests instead of committing directly to `main`. Publishing is a separate approval/merge action. This applies to every Decap CMS collection, not only the homepage visual builder.

The DecapBridge GitHub access token must include repository Contents read/write and Pull Requests read/write permissions for this workflow. The token must remain inside DecapBridge; it must never be copied into browser JavaScript, localStorage, or the repository. If the current DecapBridge token lacks Pull Requests permission, the owner must update its fine-grained repository permissions in the DecapBridge dashboard before the CMS can create or merge draft pull requests.

## Custom page builder data model

The Custom Pages collection stores a versioned JSON-compatible component tree in YAML front matter. It does not store arbitrary HTML, JavaScript, or CSS source. GrapesJS is loaded only inside the authenticated Decap CMS admin.

The renderer accepts a fixed list of HTML tags, attributes, and CSS properties. Text and attribute values are escaped by Liquid. URLs are limited to safe local paths, HTTPS, mailto, and telephone links. Inline event handlers, script-like elements, arbitrary embeds, unknown fields, and unsafe CSS declarations are rejected by `scripts/validate-builder-pages.rb` before deployment.

New pages are Jekyll collection documents in `_builder_pages/`, rendered with `_layouts/builder-page.html` and `_includes/builder-node.html`. Their public URLs use the `/:name.html` permalink pattern. The existing homepage visual editor and its data file remain separate and unchanged.

The GrapesJS editor currently supports adding and editing approved page elements, drag-and-drop ordering, responsive canvas widths, basic style editing, and undo/redo. Media upload from the editor is not implemented yet; image sources can be entered as safe URLs. Do not add arbitrary HTML import or raw HTML export without a separate security review and corresponding validator tests.
