import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkMechanism } from '../src/mechanism/check.js';
import { pathOf } from '../src/mechanism/reactions.js';
import { LEVELS, series } from '../src/mechanism/generate.js';
import { answerPathway, solution } from '../src/mechanism/exercise.js';

// The course's table, the one the students have at the exam (« Tableau 1. Compétition SN/E »): by the halide's class,
// the major path (in bold) with a weak nucleophile in a polar protic solvent, a strong nucleophile, concentrated, in a
// polar aprotic solvent, and the same heated. It rules the Voie, over the textbook's table 9.11.
const TABLE = {
  primary: [null, 'sn2', 'e2'], // aucune réaction ; SN2 (E2) ; E2
  secondary: ['sn1', 'e2', 'e2'], // SN1 (E1) ; E2 (SN2) ; E2
  tertiary: ['sn1', 'e2', 'e2'], // SN1 (E1) ; E2 ; E2
};

test('pathOf gives the major path of each case of the course’s table (Compétition SN/E)', () => {
  for (const [cation, [weak, strong, heated]] of Object.entries(TABLE)) {
    for (const x of ['OH', 'OCH3', 'OCH2CH3']) assert.equal(pathOf(cation, x, true, false), weak, `${cation} ${x} faible`);
    for (const x of ['OH', 'OCH3', 'OCH2CH3', 'I', 'SH', 'CN']) {
      assert.equal(pathOf(cation, x, false, false), strong, `${cation} ${x} fort`);
      assert.equal(pathOf(cation, x, false, true), heated, `${cation} ${x} fort, chauffé`);
    }
  }
  // A methyl halide has no β carbon: SN2, never E2. NH₃ is not in the table.
  assert.equal(pathOf('methyl', 'OH', false, false), 'sn2');
  assert.equal(pathOf('methyl', 'OH', false, true), null);
  assert.equal(pathOf('primary', 'NH3', false, false), null);
});

const items = [1, 2, 3, 4, 5, 6, 7, 8].flatMap((s) => series('competition-pathway', s).items);

test('Substitution ou élimination ?: a halide and its conditions, a column of the table; the four paths to choose from', () => {
  assert.ok(LEVELS.includes('competition-pathway'));
  assert.equal(items.length, 80);
  // E1 is never the major path in the table: its button stays, never right.
  assert.deepEqual(new Set(items.map((i) => i.reaction)), new Set(['sn2', 'sn1', 'e2']));
  for (const i of items) {
    // CLAUDE.md, a style that exercises a choice: every item offers the four paths, the right one among them.
    assert.deepEqual(i.choices?.map((c) => c.reaction), ['sn2', 'sn1', 'e2', 'e1'], i.alkene);
    assert.equal(i.style, 'pathway');
    // The conditions as the columns write them: the protic solvent alone, or a strong nucleophile in its aprotic
    // solvent, Δ when heated.
    assert.match(i.reagent, i.reaction === 'sn1' ? /^(H₂O|CH₃OH|CH₃CH₂OH)$/ : /^(NaOH|CH₃ONa|CH₃CH₂ONa|NaI|NaCN|NaSH) \((DMSO|DMF|acétone)(, Δ)?\)$/, `${i.alkene} ${i.reagent}`);
    assert.equal(/Δ/.test(i.reagent), !!i.heated, i.reagent);
    assert.equal(pathOf(i.cation, i.x, i.reaction === 'sn1', !!i.heated), i.reaction, `${i.alkene} ${i.reagent}`);
    assert.deepEqual(checkMechanism(i.answer.doc, i.answer), [], i.alkene);
  }
  // Each case of the table with a major path, at least once.
  const cases = new Set(items.map((i) => `${i.cation === 'methyl' ? 'primary' : i.cation} ${i.reaction}${i.heated ? ' Δ' : ''}`));
  for (const c of ['primary sn2', 'secondary sn1', 'tertiary sn1', 'secondary e2', 'tertiary e2', 'primary e2 Δ', 'secondary e2 Δ', 'tertiary e2 Δ']) assert.ok(cases.has(c), c);
});

test('the path is checked first, with the line of the table, the minor path said so; then the product drawn', () => {
  const find = (/** @type {(i: import('../src/mechanism/generate.js').Item) => boolean} */ f) => /** @type {import('../src/mechanism/generate.js').Item} */ (items.find(f));
  const it = find((i) => i.reaction === 'sn1' && i.cation === 'tertiary');
  assert.equal(answerPathway(it, it.given, '').verdict, 'empty');
  assert.equal(answerPathway(it, it.answer.doc, 'sn2').lines[0], 'SN2 n’est pas la voie majoritaire. Un composé tertiaire ne fait pas de SN2 : son carbone est trop encombré pour l’attaque du nucléophile (figure 9.10).');
  assert.equal(answerPathway(it, it.answer.doc, 'e1').lines[0], 'E1 se fait aussi, mais elle est minoritaire. Composé tertiaire, nucléophile faible, solvant polaire protique : SN1 (tableau Compétition SN/E).');
  assert.equal(answerPathway(it, it.answer.doc, 'sn1').verdict, 'right');
  assert.equal(answerPathway(it, it.given, 'sn1').verdict, 'wrong');
  // A secondary with a strong nucleophile at room temperature: E2 in bold, SN2 the minor one.
  const e2 = find((i) => i.reaction === 'e2' && i.cation === 'secondary' && !i.heated);
  assert.equal(answerPathway(e2, e2.answer.doc, 'sn2').lines[0], 'SN2 se fait aussi, mais elle est minoritaire. Composé secondaire, nucléophile fort concentré, solvant polaire aprotique : E2 (tableau Compétition SN/E).');
  // A primary heated: E2, whatever the class.
  const hot = find((i) => i.reaction === 'e2' && i.cation === 'primary' && !!i.heated);
  assert.equal(answerPathway(hot, hot.answer.doc, 'sn2').lines[0], 'SN2 n’est pas la voie majoritaire. Nucléophile fort concentré, chauffage : E2, quel que soit le composé (tableau Compétition SN/E).');
  assert.equal(answerPathway(hot, hot.answer.doc, 'sn1').lines[0], 'SN1 n’est pas la voie majoritaire. Un composé primaire ne forme pas de carbocation : ni SN1 ni E1.');
  // The solution starts with that line.
  assert.equal(solution(hot).steps[0], 'Nucléophile fort concentré, chauffage : E2, quel que soit le composé (tableau Compétition SN/E).');
});
