// THE MAIN SITE (the run mainsite, leg 1, 28 Dec 2026; docs/ideas/mainsite.md).
// ON THIS COMPUTER ONLY. Needs nothing started first: it starts its own server (port 8797) in a folder of its own,
// on the very copy the upload makes for the first address when the setting says "front": the project's files
// stamped "front", with the main site's own files (main/) laid over them. Everything drawn is made up.
//
// It walks the main site as a visitor's device meets it:
//   1. THE FRONT DOOR: it opens, in three looks, with no fault on the page; it asks the server nothing and loads
//      nothing from another address; the demo drawing draws itself once its picture is in view, on a pretend phone
//      too (28 Dec 2026), zooms slowly and ends on the Dog alone; never by itself for a visitor who asked for less motion.
//   2. A TEST DRAWING: Draw something now, a few strokes, Saved; the front door then offers to carry on with it.
//   3. THREE AT A TIME: with three drawings kept, a new one is not started, and the three still open.
//   4. THE PAGES OF THE MAIN SITE: My timeline (no word of signing in), a replay of a demo piece, its step cards.
//   5. EVERY OTHER PAGE STILL GOES ON to AJ's address with the rest of its address whole, an invitation's word
//      among it, and a device that keeps drawings is not held up on the way.
//   6. THE SERVER'S PROGRAM there still says "moved": a share link is forwarded and a change is refused.
//   7. THE SWITCH `front`, off: the same copy forwards every page again, the front door too.
//   8. THE SMALL PRINT (leg 2, the switch `smallprint`). Off, as a draft is: the front door does not point at it and
//      the page goes on to AJ's address like any other. On: the page opens, is words only, gives the address to
//      write to, and asks the server nothing.
// Run: node tools/tests/front.js        (SHOTS=/some/folder keeps pictures of the screen)
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.join(__dirname, '..', '..');
const PORT = 8797, HERE = 'http://localhost:' + PORT, BASE = HERE + '/', AJ = 'http://aj.localhost:8798';
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-front-')), SITE = path.join(WORK, 'public');
const SHOTS = process.env.SHOTS || '';
let pass = 0, fail = 0, server = null;
function ok(what, good, extra) { console.log((good ? 'PASS  ' : 'FAIL  ') + what + (extra !== undefined && !good ? '  (' + JSON.stringify(extra).slice(0, 500) + ')' : '')); good ? pass++ : fail++; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function shot(pg, name) { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'front-' + name + '.png') }); }

(async () => {
  fs.cpSync(path.join(ROOT, 'public'), SITE, { recursive: true, filter: s => !/[\\/]api[\\/]private/.test(s) && !/[\\/]shelf[\\/](art|index\.json)/.test(s) });
  execFileSync('node', [path.join(ROOT, 'tools', 'address.js'), '--stamp', SITE, '--as', HERE, '--mode', 'front', '--to', AJ], { stdio: 'pipe' });
  server = spawn('php', ['-d', 'memory_limit=1024M', '-S', '127.0.0.1:' + PORT, '-t', SITE], { stdio: 'ignore' });
  for (let i = 0; i < 60; i++) { try { await fetch(BASE + 'img/dawg.jpg'); break; } catch (e) { await sleep(100); } }
  const browser = await chromium.launch();

  // A page that notes every fault, every question to the server, and every address that is not this one.
  async function fresh(opts) {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1200, height: 860 } }, opts || {}));
    const seen = { faults: [], server: [], away: [], art: [] };
    await ctx.route(AJ + '/**', r => r.fulfill({ contentType: 'text/html', body: '<title>AJ</title><p>AJ</p>' }));
    const pg = await ctx.newPage();
    pg.on('console', m => { if (m.type() === 'error') seen.faults.push(m.text().slice(0, 200)); });
    pg.on('pageerror', e => seen.faults.push('PAGE ' + String(e.message).slice(0, 200)));
    pg.on('request', r => {
      const u = r.url();
      if (/^data:|^blob:/.test(u)) return;
      if (u.indexOf(HERE + '/') !== 0) { seen.away.push(u); return; }
      if (/\/api\/|\/shelf\//.test(u)) seen.server.push(u.slice(HERE.length));
      if (/\/art\/.*qriousart\.json/.test(u)) seen.art.push(u.slice(HERE.length));
    });
    return { ctx, pg, seen };
  }
  async function stroke(pg, n, from) {
    const b = await pg.locator('#view').boundingBox();
    for (let k = 0; k < n; k++) {
      const y = b.y + 60 + ((from || 0) + k) * 22;
      await pg.mouse.move(b.x + 90, y); await pg.mouse.down();
      for (let i = 1; i <= 8; i++) await pg.mouse.move(b.x + 90 + i * 28, y + (i % 2) * 7);
      await pg.mouse.up();
      await pg.waitForTimeout(160);
    }
  }
  const count = pg => pg.evaluate(() => QA.store.list().then(l => l.length));
  // Waits until the drawing open in the studio is kept on the device with at least n strokes, and the studio says Saved.
  async function saved(pg, n) {
    for (let i = 0; i < 80; i++) {
      const good = await pg.evaluate(n => {
        const id = new URLSearchParams(location.search).get('id'), m = document.getElementById('saveMark');
        if (!id || !m || m.textContent !== 'Saved') return false;
        return QA.store.get(id).then(d => !!d && d.log.filter(o => o.k === 's').length >= n);
      }, n).catch(() => false);
      if (good) return true;
      await sleep(250);
    }
    return false;
  }

  // ---------- 1. the front door ----------
  let { ctx, pg, seen } = await fresh();
  await pg.goto(BASE);
  ok('The front door opens and says what it is.', /every drawing remembers/i.test(await pg.title()) && (await pg.locator('h1').textContent()).indexOf('remembers') !== -1);
  ok('The top speaks of a sketchbook and of drawing along, and promises no drawing together.', await pg.evaluate(() => { var t = document.querySelector('.hero-words').textContent; return /sketchbook in your browser/.test(t) && /sketchbook that replays every stroke/.test(t) && /draw along with someone else's lines/.test(t) && !/together/i.test(t); }));
  ok('The page says it is the main site, in the paper look.', await pg.evaluate(() => QA.FRONT === true && document.documentElement.getAttribute('data-look') === 'paper'));
  await pg.waitForSelector('#heroBox canvas', { timeout: 15000 }).catch(() => {});
  ok('On a computer the demo drawing starts drawing itself.', await pg.locator('#heroBox canvas').count() === 1 && (await pg.locator('#heroWatch').textContent()) === 'Pause');
  await pg.waitForTimeout(1500);
  const inked = await pg.evaluate(() => { const c = document.querySelector('#heroBox canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4 * 97) if (d[i] < 200 || d[i + 1] < 200 || d[i + 2] < 200) n++; return n; });
  ok('Strokes are landing on its paper.', inked > 5, inked);
  await pg.click('#heroWatch');
  ok('A tap pauses it, and a second carries on.', (await pg.locator('#heroWatch').textContent()) === 'Carry on');
  await pg.click('#heroWatch');
  await shot(pg, 'door');
  await pg.click('.l-ink');
  ok('A tap changes the look.', await pg.evaluate(() => document.documentElement.getAttribute('data-look')) === 'ink');
  await pg.reload();
  ok('The look is remembered, in the settings the site already keeps and nowhere new.', await pg.evaluate(() => document.documentElement.getAttribute('data-look') === 'ink' && JSON.stringify(Object.keys(localStorage)) === '["qa-settings"]'), await pg.evaluate(() => Object.keys(localStorage)));
  await pg.click('.l-pop'); await shot(pg, 'pop'); await pg.click('.l-paper');
  ok('The door to AJ\'s gallery leads to the address this copy says her site lives at.', await pg.evaluate(a => Array.from(document.querySelectorAll('a[data-aj]')).every(x => x.href === a + '/'), AJ));
  ok('The letter address is made from this address, not typed by hand.', await pg.evaluate(() => document.querySelector('a[data-mail]').href === 'mailto:info@' + location.host));
  ok('The price box says memberships open soon, and nothing on the page takes money or a name.', await pg.evaluate(() => /open soon/i.test(document.querySelector('.soon').textContent) && !document.querySelector('form, input, select, textarea')));
  ok('The front door asked the server nothing.', seen.server.length === 0, seen.server);
  ok('Nothing was loaded from another address.', seen.away.length === 0, seen.away);
  ok('No fault on the front door.', seen.faults.length === 0, seen.faults);
  await ctx.close();

  // A pretend phone (28 Dec 2026, Clive: "make the fromt page auto draw"): the finished picture, and nothing heavy
  // fetched, until the picture is in view. Then it draws itself, the zoom is not hurried, and it ends on the Dog alone.
  ({ ctx, pg, seen } = await fresh({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }));
  await pg.goto(BASE);
  await pg.waitForTimeout(2500);
  ok('On a phone, at the top of the page, the finished picture shows and no drawing file is fetched.', await pg.locator('#heroBox img').count() === 1 && await pg.locator('#heroBox canvas').count() === 0 && seen.art.length === 0, seen.art);
  await shot(pg, 'phone');
  await pg.evaluate(() => document.getElementById('hero').scrollIntoView({ block: 'center' }));
  await pg.waitForSelector('#heroBox canvas', { timeout: 15000 }).catch(() => {});
  ok('Scrolled into view on a phone, the drawing starts drawing itself.', await pg.locator('#heroBox canvas').count() === 1 && (await pg.locator('#heroWatch').textContent()) === 'Pause');
  const began = Date.now();
  await pg.waitForFunction(() => document.getElementById('heroWatch').textContent === 'Watch it again', null, { timeout: 100000 }).catch(() => {});
  const took = Date.now() - began;
  ok('It draws to its end, in about 40 seconds, and the one drawing file was fetched once.', (await pg.locator('#heroWatch').textContent()) === 'Watch it again' && took > 30000 && took < 70000 && seen.art.length === 1, [took, seen.art]);
  await shot(pg, 'phone-end');
  // The end is the Dog alone: inside the zoom box the picture is the first level's, with nothing of the Apple on it.
  const end = await pg.evaluate(async () => {
    const d = await (await fetch('art/dawg.qriousart.json')).json(), L = QA.levels(d), b = QA.zoomBox(L[0]);
    const c = document.createElement('canvas'); c.width = d.w; c.height = d.h;
    const P = QA.renderFinal(L[0]); P.render(c.getContext('2d')); P.free();
    const x = Math.floor(b.x), y = Math.floor(b.y), w = Math.floor(b.w), h = Math.floor(b.h);
    const want = c.getContext('2d').getImageData(x, y, w, h).data, got = document.querySelector('#heroBox canvas').getContext('2d').getImageData(x, y, w, h).data;
    let off = 0;
    for (let i = 0; i < want.length; i += 4) if (Math.abs(want[i] - got[i]) + Math.abs(want[i + 1] - got[i + 1]) + Math.abs(want[i + 2] - got[i + 2]) > 30) off++;
    // The journey laid out three ways: asked for a slow zoom, the quick replay as it was, and the full replay as it was.
    const lens = o => {
      const j = QA.replayer(d, document.createElement('canvas'), o), r = {};
      j.segs.forEach(s => { if (s.kind !== 'draw') r[s.kind] = (r[s.kind] || 0) + s.len; });
      r.slow = j.slow(); r.fade = j.segs.filter(s => s.kind === 'draw').map(s => s.fade).join(' ');
      j.destroy();
      return r;
    };
    const plans = { asked: lens({ skip: true, zoom: 2, bare: true }), quick: lens({ skip: true }), full: lens({}) };
    // A slow zoom is not hurried: 50 times the speed, set down in the middle of the hold, and 1.5 seconds later.
    // (The middle, not its first moment: a first frame may step back, on a busy computer by a tenth of a second and more,
    // into the drawing before, which is then drawn again from its start. Found 28 and 29 Dec 2026, an older quirk, not mended.)
    const j = QA.replayer(d, document.createElement('canvas'), { skip: true, speed: 50, zoom: 2, bare: true }), at = j.segs[1].t0 + 500;
    j.seek(at); j.play();
    await new Promise(r => setTimeout(r, 1500));
    const moved = j.clock - at;
    j.destroy();
    return { levels: L.length, off: off, of: want.length / 4, plans: plans, moved: Math.round(moved) };
  });
  ok('It ends on the Dog alone: nothing of the Apple is left in the zoom box.', end.levels === 2 && end.off < end.of / 100, [end.levels, end.off, end.of]);
  ok('Asked for a slow zoom, the glide in lasts 6 seconds and the way out 2, the holds are whole, and the fade is its full 2.5.',
    JSON.stringify(end.plans.asked) === '{"hold":1900,"glide":6000,"out":2000,"slow":9900,"fade":"0 2500"}', end.plans.asked);
  ok('Not asked, the journey is laid out exactly as it was, quick and full.',
    JSON.stringify(end.plans.quick) === '{"hold":600,"glide":1500,"out":500,"slow":0,"fade":"0 1250"}' && JSON.stringify(end.plans.full) === '{"hold":1900,"glide":3000,"out":1000,"slow":0,"fade":"0 2500"}', [end.plans.quick, end.plans.full]);
  ok('The speed does not hurry a slow zoom.', end.moved > 200 && end.moved < 3000, end.moved);
  ok('No fault on the phone.', seen.faults.length === 0, seen.faults);
  await ctx.close();

  // A visitor who asked their device for less motion: the picture is in view, and nothing draws until it is asked for.
  ({ ctx, pg, seen } = await fresh({ reducedMotion: 'reduce' }));
  await pg.goto(BASE);
  await pg.waitForTimeout(3000);
  ok('Asked for less motion, the finished picture stays and no drawing file is fetched.', await pg.locator('#heroBox img').count() === 1 && await pg.locator('#heroBox canvas').count() === 0 && seen.art.length === 0, seen.art);
  await pg.click('#heroWatch');
  await pg.waitForSelector('#heroBox canvas', { timeout: 15000 }).catch(() => {});
  ok('A tap on "Watch it being drawn" still draws it.', await pg.locator('#heroBox canvas').count() === 1 && seen.art.length === 1);
  await ctx.close();

  // ---------- 2. a test drawing ----------
  ({ ctx, pg, seen } = await fresh());
  await pg.goto(BASE);
  ok('A device that keeps nothing is not offered "Carry on drawing".', await pg.locator('#mine').isHidden());
  await pg.click('.hero .btn.go');
  await pg.waitForSelector('#newDlg[open]');
  ok('"Draw something now" opens the studio on a new drawing.', /studio\.html$/.test(pg.url()));
  await pg.click('#newStart');
  await pg.waitForTimeout(500);
  await stroke(pg, 4);
  ok('Four strokes are drawn and the studio says Saved.', await saved(pg, 4) && await count(pg) === 1);
  const first = new URL(pg.url()).searchParams.get('id');
  ok('The studio has no sign-in button at the main site.', await pg.locator('.lk-btn, .aj-btn').count() === 0);
  await shot(pg, 'studio');
  await pg.goto(BASE);
  await pg.waitForSelector('#mine:not([hidden])', { timeout: 8000 }).catch(() => {});
  ok('Back at the front door, "Carry on drawing" shows the drawing.', await pg.locator('#mineStrip .mine-item').count() === 1 && (await pg.locator('#mineStrip .mine-item').getAttribute('href')) === 'studio.html?id=' + first);

  // ---------- 3. three at a time ----------
  await pg.goto(BASE + 'studio.html'); await pg.waitForSelector('#newDlg[open]'); await pg.click('#newStart'); await pg.waitForTimeout(400); await stroke(pg, 2);
  await saved(pg, 2);
  await pg.goto(BASE + 'studio.html?along=art&ref=apple.qriousart.json');
  await pg.waitForFunction(() => /[?&]id=/.test(location.search), null, { timeout: 30000 }).catch(() => {});
  ok('Drawing along with the Apple starts a drawing with its steps.', /Step 1 of \d+/.test(await pg.locator('#alongNum').textContent().catch(() => '')) , await pg.locator('#alongNum').textContent().catch(() => ''));
  await stroke(pg, 2);
  await saved(pg, 2);
  ok('The device now keeps three drawings.', await count(pg) === 3, await count(pg));
  await pg.goto(BASE + 'studio.html');
  await pg.waitForSelector('#frontDlg[open]', { timeout: 8000 }).catch(() => {});
  ok('A fourth is not started: the studio says three are kept, and offers the way to them.', await pg.locator('#frontDlg[open]').count() === 1 && await pg.locator('#newDlg[open]').count() === 0 && await pg.locator('#frontDlg a[href="timeline.html?who=mine"]').count() === 1);
  await shot(pg, 'three');
  await pg.goto(BASE + 'studio.html?along=art&ref=apple.qriousart.json');
  await pg.waitForSelector('#frontDlg[open]', { timeout: 8000 }).catch(() => {});
  ok('Nor by the draw-along door.', await pg.locator('#frontDlg[open]').count() === 1 && await count(pg) === 3);
  await pg.goto(BASE + 'studio.html?id=' + first);
  await pg.waitForTimeout(1200);
  await stroke(pg, 1, 6);
  await saved(pg, 5);
  ok('A drawing already kept still opens and takes another stroke.', await pg.evaluate(id => QA.store.get(id).then(d => d.log.filter(o => o.k === 's').length), first) === 5 && await pg.locator('#frontDlg[open]').count() === 0);

  // ---------- 4. the pages of the main site ----------
  await pg.goto(BASE + 'timeline.html?who=mine');
  await pg.waitForSelector('.tl-backup, .piece', { timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(800);
  const words = await pg.evaluate(() => document.body.innerText);
  ok('My timeline shows the three drawings.', (await pg.locator('#tlCount').textContent()) === '3 pieces' && /Draw along: Apple/.test(await pg.locator('#timeline').innerText()), await pg.locator('#tlCount').textContent());
  // (With BOTH switches of the run accounts on, the front door points at accounts, and so does this box: one link, to the account page.)
  const joinOpen = await pg.evaluate(() => QA.isOn('accounts') && QA.isOn('joinopen'));
  const offers = await pg.evaluate(() => Array.from(document.querySelectorAll('#backupBox a, .tl-backup a')).map(a => a.getAttribute('href')));
  ok(joinOpen ? 'It speaks of this device and a backup file, and the only sign-in it offers is the main site\'s own account page.' : 'It speaks of this device and a backup file, and does not offer a sign-in.',
    /Kept on this device/.test(words) && !/not signed in|have a login|locker|sketchbook login/i.test(words) && (joinOpen ? /make a free account/.test(words) && offers.every(h => h === 'account.html') : !/Sign in/i.test(words)), offers);
  ok('Its header drops "by AJ" and the parts that live only at AJ\'s address.', await pg.evaluate(() => ['.site-head .byline', '.site-head .navlink[href="paper.html"]', '.site-head .navlink[href="doodles.html"]', '.site-head .navlink[href="pads.html"]'].every(s => { const e = document.querySelector(s); return !e || getComputedStyle(e).display === 'none'; })));
  await shot(pg, 'mine');
  await pg.goto(BASE + 'timeline.html?line=main');
  await pg.waitForTimeout(1500);
  const main = await pg.locator('#timeline').innerText().catch(() => '');
  ok('The Main timeline shows the two pieces put in the project for the main site, AJ\'s, and no other.', (await pg.locator('#tlCount').textContent()) === '2 pieces' && /Apple/.test(main) && /Dawg/.test(main), [await pg.locator('#tlCount').textContent(), main.slice(0, 200)]);
  await pg.goto(BASE + 'replay.html?art=dawg.qriousart.json&quick=1');
  await pg.waitForTimeout(3000);
  ok('A demo piece replays on the replay page.', await pg.locator('#canvas').isVisible() && await pg.locator('#rMsg').isHidden());
  await pg.goto(BASE + 'lesson.html?art=apple.qriousart.json');
  await pg.waitForSelector('.step-card', { timeout: 30000 }).catch(() => {});
  ok('The Apple shows as step cards.', await pg.locator('.step-card').count() > 3, await pg.locator('.step-card').count());
  await pg.goto(BASE + 'move.html');
  await pg.waitForTimeout(600);
  ok('"Move my things" still opens at the first address.', /move\.html$/.test(pg.url()) && /Move my things/.test(await pg.title()));
  ok('None of these pages asked the server anything.', seen.server.length === 0, seen.server);
  ok('None loaded anything from another address.', seen.away.length === 0, seen.away);
  ok('No fault on any of them.', seen.faults.length === 0, seen.faults);

  // ---------- 5. every other page still goes on to AJ's address ----------
  // (this device keeps three drawings: it must not be held up at "Move my things" on the way)
  for (const [from, to] of [['locker.html#join=made-up-word', '/locker.html#join=made-up-word'], ['paper.html', '/paper.html'], ['pads.html?x=1', '/pads.html?x=1'], ['signin.html', '/signin.html'], ['doodles.html', '/doodles.html'], ['paper-replay.html?p=a.json', '/paper-replay.html?p=a.json']]) {
    await pg.goto(BASE + from).catch(() => {});
    await pg.waitForURL(u => String(u).indexOf(AJ) === 0, { timeout: 8000 }).catch(() => {});
    ok(from.split(/[?#]/)[0] + ' goes on to the same place at AJ\'s address.', pg.url() === AJ + to, pg.url());
  }
  await ctx.close();

  // ---------- 6. the server's program there still says "moved" ----------
  let r = await fetch(BASE + 'api/aj.php?a=share&d=shelf_abc123', { redirect: 'manual' });
  ok('A share link is forwarded to the same link at AJ\'s address.', r.status === 302 && r.headers.get('location') === AJ + '/api/aj.php?a=share&d=shelf_abc123', [r.status, r.headers.get('location')]);
  r = await fetch(BASE + 'api/aj.php?a=locker-in', { method: 'POST', headers: { 'X-QriousArt': '1', 'Content-Type': 'application/json' }, body: '{"name":"x","password":"y"}' });
  const j = await r.json().catch(() => ({}));
  ok('A sign-in there is refused before anything is looked at: "moved".', r.status === 410 && j.error === 'moved', [r.status, j]);
  ok('No private folder was made by any of this.', !fs.existsSync(path.join(WORK, 'qriousart-private')) && !fs.existsSync(path.join(SITE, 'api', 'private')));

  // ---------- 8. the small print (the switch `smallprint`): off as it stands, then on ----------
  {
    const coreF = path.join(SITE, 'js', 'core.js'), before = fs.readFileSync(coreF, 'utf8');
    const on = /^    smallprint: true,/m.test(before);
    ({ ctx, pg, seen } = await fresh());
    await pg.goto(BASE);
    await pg.waitForTimeout(500);
    if (!on) ok('With the small print\'s switch off, the front door does not point at it.', await pg.locator('[data-small]').count() === 2 && await pg.locator('[data-small]:visible').count() === 0);
    if (!on) {
      await pg.goto(BASE + 'smallprint.html').catch(() => {});
      await pg.waitForURL(u => String(u).indexOf(AJ) === 0, { timeout: 8000 }).catch(() => {});
      ok('And the page itself goes on to AJ\'s address, like any page that is not the main site\'s.', pg.url() === AJ + '/smallprint.html', pg.url());
    }
    await ctx.close();
    fs.writeFileSync(coreF, before.replace(/^    smallprint: (true|false),/m, '    smallprint: true,'));
    ({ ctx, pg, seen } = await fresh());
    await pg.goto(BASE);
    await pg.waitForTimeout(500);
    ok('With it on, the foot of the front door links to the small print.', await pg.locator('.foot a[data-small]:visible').count() === 1);
    await pg.click('.foot a[data-small]');
    await pg.waitForTimeout(600);
    ok('The small print opens at the first address.', pg.url() === BASE + 'smallprint.html' && /small print/i.test(await pg.title()), pg.url());
    const sp = await pg.evaluate(() => document.body.innerText);
    ok('It has its four parts.', ['The short version', 'Who we are', 'Your privacy', 'The terms'].every(h => sp.indexOf(h) !== -1));
    ok('It gives the address to write to, made from the site\'s own address.', await pg.locator('#who a[data-mail], #main a[data-mail]').first().getAttribute('href') === 'mailto:info@localhost:' + PORT);
    ok('It has no form and nothing to type into.', await pg.locator('form, input, textarea, select, iframe').count() === 0);
    ok('It takes the look chosen.', ['paper', 'ink', 'pop'].indexOf(await pg.evaluate(() => document.documentElement.getAttribute('data-look'))) !== -1 && await pg.locator('#looks button').count() === 3);
    ok('It asked the server nothing, loaded nothing from elsewhere, and has no fault.', seen.server.length === 0 && seen.away.length === 0 && seen.faults.length === 0, [seen.server, seen.away, seen.faults]);
    await shot(pg, 'smallprint');
    ({ ctx, pg, seen } = await fresh({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }));
    await pg.goto(BASE + 'smallprint.html');
    await pg.waitForTimeout(500);
    ok('On a phone nothing on it is wider than the screen.', await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), await pg.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]));
    await ctx.close();
    fs.writeFileSync(coreF, before);
  }

  // ---------- 7. the switch `front`, off: the same copy forwards everything again, the front door too ----------
  const core = path.join(SITE, 'js', 'core.js'), was = fs.readFileSync(core, 'utf8');
  ok('The switch is there to turn.', was.split('    front: true,').length === 2);
  fs.writeFileSync(core, was.replace('    front: true,', '    front: false,'));
  ({ ctx, pg, seen } = await fresh());
  await pg.goto(BASE).catch(() => {});
  await pg.waitForURL(u => String(u).indexOf(AJ) === 0, { timeout: 8000 }).catch(() => {});
  ok('With the switch off, the front door goes on to AJ\'s address, as the forwarding copy did.', pg.url() === AJ + '/', pg.url());
  await pg.goto(BASE + 'studio.html').catch(() => {});
  await pg.waitForURL(u => String(u).indexOf(AJ) === 0, { timeout: 8000 }).catch(() => {});
  ok('And so does the studio.', pg.url() === AJ + '/studio.html', pg.url());
  ok('Nothing was asked of the server on the way.', seen.server.length === 0, seen.server);
  await ctx.close();

  await browser.close();
  server.kill();
  fs.rmSync(WORK, { recursive: true, force: true });
  console.log('\n' + pass + ' passed, ' + fail + ' failed.');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); if (server) server.kill(); process.exit(1); });
