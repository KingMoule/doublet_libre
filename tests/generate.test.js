import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fr } from '../src/i18n/fr.js';
import { LEVELS, ONLY, series } from '../src/naming/generate.js';
import { toGraph } from '../src/naming/graph.js';
import { nameOf } from '../src/naming/namer.js';
import { familyOf } from '../scripts/stats/naming.mjs';
import * as M from '../src/model.js';

const names = (/** @type {string} */ level, /** @type {number} */ seed) => series(level, seed).items.map((i) => i.name);
const SEEDS = [1, 2, 3, 4, 5];

test('a series is ten different molecules, the same for the same seed', () => {
  for (const level of LEVELS) {
    assert.equal(series(level, 42).items.length, 10);
    assert.deepEqual(names(level, 42), names(level, 42));
    assert.equal(new Set(names(level, 42)).size, 10, level);
  }
  assert.notDeepEqual(names('alkanes', 1), names('alkanes', 2));
});

test('a series alternates a molecule to name and a name to draw', () => {
  assert.deepEqual(series('alkanes', 7).items.map((i) => i.dir).slice(0, 4), ['name', 'draw', 'name', 'draw']);
});

test('a series of one direction: the same molecules for the same seed, all to name or all to draw', () => {
  // Phase 50 (SPEC, Exercices de nomenclature, Choisir la série, Le sens): alkanes-name, alkanes-draw.
  for (const level of LEVELS) for (const seed of [1, 15]) {
    const both = names(level, seed);
    for (const only of ONLY) {
      const s = series(`${level}-${only}`, seed);
      assert.equal(s.level, `${level}-${only}`);
      assert.deepEqual(s.items.map((i) => i.name), both, `${level}-${only} ${seed}`);
      assert.ok(s.items.every((i) => i.dir === only), `${level}-${only} ${seed}`);
    }
  }
});

test('a series of 25: 25 different molecules, its first ten those of the series of ten', () => {
  // Phase 52 (SPEC, Dix ou vingt-cinq questions): the nomenclature holds 25 at every level as it is.
  for (const level of LEVELS) for (const seed of [1, 15]) {
    const long = series(level, seed, 25).items, short = series(level, seed).items;
    assert.equal(new Set(long.map((i) => i.name)).size, 25, `${level} ${seed}`);
    assert.deepEqual(long.slice(0, 10).map((i) => `${i.name} ${i.dir}`), short.map((i) => `${i.name} ${i.dir}`), `${level} ${seed}`);
  }
});

test('each molecule is drawn as named, with the wrong names that break one rule', () => {
  for (const item of series('cycloalkanes', 3).items) {
    assert.equal(nameOf(toGraph(item.doc)).name, item.name);
    assert.ok(item.wrong.length > 0, item.name);
  }
});

test('each level draws what its section of the textbook names (2.5.1 to 2.5.3)', () => {
  const halo = Object.values(fr.naming.halo);
  const isHalo = (/** @type {{name: string}} */ p) => halo.includes(p.name);
  const isCyclo = (/** @type {{name: string}} */ p) => p.name.startsWith(fr.naming.cyclo);
  for (const seed of SEEDS) {
    for (const { naming } of series('alkanes', seed).items) {
      assert.ok(!naming.ring && naming.prefixes.length > 0 && !naming.prefixes.some((p) => isHalo(p) || isCyclo(p)), naming.name);
    }
    for (const { naming } of series('cycloalkanes', seed).items) {
      assert.ok((naming.ring || naming.prefixes.some(isCyclo)) && !naming.prefixes.some(isHalo), naming.name);
    }
    for (const { naming } of series('halogens', seed).items) assert.ok(naming.prefixes.some(isHalo), naming.name);
    for (const { naming } of series('alkenes', seed).items) assert.ok(naming.doubles.length > 0 && !naming.prefixes.some(isHalo), naming.name);
    for (const { naming } of series('alkynes', seed).items) assert.ok(naming.triples.length > 0 && !naming.ring, naming.name);
    for (const { naming } of series('aromatics', seed).items) assert.ok(/(benzène|toluène)$/.test(naming.name), naming.name);
    for (const { naming } of series('ethers', seed).items) assert.ok(/oxy|anisole/.test(naming.name), naming.name);
    for (const { naming } of series('alcohols', seed).items) assert.ok(/ol$/.test(naming.name), naming.name);
    for (const { naming } of series('aldehydes', seed).items) assert.ok(/al$|aldéhyde$/.test(naming.name), naming.name);
    for (const { naming } of series('ketones', seed).items) assert.ok(/one$|oxo/.test(naming.name), naming.name);
  }
});

test('the mix takes the ten families in turn: each once in ten, two or three times in 25 (phase 56)', () => {
  // The teacher, 2026-12-01: drawn at each try, the ethers and the cycloalkanes, more often thrown away, were 69 and 79
  // molecules in 1 000. The ketones' recipe sometimes makes an oxo-aldehyde, filed with the aldehydes.
  const tally = (/** @type {number} */ seed, /** @type {number} */ count) => {
    /** @type {Record<string, number>} */
    const n = {};
    for (const { naming } of series('mix', seed, count).items) { const f = familyOf(naming); n[f] = (n[f] ?? 0) + 1; }
    const co = (n.Cétones ?? 0) + (n.Aldéhydes ?? 0);
    delete n.Cétones; delete n.Aldéhydes;
    return { n, co };
  };
  for (let seed = 1; seed <= 40; seed++) {
    const { n, co } = tally(seed, 10);
    assert.deepEqual([Object.keys(n).length, Object.values(n).every((k) => k === 1), co], [8, true, 2], String(seed));
  }
  for (const seed of SEEDS) {
    const { n, co } = tally(seed, 25);
    assert.ok(Object.keys(n).length === 8 && Object.values(n).every((k) => k === 2 || k === 3) && co >= 4 && co <= 6, String(seed));
  }
});

test('about one alcohol or halide in four has its OH or X on a tertiary carbon, seeds 1 to 40 (phase 57)', () => {
  // The review of 2026-12-01: 6 % of the Alcools molecules, 15 % of the Halogénés; the teacher, the same day:
  // about one in four. Tertiary: a carbon with single bonds only, three of them to carbons.
  const tertiary = (/** @type {import('../src/model.js').Doc} */ d, /** @type {string[]} */ els) => d.atoms.some((x) => {
    const [c, ...rest] = M.neighbors(d, x.id);
    if (!els.includes(x.element) || rest.length || !c) return false; // an ether's O is no alcohol
    const bonds = d.bonds.filter((b) => b.a === c || b.b === c);
    return bonds.every((b) => b.order === 1) && M.neighbors(d, c).filter((y) => M.findAtom(d, y)?.element === 'C').length === 3;
  });
  const share = (/** @type {string} */ level, /** @type {string[]} */ els) => {
    let n = 0, all = 0;
    for (let seed = 1; seed <= 40; seed++) for (const { doc } of series(level, seed).items) { all++; if (tertiary(doc, els)) n++; }
    return Math.round((100 * n) / all);
  };
  const shares = [share('alcohols', ['O']), share('halogens', ['F', 'Cl', 'Br', 'I'])];
  assert.ok(shares.every((s) => s >= 20 && s <= 30), shares.join(' % et ') + ' %');
});

test('parent chains stay within the exercises of the textbook: ten carbons at most (décane)', () => {
  for (const level of LEVELS) for (const seed of SEEDS) for (const { naming } of series(level, seed).items) assert.ok(naming.parent.length <= 10, naming.name);
});

test('molecules are drawn as the app draws them: bonds of 40, nothing on top of anything', () => {
  const cross = (/** @type {{x: number, y: number}[]} */ [a, b, c, d]) => {
    const side = (/** @type {{x: number, y: number}} */ p, /** @type {{x: number, y: number}} */ q, /** @type {{x: number, y: number}} */ r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
    return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  };
  for (const level of LEVELS) for (const seed of SEEDS) for (const { doc, name } of series(level, seed).items) {
    const at = (/** @type {string} */ id) => /** @type {{x: number, y: number}} */ (doc.atoms.find((a) => a.id === id));
    for (const b of doc.bonds) assert.ok(Math.abs(Math.hypot(at(b.a).x - at(b.b).x, at(b.a).y - at(b.b).y) - 40) < 0.5, name);
    for (const [i, p] of doc.atoms.entries()) for (const q of doc.atoms.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 30, name);
    for (const [i, b] of doc.bonds.entries()) for (const c of doc.bonds.slice(i + 1)) {
      if ([b.a, b.b].some((x) => x === c.a || x === c.b)) continue;
      assert.ok(!cross([at(b.a), at(b.b), at(c.a), at(c.b)]), name);
    }
  }
});
