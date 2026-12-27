// A NEW HOME (the run newhome, 27 Dec 2026; docs/ideas/newhome.md): "Move my things", the address through one
// setting, forwarding from the old address, and a sign-in at one address never working at the other.
// Needs PHP's own server on the project (php -d memory_limit=1024M -S 127.0.0.1:8791 -t public) and EMPTIES this
// computer's test folder qriousart-private/. It makes three copies of public/ in a folder of its own, stamps each
// with tools/address.js, and starts a server for each itself:
//   the OLD address      http://localhost:8791     (the project's own public/, as it is)
//   the NEW address      http://aj.localhost:8792  (a copy stamped with that address)
//   the old one, MOVED   a copy stamped "moved"; the browser is handed it in place of the old address
//   the old one, PAUSED  a copy stamped "paused"
// Everything is made up: the drawings, the names and the passwords (made by chance, never printed).
// (SHOTS=/some/folder keeps pictures of the screen.)
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..'), SHOTS = process.env.SHOTS || '';
const OLD = 'http://localhost:8791', NEW = 'http://aj.localhost:8792';
const P_NEW = 8792, P_MOVED = 8793, P_PAUSED = 8794, P_FIRST = 8795;
// The address the project's own copy says it lives at (the one setting), and the first address the site ever had
// (FIRST_SITE in the server's program). They were the same until leg 3 of newhome; after the move they differ.
const HOME = execFileSync('node', [path.join(ROOT, 'tools', 'address.js'), '--print']).toString().trim();
const FIRST = /^const FIRST_SITE = '([^']+)';$/m.exec(fs.readFileSync(path.join(ROOT, 'public', 'api', 'aj.php'), 'utf8'))[1];
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-move-'));
let pass = 0, fail = 0;
function ok(what, good, extra) { console.log((good ? 'PASS  ' : 'FAIL  ') + what + (extra !== undefined && !good ? '  (' + JSON.stringify(extra).slice(0, 600) + ')' : '')); good ? pass++ : fail++; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const servers = [];
function copyOf(name, args) {
  const dir = path.join(WORK, name, 'public');
  fs.cpSync(path.join(ROOT, 'public'), dir, { recursive: true, filter: s => !/[\\/]api[\\/]private/.test(s) });
  execFileSync('node', [path.join(ROOT, 'tools', 'address.js'), '--stamp', dir].concat(args), { stdio: 'pipe' });
  return dir;
}
async function serve(dir, port) {
  const p = spawn('php', ['-d', 'memory_limit=1024M', '-S', '127.0.0.1:' + port, '-t', dir], { stdio: 'ignore' });
  servers.push(p);
  for (let i = 0; i < 50; i++) { try { await fetch('http://127.0.0.1:' + port + '/api/aj.php?a=ping'); return; } catch (e) { await sleep(100); } }
  throw new Error('no server on ' + port);
}
const priv = name => path.join(WORK, name, 'qriousart-private');
function hashDir(dir) {
  const h = crypto.createHash('sha256');
  (function each(d) { if (!fs.existsSync(d)) return; fs.readdirSync(d).sort().forEach(f => { const p = path.join(d, f); if (f === 'lock') return; if (fs.statSync(p).isDirectory()) each(p); else { h.update(p); h.update(fs.readFileSync(p)); } }); })(dir);
  return h.digest('hex');
}
// One question of a server, as a page would ask it. jar: {name: value} cookies, kept between questions.
async function ask(base, a, body, jar, method) {
  const cookie = Object.keys(jar || {}).map(k => k + '=' + jar[k]).join('; ');
  const r = await fetch(base + '/api/aj.php?a=' + a, { method: method || (body === undefined ? 'GET' : 'POST'), redirect: 'manual',
    headers: Object.assign({ 'X-QriousArt': '1' }, body === undefined ? {} : { 'Content-Type': 'application/json' }, cookie ? { Cookie: cookie } : {}),
    body: body === undefined ? undefined : JSON.stringify(body) });
  (r.headers.getSetCookie ? r.headers.getSetCookie() : []).forEach(c => { const m = /^([^=]+)=([^;]*)/.exec(c); if (m && jar) { if (m[2] && m[2] !== 'deleted') jar[m[1]] = m[2]; else delete jar[m[1]]; } });
  let j = null; const text = await r.text();
  try { j = JSON.parse(text); } catch (e) {}
  return { code: r.status, j: j || {}, text, to: r.headers.get('location') || '', cookies: r.headers.getSetCookie ? r.headers.getSetCookie() : [] };
}

// ---- in the page: making the made-up things, and reading everything a device keeps ----
const SEED = async () => {
  function stroke(t, y) { const p = []; for (let i = 0; i < 12; i++) p.push(1000 + i * 300, y * 10 + (i % 2) * 60, 180, 16, 0); return { k: 's', tool: 'pencil', color: '#22313f', size: 5, layer: 1, mirror: false, seed: t, t: t, p: p }; }
  function drawing(title, n, at) { const d = QA.newDoc('landscape', 'white', title); d.id = 'd' + title.toLowerCase().replace(/[^a-z]/g, ''); d.created = at; d.updated = at + n; for (let i = 0; i < n; i++) d.log.push(stroke(1000 + i * 900, 100 + i * 40)); return d; }
  function card(d) { const c = document.createElement('canvas'); c.width = 36; c.height = 27; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 36, 27); x.fillStyle = '#c33'; x.fillRect(4, 4, d.log.length, 6);
    return { id: d.id, title: d.title, created: d.created, updated: d.updated, w: d.w, h: d.h, strokes: d.log.length, thumb: c.toDataURL('image/jpeg', 0.8), finished: false }; }
  const T = 1766000000000;
  const fox = drawing('Fox', 6, T), owl = drawing('Owl', 9, T + 1e5), hare = drawing('Hare', 4, T + 2e5), gone = drawing('Binned', 3, T + 3e5);
  for (const d of [fox, owl, hare, gone]) await QA.store.save(d, card(d));
  // Owl: three more strokes written as single steps since its last whole copy, as the studio writes them.
  const was = QA.parts.state(owl);
  for (let i = 0; i < 3; i++) owl.log.push(stroke(20000 + i * 900, 600 + i * 30));
  owl.updated += 5000;
  await QA.store.step(owl.id, { parts: QA.parts.diff(owl, was).parts, updated: owl.updated }, card(owl));
  await QA.store.snapshot(hare.id);                      // an older version of Hare
  await QA.bin.put('studio', gone.id);                    // one drawing in the recycle bin
  const pc = document.createElement('canvas'); pc.width = 80; pc.height = 60; pc.getContext('2d').fillRect(10, 10, 30, 30);
  const frame = pc.toDataURL('image/jpeg', 0.8);
  await QA.paper.store.save({ app: 'qriousart', kind: 'paper', v: 1, id: 'ppaper1', title: 'Paper bird', day: '2026-12-20', used: 'pencil', learned: '', change: '',
    created: T, updated: T + 7, w: 80, h: 60, from: 'photos', took: 0, frames: [frame, frame], voice: { type: 'audio/webm', ms: 900, data: 'data:audio/webm;base64,AAAAAAAA' } });
  const L = localStorage;
  L.setItem('qa-settings', JSON.stringify({ theme: 'neon', sound: false }));
  L.setItem('qa-doodles', JSON.stringify([{ id: 'dd1', name: 'star', w: 64, h: 64, strokes: [[10, 10, 50, 50]] }, { id: 'dd2', name: 'dot', w: 64, h: 64, strokes: [[30, 30, 31, 31]] }]));
  L.setItem('qa-pads', JSON.stringify({ pads: [{ what: 'drawing', id: fox.id }], mix: 'mirror' }));
  L.setItem('qa-scrap', JSON.stringify({ ['studio:' + hare.id]: 1 }));
  L.setItem('qa-finished', JSON.stringify([fox.id]));
  L.setItem('qa-who', 'robin');
  L.setItem('qa-owner', JSON.stringify({ [fox.id]: 'robin', [owl.id]: 'robin' }));
  L.setItem('qa-autokeep', JSON.stringify({ [fox.id]: { want: 5, sent: 5 }, [owl.id]: { want: 9, sent: 5, err: 'net', tries: 3, next: 9e15 } }));
  L.setItem('qa-ghost', 'red'); L.setItem('qa-zoomguide', 'false'); L.setItem('qa-trail', '["dd1"]');
  L.setItem('qa-rescue', JSON.stringify({ id: 'drescued', updated: 5, z: 0, d: JSON.stringify(drawing('Rescued', 2, T)) }));
  L.setItem('qa-aj-key', '1'); L.setItem('qa-locker-key', '1'); L.setItem('qa-unpacked', '41943040');   // these three must NOT travel
  return { fox: fox.id, owl: owl.id, hare: hare.id, gone: gone.id, owlSteps: owl.log.length };
};
const SEED_DAD = async () => {
  const d = QA.newDoc('landscape', 'white', 'Dad test'); d.id = 'ddadtest'; d.log.push({ k: 's', tool: 'ink', color: '#000000', size: 6, layer: 1, mirror: false, seed: 1, t: 500, p: [100, 100, 200, 16, 0, 900, 900, 200, 16, 0] });
  await QA.store.save(d, { id: d.id, title: d.title, created: d.created, updated: d.updated, w: d.w, h: d.h, strokes: 1, thumb: '', finished: false });
  localStorage.setItem('qa-doodles-dad', JSON.stringify([{ id: 'ddx', name: 'dad doodle', w: 64, h: 64, strokes: [[1, 1, 2, 2]] }]));
  return d.id;
};
// Everything of a person's own that this address keeps on this device, read on connections of the test's own.
const DUMP = async () => {
  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const open = name => new Promise(res => { const r = indexedDB.open(name); r.onupgradeneeded = () => r.transaction.abort(); r.onsuccess = () => res(r.result); r.onerror = e => { e.preventDefault(); res(null); }; });
  const all = async (name, store) => { const db = await open(name); if (!db) return []; if (!db.objectStoreNames.contains(store)) { db.close(); return []; } const v = await req(db.transaction(store).objectStore(store).getAll()); db.close(); return v; };
  const out = { stores: {}, notes: {}, made: [] };
  for (const s of ['', '-dad']) {
    const docs = await all('qriousart' + s, 'docs'), steps = await all('qriousart-steps' + s, 'steps');
    docs.forEach(d => steps.filter(x => x.id === d.id).sort((a, b) => a.n - b.n).forEach(x => { if ((x.updated || 0) >= (d.updated || 0)) QA.parts.apply(d, x.parts, x.updated || 0); }));
    out.stores['drawings' + s] = docs.sort((a, b) => a.id < b.id ? -1 : 1);
    out.stores['cards' + s] = (await all('qriousart' + s, 'meta')).sort((a, b) => a.id < b.id ? -1 : 1);
    out.stores['paper' + s] = (await all('qriousart-paper' + s, 'pieces')).sort((a, b) => a.id < b.id ? -1 : 1);
    out.stores['papercards' + s] = (await all('qriousart-paper' + s, 'meta')).sort((a, b) => a.id < b.id ? -1 : 1);
    out.stores['bin' + s] = (await all('qriousart-bin' + s, 'items')).sort((a, b) => a.key < b.key ? -1 : 1);
  }
  const keys = []; for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
  keys.filter(k => k.startsWith('qa-')).sort().forEach(k => { out.notes[k] = localStorage.getItem(k); });
  out.made = indexedDB.databases ? (await indexedDB.databases()).map(d => d.name).sort() : [];
  return out;
};
const J = x => JSON.stringify(x);

(async () => {
  fs.rmSync(path.join(ROOT, 'qriousart-private'), { recursive: true, force: true });
  try { await fetch('http://127.0.0.1:8791/api/aj.php?a=ping'); } catch (e) { console.log('The site is not running on this computer. Start it first:  php -d memory_limit=1024M -S 127.0.0.1:8791 -t public'); process.exit(1); }
  const dirNew = copyOf('new', ['--as', NEW]);
  copyOf('moved', ['--as', OLD, '--mode', 'moved', '--to', NEW]);
  copyOf('paused', ['--as', OLD, '--mode', 'paused', '--to', NEW]);
  await serve(dirNew, P_NEW); await serve(path.join(WORK, 'moved', 'public'), P_MOVED); await serve(path.join(WORK, 'paused', 'public'), P_PAUSED);
  copyOf('first', ['--as', FIRST]); await serve(path.join(WORK, 'first', 'public'), P_FIRST);
  const br = await chromium.launch();
  const errs = [];
  async function device(o = {}) {
    const ctx = await br.newContext({ acceptDownloads: true, viewport: o.phone ? { width: 390, height: 844 } : { width: 1200, height: 900 } });
    ctx.on('page', p => p.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message); }));
    return ctx;
  }
  // After "the move", this device is handed the moved copy whenever it asks the old address for anything.
  const moveOld = (ctx, port) => ctx.route(OLD + '/**', async r => { try { r.fulfill({ response: await r.fetch({ url: r.request().url().replace(OLD, 'http://127.0.0.1:' + port), maxRedirects: 0 }) }); } catch (e) { r.abort(); } });
  const go = async (p, url, ms) => { await p.goto(url).catch(() => {}); await p.waitForTimeout(ms || 900); };

  // ================= (b) the address, through one setting =================
  console.log('== (b) the address through one setting');
  const tool = args => { try { return { ok: true, out: execFileSync('node', [path.join(ROOT, 'tools', 'address.js')].concat(args), { stdio: 'pipe' }).toString() }; } catch (e) { return { ok: false, out: String(e.stderr || '') + String(e.stdout || '') }; } };
  ok('The project says its address in every place', tool([]).ok);
  ok('The copy for the new address names it in the server\'s program', /^const SITE = 'http:\/\/aj\.localhost:8792';$/m.test(fs.readFileSync(path.join(dirNew, 'api', 'aj.php'), 'utf8')));
  const homeNew = fs.readFileSync(path.join(dirNew, 'index.html'), 'utf8');
  ok('and on every page a message app reads', homeNew.includes('og:url" content="' + NEW + '/"') && homeNew.includes('og:image" content="' + NEW + '/img/share.jpg"') && !/qriousart\.com/.test(homeNew));
  const left = [];
  (function each(d) { fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const f = path.join(d, e.name); if (e.isDirectory()) { if (!/^(art|paper|doodles|shelf)$/.test(e.name)) each(f); } else if (/\.(html|js|css|php)$/.test(e.name)) { const s = fs.readFileSync(f, 'utf8').replace(/^const FIRST_SITE = .*$/m, ''); if (/qriousart\.com/.test(s)) left.push(path.relative(dirNew, f)); } }); })(dirNew);
  ok('The old address is nowhere in the copy, but for the one line that says where early sign-ins were made', left.length === 0, left);
  ok('The tool will not stamp the project\'s own folder', !tool(['--stamp', path.join(ROOT, 'public'), '--as', NEW]).ok);
  ok('nor take a moved copy without the address it moved to', !tool(['--stamp', dirNew, '--as', NEW, '--mode', 'moved']).ok);
  ok('nor an address with something after its name', !tool(['--stamp', dirNew, '--as', 'https://example.com/x']).ok);
  const before = fs.readFileSync(path.join(ROOT, 'public', 'js', 'core.js'), 'utf8');
  fs.writeFileSync(path.join(ROOT, 'public', 'js', 'core.js'), before.replace('QA.ADDRESS = "' + HOME + '"', 'QA.ADDRESS = "https://somewhere.example"'));
  const caught = tool([]);
  fs.writeFileSync(path.join(ROOT, 'public', 'js', 'core.js'), before);
  ok('The check fails when one place says another address', !caught.ok && /core\.js/.test(caught.out), caught.out);
  const sp = path.join(ROOT, 'public', 'signin.html'), sWas = fs.readFileSync(sp, 'utf8');
  fs.writeFileSync(sp, sWas.replace('</body>', '<p>Find us at qriousart.com</p></body>'));
  const caught2 = tool([]);
  fs.writeFileSync(sp, sWas);
  ok('and when the address is typed by hand somewhere new', !caught2.ok && /signin\.html/.test(caught2.out), caught2.out);

  // ================= (d) a sign-in at one address never works at the other =================
  console.log('== (d) a sign-in at one address never works at the other');
  const AJPW = 't-' + crypto.randomBytes(9).toString('hex'), PW = 't-' + crypto.randomBytes(9).toString('hex'), WORD = 'word ' + crypto.randomBytes(5).toString('hex');
  const A = 'http://127.0.0.1:8791', N = 'http://127.0.0.1:' + P_NEW;
  const aj = {}, robin = {};
  let r = await ask(A, 'setup', { password: AJPW }, aj);
  ok('At the old address, a made-up AJ chooses a password and is signed in', r.code === 200 && r.j.signedIn === true && !!aj.qa_aj);
  ok('The cookie names no shared address: only the address that set it gets it back', r.cookies.length === 1 && !/domain=/i.test(r.cookies[0]) && /path=\/api\//i.test(r.cookies[0]) && /httponly/i.test(r.cookies[0]) && /samesite=strict/i.test(r.cookies[0]), r.cookies);
  await ask(A, 'invite', { word: WORD }, aj);
  r = await ask(A, 'locker-join', { invite: WORD, name: 'Robin', password: PW }, robin);
  ok('A made-up friend joins and is signed in', r.code === 200 && !!robin.qa_locker, r.j);
  const dr = { app: 'qriousart', v: 1, id: 'dkept', title: 'Kept on the server', shape: 'landscape', w: 1600, h: 1200, paper: 'white', created: 5, updated: 6, nextLayer: 2, log: [{ k: 's', tool: 'pencil', color: '#000000', size: 5, layer: 1, mirror: false, seed: 1, t: 10, p: [100, 100, 200, 16, 0, 500, 500, 200, 16, 0] }] };
  const put = await fetch(A + '/api/aj.php?a=locker-put', { method: 'POST', headers: { 'X-QriousArt': '1', 'Content-Type': 'application/json', Cookie: 'qa_locker=' + robin.qa_locker }, body: J(dr) });
  ok('and keeps a drawing in the sketchbook on the server', put.status === 200);
  const atHome = s => s.split('\\/').join('/').includes('"at":"' + HOME + '"');
  ok('Each sign-in\'s note says the address it was made at', atHome(fs.readFileSync(path.join(ROOT, 'qriousart-private', 'signins.php'), 'utf8')) && atHome(fs.readFileSync(path.join(ROOT, 'qriousart-private', 'locker-signins.php'), 'utf8')));
  // LEG 2's COPY, here on this computer: the whole private folder goes to the new address.
  fs.cpSync(path.join(ROOT, 'qriousart-private'), priv('new'), { recursive: true });
  fs.cpSync(path.join(ROOT, 'qriousart-private'), priv('paused'), { recursive: true });
  r = await ask('http://127.0.0.1:' + P_PAUSED, 'state', undefined, { qa_aj: aj.qa_aj });
  ok('(The copy that stands for the old address knows a sign-in made at qriousart.com is not one of its own either: the address is what counts)', r.code === 200 && r.j.signedIn === false, r.j);
  r = await ask(N, 'state', undefined, { qa_aj: aj.qa_aj });
  ok('The copied private folder does not sign AJ in at the new address', r.code === 200 && r.j.ready === true && r.j.signedIn === false, r.j);
  r = await ask(N, 'locker', undefined, { qa_locker: robin.qa_locker });
  ok('nor the friend', r.code === 200 && r.j.locker && r.j.locker.signedIn === false, r.j);
  r = await ask(N, 'locker-list', undefined, { qa_locker: robin.qa_locker });
  ok('An old sign-in cannot read the sketchbook at the new address', r.code === 401, r.j);
  r = await ask(N, 'hide', { kind: 'art', file: 'x.json' }, { qa_aj: aj.qa_aj });
  ok('nor change anything there', r.code === 401, r.j);
  const aj2 = {}, robin2 = {};
  r = await ask(N, 'signin', { password: AJPW }, aj2);
  ok('The same password signs AJ in afresh at the new address', r.code === 200 && r.j.signedIn === true && !!aj2.qa_aj && aj2.qa_aj !== aj.qa_aj);
  r = await ask(N, 'locker-in', { name: 'Robin', password: PW }, robin2);
  ok('and the same name and password open the friend\'s sketchbook', r.code === 200 && !!robin2.qa_locker, r.j);
  r = await ask(N, 'locker-list', undefined, robin2);
  ok('with the drawing that was copied across', r.code === 200 && r.j.box && r.j.box.items.length === 1 && r.j.box.items[0].id === 'dkept', r.j);
  r = await ask(A, 'state', undefined, { qa_aj: aj.qa_aj });
  ok('The old sign-in still works at the old address', r.j.signedIn === true);
  // The other way round: the new address's private folder put under a copy that says it is the old address.
  fs.cpSync(priv('new'), priv('moved'), { recursive: true });
  fs.rmSync(priv('paused'), { recursive: true, force: true }); fs.cpSync(priv('new'), priv('paused'), { recursive: true });
  // (the copy that stands for the old address says it is http://localhost:8791; a made-up sign-in there, for the next checks)
  r = await ask('http://127.0.0.1:' + P_PAUSED, 'state', undefined, { qa_aj: aj2.qa_aj });
  ok('A sign-in made at the new address does not work at the old one', r.code === 200 && r.j.signedIn === false, r.j);
  r = await ask('http://127.0.0.1:' + P_PAUSED, 'locker', undefined, { qa_locker: robin2.qa_locker });
  ok('nor a friend\'s', r.j.locker && r.j.locker.signedIn === false, r.j);
  // A sign-in from before notes said where they were made: it counts at the first address only, qriousart.com
  // (the project's own copy says it is that address), and it is the last check here because it writes over the notes.
  const tok = crypto.randomBytes(32).toString('hex'), early = '<?php http_response_code(404); exit; ?>\n' + J([{ h: crypto.createHash('sha256').update(tok).digest('hex'), until: Math.floor(Date.now() / 1000) + 86400 }]);
  // (a copy stamped with the first address stands for qriousart.com as it was, with the same early note under it)
  fs.mkdirSync(priv('first'), { recursive: true }); fs.cpSync(path.join(ROOT, 'qriousart-private'), priv('first'), { recursive: true });
  fs.writeFileSync(path.join(priv('new'), 'signins.php'), early); fs.writeFileSync(path.join(priv('first'), 'signins.php'), early);
  r = await ask(N, 'state', undefined, { qa_aj: tok });
  const r2 = await ask('http://127.0.0.1:' + P_FIRST, 'state', undefined, { qa_aj: tok });
  ok('A sign-in from before this change counts at the first address and not at the new address', r.j.signedIn === false && r2.j.signedIn === true, [r.j, r2.j]);
  r = await ask(N, 'signin', { password: AJPW }, aj2);      // (AJ at the new address again, for the invitation further down)

  // ================= pausing, and the old address after the move: the server =================
  console.log('== the old address, paused and then moved: the server');
  const PA = 'http://127.0.0.1:' + P_PAUSED, MV = 'http://127.0.0.1:' + P_MOVED;
  const h0 = hashDir(priv('paused'));
  r = await ask(PA, 'signin', { password: AJPW }, {});
  ok('Paused: a sign-in is refused with one plain answer', r.code === 503 && r.j.error === 'moving' && r.j.to === NEW, r.j);
  r = await ask(PA, 'locker-put', dr, { qa_locker: robin.qa_locker });
  ok('Paused: a drawing is not taken', r.code === 503 && r.j.error === 'moving', r.j);
  r = await ask(PA, 'signout', {}, { qa_aj: aj.qa_aj });
  ok('Paused: not even a sign-out changes anything', r.code === 503, r.j);
  for (const q of ['ping', 'state', 'locker', 'locker-list', 'post-list', 'friend-list', 'invite-list', 'locker-names', 'share&d=nothing']) await ask(PA, q, undefined, { qa_aj: aj.qa_aj, qa_locker: robin.qa_locker });
  ok('Paused: reading goes on, and nothing in the private folder has changed', hashDir(priv('paused')) === h0);
  const h1 = hashDir(priv('moved'));
  r = await ask(MV, 'share&d=dfox', undefined, {});
  ok('Moved: a share link is forwarded to the same link at the new address', r.code === 302 && r.to === NEW + '/api/aj.php?a=share&d=dfox', [r.code, r.to]);
  r = await ask(MV, 'share&d=' + encodeURIComponent('x"><script>'), undefined, {});
  ok('Moved: a share link with odd marks goes to the new front page, with nothing of it carried', r.code === 302 && r.to === NEW + '/' && !/script/.test(r.text), [r.code, r.to]);
  r = await ask(MV, 'ping', undefined, {});
  ok('Moved: the server says where the site lives now', r.code === 200 && r.j.moved === NEW, r.j);
  r = await ask(MV, 'signin', { password: AJPW }, {});
  const r3 = await ask(MV, 'locker-put', dr, { qa_locker: robin.qa_locker }), r4 = await ask(MV, 'state', undefined, { qa_aj: aj.qa_aj });
  ok('Moved: nothing is signed in, saved or told at the old address', r.code === 410 && r.j.error === 'moved' && r3.code === 410 && r4.code === 410 && !r.cookies.length, [r.code, r3.code, r4.code]);
  ok('Moved: nothing in the private folder has changed', hashDir(priv('moved')) === h1);

  // ================= (a) Move my things =================
  console.log('== (a) Move my things: the file');
  const dev = await device();
  let p = await dev.newPage();
  await go(p, OLD + '/timeline.html');
  const ids = await p.evaluate(SEED);
  await p.evaluate(() => localStorage.setItem('qa-book', 'dad')); await go(p, OLD + '/timeline.html');
  await p.evaluate(SEED_DAD);
  await p.evaluate(() => localStorage.removeItem('qa-book'));
  await go(p, OLD + '/timeline.html');
  const was = await p.evaluate(DUMP);
  ok('The made-up device keeps drawings, an older version, steps not yet in a whole copy, a paper piece, a binned drawing and a second sketchbook',
    was.stores.drawings.length === 4 && was.stores.drawings.find(d => d.id === ids.owl).log.length === ids.owlSteps && was.stores.paper.length === 1 && was.stores.bin.length === 1 && was.stores['drawings-dad'].length === 1, Object.keys(was.stores).map(k => k + ':' + was.stores[k].length));
  await go(p, OLD + '/move.html');
  const have = await p.textContent('#mvHave');
  ok('The page says what this device keeps', /5 drawings, 1 paper piece, 3 doodles, 1 in the recycle bin, in two sketchbooks/.test(have), have);
  ok('The page never loads the script that talks to the server', await p.evaluate(() => !window.QA.aj && !Array.from(document.scripts).some(s => /aj\.js/.test(s.src))));
  if (SHOTS) await p.screenshot({ path: SHOTS + '/move-old.png', fullPage: true });
  const asked = []; p.on('request', q => { if (/\/api\//.test(q.url()) || q.method() !== 'GET') asked.push(q.method() + ' ' + q.url()); });
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#mvMake')]);
  const FILE = path.join(WORK, 'my-things.json'); await dl.saveAs(FILE); await p.waitForTimeout(400);
  ok('Save my things to a file makes one file, named for what it is', /^qriousart-my-things-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename()), dl.suggestedFilename());
  ok('Nothing was sent anywhere to make it', asked.length === 0, asked);
  const lines = fs.readFileSync(FILE, 'utf8').trim().split('\n').map(s => JSON.parse(s));
  const head = lines[0], end = lines[lines.length - 1], body = lines.slice(1, -1);
  ok('The file starts by saying what it is and ends by saying how much it holds', head.app === 'qriousart' && head.kind === 'move' && head.v === 1 && head.lines === body.length && end.k === 'end' && end.lines === body.length, [head, end]);
  const kinds = k => body.filter(o => o.k === k);
  ok('It holds every drawing of both sketchbooks, the paper piece and the bin', kinds('drawing').length === 5 && kinds('drawing').filter(o => o.book === 'dad').length === 1 && kinds('paper').length === 1 && kinds('bin').length === 1, body.map(o => o.k));
  ok('A drawing is whole in it: the steps written since its last whole copy are joined on', kinds('drawing').find(o => o.doc.id === ids.owl).doc.log.length === ids.owlSteps);
  const noteKeys = kinds('note').map(o => o.key);
  ok('It holds the doodles, pads, scrapbook, settings and the note of whose drawing is whose', ['qa-doodles', 'qa-doodles-dad', 'qa-pads', 'qa-scrap', 'qa-settings', 'qa-owner', 'qa-who', 'qa-finished', 'qa-rescue', 'qa-trail', 'qa-ghost', 'qa-autokeep'].every(k => noteKeys.includes(k)), noteKeys);
  ok('It never holds a sign-in', !noteKeys.includes('qa-aj-key') && !noteKeys.includes('qa-locker-key') && !noteKeys.includes('qa-unpacked') && !/qa_aj|qa_locker|password/i.test(fs.readFileSync(FILE, 'utf8')));
  const after = await p.evaluate(DUMP);
  delete after.notes['qa-moved-at'];
  ok('Making the file changed nothing on the device, and made no store that was not there', J(after.stores) === J(was.stores) && J(after.notes) === J(was.notes) && J(after.made) === J(was.made), after.made);
  ok('The page says the file is made and that nothing was changed', /Your file is in this device's downloads: qriousart-my-things-.*5 drawings, 1 paper piece, 1 in the recycle bin.*Nothing on this device was changed/.test(await p.textContent('#mvMade')), await p.textContent('#mvMade'));

  console.log('== (a) Move my things: opening the file at the new address');
  await go(p, NEW + '/move.html');
  const empty = await p.evaluate(DUMP);
  ok('The same device starts empty at the new address', Object.values(empty.stores).every(a => a.length === 0) && Object.keys(empty.notes).length === 0, empty.notes);
  ok('and the page says so', /Nothing is kept on this device yet/.test(await p.textContent('#mvHave')));
  const openFile = async (file, pg) => { pg = pg || p; await pg.setInputFiles('#mvPick', file); await pg.waitForFunction(() => !document.getElementById('mvDid').hidden && document.getElementById('mvOpen').textContent === 'Open my file', null, { timeout: 30000 }); await pg.waitForTimeout(200); return pg.textContent('#mvDid'); };
  let did = await openFile(FILE);
  ok('Open my file says what it did', /^Done\. \d+ things added\. Nothing that was here was changed or replaced\.$/.test(did), did);
  let now = await p.evaluate(DUMP);
  ok('Every drawing, older version, paper piece and binned piece is at the new address, exactly as it was', J(now.stores) === J(was.stores), Object.keys(now.stores).filter(k => J(now.stores[k]) !== J(was.stores[k])));
  const carried = Object.keys(was.notes).filter(k => !['qa-aj-key', 'qa-locker-key', 'qa-unpacked', 'qa-autokeep'].includes(k));
  ok('So are the doodles, pads, scrapbook, settings, egg count, rescue copy and whose drawing is whose', carried.every(k => now.notes[k] === was.notes[k]), carried.filter(k => now.notes[k] !== was.notes[k]));
  ok('No sign-in came across', !('qa-aj-key' in now.notes) && !('qa-locker-key' in now.notes) && !('qa-unpacked' in now.notes));
  const ak = JSON.parse(now.notes['qa-autokeep'] || '{}');
  ok('A copy that was still waiting to go up to a sketchbook is tried again after the next sign-in', ak[ids.owl] && ak[ids.owl].err === 'out' && ak[ids.owl].next === 0 && ak[ids.owl].want === 9 && ak[ids.fox].sent === 5 && !ak[ids.fox].err, ak);
  if (SHOTS) await p.screenshot({ path: SHOTS + '/move-new.png', fullPage: true });
  did = await openFile(FILE);
  const again = await p.evaluate(DUMP);
  ok('The same file opened twice makes no doubles', /^Done\. 0 things added; \d+ already here and left as they were\. Nothing/.test(did) && J(again.stores) === J(now.stores) && J(again.notes) === J(now.notes), did);

  console.log('== (a) the real pages, at the new address');
  await go(p, NEW + '/timeline.html?who=mine', 1500);
  const tl = await p.textContent('#timeline');
  ok('My timeline shows the moved drawings and the paper piece', /Fox/.test(tl) && /Owl/.test(tl) && /Paper bird/.test(tl), tl.slice(0, 300));
  ok('with the theme chosen at the old address', await p.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'neon');
  ok('The moved drawing opens whole through the site\'s own store', await p.evaluate(async id => (await QA.store.get(id)).log.length, ids.owl) === ids.owlSteps);
  const binN = await p.evaluate(async () => (await QA.bin.list()).length);
  ok('The recycle bin holds the binned drawing', binN === 1, binN);
  await go(p, NEW + '/studio.html?id=' + ids.fox, 2500);
  ok('The studio opens a moved drawing', await p.evaluate(async id => { const d = await QA.store.get(id); return !!d && d.log.length >= 6 && !!document.getElementById('view'); }, ids.fox));
  await p.evaluate(() => localStorage.setItem('qa-book', 'dad')); await go(p, NEW + '/timeline.html?who=mine', 1200);
  ok('The second sketchbook has its own drawing, and only that', await p.evaluate(async () => (await QA.store.list()).map(m => m.id).join()) === 'ddadtest');
  await p.evaluate(() => localStorage.removeItem('qa-book'));

  console.log('== (a) nothing here is ever replaced');
  await go(p, NEW + '/timeline.html?who=mine');
  // Fox is changed at the new address, and one setting is chosen differently, before the same file is opened again.
  await p.evaluate(async id => { const d = await QA.store.get(id), c = (await QA.store.list(true, true)).find(m => m.id === id); d.log.push(Object.assign({}, d.log[0], { t: 99999 })); d.updated += 777; d.title = 'Fox, drawn on'; c.title = d.title; c.updated = d.updated; await QA.store.save(d, c);
    localStorage.setItem('qa-ghost', 'green'); const m = JSON.parse(localStorage.getItem('qa-doodles')); m.push({ id: 'ddnew', name: 'made here', w: 64, h: 64, strokes: [] }); localStorage.setItem('qa-doodles', JSON.stringify(m)); }, ids.fox);
  const mid = await p.evaluate(DUMP);
  await go(p, NEW + '/move.html');
  did = await openFile(FILE);
  const end2 = await p.evaluate(DUMP);
  const foxHere = end2.stores.drawings.find(d => d.id === ids.fox), besideOne = end2.stores.drawings.filter(d => d.id.startsWith(ids.fox + 'm'));
  ok('The drawing changed here is left exactly as it is', J(foxHere) === J(mid.stores.drawings.find(d => d.id === ids.fox)) && foxHere.title === 'Fox, drawn on');
  ok('The one from the file comes in beside it as "Fox (moved)", whole', besideOne.length === 1 && besideOne[0].title === 'Fox (moved)' && besideOne[0].log.length === 6 && end2.stores.cards.some(c => c.id === besideOne[0].id && c.title === 'Fox (moved)'), besideOne.map(d => d.title));
  ok('It keeps its owner, so it is still never shown to another sketchbook', JSON.parse(end2.notes['qa-owner'])[besideOne[0] && besideOne[0].id] === 'robin');
  ok('The setting chosen here is kept, and the doodle made here stays', end2.notes['qa-ghost'] === 'green' && JSON.parse(end2.notes['qa-doodles']).map(d => d.id).join() === 'dd1,dd2,ddnew', end2.notes['qa-doodles']);
  ok('The page says so, in numbers', /1 came in beside a different one here, named .\(moved\)./.test(did) && /1 setting already chosen here was kept/.test(did) && /Nothing that was here was changed or replaced/.test(did), did);
  did = await openFile(FILE);
  const end3 = await p.evaluate(DUMP);
  ok('Opened once more, there is still only one "Fox (moved)"', J(end3.stores) === J(end2.stores) && J(end3.notes) === J(end2.notes), did);

  console.log('== (a) a file that is not whole, and a file that is something else');
  const fresh = await device(); let q = await fresh.newPage();
  await go(q, NEW + '/move.html');
  const CUT = path.join(WORK, 'cut.json'), whole = fs.readFileSync(FILE, 'utf8'), cutAt = whole.indexOf('"k":"paper"');
  fs.writeFileSync(CUT, whole.slice(0, cutAt + 400));
  did = await openFile(CUT, q);
  const part = await q.evaluate(DUMP);
  ok('A file cut short on the way is said to be not whole, in so many words', /^THIS FILE IS NOT WHOLE/.test(did) && await q.evaluate(() => document.getElementById('mvDid').classList.contains('warn')), did);
  ok('What it did hold is opened, and nothing half-read is kept', part.stores.drawings.length === 4 && part.stores.paper.length === 0, Object.keys(part.stores).map(k => k + ':' + part.stores[k].length));
  did = await openFile(FILE, q);
  const healed = await q.evaluate(DUMP);
  ok('The whole file opened afterwards fills in the rest, with no doubles', /^Done\./.test(did) && J(healed.stores) === J(was.stores), did);
  const BACKUP = path.join(WORK, 'backup.json'), NOT = path.join(WORK, 'not.json');
  fs.writeFileSync(BACKUP, J({ app: 'qriousart', kind: 'backup', v: 1, made: 1, items: [] })); fs.writeFileSync(NOT, 'hello\nthere\n');
  did = await openFile(BACKUP, q);
  ok('A backup file is turned away with where it does open', /not a Move my things file. A backup file or a single drawing opens on My timeline/.test(did), did);
  did = await openFile(NOT, q);
  ok('A file that is something else is turned away, and nothing is changed', /That is not a Move my things file. Nothing was changed/.test(did) && J((await q.evaluate(DUMP)).stores) === J(healed.stores), did);
  const NEWER = path.join(WORK, 'newer.json');
  fs.writeFileSync(NEWER, [J({ app: 'qriousart', kind: 'move', v: 1, made: 1, from: OLD, lines: 2 }), J({ k: 'hologram', book: '', thing: {} }), J({ k: 'note', key: 'qa-aj-key', value: '1' }), J({ k: 'end', lines: 2 })].join('\n') + '\n');
  did = await openFile(NEWER, q);
  ok('A kind of thing this version does not know is counted and said, never guessed at; a sign-in in a file is never taken', /1 could not be read or kept/.test(did) && await q.evaluate(() => localStorage.getItem('qa-aj-key')) === null, did);
  await fresh.close();

  // ================= (c) forwarding from the old address =================
  console.log('== (c) the old address after the move: the pages');
  const visitor = await device({ phone: true }); await moveOld(visitor, P_MOVED);
  q = await visitor.newPage();
  await go(q, OLD + '/replay.html?art=shelf_dfox.json&quick=1', 1500);
  ok('A device that keeps nothing: an old replay link goes to the same replay at the new address', q.url() === NEW + '/replay.html?art=shelf_dfox.json&quick=1', q.url());
  await go(q, OLD + '/timeline.html?line=main', 1500);
  ok('an old timeline link goes to the same timeline', q.url() === NEW + '/timeline.html?line=main', q.url());
  await go(q, OLD + '/', 1500);
  ok('and the old front page goes to the new one', q.url() === NEW + '/', q.url());
  const made = await (async () => { const x = await visitor.newPage(); await go(x, OLD + '/move.html'); const m = await x.evaluate(async () => ({ dbs: indexedDB.databases ? (await indexedDB.databases()).map(d => d.name) : [], notes: Object.keys(localStorage) })); await x.close(); return m; })();
  ok('The old pages ran none of their own scripts on the way: nothing was made or kept at the old address', made.dbs.length === 0 && made.notes.length === 0, made);
  // An invitation. A made-up AJ at the new address makes a word; the link a friend was sent still names the OLD address.
  r = await ask(N, 'invite', { word: WORD + ' two' }, aj2);
  ok('(a made-up AJ at the new address sets an invite word)', r.code === 200, r.j);
  const seen = []; q.on('request', x => seen.push(x.url()));
  await go(q, OLD + '/locker.html#join=' + (WORD + ' two').replace(/ /g, '-'), 1800);
  ok('An old invitation opens the sign-up page at the new address', q.url().startsWith(NEW + '/locker.html'), q.url());
  const typed = await q.evaluate(() => Array.from(document.querySelectorAll('input')).map(i => i.value));
  ok('with the word typed in, and out of the address bar', typed.includes(WORD + ' two') && !/join/.test(q.url()), [typed, q.url()]);
  ok('The word never reached a server on the way', !seen.some(u => /word|join/i.test(decodeURIComponent(u.split('#')[0]))), seen.filter(u => /word|join/i.test(u)));
  if (SHOTS) await q.screenshot({ path: SHOTS + '/invite-new.png' });
  await visitor.close();

  await moveOld(dev, P_MOVED);
  await go(p, OLD + '/timeline.html?who=mine', 1500);
  ok('A device that keeps drawings at the old address is stopped at Move my things there, not sent on', p.url() === OLD + '/move.html', p.url());
  const lead = await p.textContent('#mvLead');
  ok('The page says the site has moved, and where', /QriousArt has moved to aj\.localhost:8792/.test(lead) && /sign in again at the new address/.test(lead), lead);
  ok('It still counts what is kept here, and offers the file', /5 drawings/.test(await p.textContent('#mvHave')) && !(await p.isDisabled('#mvMake')));
  ok('Its second step leads to Move my things at the new address', await p.getAttribute('#mvGo', 'href') === NEW + '/move.html' && await p.isHidden('#mvStep2') && await p.getAttribute('#mvSkip', 'href') === NEW + '/');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/move-moved.png', fullPage: true });
  await go(p, OLD + '/studio.html', 1500);
  ok('The old studio cannot be drawn in after the move', p.url() === OLD + '/move.html', p.url());
  const still = await p.evaluate(DUMP); delete still.notes['qa-moved-at'];
  ok('Everything kept at the old address is still there, untouched', J(still.stores) === J(was.stores) && J(still.notes) === J(was.notes),
    Object.keys(was.stores).filter(k => J(still.stores[k]) !== J(was.stores[k])).concat(Object.keys(Object.assign({}, was.notes, still.notes)).filter(k => still.notes[k] !== was.notes[k]).map(k => k + ': ' + was.notes[k] + ' -> ' + still.notes[k])));
  await p.click('#mvGo'); await p.waitForTimeout(1200);
  ok('The link arrives at Move my things at the new address', p.url() === NEW + '/move.html' && await p.isVisible('#mvStep2'), p.url());

  console.log('== pausing: the pages');
  const pausedDev = await device(); await moveOld(pausedDev, P_PAUSED);
  q = await pausedDev.newPage();
  await go(q, OLD + '/timeline.html', 1200);
  ok('Paused: every page stays where it is and says the site is moving', q.url() === OLD + '/timeline.html' && /moving to a new address/.test(await q.textContent('#qa-moving')));
  await go(q, OLD + '/studio.html', 1500);
  ok('Paused: the studio still opens, so drawing on the device goes on', q.url() === OLD + '/studio.html' && await q.isVisible('#qa-moving'));
  await pausedDev.close();

  console.log('== the cookie, in a real browser');
  const signer = await device(); q = await signer.newPage();
  await go(q, OLD + '/locker.html');
  const inn = await q.evaluate(async pw => (await fetch('api/aj.php?a=locker-in', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-QriousArt': '1' }, body: JSON.stringify({ name: 'Robin', password: pw }) })).status, PW);
  const atOld = await signer.cookies(OLD + '/api/aj.php');
  ok('Signed in at the old address, the browser holds a cookie for it', inn === 200 && atOld.some(c => c.name === 'qa_locker'), [inn, atOld.map(c => c.name)]);
  const sent = []; q.on('request', async x => { if (/\/api\/aj\.php/.test(x.url())) sent.push([x.url(), (await x.allHeaders()).cookie || '']); });
  await go(q, OLD + '/locker.html');
  await go(q, NEW + '/locker.html');
  await q.waitForTimeout(300);
  const toOld = sent.filter(x => x[0].startsWith(OLD)), toNew = sent.filter(x => x[0].startsWith(NEW));
  ok('It sends that cookie back to the old address', toOld.length > 0 && toOld.every(x => /qa_locker=/.test(x[1])), toOld);
  const st = await q.evaluate(async () => (await (await fetch('api/aj.php?a=locker', { credentials: 'same-origin', cache: 'no-store' })).json()).locker.signedIn);
  await q.waitForTimeout(300);
  ok('and never to the new address, in any question', sent.filter(x => x[0].startsWith(NEW)).length > 0 && sent.filter(x => x[0].startsWith(NEW)).every(x => x[1] === ''), sent.filter(x => x[0].startsWith(NEW)));
  ok('So the same browser is not signed in at the new address', st === false, st);
  await signer.close();

  ok('No page threw an error anywhere', errs.length === 0, errs);
  await br.close();
  servers.forEach(s => s.kill());
  fs.rmSync(WORK, { recursive: true, force: true });
  fs.rmSync(path.join(ROOT, 'qriousart-private'), { recursive: true, force: true });
  fs.rmSync(path.join(ROOT, 'public', 'api', 'private'), { recursive: true, force: true });
  console.log('\n' + pass + ' passed, ' + fail + ' failed.');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('STOPPED', e); servers.forEach(s => s.kill()); process.exit(1); });
