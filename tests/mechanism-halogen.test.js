import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { builder } from '../src/templates.js';
import { checkMechanism } from '../src/mechanism/check.js';
import { fr } from '../src/i18n/fr.js';
import { series } from '../src/mechanism/generate.js';
import { answerMechanism, solution } from '../src/mechanism/exercise.js';

/**
 * The bromination of 2-méthylpropène as the textbook draws it (figures 7.23 and 7.24), in three steps. Step 1: the
 * π bond attacks the nearer Br of Br₂, polarised by induction; the Br–Br bond goes to the farther Br: the
 * carbocation, Br on the CH₂, + on the more substituted carbon (in brackets in the figure: it does not keep the
 * octet), and Br⁻. Step 2, within the carbocation: a lone pair of its Br closes the bridge on C⁺: the bromonium ion
 * (a ring of three, Br⁺). Step 3: Br⁻ attacks the more substituted carbon of the bridge, which opens toward Br⁺.
 * Atoms: c1 CH₂, c2 C(CH₃)₂.
 */
function bromination() {
  const b = builder();
  const alkene = (/** @type {number} */ x) => [[x, 20], [x + 34.64, 0], [x + 69.28, 20], [x + 34.64, -40]].map(([cx, cy]) => b.atom('C', cx, cy));
  const [c1, c2, c3, c4] = alkene(0);
  const pi = b.bond(c1, c2, 2);
  b.bond(c2, c3); b.bond(c2, c4);
  const near = b.atom('Br', 130, 0, 0, 3), far = b.atom('Br', 170, 0, 0, 3);
  const brbr = b.bond(near, far);
  b.step(220, 290);
  // The carbocation: Br on the CH₂, its three lone pairs; + on the other carbon.
  const t = [b.atom('C', 320, 20), b.atom('C', 354.64, 0, 1), b.atom('C', 389.28, 20), b.atom('C', 354.64, -40)];
  b.bond(t[0], t[1]); b.bond(t[1], t[2]); b.bond(t[1], t[3]);
  const held = b.atom('Br', 320, 60, 0, 3);
  b.bond(t[0], held);
  const bromide1 = b.atom('Br', 440, 0, -1, 4);
  b.step(480, 550);
  // The bromonium ion: the bridge under the C–C bond, at the top of an equilateral triangle.
  const k = alkene(600);
  b.bond(k[0], k[1]); b.bond(k[1], k[2]); b.bond(k[1], k[3]);
  const bridge = b.atom('Br', 634.64, 40, 1, 2);
  b.bond(k[0], bridge);
  const opens = b.bond(k[1], bridge);
  const bromide = b.atom('Br', 720, 0, -1, 4);
  b.step(760, 830);
  const p = alkene(880);
  b.bond(p[0], p[1]); b.bond(p[1], p[2]); b.bond(p[1], p[3]);
  b.bond(p[0], b.atom('Br', 845.36, 0, 0, 3));
  b.bond(p[1], b.atom('Br', 914.64, 40, 0, 3));
  b.arrow({ bond: pi }, { atom: near.id });
  b.arrow({ bond: brbr }, { atom: far.id });
  b.arrow({ mark: held.lp[0] }, { atom: t[1].id });
  b.arrow({ mark: bromide.lp[0] }, { atom: k[1].id });
  b.arrow({ bond: opens }, { atom: bridge.id });
  const doc = b.done();
  return {
    doc, ids: { c1: c1.id, c2: c2.id, near, far, k, t, bridge: bridge.id, bromide: bromide.id, bromide1: bromide1.id },
    roles: Object.fromEntries(doc.curvedArrows.map((c, i) => [c.id, ['pi', 'leaving', 'bridge', 'open', 'leaving'][i]])),
  };
}
const answer = bromination();
/** What the check finds, changed by f: code, role, step. @param {(d: M.Doc) => void} f */
const found = (f) => { const d = structuredClone(answer.doc); f(d); return checkMechanism(d, answer); };
const at = (/** @type {import('../src/mechanism/check.js').Finding} */ x) => `${x.code}${x.role ? `:${x.role}` : ''}@${x.step}`;
const F = /** @type {Record<string, any>} */ (fr.mechanism.findings);
const arrow = (/** @type {M.Doc} */ d, /** @type {number} */ k) => d.curvedArrows[k];

test('the bromination of figures 7.23 and 7.24 is right as drawn, in three steps', () => {
  assert.deepEqual(found(() => {}), []);
  // The π bond drawn to the C–Br bond it forms.
  assert.deepEqual(found((d) => { arrow(d, 0).to = { between: [answer.ids.c1, answer.ids.near.id] }; }), []);
  assert.equal(M.regions(answer.doc).arrows.length, 3);
});

test('step 1: two arrows to the carbocation, Br on the CH₂, + on the more substituted carbon', () => {
  const [pi] = found((d) => M.removeCurvedArrow(d, arrow(d, 0).id));
  assert.equal(at(pi), 'missingArrow:pi@1');
  assert.equal(F.missingArrow.pi(pi.params), 'Il manque la flèche du doublet π vers le Br le plus proche de Br₂ (δ+).');
  const [leaving] = found((d) => M.removeCurvedArrow(d, arrow(d, 1).id));
  assert.equal(at(leaving), 'missingArrow:leaving@1');
  assert.equal(F.missingArrow.leaving(leaving.params), 'Il manque la flèche de la liaison Br–Br vers le brome : sans elle, le Br aurait deux liaisons.');
  const [moved] = found((d) => { /** @type {M.Atom} */ (M.findAtom(d, answer.ids.t[1].id)).charge = 0; /** @type {M.Atom} */ (M.findAtom(d, answer.ids.t[0].id)).charge = 1; });
  assert.equal(at(moved), 'cationPosition@1');
  assert.equal(F.cationPosition({ ...moved.params, reaction: 'halogenation' }), 'Le Br se lie au carbone de la double liaison qui porte le plus de H : le carbocation le plus substitué, le plus stable, se forme.');
  const [gone] = found((d) => M.removeAtom(d, answer.ids.bromide1));
  assert.equal(F.missingSpecies(gone.params), 'Il manque Br⁻ : ce qui se forme à une étape reste dessiné jusqu’à ce qu’il réagisse.');
});

test('step 2: a lone pair of the Br closes the bridge on C⁺, the bromonium ion', () => {
  const [none] = found((d) => M.removeCurvedArrow(d, arrow(d, 2).id));
  assert.equal(at(none), 'missingArrow:bridge@2');
  assert.match(F.missingArrow.bridge(none.params), /ferme le pont/);
  const [astray] = found((d) => { arrow(d, 2).to = { atom: answer.ids.t[2].id }; });
  assert.equal(at(astray), 'wrongTarget:bridge@2');
  const [noPlus] = found((d) => { /** @type {M.Atom} */ (M.findAtom(d, answer.ids.bridge)).charge = 0; });
  assert.equal(at(noPlus), 'charge@2');
  assert.match(F.charge(noPlus.params), /le brome du pont, à deux liaisons, porte une charge +/);
  const [ion] = found((d) => { for (const id of [...answer.ids.k.map((a) => a.id), answer.ids.bridge]) M.removeAtom(d, id); });
  assert.match(F.missingSpecies(ion.params), /^Il manque l’ion ponté/);
});

test('step 3: Br⁻ opens the bridge on the more substituted carbon (figure 7.24)', () => {
  const [wrong] = found((d) => { arrow(d, 3).to = { atom: answer.ids.k[0].id }; });
  assert.equal(at(wrong), 'wrongTarget:open@3');
  assert.match(F.wrongTarget.open(wrong.params), /^Br⁻ attaque le carbone le plus substitué de l’ion ponté/);
  const [opens] = found((d) => M.removeCurvedArrow(d, arrow(d, 4).id));
  assert.equal(at(opens), 'missingArrow:leaving@3');
  assert.equal(F.missingArrow.leaving(opens.params), 'Il manque la flèche de la liaison C–Br vers le brome : sans elle, le C aurait cinq liaisons.');
  // HX keeps its words: the π bond toward the H, H–Br toward Br, the H on the carbon with more H.
  assert.equal(F.missingArrow.pi({ target: 'HBr', el: 'H' }), 'Il manque la flèche du doublet π vers le H de HBr.');
  assert.equal(F.missingArrow.leaving({ el: 'Br', bond: 'H–Br' }), 'Il manque la flèche de la liaison H–Br vers le brome : sans elle, le H aurait deux liaisons.');
  assert.match(F.cationPosition({ charged: 'C+', reaction: 'hx' }), /^Le H se lie/);
});

// ---------- the generator ----------

const items = [1, 2, 3].flatMap((s) => series('halogenation-progressive', s).items);

test('each generated addition of X₂ passes its own check, drawn as figure 7.23 draws it', () => {
  for (const item of items) {
    assert.deepEqual(checkMechanism(item.answer.doc, item.answer), [], item.alkene);
    assert.match(item.reagent, /^(Br|Cl)₂$/, item.alkene);
    assert.match(item.product, /di(bromo|chloro)/, item.alkene);
    if (item.style === 'product') continue;
    const { doc, roles } = item.answer;
    assert.deepEqual(Object.values(roles), ['pi', 'leaving', 'bridge', 'open', 'leaving'], item.alkene);
    // Figure 7.23 in three steps: the carbocation, X on the carbon with more H, then the bridge, then its opening.
    assert.equal(doc.reactionArrows.length, 3, item.alkene);
    const cation = /** @type {M.Atom} */ (doc.atoms.find((a) => a.element === 'C' && a.charge === 1));
    assert.ok(M.neighbors(doc, cation.id).some((n) => M.neighbors(doc, n).some((m) => M.findAtom(doc, m)?.element === item.x)), item.alkene);
    // The bridge: X⁺ in a ring of three, with two lone pairs.
    const plus = /** @type {M.Atom} */ (doc.atoms.find((a) => a.element === item.x && a.charge === 1));
    assert.ok(plus && M.neighbors(doc, plus.id).length === 2, item.alkene);
    assert.equal(doc.marks.filter((m) => m.atom === plus.id && m.kind === 'lonePair').length, 2, item.alkene);
    // X–X polarised by induction: δ+ on the nearer X, δ− on the farther, drawn but not asked.
    assert.deepEqual(doc.marks.filter((m) => m.kind === 'partial').map((m) => m.value), ['δ+', 'δ−'], item.alkene);
  }
});

test('X₂ items are drawn as the app draws them: bonds of 40, nothing on top of anything', () => {
  for (const { answer: { doc }, alkene } of items) {
    const at = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(doc, id));
    for (const b of doc.bonds) assert.ok(Math.abs(Math.hypot(at(b.a).x - at(b.b).x, at(b.a).y - at(b.b).y) - 40) < 0.5, alkene);
    for (const [i, p] of doc.atoms.entries()) for (const q of doc.atoms.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 30, alkene);
  }
});

test('each style of X₂ asks what it should; the answer and the solution tell the bridge and the anti addition', () => {
  for (const item of items) {
    const [first] = checkMechanism(item.given, item.answer, item.steps);
    const said = `${first.code}${first.role ? `:${first.role}` : ''}@${first.step}`;
    assert.equal(said, { arrows: 'missingArrow:pi@1', structures: 'missingSpecies@1', complete: 'missingArrow:pi@1', product: 'missingSpecies@1' }[item.style], `${item.style} ${item.alkene}`);
    if (item.style === 'structures') assert.equal(item.given.curvedArrows.length, 2, item.alkene);
  }
  // In a chain: three steps; on a ring, a fourth says the anti addition by the wedges (mechanism-stereo.test.js).
  const item = /** @type {import('../src/mechanism/generate.js').Item} */ (items.find((i) => i.style === 'arrows' && !i.answer.stereo?.length));
  assert.match(answerMechanism(item, item.given).lines[0], /^Étape 1 : Il manque la flèche du doublet π vers le (Br|Cl) le plus proche de (Br|Cl)₂ \(δ\+\)\.$/);
  const steps = solution(item).steps;
  assert.equal(steps.length, 3);
  assert.ok(steps[0].includes('carbocation') && steps[1].includes('ponté') && steps[2].includes('anti') && steps[2].includes(item.product));
});
