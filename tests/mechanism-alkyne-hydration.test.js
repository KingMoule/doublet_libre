import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { builder } from '../src/templates.js';
import { checkMechanism } from '../src/mechanism/check.js';
import { fr } from '../src/i18n/fr.js';
import { series } from '../src/mechanism/generate.js';
import { answerMechanism, solution } from '../src/mechanism/exercise.js';

/**
 * Propyne + H₃O⁺ in water, then its enol's tautomerism, on two lines. The textbook gives the global reaction only
 * (figure 7.36 a, with HgSO₄); the course draws the mechanism without Hg²⁺.
 * Hydratation, as an alkene's (figure 7.14): π to an H of H₃O⁺, which bonds to the carbon with more H, H–O to O:
 * the vinyl carbocation, its C⁺ straight; H₂O to C⁺: the oxonium; the solvent's H₂O takes an H of it, O–H to O⁺
 * (⇌): the enol, prop-1-en-2-ol, and H₃O⁺. Tautomérie (⇌), in the same molecule as the course draws it: the π
 * bond takes the H of the OH, which bonds to the CH₂; the O–H bond forms the C=O: propanone.
 */
export function hydration() {
  const b = builder();
  // H–O⁺(H)–H, its H on the left facing the alkyne, as the generator's pen draws it.
  const hydronium = (/** @type {number} */ x, /** @type {number} */ y) => {
    const h = b.atom('H', x, y), o = b.atom('O', x + 40, y, 1, 1);
    b.bond(b.atom('H', x + 80, y), o); b.bond(b.atom('H', x + 40, y + 40), o);
    return { h, o, bond: b.bond(h, o) };
  };
  // Propene's three carbons in zigzag, the middle one charged or not.
  const bent = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ charge = 0) => [[x, y + 20], [x + 34.64, y], [x + 69.28, y + 20]].map(([cx, cy], i) => b.atom('C', cx, cy, i === 1 ? charge : 0));
  // Hydratation.
  const p = [b.atom('C', 0, 0), b.atom('C', 40, 0), b.atom('C', 80, 0)];
  b.bond(p[0], p[1]); const pi1 = b.bond(p[1], p[2], 3);
  b.plus(105);
  const acid1 = hydronium(130, 0);
  b.step(240, 310);
  const v = [b.atom('C', 340, 0), b.atom('C', 380, 0, 1), b.atom('C', 420, 0)];
  b.bond(v[0], v[1]); b.bond(v[1], v[2], 2);
  b.plus(445);
  const water1 = b.atom('O', 482, 0, 0, 2);
  b.step(520, 590);
  const x = bent(620, 0);
  b.bond(x[0], x[1]); b.bond(x[1], x[2], 2);
  const ox = b.atom('O', 654.64, -40, 1, 1);
  b.bond(x[1], ox);
  const oxH = [b.atom('H', 620, -60), b.atom('H', 689.28, -60)];
  const oxBonds = oxH.map((h) => b.bond(h, ox));
  b.plus(715);
  const base1 = b.atom('O', 752, 0, 0, 2);
  b.step(790, 860);
  const e = bent(890, 0);
  b.bond(e[0], e[1]); b.bond(e[1], e[2], 2);
  const eo = b.atom('O', 924.64, -40, 0, 2);
  b.bond(e[1], eo); b.bond(eo, b.atom('H', 959.28, -60));
  b.plus(985);
  hydronium(1010, 0);
  // Tautomérie.
  const q = bent(0, 200);
  b.bond(q[0], q[1]); const pi2 = b.bond(q[1], q[2], 2);
  const qo = b.atom('O', 34.64, 160, 0, 2);
  const co = b.bond(q[1], qo);
  const qh = b.atom('H', 69.28, 140);
  const oh = b.bond(qo, qh);
  b.step(120, 190, '', '', 200);
  const m = bent(220, 200);
  b.bond(m[0], m[1]); b.bond(m[1], m[2]);
  b.bond(m[1], b.atom('O', 254.64, 160, 0, 2), 2);
  b.arrow({ bond: pi1 }, { atom: acid1.h.id });
  b.arrow({ bond: acid1.bond }, { atom: acid1.o.id });
  b.arrow({ mark: water1.lp[0] }, { atom: v[1].id });
  b.arrow({ mark: base1.lp[0] }, { atom: oxH[1].id });
  b.arrow({ bond: oxBonds[1] }, { atom: ox.id });
  b.arrow({ bond: pi2 }, { atom: qh.id });
  b.arrow({ bond: oh }, { bond: co });
  const doc = b.done();
  for (const k of [2, 3]) doc.reactionArrows[k].kind = 'equilibrium';
  const [a1, , , , , a6] = doc.curvedArrows;
  return {
    doc, roles: Object.fromEntries(doc.curvedArrows.map((c, i) => [c.id, ['pi', 'leaving', 'attack', 'base', 'leaving', 'enol', 'carbonyl'][i]])),
    // Each π arrow to the H: the C–H bond it forms on the carbon with more H.
    forms: { [a1.id]: /** @type {[string, string]} */ ([p[2].id, acid1.h.id]), [a6.id]: /** @type {[string, string]} */ ([q[2].id, qh.id]) },
    titles: ['Hydratation', 'Hydratation', 'Hydratation', 'Tautomérie'],
    atoms: { p, q, qh, v },
  };
}
const answer = hydration();
const found = (/** @type {(d: M.Doc) => void} */ f) => { const d = structuredClone(answer.doc); f(d); return checkMechanism(d, answer); };
const at = (/** @type {import('../src/mechanism/check.js').Finding} */ x) => `${x.code}${x.role ? `:${x.role}` : ''}@${x.step}`;
const F = /** @type {Record<string, any>} */ (fr.mechanism.findings);

test('propyne hydrated, then its enol tautomerised: right as drawn, on two lines', () => {
  assert.deepEqual(found(() => {}), []);
  assert.deepEqual(M.regions(answer.doc).line, [0, 0, 0, 0, 1, 1]);
  assert.equal(fr.mechanism.step(4, answer.titles), 'Tautomérie');
  assert.equal(fr.mechanism.state(4, M.regions(answer.doc).steps, answer.titles), 'Tautomérie, réactifs');
  // The π arrow drawn to the C–H bond it forms, rather than to the H: right too.
  assert.deepEqual(found((d) => { d.curvedArrows[5].to = { between: [answer.atoms.q[2].id, answer.atoms.qh.id] }; }), []);
});

test('each H on the carbon with more H; the vinyl carbocation on the other', () => {
  const [first] = found((d) => { d.curvedArrows[0].to = { between: [answer.atoms.p[1].id, d.curvedArrows[0].to.atom ?? ''] }; });
  assert.equal(at(first), 'markovnikovArrow:pi@1');
  const [plus] = found((d) => { /** @type {M.Atom} */ (M.findAtom(d, answer.atoms.v[1].id)).charge = 0; /** @type {M.Atom} */ (M.findAtom(d, answer.atoms.v[2].id)).charge = 1; });
  assert.equal(at(plus), 'cationPosition@1');
});

test('the tautomerism, in one molecule: π to the H of the OH, the O–H bond forms the C=O', () => {
  const [enol] = found((d) => M.removeCurvedArrow(d, d.curvedArrows[5].id));
  assert.equal(at(enol), 'missingArrow:enol@4');
  assert.match(F.missingArrow.enol(enol.params), /dans la même molécule/);
  // The H onto the carbon that carries the OH: not where it goes.
  const [wrong] = found((d) => { d.curvedArrows[5].to = { between: [answer.atoms.q[1].id, answer.atoms.qh.id] }; });
  assert.equal(at(wrong), 'wrongTarget:enol@4');
  const [carbonyl] = found((d) => M.removeCurvedArrow(d, d.curvedArrows[6].id));
  assert.equal(at(carbonyl), 'missingArrow:carbonyl@4');
  assert.match(F.missingArrow.carbonyl(carbonyl.params), /liaison O–H vers la liaison C–O/);
  // To the carbon rather than to the C–O bond: the arrow says where the new bond goes.
  const [atom] = found((d) => { d.curvedArrows[6].to = { atom: answer.atoms.q[1].id }; });
  assert.equal(at(atom), 'wrongTarget:carbonyl@4');
  assert.match(F.wrongTarget.carbonyl(atom.params), /C=O/);
  // A rule reused from the alkenes, said with this family's species.
  const [base] = found((d) => M.removeCurvedArrow(d, d.curvedArrows[3].id));
  assert.equal(F.missingArrow.base(base.params), 'Il manque la flèche d’un doublet de H₂O (la base, le solvant) vers un H de l’ion oxonium.');
});

// ---------- the generator ----------

const items = [1, 2, 3].flatMap((s) => series('alkynehydration-progressive', s).items);

test('each generated hydration passes its own check: three steps to the enol, then its tautomerism', () => {
  for (const item of items) {
    assert.deepEqual(checkMechanism(item.answer.doc, item.answer), [], item.alkene);
    assert.equal(item.reagent, 'H₂O (H₂SO₄, HgSO₄)');
    // A ketone, ethanal for ethyne: Markovnikov.
    assert.match(item.product, /(one|éthanal)$/, item.alkene);
    if (item.style === 'product') continue;
    const { doc, roles, titles } = item.answer;
    assert.deepEqual(Object.values(roles), ['pi', 'leaving', 'attack', 'base', 'leaving', 'enol', 'carbonyl'], item.alkene);
    assert.deepEqual(M.regions(doc).line, [0, 0, 0, 0, 1, 1], item.alkene);
    assert.deepEqual(titles, ['Hydratation', 'Hydratation', 'Hydratation', 'Tautomérie']);
    assert.deepEqual(doc.reactionArrows.map((r) => r.kind), ['forward', 'forward', 'equilibrium', 'equilibrium']);
  }
});

test('hydration items are drawn as the app draws them: bonds of 40, nothing on top of anything', () => {
  assert.ok(items.length >= 20);
  for (const { answer: { doc }, alkene } of items) {
    const at = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(doc, id));
    for (const b of doc.bonds) assert.ok(Math.abs(Math.hypot(at(b.a).x - at(b.b).x, at(b.a).y - at(b.b).y) - 40) < 0.5, alkene);
    for (const [i, p] of doc.atoms.entries()) for (const q of doc.atoms.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 30, alkene);
  }
});

test('each style of the hydration asks what it should; the solution tells both lines', () => {
  for (const item of items) {
    const [first] = checkMechanism(item.given, item.answer, item.steps);
    assert.equal(at(first), { arrows: 'missingArrow:pi@1', structures: 'missingSpecies@1', complete: 'missingArrow:pi@1', product: 'missingSpecies@1' }[item.style], `${item.style} ${item.alkene}`);
  }
  const item = /** @type {import('../src/mechanism/generate.js').Item} */ (items.find((i) => i.style === 'arrows'));
  assert.equal(answerMechanism(item, item.given).lines[0], 'Hydratation : Il manque la flèche du doublet π vers le H de H₃O⁺.');
  const steps = solution(item).steps;
  assert.equal(steps.length, 2);
  assert.ok(steps[0].includes('vinylique') && steps[1].includes('même molécule') && steps[1].includes(item.product));
});

test('Structures and Complet: the enol that opens the tautomerism is drawn too, or it would tell line 1', () => {
  const kept = (/** @type {M.Doc} */ d) => M.regions(d).states.map((s) => s.length > 0);
  for (const style of ['structures', 'complete']) {
    for (const item of [1, 2, 3].map((s) => series(`alkynehydration-${style}`, s).items[0])) {
      assert.deepEqual(kept(item.given), [true, false, false, false, false, false], `${style} ${item.alkene}`);
      // Structures gives step 1's arrows only: the tautomerism's start from the enol, drawn by the student.
      assert.equal(item.given.curvedArrows.length, style === 'structures' ? 2 : 0, `${style} ${item.alkene}`);
      // The titles of both lines stay.
      assert.deepEqual(item.given.texts.filter((t) => t.size).map((t) => t.text), fr.mechanism.tautomerism, `${style} ${item.alkene}`);
      assert.equal(answerMechanism(item, item.answer.doc).verdict, 'right', `${style} ${item.alkene}`);
    }
  }
});

test('an enol left as the product: the ketone, by tautomerism', () => {
  const item = /** @type {import('../src/mechanism/generate.js').Item} */ (items.find((i) => i.style === 'product'));
  const d = structuredClone(item.answer.doc);
  const { states } = M.regions(d);
  const o = /** @type {M.Atom} */ (d.atoms.find((t) => states[states.length - 1].includes(t.id) && t.element === 'O'));
  const [c] = M.neighbors(d, o.id);
  const other = /** @type {string} */ (M.neighbors(d, c).find((n) => n !== o.id));
  M.setBondOrder(d, /** @type {M.Bond} */ (M.bondBetween(d, c, o.id)).id, 1);
  M.setBondOrder(d, /** @type {M.Bond} */ (M.bondBetween(d, c, other)).id, 2);
  assert.match(answerMechanism(item, d).lines[0], /l’énol se réarrange en cétone \(tautomérie\)/);
});
