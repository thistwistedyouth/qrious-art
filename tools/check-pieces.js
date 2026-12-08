// Part of the quick round (tools/check.sh): are the published pieces all there and readable?
// public/art/index.json lists AJ's studio drawings. public/paper/index.json lists her paper pieces.
// Prints one line. Exit 0 = fine, 1 = something is wrong (and the line says what).
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', 'public');
const problems = [];
// The site's own engine says what a drawing is, so this check and the site can never disagree.
global.window = {};
require(path.join(root, 'js', 'engine.js'));
const QA = global.window.QA;
let count = 0;

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { problems.push(path.relative(root, file) + ' cannot be read (' + e.message.split('\n')[0] + ')'); return null; }
}

function checkFolder(folder, ending) {
  const dir = path.join(root, folder);
  const indexFile = path.join(dir, 'index.json');
  if (!fs.existsSync(indexFile)) return;
  const index = readJson(indexFile);
  if (!index) return;
  if (!Array.isArray(index.pieces)) { problems.push(folder + '/index.json needs a "pieces" list'); return; }
  const listed = new Set();
  for (const piece of index.pieces) {
    const name = piece && piece.file;
    if (typeof name !== 'string' || !/^[A-Za-z0-9._-]+$/.test(name)) {
      problems.push(folder + '/index.json has a file name that is missing or uses other than letters, numbers, dots, dashes and underscores: ' + JSON.stringify(name));
      continue;
    }
    if (/^shelf_/i.test(name)) { problems.push(folder + '/index.json lists ' + name + ': a name that starts "shelf_" is kept for the shelf on the server (docs/DOOR.md). Give the file another name'); continue; }
    listed.add(name);
    const file = path.join(dir, name);
    if (!fs.existsSync(file)) { problems.push(folder + '/index.json lists ' + name + ' but that file is not in the folder'); continue; }
    const piece2 = readJson(file);
    if (piece2) {
      count++;
      // A zoom drawing: every level is held to the rules at the top of public/js/engine.js.
      if (folder === 'art' && piece2.deeper != null && !QA.isDoc(piece2)) {
        problems.push(name + ' is a zoom drawing with a level that breaks the rules (too many levels, a different shape or paper, or a zoom box off the page or the wrong size)');
      }
    }
    if (piece.thumb != null && (typeof piece.thumb !== 'string' || !/^[A-Za-z0-9._-]+\.jpg$/.test(piece.thumb) || !fs.existsSync(path.join(dir, piece.thumb)))) {
      problems.push(folder + '/index.json asks for the small picture ' + JSON.stringify(piece.thumb) + ' which is not in the folder. Run: node tools/build-index.js');
    }
  }
  for (const name of fs.readdirSync(dir)) {
    if (name.endsWith(ending) && !listed.has(name)) {
      problems.push(name + ' is in ' + folder + '/ but is not in its list yet. Run: node tools/build-index.js');
    }
  }
}

// AJ's doodles: the list the site reads must be there and readable, and so must every file it is made from.
(function () {
  const dir = path.join(root, 'doodles');
  if (!fs.existsSync(dir)) return;
  const index = readJson(path.join(dir, 'index.json'));
  if (index && !Array.isArray(index.doodles)) problems.push('doodles/index.json needs a "doodles" list. Run: node tools/build-index.js');
  for (const name of fs.readdirSync(dir)) if (name.endsWith('.qriousdoodles.json')) readJson(path.join(dir, name));
})();

checkFolder('art', '.qriousart.json');
checkFolder('paper', '.qriouspaper.json');

if (problems.length) { console.log('Published pieces: ' + problems.join('; ') + '.'); process.exit(1); }
console.log('The published pieces are all there and readable (' + count + ').');
