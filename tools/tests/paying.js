// MEMBERSHIPS AND THE FAMILY ACCOUNT, IN A BROWSER (the run paying, the main site's leg 4; docs/ideas/paying.md, THE CONTRACT).
// ON THIS COMPUTER ONLY. Needs nothing started first: it makes three copies of the very copy the upload makes for the
// first address, starts PHP's own server for each in a folder of its own, and starts the PRETEND STRIPE
// (tools/tests/pretend-stripe.js), which stands in for Stripe on this computer:
//   ON    (port 8811)  the switches `accounts`, `joinopen` and `paying` on, `payopen` off: memberships work for someone
//                      who knows the way in (account.html#member), and nothing on the site points at them yet.
//   OPEN  (port 8812)  `payopen` on as well: the front door's buttons and the account page's.
//   OFF   (port 8813)  `accounts` and `joinopen` on, `paying` off: the main site exactly as it is today.
//   the pretend Stripe (port 8814).
// MADE-UP PEOPLE ONLY: addresses that end .example, passwords made by chance on each run, held in memory, never
// printed or kept. NO KEY IS EVER USED: the "key", the "signing secret" and the two "price references" are made up
// by chance on each run, put together from pieces, and written only into the test's own scratch folder, standing in
// for Clive's hand. NO MONEY, NO CARD, NO LETTER SENT: the pretend Stripe's page has one button, "Pay (pretend)".
//
// The walk:
//   1. OFF: the account page says memberships are not open yet, and asks nothing about paying or a family.
//   2. ON: nothing points at paying: the front door says "Opening soon", the account page "not open yet".
//   3. The way in (account.html#member): the two buttons, "TEST: no money moves", the terms beside the button.
//      Going to the pretend Stripe and coming back without paying changes nothing.
//   4. Paying for one sketchbook: back to "Thank you", the membership, founding member number 1, 500 drawings,
//      "Manage my membership" to the pretend Stripe and back.
//   5. "Thank you" proves nothing: a person who never paid opens it, waits, and is no member.
//   6. A family: paying, then the family's sketchbooks: one added, a password too short, a new name, a new
//      password (the adult's own password wrong, then right).
//   7. THE FAMILY'S DEVICE: set up with the adult's password; signed out it shows the names; a wrong password; the
//      child's sketchbook opens and is told nothing of the account; the child draws and it saves by itself.
//   8. The adult oversees: the child's drawing in the list, saved as a file, moved to that sketchbook's bin.
//   9. The device taken out: it shows Sign in again. Another device never shows the names.
//  10. As a phone: the family's part fits; and the walk of a family's device again (leg P6): set up, the names, the
//      child's sketchbook, closed, the adult back in, the device taken out.
//  11. The small print in its box shows the wording for memberships.
//  12. OPEN: the front door's buttons and its words; the account page's buttons without the way in.
//  13. All the way through: only the account's, the drawings', the membership's and the family's questions were
//      asked, nothing came from another address but the pretend Stripe's two pages, the made-up key and codes are on
//      no page, and no page had a fault.
// Run: node tools/tests/paying.js        (SHOTS=/some/folder keeps pictures of the screen)
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..');
const AJ = 'http://aj.localhost:8815';
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-paying-'));
const SHOTS = process.env.SHOTS || '';
// name: [port, paying, payopen]
const COPIES = { on: [8811, true, false], open: [8812, true, true], off: [8813, false, false] };
const SP = 8814, STRIPE = 'http://127.0.0.1:' + SP;
const at = name => 'http://localhost:' + COPIES[name][0];
const HERE = at('on'), BASE = HERE + '/';
const priv = name => path.join(WORK, name, 'qriousart-main-private');
let pass = 0, fail = 0;
const servers = [];
function ok(what, good, extra) { console.log((good ? 'PASS  ' : 'FAIL  ') + what + (extra !== undefined && !good ? '  (' + JSON.stringify(extra).slice(0, 600) + ')' : '')); good ? pass++ : fail++; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function shot(pg, name) { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'paying-' + name + '.png'), fullPage: true }); }
const rnd = n => crypto.randomBytes(n).toString('hex');
const person = who => ({ mail: who + '-' + rnd(4) + '@family.example', pw: 't-' + rnd(9) });
// THE MADE-UP KEY, SIGNING SECRET AND PRICE REFERENCES, each put together from pieces and chance, so that nothing
// shaped like a real one is ever written in the project.
const KEY = 'sk' + '_test_' + rnd(12), HOOK = 'whsec' + '_' + rnd(16), P1 = 'price' + '_' + rnd(8), P4 = 'price' + '_' + rnd(8);
const SECRETS = [KEY, HOOK, P1, P4];
function letters(name, mail) {
  const post = path.join(priv(name), 'acct-post');
  if (!fs.existsSync(post)) return [];
  return fs.readdirSync(post).sort().map(f => fs.readFileSync(path.join(post, f), 'utf8')).filter(t => t.split('\n').indexOf('To: ' + mail) !== -1);
}
function codeOf(name, mail) { const l = letters(name, mail).pop() || '', m = l.match(/^ +([0-9]{6})$/m); return m ? m[1] : ''; }

(async () => {
  for (const name of Object.keys(COPIES)) {
    const [port, paying, payopen] = COPIES[name], site = path.join(WORK, name, 'public');
    fs.cpSync(path.join(ROOT, 'public'), site, { recursive: true, filter: s => !/[\\/]api[\\/](main-)?private/.test(s) && !/[\\/]shelf[\\/](art|index\.json)/.test(s) });
    const core = path.join(site, 'js', 'core.js');
    let c = fs.readFileSync(core, 'utf8');
    [['accounts', true], ['joinopen', true], ['paying', paying], ['payopen', payopen]].forEach(([k, v]) => { c = c.replace(new RegExp('^    ' + k + ': (true|false),', 'm'), '    ' + k + ': ' + v + ','); });
    fs.writeFileSync(core, c);
    execFileSync('node', [path.join(ROOT, 'tools', 'address.js'), '--stamp', site, '--as', at(name), '--mode', 'front', '--to', AJ], { stdio: 'pipe' });
    if (paying) {   // THE KEY FILE, as Clive's hand would make it. (The fifth line is listened to on PHP's own server only.)
      fs.mkdirSync(priv(name), { recursive: true });
      fs.writeFileSync(path.join(priv(name), 'pay-key.php'), ['<?php http_response_code(404); exit; ?>', 'key = ' + KEY, 'hook = ' + HOOK, 'one = ' + P1, 'family = ' + P4, 'pretend = ' + STRIPE, ''].join('\n'));
    }
    servers.push(spawn('php', ['-d', 'memory_limit=1024M', '-S', '127.0.0.1:' + port, '-t', site], { stdio: 'ignore' }));
  }
  const sdir = path.join(WORK, 'stripe');
  fs.mkdirSync(sdir);
  fs.writeFileSync(path.join(sdir, 'pretend.json'), JSON.stringify({ key: KEY, hook: HOOK, hookUrl: 'http://127.0.0.1:' + COPIES.on[0] + '/api/aj.php?a=pay-hook', one: P1, family: P4 }));
  fs.writeFileSync(path.join(sdir, 'stripe-log.txt'), '');
  servers.push(spawn('node', [path.join(__dirname, 'pretend-stripe.js'), String(SP), sdir], { stdio: 'ignore' }));
  for (const name of Object.keys(COPIES)) for (let i = 0; i < 60; i++) { try { await fetch(at(name) + '/api/aj.php?a=ping'); break; } catch (e) { await sleep(100); } }
  for (let i = 0; i < 60 && !fs.existsSync(path.join(sdir, 'pretend.ready')); i++) await sleep(100);
  const browser = await chromium.launch();
  const everAsked = [], everAway = [], everFaults = [], everText = [];

  // A device: it notes every fault, every question to the server, and every address that is not this one.
  async function device(opts, here) {
    here = here || HERE;
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1200, height: 900 }, acceptDownloads: true }, opts || {}));
    const seen = { faults: [], server: [], away: [] };
    await ctx.route(AJ + '/**', r => r.fulfill({ contentType: 'text/html', body: '<title>AJ</title><p>AJ</p>' }));
    const pg = await ctx.newPage();
    pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource: the server responded with a status of 4(00|01|03|04|09|29)/.test(m.text())) { seen.faults.push(m.text().slice(0, 200)); everFaults.push(m.text().slice(0, 200)); } });
    pg.on('pageerror', e => { seen.faults.push('PAGE ' + String(e.message).slice(0, 200)); everFaults.push('PAGE ' + String(e.message).slice(0, 200)); });
    pg.on('response', r => { if (r.status() === 404 && !/\/api\/aj\.php\?a=locker-add$/.test(r.url()) && !/favicon\.ico$/.test(r.url())) { seen.faults.push('404 ' + r.url()); everFaults.push('404 ' + r.url()); } });
    pg.on('request', r => {
      const u = r.url();
      if (/^data:|^blob:/.test(u)) return;
      if (u.indexOf(here + '/') !== 0) { if (u.indexOf(AJ + '/') !== 0) { seen.away.push(u); everAway.push(u); } return; }
      if (/\/api\/|\/shelf\//.test(u)) { seen.server.push(u.slice(here.length)); if (here === HERE) everAsked.push(u.slice(here.length)); }
    });
    return { ctx, pg, seen };
  }
  const says = async pg => { await pg.waitForTimeout(150); return (await pg.locator('#acSays').textContent() || '').trim(); };
  const title = pg => pg.locator('#acTitle').textContent();
  async function until(fn, ms) { const t = Date.now(); for (;;) { const v = await fn().catch(() => false); if (v) return v; if (Date.now() - t > (ms || 15000)) return false; await sleep(250); } }
  const saysLike = (pg, re, ms) => until(async () => re.test(await says(pg)), ms || 8000);
  const shown = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); return !!e && e.offsetParent !== null; }, sel);
  const words = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel);
  // What the page shows is kept, to prove at the end that no made-up key or code was ever on one.
  const keep = async pg => { everText.push(await pg.content()); };
  async function agree(pg) {
    await pg.click('#jnTerms');
    await pg.waitForSelector('#spBox[open]');
    await pg.waitForSelector('#spText h2');
    await pg.evaluate(() => { const b = document.getElementById('spScroll'); b.scrollTop = b.scrollHeight; });
    await pg.click('#spAgree');
    await until(() => pg.evaluate(() => !document.getElementById('spBox').open), 4000);
  }
  // Makes a free account by the page, all the way. True if it ends signed in.
  async function join(pg, who, name, base, book) {
    base = base || BASE;
    await pg.goto(base + 'account.html?new=1');
    await pg.waitForSelector('#vJoin:not([hidden])');
    await pg.fill('#jnMail', who.mail); await pg.fill('#jnPass', who.pw);
    if (book) await pg.fill('#jnName', book);      // (a made-up name the page did not suggest, so that it cannot be the same as a child's by chance)
    await pg.check('#jnAdult'); await agree(pg);
    await pg.click('#fJoin button[type=submit]');
    if (!await until(() => pg.locator('#vCode:not([hidden])').count(), 8000)) return false;
    await pg.fill('#cdCode', codeOf(name || 'on', who.mail));
    await pg.click('#fCode button[type=submit]');
    return until(() => pg.locator('#vMe:not([hidden])').count(), 8000);
  }
  async function signIn(pg, who) {
    await pg.goto(BASE + 'account.html');
    await pg.waitForSelector('#vIn:not([hidden])');
    await pg.fill('#inMail', who.mail); await pg.fill('#inPass', who.pw);
    await pg.click('#fIn button[type=submit]');
    return until(() => pg.locator('#vMe:not([hidden])').count(), 8000);
  }
  // The way in, a button, the pretend Stripe's page, "Pay (pretend)", and back. True if it ends on "Thank you" as a member.
  async function payFor(pg, kind) {
    await pg.goto(BASE + 'account.html#member');
    await pg.waitForSelector('#payBuy:not([hidden])');
    await pg.click('#payBuy button[data-kind="' + kind + '"]');
    await pg.waitForURL(STRIPE + '/pay/**');
    await pg.click('#pay');
    await pg.waitForURL(BASE + 'account.html#thanks');
    return saysLike(pg, /^Thank you\. Your membership has started\.$/, 30000);
  }
  async function stroke(pg, n) {
    const b = await pg.locator('#view').boundingBox();
    for (let k = 0; k < n; k++) {
      const y = b.y + 60 + k * 22;
      await pg.mouse.move(b.x + 90, y); await pg.mouse.down();
      for (let i = 1; i <= 8; i++) await pg.mouse.move(b.x + 90 + i * 28, y + (i % 2) * 7);
      await pg.mouse.up();
      await pg.waitForTimeout(160);
    }
  }
  const box = pg => pg.evaluate(() => QA.aj.locker.box().then(r => r.ok ? r.box.items.map(it => ({ id: it.id, strokes: it.strokes, where: it.where })) : 'no ' + r.status));

  // ---------- 1. OFF: as it is today ----------
  const f = await device(null, at('off'));
  const olly = person('olly');
  ok('OFF: a free account is made as it is today.', !!await join(f.pg, olly, 'off', at('off') + '/'));
  await f.pg.waitForTimeout(800);
  ok('OFF: the account page says memberships are not open yet, with its tick, and shows no button, no family and no TEST line.',
    /not open yet/.test(await words(f.pg, '#payOff')) && await shown(f.pg, '#meTell') && !await shown(f.pg, '#payBox') && !await shown(f.pg, '#famBox') && !await shown(f.pg, '#payTest'));
  ok('OFF: nothing about paying or a family was asked of the server.', !f.seen.server.some(u => /a=(pay|fam)/.test(u)), f.seen.server);
  const offAsk = await f.pg.evaluate(() => Promise.all([QA.aj.pay.state(), QA.aj.pay.start('one'), QA.aj.fam.state(), QA.aj.fam.open('a', 'xxxxxxxx'), QA.aj.fam.list('a')]).then(r => [QA.aj.pay.on].concat(r.map(x => x.status))));
  ok('OFF: the sign-in script asks none of them, whatever is called.', JSON.stringify(offAsk) === '[false,0,0,0,0,0]' && !f.seen.server.some(u => /a=(pay|fam)/.test(u)), offAsk);
  await f.pg.goto(at('off') + '/');
  ok('OFF: the front door says "Opening soon" twice and shows nothing that leads to paying.', await f.pg.evaluate(() => document.querySelectorAll('.plan .btn.off').length === 2 && Array.from(document.querySelectorAll('.plan .btn.off')).every(e => e.offsetParent !== null) && Array.from(document.querySelectorAll('[data-payopen]:not([data-payopen="off"])')).every(e => e.hidden) && /Founding memberships open soon/.test(document.body.innerText)));
  ok('OFF: no fault.', f.seen.faults.length === 0, f.seen.faults);
  await f.ctx.close();

  // ---------- 2. ON: nothing points at paying ----------
  let d = await device();
  let pg = d.pg;
  await pg.goto(BASE);
  ok('ON: the front door still says "Opening soon" twice, shows nothing that leads to paying, and asks the server nothing.', d.seen.server.length === 0 && await pg.evaluate(() => Array.from(document.querySelectorAll('.plan .btn.off')).filter(e => e.offsetParent !== null).length === 2 && Array.from(document.querySelectorAll('[data-payopen]:not([data-payopen="off"])')).every(e => e.hidden)), d.seen.server);
  const pat = person('pat');
  ok('ON: Pat makes a free account.', !!await join(pg, pat));
  await pg.waitForTimeout(800);
  ok('ON: without the way in, the account page says memberships are not open yet and shows no button.', /not open yet/.test(await words(pg, '#payOff')) && !await shown(pg, '#payBox'));
  ok('ON: a free account has no family part.', !await shown(pg, '#famBox'));

  // ---------- 3. the way in ----------
  await pg.goto(BASE + 'account.html#member');
  await pg.waitForSelector('#payBuy:not([hidden])');
  await keep(pg);
  ok('The way in shows two buttons: one sketchbook, and a family.', await pg.evaluate(() => { const b = Array.from(document.querySelectorAll('#payBuy button')); return b.length === 2 && b.every(x => x.offsetParent !== null) && /one sketchbook/.test(b[0].textContent) && /a family/.test(b[1].textContent); }));
  ok('It says plainly "TEST: no money moves", for the key is a test key.', await shown(pg, '#payTest') && (await words(pg, '#payTest')) === 'TEST: no money moves.');
  ok('Beside the buttons: paying is on Stripe\'s own page, and paying means agreeing to the small print, with its link.', /Stripe's own page/.test(await words(pg, '#payBuy')) && /By paying you agree to the small print/.test(await words(pg, '#payBuy')) && await pg.locator('#payBuy a[href="smallprint.html"]').count() === 1);
  ok('No price is written on the account page: it points at the front door for them.', !/£|\bGBP\b/.test(await words(pg, '#vMe')) && await pg.locator('#payBuy a[href="index.html#join"]').count() === 1);
  ok('"Not open yet" and its tick are out of the way.', !await shown(pg, '#payOff'));
  await shot(pg, 'way-in');
  await pg.click('#payBuy button[data-kind="one"]');
  await pg.waitForURL(STRIPE + '/pay/**');
  ok('A button leads to Stripe\'s own page (here the pretend one), and nothing was paid on ours.', /PRETEND STRIPE/.test(await pg.locator('h1').textContent()));
  await pg.click('#back');
  await pg.waitForURL(BASE + 'account.html#member');
  await pg.waitForSelector('#payBuy:not([hidden])');
  ok('Coming back without paying changes nothing: still no member, the buttons still there.', await pg.evaluate(() => QA.aj.pay.state().then(r => r.ok && r.pay.member === false && r.pay.kind === '')));

  // ---------- 4. paying for one sketchbook ----------
  ok('Pat pays on the pretend Stripe and comes back to "Thank you": the membership has started.', !!await payFor(pg, 'one') && (await title(pg)) === 'Thank you');
  await keep(pg);
  const w1 = await words(pg, '#payWords');
  ok('The page says: a membership for one sketchbook, founding member number 1, up to 500 drawings, and the day it renews.', /^You have a membership for one sketchbook, and you are founding member number 1\. It keeps up to 500 drawings\. It renews on \d{1,2} [A-Z][a-z]+ \d{4}\.$/.test(w1), w1);
  ok('The drawings part says 500 too.', !!await until(async () => /of 500 drawings/.test(await words(pg, '#keepWords')), 8000), await words(pg, '#keepWords'));
  ok('The buttons to pay are gone, and "Manage my membership" is there. Still "TEST: no money moves".', !await shown(pg, '#payBuy') && await shown(pg, '#payManage') && await shown(pg, '#payTest'));
  ok('One sketchbook has no family part.', !await shown(pg, '#famBox'));
  await shot(pg, 'thanks');
  await pg.click('#payManage');
  await pg.waitForURL(STRIPE + '/portal/**');
  ok('"Manage my membership" opens Stripe\'s own page (here the pretend one).', /manage a membership/.test(await pg.locator('h1').textContent()));
  await pg.click('#back');
  await pg.waitForURL(BASE + 'account.html');
  await pg.waitForSelector('#vMe:not([hidden])');
  ok('And comes back to the account page, still a member.', !!await until(async () => /founding member number 1/.test(await words(pg, '#payWords')), 8000));
  await pg.goto(BASE + 'account.html#member');
  await pg.waitForSelector('#payMan:not([hidden])');
  ok('A member is not offered the buttons again, even by the way in.', !await shown(pg, '#payBuy'));

  // ---------- 5. "Thank you" proves nothing ----------
  const s2 = await device();
  const sam = person('sam');
  await join(s2.pg, sam);
  await s2.pg.goto(BASE + 'account.html#thanks');
  ok('Someone who never paid opens "Thank you": the page waits for Stripe, and says so.', !!await saysLike(s2.pg, /^Thank you\. We are waiting for Stripe/, 8000) && (await title(s2.pg)) === 'Thank you');
  await s2.pg.waitForTimeout(7000);
  ok('And is no member, however long the page waits: only Stripe\'s own message makes one.', await s2.pg.evaluate(() => QA.aj.pay.state().then(r => r.ok && r.pay.member === false)) && !/You have a membership/.test(await words(s2.pg, '#vMe')));
  ok('No fault on that device.', s2.seen.faults.length === 0, s2.seen.faults);
  await s2.ctx.close();

  // ---------- 6. a family ----------
  const fd = await device();
  pg = fd.pg;
  const fay = person('fay');
  await join(pg, fay, null, null, 'Amber Heron');
  ok('Fay pays for a family and comes back to "Thank you".', !!await payFor(pg, 'family'));
  const w2 = await words(pg, '#payWords');
  ok('The page says: a membership for a family, founding member number 2, each sketchbook keeps up to 500.', /^You have a membership for a family, and you are founding member number 2\. Each sketchbook keeps up to 500 drawings\. It renews on /.test(w2), w2);
  ok('The family\'s part is there: one sketchbook, hers, and no device set up.', !!await until(() => shown(pg, '#famBox'), 8000) && await pg.locator('#famList li').count() === 1 && /\(yours\)/.test(await words(pg, '#famList')) && /^0 devices are set up for your family\.$/.test(await words(pg, '#famDevs')));
  const act = t => pg.locator('#famActs button', { hasText: t });
  await act('Add a sketchbook').click();
  ok('"Add a sketchbook" asks for a made-up name, which the page suggests, and a password: not the adult\'s own.', await shown(pg, '#fmName') && await shown(pg, '#fmNext') && !await shown(pg, '#fmOwn') && /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(await pg.inputValue('#fmName')));
  await pg.fill('#fmName', 'Blue Fox'); await pg.fill('#fmNext', '12');
  await pg.click('#fFam button[type=submit]');
  ok('A password of two letters is turned away: four at least.', !!await saysLike(pg, /needs at least 4 letters or numbers/) && await pg.locator('#famList li').count() === 1);
  const kidPw = 'k' + rnd(3);
  await pg.fill('#fmNext', kidPw);
  await pg.click('#fFam button[type=submit]');
  ok('With four or more it is added: two sketchbooks.', !!await saysLike(pg, /^The sketchbook is added\.$/) && await pg.locator('#famList li').count() === 2 && /Blue Fox/.test(await words(pg, '#famList')));
  const row = () => pg.locator('#famList li', { hasText: /Blue Fox|Red Owl/ });
  await row().locator('button', { hasText: 'Rename' }).click();
  await pg.fill('#fmName', 'Red Owl');
  await pg.click('#fFam button[type=submit]');
  ok('Its made-up name is changed.', !!await saysLike(pg, /^The name is changed\.$/) && /Red Owl/.test(await words(pg, '#famList')) && !/Blue Fox/.test(await words(pg, '#famList')));
  await row().locator('button', { hasText: 'New password' }).click();
  ok('A new password for a child asks for the adult\'s own password too.', await shown(pg, '#fmNext') && await shown(pg, '#fmOwn') && !await shown(pg, '#fmName'));
  const kidPw2 = 'n' + rnd(3);
  await pg.fill('#fmNext', kidPw2); await pg.fill('#fmOwn', 'not-' + rnd(5));
  await pg.click('#fFam button[type=submit]');
  ok('The adult\'s password wrong: nothing changes.', !!await saysLike(pg, /^That is not your password\./, 12000));
  await pg.fill('#fmNext', kidPw2); await pg.fill('#fmOwn', fay.pw);
  await pg.click('#fFam button[type=submit]');
  ok('Right: the new password is set.', !!await saysLike(pg, /^The new password is set\./, 12000));
  ok('The boxes are emptied after each try: no password stays on the page.', (await pg.inputValue('#fmNext')) === '' && (await pg.inputValue('#fmOwn')) === '');
  await shot(pg, 'family');

  // ---------- 7. the family's device ----------
  await act('Set this device up for our family').click();
  ok('Setting the device up asks for the adult\'s own password, and says what it means.', await shown(pg, '#fmOwn') && !await shown(pg, '#fmNext') && /shows your family's sketchbook names to anyone who uses it/.test(await words(pg, '#fmWords')));
  await pg.fill('#fmOwn', fay.pw);
  await pg.click('#fFam button[type=submit]');
  ok('It is set up: one device, this one.', !!await saysLike(pg, /^This device is set up for your family\./, 12000) && /^1 device is set up for your family, and this is one of them\.$/.test(await words(pg, '#famDevs')) && await act('Take this device out').count() === 1 && await act('Set this device up').count() === 0);
  await pg.click('#meOut');
  await pg.waitForSelector('#vFam:not([hidden])');
  await keep(pg);
  ok('Signed out, the device shows the family\'s two names to choose from, and no address.', (await title(pg)) === 'Whose sketchbook?' && await pg.locator('#whoList button').count() === 2 && (await words(pg, '#whoList')) === 'Amber Heron Red Owl' && (await pg.content()).indexOf(fay.mail) === -1, [await words(pg, '#whoList'), (await pg.content()).indexOf(fay.mail) !== -1]);
  await shot(pg, 'names');
  await pg.reload();
  await pg.waitForSelector('#vFam:not([hidden])');
  ok('Opened afresh, the same: the names.', await pg.locator('#whoList button').count() === 2);
  await pg.locator('#whoList button', { hasText: 'Red Owl' }).click();
  await pg.fill('#opWord', kidPw);
  await pg.click('#fOpen button[type=submit]');
  ok('The old password opens nothing.', !!await saysLike(pg, /^That is not your password\./, 12000) && (await pg.inputValue('#opWord')) === '');
  await pg.fill('#opWord', kidPw2);
  await pg.click('#fOpen button[type=submit]');
  await pg.waitForSelector('#vKid:not([hidden])');
  await keep(pg);
  ok('The new one opens the child\'s sketchbook: its name, My drawings, Draw now, Close my sketchbook.', (await title(pg)) === 'Your sketchbook' && (await words(pg, '#kidName')) === 'Red Owl' && await shown(pg, '#kidOut'));
  await shot(pg, 'child');
  const kidState = await pg.evaluate(() => QA.aj.acct.state(true));
  ok('The child\'s sketchbook is told a name and nothing else of the account: no address.', kidState.signedIn === true && kidState.child === true && kidState.name === 'Red Owl' && kidState.email === '' && (await pg.content()).indexOf(fay.mail) === -1, kidState);
  const kidAsk = await pg.evaluate(pw => Promise.all([QA.aj.pay.state(), QA.aj.fam.add('X Y', 'abcd'), QA.aj.fam.device(pw), QA.aj.acct.pass(pw, 'another-one-9'), QA.aj.acct.close(pw), QA.aj.fam.list('a')]).then(r => r.map(x => x.status)), kidPw2);
  ok('From the child\'s sketchbook nothing of the adult\'s can be done: the membership, a new sketchbook, a device, the password, closing, looking at the adult\'s.', kidAsk.every(c => c === 401 || c === 403 || c === 404), kidAsk);
  await pg.goto(BASE + 'studio.html');
  await pg.waitForSelector('#newDlg[open]', { timeout: 15000 });
  await pg.click('#newStart');
  await pg.waitForTimeout(500);
  await stroke(pg, 3);
  const kidDrawing = await until(async () => { const b = await box(pg); return Array.isArray(b) && b.length === 1 && b[0].strokes === 3 ? b[0].id : false; }, 60000);
  ok('The child draws, and the drawing saves to the child\'s own sketchbook by itself.', !!kidDrawing, await box(pg));
  await pg.goto(BASE + 'account.html');
  await pg.waitForSelector('#vKid:not([hidden])');
  await pg.click('#kidOut');
  await pg.waitForSelector('#vFam:not([hidden])');
  ok('"Close my sketchbook" goes back to the names.', await pg.locator('#whoList button').count() === 2);
  ok('Closed, the child\'s drawings are out of sight on the device: nothing is signed in.', await pg.evaluate(() => QA.aj.acct.state(true).then(s => s.signedIn === false)));

  // ---------- 8. the adult oversees ----------
  await pg.locator('#whoList button').first().click();
  await pg.fill('#opWord', fay.pw);
  await pg.click('#fOpen button[type=submit]');
  await pg.waitForSelector('#vMe:not([hidden])');
  ok('The adult\'s own name on the device opens with the adult\'s password: the account page.', (await title(pg)) === 'Your account' && (await words(pg, '#meMail')) === fay.mail);
  ok('The adult\'s own sketchbook does not hold the child\'s drawing.', JSON.stringify(await box(pg)) === '[]', await box(pg));
  await until(() => shown(pg, '#famBox'), 8000);
  await row().locator('button', { hasText: 'Its drawings' }).click();
  ok('"Its drawings" lists the child\'s one drawing, with its small picture.', !!await until(async () => await pg.locator('#lookList li').count() === 1 && /Save as a file/.test(await words(pg, '#lookList')), 8000) && (await words(pg, '#lookHead')) === 'The drawings in Red Owl' && !!await until(() => pg.locator('#lookList img[src^="data:image/jpeg"]').count(), 8000), await words(pg, '#lookBox'));
  await shot(pg, 'overseeing');
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 15000 }), pg.locator('#lookList button', { hasText: 'Save as a file' }).click()]);
  const dlPath = await dl.path(), dlDoc = JSON.parse(fs.readFileSync(dlPath, 'utf8'));
  ok('"Save as a file" hands the adult the drawing as a file, the child\'s own three strokes.', /\.qriousart\.json$/.test(dl.suggestedFilename()) && dlDoc.id === kidDrawing && dlDoc.log.filter(o => o.k === 's').length === 3, dl.suggestedFilename());
  await pg.locator('#lookList button', { hasText: 'Move to its bin' }).click();
  ok('"Move to its bin" moves it to that sketchbook\'s own bin, which keeps it.', !!await until(async () => /\(in its bin\)/.test(await words(pg, '#lookList')), 8000) && await pg.locator('#lookList button', { hasText: 'Move to its bin' }).count() === 0 && await pg.locator('#lookList li').count() === 1);
  ok('Nothing there lets the adult draw on, change or remove a child\'s drawing: two kinds of button only.', await pg.evaluate(() => Array.from(document.querySelectorAll('#lookBox button')).every(b => /^(Save as a file|Move to its bin)$/.test(b.textContent))));

  // ---------- 9. the device taken out ----------
  await act('Take this device out').click();
  ok('The device is taken out of the family.', !!await saysLike(pg, /^This device is taken out of your family\.$/) && /^0 devices are set up/.test(await words(pg, '#famDevs')) && await act('Set this device up for our family').count() === 1);
  await pg.click('#meOut');
  await pg.waitForSelector('#vIn:not([hidden])');
  ok('Signed out, it shows Sign in, as any device does: no names.', (await title(pg)) === 'Sign in' && !await shown(pg, '#vFam'));
  const other = await device();
  await other.pg.goto(BASE + 'account.html');
  await other.pg.waitForSelector('#vIn:not([hidden])');
  await other.pg.waitForTimeout(600);
  ok('A visitor\'s account page asked one thing only, as before: is anyone signed in.', other.seen.server.length === 1 && /^\/api\/aj\.php\?a=acct$/.test(other.seen.server[0]), other.seen.server);
  const otherAsk = await other.pg.evaluate(pw => Promise.all([QA.aj.fam.state(), QA.aj.fam.open('a', pw)]).then(r => r.map(x => x.status)), kidPw2);
  ok('Another device never shows the names, and a child\'s password opens nothing there.', !await shown(other.pg, '#vFam') && JSON.stringify(otherAsk) === '[401,401]', otherAsk);
  await other.ctx.close();

  // ---------- 10. as a phone ----------
  const ph = await device({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
  ok('As a phone: Fay signs in.', !!await signIn(ph.pg, fay));
  await until(() => shown(ph.pg, '#famBox'), 8000);
  await ph.pg.locator('#famList li', { hasText: 'Red Owl' }).locator('button', { hasText: 'Its drawings' }).tap();
  await until(() => ph.pg.locator('#lookList li').count(), 8000);
  ok('As a phone: the membership and the family\'s part fit the screen, with nothing off its side.', await ph.pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && Array.from(document.querySelectorAll('#payBox, #famBox, #famBox button, #lookList li')).every(e => { const r = e.getBoundingClientRect(); return r.width === 0 || (r.left >= -1 && r.right <= window.innerWidth + 1); })));
  await shot(ph.pg, 'phone');
  const fits = () => ph.pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const phAct = t => ph.pg.locator('#famActs button', { hasText: t });
  await phAct('Set this device up for our family').tap();
  await ph.pg.fill('#fmOwn', fay.pw);
  await ph.pg.locator('#fFam button[type=submit]').tap();
  ok('As a phone: the phone is set up for the family.', !!await until(async () => /^1 device is set up for your family, and this is one of them\.$/.test(await words(ph.pg, '#famDevs')), 12000));
  await ph.pg.locator('#meOut').tap();
  await ph.pg.waitForSelector('#vFam:not([hidden])');
  await keep(ph.pg);
  ok('As a phone: signed out it shows the two names, each a button big enough for a finger, and no address.', (await title(ph.pg)) === 'Whose sketchbook?' && (await words(ph.pg, '#whoList')) === 'Amber Heron Red Owl' && await fits()
    && await ph.pg.evaluate(() => Array.from(document.querySelectorAll('#whoList button')).every(b => b.getBoundingClientRect().height >= 40)) && (await ph.pg.content()).indexOf(fay.mail) === -1);
  await shot(ph.pg, 'phone-names');
  await ph.pg.locator('#whoList button', { hasText: 'Red Owl' }).tap();
  await ph.pg.fill('#opWord', kidPw2);
  await ph.pg.locator('#fOpen button[type=submit]').tap();
  await ph.pg.waitForSelector('#vKid:not([hidden])');
  ok('As a phone: the child\'s password opens the child\'s sketchbook, which fits the screen and says the adult can see the drawings.', (await title(ph.pg)) === 'Your sketchbook' && (await words(ph.pg, '#kidName')) === 'Red Owl' && await fits() && /can see/.test(await words(ph.pg, '#vKid')), await words(ph.pg, '#vKid'));
  await shot(ph.pg, 'phone-child');
  await ph.pg.locator('#kidOut').tap();
  await ph.pg.waitForSelector('#vFam:not([hidden])');
  await ph.pg.locator('#whoList button').first().tap();
  await ph.pg.fill('#opWord', fay.pw);
  await ph.pg.locator('#fOpen button[type=submit]').tap();
  await ph.pg.waitForSelector('#vMe:not([hidden])');
  await until(() => shown(ph.pg, '#famBox'), 8000);
  await phAct('Take this device out').tap();
  ok('As a phone: closed, the adult back in by the adult\'s own name, and the phone taken out of the family again.', !!await until(async () => /^0 devices are set up/.test(await words(ph.pg, '#famDevs')), 12000) && await phAct('Set this device up for our family').count() === 1);
  ok('As a phone: no fault.', ph.seen.faults.length === 0, ph.seen.faults);
  await ph.ctx.close();

  // ---------- 11. the small print in its box ----------
  const sp = await device();
  await sp.pg.goto(BASE + 'account.html?new=1');
  await sp.pg.waitForSelector('#vJoin:not([hidden])');
  await sp.pg.click('#spOpen');
  await sp.pg.waitForSelector('#spText h2');
  const spSees = await sp.pg.evaluate(() => { const q = s => Array.from(document.querySelectorAll('#spText ' + s)); return { on: q('[data-pay="on"]').length, onShown: q('[data-pay="on"]').filter(e => !e.hidden).length, offShown: q('[data-pay="off"]').filter(e => !e.hidden).length, plan: q('.plan').filter(e => !e.hidden).length, acctOff: q('[data-acct="off"]').filter(e => !e.hidden).length }; });
  ok('In its box the small print shows the wording for memberships, and none of the wording from before them.', spSees.on > 0 && spSees.onShown === spSees.on && spSees.offShown === 0 && spSees.plan === 0 && spSees.acctOff === 0, spSees);
  await sp.pg.goto(BASE + 'smallprint.html');
  const pageSees = await sp.pg.evaluate(() => { const q = s => Array.from(document.querySelectorAll('main ' + s)); return { onShown: q('[data-pay="on"]').filter(e => !e.hidden).length, offShown: q('[data-pay="off"]').filter(e => !e.hidden).length }; });
  ok('The same as the small print page itself shows.', pageSees.onShown === spSees.onShown && pageSees.offShown === 0, pageSees);
  await sp.ctx.close();

  // ---------- 13 (here, before OPEN, for ON alone). all the way through ----------
  const odd = everAsked.filter(u => !/^\/api\/aj\.php\?a=(acct(-[a-z-]+)?|locker-(list|thumb|put|add|pic|mark|take|get)|pay(-start|-manage)?|fam(-(add|name|pass|device|device-out|open|close|list|thumb|get|bin))?)(&|$)/.test(u));
  ok('All the way through, only the account\'s, the drawings\', the membership\'s and the family\'s questions were asked of the server (' + everAsked.length + ' in all).', everAsked.length > 40 && odd.length === 0, odd.slice(0, 8));
  ok('Nothing of AJ\'s was asked.', !everAsked.some(u => /a=(state|signin|signout|locker(&|$)|locker-(in|out|join|names|reset)|post|friend|invite|line|hide|show)|hidden\.json|shelf\//.test(u)));
  const strange = everAway.filter(u => !/^http:\/\/127\.0\.0\.1:8814\/(pay\/cs_[a-f0-9]+(\/done|\/back)?|portal\/bps_[a-f0-9]+|favicon\.ico)$/.test(u));
  ok('Nothing came from another address but the pretend Stripe\'s own two pages.', strange.length === 0, strange.slice(0, 5));
  ok('The made-up key, signing secret and price references were on no page, and in no question the browser asked.', !everText.some(t => SECRETS.some(s => t.indexOf(s) !== -1)) && !everAsked.concat(everAway).some(u => SECRETS.some(s => u.indexOf(s) !== -1)));
  const slog = fs.readFileSync(path.join(sdir, 'stripe-log.txt'), 'utf8');
  ok('The pretend Stripe was never told an address, a name or a password: a reference and no more.', slog.length > 0 && ![pat.mail, fay.mail, pat.pw, fay.pw, 'Red Owl', 'Blue Fox'].some(s => slog.indexOf(s) !== -1));
  ok('No fault on any page.', everFaults.length === 0, everFaults.slice(0, 5));
  await d.ctx.close(); await fd.ctx.close();

  // ---------- 12. OPEN: the buttons are on ----------
  const o = await device(null, at('open'));
  await o.pg.goto(at('open') + '/');
  ok('OPEN: the front door shows "Become a member" twice in place of "Opening soon", and both lead to the account page\'s membership part.', await o.pg.evaluate(() => { const a = Array.from(document.querySelectorAll('.plan a[data-payopen]')); return a.length === 2 && a.every(x => !x.hidden && x.offsetParent !== null && x.textContent === 'Become a member' && /account\.html#member$/.test(x.href)) && Array.from(document.querySelectorAll('.plan .btn.off')).every(e => e.offsetParent === null); }));
  ok('OPEN: its words say what is true once memberships are open.', await o.pg.evaluate(() => { Array.from(document.querySelectorAll('details')).forEach(x => { x.open = true; }); const t = document.body.innerText; return /Founding memberships are open\./.test(t) && !/open soon|when it opens|The plan is that|before memberships open|plan as it stands/.test(t) && /They stay yours\. You can still see them and save them as files/.test(t) && /The terms are in the small print\./.test(t); }));
  ok('OPEN: the front door still asks the server nothing.', o.seen.server.length === 0, o.seen.server);
  await shot(o.pg, 'door-open');
  const una = person('una');
  await join(o.pg, una, 'open', at('open') + '/');
  await until(() => shown(o.pg, '#payBuy'), 8000);
  ok('OPEN: the account page shows the two buttons without the way in.', await shown(o.pg, '#payBuy') && !await shown(o.pg, '#payOff') && await shown(o.pg, '#payTest'));
  ok('OPEN: no fault.', o.seen.faults.length === 0, o.seen.faults);

  await browser.close();
  servers.forEach(s => s.kill());
  fs.rmSync(WORK, { recursive: true, force: true });
  console.log('\n' + pass + ' passed, ' + fail + ' failed.');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); servers.forEach(s => s.kill()); process.exit(1); });
