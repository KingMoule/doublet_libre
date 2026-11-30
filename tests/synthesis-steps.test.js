import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { fromSmiles, toGraph } from '../src/naming/graph.js';
import { label } from '../src/mechanism/check.js';
import { NET, familyOf } from '../src/mechanism/reactions.js';
import { REACTIONS } from '../src/mechanism/generate.js';
import { series as namingSeries } from '../src/naming/generate.js';
import { STEPS, apply, kindOf, route } from '../src/synthesis/steps.js';

// Phase 30: the engine of the syntheses (SPEC, Voies de synthèse et casse-têtes): steps to chain, what each makes.

/** A molecule written in SMILES as a drawing, its atoms one bond apart. @param {string} smiles */
function drawn(smiles) {
  const g = fromSmiles(smiles);
  const d = M.emptyDoc();
  const ids = g.atoms.map((a, i) => M.addAtom(d, { element: a.el, x: 40 * i, y: 40 * (i % 2) }).id);
  for (const b of g.bonds) M.addBond(d, ids[b.a], ids[b.b], /** @type {1 | 2 | 3} */ (b.order));
  return d;
}
/** A step by its conditions, as a title writes them. @param {string} text */
const step = (text) => { const s = STEPS.find((t) => t.text === text); assert.ok(s, `no step « ${text} » among: ${STEPS.map((t) => t.text).join(' | ')}`); return s; };
/** What a step makes of a molecule, by name, sorted; null when it does not apply. @param {M.Doc} d @param {string} text */
const made = (d, text) => apply(d, step(text))?.map((m) => label(toGraph(m))).sort() ?? null;
/** A chain of steps from a molecule: the name of what each gives. @param {string} smiles @param {string[]} texts */
function chain(smiles, texts) {
  let d = drawn(smiles);
  return texts.map((text) => { const out = apply(d, step(text)); assert.ok(out?.length === 1, `${text} on ${label(toGraph(d))}`); [d] = /** @type {M.Doc[]} */ (out); return label(toGraph(d)); });
}

test('the table of steps: every reaction with written conditions, each conditions once; the acetylide ion and what it attacks', () => {
  assert.equal(new Set(STEPS.map((s) => s.text)).size, STEPS.length);
  const used = new Set(STEPS.flatMap((s) => s.ways.map((w) => w.reaction)));
  // The Voie has no conditions of its own; the two elongations are the ion's steps. Benzene's substitutions are
  // mechanisms only (SPEC, Composés aromatiques).
  for (const r of REACTIONS) if (r !== 'competition') assert.equal(used.has(r), familyOf(r) !== 'aromatic', r);
  assert.ok(used.has('acetylide'));
  // HBr: on an alkene, and on an alcohol by either path, the molecule deciding.
  assert.deepEqual(step('HBr').ways.map((w) => w.reaction).sort(), ['alcoholsn1', 'alcoholsn2', 'hx']);
  assert.deepEqual(made(drawn('CC=C'), 'HBr'), ['2-bromopropane']);
  assert.deepEqual(made(drawn('CCCO'), 'HBr'), ['1-bromopropane']);
  assert.deepEqual(made(drawn('CC(C)(C)O'), 'HBr'), ['2-bromo-2-méthylpropane']);
  assert.equal(made(drawn('CCC'), 'HBr'), null);
  for (const r of REACTIONS) assert.ok(r in NET, r);
});

test('HCl and HI add to an alkene as HBr does (Markovnikov, figure 7.6), as well as acting on an alcohol', () => {
  // Reported 2026-11-30: HCl and HI, in the menu for the alcohols, did nothing to an alkene.
  assert.deepEqual(made(drawn('CC=C'), 'HCl'), ['2-chloropropane']);
  assert.deepEqual(made(drawn('CC=C'), 'HI'), ['2-iodopropane']);
  assert.deepEqual(made(drawn('CC(C)=C'), 'HCl'), ['2-chloro-2-méthylpropane']);
  // An alcohol still: 2-méthylpropan-2-ol and HCl, SN1.
  assert.deepEqual(made(drawn('CC(C)(C)O'), 'HCl'), ['2-chloro-2-méthylpropane']);
  // Pent-2-ène gives two halides the course does not decide between: no step, as with HBr.
  assert.deepEqual([made(drawn('CCC=CC'), 'HCl'), made(drawn('CCC=CC'), 'HBr')], [null, null]);
});

test('Cl₂ adds to an alkene as Br₂ does (the vicinal dihalide, 7.4); not to an alkyne (a carbocation, p. 346), nor an alkane', () => {
  assert.deepEqual(made(drawn('CC=C'), 'Cl₂, CH₂Cl₂'), ['1,2-dichloropropane']);
  assert.deepEqual(made(drawn('C1CCCC=C1'), 'Cl₂, CH₂Cl₂'), ['1,2-dichlorocyclohexane']);
  assert.deepEqual([made(drawn('CC#CC'), 'Cl₂, CH₂Cl₂'), made(drawn('CCC'), 'Cl₂, CH₂Cl₂')], [null, null]);
});

test('a step gives a product to go on with: a chlorination only when all the H are alike; a bromination is selective (example 6.2, figure 6.15)', () => {
  // Pentane and Cl₂: 2-chloropentane leads, at 53 %, among three: a mixture, not a step.
  assert.equal(made(drawn('CCCCC'), 'Cl₂, hν ou Δ'), null);
  assert.deepEqual(made(drawn('C1CCCCC1'), 'Cl₂, hν ou Δ'), ['chlorocyclohexane']);
  assert.deepEqual(made(drawn('CC(C)(C)C'), 'Cl₂, hν ou Δ'), ['1-chloro-2,2-diméthylpropane']);
  assert.deepEqual(made(drawn('CC(C)C'), 'Br₂, hν ou Δ'), ['2-bromo-2-méthylpropane']);
  // Éthyne or éthène burnt down to CO₂ and H₂O leaves no molecule to name: no step. Propène keeps its acid.
  assert.equal(made(drawn('C#C'), 'KMnO₄ conc., H₃O⁺, Δ'), null);
  assert.equal(made(drawn('C=C'), 'KMnO₄ conc., H₃O⁺, Δ'), null);
  assert.deepEqual(made(drawn('CC=C'), 'KMnO₄ conc., H₃O⁺, Δ'), ['acide éthanoïque']);
});

test('one KMnO₄, written as the teacher’s aide-mémoire writes it (SPEC): it cuts an alkene or an alkyne, it oxidizes an alcohol', () => {
  assert.equal(STEPS.filter((s) => s.text.startsWith('KMnO₄ conc.')).length, 1);
  assert.deepEqual(made(drawn('CC=CC'), 'KMnO₄ conc., H₃O⁺, Δ'), ['acide éthanoïque']);
  assert.deepEqual(made(drawn('CCC#CCC'), 'KMnO₄ conc., H₃O⁺, Δ'), ['acide propanoïque']);
  assert.deepEqual(made(drawn('CCCO'), 'KMnO₄ conc., H₃O⁺, Δ'), ['acide propanoïque']);
});

test('the teacher’s map: each letter comes out of the engine (SPEC, Carte de l’enseignant)', () => {
  const propyne = drawn('CC#C');
  const [a] = /** @type {M.Doc[]} */ (apply(propyne, step('NaNH₂, NH₃(l)')));
  assert.equal(kindOf(a), 'ion');
  assert.deepEqual(toGraph(a).atoms.map((t) => t.charge).sort(), [-1, 0, 0]);
  const [b] = /** @type {M.Doc[]} */ (apply(a, step('bromométhane')));
  assert.equal(label(toGraph(b)), 'but-2-yne');
  assert.deepEqual(made(b, 'H₂O, H₂SO₄, HgSO₄'), ['butanone']); // C
  assert.deepEqual(made(propyne, 'Br₂ (2 éq.), CH₂Cl₂'), ['1,1,2,2-tétrabromopropane']); // D
  const [e] = /** @type {M.Doc[]} */ (apply(propyne, step('H₂, catalyseur de Lindlar')));
  assert.equal(label(toGraph(e)), 'propène');
  assert.deepEqual(made(e, 'HBr'), ['2-bromopropane']); // F
  assert.deepEqual(made(e, '1) O₃ 2) Zn, H₃O⁺'), ['méthanal', 'éthanal']); // G + H
});

test('the textbook’s syntheses, step by step (exemples 7.4 and 7.5): the chain grows from éthyne, then its function changes', () => {
  // Exemple 7.5, its last steps: the ion, bromoéthane, then the alkyne reduced all the way.
  assert.deepEqual(chain('C#C', ['NaNH₂, NH₃(l)', 'bromoéthane', 'H₂ (excès), Pt']).slice(1), ['but-1-yne', 'butane']);
  // The halide of exemple 7.5, made from éthyne.
  assert.deepEqual(chain('C#C', ['H₂, catalyseur de Lindlar', 'HBr']), ['éthène', 'bromoéthane']);
  // Exemple 7.4 as the textbook writes it: its isobutyl, then Lindlar and the acid hydration (Markovnikov).
  assert.deepEqual(chain('C#C', ['NaNH₂, NH₃(l)', '1-bromo-2-méthylpropane', 'H₂, catalyseur de Lindlar', 'H₂O, H₂SO₄']).slice(1), ['4-méthylpent-1-yne', '4-méthylpent-1-ène', '4-méthylpentan-2-ol']);
  // Its dead end: the alkyne hydrated at once gives the ketone, which reacts with nothing here.
  const [ketone] = /** @type {M.Doc[]} */ (apply(drawn('CCCC#C'), step('H₂O, H₂SO₄, HgSO₄')));
  assert.equal(label(toGraph(ketone)), 'pentan-2-one');
  assert.ok(STEPS.every((s) => apply(ketone, s) === null));
  // An ion grows by an aldehyde too, then H₃O⁺ (p. 351).
  assert.deepEqual(chain('CC#C', ['NaNH₂, NH₃(l)', '1) éthanal 2) H₃O⁺']).slice(1), ['pent-3-yn-2-ol']);
});

test('a molecule with two functions reacts with nothing: each reaction wants its own molecule', () => {
  assert.equal(kindOf(drawn('C=CCO')), null);
  for (const s of ['C=CCO', 'C=CC=C', 'CC(=O)C', 'OCCO', 'C#CCBr']) assert.ok(STEPS.every((t) => apply(drawn(s), t) === null), s);
  assert.deepEqual(['CCC', 'CC=C', 'CC#C', 'CCBr', 'BrCCBr', 'CCO'].map((s) => kindOf(drawn(s))), ['alkane', 'alkene', 'alkyne', 'halide', 'halide', 'alcohol']);
});

test('conditions shared by several reactions never give two answers on one molecule', () => {
  const shared = STEPS.filter((s) => s.ways.length > 1);
  assert.ok(shared.length > 0);
  const docs = ['alkenes', 'haloalkanes', 'simpleAlcohols', 'simpleAlkanes'].flatMap((f) => [1, 2, 3].flatMap((seed) => namingSeries(f, seed, 10).items.map((i) => i.doc)));
  for (const d of docs) for (const s of shared) {
    const outs = s.ways.filter((w) => w.family === kindOf(d)).map((w) => w.make(d)).filter(Boolean);
    assert.ok(outs.length <= 1, `${s.text} on ${label(toGraph(d))}`);
  }
});

test('the shortest route, breadth first (exercise 11 of chapter 10, from propan-1-ol); nothing when there is none', () => {
  const texts = (/** @type {string} */ from, /** @type {string} */ to, max = 4) => route(drawn(from), drawn(to), max)?.map((s) => s.step.text) ?? null;
  assert.deepEqual(texts('CCCO', 'CC=C'), ['H₂SO₄ conc., Δ']);
  assert.equal(texts('CCCO', 'CCC(=O)O')?.length, 1);
  // To propan-2-ol: the alkene first, then Markovnikov.
  assert.deepEqual(texts('CCCO', 'CC(O)C'), ['H₂SO₄ conc., Δ', 'H₂O, H₂SO₄']);
  assert.equal(texts('CCCO', 'CC(Br)C')?.length, 2);
  assert.equal(texts('C#C', 'CCCC')?.length, 3);
  // Too far for the steps allowed, or a skeleton no step makes.
  assert.equal(texts('C#C', 'CCCC', 2), null);
  assert.equal(texts('CCCO', 'CC(C)(C)C'), null);
  const t0 = Date.now();
  route(drawn('C#C'), drawn('CC(C)(C)CC(C)(C)C'), 4);
  assert.ok(Date.now() - t0 < 5000, `a whole search in ${Date.now() - t0} ms`);
});
