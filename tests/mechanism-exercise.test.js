import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { LEVELS, countsOf, series } from '../src/mechanism/generate.js';
import { atomsOf, checkMechanism } from '../src/mechanism/check.js';
import { answerMechanism, solution } from '../src/mechanism/exercise.js';
import { addition, fixes } from '../src/mechanism/reactions.js';
import { arrowGeometry, formingBond, layout } from '../src/render.js';

const SEEDS = [1, 2, 3, 4, 5];
const hx = SEEDS.flatMap((s) => series('hx-progressive', s).items);
const water = SEEDS.flatMap((s) => series('hydration-progressive', s).items);
const all = [...hx, ...water];
const steps = (/** @type {M.Doc} */ d) => d.reactionArrows.length;
// Every level once, seed 42.
const levels = LEVELS.map((level) => series(level, 42));

test('a level is a reaction and a style; a series is ten different alkenes, the same for the same seed', () => {
  // In the textbook's order: the alkanes (chapter 6) first.
  assert.deepEqual(LEVELS.slice(0, 2), ['alkanehalogenation-progressive', 'alkanehalogenation-arrows']);
  assert.ok(LEVELS.includes('hydration-product'));
  for (const { level, items } of levels) assert.equal(items.length, 10, level);
  // A series' link (#mecanisme-hydration-arrows-4821, #mecanisme-sn2-arrows-4821) reads letters, a digit after the
  // reaction's at most: editor.js, openLink.
  for (const level of LEVELS) assert.match(level, /^[a-z]+\d?-[a-z]+$/);
  const names = (/** @type {number} */ s) => series('hydration-progressive', s).items.map((i) => i.alkene);
  assert.deepEqual(names(7), names(7));
  assert.equal(new Set(names(7)).size, 10);
  assert.deepEqual(series('hx-progressive', 7).items.map((i) => i.style), ['arrows', 'arrows', 'arrows', 'structures', 'structures', 'structures', 'complete', 'complete', 'product', 'product']);
  assert.ok(series('hydration-product', 7).items.every((i) => i.style === 'product' && i.reaction === 'hydration'));
});

test('a Réactifs item never offers the same conditions twice (E1 and E2 of the alcohols both write H₂SO₄ conc., Δ)', () => {
  for (const { level, items } of [...levels, ...LEVELS.filter((l) => l.endsWith('-reagents')).flatMap((l) => SEEDS.map((s) => series(l, s)))]) {
    for (const { choices, alkene } of items) if (choices) assert.equal(new Set(choices.map((c) => c.text)).size, choices.length, `${level} ${alkene}: ${choices.map((c) => c.text).join(' | ')}`);
  }
});

test('every item has its solution, a drawing and its lines (reported 2026-12-20: Solution did nothing on a double dehydrohalogenation)', () => {
  for (const { level, items } of levels) for (const item of items) {
    const { doc, steps: said } = solution(item);
    assert.ok(doc.atoms.length && said.length && said.every((s) => typeof s === 'string' && s), `${level} ${item.alkene}`);
  }
});

test('every level draws valid documents: each arrow on a lone pair, a bond or an atom that is there (validateDoc)', () => {
  // HS⁻ was once drawn without its lone pairs (no S in generate.js PAIRS), its arrow starting on none: each item still
  // passed its own check.
  for (const { level, items } of levels) for (const { given, answer, alkene } of items) {
    for (const d of [given, answer.doc]) assert.deepEqual(M.validateDoc(d), [], `${level} ${alkene}`);
  }
});

test('where two half arrows meet, a bond forming, nothing else is drawn: no + nor another atom (SPEC, Flèches courbes)', () => {
  // Reported 2026-11-30: the middle of the two atoms fell on the + between the molecules, or on the Br next to the
  // carbon, as if the bond formed with it.
  const seg = (/** @type {{x: number, y: number}} */ p, /** @type {M.Atom} */ a, /** @type {M.Atom} */ b) => {
    const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
  };
  const crowded = [], taken = [], crossing = [];
  let meetings = 0;
  for (const { level, items } of levels) for (const { answer: { doc }, alkene } of items) {
    const L = layout(doc);
    for (const ca of doc.curvedArrows) {
      if (!('between' in ca.to)) continue;
      meetings++;
      const { p3: p, c1, c2, raw0 } = /** @type {NonNullable<ReturnType<typeof arrowGeometry>>} */ (arrowGeometry(doc, L, ca)), pair = ca.to.between;
      const at = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(doc, id));
      // Drawn off the middle of its two atoms, round what lies there, the arc bulges on that side (defaultBend). Seen
      // 2026-12-01 (phase 54): ethylcyclobutane + Br₂, the point went under the ring, the radical's half arrow over it.
      const shift = { x: p.x - (at(pair[0]).x + at(pair[1]).x) / 2, y: p.y - (at(pair[0]).y + at(pair[1]).y) / 2 };
      const bulge = { x: (c1.x + c2.x - raw0.x - p.x) / 2, y: (c1.y + c2.y - raw0.y - p.y) / 2 };
      if (Math.hypot(shift.x, shift.y) >= 0.5 && bulge.x * shift.x + bulge.y * shift.y <= 0) crossing.push(`${level} ${alkene}`);
      if (doc.atoms.some((t) => !pair.includes(t.id) && Math.hypot(t.x - p.x, t.y - p.y) < 30)
        || doc.texts.some((t) => Math.hypot(t.x - p.x, t.y - p.y) < 20)
        || doc.bonds.some((b) => seg(p, at(b.a), at(b.b)) < 10)) crowded.push(`${level} ${alkene}`);
      // Dropped there, where the student sees the other half arrow end, an arrow forms that bond. Reported 2026-12-01:
      // above the + of cyclohexane + Br₂ lies the middle of the far Br and another carbon of the ring, a bond of 140.
      const got = formingBond(doc, atomsOf(doc, ca.from), p);
      if (got?.slice().sort().join() !== [...pair].sort().join()) taken.push(`${level} ${alkene}: ${got?.join('–')}`);
    }
  }
  assert.ok(meetings > 100, `${meetings}`);
  assert.deepEqual(crowded, []);
  assert.deepEqual(taken, []);
  assert.deepEqual(crossing, []);
});

test('a series of 25: never twice the same question, Progressif stretched, a mix\'s reactions back in turn', () => {
  // Phase 53 (SPEC, Dix ou vingt-cinq questions). Those that ran short of 25: the alkanes and alkynes of 8 carbons at
  // most, a family's mix (each reaction twice a ten), the mix of the 23 mechanisms; and one that always held.
  const asked = (/** @type {any} */ i) => `${i.reaction}|${i.alkene}|${i.reagent}|${i.style}`;
  // The aromatics' mix stays at 10 (the teacher's choice, 2026-12-01): all from benzene, nitration and sulfonation
  // ask 3 questions each, 21 at most. So does the alcohols' E1 in Produit: one reagent, and 19 alcohols at most
  // whose E1 leaves a choice (two alkenes, or E and Z).
  const ten = ['mix-aromatic', 'alcohole1-product'];
  for (const l of ten) assert.deepEqual(countsOf(l), [10], l);
  assert.ok(LEVELS.filter((l) => !ten.includes(l)).every((l) => countsOf(l).includes(25)));
  // An alkane back again in Produit takes the other halogen: Cl₂ then Br₂.
  for (const level of ['alkanehalogenation-product', 'alkanehalogenation-progressive', 'alkynealkylation-progressive', 'alkynecarbonyl-progressive', 'alkyneoxidation-progressive',
    'alkyneoxidation-product', 'mix-alkene', 'mix-alkyne', 'mix-halide', 'mix-alcohol', 'mix-mech', 'hx-progressive']) {
    const { items } = series(level, 42, 25);
    assert.equal(items.length, 25, level);
    assert.equal(new Set(items.map(asked)).size, 25, level);
    // A mix: a reaction drawn 5 times at most out of 25, never twice in a row; a Voie question is drawn for the
    // competition, though filed under its path (E2).
    const drawn = items.map((i) => (i.style === 'pathway' ? 'competition' : i.reaction));
    if (level.startsWith('mix-')) for (const [k, r] of drawn.entries()) {
      assert.ok(drawn.filter((x) => x === r).length <= 5, `${level} ${r}`);
      if (level !== 'mix-mech') assert.notEqual(r, drawn[k - 1], `${level} ${k}`);
    }
  }
  // The climb of a series of ten, stretched: question i takes the style of question ⌊i × 10 / 25⌋.
  const PROGRESSIVE = ['arrows', 'arrows', 'arrows', 'structures', 'structures', 'structures', 'complete', 'complete', 'product', 'product'];
  const styles = series('hx-progressive', 42, 25).items.map((i) => i.style);
  assert.deepEqual(styles, Array.from({ length: 25 }, (_, i) => PROGRESSIVE[Math.floor((i * 10) / 25)]));
  assert.deepEqual(['arrows', 'structures', 'complete', 'product'].map((s) => styles.filter((x) => x === s).length), [8, 7, 5, 5]);
  // The 23 mechanisms each once, then two come back, neither the one just asked.
  const mech = series('mix-mech', 42, 25).items.map((i) => i.reaction);
  assert.equal(new Set(mech.slice(0, 23)).size, 23);
  assert.ok(mech[23] !== mech[22] && mech[24] !== mech[23]);
});

test('a product the namer leaves out takes the next alkene instead of failing the series', () => {
  // Seed 8 meets 2-éthylhex-1-ène: its X₂ or radical HBr product would be a 3-(halométhyl)heptane, a branch with
  // parentheses that the textbook leaves to its Enrichissement boxes.
  for (const level of ['halogenation-progressive', 'radical-progressive']) {
    const { items } = series(level, 8);
    assert.equal(items.length, 10, level);
    assert.ok(items.every((i) => i.product && i.alkene !== '2-éthylhex-1-ène'), level);
  }
});

test('a Produit item asks where each group goes: one in three at most has nothing to choose, unless its stereo shows', () => {
  // Éthène, cyclohexène or but-2-yne give one product whichever way the groups add (CLAUDE.md: a style that
  // exercises a choice offers it); a few are kept, as the wedges are.
  for (const r of ['hx', 'radical', 'hydration', 'hydroboration', 'alkynehx', 'alkynehydration', 'alkynehydroboration']) {
    let kept = 0;
    for (let s = 1; s <= 10; s++) {
      const { items } = series(`${r}-product`, s);
      const bare = items.filter((i) => addition(i.substrate, r)?.even && !fixes(i.substrate, r).length).length;
      assert.ok(bare <= Math.ceil(items.length / 3), `${r} ${s}: ${bare}`);
      kept += bare;
    }
    assert.ok(kept > 0, r);
  }
});

test('each expected mechanism passes its own check', () => {
  for (const item of all) assert.deepEqual(checkMechanism(item.answer.doc, item.answer), [], item.alkene);
});

test('the H goes on the carbon of the C=C with more H, and the carbocation never rearranges (Markovnikov)', () => {
  for (const { answer: { doc, forms }, alkene } of all.filter((i) => i.style !== 'product')) {
    // The π arrow is drawn to the H; the bond it forms says on which carbon.
    const pi = doc.curvedArrows[0];
    assert.ok('atom' in pi.to && M.findAtom(doc, pi.to.atom)?.element === 'H', alkene);
    const [p, q] = atomsOf(doc, pi.from);
    const carbon = /** @type {Record<string, [string, string]>} */ (forms)[pi.id][0];
    const other = carbon === p ? q : p;
    const hs = (/** @type {string} */ id) => M.hydrogenCount(doc, /** @type {M.Atom} */ (M.findAtom(doc, id)));
    assert.ok(hs(carbon) >= hs(other), alkene);
    // A secondary C⁺ next to a carbon with three carbons would take its H or CH₃ (a 1,2-shift).
    const cation = /** @type {M.Atom} */ (doc.atoms.find((a) => a.element === 'C' && a.charge === 1));
    const carbons = (/** @type {string} */ id) => M.neighbors(doc, id).filter((n) => M.findAtom(doc, n)?.element === 'C');
    if (carbons(cation.id).length === 2) assert.ok(carbons(cation.id).every((n) => carbons(n).length < 3), alkene);
  }
});

test('each style takes away what it asks for', () => {
  const only = (/** @type {M.Doc} */ d, /** @type {number[]} */ states) => M.regions(d).states.every((s, k) => states.includes(k) === s.length > 0);
  for (const item of all) {
    const { given, style, answer } = item;
    const first = checkMechanism(given, item.answer, item.steps)[0];
    const at = `${first.code}${first.role ? `:${first.role}` : ''}@${first.step}`;
    const every = [...Array(steps(answer.doc) + 1).keys()];
    if (style === 'arrows') assert.ok(!given.curvedArrows.length && only(given, every) && at === 'missingArrow:pi@1', item.alkene);
    if (style === 'structures') assert.ok(given.curvedArrows.length === 2 && only(given, [0]) && at === 'missingSpecies@1', item.alkene);
    if (style === 'complete') assert.ok(!given.curvedArrows.length && only(given, [0]) && at === 'missingArrow:pi@1', item.alkene);
    if (style === 'product') assert.ok(given.reactionArrows.length === 1 && only(given, [0]) && at === 'missingSpecies@1', item.alkene);
  }
});

test('mechanisms are drawn as the app draws them: bonds of 40, nothing on top of anything', () => {
  for (const { answer: { doc }, alkene } of all) {
    const at = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(doc, id));
    for (const b of doc.bonds) assert.ok(Math.abs(Math.hypot(at(b.a).x - at(b.b).x, at(b.a).y - at(b.b).y) - 40) < 0.5, alkene);
    for (const [i, p] of doc.atoms.entries()) for (const q of doc.atoms.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 30, alkene);
  }
});

test('HX is drawn as the textbook draws it (figure 7.6): δ+ on the H and δ− on X, slow then fast step', () => {
  for (const { answer: { doc }, style, given, alkene } of hx) {
    const partial = (/** @type {string} */ el) => doc.marks.find((m) => m.kind === 'partial' && M.findAtom(doc, m.atom)?.element === el && M.neighbors(doc, m.atom).some((n) => M.findAtom(doc, n)?.element !== 'C'))?.value;
    assert.equal(partial('H'), 'δ+', alkene);
    assert.ok(['Cl', 'Br', 'I'].some((x) => partial(x) === 'δ−'), alkene);
    assert.deepEqual(doc.reactionArrows.map((r) => r.above), style === 'product' ? [''] : ['Étape lente', 'Étape rapide'], alkene);
    assert.equal(given.marks.filter((m) => m.kind === 'partial').length, 2, alkene); // the reactants as given keep them
  }
});

test('acid hydration is drawn as the textbook draws it (figures 7.13 and 7.14)', () => {
  for (const { answer: { doc, roles }, style, alkene, product } of water) {
    if (style === 'product') {
      // The global reaction: the alkene and water, H₂SO₄ over the arrow, the alcohol.
      assert.deepEqual(doc.reactionArrows.map((r) => [r.kind, r.above]), [['forward', 'H₂SO₄']], alkene);
      assert.match(product, /ol$/, alkene);
      continue;
    }
    // Four states; H₃O⁺ with its three H and a lone pair; the oxonium's H drawn; the last step an equilibrium.
    assert.deepEqual(doc.reactionArrows.map((r) => r.kind), ['forward', 'forward', 'equilibrium'], alkene);
    const hydronium = doc.atoms.filter((a) => a.element === 'O' && a.charge === 1 && M.neighbors(doc, a.id).every((n) => M.findAtom(doc, n)?.element === 'H'));
    assert.equal(hydronium.length, 2, alkene); // given in the reactants, regenerated with the alcohol
    for (const o of hydronium) assert.equal(M.neighbors(doc, o.id).length, 3, alkene);
    const oxonium = doc.atoms.find((a) => a.element === 'O' && a.charge === 1 && M.neighbors(doc, a.id).some((n) => M.findAtom(doc, n)?.element === 'C'));
    assert.ok(oxonium && M.neighbors(doc, oxonium.id).filter((n) => M.findAtom(doc, n)?.element === 'H').length === 2, alkene);
    assert.deepEqual(Object.values(roles), ['pi', 'leaving', 'attack', 'base', 'leaving'], alkene);
    assert.match(product, /ol$/, alkene);
  }
});

test('the δ the textbook writes are not asked of the student', () => {
  const item = series('hx-arrows', 3).items[0];
  const without = structuredClone(item.answer.doc);
  without.marks = without.marks.filter((m) => m.kind !== 'partial');
  assert.deepEqual(checkMechanism(without, item.answer), []);
});

test('the answer says where the first mistake is, and the solution how the mechanism goes', () => {
  const item = series('hx-progressive', 1).items[0];
  assert.deepEqual(answerMechanism(item, item.answer.doc), { verdict: 'right', title: 'Bonne réponse', lines: [], ids: [] });
  const wrong = answerMechanism(item, item.given);
  assert.equal(wrong.verdict, 'wrong');
  assert.match(wrong.lines[0], /^Étape 1 : Il manque la flèche du doublet π vers le H de H(Cl|Br|I)\.$/);
  const product = series('hx-product', 1).items[0];
  assert.match(answerMechanism(product, product.given).lines[0], /^Produit : Il manque/);
  const { doc, steps: said } = solution(item);
  assert.equal(doc.curvedArrows.length, 3);
  assert.ok(said[0].includes('Markovnikov') && said[1].includes(item.product));
  // Who gives and who takes the electrons, as the textbook labels them.
  assert.ok(said[0].includes('nucléophile') && said[0].includes('électrophile') && said[1].includes('nucléophile'));
  // Hydration: three steps, H₃O⁺ from H₂SO₄, the oxonium, water as the base, the acid given back.
  const hydration = series('hydration-arrows', 1).items[0];
  assert.match(answerMechanism(hydration, hydration.given).lines[0], /^Étape 1 : Il manque la flèche du doublet π vers le H de H₃O⁺\.$/);
  const three = solution(hydration).steps;
  assert.equal(three.length, 3);
  assert.ok(three[0].includes('H₂SO₄') && three[1].includes('oxonium') && three[2].includes('base') && three[2].includes(hydration.product));
});
