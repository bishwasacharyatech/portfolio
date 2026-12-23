# Bishwas Acharya — Portfolio

Personal portfolio built with Jekyll and hosted on GitHub Pages.

## Local development

1. Install Ruby and Bundler.
2. Run `bundle install` if a Gemfile is present.
3. Run `bundle exec jekyll serve`.
4. Open the local URL printed by Jekyll.

## Content

This is a static Jekyll site. There is no CMS, admin dashboard, page builder, or server-side content editor.
Public page copy is stored in `_data/portfolio_content.yml`; projects, labs, certificates, and articles are maintained as Markdown files in their respective folders.

## Main folders

- `_posts/` — blog articles
- `_projects/` — project entries
- `_labs/` — lab and learning entries
- `_certificates/` — certificate records
- `_data/` — source-controlled static page content
- `_includes/` — shared page templates
- `assets/` — styles, scripts, images, and documents
- `scripts/` — homepage data validation and tests

## Deployment

Pushing to `main` runs the validation/build workflow and deploys the site to GitHub Pages. Pull requests targeting `main` run the build check.
