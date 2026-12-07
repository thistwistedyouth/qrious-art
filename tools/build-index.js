// Makes the lists of published pieces, so nobody has to edit a list by hand.
//   node tools/build-index.js
// GitHub runs it before every upload (.github/workflows/publish.yml). Run it here too after adding a piece.
//
// public/art/    Any *.qriousart.json that has no line in index.json gets one, at the front (newest first).
//                Lines already there keep their place, title and date. Each line gains a "day" for the timeline.
// public/paper/  index.json is made afresh from every *.qriouspaper.json, newest first, with the notes and a
//                small picture (<name>.thumb.jpg, the last picture of the piece) so lists never open the big file.
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', 'public');
const OK_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const said = [];

function read(file) { return JSON.parse(fs.readFileSync(file, 'utf8')); }
function writeIfChanged(file, text) {
  const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : null;
  if (old === text) return false;
  fs.writeFileSync(file, text);
  return true;
}
function two(n) { return (n < 10 ? '0' : '') + n; }
function dayOf(ts) { const d = new Date(ts); return d.getUTCFullYear() + '-' + two(d.getUTCMonth() + 1) + '-' + two(d.getUTCDate()); }
function monthYear(ts) { return new Date(ts).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }); }
function isDay(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T12:00:00Z')); }
function text(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max); }

// ---------------------------------------------------------------- the studio drawings
(function art() {
  const dir = path.join(root, 'art'), indexFile = path.join(dir, 'index.json');
  if (!fs.existsSync(dir)) return;
  let index = { pieces: [] };
  if (fs.existsSync(indexFile)) { try { index = read(indexFile); } catch (e) { said.push('art/index.json cannot be read, so it was left alone'); return; } }
  if (!Array.isArray(index.pieces)) index.pieces = [];
  const listed = new Set(index.pieces.map(p => p && p.file));
  const fresh = [];
  for (const name of fs.readdirSync(dir).sort()) {
    if (!name.endsWith('.qriousart.json') || listed.has(name)) continue;
    if (!OK_NAME.test(name)) { said.push('art/' + name + ' was left out: its name may use letters, numbers, dots, dashes and underscores only'); continue; }
    let doc;
    try { doc = read(path.join(dir, name)); } catch (e) { said.push('art/' + name + ' cannot be read, so it was left out'); continue; }
    if (!doc || doc.app !== 'qriousart' || !Array.isArray(doc.log)) { said.push('art/' + name + ' is not a QriousArt drawing, so it was left out'); continue; }
    const made = Number(doc.created) || Date.now();
    fresh.push({ made, line: { file: name, title: text(doc.title, 80) || 'Untitled', date: monthYear(made), day: dayOf(made) } });
  }
  fresh.sort((a, b) => b.made - a.made);
  index.pieces = fresh.map(f => f.line).concat(index.pieces);
  for (const p of index.pieces) {
    if (!p || isDay(p.day) || typeof p.file !== 'string') continue;
    try { const doc = read(path.join(dir, p.file)); if (doc && Number(doc.created)) p.day = dayOf(Number(doc.created)); } catch (e) {}
  }
  const changed = writeIfChanged(indexFile, JSON.stringify(index, null, 2) + '\n');
  said.push('art: ' + index.pieces.length + ' listed' + (fresh.length ? ', ' + fresh.length + ' new' : '') + (changed ? '' : ', nothing to change'));
})();

// ---------------------------------------------------------------- the paper pieces
(function paper() {
  const dir = path.join(root, 'paper'), indexFile = path.join(dir, 'index.json');
  if (!fs.existsSync(dir)) return;
  const pieces = [];
  const wanted = new Set();
  for (const name of fs.readdirSync(dir).sort()) {
    if (!name.endsWith('.qriouspaper.json')) continue;
    if (!OK_NAME.test(name)) { said.push('paper/' + name + ' was left out: its name may use letters, numbers, dots, dashes and underscores only'); continue; }
    let p;
    try { p = read(path.join(dir, name)); } catch (e) { said.push('paper/' + name + ' cannot be read, so it was left out'); continue; }
    if (!p || p.app !== 'qriousart' || p.kind !== 'paper' || !Array.isArray(p.frames) || !p.frames.length) {
      said.push('paper/' + name + ' is not a QriousArt paper piece, so it was left out'); continue;
    }
    const line = {
      file: name, title: text(p.title, 80) || 'Untitled', day: isDay(p.day) ? p.day : dayOf(Number(p.created) || Date.now()),
      used: text(p.used, 200), learned: text(p.learned, 500), change: text(p.change, 500),
      took: Math.max(0, Number(p.took) || 0), frames: p.frames.length, voice: !!p.voice,
      w: Math.round(Number(p.w)) || 4, h: Math.round(Number(p.h)) || 3, created: Number(p.created) || 0
    };
    // The small picture: the last picture of the piece, written out as its own file.
    const last = String(p.frames[p.frames.length - 1]);
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(last);
    if (m) {
      const thumb = name.replace(/\.qriouspaper\.json$/, '') + '.thumb.jpg';
      const bytes = Buffer.from(m[1], 'base64');
      const file = path.join(dir, thumb);
      if (!fs.existsSync(file) || !fs.readFileSync(file).equals(bytes)) fs.writeFileSync(file, bytes);
      line.thumb = thumb;
      wanted.add(thumb);
    }
    pieces.push(line);
  }
  pieces.sort((a, b) => (b.day < a.day ? -1 : b.day > a.day ? 1 : 0) || (b.created - a.created));
  // A small picture whose piece has gone is taken away too.
  for (const name of fs.readdirSync(dir)) {
    if (name.endsWith('.thumb.jpg') && !wanted.has(name)) fs.unlinkSync(path.join(dir, name));
  }
  const changed = writeIfChanged(indexFile, JSON.stringify({ pieces }, null, 2) + '\n');
  said.push('paper: ' + pieces.length + ' listed' + (changed ? '' : ', nothing to change'));
})();

console.log('The lists of published pieces: ' + said.join('; ') + '.');
