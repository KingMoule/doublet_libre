// Statistics of the syntheses (src/synthesis/generate.js), for scripts/stats.mjs: routes (Voie de synthèse) and maps
// (Casse-tête), seeds 1 to 200. Which reactions they ask and how often, which molecules come back, how long a route
// is, how many conditions fit a step, and how hard its start and target are (molecule.mjs).
import { series } from '../../src/synthesis/generate.js';
import { REACTIONS } from '../../src/mechanism/generate.js';
import { fr } from '../../src/i18n/fr.js';
import { describe } from './molecule.mjs';

const SEEDS = 200;
const CURVE = [1, 2, 5, 10, 20, 50, 100, 200];

/** value → count. @param {Record<string, number>} h @param {string | number} v */
const add = (h, v) => { h[v] = (h[v] ?? 0) + 1; };
/** The 25 most frequent of a histogram. @param {Record<string, number>} h */
const top = (h, k = 25) => Object.fromEntries(Object.entries(h).sort((a, b) => b[1] - a[1]).slice(0, k));

/** A group of molecules met in turn: counts, repeats, and the histograms of their complexity. @param {string} id @param {string} label */
function group(id, label) {
  /** @type {Map<string, number>} */ const count = new Map();
  /** @type {Record<string, any>} */ const complexity = {};
  /** @type {Record<string, Record<string, number>>} */ const dist = {};
  const g = { id, label, n: 0, series: 0, distinct: 0, top: /** @type {[string, number][]} */ ([]), repeat: 0, curve: /** @type {number[][]} */ ([]), dupInSeries: 0, complexity, dist };
  let repeats = 0;
  return {
    g,
    /** Counts one kind-specific value. @param {string} key @param {string | number} v */
    tally: (key, v) => add((dist[key] ??= {}), v),
    /** A series of molecules, by name and drawing. @param {{name: string, doc: any}[]} items */
    series(items) {
      g.series++;
      if (new Set(items.map((i) => i.name)).size < items.length) g.dupInSeries++;
      for (const { name, doc } of items) {
        g.n++;
        if (count.has(name)) repeats++;
        count.set(name, (count.get(name) ?? 0) + 1);
        const d = describe(doc);
        for (const k of ['carbons', 'rings', 'branches', 'quaternary', 'longest', 'benzene', 'gem']) add((complexity[k] ??= {}), d[k]);
        for (const v of d.alkenes) add((complexity.alkenes ??= {}), v);
        for (const v of d.alkynes) add((complexity.alkynes ??= {}), v);
        for (const v of d.oh) add((complexity.oh ??= {}), v);
        for (const v of d.x) add((complexity.x ??= {}), v);
        for (const v of d.carbonyls) add((complexity.carbonyls ??= {}), v);
        for (const [e, k] of Object.entries(d.hetero)) (complexity.hetero ??= {})[e] = (complexity.hetero[e] ?? 0) + k;
      }
      if (CURVE.includes(g.series)) g.curve.push([g.series, count.size]);
    },
    done() {
      g.distinct = count.size;
      g.top = [...count].sort((a, b) => b[1] - a[1]).slice(0, 15);
      g.repeat = g.n ? repeats / g.n : 0;
      for (const k of Object.keys(complexity)) if (!Object.keys(complexity[k]).length || (k === 'gem' && Object.keys(complexity[k]).every((v) => v === '0'))) delete complexity[k];
      return g;
    },
  };
}

/** The longest chain of parents of a map's spots: the steps from the start to its farthest letter. @param {{parent: number}[]} spots */
const depth = (spots) => Math.max(...spots.map((s) => { let n = 1; for (let p = s.parent; p >= 0; p = spots[p].parent) n++; return n; }));

export async function collect(seeds = SEEDS) {
  const start = group('route-start', 'Voies : molécule de départ'), target = group('route-target', 'Voies : produit visé');
  const puzzle = group('puzzle-start', 'Casse-têtes : molécule de départ');
  /** @type {Record<string, number>} */ const transitions = {};
  /** @type {Record<string, Record<string, number>>} */ const chapters = { routes: {}, maps: {} };
  const used = { routes: new Set(), maps: new Set() };
  for (let seed = 1; seed <= seeds; seed++) {
    const routes = series('route', seed).items;
    start.series(routes.map((it) => ({ name: it.from, doc: it.start })));
    target.series(routes.map((it) => ({ name: it.to, doc: it.target })));
    for (const it of routes) {
      const steps = it.route;
      start.tally('steps', steps.length);
      start.tally('first', steps[0].way.reaction);
      start.tally('last', steps[steps.length - 1].way.reaction);
      start.tally('startFamily', steps[0].way.family);
      steps.forEach((s, k) => {
        start.tally('reaction', s.way.reaction);
        start.tally('conditions', s.step.text);
        start.tally('ambiguous', s.step.ways.length > 1 ? 'oui' : 'non');
        add(chapters.routes, s.way.family);
        used.routes.add(s.way.reaction);
        if (k) add(transitions, `${steps[k - 1].way.reaction} → ${s.way.reaction}`);
      });
    }
    const maps = series('puzzle', seed).items;
    puzzle.series(maps.map((it) => ({ name: it.from, doc: it.start })));
    for (const it of maps) {
      puzzle.tally('spots', it.spots.length);
      puzzle.tally('letters', it.spots.filter((s) => !s.hidden).reduce((n, s) => n + s.move.docs.length, 0));
      puzzle.tally('hidden', it.spots.filter((s) => s.hidden).length);
      puzzle.tally('depth', depth(it.spots));
      puzzle.tally('startFamily', it.spots.find((s) => s.parent === -1)?.move.way.family ?? '?');
      const parents = it.spots.map((s) => s.parent);
      for (const s of it.spots) {
        puzzle.tally('reaction', s.move.way.reaction);
        puzzle.tally('conditions', s.move.step.text);
        puzzle.tally('branching', parents.filter((p) => p === s.parent).length > 1 ? 'oui' : 'non');
        add(chapters.maps, s.move.way.family);
        used.maps.add(s.move.way.reaction);
      }
    }
  }
  const route = start.done();
  route.dist.transitions = top(transitions);
  route.dist.conditions = top(route.dist.conditions, 40);
  return {
    seeds,
    note: `Graines 1 à ${seeds} : ${seeds} séries de 10 voies et ${seeds} séries de 5 casse-têtes ; une voie compte de 2 à 4 étapes.`,
    groups: [route, target.done(), puzzle.done()],
    unused: { routes: REACTIONS.filter((r) => !used.routes.has(r)), maps: REACTIONS.filter((r) => !used.maps.has(r)) },
    chapters,
    // The reactions of the app, and the steps of a synthesis that are not one (the acetylide ion alone).
    reactionNames: Object.fromEntries([...new Set([...REACTIONS, ...used.routes, ...used.maps])]
      .map((r) => [r, /** @type {Record<string, string>} */ (fr.mechanism.reactions)[r] ?? r])),
  };
}
