---
layout: post
title: Setting Up Decap CMS on My Jekyll Portfolio
date: 2026-12-09T08:53:00.000+05:45
category: hero
read_time: 4 min read
description: How I connected DecapBridge and Jekyll so I can write and publish
  blog posts directly from my browser.
---
Static sites built with Jekyll and hosted on GitHub Pages are fast, free, and secure—but writing raw Markdown files in VS Code, committing via Git, and pushing every single time adds friction when I just want to document a new lab or troubleshooting note.

To make publishing easier without giving up version control, I integrated \*\*Decap CMS\*\* with \*\*DecapBridge\*\* on my portfolio (\`bishwasacharya.com.np\`).

\## Why Add a CMS to a Static Portfolio?

Keeping everything in Git gives me a full history of my site and zero database maintenance. Pairing Jekyll with a Git-based CMS keeps those benefits while adding a browser-based editor:

\* \*\*Write from anywhere:\** Draft and publish posts directly from \`/admin/\` without needing my local development setup.

\* \*\*Clean Markdown storage:\** Every published post still saves directly into my \`_posts/\` directory as a standard Markdown file with YAML front matter.

\* \*\*Zero server overhead:\** GitHub Pages continues serving static HTML, CSS, and JavaScript with no backend server to patch or maintain.

\## How the Setup Works

1. \*\*Jekyll Collections & Layouts:\*\* Posts live inside \`_posts/\` using the \`YYYY-MM-DD-slug.md\` naming convention and render automatically through \`_layouts/post.html\` and my \`blog.html\` index loop.
2. \*\*Decap CMS Configuration:\*\* \`admin/config.yml\` defines the \`Blog Posts\` collection fields (\`title\`, \`date\`, \`description\`, and \`body\`) alongside the media upload directory.
3. \*\*Authentication Bridge:\*\* Because GitHub Pages is static, \*\*DecapBridge\*\* handles authentication and commits updates securely to my \`main\` branch via \`git-gateway\`.

\## What I Plan to Share Here

Going forward, I will use this blog to document practical work as I build my foundation in IT Support and Cybersecurity:

\* \*\*Linux & Virtualization Labs:\** Setting up Kali Linux and Ubuntu environments, persistent live USB drives, and command-line workflows.

\* \*\*Networking & Troubleshooting:\** Notes on IP addressing, packet inspection, firewall rules, and diagnosing system issues.

\* \*\*Programming & Automation:\** Small Python scripts, Java exercises, and web security fundamentals.

**If you are building a developer or cybersecurity portfolio on GitHub Pages, adding a Git-backed CMS is a straightforward upgrade that keeps your site fast while making regular writing effortless.**
