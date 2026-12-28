#!/usr/bin/env node
// THE SITE'S ADDRESS, THROUGH ONE SETTING (the run newhome, 27 Dec 2026; docs/ideas/newhome.md).
// The one setting is tools/site.json: {"address": "https://..."}. Nothing else is changed by hand.
//
//   node tools/address.js            checks: every place that names the address agrees with the setting, and the
//                                    address is written nowhere else. tools/check.sh runs this. Changes nothing.
//   node tools/address.js --print    prints the address (the upload and the tests read it this way).
//   node tools/address.js --print second
//                                    prints the SECOND address, "second" in tools/site.json: where a stamped copy of
//                                    the site was uploaded and tried (leg 2 of newhome; retired/publish-second.yml).
//   node tools/address.js --plan     prints what the upload must do, three lines (.github/workflows/publish.yml reads them):
//                                    site=<where the site lives>  old=<the address it moved from, or nothing>
//                                    old_mode=<paused or moved, or nothing>. See THE MOVE below.
//   node tools/address.js --write    writes the setting into every place in public/. Run it after changing the setting.
//   node tools/address.js --stamp <folder> --as <address> [--mode paused|moved|front --to <address>]
//                                    writes another address into A COPY of public/ (never the project's own): the
//                                    copy being tried at a second address, or the old address during and after a move.
//                                    paused: the server there changes nothing. moved: it forwards to --to.
//
// THE MOVE (leg 3 of newhome, 27 Dec 2026). While a move is on, tools/site.json holds three things:
//   {"address": "https://<the new address>", "old": "https://<the address it moved from>", "old_mode": "paused"}
// "address" is where the site lives, and the project's own files say it. "old" is the address it moved from: the
// upload sends THAT address's space a stamped copy that is "paused" (nothing there is changed) or "moved" (it forwards
// to "address"). TO PUT THE OLD SITE BACK: "address" back to the old address, "old" and "old_mode" taken out, then
// node tools/address.js --write, and save (docs/ideas/newhome.md, "Putting the old site back", says what else).
//
// THE PLACES (each a pattern, so a new page is covered without a new line here):
//   public/*.html      the address and picture a message app shows (og:url, og:image), and any
//                      <span class="qa-host">...</span>, which shows the address without its https://
//   public/js/core.js  QA.ADDRESS, QA.MOVED and QA.MAIN, which every other script reads
//   public/api/aj.php  SITE, MOVED_MODE and MOVED_TO, and PAYING and PAYOPEN (the run paying: true only in a copy
//                      for the first address with the switches on; false in the project, always)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), PUBLIC = path.join(ROOT, 'public');
const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf(name); return i === -1 ? '' : (args[i + 1] || ''); };
const die = msg => { console.error(msg); process.exit(1); };

// An address is https, a plain name, and nothing after it. (A test on this computer may use http and a port.)
const LIVE = /^https:\/\/[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;
const TEST = /^http:\/\/[a-z0-9.-]+(:\d{2,5})?$/;
const fine = (a, test) => LIVE.test(a) || (test && TEST.test(a));
const host = a => a.replace(/^https?:\/\//, '');

function setting() {
  let j;
  try { j = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'site.json'), 'utf8')); } catch (e) { die('tools/site.json cannot be read: ' + e.message); }
  if (!j || typeof j.address !== 'string' || !LIVE.test(j.address)) die('tools/site.json must hold {"address": "https://..."}: https, a plain name, no slash at the end.');
  return j.address;
}

// The move, if one is on: {old, mode}. Both or neither; the old address is never the address the site lives at.
function move() {
  const a = setting();
  let j = {};
  try { j = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'site.json'), 'utf8')); } catch (e) {}
  if (j.old === undefined && j.old_mode === undefined) return { old: '', mode: '' };
  if (typeof j.old !== 'string' || !LIVE.test(j.old) || j.old === a) die('tools/site.json: "old" must be the address the site moved from (https, a plain name, no slash at the end, not the same as "address").');
  if (j.old_mode !== 'paused' && j.old_mode !== 'moved' && j.old_mode !== 'front') die('tools/site.json: "old_mode" must be "paused", "moved" or "front" when "old" is there. To put the old site back, take both out.');
  return { old: j.old, mode: j.old_mode };
}

// What each place must say, for an address a and a move m ({mode, to}). Each rule: [pattern, what goes in].
function rules(a, m) {
  // "front" (the main site, docs/ideas/mainsite.md): the pages there are told "front"; the SERVER'S PROGRAM there
  // stays "moved", so it still forwards a share link, answers everything else "moved" and changes nothing.
  // ONLY WITH THE SWITCH `accounts` ON in the copy's own js/core.js (the run accounts) is the program there told
  // "front" too: the state in which the main site's free accounts answer, and everything of AJ's is still refused.
  const php = m.mode === 'front' ? (m.accounts ? 'front' : 'moved') : m.mode;
  const page = [
    [/(<meta property="og:(?:url|image)" content=")https?:\/\/[^\/"]+/g, '$1' + a],
    [/(<span class="qa-host">)[^<]*(<\/span>)/g, '$1' + host(a) + '$2']
  ];
  return {
    html: page,
    'js/core.js': [
      [/^(  QA\.ADDRESS = ")[^"]*(";)/m, '$1' + a + '$2'],
      [/^(  QA\.MOVED = \{ mode: ")[^"]*(", to: ")[^"]*(" \};)/m, '$1' + m.mode + '$2' + m.to + '$3'],
      // QA.MAIN: where the site lives, the address of the MAIN SITE once the first address is one ("front"); empty
      // before that, and empty in every copy made for the first address itself.
      [/^(  QA\.MAIN = ")[^"]*(";)/m, '$1' + (m.main || '') + '$2']
    ],
    'api/aj.php': [
      [/^(const SITE = ')[^']*(';)/m, '$1' + a + '$2'],
      [/^(const MOVED_MODE = ')[^']*(';)/m, '$1' + php + '$2'],
      [/^(const MOVED_TO = ')[^']*(';)/m, '$1' + m.to + '$2'],
      // MEMBERSHIPS (the run paying): true only in a copy for the first address whose own js/core.js has the switches
      // `accounts` and `paying` on (and, for the second line, `payopen` too). Everywhere else, and in the project, false.
      [/^(const PAYING = )(?:true|false)(;)/m, '$1' + (m.paying ? 'true' : 'false') + '$2'],
      [/^(const PAYOPEN = )(?:true|false)(;)/m, '$1' + (m.payopen ? 'true' : 'false') + '$2']
    ]
  };
}
const must = { 'js/core.js': 3, 'api/aj.php': 5 };   // how many of its lines each of these must have
// ONE ADDRESS IS NAMED ON PURPOSE AND NEVER CHANGES, wherever the site lives: the address sign-ins were made at
// before their notes said where (public/api/aj.php, madeHere). After a move it must still say the first address.
const FIRST = /^const FIRST_SITE = 'https:\/\/qriousart\.com';$/m;

// Goes through every place in a folder shaped like public/. write: change the files; otherwise only say what differs.
function walk(dir, a, m, write) {
  const R = rules(a, m), wrong = [];
  let pages = 0;
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.html')).map(f => [f, R.html, 0]).concat(Object.keys(must).map(f => [f, R[f], must[f]]));
  files.forEach(([f, rs, need]) => {
    const file = path.join(dir, f);
    if (!fs.existsSync(file)) { wrong.push(f + ' is missing'); return; }
    const was = fs.readFileSync(file, 'utf8');
    let now = was, hits = 0;
    rs.forEach(([re, to]) => { now = now.replace(re, (...g) => { hits++; return to.replace(/\$(\d)/g, (_, n) => g[n]); }); });
    if (need && hits !== need) wrong.push(f + ' should have ' + need + ' lines for the address and has ' + hits);
    if (f.endsWith('.html') && hits) pages++;
    if (now !== was) { if (write) fs.writeFileSync(file, now); else wrong.push(f + ' does not say ' + a + (m.mode ? ' (' + m.mode + ')' : '')); }
  });
  return { wrong, pages };
}

// The address written anywhere a rule does not cover: every text file of the site, the upload and the tools.
function strays(a) {
  const out = [], names = [host(a)].concat(move().old ? [host(move().old)] : []);
  const R = rules(a, { mode: '', to: '' });
  function look(file, rel, rs) {
    let s = fs.readFileSync(file, 'utf8');
    (rs || []).forEach(([re]) => { s = s.replace(re, ''); });
    if (rel === 'public/api/aj.php') { if (!FIRST.test(s)) out.push(rel + ' (FIRST_SITE must stay the first address)'); s = s.replace(FIRST, ''); }
    s.split('\n').forEach((line, i) => { if (names.some(n => line.toLowerCase().includes(n))) out.push(rel + ':' + (i + 1)); });
  }
  (function each(dir, rel) {
    fs.readdirSync(dir, { withFileTypes: true }).forEach(e => {
      const r = rel ? rel + '/' + e.name : e.name, f = path.join(dir, e.name);
      if (e.isDirectory()) { if (!/^(art|paper|doodles|shelf|private)$/.test(r) && r !== 'api/private' && r !== 'api/main-private') each(f, r); return; }
      if (!/\.(html|js|css|php|txt|json|htaccess)$|^\.htaccess$/.test(e.name) || e.name === 'index.json') return;
      look(f, 'public/' + r, r.endsWith('.html') && !r.includes('/') ? R.html : R[r]);
    });
  })(PUBLIC, '');
  if (fs.existsSync(MAIN)) mainFiles().forEach(r => {
    if (/\.(html|js|css|txt|json)$/.test(r) && !/^art\//.test(r)) look(path.join(MAIN, r), 'main/' + r, null);
  });
  ['.github/workflows/publish.yml', '.github/workflows/publish-second.yml', '.github/scripts/which-space.sh', 'tools/check.sh', 'tools/locker-test.sh', 'tools/stamp.sh', 'tools/build-index.js'].forEach(r => {
    const f = path.join(ROOT, r);
    if (fs.existsSync(f)) look(f, r, null);
  });
  return out;
}

// The second address: a copy of the site, stamped, lives there while it is tried. Never the same as the first.
function second() {
  const a = setting();
  let j = {};
  try { j = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'site.json'), 'utf8')); } catch (e) {}
  if (typeof j.second !== 'string' || !LIVE.test(j.second) || j.second === a) die('tools/site.json has no "second" address (https, a plain name, no slash at the end, not the same as "address").');
  return j.second;
}
if (args[0] === '--print') {
  if (args[1] && args[1] !== 'second') die('--print, or --print second.');
  console.log(args[1] === 'second' ? second() : setting()); process.exit(0);
}

if (args[0] === '--plan') {
  const m = move();
  console.log('site=' + setting() + '\nold=' + m.old + '\nold_mode=' + m.mode); process.exit(0);
}

// THE MAIN SITE'S OWN FILES live in main/ in the project, never in public/. For a copy stamped "front" they are laid
// over the copy: the front door takes the place of the copy's front page, and every other file must be NEW there
// (a file of AJ's site is never replaced by one of the main site's), but for the list of pieces put in for it.
const MAIN = path.join(ROOT, 'main'), OVER = ['index.html', 'art/index.json'];
function mainFiles() {
  const out = [];
  (function each(dir, rel) {
    fs.readdirSync(dir, { withFileTypes: true }).forEach(e => {
      const r = rel ? rel + '/' + e.name : e.name;
      if (e.isDirectory()) each(path.join(dir, e.name), r); else out.push(r);
    });
  })(MAIN, '');
  return out.sort();
}
function layFront(dir) {
  if (!fs.existsSync(path.join(MAIN, 'index.html'))) die('main/index.html, the front door, is missing.');
  const files = mainFiles(), bad = files.filter(r => !/^[a-z0-9][a-z0-9._/-]*$/i.test(r) || r.includes('..') || /^(api|shelf|private)\//.test(r) || /\.php$/i.test(r));
  if (bad.length) die('The main site may not hold: ' + bad.join(', ') + ' (no server program, nothing in api/ or shelf/).');
  const clash = files.filter(r => OVER.indexOf(r) === -1 && fs.existsSync(path.join(dir, r)));
  if (clash.length) die('A file of the main site has the name of a file of the site itself: ' + clash.join(', ') + '. Give it another name.');
  files.forEach(r => { fs.mkdirSync(path.dirname(path.join(dir, r)), { recursive: true }); fs.copyFileSync(path.join(MAIN, r), path.join(dir, r)); });
  return 'Laid the main site over the copy (' + files.length + ' files; the front door is its front page).';
}
if (args[0] === '--front-files') { console.log(mainFiles().join('\n')); process.exit(0); }

if (args[0] === '--stamp') {
  const dir = path.resolve(args[1] || ''), a = opt('--as'), mode = opt('--mode'), to = opt('--to');
  if (!args[1] || !fs.existsSync(path.join(dir, 'js', 'core.js'))) die('Give a folder that is a copy of public/: node tools/address.js --stamp <folder> --as <address>');
  if (dir === PUBLIC) die('Not the project\'s own public/ folder: stamp a copy of it. (For the project itself: node tools/address.js --write)');
  if (!fine(a, true)) die('--as needs an address like https://name.example (no slash at the end).');
  if (mode && mode !== 'paused' && mode !== 'moved' && mode !== 'front') die('--mode is paused, moved or front.');
  if (mode && (!fine(to, true) || to === a)) die('--mode needs --to, the address the site lives at now, and it cannot be the same address.');
  if (!mode && to) die('--to goes with --mode.');
  // --main <address>: for a TEST copy of the site where it lives, as it is once the main site is live at <address>.
  const main = opt('--main');
  if (main && (mode || !fine(main, true) || main === a)) die('--main is the main site\'s address, for a copy with no --mode, and not the same address.');
  if (mode === 'front') console.log(layFront(dir));
  // The switch `accounts`, as the copy's own first script says it: only a line that says true counts.
  const accounts = mode === 'front' && /^    accounts: true,/m.test(fs.readFileSync(path.join(dir, 'js', 'core.js'), 'utf8'));
  const core = fs.readFileSync(path.join(dir, 'js', 'core.js'), 'utf8');
  // The switches `paying` and `payopen` (the run paying), read the same way: paying only counts with accounts, payopen only with paying.
  const paying = accounts && /^    paying: true,/m.test(core), payopen = paying && /^    payopen: true,/m.test(core);
  const r = walk(dir, a, { mode, to: mode ? to : '', main: main || '', accounts, paying, payopen }, true);
  if (r.wrong.length) die('The copy could not be stamped: ' + r.wrong.join('; '));
  const again = walk(dir, a, { mode, to: mode ? to : '', main: main || '', accounts, paying, payopen }, false);
  if (again.wrong.length) die('The copy did not take the address: ' + again.wrong.join('; '));
  console.log('Stamped ' + dir + ' as ' + a + (mode ? ', ' + mode + ', now at ' + to : '') + ' (' + r.pages + ' pages).' + (mode === 'front' ? ' The server\'s program there says ' + (accounts ? 'front: the switch accounts is on.' : 'moved: the switch accounts is off.') + (paying ? ' Paying is on there' + (payopen ? ', and its buttons.' : ', its buttons off.') : '') : ''));
  process.exit(0);
}

const a = setting();
const mv = move();   // (a setting that is half there stops everything here, before a check can pass)
const own = { mode: '', to: '', main: mv.mode === 'front' ? mv.old : '' };   // the project's own files: where the site lives
if (args[0] === '--write') {
  const r = walk(PUBLIC, a, own, true);
  if (r.wrong.length) die('Could not write the address: ' + r.wrong.join('; '));
}
if (args[0] && args[0] !== '--write') die('Not a choice: ' + args[0] + '. See the top of tools/address.js.');
const r = walk(PUBLIC, a, own, false), s = strays(a);
if (r.wrong.length) die('FAIL  The address is not the setting\'s (tools/site.json) in: ' + r.wrong.join('; ') + '. Run: node tools/address.js --write');
if (s.length) die('FAIL  The address is written by hand in: ' + s.join(', ') + '. Read it from the setting instead (QA.ADDRESS in a page\'s script, SITE on the server, node tools/address.js --print in a tool).');
if (r.pages < 8) die('FAIL  Only ' + r.pages + ' pages carry the address a message app shows. There were 8.');
console.log('PASS  The site\'s address is ' + a + ' in every place (' + r.pages + ' pages, js/core.js, api/aj.php), from the one setting, and written nowhere else.');
