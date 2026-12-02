import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { layout, renderDoc, docBounds, doubleBondSide, controlPoints, bendFromControl, defaultBend, formingBond } from '../src/render.js';
import { sampleSN2 } from '../src/sample.js';
import { series } from '../src/mechanism/generate.js';

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} should be close to ${b}`);
const count = (s, re) => (s.match(re) ?? []).length;

test('labels: carbons hidden, HO flipped when the bond leaves to the right (GR-2.1.6)', () => {
  const L = layout(sampleSN2());
  assert.equal(L.atoms.get('a3').label, null);
  assert.equal(L.atoms.get('a5').label.side, 'left', 'ethanol written HO–');
  assert.equal(L.atoms.get('a1').label.side, 'left', 'hydroxide written HO−');

  const d = M.emptyDoc();
  const o = M.addAtom(d, { element: 'O', x: 0, y: 0 });
  const c = M.addAtom(d, { x: 0, y: -40 });
  M.addBond(d, o.id, c.id);
  assert.equal(layout(d).atoms.get(o.id).label.side, 'right', 'bond going up: OH');

  const w = M.emptyDoc();
  M.addAtom(w, { element: 'O', x: 0, y: 0 });
  assert.equal(layout(w).atoms.get('a1').label.side, 'left', 'water written H2O');
});

test('a carbon with two identical bonds in a line is labelled, so they do not read as one bond (GR-2.1.2)', () => {
  // CO₂ drawn straight: O=C=O.
  const d = M.emptyDoc();
  const [o1, c, o2] = [-40, 0, 40].map((x, i) => M.addAtom(d, { element: i === 1 ? 'C' : 'O', x, y: 0 }));
  M.addBond(d, o1.id, c.id, 2);
  M.addBond(d, c.id, o2.id, 2);
  assert.equal(layout(d).atoms.get(c.id).label.runs[0].segs[0].text, 'C');
  // The sp carbons of an alkyne have a triple and a single bond: they stay implicit, as in the textbook.
  const y = M.emptyDoc();
  const ids = [-40, 0, 40, 80].map((x) => M.addAtom(y, { x, y: 0 }).id);
  ids.slice(1).forEach((id, k) => M.addBond(y, ids[k], id, k === 1 ? 3 : 1));
  for (const id of ids.slice(1, 3)) assert.equal(layout(y).atoms.get(id).label, null);
  // A molecule of one bond writes its carbons, with their H: méthanal H₂C=O, as the ozonolysis gives it.
  const f = M.emptyDoc();
  const [cf, of] = [0, 40].map((x, i) => M.addAtom(f, { element: i ? 'O' : 'C', x, y: 0 }));
  M.addBond(f, cf.id, of.id, 2);
  assert.deepEqual(layout(f).atoms.get(cf.id).label.runs[0].segs.map((s) => s.text), ['H', '2', 'C']);
});

test('R, any group, is written R and carries no H: R–O• of a peroxide', () => {
  const d = M.emptyDoc();
  const r = M.addAtom(d, { element: 'R', x: 0, y: 0 }), o = M.addAtom(d, { element: 'O', x: 40, y: 0 });
  M.addBond(d, r.id, o.id);
  M.addMark(d, o.id, 'radical');
  assert.deepEqual(layout(d).atoms.get(r.id).label.runs[0].segs.map((s) => s.text), ['R']);
  assert.deepEqual(layout(d).atoms.get(o.id).label.runs[0].segs.map((s) => s.text), ['O']);
});

test('lone pairs sit above, below, left or right of the symbol, away from bonds (GR-5.2)', () => {
  const L = layout(sampleSN2());
  const side = (c) => (Math.abs(c.x - 240) < 1 ? (c.y < 100 ? 'top' : 'bottom') : c.x > 240 ? 'right' : 'left');
  const br = ['m4', 'm5', 'm6'].map((id) => side(L.marks.get(id).center));
  assert.deepEqual(br.sort(), ['bottom', 'right', 'top'], 'bromine bonded on its left');
  const bromide = ['m11', 'm12', 'm13', 'm14'].map((id) => L.marks.get(id).center);
  assert.equal(new Set(bromide.map((c) => `${Math.round(c.x)},${Math.round(c.y)}`)).size, 4, 'four distinct spots');
});

test('a single electron is one dot on a free side of the symbol (GR-5.3)', () => {
  const d = M.emptyDoc();
  const o = M.addAtom(d, { element: 'O', x: 0, y: 0 });
  M.addBond(d, o.id, M.addAtom(d, { x: 34.64, y: 20 }).id);
  const r = M.addMark(d, o.id, 'radical');
  const L = layout(d);
  assert.equal(L.marks.get(r.id).dots.length, 1);
  assert.equal(L.atoms.get(o.id).label.h, 0, 'the radical uses the valence: no H on O•');
  const c = L.marks.get(r.id).center;
  assert.ok(Math.abs(c.x) < 1e-9 || Math.abs(c.y) < 1e-9, 'on an axis');
});

test('on a carbocation vertex the charge takes the largest free sector', () => {
  const d = M.emptyDoc();
  const c = M.addAtom(d, { x: 0, y: 0, charge: 1 });
  M.addBond(d, c.id, M.addAtom(d, { x: -40, y: 0 }).id);
  M.addBond(d, c.id, M.addAtom(d, { x: 20, y: 34.64 }).id);
  const p = layout(d).charges.get(c.id).center;
  assert.ok(p.y < 0 && p.x > 0, 'up and to the right, away from both bonds');
});

test('an acetylide\'s lone pair stands in line with its triple bond, the − beside it: R–C≡C:⁻ and H–C≡C:⁻', () => {
  // Propynide, its end an unlabelled vertex; ethynide, its C labelled (a molecule of one bond, GR-2.1.2).
  for (const n of [3, 2]) {
    const d = M.emptyDoc();
    const cs = Array.from({ length: n }, (_, i) => M.addAtom(d, { x: 40 * (i - n + 1), y: 0, charge: i === n - 1 ? -1 : 0 }));
    cs.slice(1).forEach((c, i) => M.addBond(d, cs[i].id, c.id, i === n - 2 ? 3 : 1));
    const end = cs[n - 1];
    const lp = M.addMark(d, end.id, 'lonePair');
    const L = layout(d);
    const pair = L.marks.get(lp.id).center, minus = L.charges.get(end.id).center;
    assert.ok(pair.x > 0 && Math.abs(pair.y) < 1e-9, `${n} C: the pair at the end, in line with the triple bond`);
    assert.ok(Math.hypot(minus.x - pair.x, minus.y - pair.y) > 4, `${n} C: the − beside the pair, not on it`);
  }
});

test('an arrow landing on a carbocation over its + stops past the sign, so the + stays readable', () => {
  const d = M.emptyDoc();
  const c = M.addAtom(d, { x: 0, y: 0, charge: 1 });
  M.addBond(d, c.id, M.addAtom(d, { x: -40, y: 0 }).id);
  M.addBond(d, c.id, M.addAtom(d, { x: 20, y: 34.64 }).id);
  const plus = layout(d).charges.get(c.id).center;
  /** Where a straight arrow to the carbon ends, from a Br⁻ lone pair at (x, y). @param {number} x @param {number} y */
  const tip = (x, y) => {
    const br = M.addAtom(d, { element: 'Br', x, y, charge: -1 });
    const ca = M.addCurvedArrow(d, { mark: M.addMark(d, br.id, 'lonePair').id }, { atom: c.id }, 2, [[0.3, 0], [0.7, 0]]);
    return layout(d).curved.get(ca.id).p3;
  };
  const over = tip(6 * plus.x, 6 * plus.y);
  assert.ok(Math.hypot(over.x, over.y) > Math.hypot(plus.x, plus.y) + 3, 'coming in over the +: beyond the sign');
  const below = tip(-40, 70);
  assert.ok(Math.hypot(below.x, below.y) < 8, 'coming in elsewhere: right at the carbon');
});

test('charges are written + and −, never circled', () => {
  const { markup } = renderDoc(sampleSN2());
  const charges = [...markup.matchAll(/<text class="chgt"[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
  assert.deepEqual(charges, ['−', '−']);
  assert.doesNotMatch(markup, /class="chg"/);
});

test('a charge goes top right of the label (GR-5.1)', () => {
  const L = layout(sampleSN2());
  const label = L.atoms.get('a8').label;
  const c = L.charges.get('a8').center;
  assert.ok(c.x > label.box.r && c.y < label.box.t);
});

test('curved arrows follow when a molecule moves', () => {
  const d = sampleSN2();
  const before = layout(d).curved;
  M.moveObjects(d, M.component(d, 'a3'), 30, -20);
  const after = layout(d).curved;
  close(after.get('ca2').p3.x - before.get('ca2').p3.x, 30);
  close(after.get('ca2').p3.y - before.get('ca2').p3.y, -20);
  close(after.get('ca2').p0.x - before.get('ca2').p0.x, 30);
  close(after.get('ca1').raw0.x, before.get('ca1').raw0.x, 1e-9);
  close(after.get('ca1').raw3.x - before.get('ca1').raw3.x, 30);
});

test('an arrow to a forming bond ends between the two atoms: at their middle, or above the + drawn there (SPEC, Flèches courbes)', () => {
  const d = sampleSN2();
  const ca = M.addCurvedArrow(d, { mark: 'm1' }, { between: ['a1', 'a3'] }, 2, defaultBend(d, { mark: 'm1' }, { between: ['a1', 'a3'] }));
  // The + of the sample stands at the middle of O⁻ and C, (150, 100): the arrow ends 20 above it.
  const above = layout(d).curved.get(ca.id);
  close(above.p3.x, 150);
  close(above.p3.y, 80);
  // R–O· + H–Br, as a radical chain draws it: the half arrow of O's electron goes over the + to its end, never
  // across it (it bulged under it, away from the atoms, then came back up through it).
  const r = M.emptyDoc();
  const [R, O, H, Br] = [['R', 0], ['O', 40], ['H', 100], ['Br', 140]].map(([element, x]) => M.addAtom(r, { element: /** @type {string} */ (element), x: /** @type {number} */ (x), y: 120 }));
  M.addBond(r, R.id, O.id);
  M.addBond(r, H.id, Br.id);
  M.addText(r, { x: 70, y: 120, text: '+' });
  // O's two lone pairs over and under it: its electron on its right, toward the +.
  M.addMark(r, O.id, 'lonePair');
  M.addMark(r, O.id, 'lonePair');
  const dot = M.addMark(r, O.id, 'radical');
  const half = M.addCurvedArrow(r, { mark: dot.id }, { between: [O.id, H.id] }, 1, defaultBend(r, { mark: dot.id }, { between: [O.id, H.id] }));
  const g2 = layout(r).curved.get(half.id);
  close(g2.p3.y, 100);
  assert.ok(g2.c1.y < 120 && g2.c2.y < 120, `${g2.c1.y}, ${g2.c2.y}`);
  // Without it, at the middle.
  M.removeText(d, 't1');
  const g = layout(d).curved.get(ca.id);
  close(g.p3.x, 150);
  close(g.p3.y, 100);
});

test('while an arrow is dragged to a forming bond, its two atoms take the halo of the selection (SPEC, Flèches courbes)', () => {
  // Chosen by the teacher on a picture, 2026-12-01: R• + H–Br of hex-1-ène (then série Flèches 4, question 3), the
  // radical's half arrow under way; C• and H lit, nothing else.
  const it = /** @type {any} */ (Array.from({ length: 40 }, (_, k) => series('radical-arrows', k + 1).items).flat().find((i) => i.alkene === 'hex-1-ène'));
  const [c, h] = /** @type {{between: string[]}} */ (it.answer.doc.curvedArrows.filter((ca) => 'between' in ca.to).at(-2)?.to).between;
  const d = it.given, at = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(d, id));
  const { markup } = renderDoc(d, { preview: { points: [at(c), { x: at(c).x + 62, y: at(c).y + 33 }], atoms: [c, h] } });
  const lit = [...markup.matchAll(/<g class="obj is-sel" data-kind="atom" data-id="([^"]+)"><(?:circle|rect) class="hl"/g)].map((m) => m[1]);
  assert.deepEqual(lit.sort(), [c, h].sort());
  // Without a forming bond aimed at, nothing lit.
  assert.doesNotMatch(renderDoc(d, { preview: { points: [at(c), at(h)] } }).markup, /is-sel/);
});

test('dropping an arrow between two atoms targets the bond that forms, from a lone pair or from a bond', () => {
  const d = sampleSN2();
  assert.deepEqual(formingBond(d, ['a1'], { x: 151, y: 101 }), ['a1', 'a3'], 'midpoint of HO⁻ and the carbon');
  // Or where the arrow is drawn, 20 above the + that stands on that midpoint.
  assert.deepEqual(formingBond(d, ['a1'], { x: 150, y: 80 }), ['a1', 'a3']);
  assert.equal(formingBond(d, ['a1'], { x: 120, y: 160 }), null, 'nowhere near a midpoint');
  // Radical chlorination (textbook, ch. 6): Cl• takes the H of C–H; the half arrow of the C–H bond goes to the
  // middle of H and Cl, as Cl•'s does. A bond's electron may form a bond from either of its atoms, not with each other.
  const e = M.emptyDoc();
  const [c, h, cl] = [[0, 0, 'C'], [40, 0, 'H'], [100, 0, 'Cl']].map(([x, y, element]) => M.addAtom(e, { x: +x, y: +y, element: String(element) }).id);
  M.addBond(e, c, h);
  assert.deepEqual(formingBond(e, [c, h], { x: 70, y: 0 }), [h, cl]);
  // Not right on it: a little off the middle still forms that bond.
  assert.deepEqual(formingBond(e, [c, h], { x: 70, y: 12 }), [h, cl]);
  assert.deepEqual(formingBond(e, [cl], { x: 68, y: -10 }), [cl, h]);
  // The middle of the bond itself forms nothing.
  assert.equal(formingBond(e, [c, h], { x: 20, y: 0 }), null);
});

test('a new arrow bulges away from its molecule', () => {
  const d = sampleSN2();
  const bend = defaultBend(d, { bond: 'b2' }, { atom: 'a4' });
  const [c1] = controlPoints({ x: 220, y: 100 }, { x: 240, y: 100 }, bend);
  assert.ok(c1.y < 100, 'C1 sits below the C–Br bond, so the arrow curves above it');
});

test('a short arrow, from a bond to one of its atoms, gets a tall arc instead of a flat one', () => {
  const d = sampleSN2();
  const [[t1, n1]] = defaultBend(d, { bond: 'b2' }, { atom: 'a4' });
  const [[, nLong]] = defaultBend(d, { mark: 'm1' }, { atom: 'a3' });
  assert.ok(Math.abs(n1) >= 1 && Math.abs(nLong) < 1, `short ${n1}, long ${nLong}`);
  assert.equal(t1, 0);
});

test('a control point dragged by hand survives the round trip through the arrow frame', () => {
  const raw0 = { x: 0, y: 0 };
  const raw3 = { x: 100, y: 20 };
  const [c1] = controlPoints(raw0, raw3, [[0.1, 0.3], [0.8, 0.5]]);
  const [t, n] = bendFromControl(raw0, raw3, c1);
  close(t, 0.1);
  close(n, 0.3);
});

test('double bonds: centred for a ketone C=O, offset toward the chain for propene (GR-1.10)', () => {
  const k = M.emptyDoc();
  const c = M.addAtom(k, { x: 0, y: 0 });
  const o = M.addAtom(k, { element: 'O', x: 0, y: -40 });
  M.addBond(k, c.id, M.addAtom(k, { x: -34.64, y: 20 }).id);
  M.addBond(k, c.id, M.addAtom(k, { x: 34.64, y: 20 }).id);
  assert.equal(doubleBondSide(k, M.addBond(k, c.id, o.id, 2)), 0);

  const p = M.emptyDoc();
  const c1 = M.addAtom(p, { x: 0, y: 0 });
  const c2 = M.addAtom(p, { x: 34.64, y: -20 });
  const c3 = M.addAtom(p, { x: 69.28, y: 0 });
  const dbl = M.addBond(p, c1.id, c2.id, 2);
  M.addBond(p, c2.id, c3.id);
  assert.equal(doubleBondSide(p, dbl), 1, 'second line on the side of the CH3');

  const t = M.emptyDoc();
  const t1 = M.addAtom(t, { x: 0, y: 0 });
  const t2 = M.addAtom(t, { x: 34.64, y: -20 });
  const t3 = M.addAtom(t, { x: 69.28, y: 0 });
  const t4 = M.addAtom(t, { x: 103.92, y: -20 });
  M.addBond(t, t1.id, t2.id);
  const trans = M.addBond(t, t2.id, t3.id, 2);
  M.addBond(t, t3.id, t4.id);
  assert.notEqual(doubleBondSide(t, trans), 0, 'trans-but-2-ene: offset, not centred');

  const e = M.emptyDoc();
  const e1 = M.addAtom(e, { x: 0, y: 0 });
  const e2 = M.addAtom(e, { x: 40, y: 0 });
  assert.equal(doubleBondSide(e, M.addBond(e, e1.id, e2.id, 2)), 0, 'ethene: centred');
});

test('the example renders every object, with H2O subscripted', () => {
  const { markup } = renderDoc(sampleSN2());
  assert.equal(count(markup, /data-kind="atom"/g), 8);
  assert.equal(count(markup, /data-kind="bond"/g), 4);
  assert.equal(count(markup, /<g class="lp">/g), 12);
  assert.equal(count(markup, /class="ea"/g), 2);
  assert.equal(count(markup, /data-kind="charge"/g), 2);
  assert.match(markup, /<tspan dy="3.6" font-size="8.4">2<\/tspan>/);
  assert.match(markup, />δ−</);
  assert.match(markup, />δ\+</);
});

test('a group selection highlights its atoms and the bonds between them', () => {
  const { markup } = renderDoc(sampleSN2(), { selection: { kind: 'group', id: 'group', ids: ['a2', 'a3'] } });
  assert.equal(count(markup, /class="obj is-sel" data-kind="atom"/g), 2);
  assert.equal(count(markup, /class="obj is-sel" data-kind="bond"/g), 1);
});

test('the marquee is drawn while selecting', () => {
  const { markup } = renderDoc(sampleSN2(), { marquee: { l: 0, t: 0, r: 10, b: 10 } });
  assert.match(markup, /class="marquee"/);
});

test('numbered steps stack: last line nearest the arrow above, first line nearest below', () => {
  const d = M.emptyDoc();
  M.addReactionArrow(d, { x1: 0, y1: 0, x2: 100, y2: 0, kind: 'forward', above: '1. NaOH\n2. H3O^+', below: 'THF\n0 °C' });
  const ys = [...renderDoc(d).markup.matchAll(/<text class="cond" x="[^"]+" y="([^"]+)">(.*?)<\/text>/g)]
    .map((m) => ({ y: Number(m[1]), text: m[2].replace(/<[^>]+>/g, '') }));
  const y = (t) => ys.find((l) => l.text.startsWith(t)).y;
  assert.equal(ys.length, 4);
  assert.ok(y('1.') < y('2.') && y('2.') < 0, 'steps read top to bottom above the arrow');
  assert.ok(0 < y('THF') && y('THF') < y('0 °C'), 'below the arrow, first line first');
});

test('the conditions of a steep arrow stand beside it, never on its line: one column on its right, read top to bottom', () => {
  const lines = (/** @type {Omit<M.ReactionArrow, 'id'>} */ arrow) => {
    const d = M.emptyDoc();
    M.addReactionArrow(d, arrow);
    return [...renderDoc(d).markup.matchAll(/<text class="([^"]+)" x="([^"]+)" y="([^"]+)">(.*?)<\/text>/g)]
      .map((m) => ({ cls: m[1], x: Number(m[2]), y: Number(m[3]), text: m[4].replace(/<[^>]+>/g, '') }));
  };
  // Down, as a branch of a synthesis map; up; and slanted nearer the vertical than the horizontal.
  for (const [x2, y2] of [[0, 120], [0, -120], [-60, 120]]) {
    const ls = lines({ x1: 0, y1: 0, x2, y2, kind: 'forward', above: 'H₂O', below: 'H₂SO₄, HgSO₄' });
    assert.deepEqual(ls.map((l) => [l.cls, l.text]), [['cond side', 'H₂O'], ['cond side', 'H₂SO₄, HgSO₄']], `${x2},${y2}`);
    // Left-aligned clear of the line at its middle, above the middle then below it.
    for (const l of ls) assert.ok(l.x >= x2 / 2 + 8, `${x2},${y2}: ${l.text} at ${l.x}`);
    assert.ok(ls[0].y < y2 / 2 + 4 && ls[1].y > y2 / 2 + 4 && ls[0].y < ls[1].y, `${x2},${y2}`);
  }
  // A horizontal arrow keeps its conditions over and under it, centred.
  assert.deepEqual(lines({ x1: 0, y1: 0, x2: 100, y2: 0, kind: 'forward', above: 'H₂O', below: 'Δ' }).map((l) => [l.cls, l.x]), [['cond', 50], ['cond', 50]]);
  // Drawn right to left, the same: what is over it stays over it, at the same heights.
  const heights = (/** @type {number} */ x1, /** @type {number} */ x2) => lines({ x1, y1: 0, x2, y2: 0, kind: 'forward', above: 'Br₂', below: 'CH₂Cl₂' }).map((l) => [l.text, l.y]);
  assert.deepEqual(heights(100, 0), heights(0, 100));
  assert.ok(heights(100, 0)[0][1] < 0 && heights(100, 0)[1][1] > 0);
  // The box of a steep arrow takes its conditions in.
  const d = M.emptyDoc();
  M.addReactionArrow(d, { x1: 0, y1: 0, x2: 0, y2: 120, kind: 'forward', above: 'H₂O', below: 'H₂SO₄, HgSO₄' });
  assert.ok(docBounds(d, layout(d)).r > 80);
});

test('each reaction arrow kind has its own shape', () => {
  const shape = (kind) => {
    const d = M.emptyDoc();
    M.addReactionArrow(d, { x1: 0, y1: 0, x2: 100, y2: 0, kind, above: '', below: '' });
    const m = renderDoc(d).markup;
    return { heads: count(m, /class="rxh"/g), lines: count(m, /<line x1/g), polyline: count(m, /<polyline/g) };
  };
  assert.deepEqual(shape('forward'), { heads: 1, lines: 1, polyline: 0 });
  assert.deepEqual(shape('equilibrium'), { heads: 2, lines: 2, polyline: 0 });
  assert.deepEqual(shape('resonance'), { heads: 2, lines: 1, polyline: 0 });
  assert.deepEqual(shape('retro'), { heads: 0, lines: 2, polyline: 1 });
  assert.deepEqual(shape('noReaction'), { heads: 1, lines: 3, polyline: 0 });
});

test('warned objects get an outline, never in an export', () => {
  const d = sampleSN2();
  assert.equal(count(renderDoc(d, { warnings: ['a3', 'a4', 'ca1', 'ra1'] }).markup, /class="warn"/g), 4);
  assert.equal(count(renderDoc(d, { plain: true }).markup, /class="warn"/g), 0);
  // A map's molecules marked (SPEC): a ✓ by a right one, a ✗ by a wrong one, at its top right; nothing circled.
  const marked = renderDoc(d, { marks: [{ ids: ['a2', 'a3', 'a4'], ok: true }, { ids: ['a5', 'a6', 'a7'], ok: false }] }).markup;
  assert.deepEqual([count(marked, /class="tick"/g), count(marked, /class="cross"/g), count(marked, /class="warn"/g)], [1, 1, 0]);
  // The ✓ beside the C–C–Br molecule: right of its Br (x 240), over its top.
  const [, x, y] = /** @type {RegExpMatchArray} */ (marked.match(/class="tick" d="M([\d.]+) ([\d.]+)/));
  assert.ok(Number(x) > 240 && Number(y) < 100, `${x}, ${y}`);
  // A route's zones to draw in (SPEC): dashed frames under everything, before the first molecule.
  const zoned = renderDoc(d, { zones: [{ x: 0, y: 0, w: 230, h: 150 }] }).markup;
  assert.ok(count(zoned, /class="zone"/g) === 1 && zoned.indexOf('class="zone"') < zoned.indexOf('data-kind="atom"'));
  // An arrow marked (an arrow to find of a map): its ✗ at the top right of the arrow and its conditions.
  assert.equal(count(renderDoc(d, { marks: [{ ids: ['ra1'], ok: false }] }).markup, /class="cross"/g), 1);
});

test('selecting a curved arrow shows its two handles', () => {
  const { markup } = renderDoc(sampleSN2(), { selection: { kind: 'curved', id: 'ca1' } });
  assert.equal(count(markup, /data-kind="handle"/g), 2);
});

test('the bounds of a drawing take in the whole width of its texts, so an export does not cut them', () => {
  const d = M.emptyDoc();
  M.addText(d, { x: 0, y: 0, text: 'sortie d’eau', size: 12 });
  const b = /** @type {{l: number, r: number}} */ (docBounds(d, layout(d)));
  assert.ok(b.l < -25 && b.r > 25, `${b.l} … ${b.r}`);
});
