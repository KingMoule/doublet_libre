# Doublet libre

Éditeur web libre (MIT) pour dessiner des mécanismes de chimie organique, pensé d'abord pour les étudiants. Site statique sans build ni dépendance.

Less is more. You see elegance in simplicity. You favour concise, clean solutions over those that are complex and comprehensive for risk of over-engineering. Upon work completion, take pause to critically review your work: if complexity has crept in, address the issue and suggest a small change to our workflow to help avoid this in the future — preferably by sharpening or merging an existing line of this file rather than adding one.

Langue : on échange en français ; le code, les identifiants et les commentaires sont en anglais. Tout texte affiché à l'utilisateur vit dans `src/i18n/fr.js`.

## Commandes

- Tests : `node --test` ; un seul fichier : `node --test tests/render.test.js`
- Types : `npx -y -p typescript@5.6.3 tsc -p jsconfig.json` (aussi lancé par la CI)
- Aperçu : `node scripts/serve.mjs` puis http://localhost:8765 (configuration `doublet` dans `.claude/launch.json`)
- Image d'un document : `node scripts/snapshot.mjs doc.json out.png` (Edge ou Chrome sans fenêtre)
- Maquette d'une marque à l'écran : un petit script dans le dossier temporaire qui importe `figure` et `mockup` de `scripts/mockup.mjs` (mode d'emploi en tête du fichier) : le rendu et la feuille de style de l'app, en clair et en sombre
- Bords de l'écran, pour toute fenêtre, tout menu ou toute barre touchés : `node scripts/edges.mjs` : chaque outil et chaque menu du haut sur six tailles d'écran ; signale ce qui sort de l'écran, cache son bouton ou devient inaccessible, une aide du bas qui dépasse sa ligne, un champ du panneau écrasé ; sort en erreur s'il trouve un problème. Il ne mesure pas la place du dessin : un ajout au panneau d'un exercice de nomenclature se juge aussi au zoom de départ (une ligne et une phrase de deux lignes l'ont fait passer de 141 % à 101 %)
- Séries comparées à `main` : `node scripts/compare-main.mjs` (copie fraîche de `origin/main`, champ par champ, graines 1 à 40 de chaque niveau, environ 5 min ; un seul générateur : `naming`, `mechanism` ou `synthesis`) ; sort en erreur si une série plante
- Statistiques des générateurs : `node scripts/stats.mjs stats.json` (environ 12 min ; un seul : `… stats.json naming`), lues par la revue du 2026-12-01 (https://claude.ai/artifact/QoxPef2WZBanCQg7AWwD8B)
- Réservoirs de substrats des mécanismes : `node scripts/pools.mjs` (environ 10 s), après chaque changement d'une recette qu'ils tirent ; `tests/pools.test.js` échoue sinon

## Façon de travailler

### Avant de coder

- Partir de `SPEC.md`. Une fonctionnalité qui n'y est pas se propose d'abord, avant d'être codée.
- Un document de l'enseignant (tableau d'examen, consigne) l'emporte sur le manuel : le recopier dans `SPEC.md` dès qu'il arrive, puis comparer le code case par case avant d'y toucher.
- Avant d'ajouter une fonction, chercher si elle existe déjà ailleurs dans l'interface ; si oui, le problème est de la rendre trouvable.
- Ce qui se voit se montre en image, sur le dessin exact du signalement : avant d'être codée, une pièce de verrerie (`snapshot.mjs`, seule puis dans un montage) ou une marque à l'écran (`mockup.mjs`, l'existant à côté des variantes) ; avec la PR d'une recette élargie, la correction d'un substrat de chaque forme nouvelle (`snapshot.mjs` : les tests ne voyaient pas la demi-flèche passée par-dessus le cycle de l'éthylcyclobutane). Une couleur nommée par l'enseignant (« noir ») se code sans maquette, avec le jeton du thème qui lui correspond (`--ink`), jamais en dur : le noir pur disparaît en mode sombre.
- Un nouveau mécanisme se construit d'abord à la main dans un test, d'après la figure du manuel, chacune de ses espèces nommée (`label`) : juste contre lui-même, un dessin faux passe sa propre correction.

### Tests

- Une phase à la fois. Tout test et toute vérification (dans `edges.mjs` ou ailleurs) se voient d'abord échouer : casser exprès ce qu'ils doivent attraper, puis remettre.
- Un test de rendu reprend le dessin exact du signalement (mêmes atomes, mêmes doublets) : un exemple voisin peut passer avec ou sans le correctif. Sans signalement, un dessin fait à la main dans l'app, pas un dessin du générateur secoué : celui-ci, déjà en zigzag, ne montrait pas la chaîne que Nettoyer enroulait.
- Une vérification pour un seul cas se greffe d'abord sur un test qui parcourt déjà tous les niveaux (`mechanism-exercise.test.js`) : elle couvre alors toutes les réactions.
- Une règle ne se retire pas parce que les tests passent sans elle : chercher d'abord un cas d'une autre famille qu'elle couvre. Une famille qui réutilise une règle relit son message dans le test, avec un exemple à elle.
- Une règle de dessin cite sa source IUPAC dans le test ou le commentaire (GR-x : recommandations de 2008, ST-x : stéréo 2006).

### Générateurs

- Une PR qui touche un générateur (`src/*/generate.js`, `src/mechanism/reactions.js`, une règle de `series` ou `hide`) ou un texte affiché dans un dessin lance `compare-main.mjs` et dit combien de séries changent, par niveau : aucune ne plante, les niveaux non visés restent identiques, et un lien déjà donné aux étudiants mène à d'autres numéros.
- Imprimer avant d'écrire : le résultat attendu d'un test sur des données, un texte de chimie affiché (conditions, classe de produit) et l'avis sur un nouveau générateur (deux ou trois séries relues en chimiste) s'écrivent d'après ce que le code donne vraiment, jamais de mémoire. Les tests ne voient pas une réaction juste selon la règle mais absurde (un cyclohexyne).
- Un style qui exerce un choix (le produit majoritaire, les conditions, le substrat) a un test qui vérifie que chacun de ses numéros offre ce choix.
- Une fréquence (combien de séries montrent un substrat) se mesure sur des graines différentes : les styles d'une même graine tirent les mêmes substrats, et les 200 séries d'une réaction dans `stats.mjs` ne valent que 40 tirages.

### Vérifier dans l'app

- Une tâche est finie quand `node --test` passe, et que le rendu a été vu dans l'app si l'affichage a changé. Montrer la commande lancée et sa sortie.
- Un scénario rejoue de vrais événements de pointeur et de clavier, puis juge le SVG obtenu (les tests ne voient pas le CSS) :
  - viser un élément par sa position calculée (`getScreenCTM` pour le dessin, `getBoundingClientRect` pour l'interface), jamais lue sur une capture, recalculée juste avant chaque clic, le bouton défilé jusqu'à être visible ;
  - commencer chaque dessin au milieu de sa place (case, lettre), là où l'étudiant appuie en premier ;
  - retrouver ce qu'on vient de dessiner par les identifiants ajoutés, jamais par un filtre de position, qui attrape aussi le dessin donné ;
  - un appui qui ne fait rien là où un étudiant appuierait (le milieu d'une liaison) est un bogue à signaler, pas un clic à déplacer ;
  - une aide (`fr.js`) qui décrit un geste s'essaie pour chaque sorte de source qu'elle nomme.

### Git

- Une branche par phase, une PR vers `main`, des messages de commit courts en français. Partir de `main` seulement quand `gh pr view N --json state` dit `MERGED`, jamais enchaîné avec `&&` : la commande réussit aussi quand la PR est encore ouverte.
- Après l'ouverture, activer la fusion automatique (squash) : GitHub fusionne quand le test `test` est vert ; si un test échoue, corriger plutôt que fusionner.
- Un plan accepté s'enchaîne : dès que la PR d'une étape est fusionnée, passer à la suivante sans attendre un nouveau feu vert.

## Choix qui ne se voient pas dans le code

- Pas de framework ni de build. Les types passent par JSDoc et `// @ts-check`. Une dépendance ne s'ajoute que si elle remplace beaucoup de code.
- `render.js` est pur (document → SVG) et testable sans navigateur. La logique de dessin y vit, pas dans `editor.js`.
- Une réaction s'ajoute par une entrée de `NET` (`src/mechanism/reactions.js`), et de `WAYS` (`src/mechanism/generate.js`) si son mécanisme s'apprend ou si elle écarte des substrats ; `series` ne nomme aucune réaction.
- Une réaction dont les styles Flèches, Structures ou Complet montrent déjà ce qu'elle enseigne reçoit son propre Progressif (`progressive` dans son entrée de `WAYS`) ; le Progressif commun ne change pas pour elle.
- Des conditions qui dépendent d'un réactif (nucléophile, solvant, électrophile) s'écrivent à partir du même `x` que le produit (`conditions(x)` dans `WAYS`), jamais en dur dans `fr.js` : sinon le texte affiché et le produit calculé divergent.
- Une flèche courbe de mécanisme référence des électrons (doublet, liaison, atome), jamais des coordonnées ; une flèche de montage, la pièce ou le texte qu'elle touche, et un point seulement dans le vide. Ses points de contrôle sont relatifs à ses ancres : c'est ce qui la fait suivre les molécules et les montages.
- Chaque modification passe par `commit()` dans `editor.js`, qui enregistre l'état pour annuler.
- Une opération sur une sélection (cadre, déplacer, effacer) vaut pour tous les objets à coordonnées : atomes, textes, flèches de réaction, pièces, bouts libres des flèches de montage (`idsInRect`, `moveObjects`, `extract`, `paste` dans `model.js`, et `deleteHit` et la sélection gardée dans `editor.js`).
- Une action au clavier a aussi un bouton (panneau, petite fenêtre ou menu) : un étudiant sur tablette n'a ni Ctrl, ni Suppr, ni chiffres.
- Chaque chose à sa place : ce que l'outil va dessiner se choisit dans la petite fenêtre à côté de l'outil ; ce qui est sélectionné se règle dans le panneau ; sans sélection, le panneau explique l'outil ; la barre du bas ne sert qu'aux messages.
- Un exercice où l'on dessine repère les dessins de l'étudiant par leur place (la case, la lettre la plus proche), jamais par les identifiants des atomes : ils changent dès qu'un dessin est refait.
- Une action qui touche une partie de l'exercice (une lettre, une étape) dit si elle fixe le résultat de la question ; par défaut, seule l'action sur tout l'exercice le fixe.
- Un tracé calculé (pièce penchée, coudée) garde son calcul en commentaire à côté, pour qu'on puisse le refaire.

## Pièges

- Modifier les fichiers avec les outils Edit et Write : PowerShell 5 lit l'UTF-8 comme de l'ANSI et casse les accents ; `node -e` ou un heredoc imbriqué cassent les `${…}`, les guillemets et les fins de ligne CRLF, et le fichier peut rester à moitié modifié.
- Avant d'ajouter, de changer ou de retirer quelque chose, chercher tous ses usages dans le dépôt : les appels d'une fonction (`openExercise` servait aussi aux liens de série) ; les restes d'un élément retiré (texte de `fr.js`, constante, règle CSS) ; les sortes d'exercice nommées en dur (`'naming'`, `'mechanism'` dans `editor.js` et `edges.mjs`) ; les textes choisis par famille (`familyOf(`) ; les aides qui nomment les jonctions (« rodage »).
- Ce qu'on ajoute à une flèche (texte, dessin) se vérifie aussi au style Réactifs, qui efface les conditions de la solution pour faire son dessin donné : un ajout oublié y souffle la réponse.
- Le dessin est gardé dans `localStorage` : après avoir changé `sample.js` ou `templates.js`, rouvrir le modèle par le menu Modèles pour le voir.
- Les tests de rendu comparent des fragments de SVG arrondis au centième : changer une taille de police casse leurs valeurs attendues.
- Un attribut `data-*` écouté par un parent ne se réutilise pas ailleurs : un clic dans la petite fenêtre d'options remonte jusqu'à la barre d'outils, qui réagit à tout `data-tool` (d'où `data-for` sur la fenêtre).
