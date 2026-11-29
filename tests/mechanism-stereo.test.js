import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { builder } from '../src/templates.js';
import { checkMechanism } from '../src/mechanism/check.js';
import { fixes, outcome } from '../src/mechanism/reactions.js';
import { chiral } from '../src/mechanism/stereo.js';
import { series } from '../src/mechanism/generate.js';
import { answerReagents, solution } from '../src/mechanism/exercise.js';
import { fr } from '../src/i18n/fr.js';

const L = 40;
const F = /** @type {Record<string, any>} */ (fr.mechanism.findings);
const at = (/** @type {import('../src/mechanism/check.js').Finding} */ x) => `${x.code}@${x.step}`;

/**
 * A flat hexagon of carbons centred on (x, 0), its atoms 0 and 1 side by side on top, the bond between them double
 * for an alkene; out(k, el) puts a substituent on atom k, along the line from the centre, turned by turn degrees.
 * @param {ReturnType<typeof builder>} b @param {number} x @param {boolean} [double]
 */
function ring(b, x, double = false) {
  const u = (/** @type {number} */ deg) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
  const spot = (/** @type {number} */ k) => u(-120 + 60 * k).map((c, i) => (i ? 0 : x) + L * c);
  const v = [0, 1, 2, 3, 4, 5].map((k) => b.atom('C', ...spot(k)));
  v.forEach((a, k) => b.bond(a, v[(k + 1) % 6], double && k === 0 ? 2 : 1));
  /** @param {number} k @param {string} el @param {number} [turn] */
  const out = (k, el, turn = 0) => {
    const [px, py] = spot(k), [dx, dy] = u(-120 + 60 * k + turn);
    const s = b.atom(el, px + L * dx, py + L * dy, 0, el === 'C' || el === 'H' ? 0 : 3);
    return { atom: s, bond: b.bond(v[k], s) };
  };
  return { v, out };
}

/**
 * Figure 7.21: a cyclic alkene whose double bond carries two R, here 1,2-diméthylcyclohexène, + H₂ on Pt: the two H
 * add on the same face (syn), and only the cis isomer forms, its two methyls on the same side: two wedges alike.
 */
function figure721() {
  const b = builder();
  const alkene = ring(b, 0, true);
  alkene.out(0, 'C'); alkene.out(1, 'C');
  b.step(70, 150, 'H₂', 'Pt');
  const product = ring(b, 230);
  const methyls = [product.out(0, 'C'), product.out(1, 'C')];
  const doc = b.done();
  for (const m of methyls) M.setStereo(doc, m.bond, 'wedge');
  return { doc, roles: {}, stereo: product.v.slice(0, 2).map((a) => a.id), methyls: methyls.map((m) => m.bond) };
}

/**
 * Cyclohexène + Br₂: the second Br opens the bridge from the side away from it (addition anti, p. 333), so the two
 * Br end on either face of the ring: trans-1,2-dibromocyclohexane, a wedge and a hash.
 */
function dibromide() {
  const b = builder();
  ring(b, 0, true);
  b.step(70, 150, 'Br₂', 'CH₂Cl₂');
  const product = ring(b, 230);
  const brs = [product.out(0, 'Br'), product.out(1, 'Br')];
  const doc = b.done();
  M.setStereo(doc, brs[0].bond, 'wedge');
  M.setStereo(doc, brs[1].bond, 'hash');
  return { doc, roles: {}, stereo: product.v.slice(0, 2).map((a) => a.id), brs: brs.map((s) => s.bond), centre: product.v[0].id };
}

/** Moves the atoms after the reaction arrow (the product), each point p to f(p). @param {M.Doc} d @param {(p: {x: number, y: number}) => {x: number, y: number}} f */
const moveProduct = (d, f) => { for (const a of d.atoms) if (a.x > 180) Object.assign(a, f(a)); };
const found = (/** @type {{doc: M.Doc}} */ answer, /** @type {(d: M.Doc) => void} */ f) => { const d = structuredClone(answer.doc); f(d); return checkMechanism(d, /** @type {any} */ (answer)).map(at); };

test('figure 7.21: H₂ on a cyclic alkene gives the cis isomer only; trans or flat is said', () => {
  const answer = figure721();
  assert.deepEqual(found(answer, () => {}), []);
  // Both methyls behind the page: the same molecule seen from the other face.
  assert.deepEqual(found(answer, (d) => { for (const id of answer.methyls) M.setStereo(d, id, 'hash'); }), []);
  assert.deepEqual(found(answer, (d) => M.setStereo(d, answer.methyls[1], 'hash')), ['stereo@1']);
  assert.deepEqual(found(answer, (d) => { for (const id of answer.methyls) M.setStereo(d, id, 'none'); }), ['stereoMissing@1']);
  // Wedges drawn where the reaction fixes nothing are not looked at.
  assert.deepEqual(checkMechanism(structuredClone(answer.doc), { ...answer, stereo: undefined }), []);
});

test('trans-1,2-dibromocyclohexane is right however it is drawn, the cis is not, a wedge backwards is said', () => {
  const answer = dibromide();
  assert.deepEqual(found(answer, () => {}), []);
  // The other enantiomer: one is enough (a racemic mixture).
  assert.deepEqual(found(answer, (d) => { M.setStereo(d, answer.brs[0], 'hash'); M.setStereo(d, answer.brs[1], 'wedge'); }), []);
  // The ring turned a quarter, or seen in a mirror (its other enantiomer again).
  assert.deepEqual(found(answer, (d) => moveProduct(d, (p) => ({ x: 230 - p.y, y: p.x - 230 }))), []);
  assert.deepEqual(found(answer, (d) => moveProduct(d, (p) => ({ x: 460 - p.x, y: p.y }))), []);
  // The H drawn on the first carbon, its Br in the page: the H behind, the Br stands in front as before; the H in
  // front, the Br behind, on the face of the other Br (cis).
  const withH = (/** @type {'wedge' | 'hash'} */ kind) => (/** @type {M.Doc} */ d) => {
    const c = /** @type {M.Atom} */ (M.findAtom(d, answer.centre)), br = /** @type {M.Bond} */ (M.findBond(d, answer.brs[0]));
    M.setStereo(d, br.id, 'none');
    // Br and H spread 35° on either side of the line from the centre of the ring (−120° for this carbon).
    const dir = (/** @type {number} */ deg) => ({ x: c.x + L * Math.cos((deg * Math.PI) / 180), y: c.y + L * Math.sin((deg * Math.PI) / 180) });
    Object.assign(/** @type {M.Atom} */ (M.findAtom(d, br.b)), dir(-85));
    const h = M.addAtom(d, { element: 'H', ...dir(-155) });
    M.setStereo(d, M.addBond(d, c.id, h.id, 1).id, kind);
  };
  assert.deepEqual(found(answer, withH('hash')), []);
  assert.deepEqual(found(answer, withH('wedge')), ['stereo@1']);
  assert.deepEqual(found(answer, (d) => M.setStereo(d, answer.brs[1], 'wedge')), ['stereo@1']);
  // The first wedge drawn from the Br: its narrow end on the Br, not on the stereocentre.
  assert.deepEqual(found(answer, (d) => { const br = /** @type {M.Bond} */ (M.findBond(d, answer.brs[0])); [br.a, br.b] = [br.b, br.a]; }), ['wedgeBackwards@1']);
});

/**
 * Figure 7.37 b and c: pent-2-yne reduced on Lindlar's catalyst gives the cis alkene (syn), by Na in NH₃ the trans one
 * (anti). Drawn in zigzag, pent-2-ène is trans; its C4 turned to the side of C1, cis.
 * @param {boolean} cis
 */
function pentene(cis) {
  const b = builder();
  const y = [b.atom('C', 0, 0), b.atom('C', 40, 0), b.atom('C', 80, 0), b.atom('C', 120, 0), b.atom('C', 160, 0)];
  b.bond(y[0], y[1]); b.bond(y[1], y[2], 3); b.bond(y[2], y[3]); b.bond(y[3], y[4]);
  b.step(200, 300, 'H₂', cis ? 'Lindlar' : '');
  const e = [b.atom('C', 340, 20), b.atom('C', 374.64, 0), b.atom('C', 409.28, 20), b.atom('C', cis ? 409.28 : 443.92, cis ? 60 : 0), b.atom('C', cis ? 443.92 : 478.56, cis ? 80 : 20)];
  b.bond(e[0], e[1]); const pi = b.bond(e[1], e[2], 2); b.bond(e[2], e[3]); b.bond(e[3], e[4]);
  return { doc: b.done(), roles: {}, stereo: [pi], e };
}

test('figure 7.37: the cis alkene and the trans one, each wrong for the other reaction', () => {
  const cis = pentene(true), trans = pentene(false);
  assert.deepEqual(found(cis, () => {}), []);
  assert.deepEqual(found(trans, () => {}), []);
  // The cis alkene drawn the other way up is still cis.
  assert.deepEqual(found(cis, (d) => moveProduct(d, (p) => ({ x: p.x, y: -p.y }))), []);
  // Each drawn for the other: the same atoms and bonds, the other side.
  const other = (/** @type {{doc: M.Doc}} */ from) => (/** @type {M.Doc} */ d) => { const src = from.doc.atoms.filter((a) => a.x > 180); d.atoms.filter((a) => a.x > 180).forEach((a, i) => Object.assign(a, { x: src[i].x, y: src[i].y })); };
  assert.deepEqual(found(cis, other(trans)), ['stereo@1']);
  assert.deepEqual(found(trans, other(cis)), ['stereo@1']);
});

test('the stereo messages say the rule of the reaction', () => {
  assert.equal(F.stereo({ reaction: 'hydrogenation' }), 'L’hydrogénation est une addition syn : les deux H s’additionnent du même côté du cycle, et les deux groupes qui étaient sur la double liaison se retrouvent ensemble de l’autre côté (cis).');
  assert.equal(F.stereo({ reaction: 'halogenation', group: 'Br' }), 'L’addition de Br₂ est anti : le second Br attaque du côté opposé au pont, et les deux Br se retrouvent de part et d’autre du cycle (trans).');
  assert.equal(F.stereo({ reaction: 'alkynehalogenation', group: 'Br' }), 'La première addition de Br₂ est anti : les deux Br se retrouvent de part et d’autre de la double liaison (trans).');
  assert.equal(F.stereoMissing(), 'Deux centres stéréogènes se forment sur le cycle : montrez avec les coins de l’outil Liaison de quel côté du cycle va chaque groupe.');
  assert.equal(F.wedgeBackwards(), 'Le bout étroit d’un coin va sur le centre stéréogène, le carbone du cycle (ST-0.3) : touchez le coin avec ce même coin de l’outil Liaison pour le retourner.');
});

// ---------- the table and the generator ----------

/** Cyclohexène with a methyl on the atoms given (0 and 1: those of the C=C). @param {number[]} methyls */
function cyclohexene(methyls) {
  const b = builder();
  const r = ring(b, 0, true);
  for (const k of methyls) r.out(k, 'C');
  return b.done();
}
/** The wedge or hash with its narrow end on each atom. @param {M.Doc} d @param {string[]} ids */
const coins = (d, ids) => ids.map((id) => d.bonds.find((b) => b.stereo && b.a === id)?.stereo);

test('an addition on a ring fixes its two centres by wedges (syn: H₂, BH₃, KMnO₄; anti: X₂), and nothing else', () => {
  /** @type {[string, number[], boolean][]} the reaction, the methyls, whether the two wedges are alike */
  const cases = [
    ['hydrogenation', [0, 1], true], // figure 7.21: the two methyls cis
    ['hydroboration', [0], false], // H and OH syn: the OH trans to the methyl, which carries the wedge of its carbon
    ['dihydroxylation', [], true], // the cis diol
    ['halogenation', [], false], // trans
  ];
  for (const [reaction, methyls, alike] of cases) {
    const doc = cyclohexene(methyls), fixed = fixes(doc, reaction);
    assert.equal(fixed.length, 2, reaction);
    const [p, q] = coins(/** @type {M.Doc} */ (outcome(doc, reaction)), fixed);
    assert.ok(p && q, reaction);
    assert.equal(p === q, alike, reaction);
  }
  // No centre: H₂ on cyclohexène (two CH₂), HX (no stereoselectivity, a racemic mixture), an alkene in a chain.
  assert.deepEqual(fixes(cyclohexene([]), 'hydrogenation'), []);
  assert.deepEqual(fixes(cyclohexene([0, 1]), 'hx'), []);
  const b = builder();
  const c = [b.atom('C', 0, 20), b.atom('C', 34.64, 0), b.atom('C', 69.28, 20), b.atom('C', 103.92, 0)];
  b.bond(c[0], c[1]); b.bond(c[1], c[2], 2); b.bond(c[2], c[3]);
  assert.deepEqual(fixes(b.done(), 'halogenation'), []);
});

test('a product has an enantiomer unless it is its own mirror image (méso)', () => {
  const made = (/** @type {number[]} */ methyls, /** @type {string} */ reaction) => { const d = cyclohexene(methyls); return chiral(/** @type {M.Doc} */ (outcome(d, reaction)), fixes(d, reaction)); };
  assert.equal(made([], 'halogenation'), true); // trans-1,2-dibromocyclohexane
  assert.equal(made([0], 'hydroboration'), true); // trans-2-méthylcyclohexan-1-ol
  assert.equal(made([0, 1], 'hydrogenation'), false); // cis-1,2-diméthylcyclohexane
  assert.equal(made([], 'dihydroxylation'), false); // cis-cyclohexane-1,2-diol
});

test('generated items on a ring pass their own check with their wedges; flat or the other isomer is said', () => {
  for (const reaction of ['hydrogenation', 'hydroboration', 'dihydroxylation', 'halogenation']) {
    const all = [1, 2, 3].map((s) => series(`${reaction}-progressive`, s).items);
    // About one item in three on a ring whose two centres the reaction fixes.
    for (const items of all) assert.ok(items.filter((i) => i.answer.stereo?.length).length >= 2, reaction);
    for (const item of all.flat().filter((i) => i.answer.stereo?.length)) {
      const { doc, stereo = [] } = item.answer;
      const last = M.regions(doc).states.length - 1;
      assert.deepEqual(checkMechanism(doc, item.answer), [], item.alkene);
      assert.ok(coins(doc, stereo).every(Boolean), item.alkene);
      const flat = structuredClone(doc);
      for (const bd of flat.bonds) delete bd.stereo;
      assert.deepEqual(checkMechanism(flat, item.answer).map(at), [`stereoMissing@${last}`], item.alkene);
      const other = structuredClone(doc);
      const bd = /** @type {M.Bond} */ (other.bonds.find((x) => x.stereo && x.a === stereo[1]));
      bd.stereo = bd.stereo === 'wedge' ? 'hash' : 'wedge';
      assert.deepEqual(checkMechanism(other, item.answer).map(at), [`stereo@${last}`], item.alkene);
      // The solution ends with the rule, and the enantiomer when there is one.
      const said = /** @type {string} */ (solution(item).steps.at(-1));
      assert.match(said, / (syn|anti) /, item.alkene);
      assert.equal(said.includes('énantiomère'), chiral(doc, stereo), item.alkene);
    }
  }
});

// ---------- the alkynes: Lindlar, Na in NH₃, Br₂ (1 éq.) ----------

/** Pent-2-yne drawn straight, as alkynes.js draws an alkyne; or pent-1-yne. @param {number} k its triple bond, after carbon k */
function pentyne(k = 1) {
  const b = builder();
  const c = [0, 1, 2, 3, 4].map((i) => b.atom('C', 40 * i, 0));
  c.slice(1).forEach((t, i) => b.bond(c[i], t, i === k ? 3 : 1));
  return { doc: b.done(), c: c.map((t) => t.id) };
}
/** The side of p and q about the bond a–b: +1 on one side (cis), −1 on either (trans). @param {M.Doc} d @param {string[]} ids p, a, b, q */
const sideOf = (d, [p, a, b, q]) => {
  const [P, A, B, Q] = [p, a, b, q].map((id) => /** @type {M.Atom} */ (M.findAtom(d, id)));
  const cr = (/** @type {M.Atom} */ s) => (B.x - A.x) * (s.y - A.y) - (B.y - A.y) * (s.x - A.x);
  return Math.sign(cr(P) * cr(Q));
};
/** The angle at b between a and c, in degrees. @param {M.Doc} d @param {string[]} ids */
const angleAt = (d, [a, b, c]) => {
  const [A, B, C] = [a, b, c].map((id) => /** @type {M.Atom} */ (M.findAtom(d, id)));
  return Math.round((Math.acos(((A.x - B.x) * (C.x - B.x) + (A.y - B.y) * (C.y - B.y)) / (Math.hypot(A.x - B.x, A.y - B.y) * Math.hypot(C.x - B.x, C.y - B.y))) * 180) / Math.PI);
};
/**
 * The drawing with the shorter side of a C=C seen in a mirror along it: its other geometry, the rest where it was
 * (so that no atom crosses the reaction arrow). @param {M.Doc} d @param {string} id the C=C
 */
function flipped(d, id) {
  const e = structuredClone(d);
  const { a, b } = /** @type {M.Bond} */ (M.findBond(e, id));
  const [A, B] = [a, b].map((t) => /** @type {M.Atom} */ (M.findAtom(e, t)));
  const ux = (B.x - A.x) / Math.hypot(B.x - A.x, B.y - A.y), uy = (B.y - A.y) / Math.hypot(B.x - A.x, B.y - A.y);
  const beyond = (/** @type {string} */ from) => {
    const seen = new Set([a, b]);
    for (const q = [from]; q.length;) for (const n of M.neighbors(e, /** @type {string} */ (q.shift()))) if (!seen.has(n)) { seen.add(n); q.push(n); }
    seen.delete(a); seen.delete(b);
    return seen;
  };
  const [sa, sb] = [beyond(a), beyond(b)];
  const side = sa.size <= sb.size ? sa : sb;
  for (const t of e.atoms.filter((s) => side.has(s.id))) {
    const k = (t.x - A.x) * ux + (t.y - A.y) * uy;
    Object.assign(t, { x: 2 * (A.x + k * ux) - t.x, y: 2 * (A.y + k * uy) - t.y });
  }
  return e;
}

test('Lindlar gives the cis alkene, Na in NH₃ the trans one (figure 7.37 b and c), each carbon at 120°', () => {
  const { doc, c } = pentyne();
  const pi = /** @type {M.Bond} */ (doc.bonds.find((b) => b.order === 3));
  for (const [reaction, cis] of /** @type {[string, boolean][]} */ ([['alkynelindlar', true], ['alkynesodium', false]])) {
    assert.deepEqual(fixes(doc, reaction), [pi.id], reaction);
    const out = /** @type {M.Doc} */ (outcome(doc, reaction));
    assert.equal(M.findBond(out, pi.id)?.order, 2, reaction);
    assert.equal(sideOf(out, c.slice(0, 4)), cis ? 1 : -1, reaction);
    assert.deepEqual([angleAt(out, c.slice(0, 3)), angleAt(out, c.slice(1, 4))], [120, 120], reaction);
  }
  // A terminal alkyne: its CH₂= has no geometry.
  assert.deepEqual(fixes(pentyne(0).doc, 'alkynelindlar'), []);
});

test('generated Lindlar and Na items fix their C=C: the other geometry is said, (Z) or (E) is named, each is a wrong choice for the other', () => {
  for (const [reaction, other, zE] of [['alkynelindlar', 'alkynesodium', 'Z'], ['alkynesodium', 'alkynelindlar', 'E']]) {
    const items = [1, 2].flatMap((s) => series(`${reaction}-progressive`, s).items);
    const fixing = items.filter((i) => i.answer.stereo?.length);
    assert.ok(fixing.length >= 4, reaction);
    for (const item of fixing) {
      const { doc, stereo = [] } = item.answer;
      assert.deepEqual(checkMechanism(doc, item.answer), [], item.alkene);
      assert.ok(item.product.startsWith(`(${zE})-`), item.product);
      assert.deepEqual(checkMechanism(flipped(doc, stereo[0]), item.answer).map(at), ['stereo@1'], item.alkene);
      if (item.style === 'reagents') {
        const said = answerReagents(item, /** @type {any} */ (other));
        assert.equal(said.verdict, 'wrong', item.alkene);
        assert.ok(said.lines[0].includes(`(${zE === 'Z' ? 'E' : 'Z'})-`), said.lines[0]);
      }
    }
    assert.match(solution(fixing[0]).steps.at(-1) ?? '', zE === 'Z' ? /cis/ : /trans/);
  }
});

test('Br₂ at one equivalent gives the dibromoalkene trans, corrected so, named (E)', () => {
  const once = [1, 2].flatMap((s) => series('alkynehalogenation-progressive', s).items).filter((i) => i.once);
  assert.ok(once.length >= 4);
  for (const item of once) {
    const { doc, stereo = [] } = item.answer;
    assert.equal(stereo.length, 1, item.alkene);
    assert.ok(item.product.startsWith('(E)-'), item.product);
    const last = M.regions(doc).states.length - 1;
    assert.deepEqual(checkMechanism(flipped(doc, stereo[0]), item.answer).map(at), [`stereo@${last}`], item.alkene);
  }
});
