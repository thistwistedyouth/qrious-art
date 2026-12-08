// Makes the lists of published pieces, so nobody has to edit a list by hand.
//   node tools/build-index.js
// GitHub runs it before every upload (.github/workflows/publish.yml). Run it here too after adding a piece.
//
// public/art/    Any *.qriousart.json that has no line in index.json gets one, at the front (newest first).
//                Lines already there keep their place, title and date. Each line gains a "day" for the timeline,
//                and "steps" (how many) when the drawing carries step cards, which makes it a lesson.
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

// How many step cards a drawing carries, counted the way the site reads them (public/js/steps.js, clean).
function stepCount(doc) {
  if (!doc || !Array.isArray(doc.steps) || !Array.isArray(doc.log)) return 0;
  let n = 0, last = -1;
  for (const s of doc.steps) {
    const at = s ? Math.round(Number(s.at)) : NaN;
    if (!(at >= 0) || at >= doc.log.length || at <= last) continue;
    last = n ? at : 0; n++;
    if (n >= 24) break;
  }
  return n;
}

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
    if (/^shelf_/i.test(name)) { said.push('art/' + name + ' was left out: a name that starts "shelf_" is kept for the shelf on the server. Give it another name'); continue; }
    let doc;
    try { doc = read(path.join(dir, name)); } catch (e) { said.push('art/' + name + ' cannot be read, so it was left out'); continue; }
    if (!doc || doc.app !== 'qriousart' || !Array.isArray(doc.log)) { said.push('art/' + name + ' is not a QriousArt drawing, so it was left out'); continue; }
    const made = Number(doc.created) || Date.now();
    fresh.push({ made, line: { file: name, title: text(doc.title, 80) || 'Untitled', date: monthYear(made), day: dayOf(made) } });
  }
  fresh.sort((a, b) => b.made - a.made);
  index.pieces = fresh.map(f => f.line).concat(index.pieces);
  for (const p of index.pieces) {
    if (!p || typeof p.file !== 'string') continue;
    let doc = null;
    try { doc = read(path.join(dir, p.file)); } catch (e) { continue; }
    if (!isDay(p.day) && doc && Number(doc.created)) p.day = dayOf(Number(doc.created));
    // A piece that carries step cards is a lesson: the front page lists it under "Draw along".
    const n = stepCount(doc);
    if (n) p.steps = n; else delete p.steps;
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
    if (/^shelf_/i.test(name)) { said.push('paper/' + name + ' was left out: a name that starts "shelf_" is kept for the shelf on the server. Give it another name'); continue; }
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

// ---------------------------------------------------------------- AJ's doodles
// public/doodles/index.json is made afresh from every *.qriousdoodles.json in the folder (the newest file
// wins when two carry the same doodle). The doodle brush and the egg on the front page read it.
(function doodles() {
  const dir = path.join(root, 'doodles'), indexFile = path.join(dir, 'index.json');
  if (!fs.existsSync(dir)) return;
  const byId = new Map();
  const files = fs.readdirSync(dir).filter(n => n.endsWith('.qriousdoodles.json')).sort();
  for (const name of files) {
    if (!OK_NAME.test(name)) { said.push('doodles/' + name + ' was left out: its name may use letters, numbers, dots, dashes and underscores only'); continue; }
    let f;
    try { f = read(path.join(dir, name)); } catch (e) { said.push('doodles/' + name + ' cannot be read, so it was left out'); continue; }
    if (!f || f.app !== 'qriousart' || f.kind !== 'doodles' || !Array.isArray(f.doodles)) { said.push('doodles/' + name + ' is not a QriousArt doodles file, so it was left out'); continue; }
    for (const d of f.doodles) {
      if (!d || !Array.isArray(d.lines)) continue;
      const lines = [];
      for (const L of d.lines.slice(0, 60)) {
        if (!L || !Array.isArray(L.p)) continue;
        const p = [];
        for (let j = 0; j + 1 < L.p.length && p.length < 800; j += 2) {
          const x = Math.round(Number(L.p[j])), y = Math.round(Number(L.p[j + 1]));
          if (Number.isFinite(x) && Number.isFinite(y)) p.push(Math.max(0, Math.min(1000, x)), Math.max(0, Math.min(1000, y)));
        }
        if (p.length >= 2) lines.push({ w: Math.max(8, Math.min(200, Math.round(Number(L.w)) || 40)), p });
      }
      if (!lines.length) continue;
      const id = String(d.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 40);
      if (!id) continue;
      const egg = d.egg == null || d.egg === '' ? null : Math.round(Number(d.egg));
      byId.delete(id);
      byId.set(id, { id, name: text(d.name, 40), brush: d.brush !== false, egg: egg != null && egg >= 0 && egg <= 5 ? egg : null, lines });
    }
  }
  // One doodle for each stage of the egg: the last one given wins.
  const all = Array.from(byId.values()).slice(-60);
  const stageOwner = {};
  for (const d of all) if (d.egg != null) stageOwner[d.egg] = d.id;
  for (const d of all) if (d.egg != null && stageOwner[d.egg] !== d.id) d.egg = null;
  const changed = writeIfChanged(indexFile, JSON.stringify({ doodles: all }) + '\n');
  said.push('doodles: ' + all.length + ' listed' + (changed ? '' : ', nothing to change'));
})();

console.log('The lists of published pieces: ' + said.join('; ') + '.');
