import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { builder } from '../src/templates.js';
import { atomsOf, checkMechanism } from '../src/mechanism/check.js';
import { arrowGeometry, formingBond, layout } from '../src/render.js';
import { fromSmiles, toGraph } from '../src/naming/graph.js';
import { nameOf } from '../src/naming/namer.js';
import { fr } from '../src/i18n/fr.js';
import { NET, familyOf, outcome, substitution } from '../src/mechanism/reactions.js';
import { answerMechanism, solution } from '../src/mechanism/exercise.js';
import { series } from '../src/mechanism/generate.js';

/** An alkane written in SMILES as a drawing, its atoms one bond apart (where they are does not matter here). @param {string} smiles */
function alkane(smiles) {
  const g = fromSmiles(smiles);
  const d = M.emptyDoc();
  const ids = g.atoms.map((a, i) => M.addAtom(d, { element: a.el, x: 40 * i, y: 40 * (i % 2) }).id);
  for (const b of g.bonds) M.addBond(d, ids[b.a], ids[b.b], /** @type {1 | 2 | 3} */ (b.order));
  return d;
}
/** The monohalogenation products of an alkane, by name, each with its share in %, the major first. @param {string} smiles @param {string} x */
function shares(smiles, x) {
  const out = substitution(alkane(smiles), x);
  return out && out.map((p) => `${nameOf(toGraph(p.doc)).name} ${Math.round(100 * p.share)}`);
}
/** The major product’s name. @param {string} smiles @param {string} x */
const major = (smiles, x) => { const out = substitution(alkane(smiles), x); return out && nameOf(toGraph(out[0].doc)).name; };

test('radical halogenation: an alkane’s own reaction, under its own heading', () => {
  assert.equal(familyOf('alkanehalogenation'), 'alkane');
  // Each reaction to its own family: none of an alkene’s on an alkane, and the other way round.
  for (const r of Object.keys(NET)) if (r !== 'alkanehalogenation') assert.equal(outcome(alkane('CC(C)C'), r), null, r);
  for (const s of ['C=CC', 'C#CC', 'CCBr', 'CCO']) assert.equal(substitution(alkane(s), 'Cl'), null, s);
});

test('chlorination: each kind of H counts, by its number × how fast its radical forms (table 6.3, example 6.2)', () => {
  // Figure 6.14: 9 primary H × 1.0 against 1 tertiary H × 5.0.
  assert.deepEqual(shares('CC(C)C', 'Cl'), ['1-chloro-2-méthylpropane 64', '2-chloro-2-méthylpropane 36']);
  const [primary, tertiary] = /** @type {NonNullable<ReturnType<typeof substitution>>} */ (substitution(alkane('CC(C)C'), 'Cl'));
  assert.deepEqual([primary.hs, primary.cation, tertiary.hs, tertiary.cation], [9, 'primary', 1, 'tertiary']);
  // Figure 6.6: 6 primary H × 1.0 against 2 secondary H × 3.8 (exercise 6.12).
  assert.deepEqual(shares('CCC', 'Cl'), ['2-chloropropane 56', '1-chloropropane 44']);
  // Figure 6.7: all the H of a bare ring are equivalent, one product.
  assert.deepEqual(shares('C1CCCC1', 'Cl'), ['chlorocyclopentane 100']);
  // Pentane: C2 and C4 give the same product, their H add up.
  assert.deepEqual(shares('CCCCC', 'Cl'), ['2-chloropentane 53', '3-chloropentane 26', '1-chloropentane 21']);
  // Two shares alike: the textbook would not decide (C2 and C3 of methylcyclohexane, 4 H × 3.8 each).
  assert.equal(substitution(alkane('CC1CCCCC1'), 'Cl'), null);
});

test('bromination: the most stable radical’s product alone, whatever the number of H (figure 6.15)', () => {
  // The minor ones are left at 0: the textbook gives no rates for Br.
  assert.deepEqual(substitution(alkane('CC(C)C'), 'Br')?.map((p) => p.share), [1, 0]);
  assert.equal(major('CC(C)C', 'Br'), '2-bromo-2-méthylpropane');
  assert.equal(major('CC1CCCCC1', 'Br'), '1-bromo-1-méthylcyclohexane');
  assert.equal(major('CCC', 'Br'), '2-bromopropane');
  // Two different secondary radicals (C2, C3 of pentane): two products, the textbook would not decide.
  assert.equal(substitution(alkane('CCCCC'), 'Br'), null);
  // The table’s outcome is the major product, X where an H was.
  const out = /** @type {M.Doc} */ (outcome(alkane('CC(C)C'), 'alkanehalogenation', 'Br'));
  assert.equal(nameOf(toGraph(out)).name, '2-bromo-2-méthylpropane');
});

/**
 * The monochlorination of propane as figure 6.13 draws it toward its major product, 2-chloropropane, on three lines
 * of half arrows (figures 6.9 and 6.10). Amorçage: Cl–Cl, hν ou Δ, → 2 Cl•. Propagation, étape 1: propane, the H of
 * its CH₂ drawn, + Cl• → the secondary radical + H–Cl. Propagation, étape 2: the radical + Cl–Cl → 2-chloropropane +
 * Cl•. A new bond takes an electron from each side: two half arrows to it, between its two atoms.
 */
function figure() {
  const b = builder();
  // Amorçage.
  const a1 = b.atom('Cl', 0, 0, 0, 3), a2 = b.atom('Cl', 40, 0, 0, 3);
  const clcl = b.bond(a1, a2);
  b.step(80, 160, 'hν ou Δ');
  b.text(190, 0, '2');
  b.atom('Cl', 215, 0, 0, 3, 1);
  // Propagation, étape 1: the H of the CH₂, drawn above it.
  const c = [b.atom('C', 0, 170), b.atom('C', 34.64, 150), b.atom('C', 69.28, 170)];
  b.bond(c[0], c[1]); b.bond(c[1], c[2]);
  const h = b.atom('H', 34.64, 110);
  const ch = b.bond(c[1], h);
  b.plus(110, 160);
  const cl = b.atom('Cl', 150, 160, 0, 3, 1);
  b.step(190, 260, '', '', 160);
  const k = [b.atom('C', 300, 170), b.atom('C', 334.64, 150, 0, 0, 1), b.atom('C', 369.28, 170)];
  b.bond(k[0], k[1]); b.bond(k[1], k[2]);
  b.plus(410, 160);
  b.bond(b.atom('H', 450, 160), b.atom('Cl', 490, 160, 0, 3));
  // Propagation, étape 2: Cl–Cl on the radical's carbon, where the H was.
  const r = [b.atom('C', 0, 330), b.atom('C', 34.64, 310, 0, 0, 1), b.atom('C', 69.28, 330)];
  b.bond(r[0], r[1]); b.bond(r[1], r[2]);
  b.plus(110, 320);
  const near = b.atom('Cl', 150, 320, 0, 3), far = b.atom('Cl', 190, 320, 0, 3);
  const clcl3 = b.bond(near, far);
  b.step(230, 300, '', '', 320);
  const p = [b.atom('C', 340, 330), b.atom('C', 374.64, 310), b.atom('C', 409.28, 330)];
  b.bond(p[0], p[1]); b.bond(p[1], p[2]);
  b.bond(p[1], b.atom('Cl', 374.64, 270, 0, 3));
  b.plus(450, 320);
  b.atom('Cl', 490, 320, 0, 3, 1);
  // Eight half arrows.
  b.arrow({ bond: clcl }, { atom: a1.id }, 1, 1);
  b.arrow({ bond: clcl }, { atom: a2.id }, -1, 1);
  b.arrow({ mark: cl.rad[0] }, { between: [cl.id, h.id] }, 1, 1);
  b.arrow({ bond: ch }, { between: [cl.id, h.id] }, -1, 1);
  b.arrow({ bond: ch }, { atom: c[1].id }, 1, 1);
  b.arrow({ mark: r[1].rad[0] }, { between: [r[1].id, near.id] }, 1, 1);
  b.arrow({ bond: clcl3 }, { between: [r[1].id, near.id] }, -1, 1);
  b.arrow({ bond: clcl3 }, { atom: far.id }, 1, 1);
  const doc = b.done();
  const roles = ['homolysis', 'homolysis', 'radical', 'half', 'homolysis', 'radical', 'half', 'homolysis'];
  return {
    doc, roles: Object.fromEntries(doc.curvedArrows.map((a, i) => [a.id, roles[i]])),
    titles: ['Amorçage', 'Propagation, étape 1', 'Propagation, étape 2'],
    ids: { c, h, k, r },
  };
}
const answer = figure();
const at = (/** @type {import('../src/mechanism/check.js').Finding} */ x) => `${x.code}${x.role ? `:${x.role}` : ''}@${x.step}`;
/** The item a series would make of it, in one style. @param {import('../src/mechanism/generate.js').Style} style @param {import('../src/mechanism/check.js').Mechanism} ans @param {string} x */
const item = (style, ans, x = 'Cl', smiles = 'CCC') => /** @type {import('../src/mechanism/generate.js').Item} */ ({
  reaction: 'alkanehalogenation', style, x, substrate: alkane(smiles), answer: ans, steps: style === 'product' ? [] : [1, 2, 3],
  alkene: '', reagent: '', product: '', cation: 'secondary', given: ans.doc,
});
/** What the exercise says of the figure changed by f. @param {(d: M.Doc) => void} f */
const said = (f) => { const d = structuredClone(answer.doc); f(d); return answerMechanism(item('complete', answer), d).lines[0]; };

test('figure 6.13 checks as drawn, each half arrow said by what it does', () => {
  assert.deepEqual(checkMechanism(answer.doc, answer), []);
  const without = (/** @type {number} */ k) => (/** @type {M.Doc} */ d) => { d.curvedArrows.splice(k, 1); };
  assert.equal(said(without(0)), 'Amorçage : Il manque la demi-flèche de la liaison Cl–Cl vers le chlore : une liaison qui se rompt en deux radicaux laisse un électron à chaque atome.');
  assert.equal(said(without(2)), 'Propagation, étape 1 : Il manque la demi-flèche de l’électron célibataire de Cl• vers la liaison qu’il forme.');
  assert.equal(said(without(3)), 'Propagation, étape 1 : Il manque la demi-flèche d’un électron de la liaison C–H vers la liaison en formation : chaque liaison nouvelle reçoit un électron de chaque côté.');
  assert.equal(said(without(4)), 'Propagation, étape 1 : Il manque la demi-flèche de la liaison H–C vers le carbone : une liaison qui se rompt en deux radicaux laisse un électron à chaque atome.');
  assert.equal(said(without(5)), 'Propagation, étape 2 : Il manque la demi-flèche de l’électron célibataire du radical vers la liaison qu’il forme.');
  // A full arrow where one electron moves.
  assert.equal(said((d) => { d.curvedArrows[6].electrons = 2; }), 'Propagation, étape 2 : Un seul électron se déplace : une demi-flèche (une seule barbe), pas une flèche à pointe complète.');
  // The radical’s electron toward the farther Cl of Cl–Cl.
  assert.equal(said((d) => { d.curvedArrows[5].to = { between: [answer.ids.r[1].id, /** @type {string} */ (M.neighbors(d, d.atoms.find((t) => t.x === 150 && t.y === 320)?.id ?? '')[0])] }; }),
    'Propagation, étape 2 : L’électron célibataire du radical forme une liaison avec le Cl le plus proche de Cl₂.');
  // Cl• drawn twice instead of 2 Cl•.
  assert.equal(said((d) => { d.texts = d.texts.filter((t) => t.text !== '2'); M.addAtom(d, { element: 'Cl', x: 260, y: 0 }); M.addMark(d, /** @type {M.Atom} */ (d.atoms.at(-1)).id, 'radical'); }),
    'Amorçage, produits : Cl• est déjà dessiné : une seule fois, avec son coefficient devant (2 Cl•).');
});

test('each half arrow dropped where the solution draws its end is right: cyclohexane + Br₂ (reported 2026-12-01)', () => {
  // Reported on a series Flèches (then the 2nd, question 1; the series have changed since, SPEC, Réservoirs de
  // substrats): the half arrow of Br–Br, dropped on the end of the radical's above the +, took the far Br and another
  // carbon of the ring, drawn 1.8 away, said wrong. The same drawing, found by its molecule.
  const it = /** @type {any} */ (Array.from({ length: 40 }, (_, k) => series('alkanehalogenation-arrows', k + 1).items).flat().find((i) => `${i.alkene} ${i.x}` === 'cyclohexane Br'));
  assert.ok(it, 'cyclohexane + Br₂ in the first 40 series');
  const L = layout(it.answer.doc);
  // A finger, not a point: on the end, or 4 beside it.
  for (const [dx, dy] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) {
    const d = structuredClone(it.answer.doc);
    const ends = d.curvedArrows.filter((ca) => 'between' in ca.to);
    assert.equal(ends.length, 4);
    for (const ca of ends) {
      const p = /** @type {NonNullable<ReturnType<typeof arrowGeometry>>} */ (arrowGeometry(d, L, ca)).p3;
      ca.to = { between: /** @type {[string, string]} */ (formingBond(d, atomsOf(d, ca.from), { x: p.x + dx, y: p.y + dy })) };
    }
    assert.equal(answerMechanism(it, d).verdict, 'right', `${dx} ${dy}`);
  }
});

test('the radical on another carbon: the rule of the halogen says which H leaves', () => {
  // Propagation, étape 1: the single electron on the CH₃ (the primary radical) rather than the CH₂.
  const moved = (/** @type {M.Doc} */ d) => {
    const [mark] = d.marks.filter((m) => m.atom === answer.ids.k[1].id && m.kind === 'radical');
    mark.atom = answer.ids.k[0].id;
  };
  assert.deepEqual(checkMechanism((() => { const d = structuredClone(answer.doc); moved(d); return d; })(), answer).map(at), ['radicalPosition@3']);
  assert.equal(said(moved), 'Propagation, étape 1, produits : Cl• arrache le H qui mène au produit majoritaire. En chloration, chaque sorte de H compte, selon son nombre × la vitesse de formation de son radical (primaire 1,0 ; secondaire 3,8 ; tertiaire 5,0).');
  const ans = { ...answer, doc: answer.doc };
  assert.equal(answerMechanism(item('complete', ans, 'Br'), (() => { const d = structuredClone(answer.doc); moved(d); return d; })()).lines[0].split(' : ').slice(1).join(' : '),
    'Br• arrache le H qui donne le radical le plus stable (tertiaire > secondaire > primaire) : la bromation est très régiosélective.');
});

/**
 * The Produit style: the alkane + X–X, hν ou Δ over the arrow, → the major product + H–X, H–X optional (figure 6.4).
 * @param {string} smiles the alkane @param {string} x @param {string} made the product, in SMILES
 */
function product(smiles, x, made) {
  const b = builder();
  const place = (/** @type {string} */ s, /** @type {number} */ x0) => {
    const g = fromSmiles(s);
    const ids = g.atoms.map((t, i) => b.atom(t.el, x0 + 40 * i, 20 * (i % 2)));
    for (const bd of g.bonds) b.bond(ids[bd.a], ids[bd.b]);
    return x0 + 40 * g.atoms.length;
  };
  const end = place(smiles, 0);
  b.plus(end + 20);
  b.bond(b.atom(x, end + 60, 0, 0, 3), b.atom(x, end + 100, 0, 0, 3));
  b.step(end + 140, end + 220, 'hν ou Δ');
  const after = place(made, end + 260);
  b.plus(after + 20);
  const hx = [b.atom('H', after + 60, 0), b.atom(x, after + 100, 0, 0, 3)];
  b.bond(hx[0], hx[1]);
  return { doc: b.done(), roles: {}, optional: hx.map((t) => t.id) };
}
/** The Produit drawing with its product replaced by another, H–X kept or not. @param {ReturnType<typeof product>} ans @param {string} smiles @param {boolean} hx */
function instead(ans, smiles, hx) {
  const d = structuredClone(ans.doc);
  const arrow = d.reactionArrows[0];
  for (const t of d.atoms.filter((u) => u.x > arrow.x2 && (!hx || !ans.optional.includes(u.id)))) M.removeAtom(d, t.id);
  const g = fromSmiles(smiles);
  const ids = g.atoms.map((t, i) => M.addAtom(d, { element: t.el, x: arrow.x2 + 40 + 40 * i, y: 100 + 20 * (i % 2) }).id);
  for (const bd of g.bonds) M.addBond(d, ids[bd.a], ids[bd.b]);
  return d;
}

test('Produit: the major product, H–X beside it or not; a minor one said by the halogen’s rule', () => {
  const cl = product('CC(C)C', 'Cl', 'ClCC(C)C');
  assert.deepEqual(checkMechanism(cl.doc, cl), []);
  // H–Cl left out: the organic product is enough.
  assert.deepEqual(checkMechanism(instead(cl, 'ClCC(C)C', false), cl), []);
  const say = (/** @type {ReturnType<typeof product>} */ ans, /** @type {string} */ s, x = 'Cl') => answerMechanism(item('product', ans, x, 'CC(C)C'), instead(ans, s, true)).lines[0].replace(/^Produit : /, '');
  assert.equal(say(cl, 'CC(C)(C)Cl'), 'Votre produit : 2-chloro-2-méthylpropane (36 %). C’est un produit minoritaire : en chloration, chaque sorte de H compte, selon son nombre × la vitesse de formation de son radical (primaire 1,0 ; secondaire 3,8 ; tertiaire 5,0). Le produit majoritaire : 1-chloro-2-méthylpropane (64 %).');
  const br = product('CC(C)C', 'Br', 'CC(C)(C)Br');
  assert.deepEqual(checkMechanism(instead(br, 'CC(C)(C)Br', false), br), []);
  assert.equal(say(br, 'BrCC(C)C', 'Br'), 'Votre produit : 1-bromo-2-méthylpropane. C’est un produit minoritaire : la bromation est très régiosélective. Br• arrache presque seulement le H qui donne le radical le plus stable (tertiaire > secondaire > primaire), peu importe le nombre de H.');
  // Not a monohalogenation product of this alkane: its skeleton changed.
  assert.equal(say(br, 'CCCCBr', 'Br'), 'Votre produit : 1-bromobutane. Un Br remplace un H de l’alcane : le squelette ne change pas.');
});

test('the messages an alkane reuses read right', () => {
  const F = /** @type {Record<string, any>} */ (fr.mechanism.findings);
  assert.equal(F.missingArrow.radical({ source: fr.mechanism.kinds.radical }), 'Il manque la demi-flèche de l’électron célibataire du radical vers la liaison qu’il forme.');
  assert.equal(F.missingArrow.radical({ source: '' }), 'Il manque la demi-flèche de l’électron célibataire de ce radical vers la liaison qu’il forme.');
});

const items = [1, 2, 3].flatMap((s) => series('alkanehalogenation-progressive', s).items);

test('each generated halogenation passes its own check: three lines toward the major product, or the product alone', () => {
  for (const item of items) {
    const { answer, x, alkene } = item;
    assert.deepEqual(checkMechanism(answer.doc, answer), [], alkene);
    assert.equal(item.reagent, `${x}₂ (hν ou Δ)`);
    // The major product of the table, X where the H was.
    assert.equal(item.product, nameOf(toGraph(/** @type {M.Doc} */ (outcome(item.substrate, 'alkanehalogenation', x)))).name, alkene);
    if (item.style === 'product') {
      assert.deepEqual(answer.doc.reactionArrows.map((r) => r.above), ['hν ou Δ'], alkene);
      // H–X beside the product, drawn and optional.
      assert.equal(answer.optional?.length, 2, alkene);
      const d = structuredClone(answer.doc);
      for (const id of /** @type {string[]} */ (answer.optional)) M.removeAtom(d, id);
      assert.deepEqual(checkMechanism(d, answer), [], alkene);
      continue;
    }
    assert.deepEqual(Object.values(answer.roles), ['homolysis', 'homolysis', 'radical', 'half', 'homolysis', 'radical', 'half', 'homolysis'], alkene);
    assert.ok(answer.doc.curvedArrows.every((c) => c.electrons === 1), alkene);
    assert.deepEqual(M.regions(answer.doc).line, [0, 0, 1, 1, 2, 2], alkene);
    assert.deepEqual(answer.titles, ['Amorçage', 'Propagation, étape 1', 'Propagation, étape 2']);
    assert.equal(M.regions(answer.doc).arrows[0].above, 'hν ou Δ');
  }
  // Cl₂ and Br₂ take turns.
  for (const s of [1, 2, 3]) assert.deepEqual(series('alkanehalogenation-progressive', s).items.map((i) => i.x).filter((x, i, all) => i && x === all[i - 1]), [], String(s));
  assert.deepEqual(series('alkanehalogenation-product', 5).items.map((i) => i.alkene), series('alkanehalogenation-product', 5).items.map((i) => i.alkene));
  // A Produit item has a choice to make: an alkane with more than one product (not cyclohexane, figure 6.7).
  for (const s of [1, 2, 3, 4, 5]) for (const it of series('alkanehalogenation-product', s).items) assert.ok((substitution(it.substrate, it.x)?.length ?? 0) > 1, `${s} ${it.alkene}`);
  // Its own Progressif: the other styles show the carbon chosen, the major product is found in four Produit items.
  assert.deepEqual(series('alkanehalogenation-progressive', 7).items.map((i) => i.style), ['arrows', 'arrows', 'structures', 'structures', 'complete', 'complete', 'product', 'product', 'product', 'product']);
});

test('halogenation items are drawn as the app draws them: bonds of 40, nothing on top of anything', () => {
  for (const { answer: { doc }, alkene } of items) {
    const at = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(doc, id));
    for (const b of doc.bonds) assert.ok(Math.abs(Math.hypot(at(b.a).x - at(b.b).x, at(b.a).y - at(b.b).y) - 40) < 0.5, alkene);
    for (const [i, p] of doc.atoms.entries()) for (const q of doc.atoms.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 30, alkene);
  }
});

test('each style of the halogenation asks what it should', () => {
  for (const item of items) {
    const [first] = checkMechanism(item.given, item.answer, item.steps);
    assert.equal(at(first), { arrows: 'missingArrow:homolysis@1', structures: 'missingSpecies@1', complete: 'missingArrow:homolysis@1', product: 'missingSpecies@1' }[item.style], `${item.style} ${item.alkene}`);
  }
});

test('the solution: the three steps, then why this product is the major one, by the halogen’s rule (example 6.2)', () => {
  const made = (/** @type {string} */ smiles, /** @type {string} */ x, /** @type {any} */ style) => solution(/** @type {any} */ ({
    reaction: 'alkanehalogenation', style, x, substrate: alkane(smiles), cation: 'primary',
    product: major(smiles, x), answer: { doc: M.emptyDoc(), roles: {} },
  })).steps;
  assert.deepEqual(made('CC(C)C', 'Cl', 'product'), [
    'Un Cl remplace un H de l’alcane (substitution radicalaire) ; il se forme aussi H–Cl. Produit majoritaire : 1-chloro-2-méthylpropane.',
    'En chloration, chaque sorte de H compte, selon son nombre × la vitesse de formation de son radical (primaire 1,0 ; secondaire 3,8 ; tertiaire 5,0) : 9 H primaires × 1,0 = 9,0 ; 1 H tertiaire × 5,0 = 5,0 ; total 14,0. 1-chloro-2-méthylpropane : 64 % ; 2-chloro-2-méthylpropane : 36 %.',
  ]);
  assert.deepEqual(made('CC(C)C', 'Br', 'product')[1], 'La bromation est très régiosélective : Br• arrache presque seulement le H qui donne le radical le plus stable (tertiaire > secondaire > primaire), peu importe le nombre de H (99 % pour le 2-méthylpropane, figure 6.15).');
  assert.deepEqual(made('C1CCCC1', 'Cl', 'product')[1], 'Tous les H de l’alcane sont équivalents : un seul produit.');
  const steps = made('CCC', 'Cl', 'arrows');
  assert.equal(steps.length, 4);
  assert.equal(steps[0], 'Amorçage : la lumière (hν) ou la chaleur (Δ) rompt la liaison Cl–Cl ; chaque Cl en garde un électron : deux radicaux Cl• (rupture homolytique).');
  assert.match(steps[2], /Produit majoritaire : 2-chloropropane\. La terminaison, deux radicaux qui se combinent, arrête la chaîne\.$/);
});
