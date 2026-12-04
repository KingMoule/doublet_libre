// @ts-check
import { fr } from '../i18n/fr.js';
import * as M from '../model.js';
import { checkDoc } from '../checks.js';
import { checkName } from './check.js';
import { sameMolecule, toGraph } from './graph.js';
import { NamingError, nameAlong, nameOf, spell } from './namer.js';

/**
 * What the Exercice mode shows: the verdict on an answer, typed or drawn, and the solution.
 * Pure, so the editor only displays it.
 * @typedef {import('./generate.js').Item} Item
 * @typedef {{verdict: 'right' | 'wrong' | 'empty', title: string, lines: string[]}} Answer
 */

const X = fr.exercise;
const N = fr.naming;

/**
 * Where an item starts: a copy of the molecule to name, or the name to draw written in the middle, as large as a title,
 * an ordinary text the student builds the molecule over (SPEC, Disposition).
 * @param {Item} item @returns {M.Doc}
 */
export function startDoc(item) {
  if (item.dir === 'name') return structuredClone(item.doc);
  const doc = M.emptyDoc();
  M.addText(doc, { x: 0, y: 0, text: item.name, size: 22 });
  return doc;
}

/**
 * What the student's marks lead to, as remark lines (SPEC, Annotations): none when nothing is highlighted, or when the
 * marks agree with the name; one when the highlighted part is no single chain; otherwise the chain, then its
 * numbering if it has one, by the name they lead to and the rule they break (nameAlong).
 * @param {M.Doc} doc @returns {string[]}
 */
function markRemarks(doc) {
  const lit = doc.bonds.filter((b) => b.highlight);
  if (!lit.length) return [];
  // The chain from its carbon 1, or, not numbered, from an end (any atom of a ring), on a copy numbered there.
  const one = doc.atoms.find((a) => a.number === 1 && M.numberedChain(doc, a.id));
  const d = structuredClone(doc);
  const atoms = [...new Set(lit.flatMap((b) => [b.a, b.b]))];
  const start = one?.id ?? atoms.find((id) => !M.cannotNumber(d, id));
  if (start && !one) M.numberFrom(d, start);
  const order = start ? M.numberedChain(d, start) : null;
  if (!order || order.length !== atoms.length) return [X.markBranched];
  const g = toGraph(doc);
  const at = order.map((id) => g.ids?.indexOf(id) ?? -1);
  if (at.includes(-1)) return [];
  const r = nameAlong(g, at, lit.length === order.length, !!one);
  if (!r) return [];
  const rule = /** @type {Record<string, string>} */ (N.rules)[r.rule];
  return [r.on === 'chain' ? X.markChain(r.name, rule) : X.markNumbering(r.name, rule)];
}

/**
 * A typed name: right, right with remarks on its writing, or wrong with the rule it breaks; and what the marks on the
 * molecule lead to, a remark that leaves the verdict as it is.
 * @param {Item} item @param {string} typed @param {M.Doc} [doc] the molecule as the student marked it @returns {Answer}
 */
export function answerName(item, typed, doc) {
  const c = checkName(typed, [item.name, ...item.naming.also], item.wrong);
  if (c.verdict === 'empty') return { verdict: 'empty', title: X.emptyName, lines: [] };
  const marks = doc ? markRemarks(doc) : [];
  if (c.verdict === 'right') {
    const remarks = c.remarks.map((r) => N.remarks[r]);
    const lines = [...remarks, ...(remarks.length ? [X.write(item.name)] : []), ...marks];
    return lines.length ? { verdict: 'right', title: X.remark, lines } : { verdict: 'right', title: X.right, lines: [] };
  }
  if (c.rule) return { verdict: 'wrong', title: X.wrongRule, lines: [/** @type {Record<string, string>} */ (N.rules)[c.rule], ...marks] };
  return { verdict: 'wrong', title: X.wrong, lines: [X.tryAgain, ...marks] };
}

/**
 * A drawing: the molecule asked for, wherever and however it is drawn, with a remark on its marks; otherwise what was
 * drawn, its marks left aside.
 * @param {Item} item @param {M.Doc} doc @returns {Answer}
 */
export function answerDrawing(item, doc) {
  const g = toGraph(doc);
  if (!g.atoms.length) return { verdict: 'empty', title: X.emptyDraw, lines: [] };
  const target = toGraph(item.doc);
  if (sameMolecule(g, target)) {
    const marks = markRemarks(doc);
    return { verdict: 'right', title: marks.length ? X.remark : X.right, lines: [X.drawnRight(item.name), ...marks] };
  }
  const lines = [];
  try { lines.push(X.yourDrawing(nameOf(g).name)); } catch (e) { if (!(e instanceof NamingError)) throw e; }
  const count = (/** @type {import('./graph.js').Graph} */ x, /** @type {boolean} */ carbon) => x.atoms.filter((a) => (a.el === 'C') === carbon).length;
  if (count(g, true) !== count(target, true)) lines.push(X.carbons(count(g, true), count(target, true)));
  else if (count(g, false) !== count(target, false)) lines.push(X.others);
  else if ([2, 3].some((o) => g.bonds.filter((b) => b.order === o).length !== target.bonds.filter((b) => b.order === o).length)) lines.push(X.doubles);
  else lines.push(X.place);
  return { verdict: 'wrong', title: X.drawnWrong, lines };
}

/**
 * The name of a molecule framed in a free drawing (SPEC, Nommer une molécule), or why it has none: an atom past its
 * octet (the namer counts no electrons), a charge or a single electron left once a nitro group is made neutral, a
 * molecule outside the course or one the textbook does not settle.
 * @param {M.Doc} doc @param {Set<string>} ids its atoms
 * @returns {{name: string} | {why: 'octet' | 'ion' | 'scope' | 'undecided'}}
 */
export function nameDrawn(doc, ids) {
  if (checkDoc(doc).some((w) => w.code === 'octet' && w.ids.some((id) => ids.has(id)))) return { why: 'octet' };
  const g = toGraph(doc, ids);
  if (g.atoms.some((a) => a.charge || a.radical)) return { why: 'ion' };
  try { return { name: nameOf(g).name }; } catch (e) { if (e instanceof NamingError) return { why: e.reason }; throw e; }
}

/**
 * The solution: the molecule with its parent chain highlighted and numbered from its carbon 1, the marks a student
 * makes (SPEC, Annotations), and how the name is built.
 * @param {Item} item
 */
export function solution(item) {
  const doc = structuredClone(item.doc);
  const { ring, prefixes, parent, doubles, triples, suffix, word } = item.naming;
  const ids = item.parentIds;
  const pairs = ids.slice(1).map((id, k) => [ids[k], id]);
  if (ring) pairs.push([ids[ids.length - 1], ids[0]]);
  for (const [a, b] of pairs) { const bond = M.bondBetween(doc, a, b); if (bond) bond.highlight = true; }
  const [one, two] = ids.map((id) => M.findAtom(doc, id));
  if (one && two) { one.number = 1; two.number = 2; }
  const n = parent.length;
  const why = suffix.at.length ? suffix.end : doubles.length + triples.length ? 'multiples' : 'longest';
  const principal = /** @type {Record<string, (at: number[], written: boolean) => string>} */ (X.steps.principal)[suffix.end];
  // The suffix's locant is written unless the name is the same without it (propanone, cyclohexanol).
  const written = spell(prefixes, n, ring, doubles, triples, word, { ...suffix, omit: true }) !== item.name;
  const steps = [
    word && word !== N.benzene ? X.steps.retained(N.retained.find((r) => r.word === word)?.group ?? '', word)
      : X.steps.parent(ring, n, spell([], n, ring, doubles, triples, word), why),
    ...(suffix.at.length && principal ? [principal(suffix.at, written)] : []),
    prefixes.length ? X.steps.prefixes(prefixes.map((p) => X.steps.at(p.name, p.locants)).join(', ')) : X.steps.none,
    X.steps.name(item.name),
  ];
  return { doc, steps };
}
