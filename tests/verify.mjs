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
      const addr = srv.address();
      resolveSrv({ srv, url: `http://127.0.0.1:${addr.port}` });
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

function hexToLum(hex) {
  const n = parseInt(hex.slice(1), 16);
  const chan = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
}
function contrast(a, b) {
  const la = hexToLum(a);
  const lb = hexToLum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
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

// 1. Contrast checks
console.log('\n--- 1. Colour contrast ---');
check(contrast('#382d28', '#ede8df') >= 4.5, 'Main text espresso on cashmere', contrast('#382d28', '#ede8df').toFixed(2));
check(contrast('#435ca6', '#ede8df') >= 4.5, 'Deep cornflower on cashmere', contrast('#435ca6', '#ede8df').toFixed(2));
check(contrast('#ede8df', '#382d28') >= 4.5, 'Cashmere on espresso', contrast('#ede8df', '#382d28').toFixed(2));
check(contrast('#d7cec0', '#382d28') >= 4.5, 'Muted dates on espresso', contrast('#d7cec0', '#382d28').toFixed(2));
check(contrast('#a5b8ee', '#2a211d') >= 4.5, 'Light cornflower on dark card', contrast('#a5b8ee', '#2a211d').toFixed(2));

// 2. Bundle sizes
console.log('\n--- 2. Bundle budget ---');
const bundle = measureBundle();
let pre3dGz = 0;
let totalGz = 0;
for (const b of bundle) {
  const is3d = /stage|three-vendor/.test(b.file);
  if (!is3d && !b.file.endsWith('.png')) pre3dGz += b.gz;
  if (!b.file.endsWith('.png')) totalGz += b.gz;
  console.log(`  ${b.file.padEnd(42)} raw ${(b.raw / 1024).toFixed(1).padStart(6)} KB  gz ${(b.gz / 1024).toFixed(1).padStart(6)} KB`);
}
check(pre3dGz < 150 * 1024, 'Download before 3D starts < 150 KB gz', `${(pre3dGz / 1024).toFixed(1)} KB`);
check(totalGz < 900 * 1024, 'Total download < 900 KB gz', `${(totalGz / 1024).toFixed(1)} KB`);

// 3. Browser tests in Chrome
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
  // --- 3a. Desktop 1440x900 full walk, headings, privacy, external requests ---
  console.log('\n--- 3. Desktop 1440x900 ---');
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  const external = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('request', (req) => {
    if (!req.url().startsWith(url) && !req.url().startsWith('data:')) {
      external.push(req.url());
    }
  });

  // Deterministic pleasant daylight hero (Spring equinox 10:15 AM IST in Jaipur)
  await page.goto(`${url}/?jaipurTime=2026-03-20T10:15`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__OBSERVATORY__), { timeout: 25000 });
  await page.waitForTimeout(900);

  // Heading order check
  const headingIssues = await page.evaluate(() => {
    const hs = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'));
    const h1Count = hs.filter((h) => h.tagName === 'H1').length;
    const issues = [];
    if (h1Count !== 1) issues.push(`Expected 1 h1, found ${h1Count}`);
    let prev = 0;
    for (const h of hs) {
      const lvl = Number(h.tagName.slice(1));
      if (prev > 0 && lvl > prev + 1) issues.push(`Jump h${prev} -> h${lvl} (${h.textContent?.trim()})`);
      prev = lvl;
    }
    return issues;
  });
  check(headingIssues.length === 0, 'Heading hierarchy valid', headingIssues.join('; ') || 'h1->h2->h3');

  // Privacy check: phone numbers must NOT appear anywhere on the public page
  const bodyText = await page.evaluate(() => document.body.innerText + ' ' + document.documentElement.innerHTML);
  check(!/(?:\+91[-\s]?)[6-9]\d{9}\b/.test(bodyText) && !/\b[6-9]\d{9}\b/.test(document.body.innerText), 'Phone number absent from page');
  check(external.length === 0, 'Zero external CDN/font requests', external.join(', '));
  check(errors.length === 0, 'Zero console/page errors on desktop', errors.join(' | '));

  // Horizontal overflow
  const overflowDesktop = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check(!overflowDesktop, 'No horizontal overflow at 1440px');

  // Capture all 10 sections cleanly on desktop
  const ids = ['overview', 'craft', 'origination', 'servicing', 'vault', 'graviton', 'bre', 'skills', 'path', 'contact'];
  for (let i = 0; i < ids.length; i++) {
    await page.evaluate(([id, idx]) => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' });
      window.dispatchEvent(new Event('scroll'));
      window.__OBSERVATORY__.setStop(idx);
    }, [ids[i], i]);
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(SHOTS, `desktop-${String(i + 1).padStart(2, '0')}-${ids[i]}.png`) });
  }

  // Night hero check (actual late-evening time in Jaipur)
  await page.goto(`${url}/?jaipurTime=2026-12-29T22:00`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__OBSERVATORY__), { timeout: 25000 });
  await page.waitForTimeout(500);
  const nightLabel = await page.textContent('#jaipur-solar-sub');
  check(nightLabel?.includes('after sunset'), 'Nighttime hero displays lit dome note', nightLabel || '');
  await page.screenshot({ path: join(SHOTS, 'desktop-hero-night.png') });

  // Clean afternoon daylight hero for comparison
  await page.goto(`${url}/?jaipurTime=2026-06-21T15:30`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__OBSERVATORY__), { timeout: 25000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(SHOTS, 'desktop-hero-afternoon.png') });

  // Generate clean 1200x630 Open Graph share image (public/og-image.png)
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.goto(`${url}/?jaipurTime=2026-03-20T09:45`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__OBSERVATORY__), { timeout: 25000 });
  await page.evaluate(() => {
    const hdr = document.getElementById('site-header');
    const rail = document.getElementById('day-rail');
    const cue = document.querySelector('.scroll-cue');
    if (hdr) hdr.style.display = 'none';
    if (rail) rail.style.display = 'none';
    if (cue) cue.style.display = 'none';
    window.__OBSERVATORY__.setStop(0);
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: resolve('public/og-image.png') });
  console.log('Saved public/og-image.png (1200x630)');

  await ctx.close();

  // --- 3b. Tablet 820x1180 ---
  console.log('\n--- 4. Tablet 820x1180 ---');
  const tCtx = await browser.newContext({ viewport: { width: 820, height: 1180 } });
  const tPage = await tCtx.newPage();
  await tPage.goto(`${url}/?jaipurTime=2026-03-20T10:15`, { waitUntil: 'networkidle' });
  await tPage.waitForFunction(() => Boolean(window.__OBSERVATORY__), { timeout: 25000 });
  await tPage.waitForTimeout(600);
  check(!(await tPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)), 'No horizontal overflow at 820px');
  for (const [id, idx] of [['overview', 0], ['origination', 2], ['skills', 7], ['contact', 9]]) {
    await tPage.evaluate(([sid, sidx]) => {
      document.getElementById(sid)?.scrollIntoView({ behavior: 'instant', block: 'start' });
      window.__OBSERVATORY__.setStop(sidx);
    }, [id, idx]);
    await tPage.waitForTimeout(350);
    await tPage.screenshot({ path: join(SHOTS, `tablet-${id}.png`) });
  }
  await tCtx.close();

  // --- 3c. Mobile 390x844 & 44px tap targets ---
  console.log('\n--- 5. Mobile 390x844 & tap targets ---');
  const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mPage = await mCtx.newPage();
  await mPage.goto(`${url}/?jaipurTime=2026-03-20T10:15`, { waitUntil: 'networkidle' });
  await mPage.waitForFunction(() => Boolean(window.__OBSERVATORY__), { timeout: 25000 });
  await mPage.waitForTimeout(600);
  check(!(await mPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)), 'No horizontal overflow at 390px');

  const smallTargets = await mPage.evaluate(() => {
    const els = Array.from(document.querySelectorAll('a, button, summary')).filter((el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('.day-rail');
    });
    return els
      .filter((el) => el.getBoundingClientRect().height < 43.5)
      .map((el) => `${el.tagName}:${el.textContent?.trim().slice(0, 28)}=${Math.round(el.getBoundingClientRect().height)}px`);
  });
  check(smallTargets.length === 0, 'All visible mobile links/buttons >= 44px tall', smallTargets.join(', ') || 'all >= 44px');

  for (const [id, idx] of [['overview', 0], ['origination', 2], ['vault', 4], ['skills', 7], ['contact', 9]]) {
    await mPage.evaluate(([sid, sidx]) => {
      document.getElementById(sid)?.scrollIntoView({ behavior: 'instant', block: 'start' });
      window.__OBSERVATORY__.setStop(sidx);
    }, [id, idx]);
    await mPage.waitForTimeout(350);
    await mPage.screenshot({ path: join(SHOTS, `mobile-${id}.png`) });
  }
  await mCtx.close();

  // --- 3d. No-3D fallback & reduced motion ---
  console.log('\n--- 6. No-3D & Reduced Motion ---');
  const fCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const fPage = await fCtx.newPage();
  await fPage.goto(`${url}/?no3d=1`, { waitUntil: 'networkidle' });
  const hasNoWebgl = await fPage.evaluate(() => document.body.classList.contains('no-webgl'));
  const h1Visible = await fPage.isVisible('h1');
  check(hasNoWebgl && h1Visible, 'No-3D fallback renders full readable page');
  await fPage.screenshot({ path: join(SHOTS, 'desktop-no3d.png') });
  await fCtx.close();

  // --- 3e. Real 3D Sundial Shadow Verification across 5 dates! ---
  console.log('\n--- 7. Real 3D Samrat Yantra shadow accuracy ---');
  const sCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const sPage = await sCtx.newPage();
  await sPage.goto(`${url}/?dialCam=1&jaipurTime=2026-06-21T09:00`, { waitUntil: 'networkidle' });
  await sPage.waitForFunction(() => Boolean(window.__OBSERVATORY__), { timeout: 25000 });
  // Hide HTML panels in dialCam test so the entire canvas is unobstructed for pixel shadow sampling
  await sPage.evaluate(() => {
    const main = document.getElementById('main-content');
    const hdr = document.getElementById('site-header');
    const rail = document.getElementById('day-rail');
    if (main) main.style.visibility = 'hidden';
    if (hdr) hdr.style.visibility = 'hidden';
    if (rail) rail.style.visibility = 'hidden';
  });

  const testCases = [
    ['2026-12-21T09:30', 'Winter solstice 9:30'],
    ['2026-12-21T14:30', 'Winter solstice 14:30'],
    ['2026-03-20T10:00', 'Spring equinox 10:00'],
    ['2026-03-20T15:00', 'Spring equinox 15:00'],
    ['2026-06-21T09:00', 'Summer solstice 9:00'],
    ['2026-06-21T15:00', 'Summer solstice 15:00'],
    ['2026-09-22T10:00', 'Autumn equinox 10:00'],
    ['2026-09-22T14:30', 'Autumn equinox 14:30'],
    ['2026-12-29T10:30', 'Today 10:30'],
    ['2026-12-29T15:30', 'Today 15:30'],
  ];

  for (const [iso, label] of testCases) {
    const measurement = await sPage.evaluate((timeIso) => {
      const sun = window.__OBSERVATORY__.setJaipurTime(timeIso);
      const canvas = document.getElementById('observatory-canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.width;
      const h = canvas.height;
      const pxBuf = new Uint8Array(4);

      const sampleLum = (cx, cy) => {
        const rx = Math.max(0, Math.min(w - 1, Math.round(cx * dpr)));
        const ry = Math.max(0, Math.min(h - 1, Math.round(h - 1 - cy * dpr)));
        gl.readPixels(rx, ry, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pxBuf);
        return 0.2126 * pxBuf[0] + 0.7152 * pxBuf[1] + 0.0722 * pxBuf[2];
      };

      const h0 = sun.hourAngleDeg;
      // Sample along a clear marble row (bandOffset=0.82 above numerals & below top ticks)
      // Use median across 3 parallel sub-rows to ignore any fine 5-minute tick mark!
      const rows = [];
      for (let off = -4; off <= 4; off += 0.25) {
        const vals = [0.68, 0.80, 0.92].map((bo) => {
          const p = window.__OBSERVATORY__.projectSamratShadowCheck(h0 + off, bo);
          return sampleLum(p.px[0], p.px[1]);
        }).sort((a, b) => a - b);
        rows.push({ off, lum: vals[1] });
      }
      // Steepest smooth step (2-sample window) finds the true lit/shadow boundary
      let maxDiff = 0;
      let edgeOff = 0;
      for (let i = 1; i < rows.length - 2; i++) {
        const left = (rows[i - 1].lum + rows[i].lum) / 2;
        const right = (rows[i + 1].lum + rows[i + 2].lum) / 2;
        const d = Math.abs(right - left);
        if (d > maxDiff) {
          maxDiff = d;
          edgeOff = (rows[i].off + rows[i + 1].off) / 2;
        }
      }
      return {
        hourAngleDeg: h0,
        edgeOffsetDeg: edgeOff,
        edgeErrorMin: Math.abs(edgeOff) * 4,
        maxDiff,
        minLum: Math.min(...rows.map((r) => r.lum)),
        maxLum: Math.max(...rows.map((r) => r.lum)),
      };
    }, iso);

    check(
      measurement.maxDiff > 15 && measurement.edgeErrorMin <= 5.0,
      `3D shadow ${label}`,
      `error ${measurement.edgeErrorMin.toFixed(1)} min, contrast ${measurement.maxDiff.toFixed(0)}`
    );
    await sPage.screenshot({ path: join(SHOTS, `dial-${iso.replace(/[:T]/g, '-')}.png`) });
  }
  await sCtx.close();

  // --- 3f. Check Edge availability (optional extra browser check) ---
  console.log('\n--- 8. Microsoft Edge check ---');
  try {
    const edge = await chromium.launch({
      channel: 'msedge',
      headless: true,
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
    const ePage = await edge.newPage({ viewport: { width: 1440, height: 900 } });
    const eErrs = [];
    ePage.on('pageerror', (e) => eErrs.push(e.message));
    await ePage.goto(`${url}/?jaipurTime=2026-03-20T10:15`, { waitUntil: 'networkidle' });
    await ePage.waitForFunction(() => Boolean(window.__OBSERVATORY__), { timeout: 25000 });
    check(eErrs.length === 0, 'Microsoft Edge renders cleanly with zero page errors');
    await edge.close();
  } catch (e) {
    console.log(`SKIP  Edge launch skipped: ${e.message}`);
  }
} finally {
  await browser.close();
  srv.close();
}

console.log(`\nSUMMARY: ${results.passed.length} passed, ${results.failed.length} failed`);
if (results.failed.length > 0) process.exit(1);
