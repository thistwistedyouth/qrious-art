// AJ'S STUDIO FOR AJ AND HER FRIENDS ONLY (the run mainsite, 28 Dec 2026, the switch `friendsonly`; docs/ideas/mainsite.md).
// ON THIS COMPUTER ONLY. Needs nothing started first: it starts its own server (port 8799) in a folder of its own,
// on a copy of the site stamped as it is where it lives ONCE THE MAIN SITE IS LIVE (--main). Everything is made up:
// the drawings, the password (made by chance, never printed).
//
//   1. BEFORE the main site is live (QA.MAIN empty) nothing changes: anyone starts a drawing.
//   2. ONCE IT IS LIVE, someone not signed in is not started on a new drawing, by the studio's door or the
//      draw-along door: a notice shows the way to the main site, AJ's front page and My timeline. The server is
//      asked nothing for it.
//   3. A drawing the device ALREADY KEEPS still opens and takes a stroke.
//   4. SIGNED IN (a made-up AJ) the studio starts a new drawing as it always did.
//   5. If the server does not answer, a device that has signed in before is not turned away.
//   6. THE SWITCH off: anyone starts a drawing again.
// Run: node tools/tests/friendsonly.js
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..');
const PORT = 8799, HERE = 'http://localhost:' + PORT, BASE = HERE + '/', MAIN = 'http://main.localhost:8800';
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-only-')), SITE = path.join(WORK, 'site', 'public');
const PW = 't-' + crypto.randomBytes(9).toString('hex');
let pass = 0, fail = 0, server = null;
function ok(what, good, extra) { console.log((good ? 'PASS  ' : 'FAIL  ') + what + (extra !== undefined && !good ? '  (' + JSON.stringify(extra).slice(0, 500) + ')' : '')); good ? pass++ : fail++; }
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(path.dirname(SITE), { recursive: true });
  fs.cpSync(path.join(ROOT, 'public'), SITE, { recursive: true, filter: s => !/[\\/]api[\\/]private/.test(s) && !/[\\/]shelf[\\/](art|index\.json)/.test(s) });
  execFileSync('node', [path.join(ROOT, 'tools', 'address.js'), '--stamp', SITE, '--as', HERE, '--main', MAIN], { stdio: 'pipe' });
  const live = fs.readFileSync(path.join(SITE, 'js', 'core.js'), 'utf8');
  ok('The copy says where the main site is, in the one line the address tool writes.', live.split('  QA.MAIN = "' + MAIN + '";').length === 2);
  server = spawn('php', ['-d', 'memory_limit=1024M', '-S', '127.0.0.1:' + PORT, '-t', SITE], { stdio: 'ignore' });
  for (let i = 0; i < 60; i++) { try { await fetch(BASE + 'api/aj.php?a=ping'); break; } catch (e) { await sleep(100); } }
  const browser = await chromium.launch();

  // The first script is handed to the page from here, so one device can meet the site before and after.
  let core = live.replace('  QA.MAIN = "' + MAIN + '";', '  QA.MAIN = "";'), down = false;
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 860 } });
  await ctx.route('**/js/core.js*', r => r.fulfill({ contentType: 'application/javascript', body: core }));
  await ctx.route('**/api/aj.php*', r => down ? r.abort() : r.continue());
  await ctx.route(MAIN + '/**', r => r.fulfill({ contentType: 'text/html', body: '<title>main</title>' }));
  const pg = await ctx.newPage();
  const faults = [], asked = [];
  pg.on('pageerror', e => faults.push(String(e.message).slice(0, 200)));
  pg.on('request', r => { if (/\/api\//.test(r.url())) asked.push(r.url().slice(HERE.length)); });
  async function stroke(n, from) {
    const b = await pg.locator('#view').boundingBox();
    for (let k = 0; k < n; k++) {
      const y = b.y + 60 + ((from || 0) + k) * 22;
      await pg.mouse.move(b.x + 90, y); await pg.mouse.down();
      for (let i = 1; i <= 8; i++) await pg.mouse.move(b.x + 90 + i * 28, y + (i % 2) * 7);
      await pg.mouse.up();
      await pg.waitForTimeout(160);
    }
  }
  async function saved(n) {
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
  // Which of the two shows: the paper chooser (a new drawing is starting) or the notice.
  async function door(url) {
    await pg.goto(BASE + url);
    await pg.waitForSelector('#newDlg[open], #onlyDlg[open]', { timeout: 30000 }).catch(() => {});
    return (await pg.locator('#onlyDlg[open]').count()) ? 'notice' : (await pg.locator('#newDlg[open]').count()) ? 'new' : 'neither';
  }

  // ---------- 1. before the main site is live ----------
  ok('Before the main site is live, anyone is started on a new drawing.', await door('studio.html') === 'new' && await pg.evaluate(() => QA.FRIENDS_ONLY === false));
  await pg.click('#newStart'); await pg.waitForTimeout(400); await stroke(3);
  ok('A visitor draws three strokes and they are kept on the device.', await saved(3));
  const id = new URL(pg.url()).searchParams.get('id');

  // ---------- 2. once it is live, not signed in ----------
  core = live; asked.length = 0;
  ok('Once it is live, someone not signed in is shown the notice, not a new drawing.', await door('studio.html') === 'notice' && await pg.evaluate(() => QA.FRIENDS_ONLY === true));
  ok('The notice says whose studio it is and names the main site.', /AJ and her friends/.test(await pg.locator('#onlyH').textContent()) && (await pg.locator('#onlyDlg').innerText()).indexOf('main.localhost:8800') !== -1);
  ok('Its three ways on: the main site\'s studio, AJ\'s front page, My timeline. No link to the sign-in page itself.', await pg.evaluate(m => {
    const h = Array.from(document.querySelectorAll('#onlyDlg a')).map(a => a.getAttribute('href'));
    return h.length === 3 && h.indexOf(m + '/studio.html') !== -1 && h.indexOf('index.html') !== -1 && h.indexOf('timeline.html?who=mine') !== -1;
  }, MAIN));
  ok('The draw-along door is held the same way.', await door('studio.html?along=demo') === 'notice');
  ok('Nothing was made on the device by being turned away.', await pg.evaluate(() => QA.store.list().then(l => l.length)) === 1);
  ok('The server was asked nothing: this device has never signed in.', asked.length === 0, asked);
  await pg.goto(BASE + 'studio.html');
  await pg.waitForSelector('#onlyDlg[open]');
  await Promise.all([pg.waitForURL(u => String(u).indexOf(MAIN) === 0, { timeout: 8000 }).catch(() => {}), pg.click('#onlyDlg a.primary')]);
  ok('"Draw at" the main site leads to its studio.', pg.url() === MAIN + '/studio.html', pg.url());

  // ---------- 3. a drawing the device already keeps ----------
  await pg.goto(BASE + 'studio.html?id=' + id);
  await pg.waitForTimeout(1500);
  ok('A drawing the device already keeps opens, with no notice.', await pg.locator('#onlyDlg[open]').count() === 0 && await pg.locator('#newDlg[open]').count() === 0);
  await stroke(1, 5);
  ok('And it takes another stroke.', await saved(4));
  await pg.goto(BASE + 'timeline.html?who=mine');
  await pg.waitForTimeout(1200);
  ok('It is on My timeline, where the Sign in link for an invited friend is.', (await pg.locator('#tlCount').textContent()) === '1 piece' && await pg.locator('#backupBox a[href="locker.html"]').count() === 1, await pg.locator('#tlCount').textContent());

  // ---------- 4. signed in ----------
  await pg.goto(BASE + 'index.html');
  ok('A made-up AJ signs in.', (await pg.evaluate(pw => QA.aj.setup(pw), PW)).signedIn === true);
  ok('Signed in, the studio starts a new drawing as it always did.', await door('studio.html') === 'new');
  ok('And the draw-along door opens.', await (async () => { await pg.goto(BASE + 'studio.html?along=demo'); await pg.waitForFunction(() => /[?&]id=/.test(location.search), null, { timeout: 30000 }).catch(() => {}); return /[?&]id=/.test(pg.url()) && await pg.locator('#onlyDlg[open]').count() === 0; })());

  // ---------- 5. the server does not answer ----------
  down = true;
  ok('If the server does not answer, a device that has signed in before is not turned away.', await door('studio.html') === 'new');
  down = false;

  // ---------- 6. signed out again, then the switch off ----------
  await pg.goto(BASE + 'index.html');
  await pg.evaluate(() => QA.aj.signOut());
  ok('Signed out again, the notice is back.', await door('studio.html') === 'notice');
  core = live.replace('    friendsonly: true,', '    friendsonly: false,');
  ok('The switch is there to turn.', core !== live);
  ok('With the switch off, anyone is started on a new drawing again.', await door('studio.html') === 'new');
  ok('No page stopped with an error.', faults.length === 0, faults);

  await browser.close();
  server.kill();
  fs.rmSync(WORK, { recursive: true, force: true });
  console.log('\n' + pass + ' passed, ' + fail + ' failed.');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); if (server) server.kill(); process.exit(1); });
