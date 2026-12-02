import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARBONS, POOLS } from '../src/mechanism/pools.js';
import { molecule } from '../src/naming/generate.js';
import { alkyne } from '../src/mechanism/alkynes.js';
import { LEVELS, series } from '../src/mechanism/generate.js';
import { familyOf } from '../src/mechanism/reactions.js';

// Phase 54 (SPEC, Réservoirs de substrats): the reservoirs of the mechanism exercises' substrates, written by
// scripts/pools.mjs; a recipe changed without running it again is caught here.
const draw = (/** @type {string} */ recipe, /** @type {number} */ s) => (recipe === 'alkynes' ? alkyne(s) : molecule(recipe, s));

test('each seed of a reservoir draws a molecule of its recipe\'s carbons at most, each a different one', () => {
  for (const [recipe, seeds] of Object.entries(POOLS)) {
    const names = seeds.map((s) => draw(recipe, s)?.name);
    assert.ok(names.every(Boolean), recipe);
    assert.equal(new Set(names).size, seeds.length, recipe);
    for (const s of seeds) assert.ok(/** @type {any} */ (draw(recipe, s)).doc.atoms.filter((/** @type {any} */ a) => a.element === 'C').length <= CARBONS[recipe], `${recipe} ${s}`);
  }
});

test('a reservoir holds all its recipe makes: 5 000 seeds further bring no new molecule', () => {
  for (const [recipe, seeds] of Object.entries(POOLS)) {
    const known = new Set(seeds.map((s) => draw(recipe, s)?.name));
    const last = Math.max(...seeds);
    for (let s = last + 1; s <= last + 5000; s++) {
      const m = recipe === 'alkynes' ? alkyne(s) : molecule(recipe, s, CARBONS[recipe]);
      assert.ok(!m || known.has(m.name), `${recipe}: ${m?.name} (graine ${s}), node scripts/pools.mjs`);
    }
  }
});

test('no substrate in most of its reaction\'s series, seeds 1 to 40 of its Progressif (benzene aside)', () => {
  // Phase 55: the alkynes' reservoir held 14 terminal alkynes, 3-méthylpent-1-yne in 17 alkylations out of 20; three
  // cycloalkenes of 8 carbons at most had a group on each carbon of their C=C, 1,2-diméthylcyclohexène in 17
  // hydrogenations out of 20. SPEC asks half at most; among 40 seeds, chance alone takes one of the 26 alkynes the
  // oxidation keeps to 55 % (46 % at most over 200 seeds): 60 % here.
  const often = [];
  for (const level of LEVELS.filter((l) => l.endsWith('-progressive') && familyOf(l.split('-')[0]) !== 'aromatic')) {
    /** @type {Map<string, number>} */
    const n = new Map();
    for (let s = 1; s <= 40; s++) for (const a of new Set(series(level, s).items.map((i) => i.alkene))) n.set(a, (n.get(a) ?? 0) + 1);
    for (const [a, k] of n) if (k > 24) often.push(`${level} : ${a} ${k}/40`);
  }
  assert.deepEqual(often, []);
});
