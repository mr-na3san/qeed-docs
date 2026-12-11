// Drives the built site in headless Chrome: screenshots, search, copy, drawer, theme.
import puppeteer from 'puppeteer-core';

const BASE = 'file:///downloads/qeed-docs/';
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars']
});

const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('requestfailed', (r) => {
  if (!r.url().endsWith('logo.png')) errors.push('requestfailed: ' + r.url());
});

await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 });
await page.goto(BASE + 'query-builder.html', { waitUntil: 'load' });
await page.screenshot({ path: '/downloads/shot-query.png' });

// Search overlay, typed query, keyboard selection.
await page.keyboard.press('/');
await page.waitForSelector('#searchOverlay:not([hidden])', { timeout: 3000 });
await page.type('#searchInput', 'merge', { delay: 10 });
await new Promise((r) => setTimeout(r, 150));
const hits = await page.$$eval('#searchResults li', (els) => els.map((e) => e.textContent.trim().slice(0, 60)));
await page.screenshot({ path: '/downloads/shot-search.png' });
await page.keyboard.press('ArrowDown');
const active = await page.$eval('#searchResults li.is-active a', (a) => a.getAttribute('href')).catch(() => null);
await page.keyboard.press('Escape');

// Copy button.
const copyLabel = await page.$eval('.snippet .copy-btn', (b) => b.textContent);
await page.$eval('.snippet .copy-btn', (b) => b.click());
await new Promise((r) => setTimeout(r, 60));
const copiedLabel = await page.$eval('.snippet .copy-btn', (b) => b.textContent);

// Progress bar after scrolling.
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
await new Promise((r) => setTimeout(r, 200));
const progressWidth = await page.$eval('#progressBar', (b) => b.style.width);

// Theme toggle.
await page.click('#themeBtn');
await new Promise((r) => setTimeout(r, 400));
const themeAfter = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
await page.screenshot({ path: '/downloads/shot-light.png' });
await page.click('#themeBtn');
const themeBack = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));

// Mobile drawer.
await page.setViewport({ width: 390, height: 780, deviceScaleFactor: 2 });
await page.goto(BASE + 'installation.html', { waitUntil: 'load' });
await page.screenshot({ path: '/downloads/shot-mobile.png' });
await page.click('#menuBtn');
await new Promise((r) => setTimeout(r, 350));
const navOpen = await page.evaluate(() => document.body.classList.contains('nav-open'));
await page.screenshot({ path: '/downloads/shot-drawer.png' });
await page.click('#scrim');
await new Promise((r) => setTimeout(r, 350));
const navClosed = await page.evaluate(() => !document.body.classList.contains('nav-open'));

// Page bottom: pager + footer.
await page.setViewport({ width: 1440, height: 1000 });
await page.goto(BASE + 'faq.html', { waitUntil: 'load' });
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await new Promise((r) => setTimeout(r, 250));
await page.screenshot({ path: '/downloads/shot-footer.png' });

console.log(JSON.stringify({
  errors,
  searchHits: hits.length,
  firstHit: hits[0],
  keyboardActive: active,
  copyLabel,
  copiedLabel,
  progressWidth,
  themeAfter,
  themeBack,
  navOpen,
  navClosed
}, null, 2));

await browser.close();
