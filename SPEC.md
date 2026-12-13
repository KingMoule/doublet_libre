# SPEC — Doublet libre

Éditeur web gratuit pour dessiner des mécanismes de chimie organique, pensé d'abord pour les étudiants depuis l'abandon de ChemSketch gratuit (2026).
Proposition complète, avec la recherche sur ChemDraw, ChemSketch, Kekule.js et l'IUPAC : https://claude.ai/artifact/YERTS84ftfKtSyN5jv4F6S

## Décisions

| Sujet | Décision |
|---|---|
| Public | Étudiants d'abord |
| Vérifications pédagogiques | Dans la première version, en avertissements non bloquants |
| Remise des travaux | Image collée dans Word ou Google Docs (PNG et SVG ré-éditable) |
| Licence | MIT, dépôt public |
| Appareils | Tablette et ordinateur : la plupart des étudiants font les exercices sur tablette (surtout iPad), une part non négligeable sur ordinateur ; cibles tactiles de 44 px |
| Langue | Français ; tous les textes dans `src/i18n/fr.js` |
| Réglage d'un outil | Petite fenêtre verticale à côté de l'outil (simple, double, triple, coin plein ou haché pour l'outil Liaison, élément de l'outil Atome, taille de l'outil Cycle, groupe de l'outil Groupe, doublet ou électron seul, charge +1 ou −1, δ+ ou δ−, flèche courbe à 2 ou 1 électron, type de flèche de réaction) ; l'icône montre le choix. Maj + clic donne l'autre choix des outils à deux choix |
| Interface | Ce que l'outil va dessiner se choisit dans la petite fenêtre à côté de l'outil ; ce qui est sélectionné se règle dans le panneau ; sans sélection, le panneau explique l'outil ; la barre du bas ne sert qu'aux messages. Barre du haut : sélecteur Mécanisme \| Montage \| Exercice ▾ (menu : Nomenclature, Mécanismes), annuler, Modèles, Fichier, et Copier l'image en bouton principal. Sur un téléphone, le sélecteur montre les noms sans icônes. Maquettes : https://claude.ai/artifact/8dfrzyt2TVefRm6GXTwstX |
| Montages de laboratoire | Mode « Montage » séparé (sélecteur Mécanisme \| Montage dans la barre du haut) avec ses outils par famille de verrerie, Texte et Flèche (voir Ce que l'app dessine) ; même document que le mécanisme. Pièces aimantées aux rodages ; un montage assemblé se déplace d'un bloc. Une famille garde son icône (une pièce haute serait illisible en 22 pixels) |
| Exercices de nomenclature | Troisième choix du sélecteur (Mécanisme \| Montage \| Exercice) ; molécules générées, nommées selon le manuel du cours ; voir la section « Exercices de nomenclature » |
| Exercices de mécanisme | Le bouton Exercice ouvre un menu : Nomenclature, Mécanismes. Un numéro est un mécanisme complet dont des parties sont cachées ; la série se choisit dans un catalogue, une réaction et son style ou une série mélangée ; voir la section « Exercices de mécanisme » |
| Technique | Site statique sans build ni dépendance ; JavaScript en modules avec JSDoc `// @ts-check` ; tests `node --test` |

## Ce que l'app dessine

- **Formule topologique** : carbones implicites, angles de 120°, longueur constante, hétéroatomes avec leurs H (OH, NH₂, HO– inversé). Un carbone se marque C s'il a deux liaisons identiques en ligne (O=C=O) ou s'il est dans une molécule d'une seule liaison (H₂C=O) (GR-2.1.2). L'outil Atome a aussi **R**, un groupe quelconque, sans H (RO–OR).
- **Doublets libres** accrochés à l'atome, en deux points au-dessus, en dessous, à gauche ou à droite du symbole.
- **Charges formelles** « + », « − », « 2+ » en exposant en haut à droite, sans cercle ; **δ+ / δ−** accrochés à l'atome : l'outil δ pose le signe choisi, et un clic sur le même signe l'enlève.
- **Grille hexagonale** au fond, de côté égal à la liaison : un atome, une liaison, une chaîne ou un cycle posés sur le fond s'y accrochent, et le zigzag suit ses arêtes. Glisser reste libre (pas de 15°).
- **Flèches courbes** : source = doublet, liaison ou électron seul ; cible = atome, liaison ou liaison en formation ; pleine (2 e⁻) ou demi-flèche (1 e⁻) ; elles suivent les molécules. Une liaison en formation se vise dans le vide, au milieu de ses deux atomes ou là où sa flèche se dessine (à 24 près, la plus proche), depuis l'atome d'un doublet ou d'un électron seul, ou depuis l'un ou l'autre atome d'une liaison, vers un atome du même côté de la même flèche de réaction : deux demi-flèches s'y rejoignent, comme dans une réaction radicalaire (manuel, ch. 6). Deux préférences, quand une telle liaison est proche :
  - depuis une liaison, un atome qui porte un électron seul passe d'abord : l'électron d'une liaison va rejoindre celui d'un radical (signalé par l'enseignant le 2026-12-01 : la demi-flèche de Br–Br, lâchée sur la pointe de celle de C•, s'accrochait au Br lointain et à un autre carbone du cycle) ;
  - dans une étape radicalaire (depuis un électron seul, ou d'une liaison vers un radical), un H dessiné passe d'abord : il est là pour être arraché (signalé par l'enseignant le 2026-12-01 : dans R• + H–Br, le Br du CH₂Br du radical au milieu de C• et H, les deux demi-flèches lâchées sous le +, à 21 de la pointe de C–H, s'accrochaient au Br de HBr).

  Quand quelque chose est dessiné à ce milieu (le + entre deux molécules, un autre atome), elles se rejoignent sur la médiatrice des deux atomes, au plus près, du côté du haut d'abord : à 30 de tout autre atome, 20 d'un texte, 10 d'une liaison ; leur arc bombe de ce côté et ne traverse pas ce qu'il contourne, dans la correction aussi (signalé par l'enseignant le 2026-11-30 : la flèche arrivait sur le + ou sur le Br et faisait croire à une liaison avec lui ; vu le 2026-12-01 : dans la correction de l'éthylcyclobutane + Br₂, le point passé sous le cycle, la demi-flèche du radical passait par-dessus). Pendant le tracé, la ligne va là où la flèche finira dès qu'une liaison en formation est visée, et ses deux atomes prennent le halo de la sélection : une mauvaise accroche se voit avant de lâcher (choisi par l'enseignant le 2026-12-01, sur image, parmi les halos seuls, les halos et un pointillé entre les atomes, ou rien). Avec l'outil Flèche courbe, une flèche déjà tracée ne bloque pas un appui : il part de la liaison, du doublet ou de l'atome qu'elle couvre (et y arrive), même au doigt, où sa zone fait 22 px.
- **Copier-coller** : Ctrl+C copie la sélection (toute la molécule pour un atome ou une liaison, avec ses doublets, charges et flèches courbes internes) ; Ctrl+V colle une copie décalée d'une liaison, sur la grille, déjà sélectionnée. Sans sélection, Ctrl+C copie l'image.
- **Nettoyer une molécule** (demandé par l'enseignant le 2026-12-04, comme dans ChemDraw) : une molécule entière encadrée, et rien d'autre, se redessine d'un bouton Nettoyer du panneau, en mode libre comme dans un exercice où l'on dessine (choisi le même jour). Dans un exercice où l'on dessine des molécules (celui qui commence sur l'outil Chaîne, pas Flèches, Réactifs ni Voie), le bouton est toujours là, à côté de Copier et Coller dans une voie, grisé tant qu'aucune molécule entière n'est encadrée, avec la phrase qui dit le geste : sinon l'étudiant ne le découvre jamais (choisi par l'enseignant le 2026-12-04). Chaque liaison à 40 ; 120° autour d'un atome (GR-3.2.1), 180° à travers un atome sp (ST-2.1) ; quatre liaisons comme les dessinent les exercices de nomenclature, la chaîne à 120° et deux branches à 60° entre ses liaisons ; chaque cycle régulier, tourné comme un cycle seul (GR-3.4.2, GR-3.4.3), un cycle accolé sur la liaison commune, un spiro sur l'atome commun. Chaque voisin va à la place régulière la plus proche de celle où il était dessiné : une branche vers le haut reste en haut, un Z reste Z, un coin garde sa main ; une chaîne dessinée droite, à 30° près, zigzague au lieu de s'enrouler. La molécule garde son centre ; ses doublets et ses charges tournés à la main reprennent leur place. Un cycle ponté (norbornane) ne se nettoie pas : un message le dit, rien ne bouge. Annuler le défait d'un coup.
- **Nommer une molécule** (demandé par l'enseignant le 2026-12-04) : en mode libre seulement, une molécule entière encadrée reçoit son nom d'un bouton Nommer, à côté de Nettoyer ; en exercice, il donnerait la réponse. Le nom vient du nommeur des exercices (le manuel, section 2.5, et les fonctions de l'annexe C qu'il connaît) ; il se pose sous la molécule, une liaison sous son atome le plus bas, en texte ordinaire déjà sélectionné, à déplacer ou effacer (choisi le même jour). Sans nom, la barre du bas dit pourquoi, et rien ne s'ajoute : un atome à plus de 8 électrons (« Corrigez d'abord le dessin »), un ion ou un radical (un nitro dessiné avec ses charges n'en est pas un), une molécule hors du cours (un acide, deux cycles accolés), ou que le manuel ne tranche pas (une chaîne et un cycle de six). Pas de règles IUPAC au-delà du cours pour l'instant (choix de l'enseignant).
- **Texte** libre (« + », légende) : taille réglable dans le panneau avec − et +, par pas de 2 points.
- **Flèche de montage** (outil Flèche du mode Montage) : la flèche courbe des mécanismes, toujours pleine, à l'encre de la verrerie (noire ; claire en mode sombre ; demandé par l'enseignant le 2026-12-02), mais qui part et arrive n'importe où, pour pointer une pièce et la nommer (demandé par l'enseignant le 2026-12-02). Chaque bout colle à ce qu'il touche (choisi le même jour) : à une pièce, au point visé dans le repère de la pièce, si bien qu'il suit le montage déplacé ou tourné ; à un texte, au bord de sa boîte ; ailleurs, au point du dessin. Ce point libre bouge avec la flèche : glissée, elle déplace ses bouts libres, et un cadre qui les entoure la prend dans la sélection (déplacer, effacer, copier-coller). Effacer la pièce ou le texte efface la flèche. Sélectionnée, elle se courbe avec les mêmes poignées carrées.
- **Flèche de réaction** distincte : → ⇌ ↔ ⇒ et pas de réaction, choisi avant de tracer et changeable ensuite dans le panneau ; conditions au-dessus et en dessous, liées à la flèche ; H2O devient H₂O.

## Règles de dessin (IUPAC 2008 « GR », stéréo 2006 « ST »)

- Automatique : zigzag à 120° (GR-3.2.1) ; carbone sans étiquette dès qu'il est lié (GR-2.1.2) ; HO– quand la liaison part à droite (GR-2.1.6) ; charge en haut à droite (GR-5.1) ; doublets sur les axes du symbole (GR-5.2) ; double liaison décalée vers le côté substitué, centrée pour un C=O de cétone (GR-1.10) ; bout étroit du coin sur le centre stéréogène (ST-0.3).
- Avertissement (`src/checks.js`) : octet dépassé, C ou N à cinq liaisons compris (S, P, Si et I exemptés, GR-8.2) ; flèche probablement inversée (part d'un atome +, arrive sur un atome −) ; charge non conservée de part et d'autre d'une flèche de réaction ; ↔ entre structures au squelette σ différent ; charges formelles et partielles sur une même molécule (GR-5.6). Une flèche ne peut pas partir d'un H ou d'un H⁺ : l'outil n'accepte que des électrons comme départ.
- Style : conditions tout au-dessus ou réparties ; doublet en trait (non IUPAC) en option.

## Format de fichier

JSON `.doublet.json` : objets à plat reliés par identifiants (`atoms`, `bonds`, `marks`, `curvedArrows`, `reactionArrows`, `texts`, `apparatus`). Une pièce de verrerie garde sa sorte, sa position et son angle ; un fichier sans `apparatus` (avant les montages) s'ouvre sans pièce. Une flèche courbe de mécanisme référence des électrons (`{mark}`, `{bond}`, `{atom}`, `{between}`), jamais des coordonnées ; une flèche de montage, la pièce (`{piece, at}`, `at` dans le repère de la pièce) ou le texte (`{text}`) qu'elle touche, et un point du dessin (`{point}`) seulement là où elle ne touche rien. Voir les types JSDoc de `src/model.js`.

## Exercices de nomenclature

Le mode Exercice montre une molécule à nommer ou un nom à dessiner. Les molécules sont générées selon le niveau choisi : une famille de la section 2.5 du manuel du cours, ou un mélange. Une série compte dix ou vingt-cinq molécules (section « Dix ou vingt-cinq questions » des mécanismes), avec le score à la fin. Son lien (niveau et graine) se partage pour un devoir. Le dessin enregistré de l'étudiant n'est pas touché.

**Règles suivies** : celles du manuel (Girouard, Marrano et Lapierre, *Chimie organique*, 3e éd., chapitre 2, section 2.5), même là où l'IUPAC 2013 a changé. La chaîne principale porte d'abord le plus de liaisons multiples, puis elle est la plus longue ; un cycle plus court que la plus longue chaîne devient un substituant ; on écrit « phényloxy ». Un test cite la section du manuel et la règle IUPAC 2013 (P-x), avec l'écart s'il y en a un.

**Nommeur** (`src/naming/namer.js`, pur) : il suit l'ordre du manuel.
1. Fonction prioritaire (figure 2.21) : aldéhyde > cétone > alcool > alcène = alcyne > alkyles, aryles, halogènes, alkoxy et nitro, tous de même rang.
2. Chaîne principale : celle qui porte la fonction prioritaire, puis le plus de liaisons multiples, puis la plus longue, puis le plus de ramifications.
3. Numérotation : les plus petits indices à la fonction prioritaire, puis aux liaisons multiples (à l'alcène en cas d'égalité), puis aux substituants comparés au premier point de différence, puis au substituant cité en premier selon l'ordre alphabétique.

Ces critères sont des listes ordonnées : une famille y ajoute des entrées et du vocabulaire, pas un nouveau chemin dans le code. Le nommeur rend le nom en morceaux (préfixes, chaîne, insaturations, suffixe). L'orthographe française (élision, « a » d'euphonie, indices omis) vit dans une seule fonction, le vocabulaire dans `fr.js`. S'il reste deux noms possibles après tous les critères, le manuel ne tranche pas : le générateur rejette la molécule.

**Correction**
- Un dessin se compare sur le graphe (atomes liés, ordre des liaisons), jamais sur les coordonnées. Les H, les doublets et les coins sont ignorés ; les deux formes de Kekulé du benzène et les deux écritures du nitro se valent. Un dessin faux est nommé par l'app : « Votre dessin : 2-méthylhexane ».
- Un nom se compare au nom attendu et aux autres noms acceptés : o-, m-, p- ; « oxyde de … et de … » ; noms familiers retenus par le manuel (toluène, phénol…, éthylène, allène, acétylène). Majuscules, apostrophes, tirets et espaces sont normalisés.
- Comptent, avec une remarque : un nom sans accents ; un nom juste mal ponctué (« 2-3-diméthylpentane » : la remarque rappelle les virgules entre les chiffres et les traits d'union entre chiffres et lettres, manuel 2.5.1) ; une voyelle de liaison oubliée ou en trop (« oct-1-èn-3,4-dione », « hex-2,4-diène », « pentandial » : la remarque rappelle le e qui tombe ou reste et le « a » devant diène, manuel 2.5.4 et 2.5.8) ; le nom systématique d'un benzène là où le manuel attend le nom familier (« 1-bromo-3-méthylbenzène » pour « 3-bromotoluène »).
- Ne compte pas : un nom familier que l'IUPAC ne retient pas (acétone, alcool isopropylique, éther diéthylique). La remarque donne le nom systématique.
- Un nom faux se compare aux noms qu'on obtient en brisant une règle à la fois (autre chaîne, numérotation inverse, somme des indices, ordre alphabétique…) : la remarque nomme la règle.
- Les annotations de l'étudiant (ci-dessous) se jugent en remarque, seulement s'il a surligné quelque chose. La chaîne surlignée se juge d'abord, puis sa numérotation, seulement si la chaîne est bonne. Une annotation fausse donne le nom auquel elle mène et la règle qu'elle brise : « Avec la chaîne surlignée, le nom serait … », « Numérotée depuis votre 1, la chaîne donnerait … ». Une chaîne équivalente par symétrie, ou une numérotation qui donne le même nom, est juste. Le verdict ne change pas : un nom ou un dessin juste devient « Compté bon, avec une remarque », un faux reste faux. Un dessin faux n'a pas de remarque de chaîne.
  - La règle d'une chaîne suit l'ordre du nommeur : un cycle pour une chaîne, moins de fonctions prioritaires, moins de liaisons multiples, moins de carbones, moins de ramifications. Une chaîne que le nommeur ne sait pas nommer (elle laisse une ramification insaturée) donne sa règle sans nom. Un nom familier numéroté ailleurs qu'à son groupe (toluène) a sa règle propre. Une partie surlignée qui se ramifie, ou en deux morceaux, a sa remarque.
- La solution montre le dessin avec la chaîne principale surlignée et numérotée, avec les mêmes marques que l'étudiant, et les étapes du nom.

**Disposition** (choisie sur deux essais le 2026-11-30) :
- Pas de colonne à droite : la zone de dessin prend tout l'écran, et le panneau y flotte, sans fond ni bloc à lui, centré juste sous la molécule (ou sous le nom à dessiner). Il la suit quand la vue bouge, et la vue cadre la molécule dans la place qu'il laisse au-dessus de lui. Seuls ses champs et ses boutons prennent un appui : ailleurs, on dessine. Précisé par l'utilisateur après la phase 41, qui avait mis le panneau dans un bloc à part, sous le dessin.
- Le panneau donne, dans l'ordre :
  1. la consigne ;
  2. le champ du nom et Vérifier (à nommer), ou Vérifier et Effacer le dessin (à dessiner) ;
  3. le retour ;
  4. Solution et Suivant ;
  5. la progression ;
  6. la carte de choix de la série (ci-dessous).
- Sur téléphone, rien ne change : le panneau y est déjà sous le dessin. Un écran de moins de 600 px de haut (portable bas, téléphone couché) garde le panneau à droite, dans le même ordre : par-dessus, il couvrirait la place pour dessiner (`edges.mjs`).
- Un nom à dessiner est écrit au milieu de la zone de dessin, à la taille d'un titre, et l'étudiant construit la molécule au-dessus. C'est un texte ordinaire du dessin : on peut le déplacer ou le gommer. Effacer le dessin le remet. La vue cadre le nom et, au-dessus, la place de la molécule attendue, comme un mécanisme cadre la place de ce qui reste à dessiner.

**Choisir la série** : le catalogue des mécanismes (section « Choisir la série » des mécanismes), adapté à onze niveaux, d'après la maquette du 2026-12-01 (https://claude.ai/artifact/Jc4xbAc9gQVQ4Vd62dv4Xp). Le menu Niveau disparaît.
- **La carte de choix**, au bas du panneau :
  - la section et la famille (« Nomenclature · 2.5.1 », « Alcanes »), sans glyphe : la famille est le nom ;
  - la pastille du sens, qui ouvre le catalogue sur le sens ;
  - « Changer », qui ouvre le catalogue sur la série en cours ;
  - après « Commencer », la ligne « ‹ Revenir à : Alcools (2.5.8) », jusqu'à la première vérification, comme pour les mécanismes.
  
  Elle tient sur une ligne, comme le menu qu'elle remplace : le zoom reste libre en dessous. Sur téléphone, elle passe à la ligne.
- **Le catalogue** est la même feuille que pour les mécanismes, sans recherche ni puces de familles : onze cartes tiennent sur un écran.
  - Une carte par niveau, dans l'ordre du cours : la section, la famille, une molécule dessinée par l'app et son nom. La molécule vient du générateur (série 1 du niveau), choisie simple : de 5 à 8 carbones et un indice dans le nom ; celle du Mélange porte deux familles (une insaturation et un suffixe). Elles sont toutes à la même échelle et prennent l'encre de la page (mode sombre).
  - Le Mélange vient en dernier, comme dans le cours, sur deux colonnes, et il dit « Plusieurs familles à la fois · figure 2.21 ». La grille a quatre colonnes au plus, pour finir pleine sur 2, 3 ou 4 colonnes.
  - « En cours » est écrit sur la série en cours.
  - Le détail, à droite (en bas sur une tablette debout) : la section, la famille, le sens sous « Ce que vous pratiquez », le nombre de questions (10 ou 25), puis « Commencer la série », ou « Continuer la série » quand rien ne change (ce bouton ferme seulement).
  - Comme pour les mécanismes : le menu Exercice l'ouvre d'abord, rien ne se lance en choisissant, le focus va à la carte en cours à l'ouverture, les cibles font 44 px.
- **Le sens**, retenu par l'enseignant le 2026-12-01, en boutons radio (en pastilles sur une tablette debout, avec leur nom court) :

  | Sens | Nom court | Phrase |
  |---|---|---|
  | Nommer et dessiner (Recommandé) | Nommer + dessiner | Une molécule à nommer, puis un nom à dessiner, à tour de rôle. |
  | Nommer seulement | Nommer | Des molécules dessinées : écrivez leur nom. |
  | Dessiner seulement | Dessiner | Des noms : dessinez chaque molécule au-dessus de son nom. |

  Une même graine donne les mêmes molécules dans les trois sens. Le lien d'aujourd'hui garde l'alternance (`#exercice-alkanes-15`), et un sens seul s'ajoute au niveau (`#exercice-alkanes-name-15`, `#exercice-alkanes-draw-15`) : les liens déjà donnés mènent aux mêmes séries.

**Annotations**, deux outils, seulement dans les exercices de nomenclature :
- **Surligneur** (U) : toucher une liaison la surligne d'un trait jaune translucide, derrière elle ; la retoucher l'efface.
- **Numérotation** (N) : toucher un bout de la partie surlignée la numérote 1, 2, 3… depuis ce bout. Toucher l'autre bout inverse ; sur un cycle, retoucher le 1 change de sens. Une partie surlignée qui se ramifie ne se numérote pas, et la barre du bas dit pourquoi.
- Les numéros sont écrits comme ceux de la solution, petits et noirs, dans le plus grand angle libre autour de leur carbone. Deux numéros qui se rencontreraient (une chaîne pliée en U) prennent chacun un autre angle.
- À nommer, les outils sont Sélection, Surligneur et Numérotation : la molécule donnée ne change pas, seules ses marques. À dessiner, ce sont les outils de dessin, plus ces deux-là.
- Les marques font partie du dessin : elles s'annulent (Ctrl+Z), se copient et s'enregistrent avec lui.

**Générateur** (`src/naming/generate.js`) : la molécule se dessine pendant qu'elle pousse (zigzag à 120°, droite autour d'une triple liaison, cycles réguliers). Une branche qui en chevauche une autre est abandonnée.

**Contenu** : les molécules sont générées ; aucun exercice n'est recopié du manuel. Les tests décrivent leurs molécules en SMILES (un sous-ensemble lu par `src/naming/graph.js`, qui servira aussi à l'import SMILES de la phase 9).

**Niveaux**, un par famille du manuel, livrés dans cet ordre :

| Niveau | Le générateur tire | Règles propres | Erreurs reconnues |
|---|---|---|---|
| Alcanes (2.5.1) | Chaîne de 4 à 10 C, 1 à 4 ramifications : méthyle à butyle, isopropyle, isobutyle, sec-butyle, tert-butyle | Préfixes multiplicatifs ; ordre alphabétique sans di-, sec- ni tert-, mais avec iso- | Chaîne pas la plus longue ; numérotation inverse ; somme des indices ; ordre alphabétique ; di- compté |
| Cycloalcanes (2.5.2) | Cycle de 3 à 8 C avec 1 à 3 ramifications, ou cycloalkyle sur une chaîne plus longue | Cyclo- ; un seul substituant sans indice ; cycle plus court que la chaîne = cycloalkyle | Numérotation du cycle ; cycle et chaîne inversés ; « 1-méthylcyclohexane » |
| Halogénés (2.5.3) | F, Cl, Br, I sur ces squelettes ; environ une molécule sur quatre a un halogène sur un carbone tertiaire (choisi par l'enseignant le 2026-12-01) | Fluoro, chloro, bromo, iodo, au rang des alkyles | Halogène numéroté en priorité ; ordre alphabétique |
| Alcènes (2.5.4) | 1 à 3 doubles liaisons dans la chaîne ou un cycle | -ène, indice du premier carbone ; « a » devant un multiplicatif ; pas d'indice en C2-C3 ni pour un cycloalcène simple ; 1-2 dans un cycle | Numérotation pour les substituants ; deux indices (« pent-1,2-ène ») ; cycle numéroté 1-6 |
| Alcynes (2.5.5) | 1 ou 2 triples liaisons, seules ou avec des doubles | Le plus de liaisons multiples, même dans une chaîne plus courte ; -én-…-yne ; l'alcène d'abord à égalité ; « a » seulement si l'alcène est multiplié ; -ène-…-diyne | Chaîne la plus longue sans toutes les liaisons multiples ; alcyne d'abord à égalité |
| Benzéniques (2.5.6) | Benzène avec 1 à 3 groupes : alkyles, halogènes, nitro, et ceux qui donnent un nom familier (CH₃ d'abord ; OH, NH₂, OCH₃, CHO, COOH, COCH₃, CN avec leur fonction, 2.5.7 à 2.5.10) ; phényle ou benzyle sur une chaîne | Le groupe du nom familier prend l'indice 1 ; entre deux, la priorité (figure 2.21) ; répété, on revient à benzène ; o-, m-, p- acceptés | Nom familier mal choisi ; indice 1 au mauvais groupe ; numérotation |
| Éthers (2.5.7) | 1 ou 2 alkoxy (méthoxy à hexyloxy, phényloxy, benzyloxy) sur une chaîne ou un cycle | La plus longue chaîne de carbones est la chaîne principale ; alkoxy jusqu'à 4 C, alkyloxy au-delà ; « oxyde de … et de … » accepté pour un éther simple | O compté dans la chaîne ; chaîne principale du côté court ; « méthyloxy », « pentoxy » |
| Alcools (2.5.8) | 1 à 3 OH sur des carbones sp³, avec ou sans liaisons multiples ; environ une molécule sur quatre a un OH sur un carbone tertiaire (choisi par l'enseignant le 2026-12-01) | -ol avant les liaisons multiples ; élision (« hex-4-én-3-ol ») et « e » rendu devant un multiplicatif (« heptane-2,5-diol ») ; méthanol, éthanol et cycle simple sans indice ; hydroxy- en substituant | Indice donné à l'alcène ; « heptol » |
| Aldéhydes (2.5.9) | 1 ou 2 CHO en bout de chaîne, ou CHO sur un cycle | -al sans indice ; -dial ; -carbaldéhyde sur un cycle ; hydroxy- et oxo- en substituants | « butan-1-al » ; numérotation par l'autre bout ; alcool en suffixe ; « cyclohexanal » |
| Cétones (2.5.10) | 1 ou 2 C=O dans la chaîne ou un cycle ; acétophénone | -one, -dione ; sans indice quand le C=O n'a qu'une place (propanone, butanone : avec l'indice, le nom compte aussi) ou seul sur un cycle ; oxo- sous un aldéhyde | Numérotation ; alcool en suffixe ; « cyclohexan-1-one » ; acétone |
| Mélange | Plusieurs familles à la fois : les dix recettes à tour de rôle, dans un ordre tiré de la graine, chacune retirée jusqu'à donner une molécule ; une série de 10 a chaque recette une fois, une série de 25 chacune 2 ou 3 fois (choix de l'enseignant, 2026-12-01 : avec une famille tirée à chaque essai, les éthers et les cycloalcanes, plus souvent refusés, n'étaient que 69 et 79 sur 1 000). La recette des cétones donne parfois un oxo-aldéhyde : c'est le Mélange même | Priorités de la figure 2.21 | Celles des familles |

**Hors programme** : la stéréo (E/Z, R/S : chapitre 3) ; les ramifications complexes entre parenthèses (rubriques Enrichissement) ; les ramifications insaturées (vinyle, allyle, éthynyle) ; les éthers cycliques ; les fonctions de l'annexe C en ligne (acides, esters, amides, amines, nitriles, halogénures d'acide, thiols), sauf comme noms familiers du benzène (aniline, acide benzoïque, benzonitrile). Le nommeur connaît pourtant les amines primaires, les thiols et les nitriles, une de ces fonctions seule, pour nommer les produits du chapitre 9 (phase 22).

## Exercices de mécanisme

Le menu Exercice ouvre aussi Mécanismes : des mécanismes à compléter, sur les alcènes, sans réarrangement (chapitre 7 du manuel) :
- **Addition de HX** (HCl, HBr, HI), en deux étapes par le carbocation (figure 7.6) ;
- **Hydratation acide** (H₂O, H₂SO₄), en trois étapes (figure 7.14) : alcène + H₃O⁺ → carbocation + H₂O → ion oxonium + H₂O (le solvant, une base) ⇌ alcool + H₃O⁺ régénéré.
- **Addition de X₂** (Br₂, Cl₂ ; CH₂Cl₂), en trois étapes, comme la figure 7.23 (et 7.24) :
  - alcène + X–X, polarisé par induction → le carbocation, X sur le carbone qui porte le plus de H, + sur l'autre (entre crochets dans la figure : il ne respecte pas l'octet), + X⁻ ; deux flèches, π vers le X le plus proche et X–X vers l'autre ;
  - dans la même molécule, un doublet de ce X ferme le pont sur C⁺ → l'ion bromonium ou chloronium (un cycle de trois, X⁺) ;
  - X⁻ ouvre le pont sur le carbone le plus substitué → dihalogénure vicinal (addition anti).
- **Hydrobromation radicalaire** (HBr, ROOR, hν ou Δ), en demi-flèches sur trois lignes titrées comme la figure 7.12 :
  - Amorçage : RO–OR → 2 RO•, avec son coefficient ;
  - Propagation, étape 1 : RO• + H–Br → RO–H + Br• ;
  - Propagation, étape 2, sur une seule ligne : alcène + Br• → le radical le plus substitué + H–Br → produit anti-Markovnikov + Br•.
  
  Chaque liaison nouvelle reçoit deux demi-flèches, une de chaque côté. Une espèce dessinée deux fois au lieu de son coefficient a son retour. Les messages disent l'étape par son titre (« Propagation, étape 2 : … »).

Les **alcanes** (chapitre 6) ont un mécanisme à compléter, sous leur propre en-tête, le premier du menu Réaction : l'**halogénation radicalaire**, Cl₂ et Br₂ un numéro sur deux, « 2-méthylpropane + Cl₂ (hν ou Δ) ». Un X remplace un H ; des H sont équivalents s'ils mènent au même produit (p. 292). Le produit majoritaire (`substitution`, `src/mechanism/reactions.js`) :
- en chloration, chaque sorte de H compte : son nombre × la vitesse de formation de son radical, 1,0 (primaire), 3,8 (secondaire) ou 5,0 (tertiaire) (tableau 6.3, exemple 6.2) ; 2-méthylpropane → 64 % de 1-chloro-2-méthylpropane (figure 6.14) ;
- en bromation, le produit du radical le plus stable seul, peu importe le nombre de H (figure 6.15, 99 %) ;
- un alcane est écarté quand le manuel ne trancherait pas : deux parts égales en chloration (hexane), deux produits de radicaux de la classe la plus stable en bromation (pentane).

Le mécanisme va vers le produit majoritaire, sur trois lignes titrées comme les figures 6.9 et 6.10 ; la terminaison est dite dans la solution, pas demandée (plusieurs combinaisons de radicaux sont justes) :
- Amorçage : X–X, hν ou Δ, → 2 X• ;
- Propagation, étape 1 : l'alcane, le H qui part dessiné sur son carbone (figure 6.13), + X• → le radical + H–X ;
- Propagation, étape 2 : le radical + X–X → le produit, X à la place du H, + X•.

Aux styles Flèches, Structures et Complet, ce H et le radical qui ouvre la troisième ligne montrent le carbone choisi : le majoritaire se trouve au style Produit, auquel son Progressif donne quatre numéros sur dix (2 Flèches, 2 Structures, 2 Complet, 4 Produit), toujours sur un alcane qui donne plusieurs produits (pas le cyclohexane), et où H–X à côté du produit est accepté sans être exigé (figure 6.4). Un produit minoritaire a son retour, avec son pourcentage en chloration ; la solution donne le calcul de l'exemple 6.2 et la part de chaque produit. Les alcanes viennent d'une petite recette du générateur de nomenclature, hors de ses niveaux : une chaîne de 3 à 6 carbones et jusqu'à 2 méthyles, ou un cycle de 5 ou 6 et jusqu'à 1 méthyle. En chloration, un alcane dont un produit ne se nomme pas sans parenthèses est remplacé : la solution les nomme tous.

Les réactions dont le cours ne demande pas le mécanisme se font en **réaction globale**. Le manuel écrit leurs conditions sur la flèche :
- **hydroboration-oxydation**, « 1) BH₃ 2) H₂O₂, OH⁻ », anti-Markovnikov (figure 7.15) ;
- **hydrogénation catalytique**, « H₂, Pt » (figure 7.19) ;
- **oxydation douce**, « KMnO₄, H₂O, OH⁻ », qui donne un diol vicinal (figure 7.26) ;
- **ozonolyse réductrice**, « 1) O₃ 2) Zn, H₃O⁺ » (figure 7.30) ;
- **oxydation forte**, « KMnO₄ conc., H₃O⁺, Δ » (écrit comme l'aide-mémoire de l'enseignant, et comme l'oxydation forte des alcools : une seule étape au menu des voies, 2026-11-30), ou ozonolyse oxydante « 1) O₃ 2) H₂O₂, H₃O⁺ » : les acides, et CO₂ et H₂O pour un CH₂ (figures 7.28 et 7.30) ; pas sur l'éthène.

Les **alcynes** ont un mécanisme à compléter. HX et Br₂ y viennent à 1 ou 2 équivalents, un numéro sur deux, que le titre écrit comme le manuel : « propyne + HBr (1 éq.) » (figure 7.34, exercice 7.33). Avec 1 éq., seule la première addition se fait, sur une ligne sans titre.
- **Addition de HX** (figure 7.35), sur deux lignes titrées « Première addition » et « Deuxième addition ». Chacune s'écrit comme HX sur un alcène : π vers le H (sur le carbone qui porte le plus de H), H–X vers X, X⁻ vers C⁺.
  - Première addition : l'alcyne, le carbocation vinylique (son C⁺ reste droit), l'halogénure vinylique.
  - Deuxième addition : le carbocation sur le carbone qui porte déjà X (stabilisé par résonance), le dihalogénure géminal.
- **Addition de Br₂** (CH₂Cl₂), sur deux lignes titrées de même. Le manuel dit seulement que le mécanisme est celui des alcènes, fait deux fois (p. 346) ; le cours précise que l'ion ponté ne se forme qu'à la première addition :
  - Première addition, comme X₂ sur un alcène : π vers le Br le plus proche et Br–Br vers l'autre → le carbocation vinylique, Br sur le carbone qui porte le plus de H, + Br⁻ ; un doublet de ce Br ferme le pont → l'ion ponté ; Br⁻ l'ouvre sur le carbone le plus substitué → le dibromoalcène, ses deux Br de part et d'autre (anti). À 1 éq., ce dibromoalcène est corrigé trans et nommé (E) : un Br l'emporte sur un C.
  - Deuxième addition : les deux Br déjà liés encombrent la double liaison, pas de second pont : π vers le Br le plus proche, qui se lie au carbone qui porte le plus de H, Br–Br vers l'autre → le carbocation classique + Br⁻ → le tétrabromure.
  - Cl₂ est laissé de côté : il passe par un carbocation dès la première addition (p. 346).
- **Hydratation** (H₂O, H₂SO₄, HgSO₄ ; figure 7.36 a), sur deux lignes titrées « Hydratation » et « Tautomérie ». Le manuel ne donne que la réaction globale ; le cours dessine le mécanisme sans Hg²⁺ :
  - Hydratation, comme pour un alcène (figure 7.14) : alcyne + H₃O⁺ → le carbocation vinylique (le H sur le carbone qui porte le plus de H) + H₂O → l'ion oxonium + H₂O (la base) ⇌ l'énol + H₃O⁺ ;
  - Tautomérie, dans la même molécule : le doublet π prend le H du OH, qui se lie à l'autre carbone de la double liaison, et la liaison O–H forme le C=O → la cétone (Markovnikov ; l'éthanal pour l'éthyne). Deux flèches ont leur message : le doublet π vers le H (rôle `enol`) et la liaison O–H vers la liaison C–O (rôle `carbonyl`).
  - Un énol laissé comme produit a son retour : il se réarrange en cétone.
  - L'énol est dessiné deux fois. Aux styles Structures et Complet, celui qui ouvre la ligne Tautomérie est aussi à dessiner : donné, il soufflerait le produit de la ligne 1. Le titre de la ligne reste.
- **Élongation de chaîne par l'ion acétylure** (figure 7.39, p. 351), sur un alcyne qui porte un H sur la triple liaison, une ligne par opération des conditions :
  - Ion acétylure, « 1) NaNH₂, NH₃(l) » : NH₂⁻ arrache le H, dessiné dans l'axe de la triple liaison ; la liaison C–H se rompt vers le carbone → l'ion acétylure + NH₃. Na⁺ n'est pas dessiné.
  - **Par un halogénure** (« 2) bromoéthane »… ; méthyle, éthyle ou propyle) : la substitution nucléophile, le doublet de l'ion vers le carbone lié à l'halogène, la liaison C–X vers X → l'alcyne allongé + X⁻.
  - **Par un aldéhyde ou une cétone** (méthanal, éthanal ou propanone) : l'addition au C=O, le doublet de l'ion vers le carbone du C=O, le doublet π vers O → l'ion alcoolate ; puis « 3) H₃O⁺ », la protonation → l'alcool + H₂O.
  - Deux réactions du menu ; la table du résultat net ne choisit pas le second réactif, elle ne leur donne donc pas de produit (`extend`).
  - Le produit a 10 carbones au plus : un alcyne de 8 carbones prend un réactif d'un ou deux carbones (méthyle ou éthyle, méthanal ou éthanal), au lieu d'être écarté (phase 55).
  - Le doublet d'un atome dont la seule liaison est triple se dessine dans l'axe de cette liaison (R–C≡C:⁻, R–C≡N:), que l'atome soit étiqueté ou non.

Et pour les **alcynes** (section 7.6), sous leur propre en-tête du menu Réaction :
- **hydrogénation**, « H₂ (excès), Pt », jusqu'à l'alcane (figure 7.37 a) ;
- **hydrogénation partielle**, « H₂, catalyseur de Lindlar » : l'alcène cis, addition syn (figure 7.37 b) ;
- **réduction par le sodium**, « Na(s), NH₃(l) » : l'alcène trans, addition anti (figure 7.37 c). Dessiné à 120°, chaque groupe tourné d'un bloc autour de son carbone. Sa géométrie est corrigée, et son nom porte (Z) ou (E), donnés par la règle de la réaction sans règles CIP (un R l'emporte sur un H). En Réactifs, chacune de ces deux réductions est un leurre pour l'autre : deux produits ne valent le même que s'ils ont la même géométrie ;
- **hydroboration-oxydation**, l'énol anti-Markovnikov puis son aldéhyde (figure 7.36 b) ;
- **oxydation**, « KMnO₄ conc., H₃O⁺, Δ » (l'aide-mémoire de l'enseignant) ou « 1) O₃ 2) H₂O », les acides de R–C≡C–R (figure 7.38).

Un alcyne vient d'une petite recette (`src/mechanism/alkynes.js`) : une chaîne de 2 à 7 carbones, une triple liaison, au plus deux méthyles ou éthyles, jamais sur un carbone de la triple liaison ; 8 carbones au plus. Il est dessiné deux fois avec les mêmes atomes : droit à la triple liaison (ses carbones sp) pour l'alcyne, en zigzag pour ses produits. Le style Réactifs attend qu'une famille ait quatre réactions au moins. Ses leurres sont des réactions de la même famille qui ne donnent pas ce produit, y compris celles que la table laisse indécises (deux produits) ; un tel choix reçoit « Ces conditions ne donneraient pas ce produit ».

Un acide se nomme d'après l'aldéhyde de mêmes carbones : -al devient -oïque, -carbaldéhyde -carboxylique (acide propanoïque, acide butanedioïque).

Les **composés halogénés** (chapitre 9) viennent sous leur propre en-tête du menu Réaction, après les alcynes.

**Hors de portée** :
- les composés fluorés (p. 407) ;
- les substrats allyliques et benzyliques (figure 9.13) ;
- ceux dont le carbocation se réarrangerait (Complément d'info).

Na⁺ n'est pas dessiné (p. 407). La stéréo n'est pas demandée : la solution dit l'inversion de la SN2 (figure 9.9) et la racémisation de la SN1 (figure 9.12).

**Substitution nucléophile d'ordre 2** (figure 9.8)
- Une étape : le doublet du nucléophile va vers le carbone lié à X (rôle `sn2`), et la liaison C–X vers X.
- Substrats : un composé méthylique ou primaire ; X = Cl, Br ou I. Sur un secondaire, le tableau du cours (Compétition SN/E) donne l'E2 majoritaire et la SN2 minoritaire : l'exercice ne le propose pas.
- Nucléophiles, avec leurs conditions comme le titre les écrit : le réactif, puis son solvant polaire aprotique, seul écrit sur la flèche (le nucléophile y est dessiné, sans Na⁺) :
  - « NaOH (DMSO) » → l'alcool ;
  - « CH₃ONa (DMF) » ou « CH₃CH₂ONa (DMF) » → l'éther ;
  - « NaI (acétone) » → l'iodoalcane, sur un chlorure ou un bromure ;
  - « NaCN (DMSO) » → le nitrile ;
  - « NaSH (DMF) » → le thiol ;
  - « NH₃ (excès) », en deux étapes (exemples 9.1 et 9.2) : l'ion alkylammonium + X⁻, puis NH₃ le déprotone → l'amine + NH₄⁺. Sur un composé méthylique ou primaire seulement (« préférablement primaires », tableau 12.7), et hors de la Voie : le tableau du cours (Compétition SN/E) ne le nomme pas.

**Substitution nucléophile d'ordre 1** (figure 9.11)
- Trois étapes :
  - R–X → R⁺ + X⁻ (étape lente) ;
  - le solvant attaque R⁺ → l'ion oxonium (rapide) ;
  - le solvant, comme base, le déprotone → l'alcool ou l'éther, et l'acide conjugué du solvant (rapide).
- Conditions : « H₂O », « CH₃OH » ou « CH₃CH₂OH » (solvolyse).
- Substrats : un tertiaire ou un secondaire.

**Dessin des substitutions**
- Le composé halogéné est tourné autour de son carbone, la liaison C–X vers la droite. En SN2, le nucléophile, à gauche, attaque du côté opposé à X (figure 9.8). Un substrat dont un autre atome dépasse X à droite est écarté : les flèches le traverseraient.
- X⁻ reste dessiné jusqu'aux produits ; après son étape, il est facultatif.
- Au style Produit, X⁻ et l'acide conjugué du solvant sont facultatifs à côté du produit.

**Élimination d'ordre 2** (figure 9.17)
- Une étape, trois flèches : le doublet de la base vers un H d'un carbone β, la liaison C–H vers la liaison C–C (elle devient π), la liaison C–X vers X → l'alcène + l'acide conjugué de la base + X⁻.
- Conditions, comme le titre les écrit, ce qui suit la base écrit sur la flèche : « NaOH (DMSO, Δ) » ou « CH₃CH₂ONa (DMF, Δ) », un solvant polaire aprotique chauffé comme dans le tableau du cours (Compétition SN/E), là où la figure 9.17 écrit l'éthanol.
- Substrats : un primaire, un secondaire ou un tertiaire qui a un H β ; un primaire chauffé fait une E2, comme le dit le tableau du cours (Compétition SN/E), là où la figure 9.27 montre une SN2 à 25 °C.

**Élimination d'ordre 1** (figure 9.23)
- Deux étapes :
  - R–X → R⁺ + X⁻ (lente) ;
  - le solvant arrache un H β → l'alcène + l'acide conjugué du solvant (rapide).
- Conditions : « H₂O (Δ) » ou « CH₃OH (Δ) ».
- Substrats : ceux de la SN1.

**Le produit d'une élimination** (`elimination`, `src/mechanism/reactions.js`)
- C'est l'alcène le plus substitué, celui qui a le moins de H sur les carbones de la C=C (règle de Zaïtsev, figure 9.17).
- Quand il a deux isomères, c'est l'isomère E (figure 9.21 : moins d'interactions gauches). Les règles CIP sur ses substituants le décident, et le nom l'écrit : (E)-pent-2-ène.
- Un substrat est écarté quand deux alcènes différents sont aussi substitués.
- La base est toujours peu encombrée. La règle de Hofmann (figure 9.18) est dite dans la solution, pas demandée.

Le H dessiné sur le substrat est celui qui part vers ce produit. Comme pour l'halogénation radicalaire, le choix se travaille donc au style Produit :
- le Progressif de l'E2 et de l'E1 lui donne quatre numéros sur dix (2 Flèches, 2 Structures, 2 Complet, 4 Produit) ;
- c'est toujours un substrat qui donne deux alcènes, ou E et Z.

Ont leur retour : un alcène minoritaire (Zaïtsev), l'isomère Z, et un H arraché ailleurs que sur un carbone β (figure 9.14).

**Substitution ou élimination ?** (exercice 9.8, d'après le tableau du cours)
- Un numéro donne un composé halogéné et ses conditions. L'étudiant choisit SN2, SN1, E2 ou E1 parmi quatre boutons, puis dessine le produit majoritaire.
- Vérifier corrige d'abord le choix, puis le produit ; le numéro est juste quand les deux le sont. Un mauvais choix reçoit la case du tableau ; la voie minoritaire de la case est dite minoritaire.
- La voie suit le tableau que les étudiants ont à l'examen, « Tableau 1. Compétition SN/E », la voie majoritaire en gras ; il l'emporte sur le tableau 9.11 du manuel (choix de l'enseignant, 2026-11-29) :

  | | Nucléophile faible + solvant polaire protique | Nucléophile fort concentré + solvant polaire aprotique | Nucléophile fort concentré + chauffage + solvant polaire aprotique |
  |---|---|---|---|
  | RX 1° | aucune réaction | **SN2** / E2 | **E2** |
  | RX 2° | **SN1** / E1 | SN2 / **E2** | **E2** |
  | RX 3° | **SN1** / E1 | **E2** | **E2** |

- Les conditions s'écrivent comme les colonnes : le solvant protique seul (« H₂O », « CH₃OH ») ; le nucléophile fort et son solvant aprotique (« NaOH (DMSO) », « NaI (acétone) »), avec Δ quand il y a chauffage. La flèche du dessin ne porte rien : les conditions sont dans le titre.
- Les numéros tournent sur les quatre cas qui ont une voie majoritaire : SN2 (1° ou méthylique), SN1, E2 sans chauffage (2° ou 3°), E2 chauffée. L'E1 n'est jamais majoritaire : son bouton reste, jamais juste. Le tableau ne distingue pas un nucléophile peu basique (I⁻, HS⁻, CN⁻) : sur un 2°, il n'apparaît donc pas dans la Voie.

**En réaction globale**
- **Déshydrohalogénation double**, « NaNH₂ (excès), NH₃(l) » : un dihalogénure vicinal ou géminal → l'alcyne (figure 9.29, exercice 9.30).
- **Réactifs de Grignard**, « 1) Mg, Et₂O anhydre 2) … », puis « 3) H₂O, H₃O⁺ » (tableau 9.12 ; le manuel écrit (CH₃CH₂)₂O, mais les étudiants de l'enseignant sont habitués à Et₂O, 2026-11-30) :
  - avec H₂O, l'alcane (figure 9.35) ;
  - avec le méthanal, un aldéhyde ou une cétone, l'alcool primaire, secondaire ou tertiaire ;
  - avec l'oxirane, l'alcool allongé de deux carbones ;
  - avec CO₂, l'acide ;
  - avec un ester (éthanoate de méthyle, propanoate de méthyle), l'alcool tertiaire qui porte deux fois le R du réactif.
  - L'oxirane et les deux esters se dessinent au lieu de se nommer (choix de l'enseignant, 2026-11-30 : ses étudiants les connaissent par leurs dessins) : la molécule au-dessus de la flèche, aux 3/4 de sa taille, et dessous « 1) Mg, Et₂O anhydre / 3) H₂O, H₃O⁺ », comme dans une voie ; sur une flèche de casse-tête verticale, le dessin à sa gauche. Au style Réactifs, le dessin part avec les conditions ; le bouton le montre en petit à la place du nom. Les textes des conditions, eux, gardent le nom : ils identifient l'étape et le choix. Le méthanal, l'éthanal, la propanone et CO₂ restent nommés.

Ces deux réactions ont les styles Produit et Réactifs, sans Substrat : plusieurs substrats y donnent le même produit (un géminal et un vicinal ; Cl, Br ou I).
- En Réactifs, les leurres sont les autres réactions de la famille qui ont des conditions à écrire (les quatre voies, la déshydrohalogénation double, le Grignard), pas la Voie.
- L'électrophile du Grignard change d'un numéro à l'autre : il est écrit dans les conditions, et la correction de ses Réactifs le prend en compte.
- Un leurre prend aussi son propre nucléophile, solvant ou électrophile, qui change d'un numéro à l'autre (« NaI, acétone », « CH₃OH, Δ ») : son retour nomme ce qu'il donnerait (« Avec ces conditions, on obtiendrait : pentan-2-ol »).
- Un géminal qui pourrait perdre ses H de deux côtés donne l'alcyne interne (2,2-dibromobutane → but-2-yne, exercice 9.30 b) ; quand les deux côtés donnent deux alcynes internes différents, il est écarté.

**Le nommeur** apprend les nitriles, les thiols et les amines (annexe C, en ligne), pour ces produits seulement : aucun niveau de nomenclature ne s'ajoute.

**Les composés halogénés** viennent d'une petite recette du générateur de nomenclature, hors de ses niveaux :
- une chaîne de 1 à 6 carbones, ou un cycle de 5 ou 6 ;
- jusqu'à deux méthyles ;
- un X (Cl, Br ou I) ;
- 8 carbones au plus.

### Alcools (chapitre 10)

Le chapitre 10, « Alcools et phénols », section 10.3 : ROH + HX, la déshydratation et l'oxydation. Une famille de plus, en-tête « Alcools » du menu Réaction, après les composés halogénés. Choix de l'enseignant (2026-11-29) : quatre entrées de mécanisme, comme les composés halogénés, et deux réactions globales, comme les oxydations des alcènes.

Le tableau que les étudiants ont à l'examen, « Tableau Compétition SN/E des Alcools », l'emporte sur le manuel (reçu de l'enseignant le 2026-12-12) ; la voie majoritaire en gras :

| | H₂SO₄ dilué + chauffage | H₂SO₄ concentré + chauffage | HX | HCl + ZnCl₂ + chauffage |
|---|---|---|---|---|
| ROH 1° | aucune réaction | **E2** / SN2 | aucune réaction avec HCl ; **SN2** avec HBr et HI | **SN2** |
| ROH 2° | **SN1** / E1 | **E1** / SN1 | **SN1** | **SN1** |
| ROH 3° | **E1** / SN1 | **E1** | **SN1** | **SN1** |

Les exercices suivent la colonne du concentré, HX et HCl + ZnCl₂ sur un 1° (phase 62). Les autres cases, H₂SO₄ dilué et HCl + ZnCl₂ sur un 2° ou un 3°, viennent avec l'exercice « Substitution ou élimination ? » des alcools (phase 63, choisi par l'enseignant le 2026-12-12), proposé ici avant d'être codé ; d'ici là, une voie de synthèse ne les offre pas.

L'OH est un mauvais groupe partant (10.3.1) : un acide le protone d'abord en ion alkyloxonium (ROH₂⁺), dont l'eau part.

**SN1 des alcools** (figure 10.8) :
- Substrats : un alcool secondaire ou tertiaire dont le carbocation ne se réarrange pas.
- Réactifs : HCl, HBr ou HI, qui changent d'un numéro à l'autre.
- Trois étapes, de H₃O⁺, que HX a donné dans l'eau (« ce sont les ions X⁻ et H₃O⁺ qui sont présents ») :
  - un doublet de l'O vers un H de H₃O⁺, et la liaison O–H vers O (étape rapide) → l'ion alkyloxonium, ses deux H dessinés, + H₂O ;
  - la liaison C–O vers O (étape lente) → le carbocation + H₂O + X⁻ ;
  - un doublet de X⁻ vers C⁺ (étape rapide) → R–X + H₂O, que l'on peut omettre.
- La figure 10.8 commence par une ligne de plus, HCl + H₂O → Cl⁻ + H₃O⁺ : comme pour l'hydratation des alcènes, l'exercice part de H₃O⁺.
- Produit : l'alcool + H–X → R–X + H₂O, H₂O facultatif.

**SN2 des alcools** (figure 10.9) :
- Substrats : un alcool primaire ou le méthanol.
- Avec HBr ou HI, deux étapes : la protonation, puis X⁻ attaque le carbone pendant que la liaison C–O part vers O → R–X + H₂O.
- Avec HCl, il faut ZnCl₂ (test de Lucas), en deux étapes comme la figure 10.9 : un doublet de l'O vers Zn → le complexe, O⁺ et son H, Zn⁻ et ses deux Cl, + Cl⁻ ; puis Cl⁻ attaque le carbone pendant que C–O part vers O → R–Cl + [Zn(OH)Cl₂]⁻. La figure commence par HCl + H₂O → Cl⁻ + H₃O⁺ et finit par la régénération de ZnCl₂ ([Zn(OH)Cl₂]⁻ + H₃O⁺ → ZnCl₂ + 2 H₂O) : l'exercice part de ZnCl₂ et dit la régénération dans la solution.
- Les réactifs tournent : HBr, HI, « HCl, ZnCl₂ (Δ) », chauffé comme le tableau de l'enseignant l'écrit. Au style Produit, ZnCl₂ s'écrit sur la flèche, Δ dessous.
- Zn est un élément de l'app (valence 2 ; Zn⁻ fait trois liaisons) et un bouton de l'outil Atome, pour dessiner le complexe aux styles Structures et Complet.

**E1 des alcools** (figure 10.13) :
- Substrats : ceux de la SN1, avec un H β.
- Conditions : « H₂SO₄ conc. (Δ) », la colonne du concentré du tableau de l'enseignant, qui donne l'E1 sur un 2° comme sur un 3° (choisi par l'enseignant le 2026-12-12) ; la figure 10.13 écrit H₂SO₄ dilué, qui donne la SN1 sur un 2° d'après le tableau. Au style Produit, « H₂SO₄ conc. » sur la flèche et Δ dessous. Le mécanisme reste celui de la figure 10.13, H₃O⁺ dessiné (choisi le même jour).
- Trois étapes : la protonation par H₃O⁺ ; le départ de l'eau (étape lente) ; H₂O arrache un H β et la liaison C–H devient π → l'alcène + H₃O⁺, l'acide régénéré.
- Règle de Zaïtsev, isomère E, comme l'E1 des composés halogénés ; la solution nomme les alcènes minoritaires. Son Progressif : 2 Flèches, 2 Structures, 2 Complet, 4 Produit.

**E2 des alcools** (figure 10.14) :
- Substrats : un alcool primaire avec un H β.
- Conditions : « H₂SO₄ conc. (Δ) », comme la figure 10.14 et le tableau de l'enseignant. Les mêmes que l'E1 : c'est la classe de l'alcool qui décide, comme dans la colonne du concentré.
- Deux étapes : un doublet de l'O vers le H de H₂SO₄, dessiné en entier → H₂O (la base, devant l'ion, près du H β) + l'ion alkyloxonium + HSO₄⁻ ; puis H₂O arrache le H β, la liaison C–H devient π et la liaison C–O part vers O → l'alcène + H₃O⁺.
- La solution dit l'éther symétrique, produit secondaire (figure 10.15), sans le dessiner.
- Un primaire n'a qu'un carbone β, et son =CH₂ n'a ni E ni Z : il n'y a rien à choisir au style Produit, que l'E2 des alcools n'a donc pas. Son Progressif : 3 Flèches, 3 Structures, 4 Complet.

**Oxydation douce et oxydation forte** (figures 10.17 à 10.20), en réactions globales :
- douce, « PCC, CH₂Cl₂ » ou « CH₃SOCH₃, ClCOCOCl » sur la flèche et « Et₃N, CH₂Cl₂, −60 °C » dessous (Swern, comme la figure 10.20 et le résumé p. 491) : un alcool primaire donne l'aldéhyde, un secondaire la cétone ;
- forte, « CrO₃, H₂SO₄, acétone » (réactif de Jones), « KMnO₄ conc., H₃O⁺, Δ » ou « K₂Cr₂O₇, H₂SO₄, H₂O » : un primaire donne l'acide, un secondaire la cétone ;
- un tertiaire ne s'oxyde pas : aucun H sur le carbone de l'OH. Le méthanol, ni primaire ni secondaire, est écarté.
- L'oxydant change d'un numéro à l'autre. Styles Produit, Réactifs et Substrat (un seul alcool donne chaque produit). Au style Produit, un numéro sur trois au plus vient d'un secondaire (la même cétone quel que soit l'oxydant) ; les autres sont des primaires, où l'oxydant décide entre l'aldéhyde et l'acide.
- Au style Réactifs, les leurres sont l'autre oxydation et les conditions des mécanismes des alcools (HX, « HCl, ZnCl₂, Δ », « H₂SO₄ conc., Δ ») ; chacun dit ce qu'il donnerait. Des conditions écrites pareil sont un seul bouton, celui de la réaction qui agit sur cet alcool : « H₂SO₄ conc., Δ » est l'E2 d'un primaire et l'E1 d'un secondaire. La consigne nomme ce dont l'étudiant part : « cet alcool », comme « cet alcène » ou « ce composé halogéné ».

**Retours et solution** : les rôles du chapitre 9 servent aussi ; leurs messages nomment l'eau qui part au lieu de l'halogène, et le carbone lié à l'oxygène. Rôles nouveaux : la protonation de l'OH par H₃O⁺ ou H₂SO₄, et la flèche de l'O vers Zn. La solution dit les étapes, puis la racémisation (SN1), l'inversion de Walden et le test de Lucas (SN2), la règle de Zaïtsev (E1), l'éther symétrique formé à côté (E2, figure 10.15).

**Les alcools** viennent d'une petite recette du générateur de nomenclature, hors de ses niveaux : une chaîne de 1 à 6 carbones ou un cycle de 5 ou 6, jusqu'à deux méthyles, un OH.

**Hors de portée** : SOCl₂, PBr₃ et PI₃ (10.3.3) ; la formation des ions alcoolate (10.2.2) ; les phénols (10.4, qui reposent sur le chapitre 8) ; les réarrangements de carbocation (Complément d'info) ; la stéréo, dite dans la solution seulement.

### Composés aromatiques (chapitre 8)

Le chapitre 8, section 8.3 : la substitution électrophile aromatique (SE+) sur le benzène. Seulement en exercices de mécanisme, ni en voie de synthèse ni en casse-tête (choix de l'enseignant, 2026-11-30).

**Documents de l'enseignant** (reçus le 2026-11-30 ; ils l'emportent sur le manuel, CLAUDE.md).

« Schéma benzène », que les étudiants ont à l'examen : le benzène au centre, des flèches sans mécanisme.

| Réaction | Conditions | Produit |
|---|---|---|
| Halogénation | X₂ + FeX₃ ou AlX₃ | le benzène qui porte X |
| Nitration | HNO₃ + H₂SO₄ | –NO₂ |
| Sulfonation | H₂SO₄ + H₂SO₄ | –SO₃H |
| Acylation | R–CO–X + AlX₃ | –CO–R |
| Alkylation | R–X + AlX₃ | –R |
| Hydrogénation | 3 H₂ + Ni de Raney ; ou 3 H₂ + Pd/C ou Ni ou Pt, forte pression, Δ | le cyclohexane |

Diapositives du cours « Chapitre 8 », tableau « Types de SE+ » (diapo 5) :

| Type | Réactifs | Électrophile (E⁺) | Base (Z⁻) |
|---|---|---|---|
| Halogénation | X₂ + FeX₃ ou AlX₃ | X⁺, avec un dessin du complexe X–X⁺–FeX₃⁻ | FeX₄⁻ ou AlX₄⁻ |
| Nitration | HNO₃ + H₂SO₄ | NO₂⁺ | H₂O, et non HSO₄⁻ |
| Sulfonation | H₂SO₄ + H₂SO₄ | HSO₃⁺ | H₂O, et non HSO₄⁻ |
| Acylation | R–CO–X + AlX₃ | R–C⁺=O | AlX₄⁻ |
| Alkylation | R–X + AlX₃ | R⁺ | AlX₄⁻ |

Les autres diapos :
- Le mécanisme général (diapo 3) :
  - étape 1 : E–B + catalyseur → E⁺ + B⁻ ;
  - étape 2 : le benzène attaque E⁺ → l'ion benzénium, dessiné sous une seule forme (C⁺ voisin du carbone qui porte E et H) ; B⁻ arrache le H, la liaison C–H va vers C⁺ → le produit + B–H.
- Diapos 7 à 11 : l'étape 1 de chaque réaction (figures 8.11 à 8.15 du manuel). Les titres écrivent « Alkylation (R⁺) » et « Acylation (R–C⁺=O) ». L'étape 2 se dessine en classe, à partir du benzène.
- La section 8.4 n'est pas à lire (« trop particulière »). Les substituants activants et désactivants et les orienteurs (8.5 à 8.7) sont au cours.

**Les exercices** (choix de l'enseignant, 2026-11-30, en cartes) :
- Cinq réactions, sur le benzène seul : ni orientation ni substituant déjà sur le cycle, ni hydrogénation (une réaction sans mécanisme). Une famille de plus, en-tête « Composés aromatiques » du menu Réaction, après les alcools.
- Styles : Progressif, Flèches, Structures, Complet et Produit, comme les autres mécanismes. Ni Réactifs ni Substrat : le substrat est toujours le benzène.
- Seulement l'étape 2 : l'électrophile est donné déjà préparé. L'étape 1 se dit dans la solution.
- Le cycle se dessine en Kekulé, ses trois doubles liaisons alternées.

**Le dessin, sur deux lignes** (comme la diapo 3 et la figure 8.10, puis le cadre « Stabilisation » du manuel) :
- Ligne 1 :
  - benzène + E → la forme 1 de l'ion benzénium (+ sur le carbone voisin de celui qui porte E et H) + la base (étape 2a, « Étape lente ») ;
  - → le produit + la base protonée, et le catalyseur régénéré (étape 2b, « Étape rapide »). La liaison C–H va vers le C⁺ (vers la liaison C–C⁺ compte aussi).
- Ligne 2 : forme 1 ↔ forme 2 ↔ forme 3. Une flèche courbe sur chaque forme sauf la dernière : la double liaison voisine du C⁺ va vers la liaison qu'elle forme avec lui, ce qui déplace le + de deux carbones. Pas d'hybride.
- La forme 1 est dessinée deux fois. Aux styles Structures et Complet, celle de la ligne 2 est aussi à dessiner : donnée, elle soufflerait l'étape 2a.
- Les formes se relient par ↔ : un → entre deux formes, ou un ↔ entre deux étapes, a son retour.

**Les cinq réactions** (E : ce que le cycle attaque ; base : ce qui arrache le H⁺) :
- **Halogénation** :
  - variantes : Br₂ + FeBr₃, Cl₂ + FeCl₃, Cl₂ + AlCl₃ (le tableau permet aussi AlBr₃, que le manuel dit coûteux et peu employé) ;
  - E : le complexe X–X⁺–FeX₃⁻ (figure 8.11 : « l'ion Br⁺ n'est pas formé ») ; deux flèches, π vers le X du bout et la liaison X–X⁺ vers X⁺ ;
  - base : FeX₄⁻ dessiné en entier, ce qui reste du complexe ; la liaison Fe–X va vers le H → H–X + FeX₃.
- **Nitration** :
  - conditions : HNO₃ + H₂SO₄ ;
  - E : NO₂⁺, O=N⁺=O ; deux flèches, π vers N et une liaison N=O vers son O ;
  - base : H₂O, et non HSO₄⁻ (le tableau) → H₃O⁺. Produit : le nitrobenzène, N⁺ et O⁻.
- **Sulfonation** :
  - conditions : H₂SO₄ + H₂SO₄ (le tableau et le schéma d'examen ; le manuel écrit SO₃, H₂SO₄) ;
  - E : HSO₃⁺, HO–S⁺(=O)₂ ; une flèche, π vers S⁺ ;
  - base : H₂O → H₃O⁺, comme le tableau. HSO₄⁻ → H₂SO₄ est accepté aussi : une seconde réponse, juste si l'étudiant la dessine (choix de l'enseignant). Produit : l'acide benzènesulfonique.
- **Alkylation de Friedel-Crafts**, figure 8.14 :
  - halogénures : le chlorométhane et le chloroéthane, attaqués dans leur complexe R–Cl⁺–AlCl₃⁻ (deux flèches, π vers le C et la liaison C–Cl⁺ vers Cl⁺ : le carbocation primaire ne se forme pas) ; le 2-chloropropane et le 2-chloro-2-méthylpropane, par leur carbocation R⁺, AlCl₄⁻ à côté ;
  - pas de primaire plus long, qui se réarrangerait (Complément d'info) ;
  - base : AlCl₄⁻ dessiné en entier ; la liaison Al–Cl va vers le H → HCl + AlCl₃.
- **Acylation de Friedel-Crafts**, figure 8.15 :
  - chlorures : d'éthanoyle et de propanoyle → l'acétophénone et la 1-phénylpropan-1-one ;
  - E : l'ion acylium sous la forme R–C⁺=O, comme le tableau et le titre de la diapo 11 ; une flèche, π vers C⁺ ; AlCl₄⁻ à côté ;
  - base : AlCl₄⁻, comme l'alkylation.

**Au style Produit** : le benzène, la flèche et ses conditions, comme le schéma d'examen :
- « Br₂ + FeBr₃ », « HNO₃ + H₂SO₄ », « H₂SO₄ + H₂SO₄ », « CH₃CH₂Cl + AlCl₃ » ;
- le chlorure d'acyle dessiné au-dessus de la flèche, aux 3/4 comme l'oxirane, « + AlCl₃ » dessous ;
- au bout, le produit, et HX ou H₂O à côté, facultatif ;
- un produit d'une autre substitution est nommé : « C'est le produit de la nitration, pas celui de l'halogénation du benzène ».

**Les séries** : le benzène est le seul substrat ; deux numéros diffèrent par leur variante, qui tourne d'un numéro à l'autre, et la nitration et la sulfonation, qui n'en ont qu'une, répètent le même dessin. Le titre écrit les conditions : « benzène + Cl₂ + FeCl₃ ».

**Éléments** : Fe et Al, comme Zn : des acides de Lewis à trois liaisons, quatre quand ils portent une charge −. Deux boutons de plus dans l'outil Atome, pour dessiner les complexes aux styles Structures et Complet. S dépasse déjà l'octet (GR-8.2) : S⁺ à cinq liaisons dans HSO₃⁺, six dans l'acide.

**La solution** dit l'étape 1 (la préparation de l'électrophile, figures 8.11 à 8.15), que l'exercice ne demande pas. Elle nomme aussi l'hybride, que l'exercice ne dessine pas.

**Aide-mémoire de l'examen** : deux schémas que l'enseignant donne aux étudiants, « Schéma Alcènes » et « Schéma Alcynes » (reçus le 2026-11-29). Ils l'emportent sur le manuel (CLAUDE.md). Sans flèches courbes, ils donnent le substrat, les conditions, les produits et quelques mots clés ; un astérisque marque certaines réactions.

| Alcènes | Conditions | Produit |
|---|---|---|
| Hydrogénation | H₂, Pd/C ou Pt ou Ni | l'alcane |
| Addition de X₂ * | X₂ | le dihalogénure vicinal, anti |
| Addition de HX * | H–X | R–X, Markovnikov |
| Hydrobromation radicalaire * | H–Br, ROOR, hν ou Δ | R–Br, anti-Markovnikov |
| Hydratation * | H₂O, H₂SO₄ | R–OH, Markovnikov |
| Hydroboration | 1. BH₃ 2. H₂O₂, OH⁻ | R–OH, anti-Markovnikov |
| Oxydation douce | KMnO₄ dilué, H₂O, OH⁻ ; ou OsO₄, H₂S | le diol syn |
| Oxydation forte | KMnO₄ conc., H₃O⁺, Δ ; ou K₂Cr₂O₇ conc., H₃O⁺, Δ ; ou 1. O₃ 2. H₂O₂, H₃O⁺ | cétone, acide ; CO₂ + H₂O |
| Ozonolyse réductrice | 1. O₃ 2. Zn, H₃O⁺ ; ou 1. O₃ 2. CH₃SCH₃ | cétone, aldéhyde |

| Alcynes | Conditions | Produit |
|---|---|---|
| Lindlar | H₂, catalyseur de Lindlar | l'alcène cis (addition syn) |
| Sodium | Na(s), NH₃(l) | l'alcène trans (addition anti) |
| Hydrogénation | H₂ (excès), Pd/C ou Pt ou Ni | l'alcane |
| Addition de X₂ * | X₂ (excès) | RX₄ |
| Addition de HX * | H–X (excès) | RX₂ géminal, Markovnikov |
| HBr radicalaire * | H–Br (excès), ROOR, hν ou Δ | RX₂ géminal, anti-Markovnikov |
| Hydratation, sur R–C≡C–H | H₂O, H₂SO₄, HgSO₄ | l'énol ⇌ la méthylcétone (Markovnikov) |
| Hydroboration, sur R–C≡C–H | 1. BH₃ 2. H₂O₂, OH⁻ | l'énol ⇌ l'aldéhyde (anti-Markovnikov) |
| Les deux, sur R–C≡C–R′ | les mêmes | l'énol ⇌ les deux cétones, R–CO–CH₂–R′ + R–CH₂–CO–R′ |
| Sel d'alcyne * | NH₂⁻, NH₃(l) | R–C≡C⁻ |
| … + aldéhyde ou cétone * | 1. R′CHO ou R′COR″ 2. H₂O, H₃O⁺ | l'alcool propargylique |
| … + oxirane * | 1. oxirane 2. H₂O, H₃O⁺ | HO–CH₂–CH₂–C≡C–R |
| … + halogénure * | R′–X | R–C≡C–R′ |
| Oxydation | KMnO₄ conc., H₃O⁺, Δ ; ou 1. O₃ 2. H₂O | RCOOH + R′COOH, ou CO₂ + H₂O |

**Table des réactions** (`src/mechanism/reactions.js`, pur) : le résultat net de chaque réaction sur les deux carbones de la double liaison. Pour une addition, ce que reçoit chacun, celui qui porte le plus de H d'abord ; ou une coupure, avec un C=O sur chacun. La table donne :
- les produits dessinés ;
- la correction du style Substrat ;
- les choix du style Réactifs ;
- le retour « autre réaction ».

Une égalité entre deux carbones différents n'est écartée que si la réaction y met deux groupes différents. Un réarrangement n'est écarté que là où il y a un carbocation.

**Stéréo sur un cycle** : la table dit si l'addition est syn (H₂, BH₃, KMnO₄ dilué : p. 328, 330, 337) ou anti (X₂, p. 333). Elle compte quand la double liaison est dans un cycle et que ses deux carbones deviennent stéréogènes, chacun avec deux groupes différents hors du cycle (un H compte). Le produit porte alors des coins, le bout étroit sur le centre :
- le groupe ajouté prend le coin, sur la face de l'addition ;
- là où la réaction ajoute un H, laissé implicite, c'est le groupe déjà là qui prend le coin, sur l'autre face (le CH₃ haché du 2-méthylcyclopentanol) ;
- le premier coin est plein.

Un groupe ajouté sur un atome de cycle part vers l'extérieur, même quand un cycle de sept laisse plus de place dedans. La solution dit la règle, et ajoute l'énantiomère formé en même quantité, sauf pour un produit qui est sa propre image dans un miroir (cis-1,2-diméthylcyclohexane). Sur une chaîne, ni coins ni correction de la stéréo.

**Un numéro** est un mécanisme complet dont des parties sont cachées : les états (réactifs, intermédiaires, produit) entre des flèches de réaction, et les flèches courbes de chaque étape, chacune avec son rôle (π vers le H d'un acide, H–Y vers Y, un nucléophile vers C⁺, l'eau qui arrache un H de l'oxonium). Le style dit ce qui est donné :

| Style | Donné | Demandé |
|---|---|---|
| Flèches | Tous les états | Les flèches courbes de chaque étape |
| Structures | Les réactifs et les flèches de l'étape 1 | Chaque intermédiaire (C⁺ et X⁻ ; puis l'oxonium), puis le produit |
| Complet | Les réactifs et les flèches de réaction | Tout |
| Produit | Les réactifs et une flèche de réaction | Le produit majeur, ou les produits d'une coupure |
| Réactifs (réaction globale) | L'alcène et le produit, « ? » sur la flèche | Les conditions, à toucher parmi quatre : celles de la réaction, et celles de trois autres réactions de la table qui donnent autre chose sur cet alcène |
| Substrat (réaction globale) | Les conditions et le produit | L'alcène de départ : tout alcène que la réaction transforme en ce produit est juste |

La consigne du style Substrat ne nomme pas la famille, qui est la réponse : « Dessinez la molécule de départ avant la flèche de réaction. » (signalé par l'enseignant le 2026-12-01 : « Dessinez l'alcyne de départ » devant Na(s), NH₃(l) soufflait la réponse). Celle de Réactifs nomme ce qui est dessiné (« cet alcool »).

**Générateur** (`src/mechanism/generate.js`) : les alcènes viennent du générateur de nomenclature, déjà dessinés et nommés ; il écarte ceux dont le H pourrait aller sur l'un ou l'autre carbone (sauf si les deux donnent le même produit) et ceux dont le carbocation se réarrangerait. Au style Produit d'une réaction qui place deux groupes différents (HX, l'eau, BH₃, sur un alcène ou un alcyne), un numéro sur trois au plus, comme pour les coins, vient d'un substrat dont les deux sens donnent le même produit (éthène, cyclohexène, but-2-yne) : il n'y a rien à y choisir, sauf sa stéréo quand elle se voit. La double liaison fait face aux réactifs, à sa droite : un alcène est dessiné en miroir au besoin. H₃O⁺ est dessiné H–O⁺(H)–H avec ses H, l'eau H₂O avec ses deux doublets, l'oxonium avec ses deux H ; la dernière étape de l'hydratation porte ⇌. Le style Produit de l'hydratation est la réaction globale : alcène + H₂O, H₂SO₄ sur la flèche (figure 7.13). Un niveau est une réaction et un style : Progressif (3 Flèches, 3 Structures, 2 Complet, 2 Produit ; pour une réaction globale, 4 Produit, 3 Réactifs, 3 Substrat) ou un style seul. Les alcènes ont 8 carbones au plus. Une réaction globale s'écrit en entier : l'alcène, ses conditions au-dessus et au-dessous d'une flèche assez longue pour elles, ses produits de gauche à droite. Un alcène dont le produit ne se nomme pas sans parenthèses (un 3-(bromométhyl)heptane) est remplacé par le suivant.

Pour H₂, BH₃, KMnO₄ dilué et X₂, un numéro sur trois environ (jamais plus) part d'un cycloalcène dont la réaction fixe les deux centres. Ces cycloalcènes viennent d'une petite recette du générateur de nomenclature, hors de ses niveaux : un cycle de 5 à 7 carbones et sa C=C, un méthyle ou un éthyle sur chacun de ses deux carbones ou non. Les autres numéros viennent d'alcènes dont la réaction ne fixe rien.

Dans l'éditeur, l'option Simple de l'outil Liaison sur un coin le rend simple ; sur une liaison simple, elle la rend double, puis triple, puis simple. C'est le moyen d'enlever un coin en exercice, où le panneau montre l'exercice.

**Correction** (`src/mechanism/check.js`, pur) : tout le dessin de l'étudiant, donné et ajouté, se compare au mécanisme attendu, état par état (découpés par les flèches de réaction), sur les graphes comme en nomenclature.
- Une flèche courbe se lit par les électrons qu'elle déplace (n'importe quel doublet d'un atome, ou une liaison) et par où ils vont. Une flèche vers un atome vaut la flèche vers la liaison qu'elle forme avec l'atome de départ (π vers le H, ou vers la liaison C–H en formation).
- Une molécule symétrique s'apparie de toutes les façons possibles (but-2-ène) ; on garde celle qui laisse le moins à dire.
- Un mécanisme peut s'écrire sur plusieurs lignes, une équation par ligne (figure 7.12). Des flèches de réaction à moins de deux liaisons et demie de hauteur l'une de l'autre sont sur la même ligne, et un atome appartient à la ligne la plus proche. Les avertissements de charge pèsent aussi chaque flèche sur sa ligne.
- Un électron célibataire fait partie de l'espèce : un radical sans son point, ou avec le point sur un autre atome, a son retour. Une demi-flèche se lit comme une flèche, et la correction dit quand il en faut une (un électron) ou une flèche complète (deux).
- La stéréo que la réaction fixe se compare aussi, sur le produit (`src/mechanism/stereo.js`, pur) :
  - sur un cycle dessiné à plat, deux centres stéréogènes lus par leurs coins, le bout étroit sur le centre (ST-0.3) ; un H dessiné avec son coin compte aussi ;
  - une C=C, par le côté de ses deux substituants (cis ou trans).

  Les centres sont justes tous pareils ou tous inversés : un seul énantiomère suffit, le produit étant un mélange racémique. Un centre dessiné à plat, ou dont le coin a son bout étroit ailleurs, a son retour. Sur une chaîne, la stéréo n'est pas corrigée (rubriques Enrichissement du manuel).
- Le premier écart est montré, avec son étape, et entouré sur le dessin.

**Interface** : la série se choisit dans le catalogue (section « Choisir la série » ; la nomenclature a le sien, dans sa section). En Réactifs, les quatre conditions sont des boutons : celui touché se marque juste ou faux, et le retour s'affiche dessous ; outils de la nomenclature plus Doublet, Charge et Flèche courbe ; Recommencer remet ce qui est donné ; la vue encadre tout le mécanisme attendu, la place à dessiner comprise, et deux liaisons de plus du côté où l'on dessine ; ce que dit le retour est entouré sur le dessin ; lien `#mecanisme-<réaction>-<style>-<graine>` (`#mecanisme-hydration-arrows-4821`).

**Retours** :
- espèce manquante, dite « parmi les produits » au dernier état, ou de trop ;
- + sur le mauvais carbone (Markovnikov) ;
- charge oubliée ;
- isomère du produit, dit selon la règle de la réaction (Markovnikov, anti-Markovnikov pour l'hydroboration, deux OH sur les deux carbones…) ;
- produit d'une autre réaction de la table sur le même alcène, nommée (« C'est le produit de l'hydratation acide, pas celui de l'hydroboration-oxydation ») ;
- autre espèce, nommée par le nommeur ; ce qu'il laisse de côté se dit par ce que c'est (CO₂, un acide carboxylique) ;
- flèche manquante ou mal dirigée, dite selon son rôle ;
- flèche à l'envers ;
- H sur le mauvais carbone de la double liaison ;
- demi-flèche ;
- flèche de trop ;
- en Substrat : pas d'alcène, un alcène qui donnerait deux produits, ou ce que donnerait l'alcène dessiné ;
- en Réactifs : ce que donneraient les conditions choisies.

**Conventions du manuel** (figure 7.6 et addition de HBr sur l'éthène) : la flèche π va vers le H (vers la liaison C–H en formation compte aussi) ; X⁻ porte ses quatre doublets et sa flèche part de l'un d'eux ; δ+ sous le H et δ− sous X, dessinés mais non exigés ; X⁻ reste dessiné à côté du carbocation (oublié, c'est faux) ; « Étape lente » et « Étape rapide » au-dessus des flèches de réaction, dessinées mais non vérifiées ; la solution nomme le nucléophile et l'électrophile de chaque étape.

### Choisir la série

Le catalogue remplace les deux menus Réaction et Style. Il vient d'une étude du 2026-12-01 :
- 15 problèmes relevés dans les menus ;
- trois maquettes ;
- 44 propositions d'une équipe de cinq critiques, votées à la majorité (https://claude.ai/artifact/HmiFikJdJxHjiukEqwT8N1) ;
- puis les choix de l'enseignant, en cartes (https://claude.ai/artifact/7GijGs1frEYCtThdJQamhE).

Les problèmes à régler :
- un menu de 44 lignes, plus haut que l'écran ;
- la famille absente du menu fermé (« Addition de HX » : alcène ou alcyne ?) ;
- des styles sans explication ;
- un choix qui lance aussitôt une nouvelle série et efface l'autre, une flèche du clavier suffisant ;
- des cibles de 32 px sur tablette.

**Dans le panneau, la carte de choix** remplace la carte de titre et les deux menus :
- **en haut :** la famille, avec son glyphe et son chapitre (« Alcènes · ch. 7 »), puis le nom de la réaction en entier ;
- **la pastille du style :** un bouton de 44 px qui ouvre le catalogue sur les styles de la réaction en cours ;
- **« Changer » :** ouvre le catalogue sur la réaction en cours ;
- **après « Commencer » :** une ligne « ‹ Revenir à : Addition de HX · Progressif » reste dans la carte jusqu'à la première vérification de la nouvelle série. La série d'avant est gardée, et Revenir la rend telle quelle : réponses, brouillons et score.

**Le menu Exercice ouvre le catalogue** (demandé par l'enseignant le 2026-12-01 : l'étudiant arrivait sur un problème, et devait trouver Changer pour choisir).
- Exercice → Mécanismes ou Nomenclature ouvre d'abord le catalogue, par-dessus la première série du menu : Fermer la garde.
- Rien n'y est encore « En cours », et son bouton dit « Commencer la série ». La série choisie ne propose pas Revenir à celle du menu, jamais commencée.
- Un étudiant qui revient à un exercice déjà commencé (après un mécanisme libre ou un montage) retrouve sa série où il l'a laissée, sans le catalogue.
- Un lien de série ouvre toujours sa question directement. Synthèses n'a pas de catalogue et ne change pas.

**Le catalogue** est une feuille par-dessus l'app (un `<dialog>` natif : le focus y reste, Échap ferme, le reste de la page est inerte).
- **En haut :**
  - une recherche ;
  - « Fermer », dans le coin ;
  - une puce de 44 px par famille, avec son nom court et son chapitre (« Halogénés · 9 »). Les puces passent à la ligne, et chacune fait défiler jusqu'à sa famille.
  
  La recherche ignore les accents et lit H2SO4 comme H₂SO₄. Elle cherche dans la famille, le nom et les conditions, chaque mot devant s'y trouver, et annonce le nombre de résultats.
- **Les familles :**
  - dans l'ordre du cours, celui du menu d'aujourd'hui : Alcanes (6), Alcènes (7), Alcynes (7), Composés halogénés (9), Alcools (10), Composés aromatiques (8) ;
  - chacune sous un en-tête qui reste en haut, avec son glyphe dessiné : un zigzag, un C=C, un C–C≡C–C droit puis coudé, un C–X, un C–OH, le benzène en Kekulé ;
  - une couleur par famille, jamais seule : le glyphe et le nom la doublent.
  
  Les en-têtes de famille du menu Réaction deviennent ces sections.
- **Une carte par réaction :**
  - son nom et sa ligne de conditions (tableau ci-dessous) ;
  - « En cours » écrit sur la série en cours ;
  - pour les réactions dont on apprend le mécanisme (celles qui ont le style Flèches), une flèche courbe dans le coin, dans la couleur des flèches courbes (`--e-arrow`). Une légende sous les puces l'explique : « Réaction dont on apprend le mécanisme ».
- **Les séries mélangées :** « Méli-mélo complet » et « Méli-mélo des mécanismes » viennent en tête, côte à côte. « Toutes les réactions » vient en tête de chaque famille qui a plusieurs réactions (section suivante).
- **Le détail de la carte choisie,** à droite (en bas sur une tablette debout) :
  - sa famille, son nom, ses conditions ;
  - ses styles en boutons radio natifs, sous « Ce que vous pratiquez » (en pastilles sur une tablette debout). La phrase du style choisi s'affiche, et Progressif est marqué « Recommandé ». Une réaction d'un seul style montre sa phrase, sans bouton radio ;
  - le nombre de questions, 10 ou 25 (section « Dix ou vingt-cinq questions ») ;
  - « Commencer la série », ou « Continuer la série » quand rien ne change (ce bouton ferme seulement).
- **Rien ne se lance en choisissant** : ni une carte, ni un style, ni une flèche du clavier (WCAG 3.2.2). Une réaction cachée par la recherche n'a pas de détail : rien ne se lance qu'on ne voit pas.
- **Cibles de 44 px.** Le focus suit les écrans : la carte en cours à l'ouverture, pas la recherche, pour ne pas faire surgir le clavier de l'iPad ; « Question 1 sur 10 » après « Commencer ».

| Style | Phrase |
|---|---|
| Progressif | Un peu de tout, du plus facile au plus difficile. |
| Flèches à compléter | Les structures sont dessinées : tracez les flèches courbes de chaque étape. |
| Structures à compléter | Dessinez chaque intermédiaire, puis le produit, entre les flèches de réaction. |
| Mécanisme complet | Dessinez tout : les flèches courbes, chaque intermédiaire, puis le produit. |
| Produit majeur | Dessinez le ou les produits majeurs. |
| Réactifs à choisir | Choisissez les conditions qui mènent au produit. |
| Substrat de départ | Dessinez la molécule de départ. |
| Voie et produit | Choisissez la voie (SN1, SN2, E1 ou E2), puis dessinez le produit majoritaire. |

Ligne de conditions de chaque carte, dans `fr.js`. Elle résume ce que les séries de la réaction écrivent sur la flèche (graines 1 à 3), dans la même notation, et un test exige une ligne par réaction.

| Famille | Réaction | Ligne de la carte |
|---|---|---|
| Alcanes | Halogénation radicalaire | Cl₂ ou Br₂ (hν ou Δ) |
| Alcènes | Addition de HX | HCl, HBr ou HI |
| | Hydratation acide | H₂O (H₂SO₄) |
| | Addition de X₂ | Cl₂ ou Br₂ |
| | Hydrobromation radicalaire | HBr (ROOR) |
| | Hydroboration-oxydation | 1) BH₃ 2) H₂O₂, OH⁻ |
| | Hydrogénation catalytique | H₂, Pt |
| | Oxydation douce (KMnO₄ dilué) | KMnO₄, H₂O, OH⁻ |
| | Ozonolyse réductrice | 1) O₃ 2) Zn, H₃O⁺ |
| | Oxydation forte (coupure) | KMnO₄ conc., H₃O⁺, Δ ou 1) O₃ 2) H₂O₂, H₃O⁺ |
| Alcynes | Addition de HX | HCl ou HBr (1 ou 2 éq.) |
| | Addition de Br₂ | Br₂ (1 ou 2 éq.) |
| | Hydratation des alcynes | H₂O (H₂SO₄, HgSO₄) |
| | Élongation par un halogénure | 1) NaNH₂, NH₃(l) 2) R–X (CH₃ ou 1°) |
| | Élongation par un aldéhyde ou une cétone | 1) NaNH₂, NH₃(l) 2) un aldéhyde ou une cétone 3) H₃O⁺ |
| | Hydrogénation des alcynes | H₂ (excès), Pt |
| | Hydrogénation partielle (Lindlar) | H₂, catalyseur de Lindlar |
| | Réduction par Na dans NH₃ | Na(s), NH₃(l) |
| | Hydroboration-oxydation des alcynes | 1) BH₃ 2) H₂O₂, OH⁻ |
| | Oxydation des alcynes | KMnO₄ conc., H₃O⁺, Δ ou 1) O₃ 2) H₂O |
| Composés halogénés | Substitution nucléophile (SN2) | Nucléophile fort, solvant aprotique (DMF, DMSO, acétone) |
| | Substitution nucléophile (SN1) | H₂O ou un alcool |
| | Élimination (E2) | Base forte, solvant aprotique, Δ |
| | Élimination (E1) | H₂O ou un alcool, Δ |
| | Substitution ou élimination ? | Selon l'halogénure, le réactif et le solvant |
| | Déshydrohalogénation double | NaNH₂ (excès), NH₃(l) |
| | Réactifs de Grignard | 1) Mg, Et₂O anhydre 2) un aldéhyde, une cétone, un ester, l'oxirane, CO₂ ou H₂O 3) H₃O⁺ |
| Alcools | Alcool + HX (SN1) | HCl, HBr ou HI |
| | Alcool + HX (SN2) | HBr, HI ou HCl, ZnCl₂ (Δ) |
| | Déshydratation (E1) | H₂SO₄ conc. (Δ) |
| | Déshydratation (E2) | H₂SO₄ conc. (Δ) |
| | Oxydation douce | PCC, CH₂Cl₂ ou CH₃SOCH₃, ClCOCOCl, Et₃N (−60 °C) |
| | Oxydation forte | CrO₃, K₂Cr₂O₇ ou KMnO₄, en milieu acide |
| Composés aromatiques | Halogénation | Cl₂ ou Br₂ + FeX₃ ou AlCl₃ |
| | Nitration | HNO₃ + H₂SO₄ |
| | Sulfonation | H₂SO₄ + H₂SO₄ |
| | Alkylation de Friedel-Crafts | R–Cl + AlCl₃ |
| | Acylation de Friedel-Crafts | RCOCl + AlCl₃ |

### Dix ou vingt-cinq questions

Demandé par l'enseignant le 2026-12-01, ses choix en cartes : une série de 10 ou de 25 questions, en nomenclature et en mécanismes. Les synthèses restent à 10 voies ou 5 cartes : une voie de quatre étapes est déjà longue.
- **Le choix**, dans le détail du catalogue, sous « Ce que vous pratiquez » : « Nombre de questions », deux boutons radio en pastilles, « 10 questions » et « 25 questions ». Le détail reprend la longueur de la série en cours, 10 quand le menu Exercice ouvre le catalogue. Rien ne se lance en choisissant ; « Continuer la série » seulement quand ni la carte, ni le style ou le sens, ni la longueur ne changent.
- **La série** : « Question 3 sur 25 », un point de progression par question, le score sur 25. Une série neuve (« Nouvelle série ») garde sa longueur.
- **Le lien** d'une série de 25 porte la longueur entre le niveau et la graine : `#exercice-alcohols-25-4821`, `#mecanisme-hx-arrows-25-4821`. Les liens d'aujourd'hui, sans longueur, restent des séries de 10.
- **La nomenclature** tient 25 molécules différentes à chaque niveau sans rien changer ; les 10 premières d'une série de 25 sont celles de la série de 10 de même graine.
- **Les mécanismes** : les séries de 10 ne changent pas (comparées à `main`). Pour en tenir 25 :
  - **Progressif** : la même montée, étirée. La question i (de 0 à 24) prend le style de la question ⌊i × 10 / 25⌋ de la série de 10 : 3 Flèches, 3 Structures, 2 Complet, 2 Produit donnent 8, 7, 5 et 5 ; un Progressif propre à une réaction s'étire de même.
  - **Les substrats** : quand il n'y en a plus de nouveaux (les alcanes et les alcynes de 8 carbones au plus s'épuisent avant 25), un substrat déjà pris revient avec un autre réactif : l'autre halogène, un autre alkyle ou un autre carbonyle, ou dans un autre style au Progressif. Jamais deux fois la même question.
  - **Toutes les réactions d'une famille** : une réaction au plus deux fois par tranche de 10 questions (5 fois sur 25), jamais deux fois de suite.
  - **Les méli-mélos** : des réactions toutes différentes, puis, quand toutes sont passées (23 réactions à mécanisme), le tirage repart sur toutes, sans reprendre celle qui vient d'être posée.
  - **Deux séries restent à 10**, faute de 25 questions différentes ; leur détail dit pourquoi à la place des pastilles, et leur bouton lance 10 questions quelle que soit la longueur choisie avant :
    - « Toutes les réactions » des aromatiques (choix de l'enseignant, 2026-12-01) : tout part du benzène, et la nitration et la sulfonation n'ont qu'un réactif, donc 3 questions chacune en Flèches, Structures ou Complet ; avec 5 fois au plus par réaction, 21 questions au plus. Chaque réaction aromatique, prise seule, offre 25, et ses questions se répètent comme dans une série de 10 (le benzène, un seul réactif) ;
    - l'E1 des alcools au style Produit, par le même choix : un seul réactif, et 19 alcools au plus de 8 carbones dont l'E1 laisse un choix (deux alcènes, ou E et Z). Ses autres styles offrent 25.

### Réservoirs de substrats

La revue des générateurs du 2026-12-01 (https://claude.ai/artifact/QoxPef2WZBanCQg7AWwD8B, `node scripts/stats.mjs`) a trouvé des réservoirs trop petits.
- **Le constat :**
  - l'éthyne est dans toutes les séries d'alkylation des alcynes, qui n'ont que 14 substrats en tout ;
  - l'éthanol est dans toutes les séries de SN2 et d'E2 des alcools ;
  - le propane est dans 90 % des séries d'halogénation radicalaire, et le propène dans 88 % de celles de l'addition de HX.
- **Les deux causes :**
  - les recettes tirent chaque longueur de chaîne avec la même chance, si bien que l'éthyne et le propyne font 19 % des alcynes tirés, l'éthanol et le méthanol 16 % des alcools ;
  - leurs molécules sont peu variées : des méthyles seulement, jamais deux sur un même carbone.

**Choix de l'enseignant (2026-12-01, en cartes) :** élargir les recettes et tirer chaque molécule à chance égale ; les séries de mécanismes peuvent changer, aucun devoir en cours ne dépend d'un lien.

- **Le réservoir** d'une recette est la liste de toutes ses molécules, chacune une fois, chacune repérée par la graine qui la dessine. `node scripts/pools.mjs` l'écrit dans `src/mechanism/pools.js` ; on le relance après chaque changement de recette.
- **Le tirage :** une série parcourt le réservoir de sa réaction dans un ordre tiré de sa graine, si bien que chaque molécule a la même chance de sortir. Les filtres de la réaction ne changent pas (8 carbones au plus, un choix au style Produit, un cycloalcène sur trois pour la stéréo…). Une série de 25 qui épuise le réservoir le reparcourt : un substrat revient avec un autre réactif ou dans un autre style, jamais la même question. Un substrat qu'une question refuse (Cl₂ là où seul Br₂ convient, un style qu'il n'a pas) est réessayé une fois à la question suivante : sinon, ceux que toute question accepte sortaient plus souvent (le 2-méthylpropane dans la moitié des halogénations radicalaires, phase 55).
- **Le reste ne change pas :** la nomenclature garde son tirage, qui fait les exercices de nomenclature, et les synthèses gardent les leurs.
- **Les recettes élargies,** toujours 8 carbones au plus, sont des recettes propres aux mécanismes (`substrateAlkanes`…) : les synthèses gardent celles d'aujourd'hui.
  - **alcynes :** une chaîne de 2 à 8 carbones ; des méthyles et des éthyles, deux méthyles possibles sur un même carbone (3,3-diméthylbut-1-yne) ;
  - **alcools et halogénés :** une chaîne de 1 à 7 carbones ou un cycle de 5 à 7 ; jusqu'à trois méthyles, deux possibles sur un même carbone, si bien que les alcools et les halogénés tertiaires sont plus nombreux ;
  - **alcanes :** une chaîne de 3 à 8 carbones ou un cycle de 4 à 7 ; des méthyles et des éthyles, deux méthyles possibles sur un même carbone ;
  - **alcènes :** ceux du niveau Alcènes de la nomenclature, sans changement ; le tirage à chance égale suffit à faire reculer le propène ;
  - **cycloalcènes** (les numéros dont la stéréo se voit sur un cycle) : un cycle de 5 ou 6 carbones ; un méthyle ou un éthyle sur chaque carbone de la C=C, ou rien ; deux méthyles possibles sur un autre carbone du cycle, qui n'en devient pas stéréogène. Jusqu'à 10 carbones, la seule recette au-delà de 8 : avec 8 au plus, seuls trois cycloalcènes avaient un groupe sur chaque carbone de leur C=C, ce que demande l'hydrogénation pour montrer sa stéréo (choix de l'enseignant, 2026-12-01 : « limite les cycles aux cyclohexène (6C) ou moins, mais avoir plus de ramification »).
- **La SN2** (des halogénés et des alcools) écarte un substrat dont le carbone qui porte X ou OH a un voisin quaternaire (type néopentyle, le 2,2-diméthylbutan-1-ol) : la réaction y est presque nulle, et les deux méthyles sur un même carbone en faisaient 12 à 16 % des numéros (choix de l'enseignant, 2026-12-01, en carte). L'E2, la SN1 et le Grignard les gardent.
- **Ce qui le vérifie :**
  - `scripts/stats.mjs`, avant et après ;
  - un test du générateur : aucun substrat dans plus de la moitié des séries de sa réaction, hors aromatiques (le benzène seul).

### Séries mélangées

Trois séries mélangent les réactions, selon les choix de l'enseignant du 2026-12-01. Elles n'ont pas de style à choisir : chaque question tire sa réaction, puis un style que cette réaction permet.

| Sorte de réaction | Styles possibles |
|---|---|
| Mécanisme appris (la réaction a le style Flèches) | Flèches, Structures ou Complet |
| Réaction globale (un bilan) | Produit, Réactifs ou Substrat, parmi ceux qu'elle a (la déshydrohalogénation double et le Grignard n'ont pas de Substrat) |
| Substitution ou élimination ? | Voie et produit |

| Série | Réactions | Tirage |
|---|---|---|
| Toutes les réactions (une par famille de plusieurs réactions, donc pas pour les alcanes) | Celles de la famille | Au hasard. Une réaction au plus deux fois par tranche de 10 questions et jamais deux fois de suite ; une réaction peut manquer |
| Méli-mélo des mécanismes | Les 23 réactions à mécanisme | Des réactions différentes ; sur 25, deux reviennent |
| Méli-mélo complet | Les 38 réactions | Des réactions différentes |

- **Dix ou vingt-cinq questions** (section « Dix ou vingt-cinq questions »), dans l'ordre du tirage, comme à un examen.
- **Jamais deux fois la même question :** même réaction, même molécule de départ, mêmes conditions et même style. Ce n'est pas « une molécule par série », parce que tous les aromatiques partent du benzène.
- **Un tirage sans issue recommence,** de la même façon pour la même graine. C'est le cas quand la seule réaction encore libre est celle de la question d'avant.
- **Un lien par série,** et la même graine donne la même série à tous : `#mecanisme-mix-alkene-4821`, `#mecanisme-mix-mech-4821`, `#mecanisme-mix-all-4821`.
- **Chaque question garde sa réaction et son style :** Vérifier, Solution et les retours sont ceux d'une série d'une seule réaction.
- **Le nom de la réaction d'une question n'est jamais affiché,** puisqu'une question « Voie et produit » est rangée sous sa réponse (Élimination (E2)). La carte de choix dit « Toutes les réactions » ou le nom du méli-mélo, avec la pastille « Mélange ». La barre du bas dit « Toutes les réactions des alcènes » ou le nom du méli-mélo.
- **Les séries des niveaux existants ne changent pas.**

Prototype sur le générateur de l'app : 280 séries tirées (7 portées, graines 1 à 40), sans plantage. La règle des répétitions tient sur les 200 séries de famille ; sans elle, 181 la violaient.

## Voies de synthèse et casse-têtes

Deux exercices qui enchaînent plusieurs réactions, sans mécanisme (choix de l'enseignant, 2026-11-29). Une troisième sorte d'exercice, « Synthèses », dans le menu Exercice ; son menu « Type » : Voie de synthèse, Casse-tête. Un seul niveau, avec toutes les réactions que l'app connaît (chapitres 6, 7, 9 et 10).

- **Voie de synthèse** (section 7.8 ; exemples 7.4 et 7.5 ; exercices 7.39, 7.40, 22 à 24 du chapitre 7, 11 et 13 du chapitre 10) : une molécule de départ, une molécule finale ; l'étudiant trouve les conditions de chaque étape.
- **Casse-tête** (exercices 7.19, 10.14, 10.15, et la carte de l'enseignant ci-dessous) : un substrat, des flèches qui portent leurs conditions, des lettres A, B, C… à trouver, avec des embranchements.

**Carte de l'enseignant** (reçue le 2026-11-29 ; elle l'emporte sur le manuel, CLAUDE.md). Le substrat est le propyne. Trois flèches en partent, et deux lettres ont une suite.

| Lettre | Vient de | Conditions sur la flèche | Réponse d'après les règles de l'app |
|---|---|---|---|
| A | propyne | NH₂⁻ ; NH₃(l) | l'ion acétylure CH₃–C≡C⁻ |
| B | A | CH₃Cl | but-2-yne |
| C | B | H₂O ; H₂SO₄, HgSO₄ | butanone |
| D | propyne | Br₂ excès | 1,1,2,2-tétrabromopropane |
| E | propyne | H₂ ; Lindlar | propène |
| F | E | HBr | 2-bromopropane |
| G + H | E | 1. O₃ 2. Zn/H₃O⁺ | éthanal et méthanal |

La carte écrit « NH₂⁻ », « Br₂ excès » et « Zn/H₃O⁺ » ; l'app garde ses écritures, tirées du manuel (« NaNH₂ », « Br₂ (2 éq.) », « Zn, H₃O⁺ »), tant que l'enseignant ne demande pas les siennes.

**Le moteur.** Il enchaîne ce que `reactions.js` sait déjà : le produit majoritaire de chaque réaction, ou rien quand la molécule ne réagit pas ou que le cours ne tranche pas.
- **La table des étapes** : une étape, c'est des conditions écrites et ce qu'elles font à une molécule. La table se construit à partir des réactions et de ce que chacune prend (HCl, HBr, HI ; chaque nucléophile ; chaque oxydant) ; ses textes sont ceux du style Réactifs, écrits à partir du même réactif que le produit. Des conditions écrites pareil pour plusieurs réactions sont une seule étape (« HBr » : sur un alcène, sur un alcool) ; la molécule décide laquelle agit, et jamais deux à la fois. 59 étapes à la phase 30.
- Une réaction n'est une étape que telle qu'elle est écrite aujourd'hui : un alcène prend « HCl », « HBr », « HI », « Br₂, CH₂Cl₂ » et « Cl₂, CH₂Cl₂ » (le dihalogénure vicinal, comme les mécanismes qui les font à tour de rôle) ; un alcyne ne prend pas Cl₂, qui passe par un carbocation dès la première addition (p. 346). HCl et HI s'y ajoutent comme HBr (Markovnikov, figure 7.6) : le menu d'une voie les offre pour les alcools, et ils ne donnaient rien sur un alcène (signalé le 2026-11-30). Le style Réactifs des mécanismes, lui, n'écrit toujours que le bromure.
- **Une étape donne un produit avec lequel continuer.** La chloration d'un alcane donne son produit majoritaire parmi les autres (53 % de 2-chloropentane, exemple 6.2) : c'est un mélange, pas une étape, sauf quand tous ses H sont équivalents (cyclohexane). La bromation, sélective (figure 6.15), est une étape. Une réaction qui ne laisse aucune molécule organique (l'éthyne oxydé en CO₂ et H₂O) n'en est pas une.
- Le générateur ne propose que des molécules que l'app sait nommer ; si une étape de l'étudiant mène à une autre (un nom à parenthèses), le retour dit « une molécule que l'app ne nomme pas ».
- **Un dessin se déplie.** Chaque étape accroche ses groupes au dessin que l'étape d'avant a laissé, qui a pu tourner : deux Br au même endroit, ou le méthyle d'un méthoxy sur le bout de la chaîne, qui dessinait un faux cycle (signalé par l'enseignant le 2026-11-29). Tant que deux atomes se superposent ou que deux liaisons se croisent, la branche au-delà d'une liaison simple hors cycle se retourne par-dessus l'axe de cette liaison, le plus petit côté, celui qui en laisse le moins d'abord. Un retournement garde les longueurs et les angles (le zigzag à 120°, GR-3.2.1) : la molécule reste celle de l'étape d'avant, ses branches repliées de l'autre côté. Les exercices de mécanisme, eux, écartent un tel dessin (`crowded()`) et ne changent pas.
- La déshydrohalogénation double ne fait jamais d'alcyne dans un cycle : une triple liaison veut ses deux voisins en ligne (7.2). La règle vaut aussi pour les exercices de mécanisme.
- **L'ion acétylure** est une molécule comme les autres (la lettre A) : « NaNH₂, NH₃(l) » fait d'un alcyne terminal son ion ; l'ion attaque ensuite un halogénure primaire (bromométhane, bromoéthane, 1-bromopropane, et le 1-bromo-2-méthylpropane de l'exemple 7.4), ou un aldéhyde ou une cétone suivi de H₃O⁺ (méthanal, éthanal, propanone). Le 1-bromo-2-méthylpropane sert aux voies et aux casse-têtes ; l'exercice de mécanisme de l'allongement garde ses halogénures droits (choix de l'enseignant, 2026-11-30).
- **Les familles se relient d'elles-mêmes**, parce que chaque réaction exige sa molécule (un seul C=C, un seul X, un seul OH) : alcane → halogénure ; halogénure ↔ alcène ↔ alcool ; alcène → dihalogénure → alcyne ; alcyne → alcène, alcane ou cétone ; alcool → aldéhyde, cétone ou acide. Un diol, une cétone ou un acide ne réagissent à rien : ce sont des fins de voie.
- **La marche en avant** fabrique : depuis un substrat, tirer au sort, avec la graine, une étape parmi celles qui s'appliquent, puis recommencer.
- **La recherche en largeur** vérifie : elle explore toutes les étapes, niveau par niveau, jusqu'à 4, et rend la voie la plus courte. Une molécule déjà vue n'est pas reprise.

**Voie de synthèse.**
- Substrat : un alcyne terminal (l'éthyne compris), un alcène, un alcool, un halogénure ou un alcane. Marche en avant de 2 à 4 étapes, chacune à un seul produit organique, nommable, de 8 carbones au plus.
- À chaque pas, la marche tire d'abord une réaction, puis une de ses conditions : une réaction écrite de dix façons ne revient pas plus souvent qu'une autre. La voie d'un alcyne commence par son ion une fois sur deux, parce que les synthèses du manuel allongent sa chaîne (7.8).
- La recherche en largeur donne la longueur réelle de la voie. Un numéro qu'une seule étape résout est écarté. La série de 10 : 4 numéros en 2 étapes, 4 en 3, 2 en 4, les cinq familles de substrats à tour de rôle ; jamais deux fois le même produit, et au plus trois voies qui commencent par la même réaction.
- **La voie se fait au complet, comme sur papier** (choix de l'enseignant, 2026-11-30, à la place des menus du panneau de la phase 32) : l'étudiant choisit les conditions de chaque flèche et dessine lui-même chaque molécule entre deux flèches.
- Le dessin donné : le départ dans sa case, deux flèches marquées « ? », une case vide entre elles, le produit dessiné d'avance au bout (comme aux exercices 7.39 et 7.40). Les cases ont une place fixe sur une grille qui fait un serpent (choix de l'enseignant, 2026-11-30) : trois cases de gauche à droite sur la première ligne, une flèche qui descend sous la dernière, deux cases de droite à gauche sur la deuxième ligne, une flèche qui redescend à gauche ; chaque case à remplir a un cadre pointillé, sous le dessin, qui dit où dessiner. « + Étape » ajoute une flèche et sa case avant le produit, six flèches au plus : seul le produit se déplace, les dessins de l'étudiant restent où ils sont. « − Étape » enlève la dernière flèche et ce qui est dessiné dans sa case ; Recommencer revient au dessin donné.
- Les conditions : toucher une flèche, avec n'importe quel outil, la choisit ; le panneau montre « Flèche 2 » et le menu des conditions, rangées sous l'en-tête de chaque famille où elles agissent (« HBr » sous Alcènes et sous Alcools). Le choix s'écrit au-dessus et au-dessous de la flèche, comme dans le manuel ; il s'annule comme tout changement. Sans flèche choisie, le panneau explique les deux gestes. Une flèche donnée ne se déplace pas.
- Les outils : Sélection, Liaison, Chaîne, Cycle, Atome, Charge (le − d'un ion acétylure), Gomme, comme le casse-tête. Un alcyne dessiné droit se plie en zigzag dès que sa triple liaison disparaît (GR-3.2.1) ; l'ion acétylure porte le doublet de son C⁻.
- **Recopier une molécule** (demandé par l'enseignant le 2026-12-02 : la molécule suivante ressemble souvent beaucoup à la précédente ; choisi le même jour, la case suivante) : le panneau d'une voie et d'un casse-tête a Copier et Coller, les touches Ctrl+C et Ctrl+V d'une tablette, sous une phrase qui dit le geste. Une molécule touchée avec la Sélection se copie entière. Dans une voie, Coller (et Ctrl+V) la pose au milieu de la première case vide après la sienne, prête à modifier ; quand toutes sont dessinées, ou depuis le produit, à côté. Dans un casse-tête, elle arrive à côté, à glisser près de sa lettre. Coller ne fixe pas le résultat de la question.
- Les vérifications du dessin du mode libre (la charge qui se conserve d'un côté à l'autre d'une flèche…) ne s'appliquent pas aux voies ni aux casse-têtes : les réactifs y sont écrits sur les flèches, si bien que l'alcyne neutre et son ion −1 faisaient entourer une flèche juste, sans un mot d'explication (signalé par l'enseignant le 2026-12-02 ; choisi le même jour, les synthèses seulement). Seule la correction de l'exercice marque le dessin.
- La correction juge chaque étape à partir de la molécule d'avant telle que l'étudiant l'a dessinée (le départ pour la première). Chaque molécule dessinée va à la case la plus proche ; un H dessiné ne change rien. L'étape k est juste quand les conditions de sa flèche, appliquées à la molécule d'avant, donnent celle de sa case ; pour la dernière flèche, le produit (parmi deux, si c'est une coupure).
- Un retour par étape fausse, la molécule surlignée : flèche sans conditions ; case vide ; conditions qui ne donnent rien ici (aucune réaction, ou un mélange que le cours ne départage pas) ; dessin qui n'est pas ce que donnent ces conditions. La réponse n'est pas révélée. Une erreur ne se propage pas : l'étape suivante est jugée à partir du dessin de l'étudiant (l'erreur reportée).
- Toute voie dont toutes les étapes sont justes est juste (« plusieurs solutions possibles », p. 352) ; plus longue que la plus courte, elle est juste avec une remarque.
- La solution : la voie la plus courte dessinée en entier, une ligne par étape (sa réaction, ses conditions, la molécule obtenue).

**Le partenaire dessiné sur la flèche** (choix de l'enseignant, 2026-11-30 : une liste de partenaires souffle la réponse ; trouver le morceau qui allonge la chaîne est le travail de synthèse).
- L'ion acétylure et le Grignard prennent un partenaire que l'étudiant dessine au-dessus de la flèche, comme sur papier ; le reste des conditions s'écrit dessous. Chaque case garde un seul sens, la molécule obtenue, et le Grignard reste une étape. Le menu des voies n'a plus aucun partenaire nommé :

| Entrée du menu | Sous la flèche | Au-dessus |
|---|---|---|
| Ion acétylure + halogénure dessiné | NH₃(l) | le RX |
| Ion acétylure + aldéhyde ou cétone dessiné, puis H₃O⁺ | H₃O⁺ | le carbonyle |
| Grignard + partenaire dessiné | 1) Mg, Et₂O anhydre / 3) H₂O, H₃O⁺ (deux lignes) | le partenaire |

- « 1) Mg, Et₂O anhydre 2) H₂O » reste au menu : l'eau n'allonge pas la chaîne. Une flèche à partenaire choisie, le panneau dit de dessiner le partenaire au-dessus.
- Tout partenaire que la chimie du cours permet est accepté, pas seulement ceux du générateur. L'ion acétylure prend un halogénure de méthyle ou primaire (SN2, figure 7.39 : l'ion du propyne et le 1-bromobutane donnent l'hept-2-yne) ou un aldéhyde ou une cétone (p. 351). Sur un halogénure secondaire ou tertiaire, l'ion acétylure, base forte, fait une E2 (tableau Compétition SN/E du cours) : le retour le dit. Le Grignard (tableau 9.12) prend un aldéhyde ou une cétone (le bromoéthane et le butanal donnent l'hexan-3-ol), l'oxirane, CO₂, ou un ester R′COOR″ (deux R sur son carbone, puis l'OH ; R″OH ne se dessine pas).
- La correction : le partenaire d'une flèche est la molécule dessinée au-dessus d'elle (chaque molécule va à la place la plus proche, case ou dessus de flèche). Les retours : pas de partenaire ; plus d'un ; un partenaire que la réaction ne prend pas, nommé ; l'E2 de l'ion sur un halogénure secondaire ou tertiaire ; puis, comme avant, la molécule de la case comparée au produit.
- La solution dessine le partenaire au-dessus de sa flèche, aux 3/4 de sa taille (pour qu'il s'y place mieux, 2026-11-30), les conditions de l'entrée du menu dessous. Les casse-têtes ne changent pas : leurs conditions sont données, le partenaire y reste nommé (sauf l'oxirane et les esters du Grignard, dessinés : voir Réactifs de Grignard) ; les mécanismes non plus.

**Casse-tête.**
- Un arbre de 5 à 8 lettres, par la marche en avant : une ligne principale de 2 étapes vers la droite, puis des flèches qui partent d'un côté libre du substrat ou d'une molécule déjà là. Jamais deux fois la même molécule ni les mêmes conditions ; 6 carbones au plus ; au moins un embranchement (deux flèches d'une même molécule). Une flèche à deux produits finit sa branche (« G + H ») ; CO₂ et H₂O ne se dessinent pas. Série de 5 cartes, d'abord depuis un alcyne terminal, puis un alcène, un halogénure ou un alcool.
- La carte se dessine sur une grille de quatre colonnes et quatre rangées. Une flèche vers la droite mène à la colonne suivante ; une flèche vers la gauche, du substrat seulement, à une molécule qui finit là (le D de la carte de l'enseignant) ; une flèche vers le bas, à la première rangée où sa branche tient sans rien croiser. Les lettres suivent l'ordre de lecture : une molécule, ce qui est à sa droite, à sa gauche, puis dessous. La carte de l'enseignant sort ainsi à l'identique. Chaque place laisse 260 × 160 entre ses flèches, comme une case de voie : la place que prennent 90 % des molécules des cartes (choix de l'enseignant, 2026-11-30 : « un peu plus d'espace dans les trous »).
- Les conditions d'une flèche verticale (ou plus près de la verticale que de l'horizontale) s'écrivent à sa droite, alignées à gauche, jamais sur son trait ; celles d'une flèche tracée de droite à gauche restent au-dessus et au-dessous. C'est une règle du rendu, qui vaut pour tout dessin.
- L'étudiant remplace chaque lettre par sa molécule, comme sur papier : il l'efface avec la Gomme et dessine à sa place (choix de l'enseignant, 2026-11-30 : la lettre prenait toute la place), puis vérifie tout d'un coup. Une molécule va à la place la plus proche, que la lettre y soit encore ou non ; pour « G + H », les deux molécules se dessinent côte à côte ; « G + H » accepte ses deux molécules dans n'importe quel ordre ; l'ion acétylure porte sa charge.
- Un retour par lettre fausse ; comme sur papier, un ✗ rouge en haut à droite de chacune de ses molécules, un ✓ vert près de chaque molécule d'une lettre juste, aucun atome encerclé (choix de l'enseignant, 2026-11-30 : un D juste parmi des lettres pas encore dessinées lisait « Pas tout à fait », sans rien dire de D) ; une lettre sans dessin est dite manquante. Une lettre fausse qui découle bien de la lettre précédente de l'étudiant, elle-même fausse, le dit (l'erreur reportée d'une correction sur papier), sans ✗ : c'est la précédente qui est à revoir. Un H dessiné ne change rien.
- La solution : la carte remplie, la lettre au coin de sa molécule, et une ligne par lettre (ses molécules, sa réaction).
- **Une lettre à la fois** (choix de l'enseignant, 2026-11-30 : se corriger sans se gâcher toute la carte) : un menu « Lettre » (Toutes, A, B, …) au-dessus de Vérifier et de Solution. Une lettre choisie, Vérifier ne juge qu'elle (son retour, son ✓ ou son ✗), sans rien dire des autres, ni fixer le résultat de la question : seul « Toutes » le fixe. Solution, une lettre choisie, pose sa réponse dans le dessin à sa place (ce qui y était dessiné et sa lettre s'en vont ; cela s'annule) et dit sa ligne de solution ; l'étudiant continue avec les autres. Voir une réponse compte comme la Solution pour le résultat de la question.
- Le ✓ d'une lettre vérifiée juste reste d'une vérification à l'autre (choix de l'enseignant, 2026-11-30 : l'étudiant sait que cette réponse n'est plus à changer) ; changée, elle perd son ✓ jusqu'à la prochaine vérification. Recommencer les efface.
- **Des flèches à trouver** (choix de l'enseignant, 2026-11-30 : une carte mélangée, les molécules restant la majorité des réponses) : chaque carte cache les conditions d'une ou deux flèches, jamais plus que la moitié des lettres qui restent ; seulement une flèche à un seul produit, sans partenaire dessiné. Une flèche cachée porte « ? », sa molécule est dessinée et donnée, sans lettre ; les lettres se suivent sans elle. On la nomme par cette molécule (« Flèche → propène »). Comme dans une voie, la toucher, avec n'importe quel outil, ouvre le menu de ses conditions (celles des voies sans les partenaires dessinés) ; elle est juste quand ses conditions donnent, de la vraie molécule d'avant, celle qui est dessinée, même si ce ne sont pas celles du générateur. Son ✓ ou son ✗ se met près d'elle ; le menu Lettre l'offre aussi ; la Solution y écrit les conditions du générateur.

**Liens** : `#synthese-route-<graine>` et `#synthese-puzzle-<graine>`.

**Hors de portée** : la restriction « tous les composés organiques viennent du substrat » (exemple 7.5, exercices 7.39 et 24), où l'halogénure se prépare à part ; la stéréo (les noms la disent dans la solution, le dessin n'est pas corrigé là-dessus : Lindlar et Na dans NH₃ donnent le même alcène à plat) ; les flèches « ? » dans une carte (réactifs à trouver, comme 7.20).

## Phases

Chaque phase se termine par une vérification qu'on peut lancer.

| Phase | Contenu | Vérification | État |
|---|---|---|---|
| 0 | Modèle, rendu SVG, zoom, annuler ; essai de Kekule.js | 28 tests verts ; exemple SN2 rendu | faite |
| 1 | Chaînes, cycles 3 à 8 et benzène, coins, sélection multiple, gomme | Tests de géométrie ; éthanol, cyclohexanone, bromoéthane dessinés | faite |
| 2 | Outil Atome (atome isolé, élément au choix) ; outils doublet, électron seul, charge, δ ; rotation autour de l'atome | Tests de placement ; figure SN2 sans flèches refaite dans l'app | faite |
| 3 | Outil flèche courbe : ancrage, pleine ou demi, poignées, liaison en formation | Test : SN2 dessinée, molécule déplacée, flèches accrochées | faite |
| 4 | Outil flèche de réaction : types, conditions, étapes numérotées ; outil Texte (« + ») | Figure SN2 complète refaite dans l'app | faite |
| 5 | Enregistrer/ouvrir, SVG ré-éditable, PNG 300 ppp, copier vers Word et Google Docs | Aller-retour JSON et SVG sans perte | faite |
| 6 | Vérifications pédagogiques (liste ci-dessus) | Une erreur d'étudiant typique par test ; aucune sur la SN2 correcte | faite |
| 7 | Outil Groupe (Ph, OMe, OEt, CO₂H, CHO, CN, NO₂, OAc, Boc, dessinés en entier) ; menu Modèles : SN2, SN1, E2, E1, addition électrophile, addition nucléophile au carbonyle (les cycles restent à l'outil Cycle) | Chaque groupe et chaque modèle s'insère sans avertissement | faite |
| 8 | Tablette et stylet : pincer pour zoomer, deux doigts pour déplacer la vue, outils à toucher qui agissent au relâchement, cibles agrandies au doigt, élément d'un atome changeable dans le panneau | Test du pincement ; scénario tactile : pincement sans effet de bord, dessin et changement d'élément au doigt | faite |
| 9 | Mode présentation, import SMILES/MOL, interface en anglais (un chantier à la fois) | — | plus tard |
| 10 | Montages de laboratoire : mode Montage, 37 pièces en cinq familles (synthèse, distillation, séparation avec le pistolet à air chaud de la filtration à chaud, verrerie, chauffage et support avec le bec Bunsen, son trépied et l'anneau de fer), rodages aimantés, modèles reflux, distillation simple et Dean-Stark | Tests d'emboîtement ; reflux monté au doigt, déplacé d'un bloc, détaché, tourné | faite |
| 11 | Interface revue : barre du haut, outils en groupes, panneau de l'outil et de la sélection, zoom et barre du bas sur une ligne, petites fenêtres de Doublet, Charge, δ, Flèche courbe et Flèche de réaction | `edges.mjs` sur six tailles d'écran ; scénarios au doigt, sans Maj ; reflux monté en suivant les étapes du panneau | faite |
| 12 | Exercices de nomenclature (voir la section) : mode Exercice, d'abord alcanes, cycloalcanes et halogénés de bout en bout (graphe, nommeur, générateur, interface), puis une famille du manuel par PR, jusqu'aux cétones, et le Mélange | Par famille : molécules et noms en SMILES dans les tests, une erreur typique reconnue par règle ; une série faite dans l'app dans les deux sens | faite |
| 13 | Exercices de mécanisme (voir la section), preuve de concept sur l'addition de HX aux alcènes : correction, puis générateur et quatre styles de numéros, puis menu Exercice et interface | Chaque erreur typique donne son retour ; chaque mécanisme généré passe sa propre correction ; un numéro de chaque style fait dans l'app | faite |
| 14 | Hydratation acide dans les exercices de mécanisme : une correction qui ne dépend plus de HX, le générateur à deux réactions, deux menus (Réaction, Style) | Le mécanisme de la figure 7.14 juste, et chaque oubli typique (flèche de la base, + de l'oxonium, alcool anti-Markovnikov) avec son retour ; un numéro Flèches et un numéro Produit faits dans l’app | faite |
| 15 | Réactions des alcènes sans mécanisme (hydroboration, hydrogénation, oxydations douce et forte, ozonolyse ; l'époxydation, d'abord prévue, a été retirée : pas vue en classe) : table du résultat net, styles Produit, Réactifs et Substrat | Chaque produit construit d'après sa figure ; un mauvais produit, un mauvais alcène et de mauvaises conditions avec leur retour, dans l'app ; `edges.mjs` vérifie la place de chaque style | faite |
| 16 | Addition de X₂ par l'ion ponté : la correction connaît le pont (se fermant sur l'un ou l'autre carbone), son ouverture sur le carbone le plus substitué, et dit chaque flèche par la liaison qu'elle rompt | Les figures 7.23 et 7.24 construites à la main ; chaque mécanisme généré passe sa propre correction ; un numéro Flèches fait dans l'app, avec le pont fermé sur l'autre carbone et Cl⁻ sur le mauvais | faite |
| 17 | Hydrobromation radicalaire (figure 7.12) : mécanisme sur plusieurs lignes, électrons célibataires et demi-flèches dans la correction, atome R, coefficient (2 RO•), titres des étapes, générateur | La figure 7.12 construite à la main, chaque oubli typique avec son retour ; chaque mécanisme généré passe sa propre correction ; un numéro Flèches fait dans l'app, avec une flèche pleine au lieu d'une demi-flèche | faite |
| 18 | Alcynes : substrats dessinés droits, réactions sans mécanisme (hydrogénation, hydroboration, oxydation), menu Réaction en deux en-têtes ; puis HX et Br₂ (1 ou 2 éq.), l'hydratation avec la tautomérie, l'ion acétylure et l'élongation | Chaque produit construit d'après sa figure ; un mauvais alcyne en Substrat avec son retour, dans l'app ; puis chaque mécanisme à la main avant son générateur | faite |
| 19 | Stéréo des additions : syn et anti sur un cycle, montrés par des coins (H₂, BH₃ et KMnO₄ syn, X₂ anti) ; cis et trans des alcènes tirés des alcynes (Lindlar, Na/NH₃, Br₂ à 1 éq.) | Les figures 7.21 et 7.37 construites à la main, un produit dessiné de plusieurs façons juste, l'autre isomère faux ; chaque numéro généré passe sa propre correction ; dans l'app, un produit cis au lieu de trans, à plat, et un coin à l'envers, avec leur retour ; l'alcène trans pour Lindlar, et Na/NH₃ choisi pour un produit de Lindlar | faite |
| 20 | Halogénation radicalaire des alcanes (chapitre 6) : produit majoritaire en chloration (nombre de H × vitesse du radical) et en bromation (radical le plus stable), mécanisme en demi-flèches sur trois lignes, espèce facultative (H–X), recette d'alcanes, en-tête Alcanes du menu | Les figures 6.6, 6.7, 6.13 à 6.15 et l'exemple 6.2 construits à la main, chaque erreur avec son retour ; chaque numéro généré passe sa propre correction ; dans l'app, un minoritaire avec son pourcentage, le majoritaire avec ou sans H–Cl, les demi-flèches tracées | faite |
| 21 | Composés halogénés, SN2 et SN1 (OH⁻, RO⁻, I⁻ ; H₂O, alcools) : famille et en-tête du menu Réaction, recette de composés halogénés | Les figures 9.8 et 9.11 construites à la main, chaque oubli avec son retour ; chaque numéro généré passe sa propre correction ; dans l'app, une SN2 et une SN1 faites aux flèches | faite |
| 22 | Nommeur : nitriles, thiols, amines (annexe C) ; SN2 par CN⁻, HS⁻ et NH₃ (l'ammonium, puis l'amine) | Les noms de l'annexe C en SMILES dans les tests ; l'exemple 9.2 construit à la main ; dans l'app, les quatre flèches de NH₃ justes, la flèche de la base oubliée ou visant N⁺ avec leur retour, et la flèche de CN⁻ partie du doublet du carbone | faite |
| 23 | E2 et E1 : règle de Zaïtsev, l'isomère E (règles CIP), leur Progressif 2/2/2/4 | Les figures 9.17, 9.21, 9.23 et 9.24 construites à la main ; chaque numéro Produit offre deux alcènes ou E et Z ; le minoritaire et l'isomère Z avec leur retour (tests) ; dans l'app, une E2 et une E1 faites aux flèches, chaque flèche oubliée avec son retour, et la solution d'un numéro Produit | faite |
| 24 | Substitution ou élimination ? : la voie à choisir (tableau 9.11, `pathOf`), puis le produit à dessiner, style Voie et produit | Le tableau éprouvé sur les figures 9.26 à 9.28 et l'exercice 9.27 ; chaque numéro a ses quatre choix, dont le bon selon le tableau ; dans l'app, un mauvais choix avec sa raison, puis le bon choix et le produit qui manque, et les boutons sur un téléphone | faite |
| 25 | Réactions globales des composés halogénés : déshydrohalogénation double, réactifs de Grignard | Chaque produit construit d'après sa figure (9.29, 9.35, tableau 9.12, exercice 9.30) ; dans l'app, des conditions fausses avec leur retour, les bonnes, et la solution d'un Grignard | faite |
| 26 | Alcools, SN1 (HCl, HBr, HI) : famille et en-tête du menu Réaction, recette d'alcools, l'OH comme groupe partant | La figure 10.8 construite à la main, chaque oubli avec son retour ; chaque numéro généré passe sa propre correction ; dans l'app, une SN1 faite aux flèches | faite |
| 27 | Alcools, SN2 (HBr, HI ; HCl avec ZnCl₂) | La figure 10.9 construite à la main, Zn dessiné et accepté par les avertissements ; dans l'app, la flèche vers Zn | faite |
| 28 | Alcools, E1 (H₂SO₄ dilué) et E2 (H₂SO₄ conc.) | Les figures 10.13 et 10.14 construites à la main, H₂SO₄ dessiné ; Zaïtsev et l'isomère E ; dans l'app, la flèche de l'eau vers le H β et la flèche concertée | faite |
| 29 | Alcools, oxydation douce et forte | Les produits des figures 10.18 et 10.19 ; chaque numéro Produit d'un primaire offre le choix ; dans l'app, PCC et Jones sur un primaire, chacun avec le retour de l'autre | faite |
| 30 | Synthèses, le moteur : la table des étapes, l'ion acétylure comme molécule, appliquer une étape, la voie la plus courte | Chaque lettre de la carte de l'enseignant sort du moteur ; les exemples 7.5 et 7.4 rejoués depuis l'éthyne (le 7.4 avec un propyle à la place de son isobutyle) ; la recherche retrouve propan-1-ol → propène et → acide propanoïque en une étape, → propan-2-ol en deux (exercice 11 du chapitre 10) | faite |
| 31 | Voies de synthèse : générateur et correction, sans interface | Chaque numéro se résout par sa propre solution ; aucun ne se résout en une étape ; chaque sorte d'erreur a son message ; graines 1 à 40 sans plantage, 0,4 s par série | faite |
| 32 | Voies de synthèse dans l'app : la sorte « Synthèses », le panneau des étapes, la voie rejouée en dessin | D'abord en image ; dans l'app, une voie juste, une plus longue (juste avec remarque), une étape qui ne s'applique pas, une voie qui arrive ailleurs ; `edges.mjs` visite le panneau d'une voie de quatre étapes | faite |
| 33 | Casse-tête : générateur, carte et correction | La carte de l'enseignant construite à la main et montrée en image, puis le générateur ; chaque carte passe sa propre correction ; l'erreur reportée a son message ; graines 1 à 40 : 200 cartes, 0,1 s par série ; dans l'app, les conditions d'une flèche verticale à côté de son trait | faite |
| 34 | Casse-tête dans l'app : le menu « Type » (Voie de synthèse, Casse-tête), les outils de dessin | Une carte remplie juste (tests) ; dans l'app, des lettres dessinées à la main : une juste, une fausse surlignée, une manquante, une qui découle d'une lettre fausse ; `edges.mjs` visite la carte | faite |
| 35 | Voie de synthèse refaite : l'étudiant choisit les conditions en touchant chaque flèche et dessine chaque intermédiaire ; le produit dessiné au bout ; « + Étape » ajoute une flèche | Les tests réécrits avec des dessins : une voie juste, une plus longue, chaque sorte d'erreur, une erreur qui ne se propage pas ; dans l'app, toucher une flèche avec l'outil Sélection et avec l'outil Chaîne ; `edges.mjs` : une voie de quatre flèches et le menu d'une flèche ; les 400 voies des graines 1 à 40 corrigées justes par leur propre solution | faite |
| 36 | Casse-tête : l'étudiant remplace chaque lettre par sa molécule ; des places de 260 × 160 | Une carte remplie aux places des lettres effacées, « G + H » en deux molécules côte à côte (tests) ; graines 1 à 40 : moins d'une solution sur dix a une molécule contre une flèche ; dans l'app, effacer une lettre avec la Gomme et dessiner à sa place, la carte cadrée avec la place de ses molécules du bord | faite |
| 37 | Le partenaire dessiné, le moteur : l'ion acétylure et le Grignard sur tout partenaire que le cours permet (`couple`), trois étapes à partenaire | Construits à la main d'après les figures 7.39, p. 351 et le tableau 9.12 : l'hept-2-yne, l'hexan-3-ol, le 2-bromopropane refusé (E2) ; pour chaque partenaire nommé, le partenaire dessiné donne la même molécule ; séries des mécanismes et des cartes identiques à `main` | faite |
| 38 | Le partenaire dessiné, la voie : au-dessus de la flèche, sa correction, le menu sans partenaires nommés | Graines 1 à 40 : chaque voie corrigée juste par sa propre solution, partenaire dessiné ; une image d'une solution ; dans l'app, le 1-bromopropane dessiné sur la flèche de l'ion du propyne (hex-2-yne), le 2-bromopropane (E2), un partenaire manquant, un Grignard avec l'éthanal, puis le propanal, qui ne mène pas au produit | faite |
| 39 | Composés aromatiques, le dessin : Fe et Al et leurs boutons, l'ion benzénium et ses trois formes limites sur deux lignes, ↔ vérifié, les retours de la famille | La bromation construite à la main d'après la figure 8.11 et les choix de l'enseignant, juste par sa propre correction, ses espèces nommées ; chaque flèche oubliée, un → entre deux formes, une forme fausse, chacun avec son retour ; une image avant le générateur ; dans l'app, Fe et Al posés par leurs boutons ; `edges.mjs` | faite |
| 40 | Composés aromatiques, le générateur et l'app : la famille, les cinq réactions, leurs variantes, la seconde réponse de la sulfonation, le menu Réaction | Chaque réaction construite à la main d'après sa figure (8.12 à 8.15) ; chaque numéro de chaque style passe sa propre correction ; graines 1 à 40 sans plantage ; HSO₄⁻ accepté ; les séries des autres réactions, des voies et des cartes identiques à `main` ; dans l'app, une chloration aux Flèches, toutes ses flèches tracées ; une alkylation au Complet, l'étape 2a et AlCl₄⁻ dessiné avec les boutons ; une acylation au Produit, la cétone dessinée ; `edges.mjs` | faite |
| 41 | Nomenclature, la disposition : le panneau sous la zone de dessin, dans l'ordre de la section Disposition ; le nom à dessiner écrit au milieu | Le dessin de départ d'un nom à dessiner ; un dessin juste fait au-dessus du nom ; `edges.mjs` : le champ à sa nouvelle place, Vérifier, Solution et Suivant accessibles aux six tailles ; dans l'app, un nom tapé sous la molécule, une molécule dessinée au-dessus de son nom | faite |
| 42 | Nomenclature, les marques : surlignage et numéros dans le modèle et le rendu, la solution marquée de même | Le rendu du 3-éthyl-4-méthyloctane de l'essai (série Alcanes n° 15), ses numéros 2 et 7 séparés ; une partie ramifiée sans numéros ; un cycle ; une image avant la PR | faite |
| 43 | Nomenclature, les outils Surligneur et Numérotation dans l'app, leurs messages | Dans l'app, par de vrais événements : une chaîne surlignée liaison par liaison, numérotée depuis chaque bout, un cycle dont on retouche le 1, une partie ramifiée, Ctrl+Z ; `edges.mjs` | faite |
| 44 | Nomenclature, la remarque de Vérifier sur la chaîne surlignée et sa numérotation | Le cas de l'essai numéroté par le mauvais bout ; une chaîne trop courte ; une chaîne équivalente ; un cycle ; le toluène ; un alcène ou un alcool ; un dessin juste annoté faux ; les séries de nomenclature identiques à `main` ; dans l'app, la remarque sous le champ | faite |
| 45 | Séries mélangées, le générateur : les trois séries (une famille, les mécanismes, tout), leurs niveaux et leurs liens ; dans le menu Réaction en attendant le catalogue | Chaque question dans un style que sa réaction permet ; jamais deux fois la même ; la règle des répétitions sur les graines 1 à 40 de chaque famille, vue échouer sans elle ; graines 1 à 40 de chaque série sans plantage ; trois séries imprimées et relues en chimiste ; les séries existantes, des voies et des cartes identiques à `main` ; dans l'app, une série ouverte par son lien, une question de chaque sorte vérifiée, aucun nom de réaction affiché | faite |
| 46 | Le catalogue : la carte de choix, la feuille (familles, cartes et leurs conditions, la marque des mécanismes, les séries mélangées), les styles en boutons radio, Commencer et Continuer ; il remplace les menus Réaction et Style | Une ligne de conditions par réaction ; chaque paire réaction-style du catalogue donne exactement les niveaux existants ; une flèche du clavier ne lance plus rien ; `edges.mjs` parcourt les séries par leurs liens et vérifie la feuille aux six tailles, vu échouer d'abord ; dans l'app, par de vrais événements : changer de réaction, puis seulement de style par la pastille, lancer une série mélangée, sur tablette debout et couchée | faite |
| 47 | Revenir : la série d'avant gardée, la ligne « Revenir » de la carte de choix jusqu'à la première vérification | Une série commencée puis une autre : Revenir rend réponses, brouillons et score ; la ligne disparaît à la première vérification ; dans l'app, par de vrais événements | faite |
| 48 | La recherche du catalogue : sans accents, H2SO4, chaque mot, le nombre de résultats annoncé, une réaction cachée sans détail | « elongation », « H2SO4 », « alcyne oxydation » trouvent ce qu'on attend ; une réaction cachée ne se lance pas ; dans l'app, une recherche tapée sur tablette | faite |
| 49 | Nomenclature, le catalogue : la carte de choix à la place du menu Niveau, la feuille de onze cartes (section, famille, molécule d'exemple, le Mélange en dernier), Commencer et Continuer, Revenir | Chaque niveau a sa carte et son exemple tiré du générateur, de 5 à 8 carbones avec un indice (le Mélange, deux familles), imprimés et relus ; Commencer lance le niveau choisi, Continuer ferme seulement ; Revenir rend la série d'avant ; `edges.mjs` : la carte, Changer et Revenir atteignables à côté du zoom, la feuille aux six tailles, vu échouer d'abord ; dans l'app, par de vrais événements, changer de niveau sur tablette debout et couchée | faite |
| 50 | Nomenclature, le sens : Nommer et dessiner, Nommer seulement, Dessiner seulement ; la pastille de la carte ; les liens d'un seul sens | Une même graine donne les mêmes molécules dans les trois sens ; les séries d'aujourd'hui (graines 1 à 40 de chaque niveau) identiques à `main` ; la pastille ouvre le catalogue sur le sens ; dans l'app, un lien `-name-` et un lien `-draw-` ouverts, une série « Dessiner seulement » commencée sur tablette | faite |
| 51 | Le menu Exercice ouvre le catalogue (Mécanismes, Nomenclature) : rien « En cours », Commencer, pas de Revenir à la série du menu ; au retour, la série où on l'a laissée | La feuille sans série en cours n'a ni « En cours » ni « Continuer » ; `edges.mjs` : le catalogue ouvert par le menu aux six tailles, vu échouer d'abord ; dans l'app, par de vrais événements : Exercice → Nomenclature, une famille commencée sans Revenir, puis un mécanisme libre et le retour sur la même question | faite |
| 52 | Nomenclature, 10 ou 25 questions : « Nombre de questions » dans le détail du catalogue, la série de 25, son lien `-25-`, Nouvelle série qui garde la longueur | Le détail reprend la longueur en cours, Continuer seulement sans changement ; les 10 premières molécules d'une série de 25 sont celles de la série de 10 ; un lien `-25-` ouvre 25 questions, un lien d'aujourd'hui 10 ; `edges.mjs` : les 25 points de progression dans le panneau et les pastilles atteignables, aux six tailles, vu échouer d'abord ; dans l'app, par de vrais événements, une série de 25 commencée sur tablette debout et la fin de série | faite |
| 53 | Mécanismes, 25 questions : le Progressif étiré, les substrats qui reviennent avec un autre réactif, les réactions d'une famille et des méli-mélos qui reviennent ; « Nombre de questions » dans leur catalogue ; deux séries restent à 10 et disent pourquoi | Graines 1 à 40 de chaque niveau à 25 questions sans plantage ni question en double (hors aromatiques, qui répètent déjà à 10) ; les séries de 10 identiques à `main` (`compare-main.mjs mechanism`) ; un Progressif de 25 donne 8, 7, 5, 5 ; deux ou trois séries de 25 imprimées et relues en chimiste ; dans l'app, une série de 25 commencée, et le style Produit de l'E1 qui repasse à 10 | faite |
| 54 | Réservoirs de substrats, tirés à chance égale : `scripts/pools.mjs` écrit `src/mechanism/pools.js`, une série parcourt le réservoir de sa réaction dans un ordre tiré de sa graine ; recettes inchangées, sauf celle des alcanes, élargie dès cette phase : avec ses 27 alcanes, le style Produit ne tenait pas 25 questions | Chaque graine d'un réservoir dessine une molécule différente, et 5 000 graines de plus n'en trouvent pas de nouvelle ; les séries de nomenclature et de synthèse identiques à `main` ; graines 1 à 40 de chaque niveau de mécanisme à 10 et à 25 sans plantage ; `scripts/stats.mjs` avant et après ; deux ou trois séries relues en chimiste | faite |
| 55 | Recettes élargies : alcynes, alcools et halogénés, 8 carbones au plus ; cycloalcènes, 10 au plus | Les réservoirs récrits ; aucun substrat dans plus de la moitié des séries de sa réaction (hors aromatiques). Les styles d'une même graine tirent les mêmes substrats : les 200 séries de `scripts/stats.mjs` ne valent que 40 tirages, où le hasard seul mène un des 26 alcynes de l'oxydation à 55 % (46 % au plus sur 200 graines) ; le test, sur les graines 1 à 40 du Progressif, laisse donc 60 % ; graines 1 à 40 sans plantage ; la nomenclature et les synthèses inchangées ; séries imprimées et relues en chimiste | faite |
| 56 | Nomenclature, le Mélange : les dix recettes à tour de rôle (voir le tableau des niveaux) | Une série de 10 du Mélange a un éther, un cycloalcane… chacun une fois (graines 1 à 40), une de 25 chaque famille 2 ou 3 fois ; vu échouer d'abord ; les dix autres niveaux et les synthèses identiques à `main` ; la carte du Mélange garde un exemple à deux familles | faite |
| 57 | Nomenclature, les carbones tertiaires : les recettes des Alcools et des Halogénés mettent plus souvent l'OH ou X sur un carbone tertiaire (6 % et 14 % des molécules sur les graines 1 à 40 avant ; environ un quart demandé par l'enseignant le 2026-12-01) : une ramification va, par chance, sur le carbone de l'OH ou du X qui a deux voisins carbonés | Entre 20 et 30 % sur les graines 1 à 40 de chaque niveau, vu échouer d'abord (25 et 26 % sur 100 graines) ; les autres niveaux, les synthèses et les mécanismes identiques à `main` ; séries imprimées et relues en chimiste | faite |
| 58 | Montage, l'outil Flèche : une flèche courbe qui part et arrive n'importe où, pour pointer une pièce (voir Ce que l'app dessine) | Posée sur une pièce, elle la suit déplacée et tournée ; partie d'un texte, elle part du bord de sa boîte ; un bout libre bouge avec le cadre ou le glisser de la flèche ; effacer la pièce ou le texte l'efface ; la copie et le fichier la gardent ; vu échouer d'abord. Dans l'app, de vrais gestes : flèches tracées depuis un texte, le fond et une pièce, montage glissé puis tourné de 45° (pointe au pixel près), poignée glissée, texte gommé puis Ctrl+Z, cadre autour d'un bout libre puis glisser, touche F dans chaque mode ; `edges.mjs` | faite |
| 59 | Synthèses, recopier une molécule : Copier et Coller dans le panneau ; dans une voie, la copie va au milieu de la case vide suivante (voir Voie de synthèse) | Le départ copié va en case 1, puis en case 2, puis nulle part ; le produit, nulle part ; vu échouer d'abord. Dans l'app, de vrais gestes : le départ copié puis collé au milieu de la case 1, la molécule de la case 1 copiée puis collée par Ctrl+V au milieu de la case 2, au pixel près ; dans un casse-tête, la copie à côté de l'original ; `edges.mjs` | faite |
| 60 | Nettoyer une molécule : un bouton du panneau, une molécule entière encadrée, en mode libre et dans les exercices où l'on dessine (voir Ce que l'app dessine) | Liaisons à 40 et angles à 120° sur un butane tordu, un cyclohexane écrasé, une décaline ; 180° pour un but-2-yne ; une branche, un Z, un E et un coin gardent leur côté ; une chaîne pliée à 165°, dessinée dans l'app, zigzague ; le norbornane refusé ; les 4 400 molécules des séries de nomenclature (graines 1 à 40), secouées de 6, nettoyées sans atomes serrés ni liaisons croisées ; chaque règle cassée exprès vue échouer. Dans l'app, de vrais gestes : une molécule tordue encadrée puis nettoyée, puis Annuler ; une partie de molécule encadrée, le bouton grisé ; un nom à dessiner nettoyé, puis jugé juste ; `edges.mjs` | faite |
| 61 | Nommer une molécule : un bouton Nommer à côté de Nettoyer, en mode libre ; le nom en texte sous la molécule, ou ce qui l'empêche dans la barre du bas (voir Ce que l'app dessine) | Le 3-méthylpentane nommé, une autre molécule de la page laissée de côté ; le nitrobenzène dessiné avec ses charges ; chaque raison : octet (un carbone à cinq liaisons), ion (un carbanion, un radical), hors du cours (l'acide éthanoïque, la décaline), le manuel ne tranche pas (l'hexylcyclohexane) ; les deux gardes cassées exprès vues échouer. Dans l'app, de vrais gestes : une molécule encadrée puis nommée, le texte sous elle, déplacé, puis Annuler ; un acide, son message et pas de texte ; pas de Nommer dans un exercice ; `edges.mjs` | faite |
| 62 | Alcools, le tableau de l'enseignant (Compétition SN/E des Alcools) : l'E1 par « H₂SO₄ conc. (Δ) », comme l'E2 ; « HCl, ZnCl₂ (Δ) » ; au style Réactifs, des conditions écrites pareil en un seul bouton, celui de la réaction qui agit (voir Alcools) | Les réactifs de l'E1 et du test de Lucas ; une question Réactifs n'offre jamais deux fois les mêmes conditions, sur tous les niveaux ; « H₂SO₄ conc., Δ » nomme l'alcène sur un primaire et sur un secondaire ; chaque test vu échouer, la préférence cassée exprès ; `compare-main.mjs` ; dans l'app, une E1 du pentan-2-ol et une question Réactifs | faite |
| 63 | Alcools, « Substitution ou élimination ? » : les cases du tableau qui restent (H₂SO₄ dilué ; HCl, ZnCl₂ sur un 2° ou un 3°), à proposer ici avant d'être codées | | à proposer |
