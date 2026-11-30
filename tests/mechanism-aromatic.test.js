import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { builder } from '../src/templates.js';
import { checkDoc } from '../src/checks.js';
import { targetValence } from '../src/chem.js';
import { checkMechanism, label, parts } from '../src/mechanism/check.js';
import { answerMechanism } from '../src/mechanism/exercise.js';
import { series } from '../src/mechanism/generate.js';
import { fr } from '../src/i18n/fr.js';

// Phase 39: the bromation of benzene as the course draws it (SPEC, Composés aromatiques): figure 8.11, step 2 only,
// on two lines, the teacher's choices (2026-11-30).

/**
 * A benzene ring in Kekulé, centred on (cx, cy), C0 on the right: its double bonds (pairs of ring indices), the
 * carbon that carries the + (−1: none), the sp³ C0 with Br up right and H down right when bonded (sub).
 * @param {ReturnType<typeof builder>} b @param {number} cx @param {number} cy @param {[number, number][]} doubles
 * @param {number} plus @param {'sp3' | 'Br' | ''} sub
 */
function ring(b, cx, cy, doubles, plus, sub) {
  // Vertex k at 60k degrees on a circle of one bond length (GR-3.2.1): C0 right, C1 down right, then clockwise.
  const c = [0, 1, 2, 3, 4, 5].map((k) => b.atom('C', M.r2(cx + 40 * Math.cos((k * Math.PI) / 3)), M.r2(cy + 40 * Math.sin((k * Math.PI) / 3)), k === plus ? 1 : 0));
  const bonds = [0, 1, 2, 3, 4, 5].map((k) => b.bond(c[k], c[(k + 1) % 6], doubles.some(([p, q]) => (p === k && q === (k + 1) % 6) || (q === k && p === (k + 1) % 6)) ? 2 : 1));
  /** @type {{id: string, lp: string[]} | null} */ let br = null, h = null;
  /** @type {string} */ let ch = '';
  if (sub === 'sp3') {
    // Two bonds 30° each side of the ring's radius.
    br = b.atom('Br', M.r2(cx + 74.64), cy - 20, 0, 3);
    h = b.atom('H', M.r2(cx + 74.64), cy + 20);
    b.bond(c[0], br); ch = b.bond(c[0], h);
  } else if (sub === 'Br') {
    br = b.atom('Br', cx + 80, cy, 0, 3);
    b.bond(c[0], br);
  }
  /** The bond between ring carbons k and k + 1. @param {number} k */
  const bond = (k) => bonds[k % 6];
  return { c, bond, br, h, ch };
}

/**
 * FeBr₃ (or AlBr₃), its Br up, right and down; FeBr₄⁻ with a fourth Br on its left, the one given (the Br⁺ of the
 * complex) or a new one. @param {ReturnType<typeof builder>} b @param {number} x @param {number} y
 * @param {{id: string, lp: string[]} | 'new' | null} left @param {string} [metal]
 */
function metal(b, x, y, left, metal = 'Fe') {
  const m = b.atom(metal, x, y, left ? -1 : 0);
  for (const [dx, dy] of [[0, -40], [40, 0], [0, 40]]) b.bond(m, b.atom('Br', x + dx, y + dy, 0, 3));
  if (!left) return { m, on: m, bond: '' };
  const on = left === 'new' ? b.atom('Br', x - 40, y, 0, 3) : left;
  return { m, on, bond: b.bond(on, m) };
}

const Y2 = 220; // the second line, far enough below the first for model.js regions

/**
 * Figure 8.11, step 2, as the teacher wants it (SPEC):
 * - line 1: benzene + Br–Br⁺–FeBr₃⁻ → (a π bond to the end Br; Br–Br⁺ to Br⁺) form 1 + FeBr₄⁻ → (Fe–Br to the H;
 *   C–H to C–C⁺) bromobenzene + HBr + FeBr₃;
 * - line 2: form 1 ↔ form 2 ↔ form 3, the double bond next to C⁺ toward the bond it makes with it.
 */
function figure811() {
  const b = builder();
  const A = fr.mechanism.aromatic;
  b.text(60, -70, A.lines[0], 14);
  // Line 1.
  const benzene = ring(b, 40, 0, [[0, 1], [2, 3], [4, 5]], -1, '');
  b.plus(115);
  const end = b.atom('Br', 150, 0, 0, 3), cation = b.atom('Br', 190, 0, 1, 2);
  const complex = b.bond(end, cation);
  metal(b, 230, 0, cation);
  b.step(300, 380, fr.mechanism.slow);
  const form = ring(b, 440, 0, [[2, 3], [4, 5]], 1, 'sp3');
  b.plus(550);
  const base = metal(b, 630, 0, 'new');
  b.step(710, 790, fr.mechanism.fast);
  ring(b, 850, 0, [[0, 1], [2, 3], [4, 5]], -1, 'Br');
  b.plus(965);
  b.bond(b.atom('H', 990, 0), b.atom('Br', 1030, 0, 0, 3));
  b.plus(1065);
  metal(b, 1110, 0, null);
  // Line 2.
  b.text(115, Y2 - 70, A.lines[1], 14);
  const f1 = ring(b, 40, Y2, [[2, 3], [4, 5]], 1, 'sp3');
  b.step(150, 230, '', '', Y2);
  const f2 = ring(b, 300, Y2, [[1, 2], [4, 5]], 3, 'sp3');
  b.step(410, 490, '', '', Y2);
  const f3 = ring(b, 560, Y2, [[1, 2], [3, 4]], 5, 'sp3');
  b.arrow({ bond: benzene.bond(0) }, { atom: end.id });
  b.arrow({ bond: complex }, { atom: cation.id });
  b.arrow({ bond: base.bond }, { atom: /** @type {{id: string}} */ (form.h).id });
  b.arrow({ bond: form.ch }, { bond: form.bond(0) });
  b.arrow({ bond: f1.bond(2) }, { bond: f1.bond(1) });
  b.arrow({ bond: f2.bond(4) }, { bond: f2.bond(3) });
  const doc = b.done();
  doc.reactionArrows[2].kind = 'resonance';
  doc.reactionArrows[3].kind = 'resonance';
  const [ring1, leaving, proton, aromatic, shift1, shift2] = doc.curvedArrows.map((c) => c.id);
  /** @type {import('../src/mechanism/check.js').Mechanism} */
  const answer = {
    doc,
    roles: { [ring1]: 'ring', [leaving]: 'leaving', [proton]: 'proton', [aromatic]: 'aromatic', [shift1]: 'shift', [shift2]: 'shift' },
    // The bonds these arrows make: C0–Br, H–Br, C0=C1, C1=C2, C3=C4.
    forms: {
      [ring1]: [benzene.c[0].id, end.id], [proton]: [base.on.id, /** @type {{id: string}} */ (form.h).id],
      [aromatic]: [form.c[0].id, form.c[1].id], [shift1]: [f1.c[1].id, f1.c[2].id], [shift2]: [f2.c[3].id, f2.c[4].id],
    },
    titles: A.steps, names: A.states,
  };
  return { answer, form, f1, f2, f3 };
}

/** An item of the bromation, its arrows asked (Flèches). @param {import('../src/mechanism/check.js').Mechanism} answer */
const itemOf = (answer) => /** @type {import('../src/mechanism/generate.js').Item} */ (/** @type {unknown} */ ({ reaction: 'aromatichalogenation', style: 'arrows', x: 'Br', answer, steps: [1, 2, 3, 4] }));

/** What the student is told of a drawing: its one line, or right. @param {M.Doc} doc */
function told(doc) {
  const { answer } = figure811();
  const a = answerMechanism(itemOf(answer), doc);
  return a.verdict === 'right' ? 'right' : a.lines[0];
}

test('Fe and Al: three bonds, four as Fe⁻ or Al⁻ (FeBr₄⁻, AlCl₄⁻), as Zn and B', () => {
  for (const el of ['Fe', 'Al']) {
    assert.equal(targetValence(el), 3);
    assert.equal(targetValence(el, -1), 4);
  }
});

test('Figure 8.11 by hand: right by its own correction, and no warning (octets, charges, resonance)', () => {
  const { answer } = figure811();
  assert.deepEqual(checkMechanism(answer.doc, answer), []);
  assert.deepEqual(checkDoc(answer.doc), []);
  const { states, ys } = M.regions(answer.doc);
  assert.equal(ys.length, 2);
  assert.equal(states.length, 6);
  // Each species by its name, as the messages say them: the catalyst given back is FeBr₃.
  const names = (/** @type {number} */ k) => parts(answer.doc, states[k]).map((p) => label(p.g));
  assert.deepEqual(names(0), ['benzène', 'Br–Br–FeBr₃']);
  assert.deepEqual(names(1).slice(1), ['FeBr₄⁻']);
  assert.deepEqual(names(2), ['bromobenzène', 'HBr', 'FeBr₃']);
});

test('An arrow drawn to C⁺ stands for the C–C⁺ bond it makes, and the other way round', () => {
  const { answer, form, f1 } = figure811();
  const doc = structuredClone(answer.doc);
  const [, , , aromatic, shift1] = doc.curvedArrows;
  aromatic.to = { atom: form.c[1].id };
  shift1.to = { atom: f1.c[1].id };
  assert.equal(told(doc), 'right');
});

test('Each arrow forgotten has its message, said where it is (Étape 2a, 2b, Forme limite 1)', () => {
  const { answer } = figure811();
  const without = (/** @type {number} */ k) => { const d = structuredClone(answer.doc); d.curvedArrows.splice(k, 1); return d; };
  assert.equal(told(without(0)), 'Étape 2a : Il manque la flèche d’une double liaison du cycle vers le Br de Br–Br–FeBr₃ : le benzène, nucléophile, attaque l’électrophile.');
  // The rule of the halogens' X–X (figure 7.23), read again with Br–Br⁺ of the complex (CLAUDE.md).
  assert.equal(told(without(1)), 'Étape 2a : Il manque la flèche de la liaison Br–Br vers le brome : sans elle, le Br aurait deux liaisons.');
  assert.equal(told(without(2)), 'Étape 2b : Il manque la flèche de la base, FeBr₄⁻, vers le H du carbone sp³ du cycle : en partant, ce H rend au cycle son aromaticité.');
  assert.equal(told(without(3)), 'Étape 2b : Il manque la flèche de la liaison C–H vers la liaison C–C⁺ : ses électrons reforment la double liaison, et le cycle redevient aromatique.');
  assert.equal(told(without(4)), 'Forme limite 1 : Il manque la flèche de la double liaison voisine du carbocation vers la liaison C–C⁺ : la charge + passe deux carbones plus loin, ce qui donne la forme limite suivante.');
});

test('Two forms joined by →, or a step by ↔, is said; ⇌ and → stay free', () => {
  const { answer } = figure811();
  const arrow = structuredClone(answer.doc);
  arrow.reactionArrows[2].kind = 'forward';
  assert.equal(told(arrow), 'Forme limite 1 : Deux formes limites se relient par une flèche de résonance ↔ : seuls les électrons se déplacent, aucun atome.');
  const resonance = structuredClone(answer.doc);
  resonance.reactionArrows[0].kind = 'resonance';
  assert.equal(told(resonance), 'Étape 2a : Une flèche de résonance ↔ relie deux formes limites ; une étape de réaction se note →.');
  // A hydration's ⇌ drawn as →, still right.
  const [it] = series('hydration-complete', 1, 1).items;
  const doc = structuredClone(it.answer.doc);
  for (const r of doc.reactionArrows) r.kind = 'forward';
  assert.deepEqual(checkMechanism(doc, it.answer), []);
});

test('A form with its + on the wrong carbon, or a double bond missing, is said, as a state', () => {
  const { answer, f2, f3 } = figure811();
  const meta = structuredClone(answer.doc);
  // From C5, ortho to the sp³ carbon, to C2, meta.
  /** @type {M.Atom} */ (M.findAtom(meta, f3.c[5].id)).charge = 0;
  /** @type {M.Atom} */ (M.findAtom(meta, f3.c[2].id)).charge = 1;
  assert.equal(told(meta), 'Forme limite 3 : La charge + d’un ion benzénium est en ortho ou en para du carbone sp³ : sur son voisin dans la forme 1, puis deux carbones plus loin à chaque forme limite.');
  const single = structuredClone(answer.doc);
  /** @type {M.Bond} */ (M.findBond(single, f2.bond(4))).order = 1;
  assert.equal(told(single), 'Forme limite 2 : Vérifiez les doubles liaisons du cycle : le carbone sp³ et le C⁺ n’en ont aucune, les quatre autres carbones en forment deux.');
});
