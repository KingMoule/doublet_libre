import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { checkMechanism, label } from '../src/mechanism/check.js';
import { fromSmiles, toGraph } from '../src/naming/graph.js';
import { familyOf, outcome } from '../src/mechanism/reactions.js';
import { answerReagents, solution } from '../src/mechanism/exercise.js';
import { LEVELS, series, stylesOf } from '../src/mechanism/generate.js';
import { fr } from '../src/i18n/fr.js';

// Phase 29: an alcohol's oxidation (10.3.5), mild (PCC, Swern) or strong (Jones, KMnO₄, K₂Cr₂O₇), as global reactions.

/** A molecule written in SMILES as a drawing, its atoms one bond apart. @param {string} smiles */
function drawn(smiles) {
  const g = fromSmiles(smiles);
  const d = M.emptyDoc();
  const ids = g.atoms.map((a, i) => M.addAtom(d, { element: a.el, x: 40 * i, y: 40 * (i % 2) }).id);
  for (const b of g.bonds) M.addBond(d, ids[b.a], ids[b.b], /** @type {1 | 2 | 3} */ (b.order));
  return d;
}
/** What an oxidation makes of an alcohol, by name, or null. @param {M.Doc | string} s @param {string} reaction */
const oxidized = (s, reaction) => { const out = outcome(typeof s === 'string' ? drawn(s) : s, reaction); return out && label(toGraph(out)); };
const BOTH = ['alcoholmild', 'alcoholstrong'];

test('an alcohol oxidized: a primary to its aldehyde (mild) or its acid (strong), a secondary to its ketone, a tertiary not (figures 10.17 to 10.19)', () => {
  assert.equal(familyOf('alcoholmild'), 'alcohol');
  assert.equal(oxidized('CCCO', 'alcoholmild'), 'propanal'); // figure 10.19, PCC
  assert.equal(oxidized('CCCO', 'alcoholstrong'), 'acide propanoïque'); // figure 10.18, Jones
  for (const r of BOTH) {
    assert.equal(oxidized('CCCCC(C)O', r), 'hexan-2-one', r);
    assert.equal(oxidized('OC1CCCCC1', r), 'cyclohexanone', r);
    // Figure 10.17: no H on the carbon of the OH, no oxidation. Methanol is neither primary nor secondary (10.1.2).
    assert.equal(oxidized('CC(C)(C)O', r), null, r);
    assert.equal(oxidized('CO', r), null, r);
  }
});

test('a series of oxidations: Produit, Réactifs and Substrat; the oxidant takes turns, written as the summary has it (p. 491)', () => {
  const oxidants = {
    alcoholmild: ['CH₃SOCH₃, ClCOCOCl, Et₃N, CH₂Cl₂, −60 °C', 'PCC, CH₂Cl₂'],
    alcoholstrong: ['CrO₃, H₂SO₄, acétone', 'KMnO₄ conc., H₃O⁺, Δ', 'K₂Cr₂O₇, H₂SO₄, H₂O'],
  };
  for (const r of BOTH) {
    assert.deepEqual(stylesOf(r), ['progressive', 'product', 'reagents', 'substrate']);
    assert.ok(LEVELS.includes(`${r}-substrate`), r);
    const items = [1, 2, 3].flatMap((s) => series(`${r}-progressive`, s).items);
    for (const i of items) assert.deepEqual(checkMechanism(i.answer.doc, i.answer), [], i.alkene);
    assert.deepEqual([...new Set(items.map((i) => i.reagent))].sort(), /** @type {Record<string, string[]>} */ (oxidants)[r]);
  }
});

test('Produit: at most one item in three from a secondary, whose ketone both oxidants give; the others where the oxidant decides (CLAUDE.md, a style that exercises a choice)', () => {
  for (const r of BOTH) for (const seed of [1, 2, 3]) {
    const items = series(`${r}-product`, seed).items;
    const same = items.filter((i) => oxidized(i.substrate, 'alcoholmild') === oxidized(i.substrate, 'alcoholstrong'));
    assert.ok(same.length <= Math.ceil(items.length / 3), `${r} ${seed}: ${same.map((i) => i.alkene)}`);
  }
});

test('Réactifs: the other oxidation and the other reactions of the alcohols as decoys, each saying what it would give', () => {
  for (const r of BOTH) {
    const items = [1, 2, 3].flatMap((s) => series(`${r}-reagents`, s).items);
    for (const i of items) {
      assert.ok((i.choices?.length ?? 0) >= 3, i.alkene);
      for (const c of i.choices ?? []) assert.equal(answerReagents(i, c.reaction).verdict, c.reaction === r ? 'right' : 'wrong', `${i.alkene} : ${c.text}`);
    }
  }
  // On a primary, the other oxidant names the other product: PCC the aldehyde, Jones the acid.
  const mild = [1, 2, 3].flatMap((s) => series('alcoholmild-reagents', s).items).find((i) => i.choices?.some((c) => c.reaction === 'alcoholstrong'));
  assert.ok(mild, 'a primary with Jones among its choices');
  assert.match(answerReagents(mild, 'alcoholstrong').lines[0], /^Avec ces conditions, on obtiendrait : acide \S+oïque\.$/);
  // Concentrated H₂SO₄, heated, dehydrates every alcohol, as the teacher's table has it (Compétition SN/E des
  // Alcools): an E2 on a primary, an E1 on a secondary. One button, which names the alkene on both.
  const conc = BOTH.flatMap((r) => [1, 2, 3, 4, 5, 6].flatMap((s) => series(`${r}-reagents`, s).items));
  for (const cation of ['primary', 'secondary']) {
    const i = conc.find((x) => x.cation === cation && x.choices?.some((c) => c.text === 'H₂SO₄ conc., Δ'));
    assert.ok(i, `a ${cation} with H₂SO₄ conc. among its choices`);
    const c = /** @type {any} */ (i.choices?.find((x) => x.text === 'H₂SO₄ conc., Δ'));
    assert.match(answerReagents(i, c.reaction).lines[0], /^Avec ces conditions, on obtiendrait : .*ène\.$/, `${cation} ${i.alkene}`);
  }
});

test('Réactifs names what the student starts from, an alcohol too; Substrat names no family, the answer', () => {
  const P = fr.mechanism.prompts;
  assert.equal(P.reagents('alcohol'), 'Choisissez les conditions qui transforment cet alcool en ce produit.');
  assert.equal(P.reagents('alkene'), 'Choisissez les conditions qui transforment cet alcène en ce produit.');
  for (const level of LEVELS) {
    const [r, style] = level.split('-');
    if (style === 'reagents') assert.doesNotMatch(P.reagents(familyOf(r)), /undefined/, level);
  }
  // Reported 2026-12-01: « Dessinez l’alcyne de départ » before Na(s), NH₃(l) gave the answer away.
  assert.equal(P.substrate, 'Dessinez la molécule de départ avant la flèche de réaction.');
});

test('the solution: C–OH becomes C=O, a tertiary has no H to lose; Substrat names the alcohol', () => {
  const product = series('alcoholstrong-product', 1).items[0];
  const steps = solution(product).steps;
  assert.ok(steps.some((s) => s.includes(product.product)) && steps.some((s) => s.includes('tertiaire')), steps.join('\n'));
  const substrate = series('alcoholmild-substrate', 1).items[0];
  assert.ok(solution(substrate).steps.some((s) => s.includes(substrate.alkene)), solution(substrate).steps.join('\n'));
});
