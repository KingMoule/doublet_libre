// @ts-check
import * as M from '../model.js';
import { fr } from '../i18n/fr.js';
import { sameMolecule, toGraph } from '../naming/graph.js';
import { label, parts } from '../mechanism/check.js';
import { NET, acetylide, extension, familyOf, outcome, substitution, untangle } from '../mechanism/reactions.js';
import { REACTIONS, electrophile, waysOf, written } from '../mechanism/generate.js';

/**
 * The engine of the syntheses (SPEC, Voies de synthèse et casse-têtes): the reactions of reactions.js as steps to
 * chain. A step is conditions as written over and under an arrow, and the ways they act: the reactions written so,
 * each on the molecules of its family (HBr: on an alkene, on an alcohol), with what it takes. No chemistry of its
 * own: a molecule is taken from one step to the next, and a search finds the shortest route between two.
 * @typedef {{reaction: string, x: string, family: string, make: (d: M.Doc) => M.Doc | null}} Way
 *   reaction: a key of NET, or 'acetylide' for the ion's forming; family: what it acts on (kindOf)
 * @typedef {{text: string, over: string[], ways: Way[]}} Step text: its conditions as a title writes them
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
    { over, way: { reaction: r, x, family: familyOf(r), make: (/** @type {M.Doc} */ d) => (mixture(d, r, x) ? null : outcome(d, r, x || undefined)) } })));
  out.push({ over: A.alone, way: { reaction: 'acetylide', x: '', family: 'alkyne', make: acetylide } });
  for (const by of /** @type {const} */ (['halide', 'carbonyl'])) for (const n of [1, 2, 3]) {
    const { name } = electrophile(by, n, 'Br');
    out.push({ over: by === 'halide' ? [name, ''] : A.carbonyl(name), way: { reaction: by === 'halide' ? 'alkynealkylation' : 'alkynecarbonyl', x: 'Br', family: 'ion', make: (d) => extension(d, by, n) } });
  }
  return out;
}

/** The steps a synthesis chooses from: one per conditions, with every way written so. */
export const STEPS = (() => {
  /** @type {Map<string, Step>} */
  const by = new Map();
  for (const { over, way } of ways()) {
    const text = written(over);
    if (!by.has(text)) by.set(text, { text, over: [over[0], over[1] ?? ''], ways: [] });
    /** @type {Step} */ (by.get(text)).ways.push(way);
  }
  return [...by.values()];
})();

/**
 * A step taken on a molecule: the way that acted, and what it made: its different organic molecules, each a drawing
 * of its own (CO₂ and H₂O left out; two molecules alike are one: but-2-ène's two éthanal). Null when no way of the
 * step acts on it: no reaction, products the course would not decide, or nothing organic left (éthyne oxidized to
 * CO₂ and H₂O).
 * @typedef {{step: Step, way: Way, docs: M.Doc[]}} Move
 * @param {M.Doc} d @param {Step} step @returns {Move | null}
 */
export function act(d, step) {
  const kind = kindOf(d);
  for (const way of step.ways) {
    const out = way.family === kind ? way.make(d) : null, docs = out ? molecules(out) : [];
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
