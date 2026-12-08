// Part of the quick round (tools/check.sh): the rules for a zoom drawing (docs/ideas/infinite-zoom.md).
// Made-up drawings are put to the site's own engine: good ones must pass, broken ones must fail.
// Prints one line. Exit 0 = fine, 1 = something is wrong (and the line says what).
'use strict';
const path = require('path');
global.window = {};
require(path.join(__dirname, '..', 'public', 'js', 'engine.js'));
const QA = global.window.QA;
const wrong = [];
function want(what, got, should) { if (got !== should) wrong.push(what); }

function level(w, h, paper, strokes) {
  const log = [];
  for (let i = 0; i < strokes; i++) log.push({ k: 's', tool: 'pencil', color: '#2b2b33', size: 4, layer: 1, mirror: 0, seed: i + 1, t: i * 900, p: [1000, 1000, 180, 0, 0, 2000, 1500, 180, 300, 0] });
  return { app: 'qriousart', v: 1, id: 'dtest' + strokes, title: '', prompt: '', shape: 'landscape', w: w, h: h, paper: paper, created: 1, updated: 1, nextLayer: 2, log: log };
}
// A drawing n levels deep, every level 1600 by 1200 on white paper with two strokes.
function deep(n) {
  const top = level(1600, 1200, 'white', 2);
  let d = top;
  for (let i = 1; i < n; i++) { d.deeper = { box: [400, 300, 400], doc: level(1600, 1200, 'white', 2) }; d = d.deeper.doc; }
  return top;
}
function at(doc, n) { let d = doc; while (n-- > 0) d = d.deeper.doc; return d; }

// An old drawing, with no levels, is a drawing as before, and has one level.
const old = level(1600, 1200, 'cream', 3);
want('a drawing with no levels is a drawing', QA.isDoc(old), true);
want('a drawing with no levels has one level', QA.levels(old).length, 1);
want('a drawing with no levels has no zoom box', QA.zoomBox(old), null);
want('something that is not a drawing is refused', QA.isDoc({ app: 'other', log: [] }), false);

// Good zoom drawings.
const three = deep(3);
want('a three-level drawing is a drawing', QA.isDoc(three), true);
want('a three-level drawing has three levels', QA.levels(three).length, 3);
want('the zoom box keeps the shape of the page', QA.zoomBox(three).h, 300);
want('the strokes of all levels are counted', QA.journeyFacts(three).strokes, 6);
want('the deepest drawing allowed is a drawing', QA.isDoc(deep(QA.MAX_LEVELS)), true);
const edge = deep(2); edge.deeper.box = [800, 600, 800];
want('a box of half the page in the corner is allowed', QA.isDoc(edge), true);
const tiny = deep(2); tiny.deeper.box = [0, 0, 160];
want('a box of a tenth of the page is allowed', QA.isDoc(tiny), true);
const bare = deep(3); at(bare, 2).log = [];
want('an empty level at the bottom is still a drawing', QA.isDoc(bare), true);
want('an empty level at the bottom is not replayed', QA.levels(bare).length, 2);

// Broken zoom drawings.
want('one level too many is refused', QA.isDoc(deep(QA.MAX_LEVELS + 1)), false);
let b = deep(3); at(b, 2).w = 1200; at(b, 2).h = 1600;
want('a level of another shape is refused', QA.isDoc(b), false);
b = deep(3); at(b, 1).paper = 'black';
want('a level on another paper is refused', QA.isDoc(b), false);
b = deep(2); b.deeper.box = [1300, 300, 400];
want('a box off the side of the page is refused', QA.isDoc(b), false);
b = deep(2); b.deeper.box = [400, 1000, 400];
want('a box off the bottom of the page is refused', QA.isDoc(b), false);
b = deep(2); b.deeper.box = [-5, 300, 400];
want('a box off the left of the page is refused', QA.isDoc(b), false);
b = deep(2); b.deeper.box = [400, 300, 100];
want('a box too small is refused', QA.isDoc(b), false);
b = deep(2); b.deeper.box = [0, 0, 1000];
want('a box too big is refused', QA.isDoc(b), false);
b = deep(2); b.deeper.box = [400, 300];
want('a box with a number missing is refused', QA.isDoc(b), false);
b = deep(2); b.deeper.box = ['400', 300, 400];
want('a box that is not numbers is refused', QA.isDoc(b), false);
b = deep(2); b.deeper.doc = { app: 'qriousart' };
want('a level that is not a drawing is refused', QA.isDoc(b), false);
b = deep(2); b.deeper = 'eye';
want('a "deeper" that is not a level is refused', QA.isDoc(b), false);

// With the switch off, a zoom drawing shows its first level only.
QA.isOn = function () { return false; };
want('with the switch off only the first level is replayed', QA.levels(three).length, 1);
delete QA.isOn;

if (wrong.length) { console.log('Infinite zoom: ' + wrong.length + ' of the rules did not hold: ' + wrong.join('; ') + '.'); process.exit(1); }
console.log('The rules for a zoom drawing hold (26 tried on made-up drawings).');
