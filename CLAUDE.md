# Doublet libre

Éditeur web libre (MIT) pour dessiner des mécanismes de chimie organique, pensé d'abord pour les étudiants. Site statique sans build ni dépendance.

Less is more. You see elegance in simplicity. You favour concise, clean solutions over those that are complex and comprehensive for risk of over-engineering. Upon work completion, take pause to critically review your work: if complexity has crept in, address the issue and suggest a small change to our workflow to help avoid this in the future.

Langue : on échange en français ; le code, les identifiants et les commentaires sont en anglais. Tout texte affiché à l'utilisateur vit dans `src/i18n/fr.js`.

## Commandes

- Tests : `node --test` ; un seul fichier : `node --test tests/render.test.js`
- Types : `npx -y -p typescript@5.6.3 tsc -p jsconfig.json` (aussi lancé par la CI)
- Aperçu : `node scripts/serve.mjs` puis http://localhost:8765 (configuration `doublet` dans `.claude/launch.json`)
- Image d'un document : `node scripts/snapshot.mjs doc.json out.png` (Edge ou Chrome sans fenêtre)
- Image d'une marque à l'écran, avant de la coder : un petit script dans le dossier temporaire qui importe `figure` et `mockup` de `scripts/mockup.mjs` (le rendu et la feuille de style de l'app, en clair et en sombre, chaque variante avec son titre et sa phrase ; mode d'emploi en tête du fichier)
- Bords de l'écran : `node scripts/edges.mjs` (Edge ou Chrome sans fenêtre, sort en erreur s'il trouve un problème)
- Séries comparées à `main` : `node scripts/compare-main.mjs` (une copie fraîche de `origin/main`, champ par champ, environ 5 min) ; un seul générateur : `node scripts/compare-main.mjs naming` (ou `mechanism`, `synthesis`). Sort en erreur si une série plante.
- Statistiques des générateurs (ce qui revient, ce qui manque, la complexité des molécules) : `node scripts/stats.mjs stats.json` (environ 12 min ; un seul : `node scripts/stats.mjs stats.json naming`), JSON lu par la revue du 2026-12-01 (https://claude.ai/artifact/QoxPef2WZBanCQg7AWwD8B)
- Réservoirs de substrats des mécanismes : `node scripts/pools.mjs` (environ 10 s), à relancer après chaque changement d'une recette qu'ils tirent ; `tests/pools.test.js` échoue sinon

## Façon de travailler

- Partir de `SPEC.md`. Une fonctionnalité qui n'y est pas se propose d'abord, avant d'être codée.
- Un document de l'enseignant (tableau d'examen, consigne) l'emporte sur le manuel : le recopier dans `SPEC.md` dès qu'il arrive, puis comparer le code case par case avant d'y toucher.
- Avant d'ajouter une fonction, chercher si elle existe déjà ailleurs dans l'interface ; si oui, le problème est de la rendre trouvable.
- Une phase à la fois. Écrire d'abord le test qui échoue, puis le code qui le fait passer.
- Une nouvelle vérification (dans `edges.mjs` ou ailleurs) se voit d'abord échouer : casser exprès ce qu'elle doit attraper, puis remettre. Une vérification qui ne trouve jamais rien ne prouve rien.
- Une règle ne se retire pas parce que les tests passent sans elle : chercher d'abord un cas d'une autre famille qu'elle couvre.
- Un test de rendu reprend le dessin exact du signalement (mêmes atomes, mêmes doublets), pas un exemple voisin : un voisin peut passer avec ou sans le correctif.
- Avant d'écrire une vérification pour un seul cas, chercher un test qui parcourt déjà tous les niveaux (`mechanism-exercise.test.js`) et l'y greffer : elle couvre alors toutes les réactions, et ne régénère pas les séries.
- Une tâche est finie quand `node --test` passe, et que le rendu a été vu dans le navigateur si l'affichage a changé. Montrer la commande lancée et sa sortie.
- Vérification visuelle : rejouer un scénario de vrais événements de pointeur et de clavier dans l'app, puis juger le SVG obtenu. Les tests ne voient pas le CSS, et les captures du navigateur intégré ne sont pas fiables quand la fenêtre est réduite. Viser un élément par sa position calculée (`getScreenCTM` pour le dessin, `getBoundingClientRect` pour l'interface), pas lue sur une capture, et la recalculer juste avant chaque clic : un message affiché dans le panneau déplace les boutons.
- Dans un scénario, chaque bouton se fait défiler jusqu'à être visible avant le clic, comme le fait `edges.mjs` : un panneau plus long que l'écran cache ses derniers boutons sous le bord.
- Dans un scénario, un appui qui ne fait rien là où un étudiant appuierait (le milieu d'une liaison) est un bogue à signaler, pas un clic à déplacer.
- Dans un scénario, chaque dessin commence au milieu de sa place (case, lettre), là où l'étudiant appuie en premier.
- Dans un scénario, retrouver ce qu'on vient de dessiner par les identifiants ajoutés (avant et après le geste), jamais par un filtre de position : il attrape aussi le dessin donné.
- Une aide (`fr.js`) qui décrit un geste se vérifie par un scénario dans l'app, pour chaque sorte de source qu'elle nomme : « d'un doublet ou d'une liaison vers le milieu de deux atomes » s'essaie depuis un doublet et depuis une liaison.
- Une fenêtre, un menu ou une barre se vérifient aux bords avec `node scripts/edges.mjs` : il ouvre chaque outil et chaque menu du haut sur six tailles d'écran (ordinateur, tablette, téléphone, debout et couchés) et signale ce qui sort de l'écran, cache son bouton ou devient inaccessible, une aide de la barre du bas qui dépasse sa ligne (une aide plus longue se raccourcit), et un champ du panneau écrasé quand on sélectionne chaque sorte d'objet.
- Une nouvelle pièce de verrerie se montre d'abord en image (`snapshot.mjs` : chaque pièce seule, puis dans un montage) ; la PR suit l'accord sur le dessin.
- Une nouvelle marque à l'écran (une couleur, un contour, un symbole) se montre aussi d'abord en image, avant d'être codée : `scripts/mockup.mjs`, sur le dessin exact du signalement, l'existant à côté des variantes.
- Une couleur nommée par l'enseignant (« noir ») se code sans maquette, avec le jeton du thème qui lui correspond (`--ink`), jamais une valeur en dur : le noir pur disparaît en mode sombre.
- Une règle de dessin cite sa source IUPAC dans le test ou le commentaire (GR-x : recommandations de 2008, ST-x : stéréo 2006).
- Une famille qui réutilise une règle existante relit son message dans le test, avec un exemple de la nouvelle famille.
- Un nouveau mécanisme se construit d'abord à la main dans un test, d'après la figure du manuel, avant d'écrire son générateur.
- Un mécanisme construit à la main nomme chacune de ses espèces dans son test (`label`) : juste contre lui-même, un dessin faux passe sa propre correction.
- Une PR qui touche un générateur (`src/*/generate.js`, `src/mechanism/reactions.js`) le fait tourner sur les graines 1 à 40 de chaque réaction (niveau Progressif) ou de chaque niveau de nomenclature, pas seulement sur les premières que prennent les tests, et montre qu'aucune ne plante : une graine qui plante ne se voit que si un lien tombe dessus.
- Un changement de texte affiché dans un dessin se compare à `main` champ par champ, pas par empreinte : la longueur d'une flèche suit son texte.
- Une règle générale dans `series` ou `hide` (ce qu'un style cache ou donne) se compare aux séries de `main` avant d'être gardée : une règle pensée pour une famille en touche souvent une autre.
- Une comparaison à `main` se fait contre une copie fraîche, prise juste avant, comme le fait `scripts/compare-main.mjs`, jamais contre une copie gardée d'une tâche précédente : celle du dossier temporaire était restée à la PR #193, six PR plus tôt.
- Un changement du moteur des synthèses dit combien de séries de voies et de cartes il change : un lien déjà donné à des étudiants mène alors à d'autres numéros.
- Un nouveau générateur se lit avant de se valider : imprimer deux ou trois séries et les relire en chimiste. Les tests ne voient pas une réaction juste selon la règle mais absurde (un cyclohexyne, une chloration à 53 % prise pour une étape de synthèse).
- Une recette élargie montre en image (`snapshot.mjs`) la correction d'un substrat de chaque forme nouvelle (cycle de 4, deux méthyles sur un carbone, éthyle) : les tests ne voyaient pas la demi-flèche qui passait par-dessus le cycle de l'éthylcyclobutane.
- Une fréquence (combien de séries montrent un substrat) se mesure sur des graines différentes : les styles d'une même graine tirent les mêmes substrats, si bien que les 200 séries d'une réaction dans `stats.mjs` ne valent que 40 tirages, où le hasard seul mène un substrat de 46 % à 55 %.
- Un texte de chimie affiché à l'étudiant (conditions, classe de produit) se tire de ce que le générateur produit, en imprimant ses séries, jamais d'une liste écrite de mémoire : une maquette avait écrit la sulfonation « SO₃, H₂SO₄ » au lieu du « H₂SO₄ + H₂SO₄ » de l'enseignant.
- Le résultat attendu d'un test sur des données (une recherche, un tirage) s'écrit après avoir imprimé ce qu'elles donnent vraiment et l'avoir relu, jamais deviné : « alcyne oxydation » trouvait aussi, à juste titre, l'hydroboration-oxydation des alcynes.
- Un style qui exerce un choix (le produit majoritaire, les conditions, le substrat) a un test du générateur qui vérifie que chaque numéro de ce style offre bien ce choix : un numéro sans choix (un alcane à un seul produit) ne se voit sinon qu'en parcourant la série.
- Ce qu'on ajoute à une flèche (texte, dessin) se vérifie aussi au style Réactifs, qui efface les conditions de la solution pour faire son dessin donné : un ajout oublié y souffle la réponse.
- Une action qui touche une partie de l'exercice (une lettre, une étape) dit si elle fixe le résultat de la question ; par défaut, seule l'action sur tout l'exercice le fixe.
- Un tracé calculé (pièce penchée, coudée) garde son calcul en commentaire à côté, pour qu'on puisse le refaire.
- Travailler sur une branche, puis ouvrir une PR vers `main`. Messages de commit courts, en français.
- Partir de `main` seulement après avoir vu la PR précédente fusionnée (`gh pr view N --json state` doit dire `MERGED`). Ne pas l'enchaîner avec `&&` : `gh pr view` réussit aussi quand la PR est encore ouverte.
- Après avoir ouvert la PR, activer sa fusion automatique (squash) : GitHub la fusionne seulement quand le test `test` est vert. Si un test échoue, corriger plutôt que fusionner.
- Un plan accepté s'enchaîne : dès que la PR d'une étape est fusionnée, passer à l'étape suivante sans attendre un nouveau feu vert.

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

## Pièges

- Sous Windows, modifier les fichiers avec les outils Edit et Write, jamais avec PowerShell : PowerShell 5 lit l'UTF-8 comme de l'ANSI et casse les accents.
- Un remplacement sur plusieurs lignes se fait avec l'outil Edit, jamais par `node -e` ni par un heredoc imbriqué : les `${…}`, les apostrophes et les guillemets s'y cassent, et le fichier peut rester à moitié modifié.

- Le dessin est gardé dans `localStorage` : après avoir changé `sample.js` ou `templates.js`, rouvrir le modèle par le menu Modèles pour le voir.
- Les tests de rendu comparent des fragments de SVG arrondis au centième : changer une taille de police casse leurs valeurs attendues.
- Retirer un élément d'interface, c'est aussi retirer ses restes : chercher son identifiant dans tout le dépôt (texte dans `fr.js`, constante, règle CSS).
- Un attribut `data-*` écouté par un parent ne se réutilise pas ailleurs : un clic dans la petite fenêtre d'options remonte jusqu'à la barre d'outils, qui réagit à tout `data-tool` (d'où `data-for` sur la fenêtre).
- Une nouvelle sorte de jonction dans `apparatus.js` : chercher dans `fr.js` les aides qui nomment les jonctions (« rodage ») ; un bécher ou un trépied n'en a pas.
- Une nouvelle famille de réactions : chercher `familyOf(` dans tout `src` ; chaque texte choisi par famille doit la connaître (la consigne disait « cet alcène » devant un alcool).
- Une nouvelle sorte d'exercice : chercher dans `editor.js` et `edges.mjs` les sortes nommées en dur (`'naming'`, `'mechanism'`) ; le menu du haut n'en ouvrait que deux.
- Avant de changer ce que fait une fonction, chercher tous ses appels : `openExercise` servait aussi aux liens de série, qui auraient ouvert le catalogue avec le menu.
