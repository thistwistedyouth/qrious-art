// THE INVITATION (24 Dec 2026, the switch `invitecard`). Needs PHP's own server (php -S 127.0.0.1:8791 -t public)
// and a test folder with no password chosen yet: remove `qriousart-private/` beside the project first.
// A made-up AJ makes an invite word, the invitation holds the address and the word, Copy copies it, the link opens
// the sign-up form with the word typed in and out of the address bar, a made-up friend joins, a used link says so.
const { chromium } = require('playwright');
const B = 'http://127.0.0.1:8791/';
(async () => {
  const br = await chromium.launch();
  let pass = 0, fail = 0;
  const ok = (w, c, x) => { if (c) { pass++; console.log('PASS ', w); } else { fail++; console.log('FAIL ', w, x === undefined ? '' : JSON.stringify(x)); } };
  const pw = 't-' + Math.random().toString(36).slice(2) + 'Zq9';
  const aj = await br.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await aj.newPage();
  p.on('pageerror', e => { fail++; console.log('FAIL  page error', e.message); });
  await p.goto(B + 'signin.html');
  await p.waitForSelector('#paneFirst:not([hidden])');
  // The form puts the cursor in a box by itself a moment after it shows; typing inside that moment lands in the
  // wrong box (found 28 Dec 2026, see suggest.js). Wait until the cursor is where the page puts it, then type.
  const settled = (pg, id) => pg.waitForFunction(i => document.activeElement && document.activeElement.id === i, id, { timeout: 3000 }).catch(() => {});
  await settled(p, 'newPw');
  await p.fill('#newPw', pw); await p.fill('#newPw2', pw); await p.click('#paneFirst button[type=submit]');
  await p.waitForSelector('#paneDone:not([hidden])');
  await p.fill('#wordNote', 'for Sam'); await p.click('#wordForm button[type=submit]');
  await p.waitForSelector('#wordNew:not([hidden])');
  const word = await p.textContent('#wordShow');
  const card = await p.inputValue('#wordCardText');
  ok('the invitation holds the word', card.includes('Your invite word is: ' + word), card);
  const link = (card.match(/http\S+/) || [''])[0];
  ok('the invitation holds the address with the word', link === B + 'locker.html#join=' + word.replace(/ /g, '-'), link);
  ok('the invitation says what they join', /own sketchbook and your own timeline/.test(card) && /13 or over/.test(card) && card.indexOf(String.fromCharCode(8212)) < 0);
  await p.click('#wordCard');
  await p.waitForTimeout(300);
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  ok('Copy the invitation copies it', clip === card, clip);
  await p.click('#wordCopy'); await p.waitForTimeout(200);
  ok('Copy the word only copies the word', await p.evaluate(() => navigator.clipboard.readText()) === word);
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/leg1-aj.png', fullPage: true });
  await p.click('#wordDone');
  ok('Done clears the invitation', await p.inputValue('#wordCardText') === '' && await p.isHidden('#wordNew'));

  const fr = await br.newContext();
  const q = await fr.newPage();
  q.on('pageerror', e => { fail++; console.log('FAIL  page error', e.message); });
  await q.goto(link);
  await q.waitForSelector('#paneJoin:not([hidden])');
  ok('the link opens the sign-up form with the word typed in', await q.inputValue('#joinInvite') === word);
  ok('the word is out of the address bar', q.url() === B + 'locker.html', q.url());
  ok('the hello shows', await q.isVisible('#joinHello'));
  if (process.env.SHOTS) await q.screenshot({ path: process.env.SHOTS + '/leg1-friend.png', fullPage: true });
  const fpw = 'f-' + Math.random().toString(36).slice(2) + 'Xy7';
  await settled(q, 'joinName');
  await q.fill('#joinName', 'Sam Sketch'); await q.fill('#joinPw', fpw); await q.fill('#joinPw2', fpw);
  await q.click('#paneJoin button[type=submit]');
  await q.waitForSelector('#paneDone:not([hidden])');
  ok('the friend is signed up', /Sam Sketch/.test(await q.textContent('#doneHi')));
  // the same link again: used up, and this device is signed in
  await q.goto(link); await q.waitForSelector('#paneDone:not([hidden])');
  ok('signed in already: the page stays', true);
  const other = await (await br.newContext()).newPage();
  await other.goto(link); await other.waitForSelector('#paneIn:not([hidden])');
  ok('a used invitation says so', /can't be used just now/.test(await other.textContent('#inMsg')), await other.textContent('#inMsg'));
  // a plain visit shows no hello; #join with no word opens the form empty when a word is open
  await p.fill('#wordNote', 'for Kit'); await p.click('#wordForm button[type=submit]'); await p.waitForSelector('#wordNew:not([hidden])');
  await other.goto(B + 'locker.html'); await other.waitForSelector('#paneIn:not([hidden])');
  ok('a plain visit starts on Sign in', await other.isHidden('#paneJoin'));
  await other.goto(B + 'signin.html'); await other.goto(B + 'locker.html#join'); await other.waitForSelector('#paneJoin:not([hidden])');
  ok('#join alone opens the form, empty', await other.inputValue('#joinInvite') === '');
  await other.goto(B + 'signin.html'); await other.goto(B + 'locker.html#join=<script>'); await other.waitForSelector('#paneIn:not([hidden])');
  ok('an odd link is ignored', await other.isHidden('#paneJoin'));
  console.log(pass + ' passed, ' + fail + ' failed');
  await br.close(); process.exit(fail ? 1 : 0);
})();
