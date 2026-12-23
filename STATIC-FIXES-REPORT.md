# Static portfolio repair report

This package is a repaired working copy of the supplied portfolio archive. It does not deploy or modify the live website.

## Changes made

- Added Jekyll front matter to `index.html`, allowing Jekyll/Liquid to render the homepage.
- Removed the old `site.data.page_builder` conditional and the missing `page-builder.html` include reference.
- Replaced the missing CMS data dependency with source-controlled static Jekyll data in `_data/portfolio_content.yml`.
- Restored page copy for the homepage, About, Contact, Learning, Resume, Skills, Projects, Labs, and Certifications pages.
- Switched page title and description tags to each page's Jekyll front matter.
- Preserved the existing page layouts, CSS design, JavaScript interactions, images, PDFs, Markdown projects, labs, certificates, and blog posts.
- Removed the CMS-only `assets/cms-extras.css` file and moved its certificate-thumbnail styling into `assets/style.css`.
- Updated canonical URLs, social metadata, post-layout links, article images, sitemap, and robots.txt for the current GitHub Pages project URL:
  `https://bishwasacharyatech.github.io/portfolio/`
- Kept `b.html` deleted, as requested.

## Important

`_data/portfolio_content.yml` is ordinary static Jekyll data stored in the repository. It is not a CMS, admin dashboard, page builder, database, or browser-based editor.

The historical blog post about Decap CMS is retained as published content. It does not activate or install CMS functionality.

## Local verification

The package was checked for:
- YAML parse validity of the new static content file.
- Missing CMS/page-builder template references.
- Balanced Liquid control blocks in the included HTML, Markdown, and XML templates.
- Referenced local certificate thumbnails and PDF files.
- Direct local HTML asset references.

A full Jekyll build was not run in this environment because the Jekyll executable and Bundler are not installed here. Run the build locally before deployment:

```powershell
cd "D:\Mr Shadow Tech\portfolio"
bundle exec jekyll build
```

If you do not have a Gemfile/Bundler setup, use the GitHub Pages build workflow or install the matching GitHub Pages Jekyll environment before publishing.

## Apply safely

1. Keep your existing backup: `D:\portfolio-backup-20261223-235742`.
2. Extract this ZIP over a separate test copy first, not over the live site.
3. Review `git diff` and build the site.
4. Open the generated `_site` locally and test all pages, mobile navigation, theme toggle, images, certificate PDFs, and resume PDF.
5. Do not push to `main` until you have reviewed and approved the result.
