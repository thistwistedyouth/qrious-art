// A FRIEND SUGGESTS A TIMELINE (24 Dec 2026, the switch `suggest`). Needs PHP's own server
// (php -d memory_limit=1024M -S 127.0.0.1:8791 -t public) and EMPTIES this computer's test folder
// `qriousart-private/` and test shelf first, by itself.     (SHOTS=/some/folder keeps pictures of the screen)
// A made-up AJ, a made-up friend and a visitor, each in a browser of their own: the friend joins by the
// invitation's link, draws, asks AJ and suggests a new timeline; AJ sees the suggestion, corrects the name and
// makes it; everyone sees "suggested by" at its top; the friend is told; a second drawing asks for Community;
// AJ takes the note off; the switch off.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8791', B = BASE + '/';
const SHOTS = process.env.SHOTS || '';
const ROOT = path.join(__dirname, '..', '..');
let pass = 0, fail = 0;
function ok(what, good, extra) { console.log((good ? 'PASS  ' : 'FAIL  ') + what + (extra !== undefined && !good ? '  (' + JSON.stringify(extra) + ')' : '')); good ? pass++ : fail++; }
function wipe() {
  fs.rmSync(path.join(ROOT, 'qriousart-private'), { recursive: true, force: true });
  for (const d of ['art', 'retired']) fs.rmSync(path.join(ROOT, 'public', 'shelf', d), { recursive: true, force: true });
  fs.rmSync(path.join(ROOT, 'public', 'shelf', 'index.json'), { force: true });
}
// A form on the sign-in pages puts the cursor in a box by itself, 50 to 60 thousandths of a second after it shows.
// A robot that starts typing inside that moment has its typing land in the wrong box (found 28 Dec 2026: this test
// failed about one run in three at its start). So wait until the cursor is where the page puts it, then type.
const settled = (pg, id) => pg.waitForFunction(i => document.activeElement && document.activeElement.id === i, id, { timeout: 3000 }).catch(() => {});
async function page(ctx) { const p = await ctx.newPage(); p.on('pageerror', e => { console.log('PAGEERR', e.message); fail++; }); return p; }
async function draw(ctx, title) {
  const pg = await page(ctx);
  await pg.goto(B + 'studio.html'); await pg.waitForTimeout(700);
  if (await pg.locator('#newDlg').evaluate(d => d.open).catch(() => false)) await pg.click('#newStart');
  await pg.waitForTimeout(500);
  const box = await pg.locator('#view').boundingBox();
  for (let k = 0; k < 3; k++) {
    await pg.mouse.move(box.x + 80 + k * 40, box.y + 80); await pg.mouse.down();
    for (let i = 1; i <= 10; i++) await pg.mouse.move(box.x + 80 + k * 40 + i * 20, box.y + 80 + i * (10 + k * 6));
    await pg.mouse.up(); await pg.waitForTimeout(100);
  }
  await pg.fill('#title', title).catch(() => {});
  await pg.locator('#title').blur().catch(() => {});
  await pg.waitForTimeout(4500);            // the save, and the copy to the sketchbook on the server
  const id = new URL(pg.url()).searchParams.get('id');
  await pg.close();
  return id;
}
async function mine(ctx) {
  const pg = await page(ctx);
  await pg.goto(B + 'timeline.html'); await pg.waitForTimeout(1500);
  const tab = pg.locator('#lineTabs button', { hasText: 'My timeline' });
  if (await tab.getAttribute('aria-pressed') !== 'true') { await tab.click(); await pg.waitForTimeout(1200); }
  return pg;
}
const card = (pg, title) => pg.locator('#timeline > *', { hasText: title }).first();
(async () => {
  wipe();
  const br = await chromium.launch();
  const pw = 't-' + Math.random().toString(36).slice(2) + 'Zq9', fpw = 'f-' + Math.random().toString(36).slice(2) + 'Xy7';
  const view = { viewport: { width: 1180, height: 900 } };
  const aj = await br.newContext(view), fr = await br.newContext(view), vis = await br.newContext(view);
  // AJ chooses her password and makes an invitation
  const a = await page(aj);
  await a.goto(B + 'signin.html'); await a.waitForSelector('#paneFirst:not([hidden])'); await settled(a, 'newPw');
  await a.fill('#newPw', pw); await a.fill('#newPw2', pw); await a.click('#paneFirst button[type=submit]');
  await a.waitForSelector('#paneDone:not([hidden])');
  await a.fill('#wordNote', 'for Sam'); await a.click('#wordForm button[type=submit]'); await a.waitForSelector('#wordNew:not([hidden])');
  const inv = await a.inputValue('#wordCardText');
  ok('The invitation says a friend can suggest a new timeline', /you can suggest a new timeline for it/.test(inv));
  // the friend joins by its link, and draws two drawings
  const f = await page(fr);
  await f.goto((inv.match(/http\S+/) || [''])[0]); await f.waitForSelector('#paneJoin:not([hidden])'); await settled(f, 'joinName');
  await f.fill('#joinName', 'Sam Sketch'); await f.fill('#joinPw', fpw); await f.fill('#joinPw2', fpw); await f.click('#paneJoin button[type=submit]');
  await f.waitForSelector('#paneDone:not([hidden])', { timeout: 8000 }).catch(async () => { console.log('JOIN', await f.textContent('#joinMsg'), await f.inputValue('#joinInvite')); }); await f.close();
  await draw(fr, 'Face one'); await draw(fr, 'Hills two');

  // the friend asks, and suggests a new timeline
  let m = await mine(fr);
  let c = card(m, 'Face one');
  ok('The friend sees Ask AJ to show this', await c.locator('button', { hasText: 'Ask AJ to show this' }).count() === 1);
  await c.locator('button', { hasText: 'Ask AJ to show this' }).click();
  const opts = await c.locator('.tl-wish select option').allTextContents();
  ok('Where would you like it: AJ chooses, Community, a new one; never Main', opts.join('|') === 'AJ chooses where|On the Community timeline|On a new timeline (suggest one)', opts);
  await c.locator('.tl-wish select').selectOption('+');
  ok('Suggesting one opens a box for its name', await c.locator('.tl-wishname').isVisible());
  await c.locator('button', { hasText: 'Send to AJ' }).click(); await m.waitForTimeout(300);
  ok('With no name typed nothing is sent', await c.locator('.tl-wishname').isVisible());
  await c.locator('.tl-wishname').fill('Portrait Galery');
  if (SHOTS) await m.screenshot({ path: SHOTS + '/suggest-1-friend.png' });
  await c.locator('button', { hasText: 'Send to AJ' }).click(); await m.waitForTimeout(2500);
  c = card(m, 'Face one');
  ok('The friend is told it waits, and what they suggested', /Waiting for AJ to look at it\. You suggested a new timeline, .Portrait Galery.\./.test(await c.textContent()), await c.textContent());
  // the second drawing: Community
  c = card(m, 'Hills two');
  await c.locator('button', { hasText: 'Ask AJ to show this' }).click();
  await c.locator('.tl-wish select').selectOption('community');
  await c.locator('button', { hasText: 'Send to AJ' }).click(); await m.waitForTimeout(2500);
  ok('The second one asks for the Community timeline', /You asked for the Community timeline\./.test(await card(m, 'Hills two').textContent()));
  let shelf = await (await vis.request.get(B + 'shelf/index.json')).text().catch(() => '');
  ok('Nothing is public yet, and no timeline was made', !/Portrait|Sam Sketch|Face one/.test(shelf));
  await m.close();

  // AJ looks
  let t = await mine(aj);
  const box = t.locator('.tl-friends');
  ok('AJ is told two friends\' drawings wait', /Your friends asked you \(2\)/.test(await box.textContent()));
  let w = box.locator('.tl-fr', { hasText: 'Face one' });
  ok('AJ is told what the friend suggests', /Sam Sketch suggests a NEW timeline for it: .Portrait Galery.\. Make it \(you can correct its name\)/.test(await w.textContent()), await w.textContent());
  await w.locator('button', { hasText: 'Look at it' }).click(); await w.locator('button', { hasText: 'Show it' }).waitFor({ state: 'visible' });
  ok('The new timeline is chosen to begin with, its name in a box', await w.locator('select.tl-line').inputValue() === '+' && await w.locator('.tl-wishname').inputValue() === 'Portrait Galery');
  await w.locator('.tl-wishname').fill('Portrait Gallery');
  if (SHOTS) await t.screenshot({ path: SHOTS + '/suggest-2-aj.png' });
  await w.locator('button', { hasText: 'Show it' }).click(); await t.waitForTimeout(3500);
  shelf = JSON.parse(await (await vis.request.get(B + 'shelf/index.json')).text());
  const made = shelf.lines.find(l => l.name === 'Portrait Gallery');
  ok('AJ\'s yes made the timeline, under the name she corrected, with who suggested it', !!made && made.by === 'Sam Sketch', shelf.lines);
  ok('The drawing is on it, by the friend', shelf.art.some(p => p.title === 'Face one' && p.line === made.id && p.by === 'Sam Sketch'), shelf.art);
  // the second one: Community is chosen to begin with
  w = t.locator('.tl-friends .tl-fr', { hasText: 'Hills two' });
  ok('AJ is told the friend would like Community', /Sam Sketch would like it on the Community timeline\. You choose\./.test(await w.textContent()));
  await w.locator('button', { hasText: 'Look at it' }).click(); await w.locator('button', { hasText: 'Show it' }).waitFor({ state: 'visible' });
  ok('Community is chosen to begin with, and no new timeline is offered', await w.locator('select.tl-line').inputValue() === 'community' && await w.locator('select.tl-line option[value="+"]').count() === 0);
  await w.locator('button', { hasText: 'Show it' }).click(); await t.waitForTimeout(3000);
  // AJ's tab for it
  await t.goto(B + 'timeline.html?line=' + made.id); await t.waitForTimeout(1500);
  ok('AJ sees the note at the top of the timeline', await t.locator('.tl-by').textContent().catch(() => '') === 'Portrait Gallery, suggested by Sam Sketch');
  await t.close();

  // a visitor
  const v = await page(vis);
  await v.goto(B + 'timeline.html'); await v.waitForTimeout(1500);
  ok('A visitor has a tab for the new timeline', await v.locator('#lineTabs button', { hasText: 'Portrait Gallery' }).count() === 1);
  await v.locator('#lineTabs button', { hasText: 'Portrait Gallery' }).click(); await v.waitForTimeout(1200);
  ok('Its top says: Portrait Gallery, suggested by Sam Sketch', await v.locator('.tl-by').textContent().catch(() => '') === 'Portrait Gallery, suggested by Sam Sketch');
  ok('and the drawing is there', /Face one/.test(await v.locator('#timeline').textContent()));
  if (SHOTS) await v.screenshot({ path: SHOTS + '/suggest-3-visitor.png' });
  await v.locator('#lineTabs button', { hasText: 'Community' }).click(); await v.waitForTimeout(1000);
  ok('The Community timeline has no such note', await v.locator('.tl-by').count() === 0 && /Hills two/.test(await v.locator('#timeline').textContent()));

  // the friend is told
  m = await mine(fr);
  ok('The friend is told where it is, and that it is the timeline they suggested', /On the Portrait Gallery, the timeline you suggested/.test(await card(m, 'Face one').textContent()), await card(m, 'Face one').textContent());
  ok('and where the other one is', /On the Community timeline/.test(await card(m, 'Hills two').textContent()));
  if (SHOTS) await m.screenshot({ path: SHOTS + '/suggest-4-friend.png' });
  await m.close();

  // AJ's page: who suggested it, and taking the note off
  await a.goto(B + 'signin.html'); await a.waitForSelector('#paneDone:not([hidden])'); await a.waitForTimeout(800);
  const li = a.locator('#linesList li', { hasText: 'Portrait Gallery' });
  ok('AJ\'s page says who suggested it', /Suggested by Sam Sketch/.test(await li.textContent()));
  const un = li.locator('button', { hasText: 'off' });
  await un.click(); await un.click(); await a.waitForTimeout(1200);
  shelf = JSON.parse(await (await vis.request.get(B + 'shelf/index.json')).text());
  ok('AJ takes the note off: the timeline and the drawing stay', shelf.lines.some(l => l.name === 'Portrait Gallery' && !l.by) && shelf.art.some(p => p.title === 'Face one' && p.line === made.id));
  await v.reload(); await v.waitForTimeout(1200);
  await v.locator('#lineTabs button', { hasText: 'Portrait Gallery' }).click(); await v.waitForTimeout(1000);
  ok('and a visitor no longer sees it', await v.locator('.tl-by').count() === 0);

  // the switch off: the friend's button sends straight away, as before
  await draw(fr, 'Third three');
  const off = await page(fr);
  await off.route('**/js/core.js*', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace('suggest: true,', 'suggest: false,') }); });
  await off.goto(B + 'timeline.html'); await off.waitForTimeout(1500);
  const tb = off.locator('#lineTabs button', { hasText: 'My timeline' });
  if (await tb.getAttribute('aria-pressed') !== 'true') { await tb.click(); await off.waitForTimeout(1200); }
  c = card(off, 'Third three');
  ok('Switch off: no form', await c.locator('.tl-wish').count() === 0);
  await c.locator('button', { hasText: 'Ask AJ to show this' }).click(); await off.waitForTimeout(2500);
  ok('Switch off: one tap sends it, as before', /Waiting for AJ to look at it\.\s*Stop asking/.test(await card(off, 'Third three').textContent()), await card(off, 'Third three').textContent());
  await off.close();

  console.log(pass + ' passed, ' + fail + ' failed');
  await br.close(); wipe(); process.exit(fail ? 1 : 0);
})();
