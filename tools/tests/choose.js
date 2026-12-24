// CHOOSING THE STEPS HERSELF (24 Dec 2026, the switch `choosesteps`), on the real Step cards page by pretend mouse.
// Needs the site running on this computer (php -S 127.0.0.1:8791 -t public) and Playwright:  node tools/tests/choose.js
// A made-up drawing (30 pencil strokes, 4 ink strokes, a fill, 2 more strokes) is drawn in the real studio. The
// site's own cuts stay as they were; Choose the steps myself clears them, the slider and A stroke on move through
// the drawing, Make a step here cuts on a whole stroke, the step is saved in the drawing, the lesson shows it,
// steps with words are not cleared unasked, and the switch off.                                  (SHOTS=/folder)
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8791', SHOTS = process.env.SHOTS || '';
let pass = 0, fail = 0;
function ok(what, good, extra) { console.log((good ? 'PASS  ' : 'FAIL  ') + what + (extra !== undefined && !good ? '  (' + JSON.stringify(extra) + ')' : '')); good ? pass++ : fail++; }
const tool = (pg, t) => pg.evaluate((t) => { document.querySelector('.tool[data-tool="' + t + '"]').click(); }, t);
const saved = (pg, id) => pg.evaluate(async (id) => { var d = await QA.store.get(id); return { steps: d.steps || null, log: d.log.map(function (o) { return o.k; }) }; }, id);
const say = (pg) => pg.locator('#chSay').textContent();
const cards = (pg) => pg.locator('#cards .step-card').count();
const whens = (pg) => pg.locator('#cards .step-card .when').allTextContents();
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1180, height: 900 }, deviceScaleFactor: 1 });
  let pg = await ctx.newPage();
  pg.on('pageerror', e => { console.log('PAGEERR', e.message); fail++; });
  await pg.goto(BASE + '/studio.html'); await pg.waitForTimeout(600);
  if (await pg.locator('#newDlg').evaluate(d => d.open).catch(() => false)) await pg.click('#newStart');
  await pg.waitForTimeout(500);
  const box = await pg.locator('#view').boundingBox();
  async function stroke(i) {
    const x = box.x + 60 + (i % 12) * 40, y = box.y + 60 + Math.floor(i / 12) * 90;
    await pg.mouse.move(x, y); await pg.mouse.down();
    for (let k = 1; k <= 5; k++) await pg.mouse.move(x + k * 5, y + k * 12);
    await pg.mouse.up();
  }
  await tool(pg, 'pencil'); for (let i = 0; i < 30; i++) await stroke(i);
  await tool(pg, 'ink'); for (let i = 30; i < 34; i++) await stroke(i);
  await pg.click('#areaBtn'); await pg.click('#areaAll'); await pg.click('#areaFill'); await pg.click('#areaCancel');
  for (let i = 34; i < 36; i++) await stroke(i);
  await pg.waitForTimeout(1600);
  const id = new URL(pg.url()).searchParams.get('id');
  let d = await saved(pg, id);
  ok('The made-up drawing is 36 strokes and a fill', d.log.filter(k => k === 's').length === 36 && d.log.filter(k => k === 'fill').length === 1 && !d.steps, d.log.length);
  const fillAt = d.log.indexOf('fill');

  await pg.goto(BASE + '/steps.html?local=' + id); await pg.waitForSelector('#cards .step-card');
  const auto = await whens(pg);
  ok('The site still cuts it by itself first, where the tool changed', auto.length === 2 && auto[0] === '30 strokes', auto);
  ok('The button is there and the chooser is shut', await pg.locator('#chooseBtn').isVisible() && !(await pg.locator('#chooser').isVisible()));
  await pg.click('#chooseBtn'); await pg.waitForTimeout(600);
  ok('Choose the steps myself opens the chooser and clears the site\'s cuts: one card, the whole drawing', await pg.locator('#chooser').isVisible() && await cards(pg) === 1 && (await whens(pg))[0] === '37 strokes', await whens(pg));
  ok('At the start nothing is drawn and no step can be made', /Nothing is drawn yet/.test(await say(pg)) && await pg.locator('#chMake').isDisabled() && await pg.locator('#chBack').isDisabled());
  for (let i = 0; i < 10; i++) await pg.click('#chOn');
  await pg.waitForTimeout(400);
  ok('A stroke on, ten times: stroke 10 of 37', /^Stroke 10 of 37\. A step made here would hold 10 strokes\. 1 step so far\./.test(await say(pg)), await say(pg));
  const ink = await pg.evaluate(() => { var c = document.getElementById('chView'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = 0; for (var i = 0; i < d.length; i += 16) if (d[i] + d[i + 1] + d[i + 2] < 420) n++; return n; });
  ok('The picture shows the drawing so far', ink > 20, ink);
  if (SHOTS) await pg.screenshot({ path: SHOTS + '/choose-1.png' });
  await pg.click('#chMake'); await pg.waitForTimeout(900);
  ok('Make a step here: two cards, 10 strokes and the rest', (await whens(pg)).join('|') === '10 strokes|27 strokes', await whens(pg));
  ok('A step already ends here now', /A step already ends here/.test(await say(pg)) && await pg.locator('#chMake').isDisabled());
  // the slider: to the middle of the drawing
  await pg.evaluate(() => { var e = document.getElementById('chScrub'); e.value = '600'; e.dispatchEvent(new Event('input', { bubbles: true })); });
  await pg.waitForTimeout(500);
  const mid = Number((/^Stroke (\d+) of 37/.exec(await say(pg)) || [0, 0])[1]);
  ok('The slider moves through the drawing', mid > 12 && mid < 34, await say(pg));
  await pg.click('#chMake'); await pg.waitForTimeout(700);
  ok('A second step: three cards that add up', (await whens(pg)).join('|') === '10 strokes|' + (mid - 10) + ' strokes|' + (37 - mid) + ' strokes', await whens(pg));
  // a step that ends just before the fill
  for (let i = mid; i < 34; i++) await pg.click('#chOn');
  await pg.waitForTimeout(300);
  ok('Stroke 34 of 37: the next mark is the fill', /^Stroke 34 of 37/.test(await say(pg)), await say(pg));
  await pg.click('#chMake'); await pg.waitForTimeout(1500);
  d = await saved(pg, id);
  ok('The steps are saved in the drawing, and one starts at the fill', d.steps && d.steps.length === 4 && d.steps[0].at === 0 && d.steps[3].at === fillAt && d.log[d.steps[1].at] === 's', d.steps);
  ok('The last card holds the fill and two strokes', (await whens(pg))[3] === '3 strokes', await whens(pg));
  // the end
  await pg.evaluate(() => { var e = document.getElementById('chScrub'); e.value = '1000'; e.dispatchEvent(new Event('input', { bubbles: true })); });
  await pg.waitForTimeout(400);
  ok('At the end: the last step ends here by itself', /finished picture/.test(await say(pg)) && await pg.locator('#chMake').isDisabled() && await pg.locator('#chOn').isDisabled());
  // take the last one back, twice
  await pg.click('#chUndo'); await pg.waitForTimeout(500);
  ok('Take the last step back: three cards', await cards(pg) === 3);
  await pg.click('#chUndo'); await pg.waitForTimeout(500);
  ok('and again: two cards, 10 strokes and the rest', (await whens(pg)).join('|') === '10 strokes|27 strokes', await whens(pg));
  // words, then Clear asks twice, and the old steps can be put back
  await pg.locator('#cards .step-card textarea').first().fill('Start with the ears');
  await pg.waitForTimeout(900);
  await pg.click('#chClear');
  ok('With words typed, Clear asks first', /Really/.test(await pg.locator('#chClear').textContent()) && await cards(pg) === 2);
  await pg.click('#chClear'); await pg.waitForTimeout(600);
  ok('The second press clears', await cards(pg) === 1 && await pg.locator('#chOld').isVisible());
  await pg.click('#chOld'); await pg.waitForTimeout(600);
  ok('Put my old steps back: the two cards and the words', await cards(pg) === 2 && await pg.locator('#cards .step-card textarea').first().inputValue() === 'Start with the ears');
  // Play runs and can be paused
  await pg.click('#chBack'); await pg.evaluate(() => { var e = document.getElementById('chScrub'); e.value = '0'; e.dispatchEvent(new Event('input', { bubbles: true })); });
  await pg.click('#chPlay'); await pg.waitForTimeout(700); await pg.click('#chPlay'); await pg.waitForTimeout(200);
  const played = Number((/^Stroke (\d+) of 37/.exec(await say(pg)) || [0, 0])[1]);
  ok('Play draws on from where the slider is, and Pause stops it', played > 0 && await pg.locator('#chPlay').textContent() === 'Play', await say(pg));
  if (SHOTS) await pg.screenshot({ path: SHOTS + '/choose-2.png', fullPage: true });
  await pg.click('#chDone'); await pg.waitForTimeout(900);
  ok('Close shuts the chooser and keeps the cards', !(await pg.locator('#chooser').isVisible()) && await cards(pg) === 2);
  // open again: her steps are kept, not cleared
  await pg.reload(); await pg.waitForSelector('#cards .step-card');
  await pg.click('#chooseBtn'); await pg.waitForTimeout(500);
  ok('Opened again on steps she made: nothing is cleared unasked', await cards(pg) === 2 && await pg.locator('#cards .step-card textarea').first().inputValue() === 'Start with the ears');
  await pg.click('#chDone');
  // the lesson shows her steps
  await pg.goto(BASE + '/lesson.html?local=' + id); await pg.waitForTimeout(1200);
  const lesson = await pg.locator('#cards').textContent();
  ok('The lesson shows two steps, with her words', /Start with the ears/.test(lesson) && await pg.locator('#cards > *').count() === 2, lesson.slice(0, 200));
  // Let the site cut it again brings the site's own cuts back
  await pg.goto(BASE + '/steps.html?local=' + id); await pg.waitForSelector('#cards .step-card');
  await pg.click('#againBtn'); await pg.click('#againBtn'); await pg.waitForTimeout(800);
  ok('Let the site cut it again brings back the site\'s own cuts', (await whens(pg)).join('|') === '30 strokes|7 strokes', await whens(pg));
  await pg.close();

  // the switch off
  pg = await ctx.newPage();
  pg.on('pageerror', e => { console.log('PAGEERR', e.message); fail++; });
  await pg.route('**/js/core.js*', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace('choosesteps: true,', 'choosesteps: false,') }); });
  await pg.goto(BASE + '/steps.html?local=' + id); await pg.waitForSelector('#cards .step-card');
  ok('Switch off: no button, no chooser, and only strokes counted, as before', !(await pg.locator('#chooseBtn').isVisible()) && !(await pg.locator('#chooser').isVisible()) && (await whens(pg)).join('|') === '30 strokes|6 strokes', await whens(pg));
  console.log(pass + ' passed, ' + fail + ' failed');
  await b.close(); process.exit(fail ? 1 : 0);
})();
