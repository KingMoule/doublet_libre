import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/naming/generate.js';
import { choiceCard, choiceOf, detail, example, levelOf, sheet, styleSentence } from '../src/naming/chooser.js';
import { seriesId } from '../src/chooser.js';

// Phase 49: the catalogue a nomenclature series is chosen in (SPEC, Exercices de nomenclature, Choisir la série), in
// place of the Niveau menu.

test('a card for each level, in the order of the course, the Mélange last and two columns wide', () => {
  const html = sheet('alkanes', false);
  assert.deepEqual([...html.matchAll(/name="rx" value="([a-z]+)"/g)].map((m) => m[1]), LEVELS);
  assert.equal(LEVELS.at(-1), 'mix');
  assert.match(html, /class="tile nm mix"><input type="radio" name="rx" value="mix"/);
  // Each card its section and its family; the series under way chosen, and said in words.
  assert.match(html, /<span class="sec">2\.5\.10<\/span><span class="t">Cétones<\/span>/);
  assert.match(html, /<span class="sec">Plusieurs familles à la fois · figure 2\.21<\/span><span class="t">Mélange<\/span>/);
  assert.match(html, /value="alkanes" checked aria-current="true"/);
  assert.equal((html.match(/>En cours</g) ?? []).length, 1);
  // No search and no family chips: eleven cards fit on a screen.
  assert.doesNotMatch(html, /chooser-search|fchip/);
});

test('each card shows a simple molecule of its series, drawn at one scale', () => {
  const carbons = (/** @type {any} */ doc) => doc.atoms.filter((/** @type {any} */ a) => a.element === 'C').length;
  for (const level of LEVELS) {
    const ex = example(level);
    // From 5 to 8 carbons and a locant in its name: the family's rule at work, readable in a card. The Mélange's has
    // two families, an unsaturation and a suffix.
    if (level === 'mix') assert.ok(ex.naming.suffix.end && ex.naming.doubles.length + ex.naming.triples.length > 0, ex.name);
    else assert.ok(carbons(ex.doc) >= 5 && carbons(ex.doc) <= 8 && /\d/.test(ex.name), `${level}: ${ex.name}`);
    // One scale for all: the drawing's size is its viewBox's, times 0.6.
    const [, , , w, h, width, height] = /viewBox="(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)" width="([\d.]+)" height="([\d.]+)"/.exec(ex.svg) ?? [];
    assert.ok(Math.abs(+width - +w * 0.6) < 0.1 && Math.abs(+height - +h * 0.6) < 0.1, level);
    assert.ok(sheet('alkanes', false).includes(`<span class="c">${ex.name}</span>`), level);
  }
});

test('the choice card: the section, the family, Changer; Revenir while the series left is kept', () => {
  const card = choiceCard('alcohols');
  assert.match(card, /Nomenclature · 2\.5\.8/);
  assert.match(card, /<div class="name">Alcools<\/div>/);
  assert.match(card, /data-ex="choose">Changer</);
  assert.doesNotMatch(card, /data-ex="back"/);
  assert.match(choiceCard('mix'), /Nomenclature · figure 2\.21/);
  assert.match(choiceCard('alcohols', 'Alcanes (2.5.1)'), /data-ex="back"><span aria-hidden="true">‹ <\/span>Revenir à : Alcanes \(2\.5\.1\)</);
});

test('the details: Continuer on the series under way, which only closes; Commencer on another', () => {
  assert.match(detail('alkanes', 'both', 'alkanes', false), /data-go="alkanes" data-count="10">Continuer la série</);
  assert.match(detail('ketones', 'both', 'alkanes', false), /<h3>Cétones<\/h3>[\s\S]*data-go="ketones" data-count="10">Commencer la série</);
  // Another direction is another series.
  assert.match(detail('alkanes', 'draw', 'alkanes', false), /data-go="alkanes-draw" data-count="10">Commencer la série</);
});

test('opened by the Exercice menu, nothing under way yet: Alcanes chosen, not « En cours », Commencer', () => {
  // Phase 51 (SPEC, Choisir la série des mécanismes, Le menu Exercice ouvre le catalogue).
  const html = sheet('alkanes', false, '');
  assert.match(html, /value="alkanes" checked>/);
  assert.doesNotMatch(html, /aria-current|>En cours</);
  assert.match(html, /data-go="alkanes" data-count="10">Commencer la série</);
});

test('10 or 25 questions in pills, 10 by default; Continuer only when neither the level nor the length change', () => {
  // Phase 52 (SPEC, Dix ou vingt-cinq questions).
  const d = detail('alkanes', 'both', 'alkanes', false);
  assert.match(d, /<legend class="label">Nombre de questions<\/legend>/);
  assert.deepEqual([...d.matchAll(/name="count" value="(\d+)"( checked)?/g)].map((m) => m[1] + (m[2] ?? '')), ['10 checked', '25']);
  assert.match(d, />10 questions</);
  assert.match(d, /data-go="alkanes" data-count="10">Continuer la série</);
  // The same level in 25 is another series; a series of 25 under way, the details say so.
  assert.match(detail('alkanes', 'both', 'alkanes', false, 25), /data-go="alkanes" data-count="25">Commencer la série</);
  assert.match(detail('alkanes', 'both', seriesId('alkanes', 25), false, 25), /value="25" checked[\s\S]*data-count="25">Continuer la série</);
  assert.match(sheet('alkanes', false, seriesId('alkanes', 25), 25), /value="25" checked/);
  // As its link names it: the length after the level, never for 10.
  assert.equal(seriesId('alcohols-name', 25), 'alcohols-name-25');
  assert.equal(seriesId('alcohols'), 'alcohols');
});

// Phase 50: the direction (SPEC, Exercices de nomenclature, Choisir la série, Le sens).

test('a level and its direction: both ways is the link of today, one way adds itself to it', () => {
  assert.deepEqual(choiceOf('ethers'), ['ethers', 'both']);
  assert.deepEqual(choiceOf('ethers-name'), ['ethers', 'name']);
  assert.deepEqual(choiceOf('mix-draw'), ['mix', 'draw']);
  assert.equal(levelOf('ethers', 'both'), 'ethers');
  assert.equal(levelOf('ethers', 'name'), 'ethers-name');
  // The card and the details of a series of one direction are its family's.
  assert.match(choiceCard('alcohols-draw'), /<div class="name">Alcools<\/div>/);
  assert.match(sheet('alcohols-draw', false), /value="alcohols" checked aria-current="true"/);
});

test('the three directions in radios, both ways recommended, the chosen one\'s sentence shown', () => {
  const d = detail('alkanes', 'name', 'alkanes', false);
  assert.match(d, /Ce que vous pratiquez/);
  assert.deepEqual([...d.matchAll(/name="style" value="(\w+)"/g)].map((m) => m[1]), ['both', 'name', 'draw']);
  assert.match(d, /value="name" checked/);
  assert.match(d, /Nommer et dessiner<span class="badge recommended">Recommandé<\/span>/);
  assert.match(d, /Dix molécules dessinées : écrivez leur nom\./);
  assert.match(d, /Dix noms : dessinez chaque molécule au-dessus de son nom\./);
  assert.match(d, /Une molécule à nommer, puis un nom à dessiner, à tour de rôle\./);
  // A standing tablet or a phone: pills with their short names, the sentence of the chosen one under them.
  const narrow = detail('alkanes', 'draw', 'alkanes', true);
  assert.match(narrow, /class="styles pills"/);
  assert.match(narrow, />Nommer \+ dessiner</);
  assert.match(narrow, /<p class="desc" id="style-desc">.*Dessiner seulement\..*au-dessus de son nom\.<\/p>/);
  assert.match(styleSentence('name'), /<strong>Nommer seulement\.<\/strong> Dix molécules dessinées/);
});

test('the card\'s chip: the direction, which opens the catalogue on it', () => {
  assert.match(choiceCard('alkanes'), /data-ex="styles" aria-label="Changer de sens : Nommer et dessiner">.*Nommer et dessiner<\/button>/);
  assert.match(choiceCard('ketones-draw'), /data-ex="styles"[^>]*>.*Dessiner seulement<\/button>/);
});
