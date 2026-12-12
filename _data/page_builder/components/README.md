# Global reusable component library

Reusable components are stored as one YAML file per component in this folder. The filename (without `.yml`) is the component ID used by a page-builder section.

Supported types in this first iteration:
- `text`: heading, description and plain-text body
- `cta`: heading, description and optional button
- `feature_card`: icon, heading and description

To reuse one, add a **Reusable component** section in the visual page builder and enter the component file slug as its Component ID. Editing the library file updates every page that references that ID when the site is rebuilt.

Do not put HTML, JavaScript, CSS, or untrusted embed code in component content. Text is rendered escaped; this first version intentionally does not support arbitrary HTML or custom CSS inside shared components.
