# Visual Website Editor — Completion Plan

## Implementation status — current branch

### Implemented on the feature branch
- Canonical version-1 nested page document schema and a strict build-time validator.
- Recursive Jekyll node renderer for sections, containers, grids, columns, cards, headings, text, images, buttons, spacers, dividers, lists, and shared components.
- Per-node tablet/mobile style overrides and global design-token fields.
- A Decap CMS collection for multiple page-document YAML files.
- A custom nested editor widget with navigator, selectable canvas, content/style inspector, block insertion, drag/drop, duplicate/delete, undo/redo, and viewport-width switching.
- CI syntax checks for the new editor script and schema tests for global tokens, headings, columns, and spacer dimensions.

### Not yet complete or verified
- The new page-document collection is not yet wired into the existing public routes. Existing static pages still use their current HTML/Liquid output.
- The editor canvas is a structural editing preview, not yet a pixel-identical render of the Jekyll page.
- Responsive preview uses viewport widths and per-node overrides, but still needs full cross-device parity testing.
- Advanced controls still missing: complete flex/grid inspector, per-side spacing controls, transforms/effects presets, hide/lock, global reusable style presets, and full component-reference impact warnings.
- No existing page has been migrated yet; homepage parity must be proven before replacing its current renderer.
- DecapBridge authentication, actual save/branch/PR creation, publish approval, deployment status, and rollback have not been browser-verified.
- No production deployment or main-branch change has been made.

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
