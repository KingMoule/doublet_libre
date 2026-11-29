import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { builder } from '../src/templates.js';
import { checkMechanism } from '../src/mechanism/check.js';
import { fr } from '../src/i18n/fr.js';
import { series } from '../src/mechanism/generate.js';
import { answerMechanism, solution } from '../src/mechanism/exercise.js';

/**
 * Propyne's acetylide ion and the chain it grows (figure 7.39, p. 351), one line per operation, as the conditions
 * number them: 1) NaNH₂, NH₃(l), Na⁺ not drawn: NH₂⁻ takes the H of the triple bond, the C–H bond to C: the
 * acetylide ion and NH₃. 2) Bromoethane (SN2): the acetylide's lone pair to the carbon bonded to Br, from the side
 * opposite Br, the C–Br bond to Br: pent-2-yne and Br⁻. Or 2) ethanal: the lone pair to the carbon of C=O, the π
 * bond of C=O to O: the alkoxide; 3) H₃O⁺: the alkoxide's O to an H of H₃O⁺, H–O to O: pent-3-yn-2-ol and H₂O.
 * @param {'halide' | 'carbonyl'} by
 */
export function acetylide(by) {
  const b = builder();
  // 1) The acetylide ion, propyne drawn straight with the H that leaves.
  const p = [b.atom('C', 0, 0), b.atom('C', 40, 0), b.atom('C', 80, 0), b.atom('H', 120, 0)];
  b.bond(p[0], p[1]); b.bond(p[1], p[2], 3); const ch = b.bond(p[2], p[3]);
  b.plus(145);
  const amide = b.atom('N', 170, 0, -1, 2);
  b.step(210, 280);
  const ion = [b.atom('C', 310, 0), b.atom('C', 350, 0), b.atom('C', 390, 0, -1, 1)];
  b.bond(ion[0], ion[1]); b.bond(ion[1], ion[2], 3);
  b.plus(415);
  b.atom('N', 440, 0, 0, 1);
  // 2) The acetylide again, then what it attacks.
  const y = 200;
  const again = [b.atom('C', 0, y), b.atom('C', 40, y), b.atom('C', 80, y, -1, 1)];
  b.bond(again[0], again[1]); b.bond(again[1], again[2], 3);
  b.plus(105, y);
  /** @type {Record<string, any>} */
  const ids = { p, amide, ion, again };
  if (by === 'halide') {
    // Bromoethane, its CH₂ facing the acetylide, Br opposite.
    const c = b.atom('C', 150, y), br = b.atom('Br', 190, y, 0, 3);
    b.bond(b.atom('C', 130, y - 34.64), c); const cbr = b.bond(c, br);
    b.step(230, 300, '', '', y);
    const q = [b.atom('C', 330, y), b.atom('C', 370, y), b.atom('C', 410, y), b.atom('C', 450, y), b.atom('C', 470, y - 34.64)];
    b.bond(q[0], q[1]); b.bond(q[1], q[2], 3); b.bond(q[2], q[3]); b.bond(q[3], q[4]);
    b.plus(495, y);
    b.atom('Br', 520, y, -1, 4);
    b.arrow({ mark: amide.lp[0] }, { atom: p[3].id });
    b.arrow({ bond: ch }, { atom: p[2].id });
    b.arrow({ mark: again[2].lp[0] }, { atom: c.id });
    b.arrow({ bond: cbr }, { atom: br.id });
    Object.assign(ids, { c, br, q });
  } else {
    // Ethanal, its C=O carbon facing the acetylide.
    const c = b.atom('C', 150, y), o = b.atom('O', 170, y - 34.64, 0, 2);
    const co = b.bond(c, o, 2); b.bond(c, b.atom('C', 170, y + 34.64));
    b.step(210, 280, '', '', y);
    const k = [b.atom('C', 310, y), b.atom('C', 350, y), b.atom('C', 390, y), b.atom('C', 430, y)];
    b.bond(k[0], k[1]); b.bond(k[1], k[2], 3); b.bond(k[2], k[3]);
    const ko = b.atom('O', 450, y - 34.64, -1, 3);
    b.bond(k[3], ko); b.bond(k[3], b.atom('C', 450, y + 34.64));
    // 3) H₃O⁺: the alkoxide takes an H.
    const z = 400;
    const a = [b.atom('C', 0, z), b.atom('C', 40, z), b.atom('C', 80, z), b.atom('C', 120, z)];
    b.bond(a[0], a[1]); b.bond(a[1], a[2], 3); b.bond(a[2], a[3]);
    const ao = b.atom('O', 140, z - 34.64, -1, 3);
    b.bond(a[3], ao); b.bond(a[3], b.atom('C', 140, z + 34.64));
    b.plus(175, z);
    const h = b.atom('H', 200, z), w = b.atom('O', 240, z, 1, 1);
    b.bond(b.atom('H', 280, z), w); b.bond(b.atom('H', 240, z + 40), w); const hw = b.bond(h, w);
    b.step(305, 375, '', '', z);
    const r = [b.atom('C', 405, z), b.atom('C', 445, z), b.atom('C', 485, z), b.atom('C', 525, z)];
    b.bond(r[0], r[1]); b.bond(r[1], r[2], 3); b.bond(r[2], r[3]);
    b.bond(r[3], b.atom('O', 545, z - 34.64, 0, 2)); b.bond(r[3], b.atom('C', 545, z + 34.64));
    b.plus(580, z);
    b.atom('O', 617, z, 0, 2);
    b.arrow({ mark: amide.lp[0] }, { atom: p[3].id });
    b.arrow({ bond: ch }, { atom: p[2].id });
    b.arrow({ mark: again[2].lp[0] }, { atom: c.id });
    b.arrow({ bond: co }, { atom: o.id });
    b.arrow({ mark: ao.lp[0] }, { atom: h.id });
    b.arrow({ bond: hw }, { atom: w.id });
    Object.assign(ids, { c, o, k, ao, h });
  }
  const doc = b.done();
  const roles = by === 'halide' ? ['deprotonation', 'leaving', 'sn2', 'leaving'] : ['deprotonation', 'leaving', 'addition', 'oxygen', 'protonation', 'leaving'];
  const T = ['Ion acétylure', by === 'halide' ? 'Substitution nucléophile' : 'Addition au C=O', 'Protonation'];
  return {
    doc, roles: Object.fromEntries(doc.curvedArrows.map((c, i) => [c.id, roles[i]])),
    titles: by === 'halide' ? T.slice(0, 2) : T, ids,
  };
}
const at = (/** @type {import('../src/mechanism/check.js').Finding} */ x) => `${x.code}${x.role ? `:${x.role}` : ''}@${x.step}`;
const F = /** @type {Record<string, any>} */ (fr.mechanism.findings);

test('the acetylide ion, then an SN2 on bromoethane: right as drawn, on two lines', () => {
  const answer = acetylide('halide');
  const found = (/** @type {(d: M.Doc) => void} */ f) => { const d = structuredClone(answer.doc); f(d); return checkMechanism(d, answer); };
  assert.deepEqual(found(() => {}), []);
  assert.deepEqual(M.regions(answer.doc).line, [0, 0, 1, 1]);
  const [base] = found((d) => M.removeCurvedArrow(d, d.curvedArrows[0].id));
  assert.equal(at(base), 'missingArrow:deprotonation@1');
  assert.equal(F.missingArrow.deprotonation(base.params), 'Il manque la flèche d’un doublet de NH₂⁻ (la base) vers le H de la triple liaison.');
  // A rule reused: the C–H bond to C, as H–O to O for H₃O⁺.
  const [ch] = found((d) => M.removeCurvedArrow(d, d.curvedArrows[1].id));
  assert.equal(F.missingArrow.leaving(ch.params), 'Il manque la flèche de la liaison H–C vers le carbone : sans elle, le H aurait deux liaisons.');
  const [sn2] = found((d) => M.removeCurvedArrow(d, d.curvedArrows[2].id));
  assert.equal(at(sn2), 'missingArrow:sn2@2');
  assert.match(F.missingArrow.sn2(sn2.params), /SN2/);
  const [cbr] = found((d) => M.removeCurvedArrow(d, d.curvedArrows[3].id));
  assert.equal(F.missingArrow.leaving(cbr.params), 'Il manque la flèche de la liaison C–Br vers le brome : sans elle, le C aurait cinq liaisons.');
  // The carbon anion, said as a charge.
  const [minus] = found((d) => { /** @type {M.Atom} */ (M.findAtom(d, answer.ids.ion[2].id)).charge = 0; });
  assert.equal(at(minus), 'charge@1');
  assert.equal(F.charge(minus.params), 'Vérifiez les charges : le carbone de l’ion acétylure, qui a gardé le doublet de la liaison C–H, porte une charge −.');
});

test('the acetylide ion, then ethanal and H₃O⁺: right as drawn, on three lines', () => {
  const answer = acetylide('carbonyl');
  const found = (/** @type {(d: M.Doc) => void} */ f) => { const d = structuredClone(answer.doc); f(d); return checkMechanism(d, answer); };
  assert.deepEqual(found(() => {}), []);
  assert.deepEqual(M.regions(answer.doc).line, [0, 0, 1, 1, 2, 2]);
  const [addition] = found((d) => M.removeCurvedArrow(d, d.curvedArrows[2].id));
  assert.equal(at(addition), 'missingArrow:addition@2');
  const [oxygen] = found((d) => M.removeCurvedArrow(d, d.curvedArrows[3].id));
  assert.equal(at(oxygen), 'missingArrow:oxygen@2');
  // The lone pair to the O rather than to the C of C=O.
  const [wrong] = found((d) => { d.curvedArrows[2].to = { atom: answer.ids.o.id }; });
  assert.equal(at(wrong), 'wrongTarget:addition@2');
  const [protonation] = found((d) => M.removeCurvedArrow(d, d.curvedArrows[4].id));
  assert.equal(at(protonation), 'missingArrow:protonation@3');
  assert.equal(F.missingArrow.protonation(protonation.params), 'Il manque la flèche d’un doublet de l’ion alcoolate (O⁻) vers un H de H₃O⁺.');
});

// ---------- the generator ----------

const ways = /** @type {const} */ ([
  ['alkynealkylation', ['deprotonation', 'leaving', 'sn2', 'leaving'], ['Ion acétylure', 'Substitution nucléophile'], /yne$/],
  ['alkynecarbonyl', ['deprotonation', 'leaving', 'addition', 'oxygen', 'protonation', 'leaving'], ['Ion acétylure', 'Addition au C=O', 'Protonation'], /yn-\d+-ol$/],
]);
const series3 = (/** @type {string} */ r) => [1, 2, 3].flatMap((s) => series(`${r}-progressive`, s).items);

test('each generated elongation passes its own check, one line per operation', () => {
  for (const [reaction, roles, titles, product] of ways) {
    for (const item of series3(reaction)) {
      assert.deepEqual(checkMechanism(item.answer.doc, item.answer), [], item.alkene);
      assert.match(item.reagent, reaction === 'alkynealkylation' ? /^1\) NaNH₂, NH₃\(l\) 2\) \S+$/ : /^1\) NaNH₂, NH₃\(l\) 2\) \S+ 3\) H₃O⁺$/, item.alkene);
      assert.match(item.product, product, item.alkene);
      if (item.style === 'product') continue;
      assert.deepEqual(Object.values(item.answer.roles), roles, item.alkene);
      assert.deepEqual(M.regions(item.answer.doc).line, roles.map((_, k) => Math.floor(k / 2)), item.alkene);
      assert.deepEqual(item.answer.titles, titles);
      // The acetylide's C⁻ is the carbon that carried the H.
      assert.equal(item.answer.doc.atoms.filter((t) => t.element === 'C' && t.charge === -1).length, 2, item.alkene);
    }
  }
});

test('elongation items are drawn as the app draws them: bonds of 40, nothing on top of anything', () => {
  for (const [reaction] of ways) {
    const items = series3(reaction);
    assert.ok(items.length >= 20);
    for (const { answer: { doc }, alkene } of items) {
      const at = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(doc, id));
      for (const b of doc.bonds) assert.ok(Math.abs(Math.hypot(at(b.a).x - at(b.b).x, at(b.a).y - at(b.b).y) - 40) < 0.5, alkene);
      for (const [i, p] of doc.atoms.entries()) for (const q of doc.atoms.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 30, alkene);
    }
  }
});

test('each style of an elongation asks what it should; the solution tells each line', () => {
  for (const [reaction, roles] of ways) {
    const items = series3(reaction);
    for (const item of items) {
      const [first] = checkMechanism(item.given, item.answer, item.steps);
      assert.equal(at(first), { arrows: 'missingArrow:deprotonation@1', structures: 'missingSpecies@1', complete: 'missingArrow:deprotonation@1', product: 'missingSpecies@1' }[item.style], `${item.style} ${item.alkene}`);
    }
    const item = /** @type {import('../src/mechanism/generate.js').Item} */ (items.find((i) => i.style === 'arrows'));
    assert.equal(answerMechanism(item, item.given).lines[0], 'Ion acétylure : Il manque la flèche d’un doublet de NH₂⁻ (la base) vers le H de la triple liaison.');
    const steps = solution(item).steps;
    assert.equal(steps.length, roles.length / 2);
    assert.ok(steps[0].includes('NH₂⁻') && steps[steps.length - 1].includes(item.product), reaction);
  }
});
