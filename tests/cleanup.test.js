import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { cleanUp } from '../src/cleanup.js';
import { angleDiff, angleOf, sub } from '../src/geometry.js';
import { LEVELS, random, series, tidy } from '../src/naming/generate.js';
import { hand, side } from '../src/mechanism/stereo.js';

/**
 * A molecule drawn by hand: an atom at each point (a carbon unless named), bonds between them by index.
 * @param {[number, number, string?][]} points @param {[number, number, (1 | 2 | 3)?][]} bonds
 */
function drawn(points, bonds) {
  const d = M.emptyDoc();
  const ids = points.map(([x, y, element = 'C']) => M.addAtom(d, { element, x, y }).id);
  for (const [i, j, order = 1] of bonds) M.addBond(d, ids[i], ids[j], order);
  return { d, ids };
}
const at = (/** @type {M.Doc} */ d, /** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(d, id));
const length = (/** @type {M.Doc} */ d, /** @type {M.Bond} */ b) => Math.hypot(at(d, b.a).x - at(d, b.b).x, at(d, b.a).y - at(d, b.b).y);
/** The angle at b between its bonds to a and to c. @param {M.Doc} d @param {string} a @param {string} b @param {string} c */
const angle = (d, a, b, c) => angleDiff(angleOf(sub(at(d, a), at(d, b))), angleOf(sub(at(d, c), at(d, b))));
const centre = (/** @type {M.Doc} */ d) => ({ x: d.atoms.reduce((s, a) => s + a.x, 0) / d.atoms.length, y: d.atoms.reduce((s, a) => s + a.y, 0) / d.atoms.length });
const clean = (/** @type {M.Doc} */ d) => cleanUp(d, M.component(d, d.atoms[0].id));
/** Every bond 40 long. @param {M.Doc} d */
const bondsOf40 = (d) => d.bonds.every((b) => Math.abs(length(d, b) - 40) < 0.02);
/** Every angle between two bonds of an atom: 120°. @param {M.Doc} d */
const angles = (d) => d.atoms.every((a) => {
  const ns = M.neighbors(d, a.id);
  return ns.every((p, i) => ns.slice(i + 1).every((q) => Math.round(angle(d, p, a.id, q)) === 120));
});

test('a crooked butane: bonds of 40, 120° between them, the same centre (GR-3.2.1)', () => {
  const { d, ids } = drawn([[0, 0], [30, -25], [75, -10], [100, -40]], [[0, 1], [1, 2], [2, 3]]);
  const before = centre(d);
  assert.equal(clean(d), true);
  assert.ok(bondsOf40(d));
  assert.equal(Math.round(angle(d, ids[0], ids[1], ids[2])), 120);
  assert.equal(Math.round(angle(d, ids[1], ids[2], ids[3])), 120);
  assert.ok(Math.abs(centre(d).x - before.x) < 0.01 && Math.abs(centre(d).y - before.y) < 0.01);
});

test('a chain drawn straight becomes a zigzag, its first bond 30° from the horizontal (GR-3.2.1)', () => {
  const { d, ids } = drawn([[0, 0], [40, 0], [80, 0], [120, 0], [160, 0]], [[0, 1], [1, 2], [2, 3], [3, 4]]);
  clean(d);
  // A zigzag: its ends 4 × 40 cos 30° apart; turning the same way twice would bring them closer.
  assert.ok(Math.abs(Math.hypot(at(d, ids[4]).x - at(d, ids[0]).x, at(d, ids[4]).y - at(d, ids[0]).y) - 160 * Math.cos(Math.PI / 6)) < 0.01);
  assert.equal(Math.round(angleDiff(angleOf(sub(at(d, ids[1]), at(d, ids[0]))), 0)), 30);
});

test('a chain bent to 165° at one carbon zigzags there instead of curling back (drawn in the app, 2026-12-04)', () => {
  // A zigzag of six, then three bonds drawn with the Liaison tool from its left end: down-left, down, left.
  const { d, ids } = drawn([[213.9, 6.38], [248.54, -13.62], [283.18, 6.38], [317.82, -13.62], [352.47, 6.38], [387.11, -13.62],
    [185.62, 34.66], [185.62, 74.66], [146.98, 64.31]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 6], [6, 7], [7, 8]]);
  clean(d);
  assert.ok(bondsOf40(d) && angles(d));
  // The zigzag still runs to the right, five bonds of 40 cos 30°.
  assert.ok(Math.abs(at(d, ids[5]).x - at(d, ids[0]).x - 200 * Math.cos(Math.PI / 6)) < 0.05);
});

test('a branch drawn up stays up: 2-méthylbutane', () => {
  const { d, ids } = drawn([[0, 5], [38, 22], [70, -3], [108, 25], [72, -50]], [[0, 1], [1, 2], [2, 3], [2, 4]]);
  clean(d);
  assert.ok(bondsOf40(d) && angles(d));
  assert.ok(at(d, ids[4]).y < at(d, ids[2]).y - 30);
});

test('a squashed cyclohexane: a regular hexagon with vertical sides, its methyl on the bisector (GR-3.4.2)', () => {
  const ring = [[0, -24], [33, -10], [36, 14], [2, 22], [-30, 13], [-38, -12]];
  const { d, ids } = drawn([...ring.map(([x, y]) => /** @type {[number, number]} */ ([x, y])), [5, -60]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6]]);
  clean(d);
  assert.ok(bondsOf40(d) && angles(d));
  assert.equal(d.bonds.filter((b) => b.b !== ids[6] && Math.abs(at(d, b.a).x - at(d, b.b).x) < 0.01).length, 2);
  assert.ok(at(d, ids[6]).y < at(d, ids[0]).y);
});

test('a crooked decalin: two hexagons on their shared bond', () => {
  const { d } = drawn([[0, 0], [30, -22], [65, -15], [72, 20], [40, 38], [5, 30], [100, -30], [138, -12], [140, 30], [105, 45]],
    [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [2, 6], [6, 7], [7, 8], [8, 9], [9, 3]]);
  assert.equal(clean(d), true);
  assert.ok(bondsOf40(d) && angles(d));
});

test('a but-2-yne: straight through its triple bond (ST-2.1)', () => {
  const { d, ids } = drawn([[0, 0], [35, 10], [70, 15], [100, 40]], [[0, 1], [1, 2, 3], [2, 3]]);
  clean(d);
  assert.ok(bondsOf40(d));
  assert.equal(Math.round(angle(d, ids[0], ids[1], ids[2])), 180);
  assert.equal(Math.round(angle(d, ids[1], ids[2], ids[3])), 180);
});

test('the stereo kept: a Z alkene stays Z, an E one E, a wedged centre keeps its hand', () => {
  for (const [y, sides] of [[-35, 1], [35, -1]]) {
    const { d, ids } = drawn([[-20, -35], [0, 0], [42, 4], [60, y]], [[0, 1], [1, 2, 2], [2, 3]]);
    assert.equal(side(d, ids[1], ids[2], ids[0], ids[3]), sides);
    clean(d);
    assert.equal(side(d, ids[1], ids[2], ids[0], ids[3]), sides);
  }
  const { d, ids } = drawn([[-35, 25], [0, 0], [38, 18], [70, 0], [-5, -42, 'O']], [[0, 1], [1, 2], [2, 3], [1, 4]]);
  /** @type {M.Bond} */ (M.bondBetween(d, ids[1], ids[4])).stereo = 'wedge';
  const around = [ids[0], ids[2], ids[4]];
  const before = hand(d, ids[1], around);
  assert.notEqual(before, 0);
  clean(d);
  assert.equal(hand(d, ids[1], around), before);
});

test('a lone pair or a charge turned by hand goes back to its own place', () => {
  const { d, ids } = drawn([[0, 0], [30, -30], [70, -20, 'O']], [[0, 1], [1, 2]]);
  M.addMark(d, ids[2], 'lonePair', { angle: 45 });
  at(d, ids[2]).chargeAngle = 10;
  clean(d);
  assert.equal(d.marks[0].angle, undefined);
  assert.equal(at(d, ids[2]).chargeAngle, undefined);
});

test('a bridged ring, norbornane: not cleaned, nothing moved', () => {
  const { d } = drawn([[0, 0], [35, -20], [70, 0], [70, 40], [35, 60], [0, 40], [35, 15]],
    [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6], [6, 3]]);
  const before = structuredClone(d.atoms);
  assert.equal(clean(d), false);
  assert.deepEqual(d.atoms, before);
});

test('every molecule of the nomenclature series, shaken then cleaned: bonds of 40, drawn clear', () => {
  for (const level of LEVELS) {
    for (let seed = 1; seed <= 40; seed++) {
      const r = random(seed);
      for (const item of series(level, seed).items) {
        const d = structuredClone(item.doc);
        // Each atom up to 6 off (15 % of a bond). Measured 2026-12-04: 6 drawn crowded in 4400 at ±10, 33 at ±16, a
        // branch shaken halfway between two places; Annuler brings the drawing back.
        for (const a of d.atoms) { a.x += 12 * r() - 6; a.y += 12 * r() - 6; }
        assert.equal(clean(d), true, item.name);
        assert.ok(bondsOf40(d), item.name);
        assert.ok(tidy(d), item.name);
      }
    }
  }
});
