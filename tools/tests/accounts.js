// THE MAIN SITE'S FREE ACCOUNTS, IN A BROWSER (the run accounts, the main site's leg 3; docs/ideas/mainsite.md, THE CONTRACT).
// ON THIS COMPUTER ONLY. Needs nothing started first: it makes three copies of the very copy the upload makes for the
// first address and starts PHP's own server for each, in a folder of its own:
//   ON   (port 8801)  the switch `accounts` on, `joinopen` off: the first step of going live (accounts work, the
//                     front door does not point at them yet).
//   OPEN (port 8802)  both switches on: the front door's two buttons show.
//   OFF  (port 8803)  both off: the main site exactly as it is live today.
// MADE-UP PEOPLE ONLY: addresses that end .example (a name nobody can own), passwords made by chance on each run,
// held in memory, never printed or kept. NO LETTER IS EVER SENT: on PHP's own server the program writes each one
// into a folder, and this test reads the codes from there.
//
// The walk:
//   1. ON: the front door shows no button and asks the server nothing; the account page opens on Sign in.
//   2. A visitor draws two drawings, then makes an account: the ticks, the suggested name, a wrong code, the code.
//   3. CHOOSING: both drawings are offered, one is ticked, only that one goes up; nothing on the device changes.
//   4. My timeline and the studio signed in: no word of AJ, the drawing saves by itself, the notice at three.
//   5. A second device signs in and the drawing comes down to it.
//   6. Getting back in (the first device is signed out by it), the name, the tick, a new password, a new address.
//   7. A shared device: signed out, the account's drawings are out of sight; a second account never sees them.
//   8. Closing, asked twice: the account is gone from the server, the drawings on the device stay.
//   9. A robot's sign-up (the hidden box filled): the same answer, and no letter.
//  10. As a phone: the page fits, and signing in works by touch.
//  11. OPEN: the front door's two buttons, and where they lead. OFF: no page, no buttons, nothing asked.
//  12. All the way through: only the account's own questions are asked of the server, nothing of AJ's, nothing
//      from another address, no fault on any page.
// Run: node tools/tests/accounts.js        (SHOTS=/some/folder keeps pictures of the screen)
// QA_PAYING=1 node tools/tests/accounts.js: the same walk with the switch `paying` on in the two copies that have
// accounts (the run paying), and no key file, so paying is shut: everything a free account does must be as it is
// with the switch off. A signed-in account's page then asks two more things, and only these: pay and fam.
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..');
// The small print's date, as the server's program notes it (ACCT_PRINT), in the words the page shows: "29 December 2026".
const PRINT_DAY = (m => m ? (+m[3]) + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+m[2] - 1] + ' ' + m[1] : 'NO DATE')(/^const ACCT_PRINT = '(\d{4})-(\d\d)-(\d\d)';/m.exec(fs.readFileSync(path.join(ROOT, 'public', 'api', 'aj.php'), 'utf8')));
const AJ = 'http://aj.localhost:8804';
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-accounts-'));
const SHOTS = process.env.SHOTS || '';
const PAYON = process.env.QA_PAYING === '1';
const COPIES = { on: [8801, true, false], open: [8802, true, true], off: [8803, false, false] };
const at = name => 'http://localhost:' + COPIES[name][0];
const HERE = at('on'), BASE = HERE + '/';
const POST = path.join(WORK, 'on', 'qriousart-main-private', 'acct-post');
let pass = 0, fail = 0;
const servers = [];
function ok(what, good, extra) { console.log((good ? 'PASS  ' : 'FAIL  ') + what + (extra !== undefined && !good ? '  (' + JSON.stringify(extra).slice(0, 600) + ')' : '')); good ? pass++ : fail++; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function shot(pg, name) { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'accounts-' + name + '.png'), fullPage: true }); }
const rnd = n => crypto.randomBytes(n).toString('hex');
const person = who => ({ mail: who + '-' + rnd(4) + '@family.example', pw: 't-' + rnd(9) });
// The letters written for an address (never sent), newest last, and the code of six numbers in the newest.
function letters(mail) {
  if (!fs.existsSync(POST)) return [];
  return fs.readdirSync(POST).sort().map(f => fs.readFileSync(path.join(POST, f), 'utf8')).filter(t => t.split('\n').indexOf('To: ' + mail) !== -1);
}
function codeOf(mail) { const l = letters(mail).pop() || '', m = l.match(/^ +([0-9]{6})$/m); return m ? m[1] : ''; }
const subjectOf = t => ((t || '').match(/^Subject: (.*)$/m) || [])[1] || '';

(async () => {
  for (const name of Object.keys(COPIES)) {
    const [port, accounts, joinopen] = COPIES[name], site = path.join(WORK, name, 'public');
    fs.cpSync(path.join(ROOT, 'public'), site, { recursive: true, filter: s => !/[\\/]api[\\/](main-)?private/.test(s) && !/[\\/]shelf[\\/](art|index\.json)/.test(s) });
    const core = path.join(site, 'js', 'core.js');
    fs.writeFileSync(core, fs.readFileSync(core, 'utf8').replace(/^    accounts: (true|false),/m, '    accounts: ' + accounts + ',').replace(/^    joinopen: (true|false),/m, '    joinopen: ' + joinopen + ',')
      .replace(/^    paying: (true|false),/m, '    paying: ' + (PAYON && accounts) + ','));
    execFileSync('node', [path.join(ROOT, 'tools', 'address.js'), '--stamp', site, '--as', at(name), '--mode', 'front', '--to', AJ], { stdio: 'pipe' });
    servers.push(spawn('php', ['-d', 'memory_limit=1024M', '-S', '127.0.0.1:' + port, '-t', site], { stdio: 'ignore' }));
  }
  for (const name of Object.keys(COPIES)) for (let i = 0; i < 60; i++) { try { await fetch(at(name) + '/img/dawg.jpg'); break; } catch (e) { await sleep(100); } }
  const browser = await chromium.launch();
  const everAsked = [], everAway = [], everFaults = [];

  // A device: it notes every fault, every question to the server, and every address that is not this one.
  async function device(opts, here) {
    here = here || HERE;
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1200, height: 900 } }, opts || {}));
    const seen = { faults: [], server: [], away: [] };
    await ctx.route(AJ + '/**', r => r.fulfill({ contentType: 'text/html', body: '<title>AJ</title><p>AJ</p>' }));
    const pg = await ctx.newPage();
    pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource: the server responded with a status of 4(00|01|03|04|09|29)/.test(m.text())) { seen.faults.push(m.text().slice(0, 200)); everFaults.push(m.text().slice(0, 200)); } });
    pg.on('pageerror', e => { seen.faults.push('PAGE ' + String(e.message).slice(0, 200)); everFaults.push('PAGE ' + String(e.message).slice(0, 200)); });
    // A file or a question that is not there is a fault, but for one: the studio asks where the server's copy of a
    // drawing ends before it sends new steps, and for a brand-new drawing the answer is "none", so the whole goes.
    pg.on('response', r => { if (r.status() === 404 && !/\/api\/aj\.php\?a=locker-add$/.test(r.url())) { seen.faults.push('404 ' + r.url()); everFaults.push('404 ' + r.url()); } });
    pg.on('request', r => {
      const u = r.url();
      if (/^data:|^blob:/.test(u)) return;
      if (u.indexOf(here + '/') !== 0) { if (u.indexOf(AJ + '/') !== 0) { seen.away.push(u); everAway.push(u); } return; }
      if (/\/api\/|\/shelf\//.test(u)) { seen.server.push(u.slice(here.length)); if (here === HERE) everAsked.push(u.slice(here.length)); }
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
  const onDevice = pg => pg.evaluate(() => QA.store.list(false, true).then(l => l.map(m => ({ id: m.id, strokes: m.strokes || 0, updated: m.updated || 0 })).sort((a, b) => a.id < b.id ? -1 : 1)));
  const box = pg => pg.evaluate(() => QA.aj.locker.box().then(r => r.ok ? r.box.items.map(it => ({ id: it.id, strokes: it.strokes, where: it.where })) : 'no ' + r.status));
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
  // A new drawing of n strokes in the studio. Gives its id, or "" if the studio would not start one.
  async function draw(pg, n) {
    await pg.goto(BASE + 'studio.html');
    await pg.waitForSelector('#newDlg[open], #frontDlg[open]', { timeout: 15000 });
    if (await pg.locator('#frontDlg[open]').count()) return '';
    await pg.click('#newStart');
    await pg.waitForTimeout(500);
    await stroke(pg, n);
    if (!await saved(pg, n)) return '';
    return pg.evaluate(() => new URLSearchParams(location.search).get('id'));
  }
  const says = async pg => { await pg.waitForTimeout(150); return (await pg.locator('#acSays').textContent() || '').trim(); };
  const title = pg => pg.locator('#acTitle').textContent();
  // Waits for the page to say something like this (the server answers a wrong try slowly, on purpose).
  async function saysLike(pg, re, ms) { const t = Date.now(); for (;;) { const w = await says(pg); if (re.test(w)) return true; if (Date.now() - t > (ms || 8000)) return false; await sleep(200); } }
  async function until(fn, ms) { const t = Date.now(); for (;;) { const v = await fn().catch(() => false); if (v) return v; if (Date.now() - t > (ms || 15000)) return false; await sleep(250); } }
  async function signIn(pg, who) {
    await pg.goto(BASE + 'account.html');
    await pg.waitForSelector('#vIn:not([hidden])');
    await pg.fill('#inMail', who.mail); await pg.fill('#inPass', who.pw);
    await pg.click('#fIn button[type=submit]');
    return until(() => pg.locator('#vMe:not([hidden])').count(), 8000);
  }
  // The small print's tick, as a person gives it: a tap on the form's tick opens the box, the words are scrolled to
  // their end, and the tick there is given. True if the form's tick is then given and the box has closed.
  async function agree(pg, touch) {
    if (touch) await pg.tap('#jnTerms'); else await pg.click('#jnTerms');
    await pg.waitForSelector('#spBox[open]');
    await pg.waitForSelector('#spText h2');
    await pg.evaluate(() => { const b = document.getElementById('spScroll'); b.scrollTop = b.scrollHeight; });
    if (touch) await pg.tap('#spAgree'); else await pg.click('#spAgree');
    await until(() => pg.evaluate(() => !document.getElementById('spBox').open), 4000);
    return pg.evaluate(() => document.getElementById('jnTerms').checked && !document.getElementById('spBox').open);
  }
  // Makes an account by the page, all the way. True if it ends signed in.
  async function join(pg, who, opts) {
    await pg.goto(BASE + 'account.html?new=1');
    await pg.waitForSelector('#vJoin:not([hidden])');
    await pg.fill('#jnMail', who.mail); await pg.fill('#jnPass', who.pw);
    if (opts && opts.name) await pg.fill('#jnName', opts.name);
    await pg.check('#jnAdult'); await agree(pg);
    if (opts && opts.tell) await pg.check('#jnTell');
    await pg.click('#fJoin button[type=submit]');
    if (!await until(() => pg.locator('#vCode:not([hidden])').count(), 8000)) return false;
    await pg.fill('#cdCode', codeOf(who.mail));
    await pg.click('#fCode button[type=submit]');
    return until(() => pg.locator('#vMe:not([hidden])').count(), 8000);
  }

  // ---------- 1. the first step of going live: accounts on, the front door not pointing at them ----------
  let d = await device();
  let pg = d.pg;
  await pg.goto(BASE);
  ok('ON: the front door shows no button for an account, and its words are today\'s.', await pg.evaluate(() => { const on = Array.from(document.querySelectorAll('[data-join]:not([data-join="off"])')), off = Array.from(document.querySelectorAll('[data-join="off"]')); return on.length === 7 && on.every(e => e.hidden) && off.length === 4 && off.every(e => !e.hidden) && /Accounts, when they open/.test(document.body.innerText); }));
  ok('ON: the front door still asks the server nothing.', d.seen.server.length === 0, d.seen.server);
  await pg.goto(BASE + 'timeline.html?who=mine');
  await pg.waitForTimeout(600);
  ok('ON: My timeline, for a visitor who never signed in, asks the server nothing and shows no Sign in button.', d.seen.server.length === 0 && await pg.locator('.lk-btn').count() === 0, d.seen.server);
  await pg.goto(BASE + 'account.html');
  await pg.waitForSelector('#vIn:not([hidden])');
  ok('ON: the account page opens on Sign in, and offers a free account.', (await title(pg)) === 'Sign in' && await pg.locator('#joinOffer').isVisible() && await pg.locator('#joinShut').isHidden());
  ok('ON: it asked the server one thing: is anyone signed in, and is sign-up open.', d.seen.server.length === 1 && /^\/api\/aj\.php\?a=acct$/.test(d.seen.server[0]), d.seen.server);
  ok('ON: no cookie is set for a visitor.', (await d.ctx.cookies()).length === 0);
  await shot(pg, 'signin');

  // ---------- 2. a visitor draws, then makes an account ----------
  const one = await draw(pg, 3), two = await draw(pg, 2);
  ok('A visitor draws two drawings, kept on the device.', !!one && !!two && one !== two && (await onDevice(pg)).length === 2);
  const before = JSON.stringify(await onDevice(pg));
  const pat = person('pat');
  await pg.goto(BASE + 'account.html');
  await pg.waitForSelector('#vIn:not([hidden])');
  await pg.click('#toJoin');
  ok('"Make a free account" opens the sign-up form.', (await title(pg)) === 'Make a free account' && await pg.locator('#vJoin').isVisible());
  const idea = await pg.inputValue('#jnName');
  ok('The page suggests a made-up name of two plain words.', /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(idea), idea);
  await pg.click('#jnAnother');
  ok('"Suggest another name" gives a name again.', /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(await pg.inputValue('#jnName')));
  ok('The three boxes start unticked.', await pg.evaluate(() => !document.getElementById('jnAdult').checked && !document.getElementById('jnTerms').checked && !document.getElementById('jnTell').checked));
  ok('The box a robot fills is out of sight and out of the tab order.', await pg.evaluate(() => { const w = document.getElementById('jnWeb'), r = w.getBoundingClientRect(); return r.right < 0 && w.tabIndex === -1 && w.closest('[aria-hidden="true"]') !== null; }));
  await pg.fill('#jnMail', pat.mail); await pg.fill('#jnPass', 'short');
  await pg.click('#fJoin button[type=submit]');
  ok('A password under eight letters is turned back by the page.', /at least 8/.test(await says(pg)));
  await pg.fill('#jnPass', pat.pw);
  const askedBefore = d.seen.server.length;
  await pg.click('#fJoin button[type=submit]');
  ok('Without the two ticks nothing is sent.', /Both boxes need a tick/.test(await says(pg)) && d.seen.server.length === askedBefore);
  // The small print opens in a box over the page, and its tick is at the end of it (28 Dec 2026).
  await pg.check('#jnAdult');
  await pg.click('#jnTerms');
  ok('A tap on the small print\'s tick does not give it: it opens the small print in a box over the page.', !!await until(() => pg.locator('#spBox[open]').count(), 4000) && !await pg.evaluate(() => document.getElementById('jnTerms').checked || document.getElementById('spAgree').checked));
  ok('The box holds the small print\'s own words, with what it says about accounts and its date.', !!await until(() => pg.locator('#spText h2').count(), 6000) && await pg.evaluate(([pay, day]) => { const t = document.getElementById('spText'), seen = e => e.offsetParent !== null;
    return t.querySelector('h1').textContent === 'The small print' && t.innerText.indexOf('Last changed: ' + day) !== -1 && t.querySelectorAll('h2').length >= 4 && !t.querySelector('nav, script, form, input, button, iframe')
      && Array.from(t.querySelectorAll('[data-acct="on"]')).length > 3 && Array.from(t.querySelectorAll('[data-acct="on"]' + (pay ? ':not([data-pay="off"])' : ''))).every(seen) && !Array.from(t.querySelectorAll('[data-acct="off"]')).some(seen) && !document.querySelector('iframe'); }, [PAYON, PRINT_DAY]));   // (the date is the one the server's program notes; with memberships on, the one wording of accounts that memberships replace is out of sight)
  ok('Its tick is at the very end, out of sight until the words are scrolled past.', await pg.evaluate(() => { const b = document.getElementById('spScroll').getBoundingClientRect(), a = document.getElementById('spAgree').getBoundingClientRect(), t = document.getElementById('spText').getBoundingClientRect();
    return a.top > b.bottom + 500 && a.top >= t.bottom; }));
  await pg.click('#spShut');
  ok('Closing the box without the tick leaves the form unticked, and "Send me a code" still sends nothing.', await pg.evaluate(() => !document.getElementById('spBox').open && !document.getElementById('jnTerms').checked) && (await pg.click('#fJoin button[type=submit]'), /Both boxes need a tick/.test(await says(pg))) && d.seen.server.length === askedBefore);
  await pg.click('#spOpen');
  ok('"Read the small print" opens the same box, at its top.', !!await until(() => pg.locator('#spBox[open]').count(), 4000) && await pg.evaluate(() => document.getElementById('spScroll').scrollTop === 0));
  ok('The address to write to is filled in inside the box, and the form behind it is as it was left.', await pg.evaluate(() => { const a = document.querySelector('#spText a[data-mail]'); return !!a && /^mailto:info@/.test(a.getAttribute('href')) && a.textContent.indexOf('info@') === 0; }) && (await pg.inputValue('#jnMail')) === pat.mail);
  await pg.evaluate(() => { const b = document.getElementById('spScroll'); b.scrollTop = b.scrollHeight; });
  await shot(pg, 'smallprint-end');
  await pg.click('#spAgree');
  ok('The tick at the end, given by the person, ticks the form and closes the box.', !!await until(() => pg.evaluate(() => !document.getElementById('spBox').open), 4000) && await pg.evaluate(() => document.getElementById('jnTerms').checked));
  await pg.click('#jnTerms');
  ok('The tick can be taken away on the form, and given again only at the end of the box.', await pg.evaluate(() => !document.getElementById('jnTerms').checked && !document.getElementById('spBox').open) && await agree(pg));
  ok('The box asked the server nothing, and brought nothing from another site.', d.seen.server.length === askedBefore && d.seen.away.length === 0 && d.seen.faults.length === 0, JSON.stringify(d.seen.server.slice(askedBefore)));
  await pg.fill('#jnName', 'Amber Otter');
  await shot(pg, 'join');
  await pg.click('#fJoin button[type=submit]');
  ok('With the ticks, the page asks for the code and says where the letter went.', !!await until(() => pg.locator('#vCode:not([hidden])').count(), 8000) && (await pg.locator('#cdMail').textContent()) === pat.mail);
  ok('The password box is emptied once the sign-up has gone.', (await pg.inputValue('#jnPass')) === '');
  const first = letters(pat.mail);
  ok('One letter was written for the address (never sent), with the sign-up subject.', first.length === 1 && subjectOf(first[0]) === 'Your QriousArt code', first.map(subjectOf));
  ok('No account exists yet: no cookie.', (await d.ctx.cookies()).length === 0);
  const code = codeOf(pat.mail);
  await pg.fill('#cdCode', code === '000000' ? '111111' : '000000');
  await pg.click('#fCode button[type=submit]');
  ok('A wrong code is refused, and says how many tries are left.', await saysLike(pg, /not right.*more tr/) && await pg.locator('#vCode').isVisible(), await says(pg));
  await shot(pg, 'code');
  await pg.fill('#cdCode', code.slice(0, 3) + ' ' + code.slice(3));
  await pg.click('#fCode button[type=submit]');
  ok('The right code (typed with a gap) makes the account and signs in.', !!await until(() => pg.locator('#vMe:not([hidden])').count(), 8000) && /Your account is made/.test(await says(pg)));
  ok('The account page shows the made-up name and the address, to their owner.', (await pg.locator('#meName').textContent()) === 'Amber Otter' && (await pg.locator('#meMail').textContent()) === pat.mail);
  const cookies = await d.ctx.cookies();
  ok('One cookie, set by the sign-in: not readable by a script, this site only, sent back to the server\'s folder only.', cookies.length === 1 && cookies[0].name === 'qa_acct' && cookies[0].httpOnly && cookies[0].sameSite === 'Strict' && /\/api/.test(cookies[0].path), cookies.map(c => [c.name, c.httpOnly, c.sameSite, c.path]));
  ok('The device notes who is signed in by a key the server made, never by the address or the password.', await pg.evaluate(p => /^[0-9a-f]{16}$/.test(localStorage.getItem('qa-who')) && JSON.stringify(Object.assign({}, localStorage)).indexOf(p.mail) === -1 && JSON.stringify(Object.assign({}, localStorage)).indexOf(p.pw) === -1, pat));

  // ---------- 3. choosing ----------
  await pg.waitForSelector('#chooseBox:not([hidden])');
  ok('Both drawings on the device are offered, none ticked, and the account keeps none yet.', await pg.locator('#chooseList input[type=checkbox]').count() === 2 && await pg.locator('#chooseList input:checked').count() === 0 && /keeping 0 of 3/.test(await pg.locator('#keepWords').textContent()) && await pg.locator('#chooseGo').isDisabled());
  ok('Nothing has gone to the account without being chosen.', JSON.stringify(await box(pg)) === '[]');
  await shot(pg, 'choose');
  await pg.check('#chooseList input[value="' + one + '"]');
  await pg.click('#chooseGo');
  ok('The chosen drawing is saved to the account.', !!await until(async () => /^Saved\./.test(await says(pg)), 30000), await says(pg));
  const up = await box(pg);
  ok('Only the chosen drawing went up.', Array.isArray(up) && up.length === 1 && up[0].id === one && up[0].strokes === 3, up);
  ok('Nothing on the device was removed or changed.', JSON.stringify(await onDevice(pg)) === before);
  ok('The page now says one of three, and still offers the other.', /keeping 1 of 3/.test(await pg.locator('#keepWords').textContent()) && await pg.locator('#chooseList input[type=checkbox]').count() === 1);

  // ---------- 4. My timeline and the studio, signed in ----------
  await pg.goto(BASE + 'timeline.html');
  await pg.waitForSelector('#lockerNote:not([hidden])', { timeout: 10000 }).catch(() => {});
  const note = await pg.locator('#lockerNote').textContent();
  ok('My timeline opens first, signed in, and says what the free account keeps.', /Signed in as Amber Otter/.test(note) && /keeping 1 of 3/.test(note), note);
  ok('It shows both drawings.', await pg.locator('.tl-item').count() === 2);
  const words = await pg.evaluate(() => document.querySelector('main').innerText);
  ok('No word of AJ, of friends or of a locker on it.', !/Ask AJ|AJ's timeline|locker|invite/i.test(await pg.evaluate(() => Array.from(document.querySelectorAll('main *')).filter(e => e.offsetParent !== null && e.children.length === 0).map(e => e.textContent).join(' | '))), words.slice(0, 300));
  ok('The header\'s button says who is signed in and leads to the account page.', await pg.evaluate(() => { const b = document.querySelector('.lk-btn'); return !!b && /account\.html$/.test(b.href) && /Amber Otter/.test(b.getAttribute('aria-label')); }));
  await shot(pg, 'timeline');
  // carry on with the drawing the account keeps: it is saved on the server by itself
  await pg.goto(BASE + 'studio.html?id=' + one);
  await pg.waitForSelector('#view');
  await pg.waitForTimeout(1200);
  await stroke(pg, 2, 5);
  ok('Two more strokes in the studio are saved on the device.', await saved(pg, 5));
  ok('They reach the account by themselves, with nothing tapped.', !!await until(async () => { const b = await box(pg); return Array.isArray(b) && b.some(it => it.id === one && it.strokes === 5); }, 60000), await box(pg));
  // the notice at three: the account's and the device's together
  const three = await draw(pg, 1);
  ok('A third drawing is started.', !!three);
  ok('It goes to the account by itself too: the account keeps two.', !!await until(async () => { const b = await box(pg); return Array.isArray(b) && b.length === 2; }, 60000), await box(pg));
  const four = await draw(pg, 1);
  ok('A fourth is not started: the notice says the free account and this device are keeping three.', four === '' && /free account/.test(await pg.locator('#frontDlg').textContent()));
  await shot(pg, 'three');
  ok('The three still open.', await pg.evaluate(id => fetch('studio.html?id=' + id).then(r => r.ok), one) && (await onDevice(pg)).length === 3);
  // My timeline: "Save them now" sends the third one by a tap; the account is then full
  await pg.goto(BASE + 'timeline.html');
  await pg.waitForSelector('#saveBar:not([hidden])', { timeout: 10000 }).catch(() => {});
  ok('My timeline says one drawing is not saved on the server yet.', /1 drawing on this device is not saved/.test(await pg.locator('#saveWords').textContent()), await pg.locator('#saveWords').textContent());
  await pg.click('#saveAll');
  ok('"Save them now" sends it: the account keeps three.', !!await until(async () => { const b = await box(pg); return Array.isArray(b) && b.length === 3; }, 30000), await box(pg));
  const fourth = await pg.evaluate(() => QA.aj.locker.put({ app: 'qriousart', v: 1, id: 'd' + Date.now().toString(36) + 'zz', title: 'Fourth', w: 1600, h: 1200, created: Date.now(), updated: Date.now(), log: [{ k: 's', t: 0, p: [] }] }).then(r => [r.status, r.error, r.max]));
  ok('A fourth drawing is refused by the server itself, whatever a page does: three is the server\'s number.', fourth[0] === 409 && fourth[1] === 'full' && fourth[2] === 3, fourth);

  // ---------- 5. a second device ----------
  const d2 = await device();
  ok('A second device signs in with the address and the password.', !!await signIn(d2.pg, pat));
  ok('It keeps nothing itself, so nothing is offered to choose.', await d2.pg.locator('#chooseBox').isHidden() && (await onDevice(d2.pg)).length === 0);
  await d2.pg.goto(BASE + 'timeline.html');
  await d2.pg.waitForSelector('.tl-item', { timeout: 10000 }).catch(() => {});
  ok('My timeline there shows the three drawings the account keeps.', await d2.pg.locator('.tl-item').count() === 3);
  const got = await d2.pg.evaluate(id => QA.aj.locker.bring(id).then(r => r.ok && QA.store.get(id).then(doc => doc.log.filter(o => o.k === 's').length)), one);
  ok('A drawing comes down to it whole: five strokes.', got === 5, got);
  await d2.pg.goto(BASE + 'studio.html?id=' + one);
  await d2.pg.waitForSelector('#view');
  await d2.pg.waitForTimeout(1200);
  await stroke(d2.pg, 1, 8);
  ok('A stroke drawn there reaches the account by itself.', await saved(d2.pg, 6) && !!await until(async () => { const b = await box(d2.pg); return Array.isArray(b) && b.some(it => it.id === one && it.strokes === 6); }, 60000), await box(d2.pg));

  // ---------- 6. getting back in, and the settings ----------
  const d3 = await device();
  await d3.pg.goto(BASE + 'account.html');
  await d3.pg.waitForSelector('#vIn:not([hidden])');
  await d3.pg.fill('#inMail', pat.mail); await d3.pg.fill('#inPass', 't-' + rnd(9));
  await d3.pg.click('#fIn button[type=submit]');
  ok('A wrong password is refused in plain words.', /do not match/.test(await until(async () => (await says(d3.pg)) || false, 6000) || ''));
  await d3.pg.click('#toForgot');
  ok('"I forgot my password" carries the address over.', (await title(d3.pg)) === 'Get back in' && (await d3.pg.inputValue('#fgMail')) === pat.mail);
  await d3.pg.click('#fForgot button[type=submit]');
  ok('It says a code is on its way IF the address has an account.', !!await until(() => d3.pg.locator('#vNew:not([hidden])').count(), 8000) && /^If /.test((await d3.pg.locator('#vNew p').first().textContent()).trim()));
  const back = letters(pat.mail).pop();
  ok('The letter is the one for getting back in.', subjectOf(back) === 'Getting back in to QriousArt');
  const pw2 = 't-' + rnd(9);
  await d3.pg.fill('#nwCode', codeOf(pat.mail)); await d3.pg.fill('#nwPass', pw2);
  await d3.pg.click('#fNew button[type=submit]');
  ok('The code and a new password sign this device in.', !!await until(() => d3.pg.locator('#vMe:not([hidden])').count(), 8000) && /other devices were signed out/.test(await says(d3.pg)));
  ok('A letter says the password was changed.', subjectOf(letters(pat.mail).pop()) === 'Your QriousArt password was changed');
  pat.pw = pw2;
  ok('The first device is signed out by it.', await pg.evaluate(() => QA.aj.acct.state(true).then(s => s.ok && !s.signedIn)));
  ok('Its drawings stay on that device.', (await onDevice(pg)).length === 3);
  // a stranger's address gets the same page
  await d2.ctx.clearCookies();
  await d2.pg.goto(BASE + 'account.html');
  await d2.pg.waitForSelector('#vIn:not([hidden])');
  await d2.pg.click('#toForgot');
  const nobody = person('nobody');
  await d2.pg.fill('#fgMail', nobody.mail);
  await d2.pg.click('#fForgot button[type=submit]');
  ok('An address with no account gets the very same page, and no letter.', !!await until(() => d2.pg.locator('#vNew:not([hidden])').count(), 8000) && letters(nobody.mail).length === 0);
  // the name
  pg = d3.pg;
  await pg.fill('#meNewName', 'Quiet Heron');
  await pg.click('#fName button[type=submit]');
  ok('The sketchbook\'s name is changed.', !!await until(async () => (await pg.locator('#meName').textContent()) === 'Quiet Heron', 6000));
  await pg.fill('#meNewName', 'x');
  await pg.click('#fName button[type=submit]');
  ok('A name of one letter is refused.', /2 to 30/.test(await until(async () => /2 to 30/.test(await says(pg)) && await says(pg), 6000) || ''));
  // the tick
  ok('"Tell me when memberships open" starts unticked.', !(await pg.isChecked('#meTell')));
  await pg.check('#meTell');
  ok('Ticking it is kept by the server.', !!await until(() => pg.evaluate(() => QA.aj.acct.state(true).then(s => s.tell === true)), 6000));
  await pg.uncheck('#meTell');
  ok('Unticking it is kept too.', !!await until(() => pg.evaluate(() => QA.aj.acct.state(true).then(s => s.tell === false)), 6000));
  // the password
  const pw3 = 't-' + rnd(9);
  await pg.fill('#pwNow', 't-' + rnd(9)); await pg.fill('#pwNext', pw3);
  await pg.click('#fPass button[type=submit]');
  ok('A new password is refused without the right one now.', /not your password/.test(await until(async () => /not your password/.test(await says(pg)) && await says(pg), 6000) || ''));
  await pg.fill('#pwNow', pat.pw); await pg.fill('#pwNext', pw3);
  await pg.click('#fPass button[type=submit]');
  ok('With it, the password is changed, and both boxes are emptied.', /password is changed/.test(await until(async () => /password is changed/.test(await says(pg)) && await says(pg), 6000) || '') && (await pg.inputValue('#pwNow')) === '' && (await pg.inputValue('#pwNext')) === '');
  pat.pw = pw3;
  // the address
  const old = pat.mail, next = person('pat2').mail;
  await pg.fill('#mlMail', next); await pg.fill('#mlPass', pat.pw);
  await pg.click('#fMail button[type=submit]');
  ok('A new address is sent a code, and nothing changes until it is typed.', !!await until(() => pg.locator('#fMailCode:not([hidden])').count(), 8000) && (await pg.locator('#meMail').textContent()) === old && subjectOf(letters(next).pop()) === 'Your QriousArt code');
  await pg.fill('#mlCode', codeOf(next));
  await pg.click('#fMailCode button[type=submit]');
  ok('The code changes the address.', !!await until(async () => (await pg.locator('#meMail').textContent()) === next, 8000));
  ok('A note goes to the old address.', subjectOf(letters(old).pop()) === 'Your QriousArt email address was changed');
  pat.mail = next;
  await shot(pg, 'account');

  // ---------- 7. a shared device ----------
  await pg.goto(BASE + 'account.html');
  await pg.waitForSelector('#vMe:not([hidden])');
  // d3 keeps nothing yet: bring one down, then sign out
  await pg.evaluate(id => QA.aj.locker.bring(id), one);
  ok('The third device brings a drawing down.', (await onDevice(pg)).length === 1);
  await pg.click('#meOut');
  ok('Sign out, on the page.', !!await until(() => pg.locator('#vIn:not([hidden])').count(), 6000) && /signed out/.test(await says(pg)));
  await pg.goto(BASE + 'timeline.html?who=mine');
  await pg.waitForTimeout(800);
  ok('Signed out, the account\'s drawing is out of sight on that device.', await pg.locator('.tl-item').count() === 0 && await pg.evaluate(() => QA.store.list().then(l => l.length === 0)));
  const sam = person('sam');
  ok('A second made-up person makes an account on the same device.', !!await join(pg, sam, { tell: true }));
  ok('The first account\'s drawing is not offered to the second.', await pg.locator('#chooseBox').isHidden());
  ok('The tick at sign-up was kept.', await pg.isChecked('#meTell'));
  const mine = await pg.evaluate(id => QA.store.get(id).then(doc => QA.aj.locker.put(doc)).then(r => [r.ok, r.status, r.error]), one);
  ok('And it cannot be saved into the second account: the page refuses before anything is sent.', mine[0] === false && mine[1] === 409 && mine[2] === 'other', mine);
  ok('The second account keeps nothing.', JSON.stringify(await box(pg)) === '[]');
  await pg.goto(BASE + 'timeline.html');
  await pg.waitForSelector('#lockerNote:not([hidden])', { timeout: 10000 }).catch(() => {});
  ok('My timeline says a drawing on the device belongs to another account, and does not show it.', /belongs to another account/.test(await pg.locator('#lockerNote').textContent()) && await pg.locator('.tl-item').count() === 0, await pg.locator('#lockerNote').textContent());

  // ---------- 8. closing ----------
  pg = d.pg;   // the first device: three drawings on it, signed out by the new password
  ok('The first device signs in again with the new address and password.', !!await signIn(pg, pat));
  // the bin: three kept, and up to three more in the bin
  await pg.goto(BASE + 'timeline.html');
  await pg.waitForSelector('.tl-item');
  const binned = await pg.evaluate(id => QA.aj.locker.mark(id, 'bin').then(r => r.ok && r.box.items.filter(it => it.where === 'bin').length), two);
  ok('A drawing moved to the bin makes room: the account keeps two, and one in its bin.', binned === 1, binned);
  await pg.goto(BASE + 'account.html');
  await pg.waitForSelector('#vMe:not([hidden])');
  ok('The account page says so.', !!await until(async () => /keeping 2 of 3 drawings, and 1 more in its recycle bin/.test(await pg.locator('#keepWords').textContent()), 8000), await pg.locator('#keepWords').textContent());
  const kept = (await onDevice(pg)).length;
  await pg.click('#fClose button[type=submit]');
  ok('Closing asks for the password first.', /password first/.test(await says(pg)));
  await pg.fill('#clPass', pat.pw);
  await pg.click('#clAsk');
  ok('Then it asks again, and says it cannot be undone.', await pg.locator('#clSure').isVisible() && await pg.locator('#clAsk').isHidden() && /cannot be undone/.test(await says(pg)));
  await pg.click('#clNo');
  ok('"No, keep my account" keeps it.', await pg.locator('#clAsk').isVisible() && await pg.evaluate(() => QA.aj.acct.state(true).then(s => s.signedIn)));
  await pg.fill('#clPass', pat.pw);
  await pg.click('#clAsk'); await pg.click('#clSure');
  ok('"Yes, close it" closes it and says so.', !!await until(() => pg.locator('#vIn:not([hidden])').count(), 8000) && /Your account is closed/.test(await says(pg)));
  ok('A letter says the account is closed.', subjectOf(letters(pat.mail).pop()) === 'Your QriousArt account is closed');
  ok('The drawings on the device are still there.', (await onDevice(pg)).length === kept && kept === 3);
  await pg.fill('#inMail', pat.mail); await pg.fill('#inPass', pat.pw);
  await pg.click('#fIn button[type=submit]');
  ok('The closed account no longer signs in.', /do not match/.test(await until(async () => /do not match/.test(await says(pg)) && await says(pg), 6000) || ''));
  const priv = path.join(WORK, 'on', 'qriousart-main-private');
  const left = JSON.parse(fs.readFileSync(path.join(priv, 'accts.php'), 'utf8').split('\n').slice(1).join('\n'));
  ok('Nothing of it is left on the server: one account (the second person\'s), no sketchbook folder but that one\'s, and the closed address nowhere.',
    Object.keys(left).length === 1 && left[Object.keys(left)[0]].mail === sam.mail && fs.readdirSync(priv).filter(f => /^acct-book-/.test(f)).every(f => f.indexOf('acct-book-' + Object.keys(left)[0]) === 0)
    && fs.readdirSync(priv).filter(f => fs.statSync(path.join(priv, f)).isFile()).every(f => fs.readFileSync(path.join(priv, f), 'utf8').indexOf(pat.mail) === -1), fs.readdirSync(priv));

  // ---------- 9. a robot ----------
  const bot = person('bot');
  await pg.goto(BASE + 'account.html?new=1');
  await pg.waitForSelector('#vJoin:not([hidden])');
  await pg.fill('#jnMail', bot.mail); await pg.fill('#jnPass', bot.pw);
  await pg.check('#jnAdult'); await agree(pg);
  await pg.evaluate(() => { document.getElementById('jnWeb').value = 'http://spam.example'; });
  await pg.click('#fJoin button[type=submit]');
  ok('A sign-up with the hidden box filled gets the same page as anyone, and no letter is made.', !!await until(() => pg.locator('#vCode:not([hidden])').count(), 8000) && letters(bot.mail).length === 0);

  // ---------- 10. as a phone: a whole sign-up by touch, with a drawing kept on it ----------
  const ph = await device({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
  const phoneDrawing = await draw(ph.pg, 2);
  ok('On a pretend phone a visitor draws a drawing, kept on the phone.', !!phoneDrawing && (await onDevice(ph.pg)).length === 1);
  const kit = person('kit');
  await ph.pg.goto(BASE + 'account.html');
  await ph.pg.waitForSelector('#vIn:not([hidden])');
  await ph.pg.tap('#toJoin');
  await ph.pg.waitForSelector('#vJoin:not([hidden])');
  ok('On a phone the sign-up form fits the screen, with nothing off its side.', await ph.pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  ok('Its boxes are big enough for a thumb, and big enough not to zoom the page.', await ph.pg.evaluate(() => Array.from(document.querySelectorAll('#fJoin input[type=email], #fJoin input[type=password], #fJoin input[type=text]:not(#jnWeb)')).every(i => i.getBoundingClientRect().height >= 40 && parseFloat(getComputedStyle(i).fontSize) >= 16)));
  ok('The ticks and the buttons are big enough to tap.', await ph.pg.evaluate(() => Array.from(document.querySelectorAll('#fJoin .tick')).every(l => l.getBoundingClientRect().height >= 24) && document.querySelector('#fJoin button[type=submit]').getBoundingClientRect().height >= 40));
  await shot(ph.pg, 'phone-join');
  await ph.pg.fill('#jnMail', kit.mail); await ph.pg.fill('#jnPass', kit.pw);
  await ph.pg.tap('#jnAdult'); await ph.pg.tap('#jnTerms');
  ok('On a phone the small print opens in its box, which fits the screen.', !!await until(() => ph.pg.locator('#spBox[open]').count(), 4000) && !!await until(() => ph.pg.locator('#spText h2').count(), 6000) && await ph.pg.evaluate(() => { const r = document.getElementById('spBox').getBoundingClientRect(), t = document.getElementById('spText');
    return r.left >= 0 && r.right <= window.innerWidth && r.top >= 0 && r.bottom <= window.innerHeight && t.scrollWidth <= t.clientWidth + 1 && document.getElementById('spShut').getBoundingClientRect().height >= 32; }));
  await shot(ph.pg, 'phone-smallprint');
  await ph.pg.tap('#spShut');
  ok('By touch: the small print read to its end, and its tick given there.', await agree(ph.pg, true));
  await ph.pg.tap('#fJoin button[type=submit]');
  ok('By touch: the ticks, "Send me a code", and the page asks for the code.', !!await until(() => ph.pg.locator('#vCode:not([hidden])').count(), 8000));
  await shot(ph.pg, 'phone-code');
  await ph.pg.fill('#cdCode', codeOf(kit.mail));
  await ph.pg.tap('#fCode button[type=submit]');
  ok('The code makes the account on the phone.', !!await until(() => ph.pg.locator('#vMe:not([hidden])').count(), 8000));
  await ph.pg.waitForSelector('#chooseBox:not([hidden])');
  ok('The phone\'s drawing is offered, not ticked.', await ph.pg.locator('#chooseList input[type=checkbox]').count() === 1 && await ph.pg.locator('#chooseList input:checked').count() === 0);
  await ph.pg.tap('#chooseList label');
  ok('A tap on its row ticks it.', await ph.pg.locator('#chooseList input:checked').count() === 1);
  await shot(ph.pg, 'phone-choose');
  await ph.pg.tap('#chooseGo');
  ok('"Save the chosen drawings" saves it to the account.', !!await until(async () => /^Saved\./.test(await says(ph.pg)), 30000) && JSON.stringify((await box(ph.pg)).map(it => it.id)) === JSON.stringify([phoneDrawing]), await says(ph.pg));
  ok('Signed in, the page still fits the phone.', await ph.pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await shot(ph.pg, 'phone-account');
  await ph.pg.goto(BASE + 'timeline.html');
  await ph.pg.waitForSelector('#lockerNote:not([hidden])', { timeout: 10000 }).catch(() => {});
  ok('My timeline on the phone says what the account keeps, and fits.', /keeping 1 of 3/.test(await ph.pg.locator('#lockerNote').textContent()) && await ph.pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await shot(ph.pg, 'phone-timeline');
  await ph.pg.locator('details.settings > summary').tap().catch(() => {});
  await ph.pg.waitForTimeout(300);
  const menu = await ph.pg.evaluate(() => { const m = document.querySelector('details.settings'); return { sum: m.querySelector('summary').textContent, rows: Array.from(m.querySelectorAll('.menu-item')).map(a => (a.getAttribute('href') || 'button') + ' ' + a.textContent) }; });
  ok('The menu says who is signed in, has a row for the account, and no row leads off the main site\'s own pages.', /^Hi /.test(menu.sum) && menu.rows.indexOf('account.html My account') !== -1 && menu.rows.every(r => /^(button|account\.html|timeline\.html|move\.html|index\.html|studio\.html)/.test(r)), menu);
  await shot(ph.pg, 'phone-menu');
  await ph.pg.locator('details.settings .menu-item', { hasText: 'Sign out' }).tap();
  const atDoor = !!await until(async () => /\/index\.html$/.test(ph.pg.url()), 8000);
  await ph.pg.goto(BASE + 'account.html');
  await ph.pg.waitForSelector('#vIn:not([hidden]), #vMe:not([hidden])');
  ok('Sign out on the menu goes to the front door, signed out.', atDoor && await ph.pg.locator('#vIn').isVisible() && await ph.pg.evaluate(() => QA.aj.acct.state(true).then(st => st.ok && !st.signedIn)));

  // ---------- 10b. the limits, as the page says them ----------
  const lim = await device();
  await lim.pg.goto(BASE + 'account.html');
  await lim.pg.waitForSelector('#vIn:not([hidden])');
  let lastWords = '';
  for (let n = 1; n <= 5; n++) {
    await lim.pg.fill('#inMail', kit.mail); await lim.pg.fill('#inPass', 't-' + rnd(9));
    await lim.pg.click('#fIn button[type=submit]');
    await until(async () => !(await lim.pg.locator('#fIn button[type=submit]').isDisabled()), 8000);
    lastWords = await says(lim.pg);
    if (n === 1) ok('A wrong password says how many tries are left.', /do not match/.test(lastWords) && /4 more tries/.test(lastWords), lastWords);
  }
  ok('The fifth wrong password in a row rests that address, and the page says for about how long.', /Too many wrong tries\. Wait about 1[45] minutes/.test(lastWords), lastWords);
  await lim.pg.fill('#inMail', kit.mail); await lim.pg.fill('#inPass', kit.pw);
  await lim.pg.click('#fIn button[type=submit]');
  await until(async () => !(await lim.pg.locator('#fIn button[type=submit]').isDisabled()), 8000);
  ok('While it rests even the right password waits, and nobody is signed in.', /Too many wrong tries/.test(await says(lim.pg)) && (await lim.ctx.cookies()).length === 0, await says(lim.pg));
  ok('Another address is not held up by it.', !!await signIn(d2.pg, sam));
  fs.rmSync(path.join(priv, 'acct-tries.php'), { force: true });   // (the test's own doing: the rest ends)
  // codes: three to one address in an hour
  let codeWords = '';
  for (let n = 1; n <= 4; n++) {
    await lim.pg.goto(BASE + 'account.html');
    await lim.pg.waitForSelector('#vIn:not([hidden])');
    await lim.pg.click('#toForgot');
    await lim.pg.fill('#fgMail', kit.mail);
    await lim.pg.click('#fForgot button[type=submit]');
    await until(async () => (await lim.pg.locator('#vNew:not([hidden])').count()) || /Too many codes/.test(await says(lim.pg)), 8000);
    codeWords = await says(lim.pg);
  }
  ok('A fourth code for one address within the hour is not sent, and the page says to wait.', /Too many codes have been asked for/.test(codeWords) && await lim.pg.locator('#vForgot').isVisible(), codeWords);
  fs.rmSync(path.join(priv, 'acct-sent.php'), { force: true });

  // ---------- 10c. the ceiling: every free place taken ----------
  const acctsFile = path.join(priv, 'accts.php'), keptFile = fs.readFileSync(acctsFile, 'utf8');
  const guard = keptFile.slice(0, keptFile.indexOf('\n') + 1), all = JSON.parse(keptFile.slice(guard.length));
  for (let n = Object.keys(all).length; n < 300; n++) all['a' + crypto.createHash('sha256').update('fill' + n).digest('hex').slice(0, 16)] = { mail: 'fill' + n + '@qa-fill.example', hash: 'x', name: 'Fill', made: '2026-12-28', ticks: '2026-12-28', print: 'x', last: '2026-12-28', tell: false };
  fs.writeFileSync(acctsFile, guard + JSON.stringify(all));
  const cl = await device();
  await cl.pg.goto(BASE + 'account.html?new=1');
  await cl.pg.waitForSelector('#vIn:not([hidden])');
  ok('With 300 accounts made, the page opens on Sign in and says kindly that every free place is taken.', await cl.pg.locator('#joinShut').isVisible() && await cl.pg.locator('#joinOffer').isHidden() && /Every free place is taken for now/.test(await cl.pg.locator('#joinShut').textContent()));
  await shot(cl.pg, 'full');
  const late = await cl.pg.evaluate(p => QA.aj.acct.join(p.mail, p.pw, { adult: true, terms: true }).then(r => [r.status, r.error]), person('late'));
  ok('And the server itself turns a sign-up away, whatever a page does.', late[0] === 403 && late[1] === 'full', late);
  ok('Someone with an account still signs in.', !!await signIn(cl.pg, kit));
  fs.writeFileSync(acctsFile, keptFile);

  // ---------- 12 (for ON). what was asked, all the way through ----------
  const odd = everAsked.filter(u => !/^\/api\/aj\.php\?a=(acct(-[a-z-]+)?|locker-(list|thumb|put|add|pic|mark|take|get))(&|$)/.test(u) && !(PAYON && /^\/api\/aj\.php\?a=(pay|fam)$/.test(u)));
  ok('All the way through, only the account\'s own questions were asked of the server (' + everAsked.length + ' in all).', everAsked.length > 30 && odd.length === 0, odd.slice(0, 8));
  ok('Nothing of AJ\'s was asked: no sign-in of hers, nothing hidden or on show, no friends, names or invite words.', !everAsked.some(u => /a=(state|signin|signout|locker(&|$)|locker-(in|out|join|names|reset)|post|friend|invite|line|hide|show)|hidden\.json|shelf\//.test(u)));
  ok('Nothing was loaded from another address.', everAway.length === 0, everAway.slice(0, 5));
  ok('No fault on any page.', everFaults.length === 0, everFaults.slice(0, 5));
  ok('No letter was sent, and every letter written is words only with no link but the site\'s own address.', fs.readdirSync(POST).every(f => { const t = fs.readFileSync(path.join(POST, f), 'utf8'), b = t.slice(t.indexOf('\n\n')); return !/<[a-z]/i.test(b) && (b.match(/https?:\/\/\S+/g) || []).every(u => u === HERE || u === HERE + '/'); }));

  // ---------- 11. OPEN: the front door's two buttons. OFF: as it is live today ----------
  const o = await device(null, at('open'));
  await o.pg.goto(at('open') + '/');
  ok('OPEN: the front door shows "Sign in" at the top and "Make a free account" on the free card.', await o.pg.evaluate(() => { const j = Array.from(document.querySelectorAll('a[data-join]')); return j.length === 2 && j.every(a => !a.hidden && a.offsetParent !== null) && j[0].textContent === 'Sign in' && j[1].textContent === 'Make a free account'; }));
  ok('OPEN: its words say what is true once accounts are open, and no longer "nothing you draw is sent to us" without the rest.', await o.pg.evaluate(() => { const all = Array.from(document.querySelectorAll('details')); all.forEach(d => { d.open = true; }); const t = document.body.innerText; return /An account is held by an adult/.test(t) && !/Accounts, when they open/.test(t) && /unless you make a free account/.test(t) && !/and nowhere else/.test(t) && Array.from(document.querySelectorAll('[data-join="off"]')).every(e => e.hidden); }));
  ok('OPEN: the front door still asks the server nothing, and the prices still say opening soon.', o.seen.server.length === 0 && await o.pg.evaluate(() => document.querySelectorAll('.plan .btn.off').length === 2), o.seen.server);
  await shot(o.pg, 'door-open');
  await o.pg.click('.plan a[data-join]');
  await o.pg.waitForSelector('#vJoin:not([hidden])');
  ok('OPEN: "Make a free account" opens the sign-up form.', /account\.html\?new=1$/.test(o.pg.url()) && (await title(o.pg)) === 'Make a free account');
  await o.pg.goto(at('open') + '/');
  await o.pg.click('.top a[data-join]');
  await o.pg.waitForSelector('#vIn:not([hidden])');
  ok('OPEN: "Sign in" opens the sign-in form.', (await title(o.pg)) === 'Sign in');
  await o.pg.goto(at('open') + '/timeline.html?who=mine');
  await o.pg.waitForTimeout(700);
  ok('OPEN: My timeline has a Sign in button that leads to the account page.', await o.pg.evaluate(() => { const b = document.querySelector('.lk-btn'); return !!b && /account\.html$/.test(b.href); }));
  ok('OPEN: no fault.', o.seen.faults.length === 0, o.seen.faults);

  const f = await device(null, at('off'));
  await f.pg.goto(at('off') + '/');
  ok('OFF: the front door shows no button for an account, and reads as it does today.', await f.pg.evaluate(() => Array.from(document.querySelectorAll('[data-join]:not([data-join="off"])')).every(e => e.hidden) && Array.from(document.querySelectorAll('[data-join="off"]')).every(e => !e.hidden) && /Accounts, when they open/.test(document.body.innerText)));
  await f.pg.goto(at('off') + '/account.html').catch(() => {});
  await f.pg.waitForTimeout(800);
  ok('OFF: the account page is not one of the main site\'s pages: it goes on to AJ\'s address like any other.', f.pg.url() === AJ + '/account.html', f.pg.url());
  await f.pg.goto(at('off') + '/timeline.html?who=mine');
  await f.pg.waitForTimeout(700);
  const offAsk = await f.pg.evaluate(() => Promise.all([QA.aj.acct.state(true), QA.aj.acct.signIn('a@b.example', 'xxxxxxxxxx'), QA.aj.locker.box()]).then(r => [QA.aj.acct.on, r[0].signedIn, r[1].status, r[2].status]));
  ok('OFF: the sign-in script asks the server nothing, whatever is called.', f.seen.server.length === 0 && JSON.stringify(offAsk) === '[false,false,0,0]', [f.seen.server, offAsk]);
  const offSrv = await fetch(at('off') + '/api/aj.php?a=acct').then(r => r.status);
  ok('OFF: and the server\'s program there refuses the question.', offSrv === 410, offSrv);
  ok('OFF: no fault.', f.seen.faults.length === 0, f.seen.faults);

  await browser.close();
  servers.forEach(s => s.kill());
  fs.rmSync(WORK, { recursive: true, force: true });
  console.log('\n' + pass + ' passed, ' + fail + ' failed.');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); servers.forEach(s => s.kill()); process.exit(1); });
