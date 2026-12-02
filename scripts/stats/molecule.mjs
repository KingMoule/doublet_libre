// What makes a molecule of an exercise easy or hard to work on, measured on its drawing (scripts/stats.mjs): its
// size, its shape, and what a student must see in it (the groups around a C=C, the class of the carbon of an OH or
// an X, a carbonyl's neighbours, the wedges). Pure, on a Doc; the H are implicit but for those drawn.

const HALOGENS = ['F', 'Cl', 'Br', 'I'];

/**
 * @param {import('../../src/model.js').Doc} doc
 * @returns {{carbons: number, heavy: number, hetero: Record<string, number>, rings: number, benzene: number,
 *   branches: number, quaternary: number, cc2: number, cc3: number, alkenes: number[], gem: number,
 *   alkynes: ('terminal' | 'internal')[], oh: number[], x: number[], carbonyls: ('aldehyde' | 'ketone')[], wedges: number, longest: number}}
 *   alkenes: for each C=C outside a benzene, how many carbons hang on its two carbons (0 for ethene, 4 tetrasubstituted);
 *   gem: of those with 2, how many have them on the same carbon; oh, x: for each OH or halogen, how many carbons its
 *   carbon carries (0 methyl, 1 primary, 2 secondary, 3 tertiary); longest: the longest chain of carbons, rings crossed
 */
export function describe(doc) {
  const heavy = doc.atoms.filter((a) => a.element !== 'H');
  const el = new Map(doc.atoms.map((a) => [a.id, a.element]));
  /** @type {Map<string, {id: string, order: number}[]>} */
  const adj = new Map(heavy.map((a) => [a.id, []]));
  for (const b of doc.bonds) {
    if (!adj.has(b.a) || !adj.has(b.b)) continue;
    adj.get(b.a)?.push({ id: b.b, order: b.order });
    adj.get(b.b)?.push({ id: b.a, order: b.order });
  }
  const carbonsOf = (/** @type {string} */ id) => (adj.get(id) ?? []).filter((n) => el.get(n.id) === 'C');
  const C = heavy.filter((a) => a.element === 'C');
  const hetero = /** @type {Record<string, number>} */ ({});
  for (const a of heavy) if (a.element !== 'C') hetero[a.element] = (hetero[a.element] ?? 0) + 1;
  const bonds = doc.bonds.filter((b) => adj.has(b.a) && adj.has(b.b));
  // Rings: bonds - atoms + components (the cyclomatic number).
  const seen = new Set();
  let components = 0;
  for (const a of heavy) {
    if (seen.has(a.id)) continue;
    components++;
    const stack = [a.id];
    while (stack.length) { const id = /** @type {string} */ (stack.pop()); if (seen.has(id)) continue; seen.add(id); for (const n of adj.get(id) ?? []) stack.push(n.id); }
  }
  const rings = bonds.length - heavy.length + components;
  // Benzene rings: 6 carbons in a cycle whose bonds alternate single and double.
  const aromatic = new Set();
  let benzene = 0;
  const walk = (/** @type {string[]} */ path) => {
    const last = /** @type {string} */ (path.at(-1));
    for (const n of adj.get(last) ?? []) {
      if (el.get(n.id) !== 'C') continue;
      if (path.length === 6 && n.id === path[0]) {
        const orders = path.map((id, i) => (adj.get(id) ?? []).find((m) => m.id === path[(i + 1) % 6])?.order);
        const key = [...path].sort().join();
        if (orders.every((o, i) => o === orders[i % 2]) && orders.includes(2) && orders.includes(1) && !aromatic.has(key)) { aromatic.add(key); benzene++; }
      } else if (path.length < 6 && !path.includes(n.id)) walk([...path, n.id]);
    }
  };
  for (const a of C) walk([a.id]);
  const inBenzene = new Set([...aromatic].flatMap((k) => k.split(',')));
  const alkenes = [], alkynes = /** @type {('terminal' | 'internal')[]} */ ([]);
  let gem = 0;
  for (const b of bonds) {
    if (el.get(b.a) !== 'C' || el.get(b.b) !== 'C') continue;
    const sa = carbonsOf(b.a).filter((n) => n.id !== b.b).length, sb = carbonsOf(b.b).filter((n) => n.id !== b.a).length;
    if (b.order === 2 && !(inBenzene.has(b.a) && inBenzene.has(b.b))) { alkenes.push(sa + sb); if (sa + sb === 2 && (sa === 0 || sb === 0)) gem++; }
    if (b.order === 3) alkynes.push(sa === 0 || sb === 0 ? 'terminal' : 'internal');
  }
  const classOf = (/** @type {string} */ id) => { const c = (adj.get(id) ?? []).find((n) => el.get(n.id) === 'C'); return c ? carbonsOf(c.id).length : -1; };
  const oh = heavy.filter((a) => a.element === 'O' && (adj.get(a.id) ?? []).length === 1 && adj.get(a.id)?.[0].order === 1 && el.get(adj.get(a.id)?.[0].id ?? '') === 'C').map((a) => classOf(a.id));
  const x = heavy.filter((a) => HALOGENS.includes(a.element) && (adj.get(a.id) ?? []).length === 1).map((a) => classOf(a.id));
  // A C=O only: the O of a nitro group, doubly bound to its N, is none.
  const carbonyls = /** @type {('aldehyde' | 'ketone')[]} */ (heavy.filter((a) => a.element === 'O' && (adj.get(a.id) ?? []).length === 1 && adj.get(a.id)?.[0].order === 2 && el.get(adj.get(a.id)?.[0].id ?? '') === 'C')
    .map((o) => (carbonsOf(adj.get(o.id)?.[0].id ?? '').length >= 2 ? 'ketone' : 'aldehyde')));
  // The longest chain of carbons, by a walk from each carbon (small molecules: at most a few dozen carbons).
  let longest = 0;
  const chain = (/** @type {string} */ id, /** @type {Set<string>} */ on) => {
    longest = Math.max(longest, on.size);
    for (const n of carbonsOf(id)) if (!on.has(n.id) && on.size < 14) chain(n.id, new Set([...on, n.id]));
  };
  for (const a of C) if (carbonsOf(a.id).length <= 1 || C.length <= 12) chain(a.id, new Set([a.id]));
  return {
    carbons: C.length, heavy: heavy.length, hetero, rings, benzene,
    branches: C.filter((a) => carbonsOf(a.id).length >= 3).length, quaternary: C.filter((a) => carbonsOf(a.id).length === 4).length,
    cc2: bonds.filter((b) => b.order === 2 && el.get(b.a) === 'C' && el.get(b.b) === 'C').length,
    cc3: bonds.filter((b) => b.order === 3).length,
    alkenes, gem, alkynes, oh, x, carbonyls, wedges: doc.bonds.filter((b) => b.stereo).length, longest,
  };
}
