import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { builder } from '../src/templates.js';
import { checkMechanism } from '../src/mechanism/check.js';
import { fromSmiles, toGraph } from '../src/naming/graph.js';
import { nameOf } from '../src/naming/namer.js';
import { NET, familyOf, outcome } from '../src/mechanism/reactions.js';
import { answerMechanism, solution } from '../src/mechanism/exercise.js';
import { LEVELS, REACTIONS, series } from '../src/mechanism/generate.js';
import { fr } from '../src/i18n/fr.js';

/** A molecule written in SMILES as a drawing, its atoms one bond apart (where they are does not matter here). @param {string} smiles */
function drawn(smiles) {
  const g = fromSmiles(smiles);
  const d = M.emptyDoc();
  const ids = g.atoms.map((a, i) => M.addAtom(d, { element: a.el, x: 40 * i, y: 40 * (i % 2) }).id);
  for (const b of g.bonds) M.addBond(d, ids[b.a], ids[b.b], /** @type {1 | 2 | 3} */ (b.order));
  return d;
}
/** The product's name, or null. @param {string} smiles @param {string} reaction @param {string} nu */
const made = (smiles, reaction, nu) => { const out = outcome(drawn(smiles), reaction, nu); return out && nameOf(toGraph(out)).name; };

test('SN2 and SN1: a halide’s own reactions, under its own heading (chapter 9)', () => {
  assert.equal(familyOf('sn2'), 'halide');
  assert.equal(familyOf('sn1'), 'halide');
  // None of an alkene’s or an alkane’s reactions on a halide, and the other way round.
  for (const r of Object.keys(NET)) if (familyOf(r) !== 'halide') assert.equal(outcome(drawn('CCBr'), r), null, r);
  // An X on an sp² carbon (p. 408), a fluoride (p. 407), two X, no X at all.
  for (const s of ['C=CBr', 'CCF', 'BrCCBr', 'CC', 'CCO']) for (const r of ['sn2', 'sn1']) assert.equal(outcome(drawn(s), r, 'OH'), null, `${s} ${r}`);
});

test('SN2: the nucleophile in place of X, on a methyl or primary carbon (figure 9.6, tables 9.2 and 9.9; the course’s table)', () => {
  assert.equal(made('CCBr', 'sn2', 'OH'), 'éthanol'); // figure 9.6
  assert.equal(made('CCCI', 'sn2', 'OCH3'), '1-méthoxypropane'); // exercise 9.1 b
  assert.equal(made('CBr', 'sn2', 'OCH2CH3'), 'méthoxyéthane');
  assert.equal(made('CCCBr', 'sn2', 'I'), '1-iodopropane');
  // A secondary: E2 in bold in the course's table (Compétition SN/E), SN2 the minor path; exercise 9.27 had an SN2.
  assert.equal(made('CC(C)Br', 'sn2', 'I'), null);
  assert.equal(made('CCI', 'sn2', 'I'), null); // I⁻ on an iodide: nothing changes
  assert.equal(made('CC(C)(C)Br', 'sn2', 'OH'), null); // tertiary: too crowded (figure 9.10)
});

test('SN1: the solvent in place of X, through a carbocation that does not rearrange (figure 9.11, table 9.9)', () => {
  assert.equal(made('CC(C)(C)Br', 'sn1', 'OH'), '2-méthylpropan-2-ol');
  assert.equal(made('CCC(C)(C)Cl', 'sn1', 'OCH2CH3'), '2-éthoxy-2-méthylbutane'); // exercise 9.13
  assert.equal(made('CC(Br)CC', 'sn1', 'OH'), 'butan-2-ol');
  assert.equal(made('CCBr', 'sn1', 'OH'), null); // primary: its carbocation is too unstable
  assert.equal(made('CC(Br)C(C)(C)C', 'sn1', 'OH'), null); // its C⁺ would take a CH₃ (Complément d’info)
});

/**
 * Figure 9.8 as the course draws it, flat: HO⁻ + bromoéthane, NaOH over the arrow (Na⁺ left out, p. 407), → éthanol
 * + Br⁻. One step: a lone pair of HO⁻ to the carbon bonded to Br, the C–Br bond to Br.
 */
function figure98() {
  const b = builder();
  const o = b.atom('O', 0, 0, -1, 3);
  b.plus(40);
  const me = b.atom('C', 80, 20), ca = b.atom('C', 114.64, 0), br = b.atom('Br', 149.28, 20, 0, 3);
  b.bond(me, ca);
  const cbr = b.bond(ca, br);
  b.step(200, 280, 'NaOH, DMSO');
  const p = [b.atom('O', 320, 0, 0, 2), b.atom('C', 354.64, 20), b.atom('C', 389.28, 0)];
  b.bond(p[0], p[1]); b.bond(p[1], p[2]);
  b.plus(430);
  b.atom('Br', 470, 0, -1, 4);
  b.arrow({ mark: o.lp[0] }, { atom: ca.id });
  b.arrow({ bond: cbr }, { atom: br.id });
  const doc = b.done();
  return { doc, roles: Object.fromEntries(doc.curvedArrows.map((a, i) => [a.id, ['sn2', 'leaving'][i]])), ids: { me, ca } };
}

/**
 * Figure 9.11, flat: 2-bromo-2-méthylpropane → (Étape lente) the carbocation + Br⁻, and water, the solvent → (Étape
 * rapide) the oxonium ion, its two H drawn, + water, the base → (Étape rapide) 2-méthylpropan-2-ol + H₃O⁺. Br⁻ stays
 * beside them, as the templates draw it; past its own step it may be left out.
 */
function figure911() {
  const b = builder();
  /** A tert-butyl group on (x, 0), its fourth bond to the right. @param {number} x @param {number} [charge] */
  const tBu = (x, charge = 0) => {
    const c = b.atom('C', x, 0, charge);
    for (const [dx, dy] of [[0, -40], [-40, 0], [0, 40]]) b.bond(c, b.atom('C', x + dx, dy));
    return c;
  };
  const c0 = tBu(40), br = b.atom('Br', 80, 0, 0, 3);
  const cbr = b.bond(c0, br);
  b.step(120, 190, 'Étape lente');
  const cp = tBu(260, 1);
  b.plus(300); b.atom('Br', 330, 0, -1, 4); b.plus(360);
  const water = b.atom('O', 395, 0, 0, 2);
  b.step(430, 500, 'Étape rapide');
  const c2 = tBu(570), ox = b.atom('O', 610, 0, 1, 1);
  b.bond(c2, ox);
  const h = b.atom('H', 630, -34.64);
  const oh = b.bond(ox, h);
  b.bond(ox, b.atom('H', 630, 34.64));
  b.plus(670);
  const later = b.atom('Br', 700, 0, -1, 4);
  b.plus(730);
  const base = b.atom('O', 765, 0, 0, 2);
  b.step(800, 870, 'Étape rapide');
  const c3 = tBu(940);
  b.bond(c3, b.atom('O', 980, 0, 0, 2));
  b.plus(1020);
  b.atom('O', 1055, 0, 1, 1);
  b.plus(1090);
  const last = b.atom('Br', 1120, 0, -1, 4);
  b.arrow({ bond: cbr }, { atom: br.id });
  b.arrow({ mark: water.lp[0] }, { atom: cp.id });
  b.arrow({ mark: base.lp[0] }, { atom: h.id });
  b.arrow({ bond: oh }, { atom: ox.id });
  const doc = b.done();
  return {
    doc, roles: Object.fromEntries(doc.curvedArrows.map((a, i) => [a.id, ['ionization', 'attack', 'base', 'leaving'][i]])),
    optional: [later.id, last.id], ids: { cp },
  };
}

/** The item a series would make of it. @param {any} ans @param {string} reaction */
const item = (ans, reaction) => /** @type {import('../src/mechanism/generate.js').Item} */ ({
  reaction, style: 'complete', x: 'OH', substrate: ans.doc, answer: ans, steps: ans.doc.reactionArrows.map((/** @type {unknown} */ _, /** @type {number} */ k) => k + 1),
  alkene: '', reagent: '', product: '', cation: 'tertiary', given: ans.doc,
});
/** What the exercise says of the figure changed by f. @param {any} ans @param {string} reaction @param {(d: M.Doc) => void} f */
const said = (ans, reaction, f) => { const d = structuredClone(ans.doc); f(d); return answerMechanism(item(ans, reaction), d).lines[0]; };
const without = (/** @type {number} */ k) => (/** @type {M.Doc} */ d) => { d.curvedArrows.splice(k, 1); };

test('figure 9.8: the SN2 checks as drawn, each arrow said by what it does', () => {
  const sn2 = figure98();
  assert.deepEqual(checkMechanism(sn2.doc, sn2), []);
  assert.equal(said(sn2, 'sn2', without(0)), 'Étape 1 : Il manque la flèche d’un doublet de HO⁻ vers le carbone lié à l’halogène, du côté opposé à l’halogène (SN2).');
  assert.equal(said(sn2, 'sn2', without(1)), 'Étape 1 : Il manque la flèche de la liaison C–Br vers le brome : sans elle, le C aurait cinq liaisons.');
  // HO⁻ toward the CH₃ rather than the carbon bonded to Br.
  assert.equal(said(sn2, 'sn2', (d) => { d.curvedArrows[0].to = { atom: sn2.ids.me.id }; }), 'Étape 1 : HO⁻ attaque le carbone lié à l’halogène, pauvre en électrons (δ+).');
  // An isomer of the product: the O between the two carbons (méthoxyméthane) rather than where Br was.
  assert.equal(said(sn2, 'sn2', (d) => {
    const [o, c1] = d.atoms.filter((t) => t.x >= 320 && t.x < 360);
    const c2 = /** @type {M.Atom} */ (d.atoms.find((t) => t.x > 380 && t.x < 400));
    // Not M.removeBond, which would take the CH₃ left alone away with it.
    d.bonds = d.bonds.filter((b) => b.id !== /** @type {M.Bond} */ (M.bondBetween(d, c1.id, c2.id)).id);
    M.addBond(d, o.id, c2.id);
  }), 'Produit : Votre produit : méthoxyméthane. Le nucléophile prend la place de l’halogène, sur le même carbone : le squelette ne change pas.');
  // Br⁻ left out of the products.
  assert.equal(said(sn2, 'sn2', (d) => { M.removeAtom(d, /** @type {M.Atom} */ (d.atoms.find((t) => t.charge === -1 && t.element === 'Br')).id); }), 'Produit : Il manque Br⁻ parmi les produits.');
});

test('figure 9.11: the SN1 checks as drawn, Br⁻ kept or not past its step; each arrow said by what it does', () => {
  const sn1 = figure911();
  assert.deepEqual(checkMechanism(sn1.doc, sn1), []);
  const spectators = (/** @type {M.Doc} */ d) => { for (const id of sn1.optional) M.removeAtom(d, id); };
  assert.deepEqual(checkMechanism((() => { const d = structuredClone(sn1.doc); spectators(d); return d; })(), sn1), []);
  assert.equal(said(sn1, 'sn1', without(0)), 'Étape 1 : Il manque la flèche de la liaison C–Br vers le brome : la liaison se rompt seule, et l’halogène part avec son doublet (rupture hétérolytique), ce qui laisse un carbocation.');
  assert.equal(said(sn1, 'sn1', without(1)), 'Étape 2 : Il manque la flèche d’un doublet de H₂O vers le carbocation.');
  assert.equal(said(sn1, 'sn1', without(2)), 'Étape 3 : Il manque la flèche d’un doublet de H₂O (la base, le solvant) vers un H de l’ion oxonium.');
  // The carbocation without its +, or with it on a CH₃: said by the bond that left, not by a π bond.
  assert.equal(said(sn1, 'sn1', (d) => { /** @type {M.Atom} */ (M.findAtom(d, sn1.ids.cp.id)).charge = 0; }), 'Après l’étape 1 : Vérifiez les charges : le carbone qui a perdu la liaison C–X porte une charge +.');
  assert.equal(said(sn1, 'sn1', (d) => {
    /** @type {M.Atom} */ (M.findAtom(d, sn1.ids.cp.id)).charge = 0;
    /** @type {M.Atom} */ (M.findAtom(d, M.neighbors(d, sn1.ids.cp.id)[0])).charge = 1;
  }), 'Après l’étape 1 : La charge + est sur le carbone qui portait l’halogène : la liaison C–X est partie avec son doublet.');
});

const SEEDS = [1, 2, 3, 4, 5];
const generated = ['sn2', 'sn1'].flatMap((r) => SEEDS.flatMap((s) => series(`${r}-progressive`, s).items));

test('the halides come after the alkynes, under their own heading, with the styles of a mechanism', () => {
  assert.ok(REACTIONS.indexOf('sn2') > REACTIONS.indexOf('alkyneoxidation'));
  assert.deepEqual(REACTIONS.slice(REACTIONS.indexOf('sn2'), REACTIONS.indexOf('sn2') + 2), ['sn2', 'sn1']);
  assert.equal(fr.mechanism.families.halide, 'Composés halogénés');
  for (const s of ['progressive', 'arrows', 'structures', 'complete', 'product']) assert.ok(LEVELS.includes(`sn2-${s}`) && LEVELS.includes(`sn1-${s}`), s);
});

test('each generated SN2 and SN1 passes its own check, drawn as the app draws: bonds of 40, nothing on top of anything', () => {
  assert.equal(generated.length, 100);
  for (const { answer, alkene } of generated) {
    assert.deepEqual(checkMechanism(answer.doc, answer), [], alkene);
    const at = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(answer.doc, id));
    for (const b of answer.doc.bonds) assert.ok(Math.abs(Math.hypot(at(b.a).x - at(b.b).x, at(b.a).y - at(b.b).y) - 40) < 0.5, alkene);
    for (const [i, p] of answer.doc.atoms.entries()) for (const q of answer.doc.atoms.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 30, alkene);
  }
});

test('SN2: the nucleophile takes turns, on methyl and primary halides, in one step (figure 9.8)', () => {
  const items = SEEDS.flatMap((s) => series('sn2-arrows', s).items);
  assert.deepEqual(new Set(items.map((i) => i.x)), new Set(['OH', 'OCH3', 'I', 'OCH2CH3', 'CN', 'SH', 'NH3']));
  assert.ok(items.every((i) => ['methyl', 'primary'].includes(i.cation)));
  assert.ok(items.every((i) => /^(NaOH \(DMSO\)|CH₃ONa \(DMF\)|NaI \(acétone\)|CH₃CH₂ONa \(DMF\)|NaCN \(DMSO\)|NaSH \(DMF\)|NH₃ \(excès\))$/.test(i.reagent)), items.map((i) => i.reagent).join());
  // NH₃ in two steps, the ammonium ion between them (mechanism-halide-annex.test.js).
  assert.ok(items.every((i) => i.x === 'NH3' || (i.answer.doc.reactionArrows.length === 1 && Object.values(i.answer.roles).join() === 'sn2,leaving')));
  // I⁻ never on an iodide.
  assert.ok(items.every((i) => i.x !== 'I' || !i.substrate.atoms.some((t) => t.element === 'I')));
});

test('SN1: water or an alcohol, the solvent, on secondary and tertiary halides, in three steps (figure 9.11)', () => {
  const items = SEEDS.flatMap((s) => series('sn1-arrows', s).items);
  assert.deepEqual(new Set(items.map((i) => i.reagent)), new Set(['H₂O', 'CH₃OH', 'CH₃CH₂OH']));
  assert.ok(items.every((i) => ['secondary', 'tertiary'].includes(i.cation)));
  for (const i of items) {
    assert.deepEqual(i.answer.doc.reactionArrows.map((r) => r.above), ['Étape lente', 'Étape rapide', 'Étape rapide'], i.alkene);
    assert.deepEqual(Object.values(i.answer.roles), ['ionization', 'attack', 'base', 'leaving'], i.alkene);
    assert.match(i.product, i.reagent === 'H₂O' ? /ol$/ : /oxy/, i.alkene);
  }
});

test('Produit: the reactants and the arrow; the product to draw, X⁻ (and the solvent’s acid) beside it or not', () => {
  for (const r of ['sn2', 'sn1']) {
    const it = series(`${r}-product`, 2).items[0];
    assert.equal(it.given.reactionArrows.length, 1, r);
    assert.deepEqual(checkMechanism(it.answer.doc, it.answer), [], r);
    const bare = structuredClone(it.answer.doc);
    for (const id of it.answer.optional ?? []) M.removeAtom(bare, id);
    assert.ok((it.answer.optional ?? []).length > 0, r);
    assert.deepEqual(checkMechanism(bare, it.answer), [], r);
  }
});

test('the solution says each step, and what a stereocentre would do (figures 9.9 and 9.12)', () => {
  const two = solution(series('sn2-complete', 1).items[0]).steps;
  assert.equal(two.length, 2);
  assert.ok(two[0].includes('SN2') && two[1].includes('inversion'));
  const one = solution(series('sn1-complete', 1).items[0]).steps;
  assert.equal(one.length, 4);
  assert.ok(one[0].includes('carbocation') && one[1].includes('oxonium') && one[2].includes('base') && one[3].includes('racémique'));
});

test('a species named in a message elides and opens its sentence: « d’éthanol », « Éthanol, la base »', () => {
  const it = /** @type {import('../src/mechanism/generate.js').Item} */ (SEEDS.flatMap((s) => series('sn1-arrows', s).items).find((i) => i.reagent === 'CH₃CH₂OH'));
  const base = Object.values(it.answer.roles).indexOf('base');
  const d = structuredClone(it.answer.doc);
  d.curvedArrows.splice(base, 1);
  assert.equal(answerMechanism(it, d).lines[0], 'Étape 3 : Il manque la flèche d’un doublet d’éthanol (la base, le solvant) vers un H de l’ion oxonium.');
  const w = structuredClone(it.answer.doc);
  w.curvedArrows[base].to = { atom: /** @type {M.Atom} */ (w.atoms.find((t) => t.element === 'O' && t.charge === 1)).id };
  assert.match(answerMechanism(it, w).lines[0], /^Étape 3 : Éthanol, la base, arrache un H/);
});

test('an SN2 leaves out a carbon next to a quaternary one (neopentyl): the halides\' and the alcohols\'', () => {
  // The teacher, 2026-12-01 (phase 55): with two methyls on one carbon, 12 % of the halides' SN2 and 16 % of the
  // alcohols' had one, 1-chloro-2,2-diméthylhexane + CH₃ONa, an SN2 next to nothing. E2, SN1 and Grignard keep them.
  const neopentyl = (/** @type {M.Doc} */ d) => {
    const x = /** @type {M.Atom} */ (d.atoms.find((a) => ['Cl', 'Br', 'I', 'O'].includes(a.element)));
    const c = M.neighbors(d, x.id)[0], carbons = (/** @type {string} */ id) => M.neighbors(d, id).filter((n) => M.findAtom(d, n)?.element === 'C');
    return carbons(c).some((n) => carbons(n).length === 4);
  };
  const found = { sn2: [], alcoholsn2: [], e2: [] };
  for (const r of /** @type {const} */ (['sn2', 'alcoholsn2', 'e2'])) for (let s = 1; s <= 40; s++) for (const i of series(`${r}-progressive`, s).items) if (neopentyl(i.substrate)) found[r].push(i.alkene);
  assert.deepEqual([found.sn2, found.alcoholsn2], [[], []]);
  assert.ok(found.e2.length > 0);
});
