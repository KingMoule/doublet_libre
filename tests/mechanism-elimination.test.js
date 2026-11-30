import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { builder } from '../src/templates.js';
import { checkMechanism } from '../src/mechanism/check.js';
import { fromSmiles, toGraph } from '../src/naming/graph.js';
import { nameOf } from '../src/naming/namer.js';
import { elimination, familyOf, outcome } from '../src/mechanism/reactions.js';
import { answerMechanism } from '../src/mechanism/exercise.js';

/** A molecule written in SMILES as a drawing, its atoms one bond apart (where they are does not matter here). @param {string} smiles */
function drawn(smiles) {
  const g = fromSmiles(smiles);
  const d = M.emptyDoc();
  const ids = g.atoms.map((a, i) => M.addAtom(d, { element: a.el, x: 40 * i, y: 40 * (i % 2) }).id);
  for (const b of g.bonds) M.addBond(d, ids[b.a], ids[b.b], /** @type {1 | 2 | 3} */ (b.order));
  return d;
}
/** The alkenes of an elimination by name, the major first, or null. @param {string} smiles @param {1 | 2} order */
const alkenes = (smiles, order) => elimination(drawn(smiles), order)?.map((p) => nameOf(toGraph(p.doc)).name) ?? null;

test('E2 and E1: a halide’s, the C=C between the carbon of X and a β carbon, the most substituted alkene first (Zaïtsev)', () => {
  assert.equal(familyOf('e2'), 'halide');
  assert.equal(familyOf('e1'), 'halide');
  assert.deepEqual(alkenes('CC(Br)C(C)C', 2), ['2-méthylbut-2-ène', '3-méthylbut-1-ène']); // figure 9.17
  assert.deepEqual(alkenes('CCC(C)(C)Br', 2), ['2-méthylbut-2-ène', '2-méthylbut-1-ène']); // figure 9.18, NaOCH₂CH₃
  assert.deepEqual(alkenes('CC(C)(Br)C(C)C', 1), ['2,3-diméthylbut-2-ène', '2,3-diméthylbut-1-ène']); // figure 9.24
  assert.equal(nameOf(toGraph(/** @type {M.Doc} */ (outcome(drawn('CC(C)(C)Br'), 'e1')))).name, alkenes('CC(C)(C)Br', 1)?.[0]); // figure 9.23
  // A primary halide heated with a strong base: E2 (the course's table, Compétition SN/E; figure 9.27 has an SN2 at
  // 25 °C); no carbocation for an E1; a methyl halide has no β carbon.
  assert.deepEqual(alkenes('CCCBr', 2), ['propène']);
  assert.equal(alkenes('CCCBr', 1), null);
  assert.equal(alkenes('CBr', 2), null);
  // Two different alkenes as substituted: hex-2-ène and hex-3-ène; and an E1 whose C⁺ would rearrange.
  assert.equal(alkenes('CCC(Br)CCC', 2), null);
  assert.equal(alkenes('CC(Br)C(C)(C)C', 1), null);
});

/**
 * Figure 9.17, flat, with HO⁻ as the base: HO⁻ + 2-bromo-3-méthylbutane, the H of its C3 drawn, Δ, → 2-méthylbut-2-ène
 * + H₂O + Br⁻. One step: a lone pair of HO⁻ to that H, the C–H bond to the C–C bond, the C–Br bond to Br.
 */
function figure917() {
  const b = builder();
  const o = b.atom('O', 0, 0, -1, 3);
  b.plus(40);
  const c = [b.atom('C', 80, 20), b.atom('C', 114.64, 0), b.atom('C', 149.28, 20), b.atom('C', 183.92, 0)];
  b.bond(c[0], c[1]);
  const cc = b.bond(c[1], c[2]);
  const c4 = b.bond(c[2], c[3]);
  const me = b.atom('C', 169.28, 54.64);
  b.bond(c[2], me);
  const br = b.atom('Br', 114.64, -40, 0, 3);
  const cbr = b.bond(c[1], br);
  const h = b.atom('H', 129.28, 54.64);
  const ch = b.bond(c[2], h);
  b.step(230, 300, 'Δ');
  const p = [b.atom('C', 340, 20), b.atom('C', 374.64, 0), b.atom('C', 409.28, 20), b.atom('C', 443.92, 0)];
  b.bond(p[0], p[1]); b.bond(p[1], p[2], 2); b.bond(p[2], p[3]);
  b.bond(p[2], b.atom('C', 409.28, 60));
  b.plus(490);
  b.atom('O', 530, 0, 0, 2);
  b.plus(565);
  b.atom('Br', 600, 0, -1, 4);
  b.arrow({ mark: o.lp[0] }, { atom: h.id });
  b.arrow({ bond: ch }, { bond: cc });
  b.arrow({ bond: cbr }, { atom: br.id });
  const doc = b.done();
  return { doc, roles: Object.fromEntries(doc.curvedArrows.map((a, i) => [a.id, ['beta', 'double', 'leaving'][i]])), ids: { c, c4, p } };
}

/**
 * Figure 9.23, flat: 2-bromo-2-méthylpropane → (Étape lente) the carbocation, an H of a CH₃ drawn, + Br⁻ + water, the
 * base → (Étape rapide) 2-méthylpropène + H₃O⁺ + Br⁻, Br⁻ optional past its step.
 */
function figure923() {
  const b = builder();
  const c0 = b.atom('C', 40, 0);
  for (const [dx, dy] of [[0, -40], [-40, 0], [0, 40]]) b.bond(c0, b.atom('C', 40 + dx, dy));
  const br = b.atom('Br', 80, 0, 0, 3);
  const cbr = b.bond(c0, br);
  b.step(120, 190, 'Étape lente');
  const cp = b.atom('C', 260, 0, 1);
  const top = b.atom('C', 260, -40);
  const cc = b.bond(cp, top);
  b.bond(cp, b.atom('C', 220, 0)); b.bond(cp, b.atom('C', 260, 40));
  const h = b.atom('H', 294.64, -60);
  const ch = b.bond(top, h);
  b.plus(310, 20);
  b.atom('Br', 345, 20, -1, 4);
  b.plus(375, 20);
  const water = b.atom('O', 350, -60, 0, 2);
  b.step(420, 490, 'Étape rapide');
  const a = b.atom('C', 560, 0);
  b.bond(a, b.atom('C', 560, -40), 2); b.bond(a, b.atom('C', 520, 0)); b.bond(a, b.atom('C', 560, 40));
  b.plus(600);
  b.atom('O', 635, 0, 1, 1);
  b.plus(670);
  const last = b.atom('Br', 705, 0, -1, 4);
  b.arrow({ bond: cbr }, { atom: br.id });
  b.arrow({ mark: water.lp[0] }, { atom: h.id });
  b.arrow({ bond: ch }, { bond: cc });
  const doc = b.done();
  return { doc, roles: Object.fromEntries(doc.curvedArrows.map((x, i) => [x.id, ['ionization', 'beta', 'double'][i]])), optional: [last.id] };
}

/** The item a series would make of it. @param {any} ans @param {string} reaction @param {string} product */
const item = (ans, reaction, product) => /** @type {import('../src/mechanism/generate.js').Item} */ ({
  reaction, style: 'complete', x: 'OH', substrate: ans.doc, answer: ans, steps: ans.doc.reactionArrows.map((/** @type {unknown} */ _, /** @type {number} */ k) => k + 1),
  alkene: '', reagent: '', product, cation: 'secondary', given: ans.doc,
});
/** What the exercise says of the figure changed by f. @param {any} ans @param {string} reaction @param {(d: M.Doc) => void} f */
const said = (ans, reaction, f, product = '2-méthylbut-2-ène') => { const d = structuredClone(ans.doc); f(d); return answerMechanism(item(ans, reaction, product), d).lines[0]; };
const without = (/** @type {number} */ k) => (/** @type {M.Doc} */ d) => { d.curvedArrows.splice(k, 1); };

test('figure 9.17: the E2 checks as drawn, each arrow said by what it does', () => {
  const e2 = figure917();
  assert.deepEqual(checkMechanism(e2.doc, e2), []);
  assert.equal(said(e2, 'e2', without(0)), 'Étape 1 : Il manque la flèche d’un doublet de HO⁻ (la base) vers un H d’un carbone β, voisin du carbone lié à l’halogène.');
  assert.equal(said(e2, 'e2', without(1)), 'Étape 1 : Il manque la flèche de la liaison C–H vers la liaison C–C : ses électrons forment la double liaison.');
  // The C–X bond, said as for any leaving group.
  assert.equal(said(e2, 'e2', without(2)), 'Étape 1 : Il manque la flèche de la liaison C–Br vers le brome : sans elle, le C aurait cinq liaisons.');
  // The base toward an H of the C4, a γ carbon (figure 9.14).
  assert.equal(said(e2, 'e2', (d) => {
    const g = M.addAtom(d, { element: 'H', x: 213.92, y: -20 });
    M.addBond(d, e2.ids.c[3].id, g.id);
    d.curvedArrows[0].to = { atom: g.id };
  }), 'Étape 1 : HO⁻, la base, arrache le H d’un carbone β, voisin du carbone lié à l’halogène (figure 9.14) : celui qui mène à l’alcène le plus substitué (règle de Zaïtsev).');
  // The less substituted alkene drawn (Zaïtsev).
  assert.equal(said(e2, 'e2', (d) => {
    M.setBondOrder(d, /** @type {M.Bond} */ (M.bondBetween(d, e2.ids.p[1].id, e2.ids.p[2].id)).id, 1);
    M.setBondOrder(d, /** @type {M.Bond} */ (M.bondBetween(d, e2.ids.p[0].id, e2.ids.p[1].id)).id, 2);
  }), 'Produit : Votre produit : 3-méthylbut-1-ène. La double liaison se forme entre le carbone qui portait l’halogène et un de ses voisins (β) ; règle de Zaïtsev : l’alcène le plus substitué, qui a le moins de H sur sa double liaison, est majoritaire : 2-méthylbut-2-ène.');
});

test('figure 9.23: the E1 checks as drawn, Br⁻ kept or not past its step; the base’s arrows said', () => {
  const e1 = figure923();
  assert.deepEqual(checkMechanism(e1.doc, e1), []);
  const bare = structuredClone(e1.doc);
  M.removeAtom(bare, e1.optional[0]);
  assert.deepEqual(checkMechanism(bare, e1), []);
  // The halogen has left: the β carbon is the carbocation's neighbour.
  assert.equal(said(e1, 'e1', without(1), '2-méthylpropène'), 'Étape 2 : Il manque la flèche d’un doublet de H₂O (la base) vers un H d’un carbone β, voisin du carbocation.');
  assert.equal(said(e1, 'e1', without(2), '2-méthylpropène'), 'Étape 2 : Il manque la flèche de la liaison C–H vers la liaison C–C : ses électrons forment la double liaison.');
});

/** A molecule in SMILES drawn with the given heights, one bond apart along x. @param {string} smiles @param {number[]} ys */
function bent(smiles, ys) {
  const d = drawn(smiles);
  d.atoms.forEach((t, i) => { t.y = ys[i % ys.length]; });
  return d;
}
/** Whether p (on a) and q (on b) are drawn on either side of the a=b bond. @param {M.Doc} d @param {string} a @param {string} b @param {string} p @param {string} q */
function across(d, a, b, p, q) {
  const [A, B, P, Q] = [a, b, p, q].map((id) => /** @type {M.Atom} */ (M.findAtom(d, id)));
  const of = (/** @type {M.Atom} */ s) => Math.sign((B.x - A.x) * (s.y - A.y) - (B.y - A.y) * (s.x - A.x));
  return of(P) * of(Q) < 0;
}
/** A C=C carbon's other neighbours. @param {M.Doc} d @param {string} at @param {string} not the other carbon */
const branches = (d, at, not) => M.neighbors(d, at).filter((n) => n !== not);

test('a major alkene with two isomers is drawn E, whatever the drawing it came from (CIP, figures 9.20 and 9.21)', () => {
  // 3-bromopentane → (E)-pent-2-ène: its CH₃ and its CH₂CH₃ on either side of the C=C.
  for (const ys of [[0, 40], [0, 40, 0, 40, 40, 0], [0, 0, 40, 40, 0, 40], [40, 0, 0, 0, 40, 40]]) {
    const [major] = /** @type {NonNullable<ReturnType<typeof elimination>>} */ (elimination(bent('CCC(Br)CC', ys), 2));
    const pi = /** @type {M.Bond} */ (M.findBond(major.doc, /** @type {string} */ (major.bond)));
    const [p] = branches(major.doc, pi.a, pi.b), [q] = branches(major.doc, pi.b, pi.a);
    assert.ok(across(major.doc, pi.a, pi.b, p, q), ys.join());
  }
  // 2-bromo-3-méthylpentane → (E)-3-méthylpent-2-ène: on C3, CH₂CH₃ outranks CH₃ (figure 9.20).
  // Heights all different: no atom in line with the C=C, which a drawing at 120° never has.
  for (const ys of [[0, 30, 70, 20, 90, 50, 10], [5, 60, 25, 80, 40, 15, 70]]) {
    const [major] = /** @type {NonNullable<ReturnType<typeof elimination>>} */ (elimination(bent('CC(Br)C(C)CC', ys), 2));
    const pi = /** @type {M.Bond} */ (M.findBond(major.doc, /** @type {string} */ (major.bond)));
    const two = (/** @type {string} */ at, /** @type {string} */ not) => branches(major.doc, at, not);
    const [a, b] = two(pi.a, pi.b).length === 2 ? [pi.a, pi.b] : [pi.b, pi.a];
    const ethyl = /** @type {string} */ (two(a, b).find((n) => M.neighbors(major.doc, n).length === 2));
    assert.ok(across(major.doc, a, b, ethyl, two(b, a)[0]), ys.join());
  }
  // No isomers: two CH₃ on one carbon of 2-méthylbut-2-ène; the C=C of cyclohexène, cis in its ring.
  assert.equal(elimination(drawn('CC(Br)C(C)C'), 2)?.[0].bond, null);
  assert.equal(elimination(drawn('BrC1CCCCC1'), 2)?.[0].bond, null);
});

test('the Z isomer drawn as the product has its message (figure 9.21)', () => {
  const [major] = /** @type {NonNullable<ReturnType<typeof elimination>>} */ (elimination(drawn('CCC(Br)CC'), 2));
  // The product alone after an arrow, its C=C fixed.
  const doc = structuredClone(major.doc);
  M.addReactionArrow(doc, { x1: -200, y1: 0, x2: -120, y2: 0, kind: 'forward', above: '', below: '' });
  const ans = { doc, roles: {}, stereo: [/** @type {string} */ (major.bond)] };
  assert.deepEqual(checkMechanism(doc, ans), []);
  // Z: one carbon's branch mirrored across the C=C.
  const z = structuredClone(doc);
  const pi = /** @type {M.Bond} */ (M.findBond(z, /** @type {string} */ (major.bond)));
  const [q] = branches(z, pi.b, pi.a);
  const A = /** @type {M.Atom} */ (M.findAtom(z, pi.a)), B = /** @type {M.Atom} */ (M.findAtom(z, pi.b));
  const ux = (B.x - A.x) / 40, uy = (B.y - A.y) / 40;
  const mirror = (/** @type {M.Atom} */ t) => { const k = (t.x - A.x) * ux + (t.y - A.y) * uy; Object.assign(t, { x: 2 * (A.x + k * ux) - t.x, y: 2 * (A.y + k * uy) - t.y }); };
  for (const id of [q, ...M.neighbors(z, q).filter((n) => n !== pi.b)]) mirror(/** @type {M.Atom} */ (M.findAtom(z, id)));
  assert.equal(answerMechanism(item(ans, 'e2', '(E)-pent-2-ène'), z).lines[0], 'Produit : L’isomère E est majoritaire : les groupes de plus haute priorité de part et d’autre de la double liaison, avec moins d’interactions gauches entre les plus volumineux (figure 9.21).');
});

const SEEDS = [1, 2, 3, 4, 5];
const { LEVELS, REACTIONS, series } = await import('../src/mechanism/generate.js');
const { solution } = await import('../src/mechanism/exercise.js');
const generated = ['e2', 'e1'].flatMap((r) => SEEDS.flatMap((s) => series(`${r}-progressive`, s).items));

test('E2 and E1 come after the substitutions, with the styles of a mechanism and their own Progressif (2/2/2/4)', () => {
  assert.deepEqual(REACTIONS.slice(REACTIONS.indexOf('sn2'), REACTIONS.indexOf('sn2') + 4), ['sn2', 'sn1', 'e2', 'e1']);
  for (const s of ['progressive', 'arrows', 'structures', 'complete', 'product']) assert.ok(LEVELS.includes(`e2-${s}`) && LEVELS.includes(`e1-${s}`), s);
  for (const r of ['e2', 'e1']) assert.deepEqual(series(`${r}-progressive`, 7).items.map((i) => i.style), ['arrows', 'arrows', 'structures', 'structures', 'complete', 'complete', 'product', 'product', 'product', 'product'], r);
});

test('each generated E2 and E1 passes its own check, drawn as the app draws: bonds of 40, nothing on top of anything', () => {
  assert.equal(generated.length, 100);
  for (const { answer, alkene } of generated) {
    assert.deepEqual(checkMechanism(answer.doc, answer), [], alkene);
    const at = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(answer.doc, id));
    for (const b of answer.doc.bonds) assert.ok(Math.abs(Math.hypot(at(b.a).x - at(b.b).x, at(b.a).y - at(b.b).y) - 40) < 0.5, alkene);
    for (const [i, p] of answer.doc.atoms.entries()) for (const q of answer.doc.atoms.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 30, alkene);
  }
});

test('E2: a strong base, one step, three arrows (figure 9.17); E1: the carbocation, then the solvent takes a β H (figure 9.23)', () => {
  const e2 = SEEDS.flatMap((s) => series('e2-arrows', s).items), e1 = SEEDS.flatMap((s) => series('e1-arrows', s).items);
  // A strong nucleophile, heated, in a polar aprotic solvent: the course's table (Compétition SN/E).
  assert.deepEqual(new Set(e2.map((i) => i.reagent)), new Set(['NaOH (DMSO, Δ)', 'CH₃CH₂ONa (DMF, Δ)']));
  assert.deepEqual(new Set(e1.map((i) => i.reagent)), new Set(['H₂O (Δ)', 'CH₃OH (Δ)']));
  // E2 heated on a primary too (the course's table, Compétition SN/E); E1 through a carbocation that stays.
  for (const i of e2) assert.ok(['primary', 'secondary', 'tertiary'].includes(i.cation), i.alkene);
  for (const i of e1) assert.ok(['secondary', 'tertiary'].includes(i.cation), i.alkene);
  for (const i of e2) assert.equal(Object.values(i.answer.roles).join(), 'beta,double,leaving', i.alkene);
  for (const i of e1) {
    assert.equal(Object.values(i.answer.roles).join(), 'ionization,beta,double', i.alkene);
    assert.deepEqual(i.answer.doc.reactionArrows.map((r) => r.above), ['Étape lente', 'Étape rapide'], i.alkene);
  }
  // The E isomer named so, its C=C fixed.
  for (const i of [...e2, ...e1]) assert.equal(i.product.startsWith('(E)-'), !!i.answer.stereo?.length, i.alkene);
  assert.ok([...e2, ...e1].some((i) => i.product.startsWith('(E)-')));
});

test('every Produit item of an elimination offers a choice: two alkenes, or E and Z (CLAUDE.md)', () => {
  for (const r of ['e2', 'e1']) {
    for (let s = 1; s <= 10; s++) {
      for (const i of series(`${r}-product`, s).items) {
        const all = /** @type {NonNullable<ReturnType<typeof elimination>>} */ (elimination(i.substrate, r === 'e2' ? 2 : 1));
        assert.ok(all.length > 1 || all[0].bond, `${r} ${s} ${i.alkene}`);
      }
    }
  }
});

test('the solution says each step, Zaïtsev with the minor alkenes, and Hofmann for E2', () => {
  // A halide with several alkenes; one with a single alkene (bromocyclohexane) says so.
  const several = (/** @type {string} */ r) => /** @type {import('../src/mechanism/generate.js').Item} */ (SEEDS.flatMap((s) => series(`${r}-complete`, s).items).find((i) => (elimination(i.substrate, r === 'e2' ? 2 : 1)?.length ?? 0) > 1));
  const two = solution(several('e2')).steps;
  assert.ok(two[0].includes('E2') && two.some((l) => l.includes('Zaïtsev') && l.includes('minoritaire')) && two.some((l) => l.includes('Hofmann')), two.join('\n'));
  const one = solution(several('e1')).steps;
  assert.ok(one[0].includes('carbocation') && one[1].includes('β') && one.some((l) => l.includes('Zaïtsev')), one.join('\n'));
});
