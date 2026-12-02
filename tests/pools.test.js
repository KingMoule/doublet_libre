import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POOLS } from '../src/mechanism/pools.js';
import { molecule } from '../src/naming/generate.js';
import { alkyne } from '../src/mechanism/alkynes.js';

// Phase 54 (SPEC, Réservoirs de substrats): the reservoirs of the mechanism exercises' substrates, written by
// scripts/pools.mjs; a recipe changed without running it again is caught here.
const draw = (/** @type {string} */ recipe, /** @type {number} */ s) => (recipe === 'alkynes' ? alkyne(s) : molecule(recipe, s, 8));

test('each seed of a reservoir draws a molecule of 8 carbons at most, each a different one', () => {
  for (const [recipe, seeds] of Object.entries(POOLS)) {
    const names = seeds.map((s) => draw(recipe, s)?.name);
    assert.ok(names.every(Boolean), recipe);
    assert.equal(new Set(names).size, seeds.length, recipe);
    for (const s of seeds) assert.ok(/** @type {any} */ (draw(recipe, s)).doc.atoms.filter((/** @type {any} */ a) => a.element === 'C').length <= 8, `${recipe} ${s}`);
  }
});

test('a reservoir holds all its recipe makes: 5 000 seeds further bring no new molecule', () => {
  for (const [recipe, seeds] of Object.entries(POOLS)) {
    const known = new Set(seeds.map((s) => draw(recipe, s)?.name));
    const last = Math.max(...seeds);
    for (let s = last + 1; s <= last + 5000; s++) {
      const m = draw(recipe, s);
      assert.ok(!m || known.has(m.name), `${recipe}: ${m?.name} (graine ${s}), node scripts/pools.mjs`);
    }
  }
});
