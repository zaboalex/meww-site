// Checks the static site in a real browser. See SKILL.md.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { execFileSync, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PLAYWRIGHT = '1.66.1';
const SITE = 'https://meww.ac';
const LOGO_SHA256 = '8d10be2992f0668e232c65e4b94bff8538c9c464df0c91704fca2767967523b5';
const REQUIRED = [
  'index', 'blabla', 'mewwttv', 'the-club-is-dead', 'le-club-est-mort',
  'the-ones-who-walked-out-of-the-fire', 'ceux-qui-sont-sortis-du-feu',
  'the-continent-that-cannot-wait',
];
const WIDTHS = [{ width: 390, height: 844, mobile: true }, { width: 1440, height: 900, mobile: false }];
const PARALLEL = 4; // pages open at the same time
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml',
};

const args = process.argv.slice(2);
const here = path.dirname(fileURLToPath(import.meta.url));
const rootArg = args.indexOf('--root');
const root = path.resolve(rootArg >= 0 ? args[rootArg + 1] : path.join(here, '..', '..', '..'));
const base = path.join(process.env.LOCALAPPDATA || path.join(homedir(), '.cache'), 'meww-verify');
const inside = path.relative(root, base);
if (!inside.startsWith('..') && !path.isAbsolute(inside)) {
  console.error('The output folder would be inside the repo. Stopping.');
  process.exit(2);
}

// The files Vercel would publish, with exact upper and lower case.
const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' }).split('\0').filter(Boolean);
const tracked = new Set(git('ls-files', '-z'));
const ignoreFile = path.join(root, '.vercelignore');
const ignored = existsSync(ignoreFile)
  ? readFileSync(ignoreFile, 'utf8').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'))
    .map(l => l.replace(/^\/|\/$/g, ''))
  : [];
const published = new Set(git('ls-files', '-z', '--cached', '--others', '--exclude-standard').filter(f =>
  existsSync(path.join(root, f)) && !path.basename(f).startsWith('.') && f !== 'vercel.json' &&
  !ignored.some(i => f === i || f.startsWith(i + '/'))));

const failures = [];
const warnings = [];
const add = (list, page, width, text) => {
  if (!list.some(x => x.page === page && x.width === width && x.text === text)) list.push({ page, width, text });
};

// Same routing as vercel.json: cleanUrls true, trailingSlash false.
function route(pathname) {
  let p;
  try { p = decodeURIComponent(pathname); } catch { return { status: 400 }; }
  if (p === '/') return published.has('index.html') ? { status: 200, file: 'index.html' } : { status: 404 };
  if (p.endsWith('/')) return { status: 308, to: p.replace(/\/+$/, '') || '/' };
  if (p === '/index' || p === '/index.html') return { status: 308, to: '/' };
  const f = p.slice(1);
  if (f.endsWith('.html') && published.has(f)) return { status: 308, to: p.slice(0, -5) };
  if (published.has(f)) return { status: 200, file: f };
  if (published.has(f + '.html')) return { status: 200, file: f + '.html' };
  return { status: 404 };
}
const server = createServer((req, res) => {
  const r = route(new URL(req.url, 'http://x').pathname);
  if (r.to) { res.writeHead(r.status, { Location: r.to }); return res.end(); }
  if (!r.file) { res.writeHead(r.status, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(r.file).toLowerCase()] || 'application/octet-stream' });
  res.end(readFileSync(path.join(root, r.file)));
});

function checkLogo() {
  const s = readFileSync(path.join(root, 'index.html'), 'latin1');
  const found = s.match(/data:image\/png;base64,[A-Za-z0-9+/=]+/g) || [];
  if (found.length !== 1) return add(failures, 'index', 'all', `logo: expected 1 embedded PNG, found ${found.length}`);
  const hash = createHash('sha256').update(found[0]).digest('hex');
  if (hash !== LOGO_SHA256) return add(failures, 'index', 'all', `logo: SHA-256 is ${hash}`);
  const tag = (s.match(/<img\b[^>]*>/g) || []).find(t => t.includes(found[0]));
  if (!tag || !/class="[^"]*\bemblem-logo\b/.test(tag)) add(failures, 'index', 'all', 'logo: not in img.emblem-logo');
}

function loadPlaywright() {
  const tools = path.join(base, 'tools');
  const pkg = path.join(tools, 'node_modules', 'playwright-core', 'package.json');
  if (!existsSync(pkg) || JSON.parse(readFileSync(pkg, 'utf8')).version !== PLAYWRIGHT) {
    mkdirSync(tools, { recursive: true });
    console.log(`Installing playwright-core ${PLAYWRIGHT} in ${tools}`);
    execSync(`npm install --prefix "${tools}" --ignore-scripts --no-audit --no-fund playwright-core@${PLAYWRIGHT}`, { cwd: tools, stdio: 'inherit' });
  }
  return createRequire(path.join(tools, 'x.js'))('playwright-core');
}

// Runs in the page.
function inspect(width) {
  const out = { images: [], cut: [], scrollWidth: document.documentElement.scrollWidth };
  const css = e => getComputedStyle(e);
  const hides = v => v === 'hidden' || v === 'clip';
  out.hidden = hides(css(document.documentElement).overflowX) || hides(css(document.body).overflowX);
  for (const i of document.images) {
    if (!i.complete || !i.naturalWidth) out.images.push((i.getAttribute('src') || '(no src)').slice(0, 100));
  }
  for (const e of document.body.querySelectorAll('*')) {
    const text = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!text && !/^(img|svg|video|iframe|input|textarea|button|table)$/i.test(e.tagName)) continue;
    if (e.ownerSVGElement || e.closest('[aria-hidden="true"], script, style, noscript')) continue;
    const c = css(e);
    if (c.display === 'none' || c.visibility === 'hidden') continue;
    let clipped = false;
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      if (/auto|scroll/.test(css(p).overflowX)) { clipped = true; break; }
    }
    if (clipped) continue;
    // Measure the text itself, since a nowrap line can be wider than its box.
    let box = e.getBoundingClientRect();
    if (text) { const r = document.createRange(); r.selectNodeContents(e); box = r.getBoundingClientRect(); }
    if (!box.width || !box.height) continue;
    // Trailing letter spacing adds invisible width after the last letter.
    const slack = 1 + (text ? parseFloat(c.letterSpacing) || 0 : 0);
    if (box.right > width + slack || box.left < -1) {
      const cls = typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : '';
      out.cut.push(`${e.tagName.toLowerCase()}${cls} spans ${Math.round(box.left)} to ${Math.round(box.right)}px`);
    }
  }
  return out;
}

async function checkLayout(page, name, width, label = '') {
  const r = await page.evaluate(inspect, width);
  for (const i of r.images) add(failures, name, width, `missing image: ${i}${label}`);
  for (const c of r.cut) add(failures, name, width, `content past the edge: ${c}${label}`);
  if (r.scrollWidth > width) {
    const text = `page is ${r.scrollWidth}px wide on a ${width}px screen${label}`;
    if (!r.hidden) add(failures, name, width, `horizontal overflow: ${text}`);
    else if (!r.cut.length) add(warnings, name, width, `hidden decoration past the edge: ${text}`);
  }
}

// Chrome repeats the image past 16384px, so tall pages are saved in slices.
async function shoot(page, file, width) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const slice = 12000;
  if (height <= slice) return page.screenshot({ path: `${file}.png`, fullPage: true });
  for (let y = 0, n = 1; y < height; y += slice, n++) {
    const clip = { x: 0, y, width, height: Math.min(slice, height - y) };
    await page.screenshot({ path: `${file}-part${n}.png`, fullPage: true, clip });
  }
}

const external = new Map();
function checkLink(name, link, origin) {
  const { raw, abs, placeholder } = link;
  if (placeholder) return add(failures, name, 'all', `placeholder link: "${link.text}" goes to "${raw}"`);
  let u;
  try { u = new URL(abs); } catch { return add(failures, name, 'all', `invalid link: ${raw}`); }
  if (!/^https?:$/.test(u.protocol)) return;
  if (u.origin !== origin && u.origin !== SITE) {
    if (!external.has(u.href)) external.set(u.href, new Set());
    return external.get(u.href).add(name);
  }
  let r = route(u.pathname);
  if (r.to) {
    add(warnings, name, 'all', `link redirects: ${raw} to ${r.to}`);
    r = route(r.to);
  }
  if (r.status !== 200) return add(failures, name, 'all', `broken internal link: ${raw}`);
  const id = decodeURIComponent(u.hash.slice(1));
  if (id && r.file.endsWith('.html')) {
    const ids = [...readFileSync(path.join(root, r.file), 'utf8').matchAll(/\b(?:id|name)=["']([^"']+)["']/g)].map(m => m[1]);
    if (!ids.includes(id)) add(failures, name, 'all', `missing anchor: ${raw}`);
  }
}

async function checkExternal() {
  await Promise.all([...external].map(async ([url, pages]) => {
    let problem;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0 (link check)' } });
      if (res.status >= 400) problem = `status ${res.status}`;
      await res.body?.cancel();
    } catch (e) { problem = e.cause?.code || e.name; }
    if (problem) for (const p of pages) add(warnings, p, 'all', `external link: ${url} (${problem})`);
  }));
}

async function run() {
  checkLogo();
  const names = [...new Set([...REQUIRED, ...[...tracked].filter(f => /^[^/]+\.html$/.test(f)).map(f => f.slice(0, -5))])];
  for (const f of published) {
    if (!tracked.has(f) && !f.includes('/')) add(warnings, '(repo)', 'all', `not tracked by git: ${f}`);
  }
  await new Promise((ok, no) => server.on('error', no).listen(0, '127.0.0.1', ok));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const { chromium } = loadPlaywright();
  let browser;
  for (const channel of ['chrome', 'msedge']) {
    try { browser = await chromium.launch({ channel }); break; } catch (e) { if (channel === 'msedge') throw e; }
  }
  const out = path.join(base, 'runs', new Date().toISOString().replace(/[:.]/g, '-'));
  mkdirSync(out, { recursive: true });

  try {
    const jobs = WIDTHS.flatMap(size => names.map(name => ({ ...size, name })));
    const worker = async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        const { width, height, mobile, name } = job;
        const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile });
        const page = await context.newPage();
        const local = u => u.startsWith(origin);
        page.on('pageerror', e => add(failures, name, width, `page error: ${e.message}`));
        page.on('console', m => {
          if (m.type() !== 'error') return;
          const from = m.location().url || '';
          // The browser asks for this once for the whole site, from any page.
          if (from === origin + '/favicon.ico') return add(failures, '(site)', 'all', 'missing file: /favicon.ico');
          const outside = /^https?:/.test(from) && !local(from) && m.text().startsWith('Failed to load resource');
          add(outside ? warnings : failures, name, width, `console error: ${m.text()} ${from.replace(origin, '')}`.trim());
        });
        page.on('response', r => {
          if (r.status() >= 400) add(local(r.url()) ? failures : warnings, name, width, `status ${r.status()}: ${r.url().replace(origin, '')}`);
        });
        page.on('requestfailed', r => {
          add(local(r.url()) ? failures : warnings, name, width, `failed request: ${r.url().replace(origin, '')} (${r.failure()?.errorText})`);
        });
        try {
          const res = await page.goto(origin + (name === 'index' ? '/' : '/' + name), { waitUntil: 'load', timeout: 45000 });
          if (res.status() !== 200) { add(failures, name, width, `page returned ${res.status()}`); continue; }
          // Scroll through so that lazy content and reveal effects run.
          await page.evaluate(async () => {
            document.documentElement.style.scrollBehavior = 'auto';
            for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) {
              scrollTo(0, y);
              await new Promise(r => setTimeout(r, 60));
            }
            scrollTo(0, 0);
            await document.fonts.ready;
          });
          await page.waitForTimeout(2500);
          await checkLayout(page, name, width);
          await shoot(page, path.join(out, `${name}-${width}`), width);
          if (width === WIDTHS[0].width) {
            const links = await page.evaluate(() => [
              ...[...document.querySelectorAll('a[href], area[href], link[href]:not([rel~="preconnect"]):not([rel~="dns-prefetch"])')]
                .map(e => ({
                  raw: e.getAttribute('href'), abs: e.href, text: e.textContent.trim().slice(0, 40),
                  placeholder: /^(#|\s*|javascript:.*)$/i.test(e.getAttribute('href')),
                })),
              ...[...document.querySelectorAll('meta[property^="og:"], meta[name^="twitter:"]')]
                .filter(e => /^https?:/.test(e.content)).map(e => ({ raw: e.content, abs: e.content })),
            ]);
            for (const l of links) checkLink(name, l, origin);
          }
          // Pages that hold both languages: check the French version too.
          const toggle = page.locator('button.lang-toggle');
          if (await toggle.count()) {
            await toggle.click();
            await page.waitForTimeout(500);
            const lang = await page.evaluate(() => document.documentElement.lang);
            if (lang !== 'fr') add(failures, name, width, `language button did not switch to French (lang is "${lang}")`);
            await checkLayout(page, name, width, ' (French)');
            await shoot(page, path.join(out, `${name}-${width}-fr`), width);
          }
        } catch (e) {
          add(failures, name, width, `check stopped: ${e.message.split('\n')[0]}`);
        } finally { await context.close(); }
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, worker));
  } finally { await browser.close(); }
  if (!args.includes('--no-external')) await checkExternal();

  const order = x => `${String(names.indexOf(x.page)).padStart(3)} ${x.width} ${x.text}`;
  for (const list of [failures, warnings]) list.sort((a, b) => order(a).localeCompare(order(b)));
  for (const [title, list] of [['FAILURES', failures], ['WARNINGS', warnings]]) {
    console.log(`\n${title}: ${list.length}`);
    for (const x of list) console.log(`  ${x.page} [${x.width}] ${x.text}`);
  }
  console.log('\nRESULT');
  for (const name of names) {
    const bad = failures.filter(f => f.page === name);
    const at = w => (bad.some(f => f.width === w || f.width === 'all') ? 'FAIL' : 'pass');
    console.log(`  ${name.padEnd(38)} ${WIDTHS.map(w => `${w.width}: ${at(w.width)}`).join('   ')}`);
  }
  console.log(`  logo ${failures.some(f => f.text.startsWith('logo:')) ? 'FAIL' : 'pass'}`);
  writeFileSync(path.join(out, 'report.json'), JSON.stringify({ failures, warnings }, null, 2));
  console.log(`\nScreenshots and report: ${out}`);
  console.log(failures.length ? 'VERIFY FAILED' : 'VERIFY PASSED');
  return failures.length ? 1 : 0;
}

run().then(code => { process.exitCode = code; }, e => { console.error(e); process.exitCode = 2; })
  .finally(() => { server.close(); server.closeAllConnections(); });
