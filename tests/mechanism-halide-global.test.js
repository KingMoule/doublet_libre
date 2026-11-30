import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { checkMechanism } from '../src/mechanism/check.js';
import { fromSmiles, sameMolecule, toGraph } from '../src/naming/graph.js';
import { nameOf } from '../src/naming/namer.js';
import { angleOf, sub } from '../src/geometry.js';
import { familyOf, outcome } from '../src/mechanism/reactions.js';
import { answerReagents } from '../src/mechanism/exercise.js';
import { DRAWN, LEVELS, partnerDrawing, series, stylesOf } from '../src/mechanism/generate.js';
import { fr } from '../src/i18n/fr.js';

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
  // No triple bond in a ring: its two sp carbons want their neighbours in line (7.2), which a small ring cannot give.
  for (const s of ['BrC1CCCCC1Br', 'BrC1(Br)CCCCC1', 'BrC1CCCC1Br']) assert.equal(made(s), null, s);
  // Beside a ring, the chain takes it.
  assert.equal(made('BrC(Br)(C)C1CCCCC1'), 'cyclohexyléthyne');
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

const { label } = await import('../src/mechanism/check.js');
/** A Grignard reagent's product, by name (an acid by its own). @param {string} smiles @param {string} e the electrophile */
const grignardOf = (smiles, e) => { const out = outcome(drawn(smiles), 'grignard', e); return out && label(toGraph(out)); };

test('Grignard reagents: R–MgX on each electrophile of table 9.12, then the acid work-up', () => {
  assert.equal(familyOf('grignard'), 'halide');
  assert.equal(grignardOf('CCBr', 'water'), 'éthane'); // figure 9.35: a very strong base, the alkane
  assert.equal(grignardOf('CCBr', 'methanal'), 'propan-1-ol'); // a primary alcohol
  assert.equal(grignardOf('CCBr', 'ethanal'), 'butan-2-ol'); // a secondary alcohol
  assert.equal(grignardOf('CCBr', 'propanone'), '2-méthylbutan-2-ol'); // a tertiary alcohol
  assert.equal(grignardOf('CCBr', 'oxirane'), 'butan-1-ol'); // two carbons more
  assert.equal(grignardOf('CCBr', 'co2'), 'acide propanoïque'); // one carbon more, the acid
  // An ester takes two R–MgX: a tertiary alcohol that carries R twice.
  assert.equal(grignardOf('CCBr', 'acetate'), '3-méthylpentan-3-ol');
  assert.equal(grignardOf('CCBr', 'propanoate'), '3-éthylpentan-3-ol');
  for (const s of ['CC', 'BrCCBr', 'C=CBr']) assert.equal(grignardOf(s, 'methanal'), null, s);
});

const grignards = [1, 2, 3].flatMap((s) => series('grignard-progressive', s).items);

test('a Grignard series: the electrophile takes turns, written in the conditions; Produit and Réactifs', () => {
  assert.deepEqual(stylesOf('grignard'), ['progressive', 'product', 'reagents']);
  assert.equal(grignards.length, 30);
  assert.ok(new Set(grignards.map((i) => i.x)).size >= 6);
  for (const i of grignards) {
    assert.deepEqual(checkMechanism(i.answer.doc, i.answer), [], i.alkene);
    // Diethyl ether as the teacher writes it, Et₂O (SPEC).
    assert.match(i.reagent, /^1\) Mg, Et₂O anhydre 2\) /, i.reagent);
  }
  const r = /** @type {import('../src/mechanism/generate.js').Item} */ (grignards.find((i) => i.style === 'reagents'));
  assert.equal(answerReagents(r, 'grignard').verdict, 'right', r.reagent);
  assert.ok(r.choices?.some((c) => c.reaction === 'grignard' && c.text === r.reagent));
});

test('oxirane and the esters are drawn over the arrow, at 3/4 of a bond, the rest under it; the other electrophiles named (SPEC)', () => {
  // The teacher, 2026-11-30: the students know these molecules by their drawings.
  const under = fr.synthesis.partners.grignard.over[1];
  let drawnOver = 0;
  for (const i of grignards) {
    const doc = i.answer.doc, [r] = doc.reactionArrows;
    if (!DRAWN.includes(/** @type {string} */ (i.x))) { assert.match(r.above, /^1\) Mg, Et₂O anhydre$/, i.x); continue; }
    assert.deepEqual([r.above, r.below], ['', under], i.x);
    // Over the arrow, within its length: the partner, its bonds of 30.
    const over = doc.atoms.filter((t) => t.x > Math.min(r.x1, r.x2) && t.x < Math.max(r.x1, r.x2) && t.y < r.y1);
    const partner = M.extract(doc, new Set(over.map((t) => t.id)));
    assert.ok(over.length && sameMolecule(toGraph(partner), toGraph(/** @type {M.Doc} */ (partnerDrawing(/** @type {string} */ (i.x))))), i.x);
    for (const b of partner.bonds) {
      const [p, q] = [b.a, b.b].map((id) => /** @type {M.Atom} */ (M.findAtom(partner, id)));
      assert.ok(Math.abs(Math.hypot(p.x - q.x, p.y - q.y) - 30) < 0.5, `${i.x}: a bond of ${Math.hypot(p.x - q.x, p.y - q.y)}`);
    }
    drawnOver++;
  }
  assert.ok(drawnOver >= 3, `${drawnOver}`);
});

test('a decoy of the Réactifs style says what its own conditions would give: its nucleophile in the product named', () => {
  // What each SN2 or SN1 reagent puts in place of the halogen, as the product's name says it.
  const says = { NaOH: /ol\.$/, 'H₂O': /ol\.$/, 'CH₃ONa': /méthoxy/, 'CH₃OH': /méthoxy/, 'CH₃CH₂ONa': /(?<!m)éthoxy/, 'CH₃CH₂OH': /(?<!m)éthoxy/, NaI: /iodo/,
    NaCN: /nitrile\.$/, NaSH: /thiol\.$/, 'NH₃ (excès)': /amine\.$/ };
  const decoys = [1, 2, 3, 4, 5].flatMap((seed) => series('grignard-reagents', seed).items).flatMap((item) => (item.choices ?? [])
    .filter((c) => c.reaction === 'sn2' || c.reaction === 'sn1').map((c) => ({ c, line: answerReagents(item, c.reaction).lines[0] })));
  const named = decoys.filter(({ line }) => line.startsWith('Avec ces conditions, on obtiendrait'));
  assert.ok(named.some(({ c }) => c.reaction === 'sn2') && named.some(({ c }) => c.reaction === 'sn1'), decoys.map(({ c, line }) => `${c.text} : ${line}`).join('\n'));
  for (const { c, line } of named) assert.match(line, /** @type {Record<string, RegExp>} */ (says)[c.text.split(',')[0]], `${c.text} : ${line}`);
});
