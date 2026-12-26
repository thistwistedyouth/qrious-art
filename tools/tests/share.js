// SHARE THIS REPLAY, SHARE THIS IMAGE (26 Dec 2026, the switch `share`). Needs PHP's own server
// (php -d memory_limit=1024M -S 127.0.0.1:8791 -t public) and EMPTIES this computer's test folder and test shelf.
// A made-up drawing is put on the test shelf; a pretend phone (with a pretend share menu), a computer with none, a
// phone whose menu refuses the first time; the link followed as a friend would; the switch off.
// (SHOTS=/some/folder keeps pictures of the screen.) The server's refusals are in tools/locker-test.sh.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const B = (process.env.BASE || 'http://127.0.0.1:8791') + '/', SHOTS = process.env.SHOTS || '';
const ROOT = path.join(__dirname, '..', '..'), SHELF = path.join(ROOT, 'public', 'shelf');
let pass = 0, fail = 0;
function ok(what, good, extra) { console.log((good ? 'PASS  ' : 'FAIL  ') + what + (extra !== undefined && !good ? '  (' + JSON.stringify(extra) + ')' : '')); good ? pass++ : fail++; }
function wipe() {
  fs.rmSync(path.join(ROOT, 'qriousart-private'), { recursive: true, force: true });
  for (const d of ['art', 'retired']) fs.rmSync(path.join(SHELF, d), { recursive: true, force: true });
  fs.rmSync(path.join(SHELF, 'index.json'), { force: true });
}
const MENU = mode => {   // a pretend share menu: 'ok', or 'late' (refuses files once, as a slow tap does)
  window.shared = []; let no = mode === 'late';
  navigator.canShare = () => true;
  navigator.share = d => { if (d.files && no) { no = false; return Promise.reject(new DOMException('late', 'NotAllowedError')); }
    window.shared.push(d.files ? { file: d.files[0].name, type: d.files[0].type, size: d.files[0].size } : d); return Promise.resolve(); };
};
(async () => {
  wipe();
  const br = await chromium.launch();
  const mk = await (await br.newContext()).newPage();
  await mk.goto(B + 'replay.html'); await mk.waitForTimeout(500);
  const made = await mk.evaluate(() => { const d = QA.demoDoc(); delete d.demo; d.id = 'dfox'; d.title = 'Old name'; const P = QA.renderFinal(d), c = document.createElement('canvas'); c.width = d.w; c.height = d.h; P.render(c.getContext('2d')); P.free();
    const s = document.createElement('canvas'); s.width = 800; s.height = 600; s.getContext('2d').drawImage(c, 0, 0, 800, 600);
    const t = document.createElement('canvas'); t.width = 360; t.height = 270; t.getContext('2d').drawImage(c, 0, 0, 360, 270);
    return { doc: JSON.stringify(d), pic: s.toDataURL('image/jpeg', .85).split(',')[1], thumb: t.toDataURL('image/jpeg', .85).split(',')[1] }; });
  fs.mkdirSync(path.join(SHELF, 'art'), { recursive: true });
  fs.writeFileSync(path.join(SHELF, 'art', 'shelf_dfox.json'), made.doc);
  fs.writeFileSync(path.join(SHELF, 'art', 'shelf_dfox_a1.jpg'), Buffer.from(made.pic, 'base64'));
  fs.writeFileSync(path.join(SHELF, 'art', 'shelf_dfox_a1_s.jpg'), Buffer.from(made.thumb, 'base64'));
  const base = { day: '2026-12-26', on: { timeline: true, feed: true }, line: 'main' };
  fs.writeFileSync(path.join(SHELF, 'index.json'), JSON.stringify({ lines: [{ id: 'main', name: 'Main timeline' }, { id: 'community', name: 'Community timeline' }],
    art: [{ file: 'shelf_dfox.json', title: 'Sleeping Fox', pic: 'shelf_dfox_a1.jpg', thumb: 'shelf_dfox_a1_s.jpg', ...base }] }));
  const LINK = B + 'api/aj.php?a=share&d=dfox';
  async function open(where, o = {}) {
    const ctx = await br.newContext({ viewport: o.view || { width: 390, height: 844 }, isMobile: !o.view, hasTouch: !o.view, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
    if (o.menu) await ctx.addInitScript(MENU, o.menu); else await ctx.addInitScript(() => { try { Object.defineProperty(navigator, 'share', { value: undefined }); } catch (e) {} });
    if (o.off) await ctx.route('**/js/core.js*', async r => { const s = await r.fetch(); r.fulfill({ response: s, body: (await s.text()).replace('share: true,', 'share: false,') }); });
    const p = await ctx.newPage(); p.on('pageerror', e => { console.log('PAGEERR', e.message); fail++; });
    await p.goto(where.startsWith('http') ? where : B + where); await p.waitForTimeout(1200); return p;
  }
  const share = p => p.getByRole('button', { name: 'Share', exact: true });
  const rep = p => p.getByRole('button', { name: 'Share this replay' }).first(), img = p => p.getByRole('button', { name: /this image|Tap again to share/ }).first();

  let p = await open('replay.html?art=shelf_dfox.json', { menu: 'ok' });
  ok('The replay page has one Share button', await share(p).count() === 1);
  await share(p).click(); await rep(p).click(); await p.waitForTimeout(200);
  let s = await p.evaluate(() => window.shared);
  ok('Share this replay hands over the link, the name and a line', s.length === 1 && s[0].url === LINK && s[0].text === 'Sleeping Fox, by AJ. Watch it draw itself:', s);
  await img(p).click(); await p.waitForTimeout(600);
  s = await p.evaluate(() => window.shared);
  ok('Share this image hands over the public picture', s.length === 2 && s[1].file === 'sleeping-fox.jpg' && s[1].type === 'image/jpeg' && s[1].size > 1000, s);
  if (SHOTS) await p.screenshot({ path: SHOTS + '/share-replay.png' });
  ok('Nothing is wider than the phone', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.evaluate(() => { document.getElementById('skip').click(); const e = document.getElementById('speed'); e.value = 6; e.dispatchEvent(new Event('input')); });
  await p.waitForSelector('#endcard:not([hidden])', { timeout: 30000 });
  ok('Both buttons are on the end card too', await p.locator('#endcard button', { hasText: 'Share this' }).count() === 2);
  if (SHOTS) await p.screenshot({ path: SHOTS + '/share-end.png' });

  p = await open('replay.html?art=shelf_dfox.json', { menu: 'late' });
  await share(p).click(); await img(p).click(); await p.waitForTimeout(600);
  ok('A menu that refuses a slow tap asks for a second one', await img(p).textContent() === 'Tap again to share');
  await img(p).click(); await p.waitForTimeout(300);
  ok('and the second tap shares it', (await p.evaluate(() => window.shared.length)) === 1 && await img(p).textContent() === 'Share this image');

  p = await open('replay.html?art=shelf_dfox.json', { view: { width: 1280, height: 800 } });
  await share(p).click(); await rep(p).click(); await p.waitForTimeout(300);
  ok('A computer with no share menu copies the link', await p.evaluate(() => navigator.clipboard.readText()) === LINK);
  const [dl] = await Promise.all([p.waitForEvent('download'), img(p).click()]);
  ok('and saves the picture', dl.suggestedFilename() === 'sleeping-fox.jpg');

  p = await open(LINK);
  await p.waitForURL('**/replay.html?art=shelf_dfox.json&quick=1', { timeout: 5000 }).catch(() => {});
  ok('A friend who taps the link lands on the replay', /replay\.html\?art=shelf_dfox\.json&quick=1$/.test(p.url()), p.url());
  await p.waitForTimeout(800);
  const q = await p.evaluate(() => ({ t: document.getElementById('rTitle').textContent, skip: document.getElementById('skip').checked, play: document.getElementById('playBtn').textContent, sp: Number(document.getElementById('speed').value), len: document.getElementById('clock').textContent }));
  const m = q.len.split('/')[1].trim().split(':'), secs = (m[0] * 60 + +m[1]) / Math.pow(2, q.sp);
  ok('playing at once, no pauses, in about half a minute', q.t === 'Sleeping Fox' && q.skip && q.play === 'Pause' && secs <= 41, [q, secs]);

  for (const [where, tap] of [['index.html', '#heroPic, #galH ~ * img, .gal img'], ['timeline.html?line=main&see=shelf_dfox.json', '']]) {
    p = await open(where, { menu: 'ok' }); await p.waitForTimeout(1200);
    if (tap && !await p.locator('.pic-dlg[open]').count()) { for (const el of await p.locator('main img:visible').all()) { await el.click().catch(() => {}); await p.waitForTimeout(400); if (await p.locator('.pic-dlg[open]').count()) break; } }
    const box = p.locator('.pic-dlg[open]');
    ok(where.split('?')[0] + ': the big picture has Share', await box.count() === 1 && await box.getByRole('button', { name: 'Share', exact: true }).count() === 1);
    await box.getByRole('button', { name: 'Share', exact: true }).click(); await box.getByRole('button', { name: 'Share this replay' }).click(); await p.waitForTimeout(200);
    ok('  and it shares the right drawing', ((await p.evaluate(() => window.shared))[0] || {}).url === LINK);
    if (SHOTS) await p.screenshot({ path: SHOTS + '/share-' + where.split('.')[0] + '.png' });
  }
  p = await open('replay.html', { menu: 'ok' });
  ok('The example, which is not on show, has no Share', await share(p).count() === 0);
  p = await open('replay.html?art=shelf_dfox.json', { menu: 'ok', off: true });
  ok('Switch off: no Share anywhere', await p.locator('button', { hasText: 'Share' }).count() === 0);
  await br.close(); wipe();
  console.log('\n' + pass + ' passed, ' + fail + ' failed.'); process.exit(fail ? 1 : 0);
})();
