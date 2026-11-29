import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkMechanism } from '../src/mechanism/check.js';
import { pathOf } from '../src/mechanism/reactions.js';
import { LEVELS, series } from '../src/mechanism/generate.js';
import { answerPathway } from '../src/mechanism/exercise.js';

test('table 9.11: the path a halide takes, by its class, its nucleophile or base, and the temperature (figures 9.26 to 9.28)', () => {
  // Figure 9.28, 2-bromopropane: CH₃O⁻ in CH₃OH at 55 °C, E2 (79 %); CH₃OH at 25 °C, SN1 (85 %).
  assert.equal(pathOf('secondary', 'OCH3', false, true), 'e2');
  assert.equal(pathOf('secondary', 'OCH3', true, false), 'sn1');
  // The same heated: E1. Exercise 9.27, reaction 1: I⁻ in acetone, a strong nucleophile not basic, SN2 (100 %).
  assert.equal(pathOf('secondary', 'OCH3', true, true), 'e1');
  assert.equal(pathOf('secondary', 'I', false, false), 'sn2');
  // Figure 9.27: a primary with CH₃O⁻, SN2 (98 %); figure 9.26: a tertiary with HO⁻, E2 (100 %), with water, SN1 (95 %).
  assert.equal(pathOf('primary', 'OCH3', false, false), 'sn2');
  assert.equal(pathOf('tertiary', 'OH', false, true), 'e2');
  assert.equal(pathOf('tertiary', 'OH', true, false), 'sn1');
  // Not decided by the table: a primary with the solvent alone (no carbocation), a secondary with a strong base at
  // 25 °C (SN2 and E2 compete), a tertiary with I⁻.
  assert.equal(pathOf('primary', 'OH', true, false), null);
  assert.equal(pathOf('secondary', 'OCH2CH3', false, false), null);
  assert.equal(pathOf('tertiary', 'I', false, false), null);
});

const items = [1, 2, 3, 4, 5].flatMap((s) => series('competition-pathway', s).items);

test('Substitution ou élimination ?: a halide and its conditions, the four paths to choose from, the one of table 9.11 right', () => {
  assert.ok(LEVELS.includes('competition-pathway'));
  assert.equal(items.length, 50);
  assert.deepEqual(new Set(items.map((i) => i.reaction)), new Set(['sn2', 'sn1', 'e2', 'e1']));
  for (const i of items) {
    // CLAUDE.md, a style that exercises a choice: every item offers the four paths, the right one among them.
    assert.deepEqual(i.choices?.map((c) => c.reaction), ['sn2', 'sn1', 'e2', 'e1'], i.alkene);
    assert.equal(i.style, 'pathway');
    // The temperature written: 25 °C for a substitution, Δ for an elimination.
    assert.match(i.reagent, i.reaction.startsWith('e') ? /Δ\)$/ : /25 °C\)$/, `${i.alkene} ${i.reagent}`);
    assert.equal(pathOf(i.cation, i.x, /^(H₂O|CH₃OH|CH₃CH₂OH) /.test(i.reagent), i.reaction.startsWith('e')), i.reaction, `${i.alkene} ${i.reagent}`);
    assert.deepEqual(checkMechanism(i.answer.doc, i.answer), [], i.alkene);
  }
});

test('the path is checked first, with its reason; then the product drawn', () => {
  const it = /** @type {import('../src/mechanism/generate.js').Item} */ (items.find((i) => i.reaction === 'sn1' && i.cation === 'tertiary'));
  assert.equal(answerPathway(it, it.given, '').verdict, 'empty');
  const sn2 = answerPathway(it, it.answer.doc, 'sn2');
  assert.equal(sn2.verdict, 'wrong');
  assert.equal(sn2.lines[0], 'SN2 n’est pas la voie majoritaire. Un composé tertiaire ne fait pas de SN2 : son carbone est trop encombré pour l’attaque du nucléophile (figure 9.10).');
  assert.match(answerPathway(it, it.answer.doc, 'e1').lines[0], /^E1 n’est pas la voie majoritaire\. .*basse température.*SN1 \(tableau 9\.11\)\.$/);
  assert.equal(answerPathway(it, it.answer.doc, 'sn1').verdict, 'right');
  assert.equal(answerPathway(it, it.given, 'sn1').verdict, 'wrong');
});
