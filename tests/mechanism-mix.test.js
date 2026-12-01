import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, REACTIONS, mixStyles, series, stylesOf } from '../src/mechanism/generate.js';
import { familyOf } from '../src/mechanism/reactions.js';
import { fr } from '../src/i18n/fr.js';

// Phase 45: the mixed series (SPEC, Séries mélangées), the teacher's choices of 2026-12-01. A family's reactions,
// the reactions whose mechanism is learned, or all of them; each question in a style its reaction allows.

const SEEDS = Array.from({ length: 10 }, (_, k) => k + 1);
const FAMILIES = ['alkene', 'alkyne', 'halide', 'alcohol', 'aromatic'];
const MECHANISM = ['arrows', 'structures', 'complete'];
/** The reaction an item was drawn for: a Voie item is filed under its path (Élimination (E2)), it is the competition's. @param {any} it */
const drawn = (it) => (it.style === 'pathway' ? 'competition' : it.reaction);
/** The whole question: benzene is every aromatic's substrate, so not the molecule alone. @param {any} it */
const question = (it) => `${it.reaction}|${it.alkene}|${it.reagent}|${it.style}`;

test('the mixed levels: one per family of several reactions, then the mechanisms and all; read by a link', () => {
  assert.deepEqual(LEVELS.filter((l) => l.startsWith('mix-')), ['mix-alkene', 'mix-alkyne', 'mix-halide', 'mix-alcohol', 'mix-aromatic', 'mix-mech', 'mix-all']);
  // The links of SPEC (#mecanisme-mix-alkene-4821), as editor.js openLink reads them.
  for (const level of LEVELS) assert.match(`#mecanisme-${level}-4821`, /^#(exercice|mecanisme|synthese)-([a-z]+\d?(?:-[a-z]+)?)-(\d+)$/);
  for (const m of [...FAMILIES, 'mech', 'all']) assert.ok(/** @type {Record<string, string>} */ (fr.mechanism.mixes)[m], m);
});

test('what a mix asks: a mechanism learned, its three; a global reaction, its own among Produit, Réactifs, Substrat; the competition, its Voie', () => {
  assert.deepEqual(mixStyles('hx'), MECHANISM);
  // The E2 of the alcohols has no Produit (a primary has nothing to choose), the mechanism's three all the same.
  assert.deepEqual(mixStyles('alcohole2'), MECHANISM);
  assert.deepEqual(mixStyles('hydroboration'), ['product', 'reagents', 'substrate']);
  // Several halides give the product of a halide's global reaction: no Substrat.
  assert.deepEqual(mixStyles('grignard'), ['product', 'reagents']);
  assert.deepEqual(mixStyles('competition'), ['pathway']);
  for (const r of REACTIONS) assert.ok(mixStyles(r).length && mixStyles(r).every((s) => stylesOf(r).includes(s)), r);
});

test('a family: its reactions only, each at most twice and never twice in a row, never the same question twice', () => {
  for (const f of FAMILIES) for (const seed of SEEDS) {
    const { items } = series(`mix-${f}`, seed);
    const names = items.map(drawn);
    assert.equal(items.length, 10, `${f} ${seed}`);
    for (const [k, it] of items.entries()) {
      assert.equal(familyOf(names[k]), f, `${f} ${seed}: ${names[k]}`);
      assert.ok(mixStyles(names[k]).includes(it.style), `${f} ${seed}: ${names[k]} ${it.style}`);
      assert.notEqual(names[k], names[k - 1], `${f} ${seed}: ${names[k]} twice in a row`);
    }
    for (const n of names) assert.ok(names.filter((m) => m === n).length <= 2, `${f} ${seed}: ${n} ${names.filter((m) => m === n).length} times`);
    assert.equal(new Set(items.map(question)).size, 10, `${f} ${seed}`);
  }
});

test('the méli-mélos: ten different reactions, among the 23 whose mechanism is learned or among all 38', () => {
  assert.equal(REACTIONS.filter((r) => stylesOf(r).includes('arrows')).length, 23);
  for (const seed of SEEDS) {
    for (const scope of ['mech', 'all']) {
      const { items } = series(`mix-${scope}`, seed);
      const names = items.map(drawn);
      assert.equal(new Set(names).size, 10, `${scope} ${seed}`);
      for (const [k, it] of items.entries()) assert.ok(mixStyles(names[k]).includes(it.style), `${scope} ${seed}: ${names[k]} ${it.style}`);
      // The mechanisms' méli-mélo: no global reaction, no Voie.
      if (scope === 'mech') assert.ok(items.every((it) => MECHANISM.includes(it.style)), `${seed}`);
    }
  }
});

test('the same seed gives everyone the same mix, another seed another', () => {
  const asked = (/** @type {string} */ level, /** @type {number} */ seed) => series(level, seed).items.map((it) => `${drawn(it)} ${it.style} ${it.alkene}`);
  assert.deepEqual(asked('mix-all', 7), asked('mix-all', 7));
  assert.notDeepEqual(asked('mix-all', 7), asked('mix-all', 8));
  assert.deepEqual(asked('mix-alkene', 3), asked('mix-alkene', 3));
});
