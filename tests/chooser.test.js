import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, REACTIONS, stylesOf } from '../src/mechanism/generate.js';
import { catalogue, choiceCard, detail, found, levelOf, seriesId, sheet } from '../src/chooser.js';
import { fr } from '../src/i18n/fr.js';

// Phase 46: the catalogue a mechanism series is chosen in (SPEC, Choisir la série), in place of the Réaction and
// Style menus.

test('the families in the order of the course, with their chapters; every level once, and nothing else', () => {
  const { families, mixes } = catalogue();
  assert.deepEqual(families.map((f) => [f.id, f.chapter]), [['alkane', 6], ['alkene', 7], ['alkyne', 7], ['halide', 9], ['alcohol', 10], ['aromatic', 8]]);
  // One source: what the catalogue offers is exactly what the generator makes (169 series, then the 7 mixes).
  const offered = [...mixes, ...families.flatMap((f) => [...(f.mix ? [f.mix] : []), ...f.reactions.flatMap((r) => r.styles.map((s) => levelOf(r.id, s)))])];
  assert.equal(offered.length, LEVELS.length);
  assert.deepEqual([...offered].sort(), [...LEVELS].sort());
  assert.equal(families.flatMap((f) => f.reactions).filter((r) => r.mechanism).length, 23);
});

test('a card for each reaction with its line of conditions, the curved arrow on those whose mechanism is learned', () => {
  const cards = /** @type {Record<string, string>} */ (fr.mechanism.cards);
  for (const r of REACTIONS) assert.ok(cards[r], r);
  const html = sheet('hx-progressive', false);
  for (const r of REACTIONS) assert.ok(html.includes(`>${cards[r]}<`), r);
  // The mark: one per reaction with the style Flèches, and the legend that says what it is.
  assert.equal((html.match(/class="mk" title=/g) ?? []).length, 23);
  assert.match(html, /Réaction dont on apprend le mécanisme/);
  // The series under way: chosen, and said in words.
  assert.match(html, /value="hx" checked aria-current="true"/);
  assert.equal((html.match(/>En cours</g) ?? []).length, 1);
});

test('every style says what it asks, in a sentence', () => {
  const help = /** @type {Record<string, string>} */ (fr.mechanism.styleHelp);
  for (const s of new Set(REACTIONS.flatMap((r) => stylesOf(r)))) assert.ok(help[s], s);
  // The sentence of the chosen one, and Progressif recommended.
  const d = detail('hx', 'arrows', 'hx-progressive', false);
  assert.match(d, /Les structures sont dessinées : tracez les flèches courbes/);
  assert.match(d, /value="arrows" checked/);
  assert.match(d, /Recommandé/);
  // One style alone: its sentence, no radio.
  assert.doesNotMatch(detail('competition', 'pathway', 'hx-progressive', false), /name="style"/);
});

test('opened by the Exercice menu, nothing under way yet: the first series chosen, not « En cours », Commencer', () => {
  // Phase 51 (SPEC, Choisir la série, Le menu Exercice ouvre le catalogue).
  const html = sheet('alkanehalogenation-progressive', false, '');
  assert.match(html, /value="alkanehalogenation" checked>/);
  assert.doesNotMatch(html, /aria-current|>En cours</);
  assert.match(html, /data-go="alkanehalogenation-progressive" data-count="10">Commencer la série</);
});

test('10 or 25 questions, but for the aromatics\' mix, which says why', () => {
  // Phase 53 (SPEC, Dix ou vingt-cinq questions).
  const d = detail('hx', 'arrows', 'hx-progressive', false, 25);
  assert.deepEqual([...d.matchAll(/name="count" value="(\d+)"( checked)?/g)].map((m) => m[1] + (m[2] ?? '')), ['10', '25 checked']);
  assert.match(d, /data-go="hx-arrows" data-count="25">Commencer la série</);
  assert.match(detail('hx', 'arrows', seriesId('hx-arrows', 25), false, 25), /data-count="25">Continuer la série</);
  // A mix holds 25 too; the aromatics' stays at 10, whatever was chosen before.
  assert.match(detail('mix-alkene', 'progressive', 'hx-progressive', false, 25), /data-go="mix-alkene" data-count="25"/);
  const aromatic = detail('mix-aromatic', 'progressive', 'hx-progressive', false, 25);
  assert.doesNotMatch(aromatic, /name="count"/);
  assert.match(aromatic, /10 questions seulement : tout part du benzène/);
  assert.match(aromatic, /data-go="mix-aromatic" data-count="10">Commencer la série</);
  // The alcohols' E1 in Produit, its own reason.
  const e1 = detail('alcohole1', 'product', 'hx-progressive', false, 25);
  assert.doesNotMatch(e1, /name="count"/);
  assert.match(e1, /10 questions seulement : peu d’alcools de 8 carbones au plus laissent, par E1, un choix/);
  assert.match(e1, /data-go="alcohole1-product" data-count="10"/);
  // Its other styles hold 25.
  assert.match(detail('alcohole1', 'arrows', 'hx-progressive', false, 25), /value="25" checked/);
});

test('Continuer on the series under way, Commencer on any other; nothing starts on its own', () => {
  assert.match(detail('hx', 'progressive', 'hx-progressive', false), /data-go="hx-progressive" data-count="10">Continuer la série</);
  assert.match(detail('hx', 'arrows', 'hx-progressive', false), /data-go="hx-arrows" data-count="10">Commencer la série</);
  // A style the reaction has not: its first, Progressif.
  assert.match(detail('ozonolysis', 'arrows', 'hx-progressive', false), /data-go="ozonolysis-progressive"/);
  assert.match(detail('mix-alkene', 'progressive', 'hx-progressive', false), /data-go="mix-alkene" data-count="10">Commencer la série</);
});

test('the choice card: the family and its chapter, the whole name, the style; a mix says its own name', () => {
  const card = choiceCard('alkynecarbonyl-arrows');
  assert.match(card, /Alcynes · ch\. 7/);
  assert.match(card, /Élongation par un aldéhyde ou une cétone/);
  assert.match(card, /data-ex="styles" aria-label="Changer de style : Flèches à compléter"/);
  assert.match(card, /data-ex="choose"/);
  const mix = choiceCard('mix-halide');
  assert.match(mix, /Composés halogénés · ch\. 9/);
  assert.match(mix, /Toutes les réactions/);
  assert.match(choiceCard('mix-all'), /Toutes les familles.*Méli-mélo complet/s);
});

test('Revenir: after Commencer, the card offers the series left, by its name; nothing before', () => {
  // Phase 47 (SPEC, Choisir la série): the line stays until the first check of the new series (editor.js).
  assert.doesNotMatch(choiceCard('hydration-arrows'), /data-ex="back"/);
  const card = choiceCard('hydration-arrows', 'Hydroboration-oxydation · Réactifs à choisir');
  assert.match(card, /data-ex="back"><span aria-hidden="true">‹ <\/span>Revenir à : Hydroboration-oxydation · Réactifs à choisir</);
  assert.match(choiceCard('mix-all', 'Toutes les réactions des alcènes'), /Revenir à : Toutes les réactions des alcènes/);
});

test('the search: without accents, H2SO4 for H₂SO₄, every word, in the family, the name and the conditions', () => {
  // Phase 48 (SPEC, Choisir la série): a student in a hurry on a tablet types neither accents nor subscripts.
  assert.deepEqual(found('elongation'), ['alkynealkylation', 'alkynecarbonyl']);
  for (const r of ['hydration', 'alkynehydration', 'alcohole1', 'alcohole2', 'nitration', 'sulfonation']) assert.ok(found('H2SO4').includes(r), r);
  // Both words in the card: the hydroboration-oxidation of the alkynes too.
  assert.deepEqual(found('alcyne oxydation'), ['alkynehydroboration', 'alkyneoxidation']);
  assert.deepEqual(found('ÉLIMINATION'), ['e2', 'e1', 'competition']);
  assert.deepEqual(found('meli-melo'), ['mix-all', 'mix-mech']);
  assert.deepEqual(found('grignard'), ['grignard']);
  assert.deepEqual(found('xyz'), []);
  // Nothing typed: everything, the méli-mélos first, then each family's mix and reactions.
  assert.equal(found('  ').length, 2 + 5 + REACTIONS.length);
  // The sheet has the field, named for a screen reader, and the line that says how many are found.
  const html = sheet('hx-progressive', false);
  assert.match(html, /<label class="sr-only" for="chooser-search">Chercher une réaction<\/label><input type="search" id="chooser-search"/);
  assert.match(html, /role="status" id="chooser-found"/);
});

test('what a mix asks, by kind of reaction', () => {
  const halides = detail('mix-halide', 'mixed', 'hx-progressive', false);
  assert.match(halides, /4 réactions à mécanisme/);
  // The halides' two global reactions have no Substrat: several halides give their product.
  assert.match(halides, /2 autres : produit majeur ou réactifs\./);
  assert.match(halides, /la voie et le produit/);
  assert.match(detail('mix-all', 'mixed', 'hx-progressive', false), /14 autres : produit majeur, réactifs ou substrat de départ\./);
  const mech = detail('mix-mech', 'mixed', 'hx-progressive', false);
  assert.match(mech, /23 réactions à mécanisme/);
  assert.doesNotMatch(mech, /autres/);
});
