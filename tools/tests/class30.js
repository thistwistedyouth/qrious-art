// A PRETEND CLASS OF 30 (21 Dec 2026, the switch `stepsend`; docs/ideas/step-save.md).
// ON THIS COMPUTER ONLY: it talks to PHP's own server here and never to the live site. No browser is used.
// Run: PHP_CLI_SERVER_WORKERS=4 php -d memory_limit=1024M -d post_max_size=64M -S 127.0.0.1:8791 -t public
// then: node tools/tests/class30.js
// It EMPTIES this computer's test folder (qriousart-private/, never saved) before and after. Passwords and
// invite words are made up by chance on each run, held in memory, never printed or kept.
// Thirty made-up sketchbooks each send new steps thirty times (as thirty people drawing for ten minutes would,
// here squeezed into about half a minute, which is harder on the server). Meanwhile one more sketchbook keeps
// sending a whole 5 MB drawing, the heavy job of before. Pass: no step lost, none out of order, each
// sketchbook's drawing handed back whole and exact, and no sending of steps waits more than two seconds.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const API = 'http://127.0.0.1:8791/api/aj.php';
const PRIV = path.join(__dirname, '..', '..', 'qriousart-private');
const PEOPLE = 30, ROUNDS = 30, GAP = 900;
let pass = 0, fail = 0;
function ok(c, name, more) { if (c) pass++; else fail++; console.log((c ? 'PASS  ' : 'FAIL  ') + name + (more ? '  ' + more : '')); }
const word = () => 't-' + crypto.randomBytes(9).toString('hex');
const sleep = ms => new Promise(r => setTimeout(r, ms));

function person() {
  const me = { jar: '' };
  me.ask = async (a, body, raw) => {
    const t0 = Date.now();
    const r = await fetch(API + '?a=' + a, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-QriousArt': '1', Cookie: me.jar }, body: raw ? body : JSON.stringify(body || {}) });
    const set = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
    set.forEach(c => { const kv = c.split(';')[0], k = kv.split('=')[0]; me.jar = me.jar.split('; ').filter(x => x && x.split('=')[0] !== k).concat(kv).join('; '); });
    let j = {}; try { j = await r.json(); } catch (e) {}
    j.status = r.status; j.took = Date.now() - t0;
    return j;
  };
  return me;
}
const strokeOp = (t, n) => ({ k: 's', tool: 'pencil', color: '#2b2b33', size: 4, layer: 1, mirror: 0, seed: (t * 7919) % 1e9, t, p: Array.from({ length: n * 5 }, (_, i) => (i * 37 + t) % 1600) });

(async () => {
  fs.rmSync(PRIV, { recursive: true, force: true });
  const aj = person();
  ok((await aj.ask('setup', { password: word() })).signedIn === true, 'this computer\'s test server is ready');

  // Thirty sketchbooks, each by an invite word of AJ's (one word makes one login).
  const kids = [];
  for (let i = 0; i < PEOPLE; i++) {
    const w = await aj.ask('invite-make', { note: 'class ' + (i + 1) });
    const p = person(); p.name = 'Class ' + String.fromCharCode(65 + (i % 26)) + (i >= 26 ? 'b' : 'a') + ' pupil';
    const j = await p.ask('locker-join', { invite: w.word, name: p.name, password: word() });
    if (j.locker && j.locker.signedIn) kids.push(p);
  }
  ok(kids.length === PEOPLE, PEOPLE + ' made-up sketchbooks are signed in', kids.length + ' signed in');

  // Each starts a drawing: the whole of it goes up once.
  await Promise.all(kids.map(async (p, i) => {
    p.id = 'dclass' + i; p.t = 10;
    p.doc = { app: 'qriousart', v: 1, id: p.id, title: 'Class drawing ' + (i + 1), w: 1600, h: 1200, paper: 'white', created: 1, updated: 1000, nextLayer: 2, log: [strokeOp(p.t, 40)] };
    p.put = await p.ask('locker-put', JSON.stringify(p.doc), true);
    p.times = []; p.refused = 0;
  }));
  ok(kids.every(p => p.put.ok === true), 'each sketchbook\'s drawing went up whole the first time');

  // The heavy job of before, all the while: one more sketchbook sending a whole 5 MB drawing again and again.
  const big = person();
  const bw = await aj.ask('invite-make', { note: 'the heavy one' });
  await big.ask('locker-join', { invite: bw.word, name: 'Heavy sender', password: word() });
  const bigDoc = { app: 'qriousart', v: 1, id: 'dheavy', title: 'Heavy', w: 1600, h: 1200, created: 1, updated: 1, log: [] };
  for (let t = 1; JSON.stringify(bigDoc).length < 5 * 1048576; t++) bigDoc.log.push(strokeOp(t, 800));
  const bigJson = JSON.stringify(bigDoc);
  let running = true, bigSent = 0, bigTimes = [];
  const heavy = (async () => { while (running) { const r = await big.ask('locker-put', bigJson, true); if (r.ok) { bigSent++; bigTimes.push(r.took); } } })();

  // Thirty rounds: everybody draws a few strokes and sends them, at their own moment within the round.
  const start = Date.now();
  await Promise.all(kids.map(async (p, i) => {
    await sleep((i * 31) % GAP);
    for (let r = 0; r < ROUNDS; r++) {
      const from = p.doc.log.length, prev = p.doc.log[from - 1].t, ops = [];
      for (let k = 0; k < 1 + (r + i) % 4; k++) { p.t += 13; ops.push(strokeOp(p.t, 20 + ((r * 7 + i) % 60))); }
      const piece = { id: p.id, updated: 1000 + r + 1, parts: [{ lv: 0, from, prev, ops }] };
      if (r % 10 === 9) { p.doc.title = 'Class drawing ' + (i + 1) + ', round ' + (r + 1); piece.parts[0].head = Object.assign({}, p.doc, { log: undefined, updated: undefined }); delete piece.parts[0].head.log; delete piece.parts[0].head.updated; }
      const j = await p.ask('locker-add', JSON.stringify(piece), true);
      p.times.push(j.took);
      if (j.ok === true) { ops.forEach(o => p.doc.log.push(o)); p.doc.updated = piece.updated; } else p.refused++;
      await sleep(GAP);
    }
  }));
  const took = Date.now() - start;
  running = false; await heavy;

  const all = [].concat(...kids.map(p => p.times)).sort((a, b) => a - b);
  const mid = all[Math.floor(all.length / 2)], p95 = all[Math.floor(all.length * 0.95)], worst = all[all.length - 1];
  console.log('      ' + all.length + ' sendings of steps in ' + Math.round(took / 1000) + ' seconds: half took under ' + mid + ' ms, 95 in 100 under ' + p95 + ' ms, the slowest ' + worst + ' ms.');
  console.log('      Meanwhile the heavy sketchbook sent its 5 MB drawing ' + bigSent + ' times (each took ' + (bigTimes.length ? Math.round(bigTimes.reduce((a, b) => a + b, 0) / bigTimes.length) : 0) + ' ms on average).');
  ok(kids.every(p => p.refused === 0), 'no sending of steps was refused', kids.reduce((n, p) => n + p.refused, 0) + ' refused');
  ok(worst <= 2000, 'no sending of steps waited more than two seconds', 'the slowest ' + worst + ' ms');
  ok(bigSent >= 1, 'the heavy 5 MB copies went on all the while', bigSent + ' sent');

  // Every drawing handed back: whole, in order, exactly what its sketchbook sent.
  let exact = 0, steps = 0;
  for (const p of kids) {
    const j = await p.ask('locker-get', { id: p.id });
    const want = JSON.parse(JSON.stringify(p.doc));
    if (j.ok && JSON.stringify(j.doc.log) === JSON.stringify(want.log) && j.doc.title === want.title && j.doc.updated === want.updated) exact++;
    steps += p.doc.log.length;
  }
  ok(exact === PEOPLE, 'every drawing is handed back whole: no step lost, none out of order, the newest name', exact + ' of ' + PEOPLE + ' exact, ' + steps + ' steps in all');
  // Nobody is handed anybody else's.
  const other = await kids[0].ask('locker-get', { id: kids[1].id });
  ok(other.status === 404, 'one sketchbook is still handed nothing of another\'s');
  const sizes = kids.map(p => { try { return fs.statSync(path.join(PRIV, fs.readdirSync(PRIV).find(d => d.startsWith('locker-book-') && fs.existsSync(path.join(PRIV, d, p.id + '.php'))), p.id + '.steps.php')).size; } catch (e) { return 0; } });
  console.log('      What each sketchbook sent in steps, in all: ' + Math.round(sizes.reduce((a, b) => a + b, 0) / PEOPLE / 1024) + ' KB on average (the 5 MB drawing sent whole each time would be ' + (5 * ROUNDS) + ' MB).');

  fs.rmSync(PRIV, { recursive: true, force: true });
  console.log(fail ? '\n' + fail + ' FAILED, ' + pass + ' passed' : '\nAll ' + pass + ' passed');
  process.exit(fail ? 1 : 0);
})();
