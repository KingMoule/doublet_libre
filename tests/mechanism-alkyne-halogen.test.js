import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { builder } from '../src/templates.js';
import { checkMechanism } from '../src/mechanism/check.js';
import { fr } from '../src/i18n/fr.js';
import { series } from '../src/mechanism/generate.js';
import { answerMechanism, solution } from '../src/mechanism/exercise.js';

/**
 * Two Br₂ on propyne. The textbook says only that the mechanism is the alkenes' (section 7.4.2), done twice (p. 346);
 * as the course teaches it, the bridged ion forms at the first addition only: after it, the Br already there crowd
 * the double bond, and the second addition goes through a classical carbocation.
 * Première addition, as figure 7.23: π to the nearer Br, Br–Br to the farther: the vinyl carbocation, Br on the
 * CH, + on the other carbon; a lone pair of that Br closes the bridge on C⁺; Br⁻ opens it on the more substituted
 * carbon, the C–Br⁺ bond to Br⁺: the 1,2-dibromoalkene, its two Br on either side (anti). Deuxième addition: π to
 * the nearer Br, which bonds to the carbon with more H; Br–Br to the farther; Br⁻ on the carbocation, which carries
 * the CH₃ and a Br: the tetrabromide.
 */
export function twoBr2() {
  const b = builder();
  // Première addition.
  const p = [b.atom('C', 0, 0), b.atom('C', 40, 0), b.atom('C', 80, 0)];
  b.bond(p[0], p[1]); const pi1 = b.bond(p[1], p[2], 3);
  b.plus(105);
  const near1 = b.atom('Br', 130, 0, 0, 3), far1 = b.atom('Br', 170, 0, 0, 3);
  const brbr1 = b.bond(near1, far1);
  b.step(210, 280);
  const t = [b.atom('C', 320, 0), b.atom('C', 360, 0, 1), b.atom('C', 400, 0), b.atom('Br', 420, 34.64, 0, 3)];
  b.bond(t[0], t[1]); b.bond(t[1], t[2], 2); b.bond(t[2], t[3]);
  b.plus(445);
  b.atom('Br', 470, 0, -1, 4);
  b.step(510, 580);
  const k = [b.atom('C', 620, 0), b.atom('C', 660, 0), b.atom('C', 700, 0)];
  b.bond(k[0], k[1]); b.bond(k[1], k[2], 2);
  const bridge = b.atom('Br', 680, 34.64, 1, 2);
  const opens = b.bond(k[1], bridge); b.bond(k[2], bridge);
  b.plus(725);
  const ion1 = b.atom('Br', 750, 0, -1, 4);
  b.step(790, 860);
  const w = [b.atom('C', 900, 20), b.atom('C', 934.64, 0), b.atom('C', 969.28, 20), b.atom('Br', 934.64, -40, 0, 3), b.atom('Br', 969.28, 60, 0, 3)];
  b.bond(w[0], w[1]); b.bond(w[1], w[2], 2); b.bond(w[1], w[3]); b.bond(w[2], w[4]);
  // Deuxième addition.
  const q = [b.atom('C', 0, 220), b.atom('C', 34.64, 200), b.atom('C', 69.28, 220), b.atom('Br', 34.64, 160, 0, 3), b.atom('Br', 103.92, 200, 0, 3)];
  b.bond(q[0], q[1]); const pi2 = b.bond(q[1], q[2], 2); b.bond(q[1], q[3]); b.bond(q[2], q[4]);
  b.plus(130, 200);
  const near2 = b.atom('Br', 155, 200, 0, 3), far2 = b.atom('Br', 195, 200, 0, 3);
  const brbr2 = b.bond(near2, far2);
  b.step(235, 305, '', '', 200);
  const n = [b.atom('C', 345, 220), b.atom('C', 379.64, 200, 1), b.atom('C', 414.28, 220), b.atom('Br', 379.64, 160, 0, 3), b.atom('Br', 448.92, 200, 0, 3), b.atom('Br', 414.28, 260, 0, 3)];
  b.bond(n[0], n[1]); b.bond(n[1], n[2]); b.bond(n[1], n[3]); b.bond(n[2], n[4]); b.bond(n[2], n[5]);
  b.plus(485, 200);
  const ion2 = b.atom('Br', 510, 200, -1, 4);
  b.step(550, 620, '', '', 200);
  const m = [b.atom('C', 660, 220), b.atom('C', 694.64, 200), b.atom('C', 729.28, 220), b.atom('Br', 694.64, 160, 0, 3), b.atom('Br', 694.64, 240, 0, 3), b.atom('Br', 763.92, 200, 0, 3), b.atom('Br', 729.28, 260, 0, 3)];
  b.bond(m[0], m[1]); b.bond(m[1], m[2]); b.bond(m[1], m[3]); b.bond(m[1], m[4]); b.bond(m[2], m[5]); b.bond(m[2], m[6]);
  // Première addition: the carbocation, the bridge, its opening.
  b.arrow({ bond: pi1 }, { atom: near1.id });
  b.arrow({ bond: brbr1 }, { atom: far1.id });
  b.arrow({ mark: t[3].lp[0] }, { atom: t[1].id });
  b.arrow({ mark: ion1.lp[0] }, { atom: k[1].id });
  b.arrow({ bond: opens }, { atom: bridge.id });
  // Deuxième addition: a classical carbocation.
  b.arrow({ bond: pi2 }, { atom: near2.id });
  b.arrow({ bond: brbr2 }, { atom: far2.id });
  b.arrow({ mark: ion2.lp[0] }, { atom: n[1].id });
  const doc = b.done();
  return {
    doc, roles: Object.fromEntries(doc.curvedArrows.map((c, i) => [c.id, ['pi', 'leaving', 'bridge', 'open', 'leaving', 'pi', 'leaving', 'attack'][i]])),
    titles: ['Première addition', 'Première addition', 'Première addition', 'Deuxième addition', 'Deuxième addition'],
    atoms: { t, k, n },
  };
}
const answer = twoBr2();
const found = (/** @type {(d: M.Doc) => void} */ f) => { const d = structuredClone(answer.doc); f(d); return checkMechanism(d, answer); };
const at = (/** @type {import('../src/mechanism/check.js').Finding} */ x) => `${x.code}${x.role ? `:${x.role}` : ''}@${x.step}`;

test('two Br₂ on propyne: the vinyl carbocation, the bridged ion, then a classical carbocation, right as drawn', () => {
  assert.deepEqual(found(() => {}), []);
  assert.deepEqual(M.regions(answer.doc).line, [0, 0, 0, 0, 1, 1, 1]);
  const [bridge] = found((d) => M.removeCurvedArrow(d, d.curvedArrows[2].id));
  assert.equal(at(bridge), 'missingArrow:bridge@2');
  assert.equal(fr.mechanism.step(2, answer.titles), 'Première addition');
});

test('the first carbocation and the second: each + where the textbook puts it', () => {
  const [first] = found((d) => { /** @type {M.Atom} */ (M.findAtom(d, answer.atoms.t[1].id)).charge = 0; /** @type {M.Atom} */ (M.findAtom(d, answer.atoms.t[2].id)).charge = 1; });
  assert.equal(at(first), 'cationPosition@1');
  const [second] = found((d) => { /** @type {M.Atom} */ (M.findAtom(d, answer.atoms.n[1].id)).charge = 0; /** @type {M.Atom} */ (M.findAtom(d, answer.atoms.n[2].id)).charge = 1; });
  assert.equal(at(second), 'cationPosition@5');
  const [opened] = found((d) => { d.curvedArrows[3].to = { atom: answer.atoms.k[2].id }; });
  assert.equal(at(opened), 'wrongTarget:open@3');
});

// ---------- the generator ----------

const items = [1, 2, 3].flatMap((s) => series('alkynehalogenation-progressive', s).items);

test('each generated Br₂ passes its own check: the carbocation, the bridge, then for two equivalents a classical carbocation', () => {
  assert.ok(items.some((i) => i.once) && items.some((i) => !i.once));
  for (const item of items) {
    assert.deepEqual(checkMechanism(item.answer.doc, item.answer), [], item.alkene);
    assert.equal(item.reagent, item.once ? 'Br₂ (1 éq.)' : 'Br₂ (2 éq.)');
    // One equivalent: the dibromoalkene; two: the tetrabromide.
    assert.match(item.product, item.once ? /dibromo\S*ène$/ : /tétrabromo/, item.alkene);
    if (item.style === 'product') continue;
    const { doc, roles, titles } = item.answer;
    const n = item.once ? 5 : 8;
    assert.deepEqual(Object.values(roles), ['pi', 'leaving', 'bridge', 'open', 'leaving', 'pi', 'leaving', 'attack'].slice(0, n), item.alkene);
    assert.deepEqual(M.regions(doc).line, [0, 0, 0, 0, 1, 1, 1].slice(0, item.once ? 4 : 7), item.alkene);
    assert.deepEqual(titles, item.once ? undefined : ['Première addition', 'Première addition', 'Première addition', 'Deuxième addition', 'Deuxième addition']);
    // One bridge, at the first addition only; for two equivalents a second carbocation, on a carbon that carries a Br.
    assert.equal(doc.atoms.filter((a) => a.element === 'Br' && a.charge === 1).length, 1, item.alkene);
    const cations = doc.atoms.filter((a) => a.element === 'C' && a.charge === 1);
    assert.equal(cations.length, item.once ? 1 : 2, item.alkene);
    if (!item.once) assert.ok(M.neighbors(doc, cations[1].id).some((m) => M.findAtom(doc, m)?.element === 'Br'), item.alkene);
  }
});

test('two Br₂ items are drawn as the app draws them: bonds of 40, nothing on top of anything', () => {
  assert.ok(items.length >= 20);
  for (const { answer: { doc }, alkene } of items) {
    const at = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(doc, id));
    for (const b of doc.bonds) assert.ok(Math.abs(Math.hypot(at(b.a).x - at(b.b).x, at(b.a).y - at(b.b).y) - 40) < 0.5, alkene);
    for (const [i, p] of doc.atoms.entries()) for (const q of doc.atoms.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 30, alkene);
  }
});

test('each style of two Br₂ asks what it should; the solution tells both additions', () => {
  for (const item of items) {
    const [first] = checkMechanism(item.given, item.answer, item.steps);
    assert.equal(at(first), { arrows: 'missingArrow:pi@1', structures: 'missingSpecies@1', complete: 'missingArrow:pi@1', product: 'missingSpecies@1' }[item.style], `${item.style} ${item.alkene}`);
  }
  const item = /** @type {import('../src/mechanism/generate.js').Item} */ (items.find((i) => i.style === 'arrows' && !i.once));
  assert.equal(answerMechanism(item, item.given).lines[0], 'Première addition : Il manque la flèche du doublet π vers le Br le plus proche de Br₂ (δ+).');
  const steps = solution(item).steps;
  assert.equal(steps.length, 2);
  assert.ok(steps[0].includes('bromonium') && steps[1].includes('encombr') && steps[1].includes(item.product));
  // One equivalent: one line, untitled; the solution stops at the dibromoalkene.
  const once = /** @type {import('../src/mechanism/generate.js').Item} */ (items.find((i) => i.style === 'arrows' && i.once));
  assert.equal(answerMechanism(once, once.given).lines[0], 'Étape 1 : Il manque la flèche du doublet π vers le Br le plus proche de Br₂ (δ+).');
  const [first, last] = solution(once).steps;
  assert.ok(first.includes('bromonium') && last.includes('un seul équivalent') && last.includes(once.product));
  for (const i of items.filter((j) => j.style === 'product' && j.once)) assert.match(solution(i).steps[0], /un seul équivalent/);
});
