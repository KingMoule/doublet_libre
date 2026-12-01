import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { docBounds, layout, renderDoc } from '../src/render.js';
import { series } from '../src/naming/generate.js';
import { solution } from '../src/naming/exercise.js';

// Phase 42: the marks of the nomenclature exercises (SPEC, Annotations): a highlighted bond, and the parent chain
// numbered from its carbon 1, the next numbers following the highlighted bonds.

/** A zigzag chain of n carbons, its bonds b1… in order. */
function chain(n) {
  const d = M.emptyDoc();
  const ids = Array.from({ length: n }, (_, k) => M.addAtom(d, { element: 'C', x: 34.64 * k, y: k % 2 ? -20 : 0 }).id);
  ids.slice(1).forEach((id, k) => M.addBond(d, ids[k], id));
  return { d, ids };
}
/** The marks a document is drawn with: its highlight lines (the pieces of the marker path), and its numbers as
 * [text, x, y] (their middle). */
function marks(doc) {
  const svg = renderDoc(doc).markup;
  const lines = (svg.match(/<path class="mk" d="([^"]*)"/)?.[1].match(/M/g) ?? []).length;
  const numbers = [...svg.matchAll(/<text class="num" x="([-\d.]+)" y="([-\d.]+)">(\d+)<\/text>/g)].map((m) => [m[3], Number(m[1]), Number(m[2]) - 0.36 * 11]);
  return { lines, numbers };
}

test('a bond highlighted, then not; a bond erased takes its highlight with it', () => {
  const { d } = chain(3);
  M.toggleHighlight(d, 'b1');
  assert.equal(M.findBond(d, 'b1')?.highlight, true);
  assert.equal(marks(d).lines, 1);
  M.toggleHighlight(d, 'b1');
  assert.equal(M.findBond(d, 'b1')?.highlight, undefined);
  assert.equal(marks(d).lines, 0);
  M.toggleHighlight(d, 'b2');
  M.removeBond(d, 'b2');
  assert.equal(marks(d).lines, 0);
});

test('two highlighted bonds meeting on a carbon: one marker stroke, the joint no darker than the bonds', () => {
  // The drawing of the report: C1, C2 below it on the right, C3 straight under C2, both bonds highlighted, numbered
  // from C1. A translucent stroke painted twice on the same spot is darker there; one path's stroke is painted once.
  const d = M.emptyDoc();
  const [c1, c2, c3] = [[0, 0], [34.64, 20], [34.64, 60]].map(([x, y]) => M.addAtom(d, { element: 'C', x, y }).id);
  M.addBond(d, c1, c2);
  M.addBond(d, c2, c3);
  M.toggleHighlight(d, 'b1');
  M.toggleHighlight(d, 'b2');
  M.numberFrom(d, c1);
  assert.deepEqual(renderDoc(d).markup.match(/<\w+ class="mk"/g), ['<path class="mk"']);
  assert.equal(marks(d).lines, 2);
});

test('a highlighted chain numbered from one end, then from the other; not from its middle, nor where it branches', () => {
  const { d, ids } = chain(5);
  for (const b of ['b1', 'b2', 'b3', 'b4']) M.toggleHighlight(d, b);
  assert.equal(M.cannotNumber(d, ids[2]), 'middle');
  assert.equal(M.cannotNumber(d, ids[0]), '');
  M.numberFrom(d, ids[0]);
  assert.deepEqual(M.numberedChain(d, ids[0]), ids);
  assert.deepEqual(marks(d).numbers.map((n) => n[0]), ['1', '2', '3', '4', '5']);
  M.numberFrom(d, ids[4]);
  assert.deepEqual(d.atoms.filter((a) => a.number).map((a) => [a.id, a.number]), [[ids[3], 2], [ids[4], 1]]);
  assert.deepEqual(M.numberedChain(d, ids[4]), [...ids].reverse());
  // A chain numbered, then made longer: the numbers follow.
  const c = M.addAtom(d, { element: 'C', x: -34.64, y: -20 });
  M.addBond(d, c.id, ids[0]);
  M.toggleHighlight(d, /** @type {M.Bond} */ (M.bondBetween(d, c.id, ids[0])).id);
  assert.deepEqual(M.numberedChain(d, ids[4]), [...[...ids].reverse(), c.id]);
  // A branch highlighted on C3: the highlighted part branches, it is numbered no more.
  const m = M.addAtom(d, { element: 'C', x: 69.28, y: 40 });
  M.addBond(d, ids[2], m.id);
  M.toggleHighlight(d, /** @type {M.Bond} */ (M.bondBetween(d, ids[2], m.id)).id);
  assert.equal(M.numberedChain(d, ids[4]), null);
  assert.equal(marks(d).numbers.length, 0);
  assert.equal(M.cannotNumber(d, ids[4]), 'branched');
  // Nothing highlighted on an atom: nothing to number.
  assert.equal(M.cannotNumber(chain(3).d, 'a1'), 'none');
});

test('a ring numbered from a carbon, then the other way when that carbon is touched again', () => {
  const d = M.emptyDoc();
  const ids = Array.from({ length: 6 }, (_, k) => M.addAtom(d, { element: 'C', x: 40 * Math.cos((k * Math.PI) / 3), y: 40 * Math.sin((k * Math.PI) / 3) }).id);
  ids.forEach((id, k) => M.toggleHighlight(d, M.addBond(d, id, ids[(k + 1) % 6]).id));
  assert.equal(M.cannotNumber(d, ids[3]), '');
  M.numberFrom(d, ids[0]);
  const once = /** @type {string[]} */ (M.numberedChain(d, ids[0]));
  assert.equal(once.length, 6);
  M.numberFrom(d, ids[0]);
  assert.deepEqual(M.numberedChain(d, ids[0]), [once[0], ...once.slice(1).reverse()]);
  assert.equal(marks(d).lines, 6);
  assert.equal(marks(d).numbers.length, 6);
});

test('the solution of the trial (3-éthyl-4-méthyloctane, folded in a U): its chain highlighted, numbered, no two numbers on each other', () => {
  const item = series('alkanes', 15).items[0];
  assert.equal(item.name, '3-éthyl-4-méthyloctane');
  const s = solution(item).doc;
  // Marks, no texts: the same marks as the student's.
  assert.deepEqual(s.texts, []);
  const { lines, numbers } = marks(s);
  assert.equal(lines, 7);
  assert.deepEqual(numbers.map((n) => n[0]), ['1', '2', '3', '4', '5', '6', '7', '8']);
  // The 2 and the 7 face each other inside the U: each goes elsewhere. Every number keeps clear of the others and of
  // the atoms.
  for (const [i, p] of numbers.entries()) {
    for (const q of numbers.slice(i + 1)) assert.ok(Math.hypot(p[1] - q[1], p[2] - q[2]) >= 16, `${p[0]} and ${q[0]}`);
    for (const a of s.atoms) assert.ok(Math.hypot(p[1] - a.x, p[2] - a.y) >= 12, `${p[0]} on ${a.id}`);
  }
  // The view and the picture take the numbers in: the 1 and the 8 at the ends were left out of the first picture.
  const box = docBounds(s, layout(s));
  for (const [text, x, y] of numbers) assert.ok(x - 4 >= box.l && x + 4 <= box.r && y - 5 >= box.t && y + 5 <= box.b, `${text} outside`);
});
