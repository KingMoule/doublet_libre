// @ts-check
import * as M from '../model.js';
import { isomorphisms, sameMolecule, toGraph } from '../naming/graph.js';
import { NamingError, nameOf } from '../naming/namer.js';
import { fr } from '../i18n/fr.js';
import { stereoWrong } from './stereo.js';

/**
 * Checks a drawn mechanism against the expected one (SPEC, Exercices de mécanisme). Both are drawings:
 * states (reactants, intermediates, products) between reaction arrows, and curved arrows leaving the
 * electrons of a state. They are compared on graphs (atoms, bonds, charges), never on coordinates, as
 * the nomenclature drawings are; a lone pair counts only as where an arrow starts.
 * @typedef {import('../model.js').Doc} Doc
 * @typedef {import('../model.js').CurvedArrow} CurvedArrow
 * @typedef {import('../naming/graph.js').Graph} Graph
 * @typedef {{doc: Doc, roles: Record<string, string>, forms?: Record<string, [string, string]>, titles?: string[], names?: string[], stereo?: string[], optional?: string[], product?: number,
 *   again?: number[]}} Mechanism
 *   roles: what each expected curved arrow does (pi, leaving, attack); forms: the bond an arrow drawn to an atom
 *   forms, where it matters (π drawn to the H, as in the textbooks, forms the C–H bond on the carbon with more H);
 *   titles: how the textbook names each step, one per reaction arrow (Amorçage, Propagation, étape 1…); names: each
 *   state's, where neither its steps nor their titles say it (the resonance forms of a benzenium ion);
 *   stereo: the centres and the C=C whose stereo the reaction fixes (syn, anti), by their ids (stereo.js);
 *   optional: the atoms of species that may be left out (the H–X beside a halogenation's product, figure 6.4);
 *   product: the state of the product, when it is not the last (a benzenium ion's forms come after it); again: the
 *   states that draw again what a step makes, which the student draws too (generate.js series)
 * @typedef {{code: string, at: 'state' | 'step', step: number, role?: string, ids: string[], params: Record<string, string | number>}} Finding
 *   at, step: a species' state (0: the reactants) or an arrow's step (1: the first); ids: what to outline
 * @typedef {{kind: 'pair' | 'bond' | 'atom' | 'new', atoms: string[]}} End where an arrow starts or ends, in the expected
 *   drawing's atoms: a lone pair on an atom, a bond, an atom, or a bond being formed
 * @typedef {{from: End, to: End}} Move
 */

const HALOGENS = ['F', 'Cl', 'Br', 'I'];

/**
 * What is wrong with a drawn mechanism, state by state, each state before the arrows leaving it; nothing when it is right.
 * @param {Doc} doc @param {Mechanism} answer @param {number[]} [steps] the steps whose arrows are asked (all of them by default)
 * @returns {Finding[]}
 */
export function checkMechanism(doc, answer, steps) {
  const got = M.regions(doc), want = M.regions(answer.doc);
  const n = want.arrows.length, lines = want.ys.length;
  if (got.arrows.length !== n || got.ys.length !== lines) return [{ code: 'steps', at: 'state', step: 0, ids: got.arrows.map((r) => r.id), params: { n, lines } }];
  /** @type {Finding[]} */
  const out = [];
  want.states.forEach((wanted, k) => {
    const { found, maps } = species(doc, got.states[k], answer.doc, wanted, k, answer.stereo, answer.optional);
    out.push(...found);
    // The reaction arrow that leaves this state: ↔ between two forms, never → (and ⇌ or → stay free); then its
    // curved arrows, on its line.
    const s = want.steps.findIndex((st) => st.from === k);
    const resonance = s >= 0 && want.arrows[s].kind === 'resonance';
    if (s >= 0 && resonance !== (got.arrows[s].kind === 'resonance')) out.push({ code: 'kind', at: 'step', step: s + 1, ids: [got.arrows[s].id], params: { resonance: resonance ? 1 : 0 } });
    if (s >= 0 && (!steps || steps.includes(s + 1))) out.push(...arrows(doc, got.states[k], answer, wanted, maps, s + 1));
  });
  return out;
}

/** The species an atom belongs to, by its name (HBr, Br⁻, H₂O, H₃O⁺, an alkene's). @param {Doc} doc @param {string} id */
const speciesOf = (doc, id) => label(toGraph(doc, M.component(doc, id)));

// ---------- species ----------

/** The molecules and ions of a state: its atoms grouped by bonds, each as a graph (H left out). @param {Doc} doc @param {string[]} ids */
export function parts(doc, ids) {
  const left = new Set(ids);
  /** @type {{ids: string[], g: Graph}[]} */
  const out = [];
  for (const id of ids) {
    if (!left.has(id)) continue;
    const group = [...M.component(doc, id)].filter((a) => left.has(a));
    group.forEach((a) => left.delete(a));
    const g = toGraph(doc, group);
    if (g.atoms.length) out.push({ ids: group, g });
  }
  return out;
}

/** Whether two lists of molecules are the same, whatever their order. @param {Graph[]} gs @param {Graph[]} hs */
export const sameSet = (gs, hs) => { const left = [...hs]; return gs.length === hs.length && gs.every((g) => { const i = left.findIndex((h) => sameMolecule(g, h)); return i >= 0 && left.splice(i, 1).length; }); };

/**
 * Whether two reactions give the same products on one substrate, with the stereo the first fixes (Lindlar's cis
 * alkene against Na in NH₃'s trans one): made from the same atoms, they keep their ids.
 * @param {Doc} a @param {Doc} b @param {string[]} fixed reactions.js fixes, for a
 */
export function sameProducts(a, b, fixed) {
  const all = (/** @type {Doc} */ d) => parts(d, d.atoms.map((t) => t.id)).map((m) => m.g);
  return sameSet(all(a), all(b)) && !stereoWrong(b, a, fixed, [new Map(a.atoms.map((t) => [t.id, t.id]))]);
}
const charge = (/** @type {Graph} */ g) => g.atoms.reduce((s, a) => s + a.charge, 0);
const formula = (/** @type {Graph} */ g) => `${g.atoms.map((a) => a.el).sort().join('')}${charge(g)}`;
const radicals = (/** @type {Graph} */ g) => g.atoms.reduce((s, a) => s + (a.radical ?? 0), 0);
/** The atoms and bonds alone, without charges or single electrons. @param {Graph} g */
const skeleton = (g) => ({ ...g, atoms: g.atoms.map((a) => ({ el: a.el, charge: 0 })) });
/** @param {Generator<number[]>} gen @param {number} n */
const take = (gen, n) => { const out = []; for (const x of gen) { out.push(x); if (out.length >= n) break; } return out; };

/**
 * Pairs the drawn species of a state with the expected ones. What is left is told apart: the same atoms
 * with a charge elsewhere (the + on the wrong carbon) or missing, an isomer (the anti-Markovnikov product),
 * another species, a species missing or one too many; a pair whose stereo is not the one the reaction fixes.
 * maps: for each pair, the matches of its atoms.
 * @param {Doc} doc @param {string[]} ids @param {Doc} ans @param {string[]} wantIds @param {number} k @param {string[]} [fixed] Mechanism.stereo
 * @param {string[]} [optional] Mechanism.optional
 */
function species(doc, ids, ans, wantIds, k, fixed = [], optional = []) {
  const drawn = parts(doc, ids);
  /** @type {{from: string[], to: string[], isos: number[][]}[]} */
  const maps = [];
  /** @type {Finding[]} */
  const found = [];
  const missing = parts(ans, wantIds).filter((e) => {
    const d = drawn.find((x) => sameMolecule(x.g, e.g));
    if (!d) return true;
    drawn.splice(drawn.indexOf(d), 1);
    const from = /** @type {string[]} */ (d.g.ids), to = /** @type {string[]} */ (e.g.ids), isos = take(isomorphisms(d.g, e.g), 24);
    maps.push({ from, to, isos });
    const own = fixed.filter((id) => to.includes(id) || to.includes(M.findBond(ans, id)?.a ?? ''));
    const wrong = stereoWrong(doc, ans, own, isos.map((iso) => new Map(from.map((id, i) => [to[iso[i]], id]))));
    if (wrong) found.push({ code: wrong, at: 'state', step: k, ids: d.ids, params: { group: e.g.atoms.find((a) => a.el !== 'C')?.el ?? '' } });
    return false;
  }).filter((e) => !e.ids.some((id) => optional.includes(id)));
  for (const e of missing) {
    const d = drawn.find((x) => sameMolecule(skeleton(x.g), skeleton(e.g))) ?? drawn.find((x) => formula(x.g) === formula(e.g)) ?? drawn[0];
    if (!d) { found.push({ code: 'missingSpecies', at: 'state', step: k, ids: [], params: { name: label(e.g) } }); continue; }
    drawn.splice(drawn.indexOf(d), 1);
    // The same atoms and bonds: a charge or a single electron missing, or on the wrong atom.
    const code = sameMolecule(skeleton(d.g), skeleton(e.g))
      ? (charge(d.g) !== charge(e.g) ? 'charge' : radicals(d.g) !== radicals(e.g) ? 'radical' : radicals(e.g) ? 'radicalPosition' : 'cationPosition')
      : formula(d.g) === formula(e.g) ? 'isomer' : 'otherSpecies';
    // What the expected species says: its charged atom (C+, O+, Br-), the atom of its single electron, and the
    // group a product carries (Br, O).
    const charged = e.g.atoms.find((a) => a.charge);
    const params = {
      name: label(d.g), charged: charged ? `${charged.el}${charged.charge > 0 ? '+' : '-'}` : '',
      single: e.g.atoms.find((a) => a.radical)?.el ?? '', group: e.g.atoms.find((a) => a.el !== 'C')?.el ?? '',
    };
    found.push({ code, at: 'state', step: k, ids: d.ids, params });
  }
  // A species drawn twice where the textbook writes a coefficient (2 RO•, figure 7.12).
  const expected = parts(ans, wantIds);
  for (const d of drawn) {
    const again = expected.find((e) => sameMolecule(d.g, e.g));
    found.push(again ? { code: 'twice', at: 'state', step: k, ids: d.ids, params: { name: label(again.g) } } : { code: 'extraSpecies', at: 'state', step: k, ids: d.ids, params: {} });
  }
  return { found, maps };
}

/** A lone halogen, oxygen or nitrogen by what it is with its H: HBr, Br⁻, H₂O, H₃O⁺, HO⁻, NH₂⁻. */
const ALONE = /** @type {Record<string, Record<number, string>>} */ ({
  O: { [-1]: 'HO⁻', 0: 'H₂O', 1: 'H₃O⁺' },
  N: { [-1]: 'NH₂⁻', 0: 'NH₃', 1: 'NH₄⁺' },
  S: { [-1]: 'HS⁻', 0: 'H₂S' },
  ...Object.fromEntries(HALOGENS.map((x) => [x, { [-1]: `${x}⁻`, 0: `H${x}` }])),
});

/** Species by their formula (and • for a radical): CO₂, and those of a generic R (figure 7.12). */
const FORMULAS = /** @type {Record<string, string>} */ ({ COO0: 'CO₂', OORR0: 'ROOR', OR0: 'ROH', 'OR0•': 'RO•', 'CO-1': 'CH₃O⁻', 'CCO-1': 'CH₃CH₂O⁻', 'CN-1': 'CN⁻',
  // ZnCl₂ and what it leaves with (figure 10.9).
  ClClZn0: 'ZnCl₂', 'ClClOZn-1': '[Zn(OH)Cl₂]⁻',
  // The acid of an alcohol's dehydration, and its anion (figure 10.14).
  OOOOS0: 'H₂SO₄', 'OOOOS-1': 'HSO₄⁻',
  // The Lewis acids of the aromatic substitutions, the complex X–X⁺–MX₃⁻ and MX₄⁻ (figures 8.11 to 8.15).
  ...Object.fromEntries(['Br', 'Cl'].flatMap((x) => ['Fe', 'Al'].flatMap((m) => {
    const key = (/** @type {number} */ n, /** @type {number} */ c) => `${[...Array(n).fill(x), m].sort().join('')}${c}`;
    return [[key(3, 0), `${m}${x}₃`], [key(4, -1), `${m}${x}₄⁻`], [key(5, 0), `${x}–${x}–${m}${x}₃`]];
  }))),
  // The other electrophiles (figures 8.12 to 8.14): NO₂⁺, HSO₃⁺, a primary halide's complex with AlCl₃.
  NOO1: 'NO₂⁺', OOOS1: 'HSO₃⁺', AlCClClClCl0: 'CH₃–Cl–AlCl₃', AlCCClClClCl0: 'CH₃CH₂–Cl–AlCl₃',
  // The sulfonation's product, which the namer leaves out.
  CCCCCCOOOS0: fr.mechanism.aromatic.sulfonic });

/**
 * How a species is called in a message: HBr, Br⁻, Br•, H₂O, H₃O⁺, CO₂, RO•, or its name; what it is when the namer
 * leaves it out (an acid, the bridged ion, a radical, the acetylide ion); nothing for the rest (a carbocation).
 * @param {Graph} g
 */
export function label(g) {
  const single = radicals(g) ? '•' : '';
  // A lone atom by its formula, but methane by its name, as ethane.
  if (g.atoms.length === 1 && (g.atoms[0].el !== 'C' || g.atoms[0].charge || single)) {
    const { el, charge: c } = g.atoms[0];
    return single ? `${el}•` : ALONE[el]?.[c] ?? `${el}${c < 0 ? '⁻' : c > 0 ? '⁺' : ''}`;
  }
  if (FORMULAS[formula(g) + single]) return FORMULAS[formula(g) + single];
  // The namer names the skeleton: a radical goes by what it is.
  if (single) return fr.mechanism.kinds.radical;
  if (g.atoms.length === 2 && g.atoms[0].el === g.atoms[1].el && HALOGENS.includes(g.atoms[0].el) && !charge(g)) return `${g.atoms[0].el}₂`;
  try { return nameOf(g).name; } catch (e) {
    if (!(e instanceof NamingError)) throw e;
    const k = kind(g);
    return (k === 'acid' && acidName(g)) || (fr.mechanism.kinds[/** @type {'acid'} */ (k)] ?? '');
  }
}

/**
 * An acid's name, from the aldehyde with the same carbons: -al becomes -oïque, -carbaldéhyde -carboxylique
 * (propanal, acide propanoïque; butanedial, acide butanedioïque); nothing when the namer cannot name that aldehyde.
 * @param {Graph} g
 */
function acidName(g) {
  // The OH of each COOH taken away: an O with one single bond, to a carbon that has a C=O.
  const keep = g.atoms.map((a, i) => !(a.el === 'O' && g.bonds.filter((b) => b.a === i || b.b === i).length === 1 && g.bonds.some((b) => (b.a === i || b.b === i) && b.order === 1
    && g.bonds.some((c) => c.order === 2 && [c.a, c.b].includes(b.a === i ? b.b : b.a) && g.atoms[c.a === (b.a === i ? b.b : b.a) ? c.b : c.a].el === 'O'))));
  const index = new Map(g.atoms.map((_, i) => i).filter((i) => keep[i]).map((i, k) => [i, k]));
  /** @type {Graph} */
  const aldehyde = { atoms: g.atoms.filter((_, i) => keep[i]), bonds: g.bonds.filter((b) => keep[b.a] && keep[b.b]).map((b) => ({ ...b, a: /** @type {number} */ (index.get(b.a)), b: /** @type {number} */ (index.get(b.b)) })) };
  try {
    const name = nameOf(aldehyde).name;
    return /al$|carbaldéhyde$/.test(name) ? fr.mechanism.acidName(name.replace(/carbaldéhyde$/, 'carboxylique').replace(/al$/, 'oïque')) : '';
  } catch (e) { if (e instanceof NamingError) return ''; throw e; }
}

/**
 * The molecules of a drawing as a message names them, CO₂ and H₂O last: « un acide carboxylique + CO₂ + H₂O ».
 * @param {Doc} doc @param {string[]} [ids] the atoms to name, all by default
 */
export function named(doc, ids = doc.atoms.map((a) => a.id)) {
  const all = parts(doc, ids).map((p) => label(p.g)).filter(Boolean);
  const small = (/** @type {string} */ n) => n === 'CO₂' || n === 'H₂O';
  return [...all.filter((n) => !small(n)), ...all.filter(small)].join(' + ');
}

/**
 * What a molecule the namer leaves out is: an acid (a C with =O and an OH), a bridged ion (Br⁺ in its place).
 * @param {Graph} g
 */
function kind(g) {
  const bonds = (/** @type {number} */ i) => g.bonds.filter((b) => b.a === i || b.b === i);
  const other = (/** @type {{a: number, b: number}} */ b, /** @type {number} */ i) => (b.a === i ? b.b : b.a);
  const isO = (/** @type {number} */ i) => g.atoms[i].el === 'O';
  if (g.atoms.some((a, i) => a.el === 'C' && bonds(i).some((b) => b.order === 2 && isO(other(b, i))) && bonds(i).some((b) => b.order === 1 && isO(other(b, i)) && bonds(other(b, i)).length === 1))) return 'acid';
  if (g.atoms.some((a, i) => a.el === 'C' && a.charge === -1 && bonds(i).some((b) => b.order === 3))) return 'acetylide';
  // A halogen with its + (a bromonium ion) bonded to two carbons bonded together: a ring of three.
  const bridged = g.atoms.some((a, i) => {
    const cs = bonds(i).map((b) => other(b, i));
    return HALOGENS.includes(a.el) && a.charge === 1 && cs.length === 2 && g.bonds.some((b) => [b.a, b.b].sort().join() === [...cs].sort().join());
  });
  return bridged ? 'bridged' : '';
}

/**
 * A start drawn for products (the Substrat style): one alkene (or alkyne) before the reaction arrow, which the
 * reaction turns into the products after it, whichever it is. made: the reaction applied to a drawing, null when
 * the textbook would not decide (reactions.js outcome).
 * @param {Doc} doc @param {Mechanism} answer @param {(d: Doc) => Doc | null} made
 * @param {'alkene' | 'alkyne'} [family] what to draw: one C=C, or one C≡C
 * @returns {Finding[]}
 */
export function checkSubstrate(doc, answer, made, family = 'alkene') {
  const got = M.regions(doc), want = M.regions(answer.doc);
  if (got.arrows.length !== want.arrows.length) return [{ code: 'steps', at: 'state', step: 0, ids: got.arrows.map((r) => r.id), params: { n: want.arrows.length } }];
  const drawn = parts(doc, got.states[0]);
  const ids = drawn.flatMap((d) => d.ids);
  const pis = drawn[0]?.g.bonds.filter((b) => b.order > 1 && drawn[0].g.atoms[b.a].el === 'C' && drawn[0].g.atoms[b.b].el === 'C') ?? [];
  if (drawn.length !== 1 || pis.length !== 1 || pis[0].order !== (family === 'alkyne' ? 3 : 2)) return [{ code: 'noAlkene', at: 'state', step: 0, ids, params: { family } }];
  const alkene = structuredClone(doc);
  alkene.atoms = alkene.atoms.filter((a) => ids.includes(a.id) || (a.element === 'H' && M.neighbors(doc, a.id).some((n) => ids.includes(n))));
  alkene.bonds = alkene.bonds.filter((b) => alkene.atoms.some((a) => a.id === b.a) && alkene.atoms.some((a) => a.id === b.b));
  const out = made(alkene);
  if (!out) return [{ code: 'undecided', at: 'state', step: 0, ids, params: { family } }];
  const gave = parts(out, out.atoms.map((a) => a.id)).map((p) => p.g);
  if (sameSet(gave, parts(answer.doc, want.states[want.arrows.length]).map((p) => p.g))) return [];
  return [{ code: 'otherAlkene', at: 'state', step: 0, ids, params: { names: named(out), family } }];
}

// ---------- curved arrows ----------

/** The atoms an anchor rests on. @param {Doc} doc @param {import('../model.js').Anchor} an */
export function atomsOf(doc, an) {
  if ('mark' in an) return [doc.marks.find((m) => m.id === an.mark)?.atom ?? ''];
  if ('bond' in an) { const b = M.findBond(doc, an.bond); return b ? [b.a, b.b] : []; }
  if ('atom' in an) return [an.atom];
  return 'between' in an ? [...an.between] : []; // an arrow of a lab set-up rests on no atom
}

/** Where an arrow starts or ends, its atoms named by id (the expected drawing's). @param {Doc} doc @param {import('../model.js').Anchor} an @param {(id: string) => string} id @returns {End} */
function end(doc, an, id) {
  const kind = 'mark' in an ? 'pair' : 'bond' in an ? 'bond' : 'atom' in an ? 'atom' : 'new';
  return { kind, atoms: atomsOf(doc, an).map(id).sort() };
}
const same = (/** @type {End} */ p, /** @type {End} */ q) => p.kind === q.kind && p.atoms.join() === q.atoms.join();

/**
 * Whether a drawn target is where the expected arrow goes: the same, or an atom standing for the bond it
 * forms with the electrons' atom (π to the H for the C–H bond, Br⁻ to the C⁺ for the C–Br bond).
 * @param {End} to @param {Move} e
 */
function fits(to, e) {
  if (same(to, e.to)) return true;
  // A bond already there, toward which electrons go to make it double (C–H to C–C⁺, a form's π to the next C–C⁺).
  if (to.kind === 'bond' && e.to.kind === 'new' && to.atoms.join() === e.to.atoms.join()) return true;
  const formed = to.kind === 'new' ? to : e.to.kind === 'new' ? e.to : null;
  const atom = to.kind === 'atom' ? to : e.to.kind === 'atom' ? e.to : null;
  if (!formed || !atom) return false;
  const other = formed.atoms.find((a) => a !== atom.atoms[0]);
  return formed.atoms.includes(atom.atoms[0]) && !!other && e.from.atoms.includes(other);
}

/**
 * The drawn atoms matched to the expected ones, in every way a symmetric molecule allows (at most 200).
 * @param {{from: string[], to: string[], isos: number[][]}[]} maps @returns {Generator<Map<string, string>>}
 */
function* mappings(maps) {
  let count = 0;
  /** @param {number} k @param {Map<string, string>} map @returns {Generator<Map<string, string>>} */
  function* walk(k, map) {
    if (count >= 200) return;
    if (k === maps.length) { count++; yield map; return; }
    const { from, to, isos } = maps[k];
    for (const iso of isos) yield* walk(k + 1, new Map([...map, ...from.map((id, i) => /** @type {[string, string]} */ ([id, to[iso[i]]]))]));
  }
  yield* walk(0, new Map());
}

/**
 * Atoms named as the expected drawing names them: an H by the atom it hangs on, so that any H of H₃O⁺ or of
 * an oxonium is the same; any other atom by its match.
 * @param {Doc} doc @param {(id: string) => string} match
 */
const naming = (doc, match) => (/** @type {string} */ a) => {
  if (M.findAtom(doc, a)?.element !== 'H') return match(a);
  const [n] = M.neighbors(doc, a);
  return `H@${n ? match(n) : `?${a}`}`;
};

/**
 * The arrows of a step: each expected one is looked for among the drawn ones by the electrons it moves.
 * A symmetric molecule matches in several ways; the one that leaves the least to say is kept.
 * @param {Doc} doc @param {string[]} ids @param {Mechanism} answer @param {string[]} wantIds
 * @param {{from: string[], to: string[], isos: number[][]}[]} maps @param {number} step
 */
function arrows(doc, ids, answer, wantIds, maps, step) {
  const from = (/** @type {Doc} */ d, /** @type {string[]} */ state) => d.curvedArrows.filter((c) => atomsOf(d, c.from).some((a) => state.includes(a)));
  const drawn = from(doc, ids), expected = from(answer.doc, wantIds);
  const own = naming(answer.doc, (a) => a);
  const want = expected.map((c) => {
    const formed = answer.forms?.[c.id];
    return { c, move: { from: end(answer.doc, c.from, own), to: formed ? { kind: /** @type {const} */ ('new'), atoms: formed.map(own).sort() } : end(answer.doc, c.to, own) } };
  });
  /** @type {Finding[] | null} */
  let best = null;
  for (const map of mappings(maps)) {
    const id = naming(doc, (a) => map.get(a) ?? `?${a}`);
    const found = compare(drawn.map((c) => ({ c, move: { from: end(doc, c.from, id), to: end(doc, c.to, id) } })), want, answer.roles, step, (c) => said(answer.doc, c));
    if (!best || found.length < best.length) best = found;
    if (!best.length) break;
  }
  return best ?? [];
}

/**
 * What the messages say of an expected arrow: the species its electrons come from (Br⁻, H₂O), the species of
 * the atom that receives them (HBr, H₃O⁺), that atom's element (Br, O), the bond it breaks, that atom last
 * (H–Br, Br–Br, C–Br, C=C), and how many electrons it moves.
 * @param {Doc} doc @param {CurvedArrow} c
 */
function said(doc, c) {
  const from = atomsOf(doc, c.from), to = atomsOf(doc, c.to);
  const atom = to.find((a) => !from.includes(a)) ?? to[0];
  const el = (/** @type {string} */ id) => M.findAtom(doc, id)?.element ?? '';
  const sign = 'bond' in c.from && M.findBond(doc, c.from.bond)?.order === 2 ? '=' : '–';
  const bond = 'bond' in c.from ? [...from.filter((a) => a !== atom), ...from.filter((a) => a === atom)].map(el).join(sign) : '';
  return { source: speciesOf(doc, from[0]), target: speciesOf(doc, atom), el: el(atom), bond, electrons: c.electrons };
}

/**
 * Drawn arrows against the expected ones: first those drawn right (a half arrow said so), then for each one
 * missing, an arrow from its electrons to the wrong place, one the other way round, or none; what is left is too many.
 * @param {{c: CurvedArrow, move: Move}[]} drawn @param {{c: CurvedArrow, move: Move}[]} expected
 * @param {Record<string, string>} roles @param {number} step @param {(c: CurvedArrow) => Record<string, string | number>} params what a message says of an expected arrow
 * @returns {Finding[]}
 */
function compare(drawn, expected, roles, step, params) {
  /** @type {Finding[]} */
  const found = [];
  const left = [...drawn];
  const finding = (/** @type {string} */ code, /** @type {CurvedArrow} */ e, /** @type {CurvedArrow} [s] */ s) => found.push({ code, at: 'step', step, role: roles[e.id], ids: s ? [s.id] : [], params: params(e) });
  const take = (/** @type {(d: {c: CurvedArrow, move: Move}) => boolean} */ f) => { const i = left.findIndex(f); return i < 0 ? null : left.splice(i, 1)[0]; };
  const unmatched = expected.filter((e) => {
    const s = take((d) => same(d.move.from, e.move.from) && fits(d.move.to, e.move));
    if (s && s.c.electrons !== e.c.electrons) finding('halfArrow', e.c, s.c);
    return !s;
  });
  for (const e of unmatched) {
    const s = take((d) => same(d.move.from, e.move.from));
    if (s) {
      // The bond being formed on the wrong atom of the electrons' bond: the H on the wrong carbon of the C=C.
      const wrongEnd = s.move.to.kind === 'new' && e.move.to.kind === 'new' && s.move.to.atoms.some((a) => !e.move.from.atoms.includes(a) && e.move.to.atoms.includes(a));
      finding(wrongEnd && roles[e.c.id] === 'pi' ? 'markovnikovArrow' : 'wrongTarget', e.c, s.c);
      continue;
    }
    const r = take((d) => d.move.from.atoms.every((a) => e.move.to.atoms.includes(a)) && d.move.to.atoms.some((a) => e.move.from.atoms.includes(a)));
    finding(r ? 'reversed' : 'missingArrow', e.c, r?.c);
  }
  for (const d of left) found.push({ code: 'extraArrow', at: 'step', step, ids: [d.c.id], params: {} });
  return found;
}
