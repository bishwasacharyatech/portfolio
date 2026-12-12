# Visual editor security model

## Threat model

The visual editor is a privileged content-management surface. Treat page content, uploaded media, browser storage, and editor dependencies as untrusted. A successful compromise could alter public content, inject scripts into visitors' browsers, or publish malicious links.

No static-site editor can be made "hack-proof". These controls reduce risk and make unauthorized changes easier to detect and reverse.

## Required controls before GitHub write access is enabled

1. **No credentials in frontend code.** Never place a GitHub PAT, OAuth client secret, private key, or Actions secret in HTML, JavaScript, YAML, or browser storage.
2. **Reuse the existing Git Gateway only after verifying its authentication and write API.** Require an authenticated user session; do not trust a UI-only login flag.
3. **Least privilege.** The publishing identity should write only the required repository and paths. Never grant organization-wide or unrelated repository access.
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

The current GrapesJS page is a browser-only prototype. It has no server-side GitHub write path and does not publish. Local drafts are not an authenticated or secure publishing mechanism. The validation workflow in this change protects the structured homepage data; it does not by itself secure an eventual GitHub integration.


## Editorial workflow requirement

The CMS is configured to use Decap's editorial workflow so saves create GitHub draft branches and pull requests instead of committing directly to `main`. Publishing is a separate approval/merge action. This applies to every Decap CMS collection, not only the homepage visual builder.

The DecapBridge GitHub access token must include repository Contents read/write and Pull Requests read/write permissions for this workflow. The token must remain inside DecapBridge; it must never be copied into browser JavaScript, localStorage, or the repository. If the current DecapBridge token lacks Pull Requests permission, the owner must update its fine-grained repository permissions in the DecapBridge dashboard before the CMS can create or merge draft pull requests.
