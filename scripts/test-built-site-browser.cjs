#!/usr/bin/env node
'use strict';

// Browser smoke tests against the built Jekyll output. This does not replace
// authenticated DecapBridge editor/publishing acceptance tests.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const base = process.env.SITE_URL || 'http://127.0.0.1:4173';
const routes = [
  '/', '/about.html', '/skills.html', '/projects.html', '/labs.html',
  '/learning.html', '/certifications.html', '/resume.html',
  '/contact.html', '/blog.html'
];

(async () => {
  const browser = await chromium.launch({ headless: true });
  const failures = [];
  try {
    for (const route of routes) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      const response = await page.goto(base + route, { waitUntil: 'networkidle', timeout: 30000 });
      try {
        assert(response && response.status() === 200, route + ' should return HTTP 200');
        await page.locator('main.page-document').waitFor({ state: 'attached', timeout: 10000 });
        const result = await page.locator('main.page-document').evaluate(root => {
          const ids = Array.from(root.querySelectorAll('[id]')).map(node => node.id);
          const images = Array.from(root.querySelectorAll('img')).map(image => ({
            src: image.getAttribute('src'),
            alt: image.getAttribute('alt')
          }));
          return {
            nodeCount: root.querySelectorAll('.pd-node').length,
            duplicateIds: ids.filter((id, index) => ids.indexOf(id) !== index),
            emptyImageSources: images.filter(image => !image.src),
            missingAlt: images.filter(image => image.alt === null)
          };
        });
        assert(result.nodeCount > 0, route + ' should render page-builder nodes');
        assert.deepEqual(result.duplicateIds, [], route + ' must not contain duplicate node IDs');
        assert.deepEqual(result.emptyImageSources, [], route + ' must not contain empty image URLs');
        assert.deepEqual(result.missingAlt, [], route + ' images must have alt attributes');
        await page.setViewportSize({ width: 768, height: 1024 });
        await page.waitForTimeout(100);
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(100);
        assert.deepEqual(pageErrors, [], route + ' must not throw uncaught browser errors');
        console.log('PASS ' + route + ' (' + result.nodeCount + ' rendered nodes)');
      } catch (error) {
        failures.push(route + ': ' + error.message);
        console.error('FAIL ' + route + ': ' + error.message);
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  if (failures.length) {
    console.error(failures.join('\n'));
    process.exitCode = 1;
  } else {
    console.log('All built-site browser smoke tests passed.');
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
