# Website Builder Architecture

Status: Proposed
Date: 2026-12-12
Repository: bishwasacharyatech/portfolio

## Goal

Replace the current Jekyll + Decap CMS editing architecture with a maintainable visual website-building platform for the Bishwas Acharya portfolio. The target combines:

- Elementor-style component and widget editing.
- Webflow-style layout and CSS control.
- Multi-page editing, responsive design, reusable components, global design tokens, media management, undo/redo, preview, and publishing.
- Static, fast, SEO-friendly public pages.
- Owner-only editing and publishing.

This is a phased migration. The current public website must remain deployable until the replacement passes parity and publishing checks.

## Repository findings

The current `main` branch is a Jekyll static site:

- Public pages are root-level HTML files rendered by Liquid.
- Shared styling and browser behavior live in `assets/style.css` and `assets/app.js`.
- Content is split across `_data/cms_pages/*.yml`, Jekyll collections, and Markdown files.
- The current admin is Decap CMS at `admin/`, configured with Git Gateway.
- `admin/visual-builder.js` edits a fixed list of homepage section types; it is not a free-form element editor.
- GitHub Actions currently builds and deploys Jekyll to GitHub Pages.
- The repository has no React/Vite/Node editor application yet.

Important existing content to preserve: blog posts, projects, labs, certificates, page copy, SEO metadata, profile assets, resume, and custom domain configuration.

## Proposed architecture

### Public website and build system

- Astro for static site generation.
- React for interactive components and the editor application.
- TypeScript for the editor, content contracts, and server functions.
- Tailwind CSS or scoped CSS modules for application UI; public-site design tokens remain explicit CSS variables.
- Keep the public site statically generated for SEO, performance, and low hosting cost.

### Visual editing engine

Prototype GrapesJS as the first editing-engine candidate because its capabilities align with the requested combined experience: block-based components, nested layers, drag/drop, style controls, device modes, asset management, and undo/redo.

Do not expose arbitrary script execution. Register a controlled component/block library for semantic portfolio elements and restrict unsafe HTML, JavaScript, and CSS features.

Keep the editor integration behind an adapter so the engine can be replaced if the prototype cannot meet requirements.

### Canonical page document

- Store each page as a versioned editor project document (JSON) with stable node/component IDs.
- Store generated, sanitized HTML and CSS as build artifacts or derived fields; do not treat generated HTML as the only editable source.
- Define a versioned schema and migrations before converting existing page content.
- Support global tokens, reusable symbols/components, page metadata, breakpoints, and per-breakpoint styles.
- Validate documents during save and build.

### Backend, authentication, and persistence

Proposed low-cost deployment target: Cloudflare Pages/Functions with D1 for sessions/metadata and R2 for uploaded media, subject to a free-tier and operational proof-of-concept.

- Protect the editor and API with owner-only authentication (Cloudflare Access is the initial candidate).
- Use a GitHub App with least-privilege repository Contents access for commits. Keep its private key and installation credentials server-side as platform secrets; never put repository write tokens in browser code.
- Store page documents and content changes in Git so changes are reviewable and versioned.
- Store uploaded media in R2 or the repository, selected after testing file size, backup, and portability requirements.
- Do not add analytics or visitor tracking by default.

Cloudflare is a proposed target, not yet provisioned. Confirm DNS, account access, deployment limits, and actual free-tier requirements before migration.

### Publishing pipeline

1. Editor validates the page document.
2. Backend writes the document and required media references to a dedicated content branch or draft commit.
3. Preview build renders the exact public-site components.
4. Owner reviews the preview.
5. Publish creates/merges the production commit.
6. CI builds Astro and deploys the static site.
7. Build failures leave the last successful public deployment intact.

The editor preview and public renderer must share the same component definitions and design tokens. A separate approximate mock preview is not acceptable.

## Architecture boundaries

- The editor is an application, not a set of Decap custom widgets.
- The public website is a renderer of validated page documents and content collections.
- The API is the only place allowed to write to GitHub or issue media upload credentials.
- The Git repository remains the source of truth for page documents and code.
- The system must support export/backup of page documents and media independently of the hosting provider.

## Migration plan

### Phase 0 — Architecture proof and safeguards

- Record the architecture decision.
- Create an isolated feature branch.
- Prototype the visual engine with one sample page and test components.
- Verify project serialization, reload, responsive styles, HTML/CSS export, sanitization, and public rendering.
- Confirm hosting, authentication, GitHub App, and media-storage feasibility.
- No production pages or existing CMS files are removed in this phase.

### Phase 1 — New application foundation

- Add Astro + React + TypeScript build setup.
- Add shared design tokens and public-site shell.
- Add the editor route and isolated application layout.
- Add page-document schema, validation, fixtures, and versioning.
- Add CI checks without changing the production deployment.

### Phase 2 — First real editor vertical slice

- Build a single-page editor with element/block insertion, layer tree, selection, drag/drop, property inspector, responsive preview, undo/redo, and autosave.
- Add controlled components: section, container, grid/flex, heading, rich text, image, button, and spacer.
- Save and reload a draft document through the backend.
- Render the same document in a preview route and in the public-site renderer.

### Phase 3 — Secure publishing and media

- Implement owner-only authentication and server-side GitHub App integration.
- Implement draft commits, preview builds, publish, rollback, and audit events.
- Implement media uploads, metadata, alt text, and asset replacement.
- Add conflict handling so concurrent edits do not silently overwrite each other.

### Phase 4 — Full builder capabilities

- Add responsive overrides for desktop/tablet/mobile.
- Add flexbox, grid, spacing, sizing, positioning, typography, borders, shadows, backgrounds, and states.
- Add reusable components, global tokens, page templates, headers/footers, and navigation.
- Add multi-page management, duplication, copy/paste, keyboard shortcuts, and revision history.

### Phase 5 — Content migration and cutover

- Convert existing static pages and YAML data to the new schema.
- Preserve blog posts, projects, labs, certificates, resume, SEO metadata, canonical URLs, redirects, sitemap, robots rules, and media paths.
- Compare old and new pages for content, accessibility, responsive behavior, metadata, and visual parity.
- Run the new site on a preview domain before switching the custom domain.
- Keep a rollback path to the last working deployment.
- Remove Decap CMS and Jekyll only after the replacement is verified and the owner approves cutover.

## Acceptance criteria

The replacement is not considered complete until:

- A page can be created and edited with nested elements, not just predefined sections.
- Elements can be inserted, selected, reordered, duplicated, and deleted.
- The style inspector exposes real layout and typography controls.
- Desktop, tablet, and mobile styles can be edited independently.
- Preview output matches the published output.
- Documents survive save, reload, and browser restart.
- Undo/redo and revision recovery work.
- Media uploads are secure and produce usable public URLs.
- Publish is authenticated, reviewable, and reversible.
- All existing public URLs and SEO-critical metadata are preserved or redirected.
- CI builds and deploys without manual local steps.

## Risks and decisions still requiring proof

1. GrapesJS project JSON and generated output must be tested against the desired React/Astro renderer before adopting it permanently.
2. A static host alone cannot securely hold GitHub write credentials; a server-side API is mandatory.
3. Cloudflare account/DNS access and free-tier quotas are not yet verified.
4. Existing pages use hand-authored markup and CSS. Automated conversion will not preserve every visual detail; page-by-page validation is required.
5. A full Elementor/Webflow feature set is a substantial product. Deliver a reliable vertical slice first; do not promise a clone in one release.

## First implementation task

Build a disposable prototype on the feature branch, not on the production homepage:

- One page with a hero, two-column section, text, image, and button.
- Add/remove/reorder/select components.
- Edit text, colors, spacing, width, typography, flex/grid, and breakpoints.
- Save/reload the engine project document.
- Export/render the result through the proposed Astro public renderer.
- Compare output and decide whether GrapesJS is fit for purpose.

No destructive migration is authorized by this architecture document.
