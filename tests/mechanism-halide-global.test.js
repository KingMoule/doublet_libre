import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { checkMechanism } from '../src/mechanism/check.js';
import { fromSmiles, toGraph } from '../src/naming/graph.js';
import { nameOf } from '../src/naming/namer.js';
import { angleOf, sub } from '../src/geometry.js';
import { familyOf, outcome } from '../src/mechanism/reactions.js';
import { answerReagents } from '../src/mechanism/exercise.js';
import { LEVELS, series, stylesOf } from '../src/mechanism/generate.js';

/** A molecule written in SMILES as a drawing, its atoms one bond apart (where they are does not matter here). @param {string} smiles */
function drawn(smiles) {
  const g = fromSmiles(smiles);
  const d = M.emptyDoc();
  const ids = g.atoms.map((a, i) => M.addAtom(d, { element: a.el, x: 40 * i, y: 40 * (i % 2) }).id);
  for (const b of g.bonds) M.addBond(d, ids[b.a], ids[b.b], /** @type {1 | 2 | 3} */ (b.order));
  return d;
}
/** The alkyne's name, or null. @param {string} smiles */
const made = (smiles) => { const out = outcome(drawn(smiles), 'dehydrohalogenation'); return out && nameOf(toGraph(out)).name; };

test('a double dehydrohalogenation gives the alkyne, the triple bond inside the chain for a geminal dihalide (figure 9.29, exercise 9.30)', () => {
  assert.equal(familyOf('dehydrohalogenation'), 'halide');
  assert.equal(made('CCC(Cl)CCl'), 'but-1-yne'); // exercise 9.30 a, vicinal
  assert.equal(made('CC(Br)(Br)CC'), 'but-2-yne'); // exercise 9.30 b, geminal: the CH₂ rather than the CH₃
  assert.equal(made('CC(C)(C)C(Br)(Br)C'), '3,3-diméthylbut-1-yne'); // only the CH₃ has two H
  // 3,3-dibromohexane: hex-2-yne or hex-3-yne, the textbook would not decide.
  assert.equal(made('CCC(Br)(Br)CCC'), null);
  for (const s of ['CCBr', 'BrCC(Br)CBr', 'C=C(Br)CBr', 'CC(Br)C(C)(C)Br']) assert.equal(made(s), null, s);
  // Drawn straight: each carbon of the C≡C in line with its neighbours (its sp carbons).
  const out = /** @type {M.Doc} */ (outcome(drawn('CCC(Br)(Br)CC'), 'dehydrohalogenation'));
  const pi = /** @type {M.Bond} */ (out.bonds.find((b) => b.order === 3));
  for (const [a, b] of [[pi.a, pi.b], [pi.b, pi.a]]) {
    const at = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(out, id));
    const [n] = M.neighbors(out, a).filter((id) => id !== b);
    const turnBy = Math.abs(angleOf(sub(at(n), at(a))) - angleOf(sub(at(a), at(b))));
    assert.ok(Math.min(turnBy, 360 - turnBy) < 1e-6, `${a}`);
  }
});

const items = [1, 2, 3, 4, 5].flatMap((s) => series('dehydrohalogenation-progressive', s).items);

test('a global reaction of the halides: Produit and Réactifs, no Substrat (a geminal and a vicinal give the same alkyne)', () => {
  assert.deepEqual(stylesOf('dehydrohalogenation'), ['progressive', 'product', 'reagents']);
  assert.ok(LEVELS.includes('dehydrohalogenation-reagents') && !LEVELS.includes('dehydrohalogenation-substrate'));
  assert.equal(items.length, 50);
  for (const i of items) {
    assert.deepEqual(checkMechanism(i.answer.doc, i.answer), [], i.alkene);
    assert.match(i.product, /yne$/, i.alkene);
    assert.match(i.alkene, /^\d+,\d+-di(bromo|chloro|iodo)/, i.alkene);
  }
  // Both kinds of dihalide.
  assert.ok(items.some((i) => /^(\d+),\1-/.test(i.alkene)) && items.some((i) => !/^(\d+),\1-/.test(i.alkene)));
  // Réactifs: NaNH₂ among three others of the family, which give nothing on a dihalide.
  const r = /** @type {import('../src/mechanism/generate.js').Item} */ (items.find((i) => i.style === 'reagents'));
  assert.ok((r.choices?.length ?? 0) >= 3 && r.choices?.some((c) => c.reaction === 'dehydrohalogenation'), JSON.stringify(r.choices));
  assert.equal(answerReagents(r, 'dehydrohalogenation').verdict, 'right');
  const other = /** @type {{reaction: string}} */ (r.choices?.find((c) => c.reaction !== 'dehydrohalogenation'));
  assert.equal(answerReagents(r, other.reaction).lines[0], 'Ces conditions ne donneraient pas ce produit.');
});
