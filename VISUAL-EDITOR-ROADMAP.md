# Visual Website Editor — Completion Plan

## Implementation status — current branch

### Implemented
- Canonical version-1 nested page-document schema and strict Ruby validator with depth/node limits, unique IDs, allowlisted node/property types, safe URLs/CSS, variants, SEO metadata, and constrained layout dimensions.
- Recursive Jekyll renderer for nested layouts, shared components, dynamic posts/projects/labs/certificates collections, contact form/details, resume content, responsive overrides, hidden nodes, and global design tokens.
- Decap CMS multi-page document collection and custom editor widget with navigator, inspector, block library, nested drag/drop, duplicate/delete, undo/redo, hide/lock, style controls, and responsive overrides.
- Homepage, About, Skills, Learning, Blog, Projects, Labs, Certifications, Contact, and Resume migrated to canonical page documents. Dynamic records remain in their existing CMS/Jekyll collections.
- Actual-site iframe preview for supported document routes. Existing rendered elements can be selected; unsaved content, style, image, link, visibility, nesting, and order changes are overlaid in the preview. Preview changes do not modify the public site until the CMS entry is explicitly saved and published.
- Preview synchronization removes deleted nodes and resets preview styles to the original page styles before applying current unsaved values. Preview links and image paths are checked before being applied.
- Drag/drop now rejects invalid grid/column child types and ancestor-to-descendant moves. A Node-based interaction test suite is included in CI.
- Production Pages workflow now builds from the triggering revision, deploys only from `main`, and does not deploy pull-request builds. The obsolete `feature/visual-builder-prototype` checkout/copy step has been removed.
- CI validates schema/security, reusable components, canonical documents, CMS YAML, production deployment workflow YAML, editor JavaScript syntax, drag/drop interaction rules, and Jekyll build.

### Remaining before production release
- Integrated media-library picker/asset management in the visual editor; the existing Decap media folder remains configured.
- Global reusable style presets/classes with a dedicated management interface.
- Browser acceptance tests for same-origin iframe access, direct selection, selection sync, editing, responsive widths, drag/drop, undo/redo, and page-by-page rendering parity. The iframe preview is an actual site page with an overlay, but newly created/specialized/dynamic nodes are not yet guaranteed pixel-identical to the Jekyll renderer.
- End-to-end DecapBridge authentication, explicit Save, editorial draft creation, approval, GitHub merge, Pages deployment completion, and rollback have not been browser-verified.
- Deployment status and rollback UI.
- GitHub branch protection / ruleset and required-check enforcement have not been verified. The available GitHub integration cannot read the branch-protection endpoint, so this remains an owner-side repository setting to confirm.
- Security review of the full dependency chain and production permissions. No static editor can be called hack-proof.

### Current release state
- Latest CI run #303 passed on head `78f0df9ce88bf35acc07dd441d6f09378e172ac7`, including page/security validation, CMS/deployment YAML, JavaScript syntax, drag/drop interaction tests, and Jekyll build. This is not browser or publishing acceptance.
- Feature work remains on the stacked draft PRs #8–#11; no merge or production deployment has occurred.
- Passing CI is necessary but not sufficient. Do not mark this editor production-ready until the remaining browser, authentication, publishing, rollback, and repository-protection checks pass.

## Product target

Replace the browser-only GrapesJS prototype and the homepage-only schema widget with one maintainable, Git-backed visual editing system for the existing Jekyll website.

The editor must never publish arbitrary browser-generated HTML directly to production. The saved document is a validated page schema; Jekyll renders that schema into the public site. Decap CMS editorial workflow and GitHub pull requests remain the authenticated write and approval path.

## Architecture decisions

1. **Structured document model, not raw HTML as the source of truth.** Pages are represented as versioned YAML/JSON documents containing a tree of approved nodes, properties, styles, responsive overrides, and stable IDs.
2. **Shared renderer.** Jekyll renders the same schema used by the editor. The preview must use the same component definitions and style rules as the production renderer wherever possible.
3. **Controlled component registry.** Sections, containers, grids, columns, headings, text, images, buttons, lists, cards, and reusable components are allow-listed. No arbitrary script, event handler, iframe, embed, or raw HTML.
4. **Git-backed persistence.** Decap CMS/Git Gateway handles authentication and commits. Editorial workflow creates drafts/PRs. No GitHub token or write credential is shipped to the browser.
5. **Progressive migration.** Existing pages remain intact until each page has a schema conversion, rendering parity check, and successful build. Do not replace all pages in one risky migration.
6. **Security at build time.** Validate document version, IDs, node types, allowed properties, content lengths, URLs, image paths, style values, nesting depth, and node count. Fail the build on invalid documents.
7. **No Cloudflare dependency.** Keep GitHub Pages/Jekyll and the existing DecapBridge gateway.

## Required editor capabilities

### Canvas and structure
- Select individual elements directly on the canvas.
- Add elements from an approved block library.
- Drag/drop and reorder nodes; nest children in valid containers.
- Duplicate, delete, hide/show, lock/unlock, and rename nodes.
- Layers/navigator tree with selection synchronized to canvas.
- Multi-column, flex and grid containers with safe responsive controls.

### Inspector
- Content: text, links, image, alt text, list items, button labels.
- Layout: display, width, height, min/max sizes, alignment, gap, grid columns.
- Spacing: margin and padding per side and linked values.
- Typography: font family from approved stack, size, weight, line height, letter spacing, alignment, text transform.
- Appearance: foreground/background, gradients from constrained values, borders, radius, shadow presets, opacity.
- Effects: limited transforms and transitions from enumerated safe controls.
- Responsive overrides for desktop, tablet and mobile with inheritance indicators.

### Editing workflow
- Undo/redo with bounded history.
- Autosave draft state with clear saved/unsaved/error status.
- Preview at desktop/tablet/mobile widths.
- Git-backed draft save, explicit publish approval, deployment status, and rollback guidance.
- Reusable components with global edits reflected at every reference.
- Global design tokens and reusable style presets.

### Site coverage
- Homepage, About, Skills, Projects, Labs, Learning, Certifications, Resume, Contact, Blog landing and other existing static pages.
- Existing collection-driven pages (posts, projects, labs, certificates) retain their collection workflows and are not flattened into page-builder data.
- SEO title/description, canonical URL, social image, and page visibility remain editable through safe fields.

## Delivery phases

### Phase 0 — Existing stacked changes
- PR #8: nested item selection, reorder, duplicate/delete, undo/redo.
- PR #9: shared component library and validation.
- PR #10: edit shared component through its CMS entry.
- Required order: #8, then #9, then #10. These remain separate reviewable changes.

### Phase 1 — Canonical page document and renderer
- Define schema version and stable node IDs.
- Add shared component registry and renderer for a general nested node tree.
- Add strict validation and unit tests for nesting, node/property allow-lists, URLs, styles, and limits.
- Convert the homepage to the canonical schema only after rendering parity is demonstrated.

### Phase 2 — True canvas editor
- Replace the simplified preview with a canvas driven by the canonical document.
- Add approved block library, direct selection, nested drag/drop, and synchronized navigator.
- Add property inspector sections and responsive overrides.
- Keep editor and renderer definitions aligned.

### Phase 3 — Multi-page support
- Add page registry mapping existing routes to page documents.
- Migrate one low-risk page at a time with before/after output checks.
- Keep collection-driven pages on their existing CMS collections.
- Add page-level SEO and metadata controls.

### Phase 4 — Design system and reusable components
- Global tokens, reusable style presets, component library, reference tracking.
- Component edit workflow and clear warnings when shared changes affect multiple pages.

### Phase 5 — Publishing, recovery, and security hardening
- Verify DecapBridge authentication and GitHub PR permissions.
- Verify editorial save creates a draft branch/PR and approval publishes only after checks.
- Verify GitHub Pages deployment completion and rollback to prior commit.
- Configure and verify GitHub branch protection and least-privilege Actions permissions.
- Browser test desktop/tablet/mobile and authenticated CMS flows.

## Acceptance criteria

The editor is not considered complete until all of the following are true:

- A user can select a nested element on the canvas and edit its content and style.
- The navigator and canvas selection stay synchronized.
- Drag/drop respects valid parent/child relationships and persists order.
- Desktop/tablet/mobile values render correctly on the live site.
- Every supported page can be opened and edited without destroying existing content or SEO metadata.
- Reusable component edits update all references after rebuild.
- Invalid URLs, CSS, node types, nesting, and active content are rejected by automated validation.
- Draft saves go through DecapBridge and create an editorial draft; publishing requires an explicit approval step.
- CI passes and the GitHub Pages deployment succeeds before the new version is treated as live.
- A prior published version can be restored using Git history.
- No browser-side GitHub token, Cloudflare dependency, or raw untrusted HTML execution is introduced.

## Current known gaps

- The current GrapesJS page is localStorage/export-only and must not be presented as publish-capable.
- The current schema widget edits homepage sections, not arbitrary nested page elements.
- Its canvas preview is structural, not the exact production render.
- Only the homepage currently uses the page-builder renderer.
- DecapBridge login/save/publish and branch protection are not yet browser-verified.
- Automated Jekyll build success does not prove authenticated CMS behaviour or production deployment.

## Working rule

Do not merge stacked feature branches into `main` until their dependency order, automated checks, and browser acceptance checks have been completed. Do not claim a feature is complete based only on code or a passing build.
