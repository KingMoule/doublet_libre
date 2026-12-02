import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { TEMPLATES, builder } from '../src/templates.js';
import { atomsOf, checkMechanism, label } from '../src/mechanism/check.js';
import { arrowGeometry, formingBond, layout } from '../src/render.js';
import { toGraph } from '../src/naming/graph.js';
import { fr } from '../src/i18n/fr.js';
import { series } from '../src/mechanism/generate.js';
import { answerMechanism, solution } from '../src/mechanism/exercise.js';

/**
 * The radical addition of HBr to propène, as figure 7.12 draws it: a mechanism on three lines, with half arrows
 * (one electron each). Amorçage: RO–OR, hν ou Δ, → 2 RO• (the O–O bond breaks, an electron to each O).
 * Propagation, étape 1: RO• + H–Br → RO–H + Br•. Propagation, étape 2, on one line: the alkene + Br• → the more
 * stable radical, Br on the CH₂, the single electron on the CH; + H–Br → the anti-Markovnikov product + Br•.
 * A new bond takes an electron from each side: two half arrows to it, between its two atoms.
 */
function radical() {
  const b = builder();
  // Amorçage.
  const [r1, o1, o2, r2] = [['R', 0], ['O', 40], ['O', 80], ['R', 120]].map(([el, x]) => b.atom(/** @type {string} */ (el), /** @type {number} */ (x), 0, 0, el === 'O' ? 2 : 0));
  b.bond(r1, o1); const oo = b.bond(o1, o2); b.bond(o2, r2);
  b.step(160, 240, 'hν ou Δ');
  b.text(270, 0, '2');
  b.bond(b.atom('R', 295, 0), b.atom('O', 335, 0, 0, 2, 1));
  // Propagation, étape 1.
  const ro = b.atom('O', 40, 160, 0, 2, 1);
  b.bond(b.atom('R', 0, 160), ro);
  b.plus(80, 160);
  const h1 = b.atom('H', 120, 160), br1 = b.atom('Br', 160, 160, 0, 3);
  const hbr1 = b.bond(h1, br1);
  b.step(200, 270, '', '', 160);
  const o6 = b.atom('O', 350, 160, 0, 2);
  b.bond(b.atom('R', 310, 160), o6); b.bond(o6, b.atom('H', 390, 160));
  b.plus(430, 160);
  b.atom('Br', 470, 160, 0, 3, 1);
  // Propagation, étape 2: Br• on the CH₂, the single electron on the CH; then the H of H–Br.
  const c3 = b.atom('C', 0, 330), c2 = b.atom('C', 34.64, 310), c1 = b.atom('C', 69.28, 330);
  b.bond(c3, c2); const pi = b.bond(c2, c1, 2);
  b.plus(110, 320);
  const br3 = b.atom('Br', 150, 320, 0, 3, 1);
  b.step(190, 260, '', '', 320);
  const k = [b.atom('C', 300, 330), b.atom('C', 334.64, 310, 0, 0, 1), b.atom('C', 369.28, 330), b.atom('Br', 369.28, 370, 0, 3)];
  k.slice(1).forEach((a, i) => b.bond(k[i], a));
  b.plus(410, 320);
  const h3 = b.atom('H', 450, 320), br6 = b.atom('Br', 490, 320, 0, 3);
  const hbr3 = b.bond(h3, br6);
  b.step(530, 600, '', '', 320);
  const n = [b.atom('C', 640, 330), b.atom('C', 674.64, 310), b.atom('C', 709.28, 330), b.atom('Br', 709.28, 370, 0, 3)];
  n.slice(1).forEach((a, i) => b.bond(n[i], a));
  b.plus(750, 320);
  b.atom('Br', 790, 320, 0, 3, 1);
  // Eleven half arrows.
  b.arrow({ bond: oo }, { atom: o1.id }, 1, 1);
  b.arrow({ bond: oo }, { atom: o2.id }, -1, 1);
  b.arrow({ mark: ro.rad[0] }, { between: [ro.id, h1.id] }, 1, 1);
  b.arrow({ bond: hbr1 }, { between: [ro.id, h1.id] }, -1, 1);
  b.arrow({ bond: hbr1 }, { atom: br1.id }, 1, 1);
  b.arrow({ mark: br3.rad[0] }, { between: [br3.id, c1.id] }, 1, 1);
  b.arrow({ bond: pi }, { between: [br3.id, c1.id] }, -1, 1);
  b.arrow({ bond: pi }, { atom: c2.id }, 1, 1);
  b.arrow({ mark: k[1].rad[0] }, { between: [k[1].id, h3.id] }, 1, 1);
  b.arrow({ bond: hbr3 }, { between: [k[1].id, h3.id] }, -1, 1);
  b.arrow({ bond: hbr3 }, { atom: br6.id }, 1, 1);
  const doc = b.done();
  const roles = ['homolysis', 'homolysis', 'radical', 'half', 'homolysis', 'radical', 'half', 'homolysis', 'radical', 'half', 'homolysis'];
  return {
    doc, roles: Object.fromEntries(doc.curvedArrows.map((c, i) => [c.id, roles[i]])),
    titles: ['Amorçage', 'Propagation, étape 1', 'Propagation, étape 2', 'Propagation, étape 2'],
    ids: { c1: c1.id, c2: c2.id, br3: br3.id, k, br1: br1.id, ro: ro.id },
  };
}
const answer = radical();
const found = (/** @type {(d: M.Doc) => void} */ f) => { const d = structuredClone(answer.doc); f(d); return checkMechanism(d, answer); };
const at = (/** @type {import('../src/mechanism/check.js').Finding} */ x) => `${x.code}${x.role ? `:${x.role}` : ''}@${x.step}`;
const F = /** @type {Record<string, any>} */ (fr.mechanism.findings);
const arrow = (/** @type {M.Doc} */ d, /** @type {number} */ k) => d.curvedArrows[k];

test('a mechanism on three lines: each line is an equation, its states and its steps', () => {
  const { arrows, states, steps, line } = M.regions(answer.doc);
  assert.equal(arrows.length, 4);
  // Étape 2 of the propagation is one line of two arrows, its radical between them (figure 7.12).
  assert.deepEqual(steps, [{ from: 0, to: 1 }, { from: 2, to: 3 }, { from: 4, to: 5 }, { from: 5, to: 6 }]);
  assert.deepEqual(line, [0, 0, 1, 1, 2, 2, 2]);
  assert.equal(states[4].length, 4); // the three carbons of propène and Br•
  // On one line, nothing changes: n arrows, n + 1 states, each arrow from one to the next.
  const one = M.regions(TEMPLATES.electrophilicAddition());
  assert.deepEqual([one.states.length, one.steps], [3, [{ from: 0, to: 1 }, { from: 1, to: 2 }]]);
});

test('figure 7.12 is right as drawn; its species have their names', () => {
  assert.deepEqual(found(() => {}), []);
  const name = (/** @type {string} */ id) => label(toGraph(answer.doc, M.component(answer.doc, id)));
  assert.equal(name(answer.ids.br3), 'Br•');
  assert.equal(name(answer.doc.atoms[0].id), 'ROOR');
  assert.equal(name(answer.ids.ro), 'RO•');
  assert.equal(name(answer.doc.atoms.find((a) => a.element === 'O' && a.x === 350)?.id ?? ''), 'ROH');
  assert.equal(name(answer.ids.k[1].id), 'un radical');
});

test('2 RO• is written with its coefficient; two RO• drawn are told to take it', () => {
  const [twice] = found((d) => {
    const o = M.addAtom(d, { element: 'O', x: 415, y: 0 });
    M.addBond(d, M.addAtom(d, { element: 'R', x: 375, y: 0 }).id, o.id);
    M.addMark(d, o.id, 'lonePair'); M.addMark(d, o.id, 'lonePair'); M.addMark(d, o.id, 'radical');
  });
  assert.equal(at(twice), 'twice@1');
  assert.equal(F.twice(twice.params), 'RO• est déjà dessiné : une seule fois, avec son coefficient devant (2 RO•).');
});

test('a half arrow where one electron moves, a full one where two do: both are told', () => {
  const [full] = found((d) => { arrow(d, 0).electrons = 2; });
  assert.equal(at(full), 'halfArrow:homolysis@1');
  assert.match(F.halfArrow(full.params), /Un seul électron/);
  assert.match(F.halfArrow({ electrons: 2 }), /^Deux électrons/);
});

test('each half arrow missing is said by what it does', () => {
  const [homolysis] = found((d) => M.removeCurvedArrow(d, arrow(d, 1).id));
  assert.equal(at(homolysis), 'missingArrow:homolysis@1');
  assert.match(F.missingArrow.homolysis(homolysis.params), /^Il manque la demi-flèche de la liaison O–O vers l’oxygène/);
  const [single] = found((d) => M.removeCurvedArrow(d, arrow(d, 2).id));
  assert.equal(at(single), 'missingArrow:radical@2');
  assert.match(F.missingArrow.radical(single.params), /électron célibataire de RO•/);
  const [half] = found((d) => M.removeCurvedArrow(d, arrow(d, 3).id));
  assert.equal(at(half), 'missingArrow:half@2');
  assert.match(F.missingArrow.half(half.params), /liaison H–Br vers la liaison en formation/);
  const [pi] = found((d) => M.removeCurvedArrow(d, arrow(d, 7).id));
  assert.match(F.missingArrow.homolysis(pi.params), /liaison C=C vers le carbone/);
});

test('Br• goes to the carbon with more H, so that the more substituted radical forms (anti-Markovnikov)', () => {
  const [wrong] = found((d) => { arrow(d, 5).to = { between: [answer.ids.br3, answer.ids.c2] }; arrow(d, 6).to = { between: [answer.ids.br3, answer.ids.c2] }; arrow(d, 7).to = { atom: answer.ids.c1 }; });
  assert.equal(at(wrong), 'wrongTarget:radical@3');
  assert.match(F.wrongTarget.radical(wrong.params), /radical le plus substitué/);
});

test('the dot of a radical forgotten, or on the wrong carbon, is told; a state is named by its line', () => {
  const [dot] = found((d) => { d.marks = d.marks.filter((m) => !(m.kind === 'radical' && m.atom === answer.ids.k[1].id)); });
  assert.equal(at(dot), 'radical@5');
  assert.match(F.radical(dot.params), /électron célibataire/);
  const [moved] = found((d) => { const mk = /** @type {M.Mark} */ (d.marks.find((x) => x.kind === 'radical' && x.atom === answer.ids.k[1].id)); mk.atom = answer.ids.k[2].id; });
  assert.equal(at(moved), 'radicalPosition@5');
  assert.match(F.radicalPosition(moved.params), /plus substitué/);
  const { steps } = M.regions(answer.doc);
  assert.equal(fr.mechanism.state(5, steps), 'Après l’étape 3');
  assert.equal(fr.mechanism.state(4, steps), 'Réactifs de l’étape 3');
  // With the titles of figure 7.12, a step and a state are said as the textbook says them.
  const { titles } = answer;
  assert.equal(fr.mechanism.step(3, titles), 'Propagation, étape 2');
  assert.deepEqual([4, 5, 6].map((k) => fr.mechanism.state(k, steps, titles)), ['Propagation, étape 2, réactifs', 'Propagation, étape 2, intermédiaire', 'Propagation, étape 2, produits']);
  assert.equal(fr.mechanism.state(1, steps, titles), 'Amorçage, produits');
  // One line keeps its words.
  const one = [{ from: 0, to: 1 }, { from: 1, to: 2 }];
  assert.deepEqual([0, 1, 2].map((k) => fr.mechanism.state(k, one)), ['Réactifs', 'Après l’étape 1', 'Produit']);
  assert.match(F.steps({ n: 4, lines: 4 }), /4 étapes, sur 4 lignes/);
});

// ---------- the generator ----------

const items = [1, 2, 3].flatMap((s) => series('radical-progressive', s).items);

test('the half arrows of R• + H–Br dropped under the +, where a student sees the middle: the C–H bond (reported 2026-12-01)', () => {
  // Hex-1-ène (then série Flèches 4, question 3; the series have changed since), propagation 2, H–Br under C•: the Br
  // of the radical's CH₂Br stands on the middle of C• and H, so the C–H bond is drawn under it, at (62, 33) from C•.
  // The student dropped both half arrows under the +, at (83, 30): there is drawn the C•–Br bond with the Br of HBr,
  // which both took. A radical takes the H drawn. The same drawing, found by its molecule and its side.
  const reported = /** @type {any} */ (Array.from({ length: 40 }, (_, k) => series('radical-arrows', k + 1).items).flat().find((i) => {
    if (i.alkene !== 'hex-1-ène') return false;
    const [c, h] = i.answer.doc.curvedArrows.filter((/** @type {any} */ ca) => 'between' in ca.to).at(-2).to.between.map((/** @type {string} */ id) => M.findAtom(i.answer.doc, id));
    return h.y > c.y;
  }));
  assert.ok(reported, 'hex-1-ène, H–Br under C•, in the first 40 series');
  const it = reported;
  const d = structuredClone(it.answer.doc);
  const [radical, bond] = d.curvedArrows.filter((ca) => 'between' in ca.to).slice(-2);
  const c = /** @type {M.Atom} */ (M.findAtom(d, /** @type {{between: string[]}} */ (radical.to).between[0]));
  const dropped = { x: c.x + 83, y: c.y + 30 };
  for (const ca of [radical, bond]) ca.to = { between: /** @type {[string, string]} */ (formingBond(d, atomsOf(d, ca.from), dropped)) };
  assert.equal(answerMechanism(it, d).verdict, 'right');
});

test('a bond forms between species on the same side of the same arrow, not with an atom of another line', () => {
  // Cyclopentène (then série Flèches 10), propagation 2: the middle of C• and the H of RO–H, a line above, lay 1.6
  // from where C•–H is drawn.
  const it = Array.from({ length: 40 }, (_, k) => series('radical-arrows', k + 1).items).flat().find((i) => i.alkene === 'cyclopentène');
  assert.ok(it);
  const d = it.answer.doc, L = layout(d);
  for (const ca of d.curvedArrows.filter((x) => 'between' in x.to)) {
    const p = /** @type {NonNullable<ReturnType<typeof arrowGeometry>>} */ (arrowGeometry(d, L, ca)).p3;
    for (const [dx, dy] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) {
      assert.deepEqual(formingBond(d, atomsOf(d, ca.from), { x: p.x + dx, y: p.y + dy })?.slice().sort(), [.../** @type {{between: string[]}} */ (ca.to).between].sort(), `${ca.id} ${dx} ${dy}`);
    }
  }
});

test('each generated radical addition passes its own check, on the three lines of figure 7.12', () => {
  for (const item of items) {
    assert.deepEqual(checkMechanism(item.answer.doc, item.answer), [], item.alkene);
    assert.equal(item.reagent, 'HBr (ROOR)');
    assert.match(item.product, /bromo/, item.alkene);
    if (item.style === 'product') {
      assert.deepEqual(item.answer.doc.reactionArrows.map((r) => [r.above, r.below]), [['ROOR', 'hν ou Δ']], item.alkene);
      continue;
    }
    const { doc, roles, titles } = item.answer;
    assert.deepEqual(Object.values(roles), ['homolysis', 'homolysis', 'radical', 'half', 'homolysis', 'radical', 'half', 'homolysis', 'radical', 'half', 'homolysis'], item.alkene);
    assert.ok(doc.curvedArrows.every((c) => c.electrons === 1), item.alkene);
    assert.deepEqual(M.regions(doc).line, [0, 0, 1, 1, 2, 2, 2], item.alkene);
    assert.deepEqual(titles, ['Amorçage', 'Propagation, étape 1', 'Propagation, étape 2', 'Propagation, étape 2']);
    // Each line under its title; 2 R–O•, hν ou Δ over the amorçage.
    assert.deepEqual(doc.texts.filter((t) => !['+', '2'].includes(t.text)).map((t) => t.text), ['Amorçage', 'Propagation, étape 1', 'Propagation, étape 2'], item.alkene);
    assert.ok(doc.texts.some((t) => t.text === '2'), item.alkene);
    assert.equal(M.regions(doc).arrows[0].above, 'hν ou Δ');
  }
});

test('radical items are drawn as the app draws them: bonds of 40, nothing on top of anything', () => {
  for (const { answer: { doc }, alkene } of items) {
    const at = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(doc, id));
    for (const b of doc.bonds) assert.ok(Math.abs(Math.hypot(at(b.a).x - at(b.b).x, at(b.a).y - at(b.b).y) - 40) < 0.5, alkene);
    for (const [i, p] of doc.atoms.entries()) for (const q of doc.atoms.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 30, alkene);
  }
});

test('each style of the radical addition asks what it should, said with the titles of figure 7.12', () => {
  for (const item of items) {
    const [first] = checkMechanism(item.given, item.answer, item.steps);
    const said = `${first.code}${first.role ? `:${first.role}` : ''}@${first.step}`;
    assert.equal(said, { arrows: 'missingArrow:homolysis@1', structures: 'missingSpecies@1', complete: 'missingArrow:homolysis@1', product: 'missingSpecies@1' }[item.style], `${item.style} ${item.alkene}`);
    // Structures: every line's reactants given, with their arrows, except the radical's, drawn by the student.
    if (item.style === 'structures') assert.equal(item.given.curvedArrows.length, 8, item.alkene);
  }
  const item = /** @type {import('../src/mechanism/generate.js').Item} */ (items.find((i) => i.style === 'arrows'));
  assert.match(answerMechanism(item, item.given).lines[0], /^Amorçage : Il manque la demi-flèche de la liaison O–O vers l’oxygène/);
  const steps = solution(item).steps;
  assert.equal(steps.length, 3);
  assert.ok(steps[0].startsWith('Amorçage') && steps[2].includes('anti-Markovnikov') && steps[2].includes(item.product));
});
