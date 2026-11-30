// @ts-check
import * as M from '../model.js';
import { fr } from '../i18n/fr.js';
import { sameMolecule, toGraph } from '../naming/graph.js';
import { label, parts } from '../mechanism/check.js';
import { NET, acetylide, couple, extension, familyOf, outcome, partnerOf, substitution, untangle } from '../mechanism/reactions.js';
import { REACTIONS, electrophile, waysOf, written } from '../mechanism/generate.js';

/**
 * The engine of the syntheses (SPEC, Voies de synthèse et casse-têtes): the reactions of reactions.js as steps to
 * chain. A step is conditions as written over and under an arrow, and the ways they act: the reactions written so,
 * each on the molecules of its family (HBr: on an alkene, on an alcohol), with what it takes. No chemistry of its
 * own: a molecule is taken from one step to the next, and a search finds the shortest route between two.
 * @typedef {{reaction: string, x: string, family: string, make: (d: M.Doc, partner?: M.Doc) => M.Doc | null, partner?: M.Doc}} Way
 *   reaction: a key of NET, or 'acetylide' for the ion's forming; family: what it acts on (kindOf); partner: the
 *   drawing of the partner a step names (bromoéthane, propanone), as a solution draws it over its arrow
 * @typedef {{text: string, over: string[], ways: Way[], drawn?: boolean}} Step text: its conditions as a title writes
 *   them, or the menu's entry of a step whose partner is drawn over the arrow (drawn: SPEC, Le partenaire dessiné)
 */

/**
 * What a molecule is to the steps, by its one function: an alkane, an alkene or an alkyne (carbons alone, one multiple
 * bond at most), a halide (Cl, Br or I, one or two, all bonds single), an alcohol (one OH), an acetylide ion (a C⁻ on
 * the triple bond). Null with any other function, or with two: each reaction wants its own molecule, so a ketone, an
 * acid or a diol ends a route.
 * @param {M.Doc} d
 */
export function kindOf(d) {
  const others = d.atoms.filter((t) => t.element !== 'C'), pis = d.bonds.filter((b) => b.order !== 1), charged = d.atoms.filter((t) => t.charge);
  const one = pis.length === 1 ? pis[0] : null;
  if (charged.length) return charged.length === 1 && charged[0].charge === -1 && !others.length && one?.order === 3 && [one.a, one.b].includes(charged[0].id) ? 'ion' : null;
  if (!others.length) return !pis.length ? 'alkane' : one?.order === 2 ? 'alkene' : one?.order === 3 ? 'alkyne' : null;
  if (pis.length) return null;
  if (others.every((t) => ['Cl', 'Br', 'I'].includes(t.element))) return others.length <= 2 ? 'halide' : null;
  return others.length === 1 && others[0].element === 'O' && M.neighbors(d, others[0].id).length === 1 ? 'alcohol' : null;
}

/** Every way to act and its conditions: each reaction's, then the acetylide ion's forming and what it attacks. */
function ways() {
  const A = fr.mechanism.acetylide;
  // A step gives a product to go on with. An alkane's chlorination gives its major product among the others (53 % of
  // 2-chloropentane, example 6.2): a mixture, unless all its H are alike (cyclohexane). A bromination is selective.
  const mixture = (/** @type {M.Doc} */ d, /** @type {string} */ r, /** @type {string} */ x) => r === 'alkanehalogenation' && x === 'Cl' && (substitution(d, x)?.length ?? 0) > 1;
  /** @type {{over: string[], way: Way}[]} */
  const out = REACTIONS.filter((r) => !('extend' in NET[r])).flatMap((r) => waysOf(r).map(({ x, over }) => (
    { over, way: { reaction: r, x, family: familyOf(r), make: (/** @type {M.Doc} */ d) => (mixture(d, r, x) ? null : outcome(d, r, x || undefined)), partner: r === 'grignard' ? drawing(x) : undefined } })));
  // HCl and HI add to an alkene as HBr does (figure 7.6). The Réactifs style of the mechanisms writes the bromide
  // alone; a route's menu offers HCl and HI for the alcohols, and they must act on an alkene too (reported 2026-11-30).
  for (const x of ['Cl', 'I']) out.push({ over: [`H${x}`, ''], way: { reaction: 'hx', x, family: familyOf('hx'), make: (/** @type {M.Doc} */ d) => outcome(d, 'hx', x) } });
  // Cl₂ as Br₂ on an alkene (7.4), as the mechanisms take them in turn; not on an alkyne, where it goes through a
  // carbocation at once (p. 346).
  out.push({ over: ['Cl₂', 'CH₂Cl₂'], way: { reaction: 'halogenation', x: 'Cl', family: familyOf('halogenation'), make: (/** @type {M.Doc} */ d) => outcome(d, 'halogenation', 'Cl') } });
  out.push({ over: A.alone, way: { reaction: 'acetylide', x: '', family: 'alkyne', make: acetylide } });
  for (const by of /** @type {const} */ (['halide', 'carbonyl'])) for (const n of [1, 2, 3]) {
    const { name, doc } = electrophile(by, n, 'Br');
    out.push({ over: by === 'halide' ? [name, ''] : A.carbonyl(name), way: { reaction: by === 'halide' ? 'alkynealkylation' : 'alkynecarbonyl', x: 'Br', family: 'ion', make: (d) => extension(d, by, n), partner: doc } });
  }
  // The 1-bromo-2-méthylpropane of exemple 7.4, a branched primary halide (SPEC, L'ion acétylure).
  const iso = electrophile('halide', 3, 'Br', true);
  out.push({ over: [iso.name, ''], way: { reaction: 'alkynealkylation', x: 'Br', family: 'ion', make: (d) => extension(d, 'halide', 3, true), partner: iso.doc } });
  return out;
}

/**
 * A Grignard reagent's electrophile (table 9.12) drawn, as a solution shows it over its arrow: methanal, ethanal and
 * propanone as the acetylide's carbonyls (electrophile()); oxirane a triangle; CO₂ in line; a methyl ester in zigzag,
 * its C=O up. Undefined for water, which is no partner.
 * @param {string} e one of ELECTROPHILES
 */
function drawing(e) {
  const n = { methanal: 1, ethanal: 2, propanone: 3 }[e];
  if (n) return electrophile('carbonyl', n, '').doc;
  // Atoms (element, x, y) and bonds (two atoms, an order): a zigzag's vertices are 34.64 apart, 20 up or down.
  /** @type {Record<string, [[string, number, number][], [number, number, 1 | 2][]]>} */
  const plans = {
    oxirane: [[['C', 0, 0], ['C', 40, 0], ['O', 20, -34.64]], [[0, 1, 1], [1, 2, 1], [2, 0, 1]]],
    co2: [[['O', -40, 0], ['C', 0, 0], ['O', 40, 0]], [[0, 1, 2], [1, 2, 2]]],
    acetate: [[['C', 0, 0], ['C', 34.64, -20], ['O', 34.64, -60], ['O', 69.28, 0], ['C', 103.92, -20]], [[0, 1, 1], [1, 2, 2], [1, 3, 1], [3, 4, 1]]],
    propanoate: [[['C', 0, -20], ['C', 34.64, 0], ['C', 69.28, -20], ['O', 69.28, -60], ['O', 103.92, 0], ['C', 138.56, -20]], [[0, 1, 1], [1, 2, 1], [2, 3, 2], [2, 4, 1], [4, 5, 1]]],
  };
  if (!plans[e]) return undefined;
  const d = M.emptyDoc(), [atoms, bonds] = plans[e];
  const ids = atoms.map(([element, x, y]) => M.addAtom(d, { element, x, y }).id);
  for (const [a, b, order] of bonds) M.addBond(d, ids[a], ids[b], order);
  return d;
}

/**
 * The three steps whose partner the student draws over the arrow (SPEC, Le partenaire dessiné): the acetylide ion on
 * a halide, or on an aldehyde or a ketone; a Grignard reagent on its electrophile. Any partner the course allows
 * (couple); each step its own kind.
 * @returns {Step[]}
 */
function drawnSteps() {
  const P = fr.synthesis.partners;
  const only = (/** @type {string} */ kind) => (/** @type {M.Doc} */ d, /** @type {M.Doc | undefined} */ p) => (p && partnerOf(p)?.kind === kind ? couple(d, p) : null);
  /** @param {{text: string, over: string[]}} t @param {Way} way */
  const step = (t, way) => ({ text: t.text, over: t.over, ways: [way], drawn: true });
  return [
    step(P.halide, { reaction: 'alkynealkylation', x: '', family: 'ion', make: only('halide') }),
    step(P.carbonyl, { reaction: 'alkynecarbonyl', x: '', family: 'ion', make: only('carbonyl') }),
    step(P.grignard, { reaction: 'grignard', x: '', family: 'halide', make: (d, p) => (p ? couple(d, p) : null) }),
  ];
}

/** The steps a synthesis chooses from: one per conditions, with every way written so; then those of a drawn partner. */
export const STEPS = (() => {
  /** @type {Map<string, Step>} */
  const by = new Map();
  for (const { over, way } of ways()) {
    const text = written(over);
    if (!by.has(text)) by.set(text, { text, over: [over[0], over[1] ?? ''], ways: [] });
    /** @type {Step} */ (by.get(text)).ways.push(way);
  }
  return [...by.values(), ...drawnSteps()];
})();

/**
 * A step taken on a molecule: the way that acted, and what it made: its different organic molecules, each a drawing
 * of its own (CO₂ and H₂O left out; two molecules alike are one: but-2-ène's two éthanal). Null when no way of the
 * step acts on it: no reaction, products the course would not decide, or nothing organic left (éthyne oxidized to
 * CO₂ and H₂O).
 * @typedef {{step: Step, way: Way, docs: M.Doc[]}} Move
 * A step whose partner is drawn acts only with one.
 * @param {M.Doc} d @param {Step} step @param {M.Doc} [partner] @returns {Move | null}
 */
export function act(d, step, partner) {
  if (step.drawn && !partner) return null;
  const kind = kindOf(d);
  for (const way of step.ways) {
    const out = way.family === kind ? way.make(d, partner) : null, docs = out ? molecules(out) : [];
    if (docs.length) return { step, way, docs };
  }
  return null;
}
/** What a step makes of a molecule, or null. @param {M.Doc} d @param {Step} step */
export const apply = (d, step) => act(d, step)?.docs ?? null;

/**
 * The different organic molecules of a drawing, each alone in its own, untangled: a route hangs each step's groups on
 * the drawing the step before left (reactions.js untangle).
 * @param {M.Doc} d
 */
function molecules(d) {
  /** @type {{ids: string[], g: import('../naming/graph.js').Graph}[]} */
  const kept = [];
  for (const p of parts(d, d.atoms.map((t) => t.id))) {
    if (p.g.atoms.length <= 3 && ['CO₂', 'H₂O'].includes(label(p.g))) continue;
    if (!kept.some((k) => sameMolecule(k.g, p.g))) kept.push(p);
  }
  return kept.map(({ ids }) => untangle(M.extract(d, new Set(ids))));
}

/** What tells molecules apart at a glance: their atoms and bonds counted. @param {import('../naming/graph.js').Graph} g */
const sketch = (g) => `${g.atoms.map((a) => a.el + a.charge).sort().join('')}|${g.bonds.map((b) => b.order).sort().join('')}`;

/**
 * The shortest route from a molecule to another, breadth first: every step tried on every molecule reached, level by
 * level, a molecule seen once. A step that gives two different molecules can end a route, not carry it on. Null
 * when no route of max steps or fewer gets there.
 * @param {M.Doc} start @param {M.Doc} target @param {number} [max]
 * @returns {Move[] | null} each step with what it gives
 */
export function route(start, target, max = 4) {
  const goal = toGraph(target);
  /** @type {Map<string, import('../naming/graph.js').Graph[]>} */
  const seen = new Map([[sketch(toGraph(start)), [toGraph(start)]]]);
  /** @type {{doc: M.Doc, path: Move[]}[]} */
  let level = [{ doc: start, path: [] }];
  for (let depth = 1; depth <= max && level.length; depth++) {
    /** @type {typeof level} */
    const next = [];
    for (const { doc, path } of level) for (const step of STEPS) {
      const move = act(doc, step);
      if (!move) continue;
      const here = [...path, move], { docs } = move;
      const gs = docs.map((m) => toGraph(m));
      if (gs.some((g) => sameMolecule(g, goal))) return here;
      if (gs.length !== 1) continue;
      const key = sketch(gs[0]), alike = seen.get(key) ?? [];
      if (alike.some((g) => sameMolecule(g, gs[0]))) continue;
      seen.set(key, [...alike, gs[0]]);
      next.push({ doc: docs[0], path: here });
    }
    level = next;
  }
  return null;
}
