import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { builder } from '../src/templates.js';
import { checkMechanism } from '../src/mechanism/check.js';
import { fr } from '../src/i18n/fr.js';
import { series } from '../src/mechanism/generate.js';
import { answerMechanism, solution } from '../src/mechanism/exercise.js';

/**
 * Two HBr on propyne, as figure 7.35 draws it, on two lines. Première addition: the π bond to the H of HBr on the
 * carbon with more H, H–Br to Br: the secondary vinyl carbocation, its C⁺ linear, and Br⁻; Br⁻ on C⁺: the vinyl
 * bromide. Deuxième addition: the same on the vinyl bromide, the H again on the CH₂: the carbocation on the carbon
 * that carries the Br (stabilised by resonance), then the geminal dibromide, 2,2-dibromopropane.
 */
function twoHBr() {
  const b = builder();
  // Première addition.
  const p = [b.atom('C', 0, 0), b.atom('C', 40, 0), b.atom('C', 80, 0)];
  b.bond(p[0], p[1]); const pi1 = b.bond(p[1], p[2], 3);
  b.plus(105);
  const h1 = b.atom('H', 130, 0), x1 = b.atom('Br', 170, 0, 0, 3);
  const hx1 = b.bond(h1, x1);
  b.step(210, 280);
  const v = [b.atom('C', 320, 0), b.atom('C', 360, 0, 1), b.atom('C', 400, 0)];
  b.bond(v[0], v[1]); b.bond(v[1], v[2], 2);
  b.plus(425);
  const br1 = b.atom('Br', 450, 0, -1, 4);
  b.step(490, 560);
  const w = [b.atom('C', 600, 20), b.atom('C', 634.64, 0), b.atom('C', 669.28, 20), b.atom('Br', 634.64, -40, 0, 3)];
  b.bond(w[0], w[1]); b.bond(w[1], w[2], 2); b.bond(w[1], w[3]);
  // Deuxième addition.
  const q = [b.atom('C', 0, 220), b.atom('C', 34.64, 200), b.atom('C', 69.28, 220), b.atom('Br', 34.64, 160, 0, 3)];
  b.bond(q[0], q[1]); const pi2 = b.bond(q[1], q[2], 2); b.bond(q[1], q[3]);
  b.plus(95, 200);
  const h2 = b.atom('H', 120, 200), x2 = b.atom('Br', 160, 200, 0, 3);
  const hx2 = b.bond(h2, x2);
  b.step(200, 270, '', '', 200);
  const k = [b.atom('C', 310, 220), b.atom('C', 344.64, 200, 1), b.atom('C', 379.28, 220), b.atom('Br', 344.64, 160, 0, 3)];
  b.bond(k[0], k[1]); b.bond(k[1], k[2]); b.bond(k[1], k[3]);
  b.plus(405, 200);
  const br2 = b.atom('Br', 430, 200, -1, 4);
  b.step(470, 540, '', '', 200);
  const n = [b.atom('C', 580, 220), b.atom('C', 614.64, 200), b.atom('C', 649.28, 220), b.atom('Br', 614.64, 160, 0, 3), b.atom('Br', 614.64, 240, 0, 3)];
  b.bond(n[0], n[1]); b.bond(n[1], n[2]); b.bond(n[1], n[3]); b.bond(n[1], n[4]);
  // The π bond to the C–H bond it forms on the carbon with more H, as for HX on an alkene.
  b.arrow({ bond: pi1 }, { between: [p[2].id, h1.id] });
  b.arrow({ bond: hx1 }, { atom: x1.id });
  b.arrow({ mark: br1.lp[0] }, { atom: v[1].id });
  b.arrow({ bond: pi2 }, { between: [q[2].id, h2.id] });
  b.arrow({ bond: hx2 }, { atom: x2.id });
  b.arrow({ mark: br2.lp[0] }, { atom: k[1].id });
  const doc = b.done();
  return {
    doc, roles: Object.fromEntries(doc.curvedArrows.map((c, i) => [c.id, ['pi', 'leaving', 'attack', 'pi', 'leaving', 'attack'][i]])),
    titles: ['Première addition', 'Première addition', 'Deuxième addition', 'Deuxième addition'],
    ids: { p, h1, q, h2, k },
  };
}
const answer = twoHBr();
const found = (/** @type {(d: M.Doc) => void} */ f) => { const d = structuredClone(answer.doc); f(d); return checkMechanism(d, answer); };
const at = (/** @type {import('../src/mechanism/check.js').Finding} */ x) => `${x.code}${x.role ? `:${x.role}` : ''}@${x.step}`;
const F = /** @type {Record<string, any>} */ (fr.mechanism.findings);
const arrow = (/** @type {M.Doc} */ d, /** @type {number} */ k) => d.curvedArrows[k];

test('two HBr on propyne (figure 7.35): right as drawn, the π bond to the H or to the C–H bond it forms', () => {
  assert.deepEqual(found(() => {}), []);
  assert.deepEqual(found((d) => { arrow(d, 0).to = { atom: answer.ids.h1.id }; arrow(d, 3).to = { atom: answer.ids.h2.id }; }), []);
  const { steps, line } = M.regions(answer.doc);
  assert.deepEqual(line, [0, 0, 0, 1, 1, 1]);
  assert.deepEqual(steps, [{ from: 0, to: 1 }, { from: 1, to: 2 }, { from: 3, to: 4 }, { from: 4, to: 5 }]);
});

test('each addition puts the H on the carbon with more H; the second C⁺ is the one that carries the Br', () => {
  const [first] = found((d) => { arrow(d, 0).to = { between: [answer.ids.p[1].id, answer.ids.h1.id] }; });
  assert.equal(at(first), 'markovnikovArrow:pi@1');
  const [second] = found((d) => { arrow(d, 3).to = { between: [answer.ids.q[1].id, answer.ids.h2.id] }; });
  assert.equal(at(second), 'markovnikovArrow:pi@3');
  const [plus] = found((d) => { /** @type {M.Atom} */ (M.findAtom(d, answer.ids.k[1].id)).charge = 0; /** @type {M.Atom} */ (M.findAtom(d, answer.ids.k[2].id)).charge = 1; });
  assert.equal(at(plus), 'cationPosition@4');
  assert.equal(fr.mechanism.state(4, M.regions(answer.doc).steps, answer.titles), 'Deuxième addition, intermédiaire');
  assert.equal(F.missingArrow.pi({ target: 'HBr', el: 'H' }), 'Il manque la flèche du doublet π vers le H de HBr.');
});

// ---------- the generator ----------

const items = [1, 2, 3].flatMap((s) => series('alkynehx-progressive', s).items);

test('each generated HX passes its own check: one equivalent, the first line; two, the two lines of figure 7.35', () => {
  assert.ok(items.some((i) => i.once) && items.some((i) => !i.once));
  for (const item of items) {
    assert.deepEqual(checkMechanism(item.answer.doc, item.answer), [], item.alkene);
    // As the textbook writes them (figure 7.34, exercise 7.33).
    assert.match(item.reagent, item.once ? /^H(Br|Cl) \(1 éq\.\)$/ : /^H(Br|Cl) \(2 éq\.\)$/, item.alkene);
    assert.match(item.alkene, /yne$/, item.alkene);
    // One equivalent: the vinyl halide; two: the geminal dihalide.
    assert.match(item.product, item.once ? /(bromo|chloro)\S*ène$/ : /di(bromo|chloro)/, item.alkene);
    if (item.style === 'product') continue;
    const { doc, roles, titles } = item.answer;
    const n = item.once ? 3 : 6;
    assert.deepEqual(Object.values(roles), ['pi', 'leaving', 'attack', 'pi', 'leaving', 'attack'].slice(0, n), item.alkene);
    assert.deepEqual(M.regions(doc).line, [0, 0, 0, 1, 1, 1].slice(0, n), item.alkene);
    assert.deepEqual(titles, item.once ? undefined : ['Première addition', 'Première addition', 'Deuxième addition', 'Deuxième addition']);
    // The vinyl carbocation keeps its C⁺ straight (sp); the second C⁺ carries the X.
    const cations = doc.atoms.filter((a) => a.element === 'C' && a.charge === 1);
    assert.equal(cations.length, n / 3, item.alkene);
    if (!item.once) assert.ok(M.neighbors(doc, cations[1].id).some((m) => M.findAtom(doc, m)?.element === item.x), item.alkene);
  }
});

test('two HX items are drawn as the app draws them: bonds of 40, nothing on top of anything', () => {
  for (const { answer: { doc }, alkene } of items) {
    const at = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(doc, id));
    for (const b of doc.bonds) assert.ok(Math.abs(Math.hypot(at(b.a).x - at(b.b).x, at(b.a).y - at(b.b).y) - 40) < 0.5, alkene);
    for (const [i, p] of doc.atoms.entries()) for (const q of doc.atoms.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 30, alkene);
  }
});

test('each style of two HX asks what it should; the solution tells both additions', () => {
  for (const item of items) {
    const [first] = checkMechanism(item.given, item.answer, item.steps);
    const said = `${first.code}${first.role ? `:${first.role}` : ''}@${first.step}`;
    assert.equal(said, { arrows: 'missingArrow:pi@1', structures: 'missingSpecies@1', complete: 'missingArrow:pi@1', product: 'missingSpecies@1' }[item.style], `${item.style} ${item.alkene}`);
  }
  const item = /** @type {import('../src/mechanism/generate.js').Item} */ (items.find((i) => i.style === 'arrows' && !i.once));
  assert.match(answerMechanism(item, item.given).lines[0], /^Première addition : Il manque la flèche du doublet π vers le H de H(Br|Cl)\.$/);
  const steps = solution(item).steps;
  assert.equal(steps.length, 2);
  assert.ok(steps[0].includes('vinylique') && steps[1].includes('géminal') && steps[1].includes(item.product));
  // One equivalent: one line, untitled; the solution stops at the vinyl halide.
  const once = /** @type {import('../src/mechanism/generate.js').Item} */ (items.find((i) => i.style === 'arrows' && i.once));
  assert.match(answerMechanism(once, once.given).lines[0], /^Étape 1 : Il manque la flèche du doublet π vers le H de H(Br|Cl)\.$/);
  const [first, last] = solution(once).steps;
  assert.ok(first.includes('vinylique') && last.includes('un seul équivalent') && last.includes(once.product));
  for (const i of items.filter((j) => j.style === 'product' && j.once)) assert.match(solution(i).steps[0], /un seul équivalent/);
});
