// @ts-check
import * as M from '../model.js';
import { fr } from '../i18n/fr.js';
import { sameMolecule, toGraph } from '../naming/graph.js';
import { random, series as namingSeries } from '../naming/generate.js';
import { label } from '../mechanism/check.js';
import { alkynes } from '../mechanism/alkynes.js';
import { acetylide } from '../mechanism/reactions.js';
import { DRAWN, partnerDrawing, reduced } from '../mechanism/generate.js';
import { STEPS, act, route } from './steps.js';

/**
 * Series of syntheses (SPEC, Voies de synthèse et casse-têtes), the same for the same seed. A route: a molecule to
 * start from, another to reach, and the steps to find; made by walking forward from a substrate, a step drawn at
 * random among those that act, then measured by the search (steps.js route), which gives its shortest route.
 * @typedef {import('./steps.js').Move} Move
 * @typedef {{start: M.Doc, target: M.Doc, from: string, to: string, route: Move[]}} RouteItem
 *   from, to: their names; route: the shortest, each step with what it gives
 */

/** Whether a molecule has a name to say: the namer leaves some out (a name in parentheses). @param {M.Doc} d */
const named = (d) => !!label(toGraph(d));
/** A molecule as a message calls it: its name, or that it has none here (a student's step may lead to one). @param {M.Doc} d */
export const nameOf = (d) => label(toGraph(d)) || fr.synthesis.unnamed;

/** The types of synthesis: a route, or a map (a casse-tête). */
export const LEVELS = ['route', 'puzzle'];
// How many steps each route of a series takes at least, and what its substrates are, in turn.
const LENGTHS = [2, 2, 2, 2, 3, 3, 3, 3, 4, 4];
const FAMILIES = ['alkynes', 'alkenes', 'simpleAlcohols', 'haloalkanes', 'simpleAlkanes'];

/**
 * A route item from its two molecules: their names and the shortest route. Null without a route, or when the target
 * has no name of its own (one the namer leaves out, an acid among them, or an ion).
 * @param {M.Doc} start @param {M.Doc} target @returns {RouteItem | null}
 */
export function routeOf(start, target) {
  const found = route(start, target), to = nameOf(target);
  return found && named(target) && !Object.values(fr.mechanism.kinds).includes(to) ? { start, target, from: nameOf(start), to, route: found } : null;
}

/**
 * Where n steps lead from a molecule: at each, a reaction drawn among those that act, then one of its conditions (a
 * reaction written ten ways comes up no more often than another). Only steps that give one molecule, of 8 carbons at
 * most, with a name, never one the walk has been through. Null when it gets stuck (a ketone reacts with nothing).
 * The same numbers of r give the same walk.
 * @param {M.Doc} start @param {number} n @param {() => number} r
 */
function walk(start, n, r) {
  const pick = (/** @type {any[]} */ list) => list[Math.floor(r() * list.length)];
  const seen = [toGraph(start)];
  let d = start;
  for (let k = 0; k < n; k++) {
    const moves = STEPS.flatMap((s) => act(d, s) ?? []).filter(({ docs }) => docs.length === 1 && docs[0].atoms.filter((t) => t.element === 'C').length <= 8
      && named(docs[0]) && !seen.some((g) => sameMolecule(g, toGraph(docs[0]))));
    if (!moves.length) return null;
    // A terminal alkyne opens with its ion one time in two: the textbook's syntheses grow its chain (7.8).
    const reactions = [...new Set(moves.map((m) => m.way.reaction))];
    const reaction = k === 0 && reactions.includes('acetylide') && r() < 0.5 ? 'acetylide' : pick(reactions);
    [d] = pick(moves.filter((m) => m.way.reaction === reaction)).docs;
    seen.push(toGraph(d));
  }
  return d;
}

/**
 * The substrates of a family to start from, the same for the same number; others every twenty tries of a series. An
 * alkyne is terminal, éthyne among them: its ion grows a chain, the heart of the textbook's syntheses (7.8).
 * @param {string} family @param {number} seed @param {number} tries @param {Map<string, M.Doc[]>} pools kept by the series
 */
function substrates(family, seed, tries, pools) {
  const s = seed * 53 + Math.floor(tries / 20), key = `${family} ${s}`;
  if (!pools.has(key)) pools.set(key, family === 'alkynes' ? alkynes(s, 20).map((a) => a.doc).filter((d) => acetylide(d)) : namingSeries(family, s, 10).items.map((it) => it.doc));
  return /** @type {M.Doc[]} */ (pools.get(key));
}

/**
 * A series of syntheses, the same for the same seed: ten routes, or five maps (a map asks for 5 to 8 molecules).
 * @param {string} level 'route' or 'puzzle' @param {number} seed @param {number} [count]
 * @returns {{level: string, seed: number, items: (RouteItem | MapItem)[]}}
 */
export function series(level, seed, count) {
  return { level, seed, items: level === 'puzzle' ? maps(seed, count ?? 5) : routes(seed, count ?? 10) };
}

/**
 * Routes: 4 that take two steps, 4 three, 2 four, from each family of substrates in turn. A walk is kept when its
 * shortest route is as long as wanted (one step would be a Réactifs item), its target new to the series, and no more
 * than three routes open with the same reaction.
 * @param {number} seed @param {number} count
 */
function routes(seed, count) {
  const r = random(seed);
  /** @type {RouteItem[]} */
  const items = [];
  const pools = new Map();
  for (let tries = 0; items.length < count; tries++) {
    if (tries > 2000) throw new Error(`synthesis: no route after ${tries} tries`);
    const i = items.length, pool = substrates(FAMILIES[(seed + i) % FAMILIES.length], seed, tries, pools), start = pool[Math.floor(r() * pool.length)];
    const target = start ? walk(start, LENGTHS[i % LENGTHS.length], r) : null;
    const item = target && routeOf(start, target);
    if (!item || item.route.length !== LENGTHS[i % LENGTHS.length] || items.some((it) => it.to === item.to)) continue;
    // Its solution names what each step gives: the shortest route may go through a molecule without a name.
    if (!item.route.every((move) => move.docs.every(named))) continue;
    if (items.filter((it) => it.route[0].way.reaction === item.route[0].way.reaction).length >= 3) continue;
    items.push(item);
  }
  return items;
}

/**
 * A map of reactions (a casse-tête, as the teacher's: SPEC, Carte de l'enseignant): a start, arrows that carry their
 * conditions, and at the end of each a letter to find; some letters go on, some molecules have two arrows.
 * @typedef {'right' | 'down' | 'left'} Dir
 * @typedef {{letters: string, parent: number, dir: Dir, move: Move, col: number, row: number, hidden?: boolean}} Spot
 *   letters: A, or « G + H » for two molecules; parent: the spot its arrow comes from (−1: the start); dir: which way
 *   that arrow goes; move: the step taken, with what it gives; col, row: its place on the grid, the start at 0, 0;
 *   hidden: its arrow's conditions to find, its molecule given (no letter)
 * @typedef {{start: M.Doc, from: string, spots: Spot[]}} MapItem its spots in reading order, A first
 */

// The grid of a map: three columns right of the start, one on its left, four rows.
const LAST_COL = 2, LAST_ROW = 3;

/**
 * A map from its start and its arrows, each from a spot of the list before it (by its place there; −1: the start),
 * with its conditions and its direction. Laid on a grid: an arrow to the right goes to the next column; one to the
 * left, from the start alone, to the column before; one down, to the first row below where its branch fits without
 * crossing anything. Its letters in reading order: a spot, what is on its right, on its left, then below.
 * Null when a step does not act or its molecule gave two, or when the grid has no room (a direction taken twice).
 * @param {M.Doc} start @param {[number, string, Dir][]} edges @returns {MapItem | null}
 */
export function mapOf(start, edges) {
  /** @type {{parent: number, dir: Dir, move: Move}[]} */
  const raw = [];
  for (const [parent, text, dir] of edges) {
    const from = parent < 0 ? [start] : raw[parent]?.move.docs, step = STEPS.find((s) => s.text === text);
    const move = from?.length === 1 && step ? act(from[0], step) : null;
    if (!move || raw.some((s) => s.parent === parent && s.dir === dir) || (dir === 'left' && parent >= 0)) return null;
    raw.push({ parent, dir, move });
  }
  const kid = (/** @type {number} */ i, /** @type {Dir} */ dir) => raw.findIndex((s) => s.parent === i && s.dir === dir);
  const key = (/** @type {number} */ col, /** @type {number} */ row) => `${col},${row}`;
  /**
   * Places a spot and what hangs from it: the places taken once it is there, and where each spot went; null when
   * one is taken already or off the grid.
   * @param {number} i @param {number} col @param {number} row @param {Set<string>} taken
   * @returns {{taken: Set<string>, cells: [number, number, number][]} | null}
   */
  const place = (i, col, row, taken) => {
    if (col > LAST_COL || row > LAST_ROW || taken.has(key(col, row))) return null;
    let mine = new Set(taken).add(key(col, row));
    /** @type {[number, number, number][]} */
    const cells = [[i, col, row]];
    const right = kid(i, 'right'), left = kid(i, 'left'), down = kid(i, 'down');
    if (right >= 0) {
      const got = place(right, col + 1, row, mine);
      if (!got) return null;
      mine = got.taken; cells.push(...got.cells);
    }
    if (left >= 0) {
      if (mine.has(key(col - 1, row)) || raw.some((s) => s.parent === left)) return null;
      mine.add(key(col - 1, row)); cells.push([left, col - 1, row]);
    }
    if (down >= 0) {
      // The first row below where the branch fits. To go lower, its arrow crosses the place it leaves: a free one
      // only, kept free from then on.
      let got = null;
      for (let k = 1; !got && row + k <= LAST_ROW; k++) {
        got = place(down, col, row + k, mine);
        if (got) break;
        if (mine.has(key(col, row + k))) return null;
        mine = new Set(mine).add(key(col, row + k));
      }
      if (!got) return null;
      mine = got.taken; cells.push(...got.cells);
    }
    return { taken: mine, cells };
  };
  const placed = place(-1, 0, 0, new Set());
  if (!placed) return null;
  const at = new Map(placed.cells.map(([i, col, row]) => [i, { col, row }]));
  // Reading order, then the letters: two for a spot of two molecules.
  /** @type {number[]} */
  const order = [];
  const read = (/** @type {number} */ i) => { for (const dir of /** @type {Dir[]} */ (['right', 'left', 'down'])) { const k = kid(i, dir); if (k >= 0) { order.push(k); read(k); } } };
  read(-1);
  let n = 0;
  const letter = () => String.fromCharCode(65 + n++);
  const spots = order.map((k) => ({ ...raw[k], parent: order.indexOf(raw[k].parent), letters: raw[k].move.docs.map(letter).join(' + '), .../** @type {{col: number, row: number}} */ (at.get(k)) }));
  return { start, from: nameOf(start), spots };
}

const GAP = 30; // between a molecule and an arrow, as in a mechanism

/**
 * Copies a molecule into a drawing, its left edge at x and its middle at the height y: its width and its height. An
 * acetylide ion with the lone pair of its C⁻, as a mechanism draws it.
 * @param {M.Doc} doc @param {M.Doc} mol @param {number} x @param {number} y
 */
function put(doc, mol, x, y) {
  const xs = mol.atoms.map((t) => t.x), ys = mol.atoms.map((t) => t.y), ids = new Set(mol.atoms.map((t) => t.id));
  const pasted = new Set(M.paste(doc, M.extract(mol, ids), x - Math.min(...xs), y - (Math.min(...ys) + Math.max(...ys)) / 2));
  for (const t of doc.atoms) if (pasted.has(t.id) && t.element === 'C' && t.charge === -1) M.addMark(doc, t.id, 'lonePair');
  return { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}

/**
 * Molecules side by side, centred on a place, a + between two (they stand 76 apart, the + nearer the first: the
 * second may begin with a label, H₂C=O): their width and height.
 * @param {M.Doc} doc @param {M.Doc[]} mols @param {{x: number, y: number}} at
 */
export function centred(doc, mols, at) {
  const widths = mols.map((m) => Math.max(...m.atoms.map((t) => t.x)) - Math.min(...m.atoms.map((t) => t.x)));
  const w = widths.reduce((s, v) => s + v, 0) + APART * (mols.length - 1);
  let x = at.x - w / 2, h = 0;
  mols.forEach((m, k) => {
    if (k) M.addText(doc, { x: x - APART * 0.6, y: at.y, text: '+' });
    h = Math.max(h, put(doc, m, x, at.y).h);
    x += widths[k] + APART;
  });
  return { w, h };
}
const APART = 76;

// A route's grid (SPEC, Voie de synthèse): cells of 260 by 160, the room 90 % of the molecules take; arrows of 180
// across, that their conditions fit over and under, or of 100 down between two lines, a line every 320. It snakes
// (the teacher, 2026-11-30): cells 0, 1, 2 left to right on the first line, an arrow down to cell 3 under cell 2,
// cells 4 and 5 to the left on the second, an arrow down to cell 6 under cell 5. Cell 0 is the start's; cell k comes
// after arrow k. A cell or an arrow keeps its place when a step is added: only the target moves.
// Two cells' middles 130 + 30 + 180 + 30 + 130 = 500 apart; down, 80 + 30 + 100 + 30 + 80 = 320.
const CELL = 260, HIGH = 160, ARROW = 180, ROW = 320;
const SNAKE = [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [0, 1], [0, 2]];

/** The middle of cell k of a route: the start's for 0, the one after arrow k otherwise. @param {number} k */
export const cellAt = (k) => { const [col, line] = SNAKE[Math.min(k, SNAKE.length - 1)]; return { x: CELL / 2 + col * (CELL + 2 * GAP + ARROW), y: line * ROW }; };

/** Where arrow k of a route goes (from 1): from cell k − 1 to cell k, across a line or down between two. @param {number} k */
export function arrowAt(k) {
  const p = cellAt(k - 1), q = cellAt(k), s = Math.sign(q.x - p.x);
  return p.y === q.y ? { x1: p.x + s * (CELL / 2 + GAP), y1: p.y, x2: q.x - s * (CELL / 2 + GAP), y2: q.y }
    : { x1: p.x, y1: p.y + HIGH / 2 + GAP, x2: q.x, y2: q.y - HIGH / 2 - GAP };
}

/**
 * Where a partner is drawn on arrow k (SPEC, Le partenaire dessiné): 60 over the middle of an arrow across, clear of
 * the conditions under it; 90 left of an arrow down, whose conditions stand on its right. @param {number} k
 */
export const topAt = (k) => { const a = arrowAt(k); return a.y1 === a.y2 ? { x: (a.x1 + a.x2) / 2, y: a.y1 - 60 } : { x: a.x1 - 90, y: (a.y1 + a.y2) / 2 }; };

/**
 * The zones a route's student draws in (SPEC): a dashed frame round each cell between two arrows, 1 to n − 1, that the
 * molecule's place is plain on a line or the next (the teacher, 2026-11-30). Drawn under the drawing, never in it.
 * @param {number} n the route's arrows @returns {{x: number, y: number, w: number, h: number}[]}
 */
export const zonesOf = (n) => Array.from({ length: Math.max(0, n - 1) }, (_, i) => { const c = cellAt(i + 1); return { x: c.x - 115, y: c.y - 75, w: 230, h: 150 }; });

/** The room a route of n arrows leaves to draw in: its cells, 0 to n, a cell at the end of a line among them. @param {number} n */
export function routeRoom(n) {
  const cs = Array.from({ length: n + 1 }, (_, k) => cellAt(k)), xs = cs.map((c) => c.x), ys = cs.map((c) => c.y);
  return { l: Math.min(...xs) - CELL / 2, t: Math.min(...ys) - HIGH / 2, r: Math.max(...xs) + CELL / 2, b: Math.max(...ys) + HIGH / 2 };
}

/**
 * A route on its grid: the start in cell 0, then for each step its arrow, with its conditions (« ? » for none), its
 * partner over it, and what is in its cell: molecules side by side, or nothing. An acetylide ion with the lone pair
 * of its C⁻.
 * @param {M.Doc} start @param {{over?: string[], partner?: M.Doc, docs: M.Doc[]}[]} steps
 */
function drawSteps(start, steps) {
  const doc = M.emptyDoc();
  centred(doc, [start], cellAt(0));
  steps.forEach(({ over, partner, docs }, k) => {
    const at = arrowAt(k + 1);
    M.addReactionArrow(doc, { x1: at.x1, y1: at.y1, x2: at.x2, y2: at.y2, kind: 'forward', above: over?.[0] ?? '?', below: over?.[1] ?? '' });
    if (partner) centred(doc, [reduced(partner)], topAt(k + 1));
    if (docs.length) centred(doc, docs, cellAt(k + 1));
  });
  return doc;
}

/**
 * What a route gives the student: the start, n arrows marked « ? » with an empty cell between two, the target in the
 * last cell (exercises 7.39, 7.40).
 * @param {RouteItem} item @param {number} n
 */
export const drawGiven = (item, n) => drawSteps(item.start, [...Array.from({ length: n - 1 }, () => ({ docs: [] })), { docs: [item.target] }]);

/**
 * A route drawn whole, on the same grid: its solution. A step that names its partner (bromoéthane) is drawn as the
 * student makes it: the step of a drawn partner, its partner over the arrow.
 * @param {M.Doc} start @param {Move[]} moves
 */
export const drawRoute = (start, moves) => drawSteps(start, moves.map((m) => {
  const drawn = m.way.partner && STEPS.find((s) => s.drawn && s.ways[0].reaction === m.way.reaction);
  return { over: (drawn || m.step).over, partner: m.way.partner, docs: m.docs };
}));

/**
 * The molecules of a route's drawing, each with its place: the nearest from the middle of its atoms, a cell (0 to n)
 * or the top of an arrow (1 to n, top). Those of cell 0 and of cell n are the start and the target; the others, the
 * student's.
 * @param {M.Doc} doc @param {number} n its arrows
 * @returns {{ids: string[], cell: number, top: boolean}[]}
 */
export function inCells(doc, n) {
  const places = [...Array.from({ length: n + 1 }, (_, k) => ({ ...cellAt(k), cell: k, top: false })), ...Array.from({ length: n }, (_, k) => ({ ...topAt(k + 1), cell: k + 1, top: true }))];
  const out = [];
  const seen = new Set();
  for (const t of doc.atoms) {
    if (seen.has(t.id)) continue;
    const ids = [...M.component(doc, t.id)];
    ids.forEach((id) => seen.add(id));
    const atoms = ids.map((id) => /** @type {M.Atom} */ (M.findAtom(doc, id)));
    const x = atoms.reduce((s, a) => s + a.x, 0) / atoms.length, y = atoms.reduce((s, a) => s + a.y, 0) / atoms.length;
    const far = places.map((p) => Math.hypot(p.x - x, p.y - y)), { cell, top } = places[far.indexOf(Math.min(...far))];
    out.push({ ids, cell, top });
  }
  return out;
}

/**
 * Where a molecule copied in a route goes (SPEC, Recopier une molécule): the middle of the first empty cell after its
 * own, as a move; null when every cell after it is drawn, or when it is the target. The teacher, 2026-12-02: the next
 * molecule often looks much like the one before.
 * @param {M.Doc} doc @param {number} n its arrows @param {M.Doc} part the copy, where it was drawn
 * @returns {{dx: number, dy: number} | null}
 */
export function intoNextCell(doc, n, part) {
  const from = Math.min(...inCells(part, n).map((m) => (m.top ? m.cell - 1 : m.cell)));
  const full = new Set(inCells(doc, n).filter((m) => !m.top).map((m) => m.cell));
  const k = Array.from({ length: n - 1 }, (_, i) => i + 1).find((c) => c > from && !full.has(c));
  if (k === undefined) return null;
  const xs = part.atoms.map((t) => t.x), ys = part.atoms.map((t) => t.y), c = cellAt(k);
  return { dx: c.x - (Math.min(...xs) + Math.max(...xs)) / 2, dy: c.y - (Math.min(...ys) + Math.max(...ys)) / 2 };
}

/**
 * A student's route with n arrows: the drawing given anew, the conditions already chosen arrow by arrow, and every
 * molecule the student drew where it was, but those of a cell or an arrow taken away. Only the target moves
 * (« + Étape », « − Étape »).
 * @param {RouteItem} item @param {M.Doc} doc @param {number} n
 */
export function resize(item, doc, n) {
  const next = drawGiven(item, n), before = doc.reactionArrows.length;
  doc.reactionArrows.slice(0, n).forEach((a, k) => Object.assign(next.reactionArrows[k], { above: a.above, below: a.below }));
  for (const { ids, cell, top } of inCells(doc, before)) if (top ? cell <= Math.min(n, before) : cell > 0 && cell < Math.min(n, before)) M.paste(next, M.extract(doc, new Set(ids)), 0, 0);
  return next;
}

// A map's grid: a place of 260 × 160 between its arrows, a route's cell, the room 90 % of the molecules of the maps
// take (seeds 1 to 40); an arrow leaves 130 beside a place's middle, 80 under it. Arrows of 150 across and 90 down,
// as before: a column every 130 + 150 + 130 = 410, a row every 80 + 90 + 80 = 250.
const DX = 410, DY = 250, BESIDE = 130, UNDER = 80;

/** Where a spot of a map is drawn: the middle of its place; the start at 0, 0. @param {{col: number, row: number}} spot */
export const anchorOf = (spot) => ({ x: spot.col * DX, y: spot.row * DY });

/** The room a map leaves to draw in: its places, the start's among them. @param {MapItem} item */
export function roomOf(item) {
  const at = [{ x: 0, y: 0 }, ...item.spots.map(anchorOf)], xs = at.map((p) => p.x), ys = at.map((p) => p.y);
  return { l: Math.min(...xs) - BESIDE, t: Math.min(...ys) - UNDER, r: Math.max(...xs) + BESIDE, b: Math.max(...ys) + UNDER };
}

/**
 * A map drawn: the start, each arrow with its conditions, each letter at its place; filled (the solution), each
 * molecule at its place, two side by side with a + between, and the letter moved up to its left corner. A Grignard's
 * oxirane or ester is drawn at 3/4 over its arrow, or left of an arrow down, the rest of its conditions written
 * (SPEC, Réactifs de Grignard). An arrow to find carries « ? » (its conditions, filled), its molecule drawn, no
 * letter. The partners and those molecules come right after the start, so that their atoms are the same in the map
 * and in its solution, what answerMap leaves out as given. Arrow k is spot k's.
 * @param {MapItem} item @param {boolean} [filled]
 */
export function drawMap(item, filled = false) {
  const doc = M.emptyDoc();
  centred(doc, [item.start], { x: 0, y: 0 });
  const drawn = (/** @type {MapItem['spots'][number]} */ spot) => spot.move.way.reaction === 'grignard' && DRAWN.includes(spot.move.way.x);
  for (const spot of item.spots.filter(drawn)) {
    const at = anchorOf(spot), from = spot.parent < 0 ? { x: 0, y: 0 } : anchorOf(item.spots[spot.parent]);
    const partner = reduced(/** @type {M.Doc} */ (partnerDrawing(spot.move.way.x)));
    const w = Math.max(...partner.atoms.map((t) => t.x)) - Math.min(...partner.atoms.map((t) => t.x));
    centred(doc, [partner], spot.dir === 'down' ? { x: from.x - w / 2 - 24, y: (from.y + at.y) / 2 } : { x: (from.x + at.x) / 2, y: from.y - 45 });
  }
  for (const spot of item.spots.filter((s) => s.hidden)) centred(doc, spot.move.docs, anchorOf(spot));
  for (const spot of item.spots) {
    const at = anchorOf(spot), from = spot.parent < 0 ? { x: 0, y: 0 } : anchorOf(item.spots[spot.parent]);
    const [above, below] = drawn(spot) ? ['', fr.synthesis.partners.grignard.over[1]] : spot.hidden && !filled ? ['?', ''] : spot.move.step.over, s = spot.dir === 'left' ? -1 : 1;
    if (spot.dir === 'down') M.addReactionArrow(doc, { x1: from.x, y1: from.y + UNDER, x2: at.x, y2: at.y - UNDER, kind: 'forward', above, below });
    else M.addReactionArrow(doc, { x1: from.x + s * BESIDE, y1: from.y, x2: at.x - s * BESIDE, y2: at.y, kind: 'forward', above, below });
    if (spot.hidden) continue;
    const size = filled ? centred(doc, spot.move.docs, at) : null;
    M.addText(doc, { x: at.x - (size ? size.w / 2 + 10 : 0), y: at.y - (size ? size.h / 2 + 22 : 0), text: spot.letters });
  }
  return doc;
}

// What a map starts from, in turn: molecules with several ways out, the alkynes first, as the teacher's map.
const MAP_FAMILIES = ['alkynes', 'alkenes', 'haloalkanes', 'alkynes', 'simpleAlcohols'];

/**
 * Maps of 5 to 8 letters, by walking forward: a main line of two arrows to the right, then arrows from any free side
 * of the start or of a molecule already there (to the right while there is a column, down, or to the left of the
 * start for a molecule that ends there). Never a molecule nor conditions twice, 6 carbons at most; a step that gives
 * two molecules ends its branch. Kept when it has a branch (two arrows from one molecule) and fits the grid.
 * @param {number} seed @param {number} count
 */
function maps(seed, count) {
  const r = random(seed);
  const pick = (/** @type {any[]} */ list) => list[Math.floor(r() * list.length)];
  const small = (/** @type {M.Doc} */ d) => d.atoms.filter((t) => t.element === 'C').length <= 6;
  /** @type {MapItem[]} */
  const items = [];
  const pools = new Map();
  for (let tries = 0; items.length < count; tries++) {
    if (tries > 2000) throw new Error(`synthesis: no map after ${tries} tries`);
    const start = pick(substrates(MAP_FAMILIES[(seed + items.length) % MAP_FAMILIES.length], seed, tries, pools).filter(small));
    if (!start || items.some((it) => it.from === nameOf(start))) continue;
    const wanted = 5 + Math.floor(r() * 4), seen = [toGraph(start)];
    /** @type {[number, string, Dir][]} */
    const edges = [];
    /** What each spot gave, and its column. @type {{docs: M.Doc[], col: number}[]} */
    const made = [];
    // The free sides: the start's, then those of each molecule added.
    /** @type {[number, Dir][]} */
    let free = [[-1, 'right'], [-1, 'down'], [-1, 'left']];
    let letters = 0;
    const add = (/** @type {[number, Dir]} */ side) => {
      const [parent, dir] = side, from = parent < 0 ? start : made[parent].docs[0];
      free = free.filter((f) => f !== side);
      const moves = STEPS.flatMap((s) => act(from, s) ?? []).filter(({ step, docs }) => letters + docs.length <= Math.max(wanted, 5) && !edges.some((e) => e[1] === step.text)
        && docs.every((d) => small(d) && named(d) && !seen.some((g) => sameMolecule(g, toGraph(d)))));
      if (!moves.length) return;
      const reaction = pick([...new Set(moves.map((m) => m.way.reaction))]), move = pick(moves.filter((m) => m.way.reaction === reaction));
      const k = edges.length, col = parent < 0 ? (dir === 'right' ? 1 : dir === 'left' ? -1 : 0) : made[parent].col + (dir === 'right' ? 1 : 0);
      edges.push([parent, move.step.text, dir]);
      made.push({ docs: move.docs, col });
      seen.push(...move.docs.map((d) => toGraph(d)));
      letters += move.docs.length;
      // It goes on unless it gave two molecules, or stands on the left of the start.
      if (move.docs.length === 1 && dir !== 'left') free.push([k, 'down'], ...(col < LAST_COL ? [/** @type {[number, Dir]} */ ([k, 'right'])] : []));
    };
    add(free[0]);
    if (made.length) add(/** @type {[number, Dir]} */ (free.find((f) => f[0] === 0 && f[1] === 'right') ?? free[0]));
    while (letters < wanted && free.length) add(pick(free));
    const item = letters >= 5 && edges.some((e, i) => edges.some((f, j) => j > i && f[0] === e[0])) ? mapOf(start, edges) : null;
    if (!item) continue;
    // One or two arrows to find (the teacher, 2026-11-30): of one molecule, no partner drawn; the letters left more
    // than twice as many.
    const can = item.spots.flatMap((s, i) => (s.move.docs.length === 1 && !s.move.way.partner ? [i] : []));
    const two = r() < 0.5 && can.length >= 2 && letters - 2 > 4 ? 2 : 1;
    const chosen = [];
    while (chosen.length < Math.min(two, can.length)) { const i = pick(can.filter((c) => !chosen.includes(c))); chosen.push(i); }
    if (chosen.length && letters - chosen.length > 2 * chosen.length) items.push(hide(item, chosen));
  }
  return items;
}

/**
 * A map with arrows to find (SPEC, Casse-tête): those spots' conditions hidden, their molecules drawn and given, no
 * letter of their own; the other letters named again in reading order, A first.
 * @param {MapItem} item @param {number[]} indices
 * @returns {MapItem}
 */
export function hide(item, indices) {
  let n = 0;
  const letter = () => String.fromCharCode(65 + n++);
  return { ...item, spots: item.spots.map((s, i) => (indices.includes(i) ? { ...s, letters: '', hidden: true } : { ...s, letters: s.move.docs.map(letter).join(' + ') })) };
}

/**
 * What a spot is called: its letters, or an arrow to find by the molecule drawn after it, which is given and tells
 * nothing (« Flèche → propène »).
 * @param {MapItem['spots'][number]} spot
 */
export const labelOf = (spot) => (spot.hidden ? fr.synthesis.hiddenArrow(nameOf(spot.move.docs[0])) : spot.letters);
