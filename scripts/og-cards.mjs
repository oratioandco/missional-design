// Share-preview cards (1200×630) for the site's own page types: home (EN, DE), canvas, app library, each essay
// and each app profile. Same editorial card system as the reference's scripts/og_images.py (DESIGN_SYSTEM.md):
// pale cool paper, navy ink, Instrument Serif headline, outlined wordmark, phone panel on recessed paper.
// EditorialLayout picks a card by path when the file exists, so a page without a card keeps the home card.
//
// Run (needs playwright-core and system Chrome; neither is a site dependency):
//   PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core node scripts/og-cards.mjs [name ...]
// Writes public/assets/og/<name>.jpg (sips converts PNG to JPEG on macOS).
import { readFileSync, mkdirSync, existsSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const ROOT = new URL('..', import.meta.url).pathname;
const PUB = join(ROOT, 'public');
const OUT = join(PUB, 'assets/og');
const lib = JSON.parse(readFileSync(join(ROOT, 'src/data/app-library.json'), 'utf8'));
const areas = JSON.parse(readFileSync(join(ROOT, 'src/data/pattern-areas.json'), 'utf8'));

const b64 = (p) => readFileSync(join(PUB, p)).toString('base64');
const mime = (p) => (p.endsWith('.webp') ? 'image/webp' : p.endsWith('.svg') ? 'image/svg+xml' : p.endsWith('.png') ? 'image/png' : 'image/jpeg');
const uri = (p) => `data:${mime(p)};base64,${b64(p)}`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const en = new Intl.NumberFormat('en-US');
const deN = new Intl.NumberFormat('de-DE');
const nPatterns = areas.areas.reduce((n, a) => n + a.slugs.length, 0);
const nApps = lib.apps.length;
const nScreens = lib.screens.length;

const CSS = `
@font-face{font-family:Mona;src:url(${uri('assets/brand/mona-sans.woff2')}) format('woff2');font-weight:200 900;font-stretch:75% 125%}
@font-face{font-family:InstrumentSerif;src:url(${uri('assets/brand/instrument-serif.woff2')}) format('woff2')}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;position:relative;font-family:Mona,sans-serif;font-stretch:97%;color:#0f2537;background:#f6f8fa}
.room{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.9}
.veil{position:absolute;inset:0;background:linear-gradient(90deg,#f6f8fa 0,rgba(246,248,250,.96) 46%,rgba(246,248,250,.35) 72%,rgba(246,248,250,0) 100%)}
.rock{position:absolute;right:76px;top:96px;width:400px;height:420px;object-fit:contain;object-position:top;clip-path:inset(0 0 17% 0)}
.place{position:absolute;right:0;top:0;width:540px;height:630px;object-fit:cover}
.credit{position:absolute;right:16px;bottom:12px;font-size:12px;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.6)}
.panel{position:absolute;right:0;top:0;width:540px;height:630px;background:#edf2f6;overflow:hidden;border-left:1px solid #d3dde6}
.phone{position:absolute;width:262px;border-radius:24px;border:1px solid #b7c6d3;background:#fff;box-shadow:0 1px 0 #fff inset,0 18px 44px rgba(15,37,55,.14)}
.phone.a{left:34px;top:178px}.phone.b{left:244px;top:112px}.phone.one{left:139px;top:112px}
.wrap{position:absolute;left:64px;top:64px;bottom:60px;width:580px;display:flex;flex-direction:column}
.wm{width:202px;height:30px}
.kicker{margin-top:auto;font-size:21px;font-weight:500;color:#566b7e;letter-spacing:.01em}
h1{font-family:InstrumentSerif,serif;font-weight:400;font-size:76px;line-height:1;letter-spacing:-.015em;margin-top:14px;max-width:570px}
.q{font-size:24px;line-height:1.4;color:#44596c;margin-top:20px;max-width:540px}
.url{margin-top:30px;font-size:17px;color:#566b7e;border-top:1px solid #d3dde6;padding-top:14px;max-width:560px}
`;
// Long titles and lines shrink to fit rather than overflow.
const FIT = `<script>const h=document.querySelector('h1'),q=document.querySelector('.q'),w=document.querySelector('.wrap');
let f=76,g=24;while(w.scrollHeight>w.clientHeight+1&&f>40){f-=2;g=Math.max(18,g-.5);h.style.fontSize=f+'px';q.style.fontSize=g+'px'}</script>`;

function card({ kicker, title, line, url = 'missional.design', shots, place, credit = '', pos = 'center' }) {
  let art;
  if (shots && shots.length) {
    const cls = shots.length > 1 ? ['a', 'b'] : ['one'];
    art = `<div class="panel">${shots.slice(0, 2).map((s, i) => `<img class="phone ${cls[i]}" src="${uri(s)}">`).join('')}</div>`;
  } else if (place) {
    art = `<img class="place" style="object-position:${pos}" src="${uri(place)}"><p class="credit">${esc(credit)}</p>`;
  } else {
    art = `<img class="room" src="${uri('assets/editorial/img/hero-window-light.webp')}"><div class="veil"></div><img class="rock" src="${uri('assets/editorial/img/rock-lit-cut.webp')}">`;
  }
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${art}<div class="wrap">`
    + `<img class="wm" src="${uri('assets/brand/wordmark-rule-horizontal-light.svg')}" alt="Missional by Design">`
    + `<p class="kicker">${esc(kicker)}</p><h1>${esc(title)}</h1><p class="q">${esc(line)}</p><p class="url">${esc(url)}</p></div>${FIT}</body></html>`;
}

const dateEn = (iso) => new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));
const dateDe = (iso) => new Intl.DateTimeFormat('de-DE', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));
// Card screens: the app's own core screens first (home, reader, prayer, player), then the rest in capture order.
const RANK = ['Home', 'Bible reader', 'Prayer', 'Audio player', 'Reading plan', 'Content detail', 'Browse', 'Study', 'Chat', 'Progress', 'Giving'];
const rank = (s) => { const i = RANK.indexOf(s.screen_type); return i < 0 ? 99 : i; };
const screensOf = (app) => lib.screens.filter((s) => s.app_id === app.id && s.image && existsSync(join(PUB, s.image)));
const cardScreens = (app) => {
  const all = screensOf(app).map((s, i) => [s, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([s]) => s);
  const picked = [];
  for (const s of all) if (!picked.some((p) => p.screen_type === s.screen_type)) { picked.push(s); if (picked.length === 2) break; }
  return picked.length ? picked : all.slice(0, 2);
};
const firstSentence = (s) => { const t = String(s || '').trim(); const m = t.match(/^.{20,170}?[.!?](\s|$)/); return m ? m[0].trim() : t.slice(0, 160); };

function* jobs() {
  const homeShots = ['assets/stills/try-give-church.jpg', 'assets/stills/try-rhythm-weekly.jpg'];
  yield ['missional-home', card({ kicker: 'Patterns and an app library for faith apps', title: 'Apps that point to God', line: `${nPatterns} design patterns to try in a working phone, ${nApps} apps and ${en.format(nScreens)} annotated screens.`, shots: homeShots })];
  yield ['missional-home-de', card({ kicker: 'Gestaltungsmuster und App-Bibliothek für Glaubens-Apps', title: 'Apps, die auf Gott hinweisen', line: `${nPatterns} Gestaltungsmuster zum Ausprobieren, ${nApps} Apps und ${deN.format(nScreens)} annotierte Screenshots.`, url: 'missional.design/de', shots: homeShots })];
  yield ['missional-canvas', card({ kicker: 'Missional canvas', title: 'What really is the good news in our context?', line: 'A shared canvas for churches, Christian nonprofits and businesses.', url: 'missional.design/missional-canvas', place: 'assets/editorial/film/poster.jpg', pos: '60% center', credit: 'Still from our neighborhood film' })];
  // Cards the imported reference pages use (home: /patterns/ and its pages; default: everything else). Same art and
  // words as the reference's og_images.py, under the one public name (launch review B7).
  yield ['home', card({ kicker: 'Design patterns', title: 'Design for the moment someone reaches for God.', line: 'The real options side by side, with the Scripture, practice and research behind every choice.', url: 'missional.design/patterns', place: 'assets/brand/silicon-reaching-v1b.webp', pos: '40% 75%', credit: 'Generated editorial illustration' })];
  yield ['default', card({ kicker: 'A design reference', title: 'Missional by Design', line: 'For the people who build Bible, prayer and AI products.', url: 'missional.design', place: 'assets/brand/silicon-window-v7.webp', pos: '72% center', credit: 'Generated editorial illustration' })];
  const libShots = ['assets/stills/try-citations-inline.jpg', 'assets/stills/try-scope-life.jpg'];
  yield ['app-library', card({ kicker: 'App library', title: 'Faith apps, in practice', line: `${nApps} Bible and faith apps and ${en.format(nScreens)} screens, captured and annotated.`, url: 'missional.design/apps', shots: libShots })];
  // Launch announcement (blog post /blog/open/): the giving prototype is the way in.
  const openShots = ['assets/stills/try-give-church.jpg', 'assets/stills/try-give-quiet.jpg'];
  yield ['essay-open', card({ kicker: `Announcement · ${dateEn('2026-12-09')}`, title: 'Missional by Design is open', line: `Try 11 ways a faith app can ask for money, then browse ${nPatterns} patterns and ${nApps} apps.`, url: 'missional.design/blog/open', shots: openShots })];
  yield ['essay-open-de', card({ kicker: `Ankündigung · ${dateDe('2026-12-09')}`, title: 'Missional by Design ist online', line: `Elf Wege ausprobieren, wie eine Glaubens-App um Geld bitten kann. Dazu ${nPatterns} Gestaltungsmuster und ${nApps} Apps.`, url: 'missional.design/de/blog/open', shots: openShots })];
  yield ['press', card({ kicker: 'Press kit', title: 'Missional by Design', line: `${nPatterns} design patterns, ${nApps} apps and ${en.format(nScreens)} screens for teams building faith apps.`, url: 'missional.design/press', shots: homeShots })];
  const essays = [
    ['who-does-the-thinking', '2026-11-20', 'Who Does the Thinking?', 'AI help, Bible study and the parts of faith we shouldn’t hand over.', 'Wer denkt hier eigentlich?', 'KI-Hilfe, Bibelstudium und was wir im Glauben nicht aus der Hand geben sollten.'],
    ['which-rock', '2026-10-15', 'On Which Rock Are We Building?', 'AI, spiritual formation and the calling of Christian technologists.', 'Auf welchen Fels bauen wir?', 'KI, geistliche Prägung und die Berufung von Christen, die Technologie gestalten.'],
  ];
  for (const [slug, iso, t, s, tDe, sDe] of essays) {
    yield [`essay-${slug}`, card({ kicker: `Essay · ${dateEn(iso)}`, title: t, line: s, url: `missional.design/blog/${slug}` })];
    yield [`essay-${slug}-de`, card({ kicker: `Essay · ${dateDe(iso)}`, title: tDe, line: sDe, url: `missional.design/de/blog/${slug}` })];
  }
  for (const app of lib.apps) {
    const total = screensOf(app).length;
    if (!total) continue; // no captures: the page keeps the app-library card
    const shots = cardScreens(app).map((s) => s.image.replace(/^\//, ''));
    yield [`app-${app.slug}`, card({ kicker: `App library · ${total} research capture${total === 1 ? '' : 's'}`, title: app.name, line: firstSentence(app.description), url: `missional.design/apps/${app.slug}`, shots })];
  }
}

const only = new Set(process.argv.slice(2));
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
let n = 0;
for (const [name, html] of jobs()) {
  if (only.size && !only.has(name)) continue;
  await page.setContent(html, { waitUntil: 'load' });
  const png = join(OUT, `${name}.png`);
  await page.screenshot({ path: png });
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', png, '--out', join(OUT, `${name}.jpg`)], { stdio: 'ignore' });
  unlinkSync(png);
  n++;
}
await browser.close();
console.log(`${n} cards written to public/assets/og/`);
