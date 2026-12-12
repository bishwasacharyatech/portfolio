# Visual Website Editor — Completion Plan

## Implementation status — current branch

### Implemented
- Canonical version-1 nested page-document schema and strict Ruby validator with node/depth limits, unique IDs, allowlisted node/property types, safe URLs/CSS, variants, SEO metadata, and constrained layout dimensions.
- Recursive Jekyll renderer for sections, containers, grids, columns, cards, headings, text, images, buttons, spacers, dividers, lists, shared components, and dynamic posts/projects/labs/certificates collection blocks.
- Responsive per-node tablet/mobile overrides, hidden nodes, global design tokens, and SEO title/description/canonical/social-image/robots metadata.
- Decap CMS collection for multiple page documents.
- Custom visual editor widget with navigator, selectable canvas, inspector, block library, drag/drop nesting/reordering, duplicate/delete, undo/redo, hide/lock, style variants, spacing/effects controls, collection settings, and viewport switching.
- About, Skills, Learning, Blog, and Certifications pages migrated to canonical documents; Blog posts and certificate entries continue to pull from their Jekyll collections.
- Latest validated CI run passes schema/security tests, CMS YAML, JavaScript syntax checks, and Jekyll build.

### Remaining
- Homepage and other static pages still need migration. Projects, Labs, Certifications and post entries must retain their collection-driven source data.
- Canvas remains structural and is not yet a pixel-identical live Jekyll preview.
- Global reusable style presets/classes, media upload/library, component dependency warnings, and complete responsive parity remain.
- DecapBridge save/publish workflow and deployment/rollback status are not browser-verified.
- Branch protection/deployment gating has not been verified; CI checks alone do not prevent an unvalidated commit from deploying.
- No production deployment or main-branch change has occurred.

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
