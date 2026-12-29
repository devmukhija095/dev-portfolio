import { createServer } from 'node:http';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright';

const DIST = resolve('dist');
const SHOTS = resolve('tests/screenshots');
mkdirSync(SHOTS, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
};

function startStaticServer() {
  return new Promise((resolveSrv) => {
    const srv = createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const filePath = join(DIST, urlPath === '/' ? 'index.html' : urlPath);
      if (existsSync(filePath) && statSync(filePath).isFile()) {
        res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream' });
        res.end(readFileSync(filePath));
      } else {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    srv.listen(0, '127.0.0.1', () => {
      resolveSrv({ srv, url: `http://127.0.0.1:${srv.address().port}` });
    });
  });
}

function measureBundle() {
  const list = [];
  const scan = (d, rel = '') => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      const full = join(d, entry.name);
      const r = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) scan(full, r);
      else list.push({ file: r, raw: statSync(full).size, gz: gzipSync(readFileSync(full)).length });
    }
  };
  scan(DIST);
  return list;
}

const results = { passed: [], failed: [] };
function check(ok, label, detail = '') {
  const line = detail ? `${label} (${detail})` : label;
  if (ok) {
    results.passed.push(line);
    console.log(`PASS  ${line}`);
  } else {
    results.failed.push(line);
    console.error(`FAIL  ${line}`);
  }
}

console.log('\n--- 1. Bundle budget ---');
const bundle = measureBundle();
let pre3dGz = 0;
let totalGz = 0;
for (const b of bundle) {
  const is3d = /stage|three-vendor/.test(b.file);
  if (!is3d && !b.file.endsWith('.png')) pre3dGz += b.gz;
  if (!b.file.endsWith('.png')) totalGz += b.gz;
}
check(pre3dGz < 150 * 1024, 'Download before 3D starts < 150 KB gz', `${(pre3dGz / 1024).toFixed(1)} KB`);
check(totalGz < 900 * 1024, 'Total download < 900 KB gz', `${(totalGz / 1024).toFixed(1)} KB`);

const { srv, url } = await startStaticServer();
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
  ],
});

try {
  // --- 2. Desktop 1440x900 ---
  console.log('\n--- 2. Desktop 1440x900 ---');
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  const external = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (req) => {
    if (!req.url().startsWith(url) && !req.url().startsWith('data:')) external.push(req.url());
  });

  await page.goto(`${url}/?jaipurTime=2026-03-20T10:15`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__OBSERVATORY__), { timeout: 25000 });
  await page.waitForTimeout(700);

  // Check B3: 5 desktop nav links
  const navCount = await page.locator('.nav-desktop a').count();
  check(navCount === 5, 'Desktop menu has 5 clean links', `${navCount}`);

  // Check B2: >= 14px font size everywhere visible
  const tinyText = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const text = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent?.trim()).join('');
      if (!text) continue;
      const fs = parseFloat(getComputedStyle(el).fontSize);
      if (fs < 13.9) out.push(`${el.tagName}:${text.slice(0, 20)}=${fs}px`);
    }
    return out;
  });
  check(tinyText.length === 0, 'All visible text >= 14px', tinyText.join(', ') || 'clean');

  // Check B1: editorial blocks fit under 860px height when collapsed
  const tallBlocks = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.editorial'))
      .map((el) => ({ id: el.closest('section')?.id, h: Math.round(el.getBoundingClientRect().height) }))
      .filter((x) => x.h > 860);
  });
  check(tallBlocks.length === 0, 'All sections fit under 860px height', tallBlocks.map((b) => `${b.id}=${b.h}px`).join(', ') || 'all <= 860px');

  // Check B5: meta disclaimers removed
  const pageText = await page.evaluate(() => document.body.innerText);
  check(!pageText.includes('architectural illustration') && !pageText.includes('Only verified metrics'), 'B5 meta disclaimers removed');

  // Check C5: GitHub link present
  const hasGithub = await page.locator('a[href="https://github.com/devmukhija095"]').count();
  check(hasGithub > 0, 'GitHub profile link present in Contact');

  // Check Heading hierarchy & Privacy & External requests
  const headingIssues = await page.evaluate(() => {
    const hs = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'));
    const issues = [];
    if (hs.filter((h) => h.tagName === 'H1').length !== 1) issues.push('h1 count != 1');
    let prev = 0;
    for (const h of hs) {
      const lvl = Number(h.tagName.slice(1));
      if (prev > 0 && lvl > prev + 1) issues.push(`h${prev}->h${lvl}`);
      prev = lvl;
    }
    return issues;
  });
  check(headingIssues.length === 0, 'Heading hierarchy valid', headingIssues.join('; ') || 'h1->h2->h3');

  const rawHtml = await page.content();
  check(!/(?:\+91[-\s]?)[6-9]\d{9}\b/.test(rawHtml) && !/\b[6-9]\d{9}\b/.test(pageText), 'Phone number absent from site');
  check(external.length === 0, 'Zero external CDN/font requests', external.join(', '));
  check(errors.length === 0, 'Zero console/page errors', errors.join(' | '));
  check(!(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)), 'No horizontal overflow at 1440px');

  // Capture all 10 rebuilt sections
  const ids = ['overview', 'craft', 'origination', 'servicing', 'vault', 'graviton', 'bre', 'skills', 'path', 'contact'];
  for (let i = 0; i < ids.length; i++) {
    await page.evaluate(([id, idx]) => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' });
      window.dispatchEvent(new Event('scroll'));
      window.__OBSERVATORY__.setStop(idx);
    }, [ids[i], i]);
    await page.waitForTimeout(350);
    await page.screenshot({ path: join(SHOTS, `v2-${String(i + 1).padStart(2, '0')}-${ids[i]}.png`) });
  }

  // Hero night (espresso night check!)
  await page.goto(`${url}/?jaipurTime=2026-12-29T22:00`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__OBSERVATORY__), { timeout: 25000 });
  await page.waitForTimeout(450);
  await page.screenshot({ path: join(SHOTS, 'v2-hero-night.png') });

  // B6: Clean 1200x630 Open Graph share picture — ONLY name, sky, and sundial!
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.goto(`${url}/?jaipurTime=2026-03-20T09:45`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__OBSERVATORY__), { timeout: 25000 });
  await page.evaluate(() => {
    const hdr = document.getElementById('site-header');
    const ftr = document.querySelector('.hero-footer');
    if (hdr) hdr.style.display = 'none';
    if (ftr) ftr.style.display = 'none';
    const title = document.querySelector('.hero-sky-title');
    if (title) {
      title.style.textAlign = 'center';
      title.style.paddingTop = '0px';
    }
    const hero = document.getElementById('overview');
    if (hero) {
      hero.style.paddingTop = '28px';
    }
    const h1 = document.querySelector('.hero-display');
    if (h1) h1.style.fontSize = 'clamp(3.6rem, 8.8vw, 6.8rem)';
    window.__OBSERVATORY__.setStop(0);
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: resolve('public/og-image.png') });
  console.log('Saved clean public/og-image.png (1200x630)');

  await ctx.close();

  // --- 3. Mobile 390x844, focus trap (C2) & tap targets ---
  console.log('\n--- 3. Mobile 390x844 & Focus Trap ---');
  const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mPage = await mCtx.newPage();
  await mPage.goto(`${url}/?jaipurTime=2026-03-20T10:15`, { waitUntil: 'networkidle' });
  await mPage.waitForFunction(() => Boolean(window.__OBSERVATORY__), { timeout: 25000 });
  await mPage.waitForTimeout(500);
  check(!(await mPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)), 'No horizontal overflow at 390px');

  // Test mobile menu Tab focus trap (C2)
  await mPage.click('#menu-toggle');
  await mPage.waitForTimeout(280);
  let stayedInside = true;
  for (let i = 0; i < 16; i++) {
    await mPage.keyboard.press('Tab');
    const inside = await mPage.evaluate(() => Boolean(document.activeElement?.closest('#nav-drawer')));
    if (!inside) stayedInside = false;
  }
  check(stayedInside, 'Mobile menu traps Tab focus inside drawer');
  await mPage.keyboard.press('Escape');
  await mPage.waitForTimeout(300);

  for (const [id, idx] of [['overview', 0], ['origination', 2], ['vault', 4], ['graviton', 5], ['bre', 6], ['skills', 7]]) {
    await mPage.evaluate(([sid, sidx]) => {
      document.getElementById(sid)?.scrollIntoView({ behavior: 'instant', block: 'start' });
      window.dispatchEvent(new Event('scroll'));
      window.__OBSERVATORY__.setStop(sidx);
    }, [id, idx]);
    await mPage.waitForTimeout(350);
    await mPage.screenshot({ path: join(SHOTS, `v2-mobile-${id}.png`) });
  }
  await mCtx.close();

  // --- 4. Real 3D Sundial shadow checks (with 4 new arches punched through gnomon wall!) ---
  console.log('\n--- 4. Real 3D Samrat Yantra shadow accuracy (arched wall) ---');
  const sCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const sPage = await sCtx.newPage();
  await sPage.goto(`${url}/?dialCam=1&jaipurTime=2026-06-21T09:00`, { waitUntil: 'networkidle' });
  await sPage.waitForFunction(() => Boolean(window.__OBSERVATORY__), { timeout: 25000 });
  await sPage.evaluate(() => {
    const main = document.getElementById('main-content');
    const hdr = document.getElementById('site-header');
    if (main) main.style.visibility = 'hidden';
    if (hdr) hdr.style.visibility = 'hidden';
  });

  const testCases = [
    ['2026-12-21T09:30', 'Winter solstice 9:30'],
    ['2026-12-21T14:30', 'Winter solstice 14:30'],
    ['2026-03-20T10:00', 'Spring equinox 10:00'],
    ['2026-03-20T15:00', 'Spring equinox 15:00'],
    ['2026-06-21T09:00', 'Summer solstice 9:00'],
    ['2026-06-21T15:00', 'Summer solstice 15:00'],
  ];

  for (const [iso, label] of testCases) {
    const m = await sPage.evaluate((timeIso) => {
      const sun = window.__OBSERVATORY__.setJaipurTime(timeIso);
      const canvas = document.getElementById('observatory-canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.width;
      const h = canvas.height;
      const pxBuf = new Uint8Array(4);
      const lum = (cx, cy) => {
        const rx = Math.max(0, Math.min(w - 1, Math.round(cx * dpr)));
        const ry = Math.max(0, Math.min(h - 1, Math.round(h - 1 - cy * dpr)));
        gl.readPixels(rx, ry, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pxBuf);
        return 0.2126 * pxBuf[0] + 0.7152 * pxBuf[1] + 0.0722 * pxBuf[2];
      };
      const rows = [];
      for (let off = -4; off <= 4; off += 0.25) {
        const vals = [0.68, 0.8, 0.92].map((bo) => {
          const p = window.__OBSERVATORY__.projectSamratShadowCheck(sun.hourAngleDeg + off, bo);
          return lum(p.px[0], p.px[1]);
        }).sort((a, b) => a - b);
        rows.push({ off, lum: vals[1] });
      }
      let maxDiff = 0;
      let edgeOff = 0;
      for (let i = 1; i < rows.length - 2; i++) {
        const d = Math.abs((rows[i + 1].lum + rows[i + 2].lum) / 2 - (rows[i - 1].lum + rows[i].lum) / 2);
        if (d > maxDiff) { maxDiff = d; edgeOff = (rows[i].off + rows[i + 1].off) / 2; }
      }
      return { errMin: Math.abs(edgeOff) * 4, maxDiff };
    }, iso);
    check(m.maxDiff > 12 && m.errMin <= 5.0, `3D shadow ${label}`, `error ${m.errMin.toFixed(1)} min, contrast ${m.maxDiff.toFixed(0)}`);
  }
  await sCtx.close();
} finally {
  await browser.close();
  srv.close();
}

console.log(`\nSUMMARY: ${results.passed.length} passed, ${results.failed.length} failed`);
if (results.failed.length > 0) process.exit(1);
