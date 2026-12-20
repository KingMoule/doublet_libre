// @ts-check
/**
 * Textes de l’interface, en français.
 * Pour ajouter une langue : copier ce fichier (en.js), traduire les valeurs, changer l’import dans editor.js.
 */
/** @param {number} q */
const signed = (q) => (q > 0 ? `+${q}` : q < 0 ? `−${-q}` : '0');
/** French plural: 0 and 1 take the singular. @param {number} n @param {string} one @param {string} [many] */
const count = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
/** In mechanism messages: an atom with its article, and the group a product carries (Markovnikov). @type {Record<string, string>} */
const ELEMENTS = { Cl: 'le chlore', Br: 'le brome', I: 'l’iode', O: 'l’oxygène', C: 'le carbone', N: 'l’azote' };
/** What a reaction of each family starts from, as « cet … » and « l’… » say it (a Réactifs or Substrat prompt). */
const STARTS = /** @type {Record<string, string>} */ ({ alkane: 'cet alcane', alkene: 'cet alcène', alkyne: 'cet alcyne', halide: 'ce composé halogéné', alcohol: 'cet alcool' });
/** What a β carbon is next to: the carbocation of an E1 (figures 9.23, 10.13), else the carbon of X or of the OH. @param {string} [reaction] */
const BETA = (reaction) => (reaction === 'e1' || reaction === 'alcohole1' ? 'du carbocation' : reaction === 'alcohole2' ? 'du carbone lié à l’oxygène' : 'du carbone lié à l’halogène');
/** The ion a base takes an H from: an SN1's oxonium (figure 9.11), the ammonium ion of NH₃ (exemple 9.2). @param {string} [reaction] */
const ONIUM = (reaction) => (reaction === 'sn2' ? 'l’ion alkylammonium' : 'l’ion oxonium');
/** @type {Record<string, string>} */
const GROUPS = { Cl: 'Le Cl', Br: 'Le Br', I: 'L’I', O: 'Le groupe OH' };
/** « de Cl• », « du radical », « d’éthanol » (a formula, H₂O, keeps « de »). @param {string} s */
const de = (s) => (s.startsWith('un ') ? `du ${s.slice(3)}` : /^[aeiouyéèêâîôûh]/.test(s) ? `d’${s}` : `de ${s}`);
/** A species at the start of a sentence: « Éthanol attaque… ». @param {string} s */
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** The four paths of a halide. @type {Record<string, string>} */
const PATHS = { sn2: 'SN2', sn1: 'SN1', e2: 'E2', e1: 'E1' };
const CLASSES = /** @type {Record<string, string>} */ ({ methyl: 'méthylique', primary: 'primaire', secondary: 'secondaire', tertiary: 'tertiaire' });
/**
 * The case of the course's table (« Tableau 1. Compétition SN/E ») that gives a path, its major one.
 * @param {string} path @param {string} cation @param {boolean} [heated]
 */
const ROW = (path, cation, heated) => `${heated ? 'Nucléophile fort concentré, chauffage : E2, quel que soit le composé'
  : `Composé ${CLASSES[cation]}, ${path === 'sn1' ? 'nucléophile faible, solvant polaire protique' : 'nucléophile fort concentré, solvant polaire aprotique'} : ${PATHS[path]}`} (tableau Compétition SN/E).`;
/** The minor path of that case, when the table gives one. @param {string} path @param {string} cation @param {boolean} [heated] */
const MINOR = (path, cation, heated) => (path === 'sn1' ? 'e1' : heated ? '' : path === 'sn2' && cation === 'primary' ? 'e2' : path === 'e2' && cation === 'secondary' ? 'sn2' : '');
// The regioselectivity of a radical halogenation (6.3.2): a chlorination counts every kind of H (table 6.3), a
// bromination goes by the most stable radical alone (figure 6.15).
const CHLORINATION = 'chaque sorte de H compte, selon son nombre × la vitesse de formation de son radical (primaire 1,0 ; secondaire 3,8 ; tertiaire 5,0)';
const STABLE = 'le radical le plus stable (tertiaire > secondaire > primaire)';

export const fr = {
  appName: 'Doublet libre',
  modeLabel: 'Mode',
  modes: { mechanism: 'Mécanisme', setup: 'Montage', exercise: 'Exercice' },
  canvasLabel: 'Zone de dessin du mécanisme',
  toolsLabel: 'Outils',
  /** @type {{benzene: string, size: (n: number) => string}} */
  ringNames: { benzene: 'Benzène', size: (n) => `Cycle à ${n}` },
  bondNames: { 1: 'Simple', 2: 'Double', 3: 'Triple', wedge: 'Coin plein', hash: 'Coin haché' },
  // The R of the Atom tool, as in RO–OR.
  anyGroup: 'R : un groupe quelconque (touche R)',
  bondHints: { wedge: 'sort du plan', hash: 'entre dans le plan' },
  /** The two choices of the Doublet, Charge, δ and curved-arrow tools, in their option window. */
  variants: {
    lonePair: { lonePair: 'Doublet', radical: 'Électron seul' },
    charge: { '+1': '+1', '-1': '−1' },
    partial: { 'δ+': 'Positive', 'δ−': 'Négative' },
    curved: { 2: '2 électrons', 1: '1 électron' },
  },
  tools: {
    select: 'Sélection', bond: 'Liaison', chain: 'Chaîne', ring: 'Cycle', atom: 'Atome',
    lonePair: 'Doublet', charge: 'Charge', partial: 'Charge partielle', group: 'Groupe', curved: 'Flèche courbe',
    rxn: 'Flèche de réaction', text: 'Texte', callout: 'Flèche', erase: 'Gomme', synthesis: 'Synthèse', distillation: 'Distillation', separation: 'Séparation', glassware: 'Verrerie', heating: 'Chauffage et support',
    highlight: 'Surligneur', number: 'Numérotation',
  },
  toolKeys: {
    select: 'V', bond: 'B', chain: 'Z', ring: 'R', atom: 'A', lonePair: 'L', charge: 'Q', partial: 'D', group: 'G', curved: 'F',
    rxn: 'W', text: 'T', callout: 'F', erase: 'E', synthesis: 'S', distillation: 'K', separation: 'P', glassware: 'X', heating: 'H',
    highlight: 'U', number: 'N',
  },
  pieceNames: {
    flask: 'Ballon', flask3: 'Ballon tricol', allihn: 'Réfrigérant à boules', addfunnel: 'Ampoule d’addition (isobare)',
    claisen: 'Adaptateur de Claisen', dryingtube: 'Tube de garde (CaCl₂)', deanstark: 'Dean-Stark', stopper: 'Bouchon',
    vigreux: 'Colonne de Vigreux', head: 'Tête de distillation', thermometer: 'Thermomètre', liebig: 'Réfrigérant droit',
    adapter: 'Allonge coudée', vacadapter: 'Allonge à vide', soxhlet: 'Extracteur de Soxhlet', rotavap: 'Évaporateur rotatif',
    sepfunnel: 'Ampoule à décanter', funnel: 'Entonnoir', filterpaper: 'Papier filtre plissé', buchner: 'Büchner', filterflask: 'Fiole à vide',
    heatgun: 'Pistolet à air chaud',
    beaker: 'Bécher', erlenmeyer: 'Erlenmeyer', cylinder: 'Éprouvette graduée', testtube: 'Tube à essai', pipette: 'Pipette jaugée',
    burette: 'Burette', thiele: 'Tube de Thiele',
    mantle: 'Chauffe-ballon', stirrer: 'Plaque chauffante agitatrice', burner: 'Bec Bunsen', tripod: 'Trépied et toile métallique', bath: 'Cristallisoir (bain)', stand: 'Support', clamp: 'Pince', ring: 'Anneau de fer',
  },
  actions: {
    setups: 'Montages',
    undo: 'Annuler', redo: 'Rétablir', fit: 'Recentrer', templates: 'Modèles', clear: 'Nouveau',
    file: 'Fichier', open: 'Ouvrir…', save: 'Enregistrer', export: 'Exporter', png: 'Image PNG', svg: 'Image SVG', copy: 'Copier l’image',
  },
  zoom: { label: 'Zoom', in: 'Zoom avant', out: 'Zoom arrière' },
  files: {
    kept: 'Dessin gardé dans ce navigateur',
    saved: 'Enregistré : mecanisme.doublet.json, dans vos téléchargements.',
    copied: 'Image copiée : collez-la dans Word ou Google Docs.',
    copyFailed: 'Le navigateur a refusé la copie. Utilisez plutôt Fichier → Image PNG.',
    badFile: 'Ce fichier n’est pas un dessin de Doublet libre (.doublet.json, ou SVG exporté par l’app).',
    /** @param {string} name */
    opened: (name) => `Ouvert : ${name}`,
  },
  /** How to use each tool, shown in the panel when nothing is selected: two or three steps. */
  steps: {
    select: [
      'Glissez une molécule pour la déplacer (Alt : l’atome seul), ou le fond pour sélectionner ce qu’il entoure.',
      'Cliquez sur un objet pour le régler dans ce panneau, ou encadrez une molécule pour la nettoyer ou la nommer ; Maj + clic ajoute à la sélection.',
      'Espace + glisser déplace la vue ; la molette zoome.',
    ],
    selectTouch: [
      'Glissez une molécule pour la déplacer, ou le fond pour sélectionner ce qu’il entoure.',
      'Touchez un objet pour le régler dans ce panneau, ou encadrez une molécule pour la nettoyer ou la nommer.',
      'Deux doigts : pincer pour zoomer, glisser pour déplacer la vue.',
    ],
    selectSetup: [
      'Glissez une pièce pour déplacer tout son montage, ou le fond pour sélectionner ce qu’il entoure.',
      'Touchez une pièce pour la tourner ou la détacher dans ce panneau.',
    ],
    bond: [
      'Choisissez le type dans la petite fenêtre à côté de l’outil.',
      'Cliquez sur le fond ou sur un atome : la liaison part de là. Sur une liaison déjà dessinée, elle prend ce type (en simple : son ordre change).',
      'Un coin part étroit de l’atome de départ ; recliquez-le pour le retourner.',
    ],
    chain: [
      'Glissez depuis un atome ou depuis le fond.',
      'La chaîne suit en zigzag : un atome tous les 35 points environ.',
    ],
    ring: [
      'Choisissez la taille dans la petite fenêtre à côté de l’outil, ou tapez 3 à 8.',
      'Cliquez sur le fond pour un cycle seul, sur une liaison pour un cycle accolé, sur un atome pour l’y accrocher.',
    ],
    atom: [
      'Choisissez l’élément dans la petite fenêtre à côté de l’outil.',
      'Cliquez sur le fond pour poser un atome seul, sur un atome pour changer son élément.',
      'Les H implicites s’ajoutent seuls.',
    ],
    group: [
      'Choisissez le groupe dans la petite fenêtre à côté de l’outil.',
      'Cliquez sur un atome : le groupe s’y accroche, dessiné en entier, dans la direction libre.',
    ],
    lonePair: [
      'Choisissez Doublet ou Électron seul dans la petite fenêtre à côté de l’outil.',
      'Cliquez sur un atome ; Maj + clic donne l’autre choix.',
      'Ils se placent dans l’espace libre ; glissez-les pour les faire tourner autour de l’atome.',
    ],
    charge: [
      'Choisissez +1 ou −1 dans la petite fenêtre à côté de l’outil.',
      'Cliquez sur un atome ; Maj + clic donne l’autre signe. Les H implicites s’ajustent.',
    ],
    partial: [
      'Choisissez δ+ ou δ− dans la petite fenêtre à côté de l’outil.',
      'Cliquez sur un atome pour le poser, recliquez pour l’enlever ; Maj + clic donne l’autre signe.',
      'Glissez le δ pour le faire tourner autour de l’atome.',
    ],
    curved: [
      'Choisissez 2 électrons ou 1 électron (demi-flèche) dans la petite fenêtre à côté de l’outil.',
      'Glissez d’un doublet (ou de son atome) ou d’une liaison vers un atome, une liaison, ou le milieu de deux atomes pour une liaison qui se forme. Maj : l’autre choix.',
      'Sélectionnée, la flèche se courbe avec ses poignées carrées.',
    ],
    rxn: [
      'Choisissez le type dans la petite fenêtre à côté de l’outil : réaction, équilibre, résonance…',
      'Glissez sur le fond pour tracer la flèche ; un clic donne une flèche de longueur standard.',
      'Écrivez ensuite ses conditions dans ce panneau, où le type se change aussi.',
    ],
    text: [
      'Cliquez sur le fond pour poser un « + ».',
      'Changez le texte et sa taille dans ce panneau.',
    ],
    callout: [
      'Glissez de n’importe où vers ce que vous montrez : une pièce, un texte ou un endroit du dessin.',
      'Chaque bout suit la pièce ou le texte qu’il touche, même déplacé ou tourné.',
      'Sélectionnée, la flèche se courbe avec ses poignées carrées.',
    ],
    erase: [
      'Cliquez sur un objet pour l’effacer.',
      'Annuler (Ctrl+Z) le remet.',
    ],
    highlight: [
      'Touchez chaque liaison de la chaîne principale : un trait jaune la surligne.',
      'Retouchez une liaison surlignée pour l’effacer.',
    ],
    number: [
      'Touchez le carbone 1, à un bout de la chaîne surlignée : elle se numérote depuis lui.',
      'Touchez l’autre bout pour inverser ; sur un cycle, retouchez le 1.',
    ],
    synthesis: [
      'Choisissez la pièce dans la petite fenêtre à côté de l’outil.',
      'Touchez le fond pour la poser.',
      'Touchez le rodage libre d’une pièce pour l’y emboîter.',
    ],
    distillation: [
      'Choisissez la pièce dans la petite fenêtre à côté de l’outil.',
      'Touchez le fond pour la poser.',
      'Touchez le rodage libre d’une pièce pour l’y emboîter : elle en prend l’angle.',
    ],
    separation: [
      'Choisissez la pièce dans la petite fenêtre à côté de l’outil.',
      'Touchez le fond pour la poser.',
      'Touchez le goulot d’une fiole pour y mettre une tige, un entonnoir pour y mettre le papier ; le pistolet à air chaud se pose librement.',
    ],
    glassware: [
      'Choisissez la pièce dans la petite fenêtre à côté de l’outil.',
      'Touchez le fond pour la poser.',
      'Touchez le dessus d’une plaque ou d’un trépied pour l’y mettre, le goulot d’un récipient pour y plonger une pipette ou une burette.',
    ],
    heating: [
      'Choisissez la pièce dans la petite fenêtre à côté de l’outil.',
      'Touchez le fond pour la poser, ou sous un ballon ou un cristallisoir pour l’y placer.',
      'Bec Bunsen, support, pince et anneau se placent librement.',
    ],
  },
  status: {
    hover: {
      atom: 'Atome : tapez son symbole (B pour Br, L pour Cl), + ou − pour la charge, Suppr pour l’effacer.',
      bond: 'Liaison : 1, 2 ou 3 pour l’ordre, W pour un coin plein, H pour un coin haché, Suppr pour l’effacer.',
      mark: 'Glissez pour faire tourner autour de l’atome ; Suppr pour effacer.',
      charge: 'Glissez la charge pour la faire tourner autour de l’atome.',
      curved: 'Flèche courbe : cliquez pour la sélectionner, puis courbez-la avec ses poignées carrées.',
      handle: 'Glissez la poignée pour changer la courbure.',
      rxn: 'Flèche de réaction : cliquez pour régler son type et ses conditions, glissez pour la déplacer.',
      text: 'Texte : glissez pour le déplacer.',
      piece: 'Pièce : glissez pour déplacer tout le montage ; près d’une pièce compatible, elle s’y emboîte.',
      loosePiece: 'Pièce libre : glissez pour la placer ; elle ne s’emboîte à aucune pièce.',
    },
    // In a nomenclature exercise, the help of the tool that marks a name, while it is chosen (SPEC, Annotations).
    tools: {
      highlight: 'Surligneur : touchez chaque liaison de la chaîne principale ; retouchez-en une pour l’effacer.',
      number: 'Numérotation : touchez le carbone 1 de la chaîne surlignée ; sur un cycle, retouchez-le pour inverser.',
    },
    // A touch that marks nothing, and why.
    marks: {
      bond: 'Le Surligneur se pose sur une liaison : touchez le milieu d’un trait.',
      none: 'Surlignez d’abord la chaîne principale, avec le Surligneur.',
      branched: 'La partie surlignée se ramifie : gardez-en une seule chaîne pour la numéroter.',
      middle: 'Le 1 va à un bout de la chaîne surlignée, pas en son milieu.',
    },
    cleanUp: 'Des cycles pontés : l’app ne sait pas nettoyer cette molécule.',
    // Why Nommer gives no name (SPEC, Nommer une molécule).
    naming: {
      octet: 'Corrigez d’abord le dessin : un atome a plus de 8 électrons.',
      ion: 'Un ion ou un radical ne se nomme pas ici.',
      scope: 'Cette molécule sort du cours : l’app ne la nomme pas.',
      undecided: 'Le manuel ne tranche pas entre deux noms pour cette molécule.',
    },
  },
  panel: {
    toolTitle: 'Outil',
    howTo: 'Comment faire',
    checkTitle: 'Vérification',
    setupTip: 'Un montage tout fait ? Reflux, distillation simple et Dean-Stark sont dans Modèles.',
    /** @param {{atoms: unknown[], bonds: unknown[], curvedArrows: unknown[]}} d */
    counts: (d) => [count(d.atoms.length, 'atome'), count(d.bonds.length, 'liaison'), count(d.curvedArrows.length, 'flèche courbe', 'flèches courbes')].join(' · '),
    /** @param {{apparatus: unknown[], texts: unknown[]}} d */
    setupCounts: (d) => `${count(d.apparatus.length, 'pièce')} · ${count(d.texts.length, 'texte')}`,
    newsTitle: 'Nouveautés',
    phaseItems: [
      'Molécules selon les règles de base de l’IUPAC : liaisons, chaînes, cycles, atomes, groupes.',
      'Modèles : SN2, SN1, E2, E1, addition électrophile, addition nucléophile sur un carbonyle.',
      'Doublets, charges, δ, flèches courbes accrochées aux électrons, flèches de réaction.',
      'Avertissements : octet dépassé, flèche inversée, charge non conservée, résonance mal employée.',
      'Fichier : enregistrer, ouvrir, exporter en PNG ou en SVG, copier l’image.',
      'Mode Montage : 37 pièces de verrerie qui s’emboîtent aux rodages, pour dessiner reflux, distillation, filtration, extraction et titrage.',
      'Menu Exercice, Nomenclature : des séries de dix molécules à nommer ou à dessiner, des alcanes aux cétones, corrigées règle par règle selon le manuel, avec la solution numérotée.',
      'Menu Exercice, Mécanismes : l’addition de HX, l’hydratation acide, l’addition de X₂ (par l’ion ponté) et l’hydrobromation radicalaire (en demi-flèches, comme la figure 7.12) des alcènes à compléter (les flèches, les structures, le mécanisme complet ou le produit majeur), choisies dans les menus Réaction et Style, avec un retour précis sur chaque erreur.',
      'Mécanismes, réactions sans mécanisme : hydroboration, hydrogénation, oxydations douce et forte, ozonolyse. Dessinez le produit, choisissez les conditions, ou retrouvez l’alcène de départ ; le retour dit ce que donnerait votre réponse.',
      'Mécanismes, alcynes : l’addition de HX à compléter, 1 ou 2 éq., sur deux lignes comme la figure 7.35, celle de Br₂ (l’ion ponté à la première addition, un carbocation à la deuxième), l’hydratation suivie de la tautomérie de l’énol, et l’ion acétylure qui allonge la chaîne par un halogénure ou par un aldéhyde ou une cétone ; hydrogénation, hydroboration-oxydation et oxydation, sous leur propre en-tête du menu Réaction. Les acides ont maintenant leur nom (acide propanoïque).',
      'Mécanismes, stéréo sur un cycle : H₂, l’hydroboration et KMnO₄ dilué s’additionnent du même côté (syn), X₂ de part et d’autre (anti). Montrez-le par des coins pleins et hachés (outil Liaison), le cycle à plat ; un seul énantiomère suffit. Simple sur un coin le rend simple.',
      'Mécanismes, alcynes réduits à moitié : le catalyseur de Lindlar donne l’alcène cis, Na dans NH₃ l’alcène trans (figure 7.37), nommés (Z) ou (E) ; la géométrie de l’alcène est corrigée, comme celle du dibromoalcène de Br₂ à 1 éq.',
      'Mécanismes, alcanes : l’halogénation radicalaire (chapitre 6), Cl₂ et Br₂ en alternance, en demi-flèches sur trois lignes (amorçage, propagation). Dessinez le produit majoritaire : la chloration compte chaque sorte de H (nombre × vitesse 1,0 ; 3,8 ; 5,0), la bromation passe par le radical le plus stable ; un produit minoritaire a son retour, et la solution donne les pourcentages.',
      'Mécanismes, composés halogénés (chapitre 9), sous leur propre en-tête du menu Réaction : la SN2 en une étape (HO⁻, CH₃O⁻, CH₃CH₂O⁻, I⁻, CN⁻ ou HS⁻ ; NH₃ en excès en deux, par l’ion alkylammonium) et la SN1 en trois, par le carbocation (solvolyse par H₂O ou un alcool) ; l’E2 et l’E1, dont le produit majoritaire suit la règle de Zaïtsev, l’isomère E quand l’alcène en a deux ; et « Substitution ou élimination ? » : choisir la voie d’après les conditions (le tableau Compétition SN/E de l’examen), puis dessiner le produit. La déshydrohalogénation double donne l’alcyne (NaNH₂ en excès), et les réactifs de Grignard l’alcane, l’alcool ou l’acide (H₂O, un aldéhyde, une cétone, l’oxirane, CO₂, un ester), en réactions globales.',
      'Mécanismes, alcools (chapitre 10), sous leur propre en-tête du menu Réaction : un alcool secondaire ou tertiaire + HCl, HBr ou HI, en trois étapes (SN1) : H₃O⁺ protone l’OH, l’eau part, puis X⁻ attaque le carbocation ; un alcool primaire + HBr ou HI (SN2), ou + HCl avec ZnCl₂ et chauffage (test de Lucas), Zn étant un nouvel élément de l’outil Atome ; la déshydratation par H₂SO₄ concentré et chauffage, comme le tableau Compétition SN/E des alcools de l’examen : E1 d’un alcool secondaire ou tertiaire (règle de Zaïtsev), E2 d’un alcool primaire, où H₂SO₄ se dessine en entier ; l’oxydation douce (PCC, Swern) jusqu’à l’aldéhyde ou forte (Jones, KMnO₄, K₂Cr₂O₇) jusqu’à l’acide, en réactions globales.',
      'Menu Exercice, Synthèses : des voies de synthèse (section 7.8), faites comme sur papier. Une molécule de départ, le produit au bout : touchez chaque flèche pour choisir ses conditions, et dessinez la molécule qu’elles donnent dans la case qui suit ; « + Étape » ajoute une flèche. Toute voie dont chaque étape est juste est juste. Et des casse-têtes (menu Type) : une carte de réactions autour d’une molécule, chaque flèche avec ses conditions ; dessinez la molécule de chaque lettre.',
      'Interface revue : ce panneau explique chaque outil ; boutons de zoom ; Copier l’image en haut à droite. Doublet, Charge, δ, Flèche courbe et Flèche de réaction ont leur petite fenêtre. L’outil δ pose le signe choisi, et un second clic l’enlève.',
    ],
    shortcutsTitle: 'Raccourcis clavier',
    shortcuts: [
      'Ctrl+Z, Ctrl+Y : annuler, rétablir',
      'Ctrl+S, Ctrl+O : enregistrer, ouvrir',
      'Ctrl+C, Ctrl+V : copier, coller la sélection (sans sélection, Ctrl+C copie l’image)',
      'Suppr : effacer ce qui est survolé ou sélectionné ; Échap : désélectionner',
      'Espace + glisser : déplacer la vue ; molette : zoomer',
      'Lettre affichée sur un outil : le choisir',
    ],
    nextTitle: 'Ensuite',
    nextItems: [
      'Mode exercice préparé par le prof, mode présentation, tablette, interface en anglais.',
    ],
    titles: {
      atom: 'Atome', bond: 'Liaison', mark: 'Annotation', charge: 'Charge formelle',
      curved: 'Flèche courbe', handle: 'Flèche courbe', callout: 'Flèche', rxn: 'Flèche de réaction', text: 'Texte',
    },
    selectionTitle: 'Sélection',
    escHint: 'Échap pour désélectionner',
    activeTool: 'Outil actif :',
    seeHelp: 'voir l’aide',
    element: 'Élément',
    charge: 'Charge formelle',
    chargeMinus: 'Charge −1',
    chargePlus: 'Charge +1',
    lonePairs: 'Doublets libres',
    hydrogens: 'H implicites',
    bondKind: 'Type de liaison',
    keysAtom: 'Au clavier : tapez son symbole (B pour Br, L pour Cl), + ou − pour la charge.',
    keysBond: 'Recliquez le coin choisi pour le retourner. Au clavier : 1, 2, 3, W ou H.',
    addLonePair: 'Ajouter un doublet',
    removeLonePair: 'Retirer un doublet',
    electrons: 'Électrons',
    electronsTwo: 'Pleine',
    electronsOne: 'Demi-flèche',
    bendHint: 'Glissez ses poignées carrées pour la courber.',
    sign: 'Signe',
    source: 'Source',
    target: 'Cible',
    resetBend: 'Courbure par défaut',
    kind: 'Type',
    above: 'Au-dessus (réactifs, catalyseur)',
    below: 'En dessous (solvant, température, durée)',
    formatHint: 'H2O devient H₂O ; ^+ met en exposant ; Entrée ajoute une ligne, pour les étapes « 1. … 2. … ».',
    insert: 'Insérer',
    textLabel: 'Texte',
    textSize: 'Taille',
    smaller: 'Plus petit',
    bigger: 'Plus grand',
    textHint: 'Glissez le texte pour le déplacer. Les chiffres qui suivent un symbole passent en indice : H2O devient H₂O.',
    rotate: 'Orientation',
    turnLeft: 'Tourner de −15°',
    turnRight: 'Tourner de +15°',
    detach: 'Détacher du montage',
    pieceHint: 'Glissez-la pour déplacer tout le montage ; près d’une pièce compatible, elle s’y emboîte.',
    looseHint: 'Glissez-la pour la placer : elle ne s’emboîte à aucune pièce.',
    remove: 'Supprimer',
    copy: 'Copier',
    paste: 'Coller',
    markNames: { lonePair: 'Doublet libre', radical: 'Électron célibataire', partial: 'Charge partielle' },
    rotateHint: 'Glissez-la dans le dessin pour la faire tourner autour de son atome.',
    /** @param {number} n */
    group: (n) => `${n} éléments sélectionnés`,
    groupHint: 'Glissez l’un d’eux pour les déplacer ensemble. Suppr pour les effacer, Ctrl+C puis Ctrl+V pour les copier.',
    // A whole molecule framed, redrawn with the textbook's lengths and angles (SPEC, Nettoyer une molécule), or named
    // under itself (SPEC, Nommer une molécule).
    cleanUp: 'Nettoyer',
    name: 'Nommer',
    wholeMolecule: 'Pour nettoyer ou nommer une molécule, encadrez-la entière, sans rien d’autre.',
    // In an exercise where molecules are drawn, under Nettoyer greyed (SPEC, Nettoyer une molécule).
    cleanHint: 'Nettoyer : encadrez la molécule entière avec la Sélection.',
  },
  groupNames: { Ph: 'Ph', OMe: 'OMe', OEt: 'OEt', CO2H: 'CO₂H', CHO: 'CHO', CN: 'CN', NO2: 'NO₂', OAc: 'OAc', Boc: 'Boc' },
  setupNames: { reflux: 'Montage à reflux', distillation: 'Distillation simple', deanStark: 'Dean-Stark' },
  setupLabels: { waterIn: 'entrée d’eau', waterOut: 'sortie d’eau' },
  templateNames: {
    sn2: 'SN2 : bromoéthane + HO⁻',
    sn1: 'SN1 : bromure de tert-butyle + H₂O',
    e2: 'E2 : bromoéthane + HO⁻',
    e1: 'E1 : bromure de tert-butyle + H₂O',
    electrophilicAddition: 'Addition électrophile : propène + HBr',
    carbonylAddition: 'Addition nucléophile sur la propanone',
  },
  warnings: {
    /** @param {number} n */
    title: (n) => (n === 1 ? '1 avertissement' : `${n} avertissements`),
    none: 'Aucun problème repéré : octets, sens des flèches et charges sont cohérents.',
    /** @param {{element: string, electrons: number}} p */
    octet: (p) => `${p.element} porte ${p.electrons} électrons : c’est plus que l’octet (8 au plus, sauf pour S, P et I).`,
    arrowDirection: () => 'Flèche probablement inversée : elle part d’un atome chargé + ou arrive sur un atome chargé −. Les électrons vont du site riche vers le site pauvre.',
    mixedCharges: () => 'Charges formelles et charges partielles sur la même molécule : n’en montrez qu’une sorte (IUPAC GR-5.6).',
    /** @param {{left: number, right: number}} p */
    charge: (p) => `Charge totale ${signed(p.left)} avant la flèche et ${signed(p.right)} après : elle doit se conserver.`,
    resonance: () => '↔ relie des formes de résonance, qui gardent les mêmes atomes et les mêmes liaisons σ. Pour une réaction, utilisez → ou ⇌.',
  },
  kinds: {
    forward: 'Réaction', equilibrium: 'Équilibre', resonance: 'Résonance', retro: 'Rétrosynthèse', noReaction: 'Pas de réaction',
  },
  anchor: {
    /** @param {string} el */ lonePair: (el) => `doublet de ${el}`,
    /** @param {string} el */ radical: (el) => `électron de ${el}`,
    /** @param {string} x @param {string} y */ bond: (x, y) => `liaison ${x}–${y}`,
    /** @param {string} el */ atom: (el) => `atome ${el}`,
    /** @param {string} x @param {string} y */ between: (x, y) => `nouvelle liaison ${x}–${y}`,
    unknown: 'introuvable',
  },
  // Vocabulary of the names the exercises check (textbook, ch. 2, section 2.5).
  naming: {
    // Chain stems by number of carbons, from one (tableau 2.3).
    stems: ['méth', 'éth', 'prop', 'but', 'pent', 'hex', 'hept', 'oct', 'non', 'déc', 'undéc', 'dodéc', 'tridéc', 'tétradéc', 'pentadéc', 'hexadéc'],
    // Multiplying prefixes by count (tableau 2.5).
    multipliers: ['', '', 'di', 'tri', 'tétra', 'penta', 'hexa', 'hepta', 'octa', 'nona', 'déca'],
    halo: { F: 'fluoro', Cl: 'chloro', Br: 'bromo', I: 'iodo' },
    isopropyl: 'isopropyl', isobutyl: 'isobutyl', secButyl: 'sec-butyl', tertButyl: 'tert-butyl',
    // Written in italics and left out of the alphabetical order (2.5.1, règle 3d).
    italic: ['sec-', 'tert-'],
    cyclo: 'cyclo', ane: 'ane', yl: 'yl', ene: 'ène', yne: 'yne',
    // -ène before a single -yne: hex-1-én-5-yne (2.5.5).
    en: 'én',
    // Benzene rings (2.5.6, tableaux 2.6 and 2.7): the parents, the prefixes, o-, m-, p- by the second locant.
    benzene: 'benzène', toluene: 'toluène', nitro: 'nitro', phenyl: 'phényl', benzyl: 'benzyl',
    omp: { 2: ['o', 'ortho'], 3: ['m', 'méta'], 4: ['p', 'para'] },
    // A group alone on a benzene ring that gives it a familiar name, at locant 1 (tableau 2.7).
    retained: [
      { prefix: 'méthyl', word: 'toluène', group: 'Le méthyle' },
      { prefix: 'méthoxy', word: 'anisole', group: 'Le groupe méthoxy' },
      { prefix: '', word: 'phénol', group: 'Le groupe OH' },
      { prefix: '', word: 'benzaldéhyde', group: 'Le groupe CHO' },
      { prefix: '', word: 'acétophénone', group: 'Le groupe COCH₃' },
    ],
    phenol: 'phénol', benzaldehyde: 'benzaldéhyde', acetophenone: 'acétophénone',
    // Ketones (2.5.10): -one, oxo- below an aldehyde; acétone, the familiar name the textbook does not accept.
    one: 'one', oxo: 'oxo', acetone: 'acétone',
    // Aldehydes (2.5.9): -al, -carbaldéhyde on a ring, hydroxy- below them; familiar names by carbons, from one.
    al: 'al', carbaldehyde: 'carbaldéhyde', hydroxy: 'hydroxy',
    familiarAldehydes: ['formaldéhyde', 'acétaldéhyde', 'propionaldéhyde', 'butyraldéhyde', 'valéraldéhyde'],
    // Alcohols (2.5.8): the suffix, and the familiar names the textbook does not accept (alcool isopropylique).
    ol: 'ol', alcohol: 'alcool', ique: 'ique',
    // Annexe C (12.1.5, 12.1.7, 12.1.9), for the products of chapter 9: -amine, -thiol, -nitrile, -carbonitrile on a ring.
    amine: 'amine', thiol: 'thiol', nitrile: 'nitrile', carbonitrile: 'carbonitrile',
    // Ethers (2.5.7, tableau 2.8): alkoxy up to butoxy, then alkyloxy; « oxyde de … et de … » for a simple ether.
    oxy: 'oxy', oxide: 'oxyde', of: 'de ', ofElided: 'd’', and: 'et',
    // Before a multiplied -ène: buta-1,3-diène (2.5.4).
    euphonic: 'a',
    // What a wrong name breaks, by rule (namer.wrongNames), with the textbook section.
    rules: {
      chain: 'La chaîne principale est la plus longue chaîne de carbones (2.5.1).',
      branches: 'Entre deux chaînes aussi longues, la chaîne principale est celle qui porte le plus de ramifications (2.5.1).',
      ringChain: 'Un cycle est la chaîne principale s’il compte plus de carbones que la plus longue chaîne ; sinon, il devient un substituant cycloalkyle (2.5.2).',
      numbering: 'On numérote dans le sens qui donne les plus petits indices à l’ensemble des substituants (2.5.1).',
      sum: 'Les indices se comparent au premier chiffre qui diffère, jamais en les additionnant (2.5.1).',
      alphabeticalNumbering: 'À indices égaux, le plus petit va au substituant cité en premier selon l’ordre alphabétique (2.5.1).',
      alphabetical: 'Les substituants se citent par ordre alphabétique, sans compter di-, tri-, sec- ni tert- ; iso- compte (2.5.1).',
      multiplier: 'Des substituants identiques se regroupent : leurs indices, puis di-, tri-, tétra- devant leur nom (2.5.1).',
      locant: 'Un seul substituant sur un cycle ou sur l’éthane ne prend pas d’indice (2.5.2).',
      unsaturationFirst: 'La numérotation donne d’abord les plus petits indices aux liaisons doubles, avant les substituants (2.5.4).',
      bothLocants: 'On écrit seulement l’indice du premier carbone d’une liaison double ou triple : pent-2-ène, hex-1-yne (2.5.4).',
      eneFirst: 'À égalité d’indices, le plus petit va à la liaison double, citée avant la triple : hex-1-én-5-yne (2.5.5).',
      alkoxy: 'Jusqu’à 4 carbones, on écrit alkoxy (méthoxy à butoxy) ; à partir de 5, alkyloxy (pentyloxy) (2.5.7).',
      principalFirst: 'La fonction prioritaire (alcool, aldéhyde, cétone) prend le plus petit indice, avant les liaisons multiples (2.5.8 à 2.5.10).',
      priority: 'Le suffixe va à la fonction prioritaire : aldéhyde, puis cétone, puis alcool ; l’OH devient alors hydroxy- et le C=O oxo- (figure 2.21).',
      olStem: 'Devant -ol ou -one, la chaîne garde son « an » : heptan-3-ol, pentan-2-one (2.5.8, 2.5.10).',
      ringLocant: 'Sur un cycle, une seule fonction -ol ou -one est en 1 : son indice ne s’écrit pas (cyclohexanone) (2.5.8, 2.5.10).',
      familiar: 'Nom familier : selon les règles de l’UICPA, on donne le nom systématique (2.5.8 à 2.5.10).',
      alLocant: 'L’aldéhyde est toujours en bout de chaîne, en 1 : son indice ne s’écrit pas (butanal) (2.5.9).',
      carbaldehyde: 'Le carbone du CHO ne fait pas partie du cycle : on ajoute -carbaldéhyde au nom du cycle (cyclohexanecarbaldéhyde) (2.5.9).',
      ringDoubleBond: 'Dans un cycle, les deux carbones de la liaison double portent des numéros qui se suivent : 1 et 2 (2.5.4).',
      // A parent a student highlights, beyond those wrongNames tries (namer.js, parentRule).
      principalChain: 'La chaîne principale porte la fonction prioritaire : l’OH, le CHO ou le C=O (2.5.8 à 2.5.10).',
      multiplesChain: 'La chaîne principale porte le plus de liaisons doubles et triples, même si elle est plus courte (2.5.4, 2.5.5).',
      retainedFirst: 'Dans un nom familier (toluène, phénol, benzaldéhyde…), le carbone qui porte le groupe du nom est le 1 (2.5.6).',
    },
    // How a right name is written, when it counts with a remark (naming/check.js).
    remarks: {
      accents: 'Attention aux accents.',
      commas: 'Les chiffres se séparent par des virgules (2.5.1).',
      hyphens: 'Un trait d’union sépare les chiffres des lettres (2.5.1).',
      punctuation: 'Vérifiez les virgules et les traits d’union (2.5.1).',
      elision: 'Attention aux voyelles de liaison : hex-4-én-2-ol, heptane-2,5-diol, buta-1,3-diène (2.5.4, 2.5.8).',
      retained: 'Juste selon l’IUPAC, mais le manuel attend le nom familier (2.5.6).',
    },
  },
  // Mechanism exercises (mechanism/check.js): what is wrong, by finding. A missing or misplaced arrow is told by
  // what it does: pi (π to the H of an acid), leaving (H–Y to Y), attack (a nucleophile to C⁺), base (water takes an
  // H of an oxonium); source and target name the species (Br⁻, H₂O; HBr, H₃O⁺), el the atom receiving the electrons.
  mechanism: {
    title: 'Exercice de mécanisme',
    /** @param {number} n */ seriesOf: (n) => `Série de ${n} mécanismes`,
    // The families of the catalogue (SPEC, Choisir la série), and their short names on its chips.
    families: { alkane: 'Alcanes', alkene: 'Alcènes', alkyne: 'Alcynes', halide: 'Composés halogénés', alcohol: 'Alcools', aromatic: 'Composés aromatiques' },
    familyShort: { alkane: 'Alcanes', alkene: 'Alcènes', alkyne: 'Alcynes', halide: 'Halogénés', alcohol: 'Alcools', aromatic: 'Aromatiques' },
    // The mixed series (SPEC, Séries mélangées), as the status line names them.
    mixes: {
      alkene: 'Toutes les réactions des alcènes', alkyne: 'Toutes les réactions des alcynes', halide: 'Toutes les réactions des composés halogénés',
      alcohol: 'Toutes les réactions des alcools', aromatic: 'Toutes les réactions des composés aromatiques', mech: 'Méli-mélo des mécanismes', all: 'Méli-mélo complet',
    },
    // The catalogue a series is chosen in, and the choice card of the panel (SPEC, Choisir la série).
    chooser: {
      title: 'Choisir une série', change: 'Changer', close: 'Fermer', jump: 'Aller à une famille',
      legend: 'Réaction dont on apprend le mécanisme', mark: 'Mécanisme à apprendre',
      practise: 'Ce que vous pratiquez', recommended: 'Recommandé', current: 'En cours',
      start: 'Commencer la série', keep: 'Continuer la série', allFamilies: 'Toutes les familles', mixCard: 'Toutes les réactions', mixed: 'Mélange',
      // How long a series is (SPEC, Dix ou vingt-cinq questions).
      length: 'Nombre de questions', /** @param {number} n */ questions: (n) => `${n} questions`,
      // Why a series holds 10 questions only (mechanism/generate.js, countsOf).
      onlyTen: /** @type {Record<string, string>} */ ({
        'mix-aromatic': '10 questions seulement : tout part du benzène, et la nitration et la sulfonation n’ont qu’un réactif.',
        'alcohole1-product': '10 questions seulement : peu d’alcools de 8 carbones au plus laissent, par E1, un choix entre deux alcènes ou entre E et Z.',
      }),
      /** @param {string} style */ styleOf: (style) => `Changer de style : ${style}`,
      // The search of the catalogue, what it found (said to a screen reader), and the details of a card it hides.
      search: 'Chercher une réaction', searchHint: 'Chercher : SN2, Lindlar, ozonolyse…', pickOne: 'Touchez une réaction pour voir ce que vous pouvez pratiquer.',
      /** @param {number} n */ found: (n) => (n ? `${n} résultat${n > 1 ? 's' : ''}` : 'Aucun résultat'),
      // After Commencer, until the first check of the new series: the series left, kept as it was.
      /** @param {string} series */ back: (series) => `Revenir à : ${series}`,
      /** @param {number} n */ chapter: (n) => `ch. ${n}`,
      /** @param {number} n */ chapterLong: (n) => `Chapitre ${n}`,
      /** @param {number} n */ count: (n) => `${n} réaction${n > 1 ? 's' : ''}`,
      // A mix's card and details say no length: 10 or 25 is chosen under them (SPEC, Dix ou vingt-cinq questions).
      /** @param {number} n */ mixLine: (n) => `Questions mélangées parmi ses ${n} réactions`,
      /** @param {number} n */ allLine: (n) => `Questions tirées au hasard parmi les ${n} réactions des six familles`,
      /** @param {number} n */ mechLine: (n) => `Questions parmi les ${n} réactions à mécanisme : flèches, structures ou complet`,
      /** @param {number} n */ drawnFamily: (n) => `Des questions dans le désordre, tirées au hasard parmi ${n} réactions : au plus deux fois la même par tranche de 10, jamais deux fois de suite.`,
      /** @param {number} n */ drawnOnce: (n) => `Des questions dans le désordre, tirées au hasard parmi ${n} réactions, sans en répéter une avant de les avoir toutes posées.`,
      asks: 'Ce que les questions demandent',
      /** @param {number} n */ askMech: (n) => `${n} réaction${n > 1 ? 's' : ''} à mécanisme : flèches, structures ou mécanisme complet.`,
      // The styles of the global reactions of a mix, those they have: the halides' have no Substrat.
      asksOf: { product: 'produit majeur', reagents: 'réactifs', substrate: 'substrat de départ' },
      /** @param {number} n @param {string[]} kinds */ askPlain: (n, kinds) => `${n} autre${n > 1 ? 's' : ''} : ${kinds.join(', ').replace(/, ([^,]*)$/, ' ou $1')}.`,
      askWay: '« Substitution ou élimination ? » : la voie et le produit.',
    },
    // What each style asks, said before the series starts.
    styleHelp: {
      progressive: 'Un peu de tout, du plus facile au plus difficile.',
      arrows: 'Les structures sont dessinées : tracez les flèches courbes de chaque étape.',
      structures: 'Dessinez chaque intermédiaire, puis le produit, entre les flèches de réaction.',
      complete: 'Dessinez tout : les flèches courbes, chaque intermédiaire, puis le produit.',
      product: 'Dessinez le ou les produits majeurs.',
      reagents: 'Choisissez les conditions qui mènent au produit.',
      substrate: 'Dessinez la molécule de départ.',
      pathway: 'Choisissez la voie (SN1, SN2, E1 ou E2), puis dessinez le produit majoritaire.',
    },
    // The line of conditions of each card of the catalogue: what the reaction's series write over the arrow, in the
    // same notation (SPEC, Choisir la série; to be checked by the teacher).
    cards: {
      alkanehalogenation: 'Cl₂ ou Br₂ (hν ou Δ)',
      hx: 'HCl, HBr ou HI', hydration: 'H₂O (H₂SO₄)', halogenation: 'Cl₂ ou Br₂', radical: 'HBr (ROOR)', hydroboration: '1) BH₃ 2) H₂O₂, OH⁻', hydrogenation: 'H₂, Pt',
      dihydroxylation: 'KMnO₄, H₂O, OH⁻', ozonolysis: '1) O₃ 2) Zn, H₃O⁺', cleavage: 'KMnO₄ conc., H₃O⁺, Δ ou 1) O₃ 2) H₂O₂, H₃O⁺',
      alkynehx: 'HCl ou HBr (1 ou 2 éq.)', alkynehalogenation: 'Br₂ (1 ou 2 éq.)', alkynehydration: 'H₂O (H₂SO₄, HgSO₄)',
      alkynealkylation: '1) NaNH₂, NH₃(l) 2) R–X (CH₃ ou 1°)', alkynecarbonyl: '1) NaNH₂, NH₃(l) 2) un aldéhyde ou une cétone 3) H₃O⁺',
      alkynehydrogenation: 'H₂ (excès), Pt', alkynelindlar: 'H₂, catalyseur de Lindlar', alkynesodium: 'Na(s), NH₃(l)', alkynehydroboration: '1) BH₃ 2) H₂O₂, OH⁻',
      alkyneoxidation: 'KMnO₄ conc., H₃O⁺, Δ ou 1) O₃ 2) H₂O',
      sn2: 'Nucléophile fort, solvant aprotique (DMF, DMSO, acétone)', sn1: 'H₂O ou un alcool', e2: 'Base forte, solvant aprotique, Δ', e1: 'H₂O ou un alcool, Δ',
      competition: 'Selon l’halogénure, le réactif et le solvant', dehydrohalogenation: 'NaNH₂ (excès), NH₃(l)',
      grignard: '1) Mg, Et₂O anhydre 2) un aldéhyde, une cétone, un ester, l’oxirane, CO₂ ou H₂O 3) H₃O⁺',
      alcoholsn1: 'HCl, HBr ou HI', alcoholsn2: 'HBr, HI ou HCl, ZnCl₂ (Δ)', alcohole1: 'H₂SO₄ conc. (Δ)', alcohole2: 'H₂SO₄ conc. (Δ)',
      alcoholmild: 'PCC, CH₂Cl₂ ou CH₃SOCH₃, ClCOCOCl, Et₃N (−60 °C)', alcoholstrong: 'CrO₃, K₂Cr₂O₇ ou KMnO₄, en milieu acide',
      aromatichalogenation: 'Cl₂ ou Br₂ + FeX₃ ou AlCl₃', nitration: 'HNO₃ + H₂SO₄', sulfonation: 'H₂SO₄ + H₂SO₄', alkylation: 'R–Cl + AlCl₃', acylation: 'RCOCl + AlCl₃',
    },
    reactions: {
      alkanehalogenation: 'Halogénation radicalaire',
      hx: 'Addition de HX', hydration: 'Hydratation acide', halogenation: 'Addition de X₂', radical: 'Hydrobromation radicalaire', hydroboration: 'Hydroboration-oxydation', hydrogenation: 'Hydrogénation catalytique',
      dihydroxylation: 'Oxydation douce (KMnO₄ dilué)', ozonolysis: 'Ozonolyse réductrice', cleavage: 'Oxydation forte (coupure)',
      alkynehx: 'Addition de HX', alkynehalogenation: 'Addition de Br₂', alkynehydration: 'Hydratation des alcynes',
      alkynealkylation: 'Élongation par un halogénure', alkynecarbonyl: 'Élongation par un aldéhyde ou une cétone', alkynehydrogenation: 'Hydrogénation des alcynes', alkynehydroboration: 'Hydroboration-oxydation des alcynes', alkyneoxidation: 'Oxydation des alcynes',
      alkynelindlar: 'Hydrogénation partielle (Lindlar)', alkynesodium: 'Réduction par Na dans NH₃',
      sn2: 'Substitution nucléophile (SN2)', sn1: 'Substitution nucléophile (SN1)', e2: 'Élimination (E2)', e1: 'Élimination (E1)', competition: 'Substitution ou élimination ?', dehydrohalogenation: 'Déshydrohalogénation double', grignard: 'Réactifs de Grignard',
      alcoholsn1: 'Alcool + HX (SN1)', alcoholsn2: 'Alcool + HX (SN2)', alcohole1: 'Déshydratation (E1)', alcohole2: 'Déshydratation (E2)',
      alcoholmild: 'Oxydation douce', alcoholstrong: 'Oxydation forte',
      aromatichalogenation: 'Halogénation', nitration: 'Nitration', sulfonation: 'Sulfonation', alkylation: 'Alkylation de Friedel-Crafts', acylation: 'Acylation de Friedel-Crafts',
      // A step of a synthesis, not a reaction of the menu: the ion alone, before what it attacks.
      acetylide: 'Formation de l’ion acétylure',
    },
    // Of a reaction, as a sentence names it: « le produit de l’hydratation acide ».
    of: {
      alkanehalogenation: 'de l’halogénation radicalaire',
      hx: 'de l’addition de HX', hydration: 'de l’hydratation acide', halogenation: 'de l’addition de X₂', radical: 'de l’hydrobromation radicalaire', hydroboration: 'de l’hydroboration-oxydation', hydrogenation: 'de l’hydrogénation',
      dihydroxylation: 'de l’oxydation douce', ozonolysis: 'de l’ozonolyse réductrice', cleavage: 'de l’oxydation forte',
      alkynehx: 'de l’addition de HX', alkynehalogenation: 'de l’addition de Br₂', alkynehydration: 'de l’hydratation',
      alkynealkylation: 'de l’élongation par un halogénure', alkynecarbonyl: 'de l’élongation par un aldéhyde ou une cétone', alkynehydrogenation: 'de l’hydrogénation', alkynehydroboration: 'de l’hydroboration-oxydation', alkyneoxidation: 'de l’oxydation',
      alkynelindlar: 'de l’hydrogénation partielle (catalyseur de Lindlar)', alkynesodium: 'de la réduction par Na dans NH₃',
      sn2: 'de la substitution nucléophile (SN2)', sn1: 'de la substitution nucléophile (SN1)', e2: 'de l’élimination (E2)', e1: 'de l’élimination (E1)', competition: 'de la voie majoritaire', dehydrohalogenation: 'de la déshydrohalogénation double', grignard: 'du réactif de Grignard',
      alcoholsn1: 'de la substitution (SN1) de l’alcool', alcoholsn2: 'de la substitution (SN2) de l’alcool',
      alcohole1: 'de la déshydratation (E1)', alcohole2: 'de la déshydratation (E2)',
      alcoholmild: 'de l’oxydation douce de l’alcool', alcoholstrong: 'de l’oxydation forte de l’alcool',
      aromatichalogenation: 'de l’halogénation du benzène', nitration: 'de la nitration', sulfonation: 'de la sulfonation',
      alkylation: 'de l’alkylation de Friedel-Crafts', acylation: 'de l’acylation de Friedel-Crafts',
    },
    // Over and under the arrow of a global reaction, as the textbook writes them (figures 7.15, 7.19, 7.26, 7.28,
    // 7.30, 7.31); a reaction with two ways to run it has both, the series takes turns.
    conditions: {
      // HX and the acid hydration, as a choice of the Réactifs style; X₂ in its inert solvent (figure 7.25).
      hx: [['HBr', '']], hydration: [['H₂O', 'H₂SO₄']], halogenation: [['Br₂', 'CH₂Cl₂']], radical: [['HBr', 'ROOR']],
      hydroboration: [['1) BH₃', '2) H₂O₂, OH⁻']], hydrogenation: [['H₂', 'Pt']], dihydroxylation: [['KMnO₄', 'H₂O, OH⁻']],
      ozonolysis: [['1) O₃', '2) Zn, H₃O⁺']], cleavage: [['KMnO₄ conc.', 'H₃O⁺, Δ'], ['1) O₃', '2) H₂O₂, H₃O⁺']],
      // The alkynes (figures 7.36 b, 7.37 a, 7.38).
      alkynehx: [['HBr (2 éq.)', '']], alkynehalogenation: [['Br₂ (2 éq.)', 'CH₂Cl₂']], alkynehydration: [['H₂O, H₂SO₄', 'HgSO₄']],
      alkynealkylation: [['1) NaNH₂, NH₃(l)', '2) bromométhane']], alkynecarbonyl: [['1) NaNH₂, NH₃(l)', '2) éthanal 3) H₃O⁺']], alkynehydrogenation: [['H₂ (excès)', 'Pt']], alkynehydroboration: [['1) BH₃', '2) H₂O₂, OH⁻']], alkyneoxidation: [['KMnO₄ conc.', 'H₃O⁺, Δ'], ['1) O₃', '2) H₂O']],
      // The controlled reductions (figure 7.37 b and c).
      alkynelindlar: [['H₂', 'catalyseur de Lindlar']], alkynesodium: [['Na(s)', 'NH₃(l)']],
      // The double dehydrohalogenation (figure 9.29); the other halide reactions write theirs with what they take
      // (generate.js WAYS).
      dehydrohalogenation: [['NaNH₂ (excès)', 'NH₃(l)']],
      // An alcohol's oxidation (figures 10.18 to 10.20, the summary p. 491): PCC or Swern; Jones, KMnO₄ or K₂Cr₂O₇.
      alcoholmild: [['PCC', 'CH₂Cl₂'], ['CH₃SOCH₃, ClCOCOCl', 'Et₃N, CH₂Cl₂, −60 °C']],
      alcoholstrong: [['CrO₃', 'H₂SO₄, acétone'], ['KMnO₄ conc.', 'H₃O⁺, Δ'], ['K₂Cr₂O₇', 'H₂SO₄, H₂O']],
    },
    // A product the namer leaves out (SPEC, Exercices de nomenclature, Hors programme), said by what it is.
    kinds: { acid: 'un acide carboxylique', bridged: 'l’ion ponté', radical: 'un radical', acetylide: 'l’ion acétylure' },
    // An acid named from its aldehyde's name, -al become -oïque (acide propanoïque).
    /** @param {string} stem */ acidName: (stem) => `acide ${stem}`,
    levels: { progressive: 'Progressif', arrows: 'Flèches à compléter', structures: 'Structures à compléter', complete: 'Mécanisme complet', product: 'Produit majeur', reagents: 'Réactifs à choisir', substrate: 'Substrat de départ', pathway: 'Voie et produit', mixed: 'Questions mélangées' },
    // On the pills of the catalogue, on a standing tablet.
    levelsShort: { progressive: 'Progressif', arrows: 'Flèches', structures: 'Structures', complete: 'Complet', product: 'Produit', reagents: 'Réactifs', substrate: 'Substrat', pathway: 'Voie' },
    /** @param {string} alkene @param {string} reagent */ reaction: (alkene, reagent) => `${alkene} + ${reagent}`,
    prompts: {
      arrows: 'Dessinez les flèches courbes de chaque étape, du doublet ou de la liaison vers l’atome qui reçoit les électrons.',
      structures: 'Dessinez ce qui se forme entre les flèches de réaction : chaque intermédiaire, puis le produit.',
      complete: 'Dessinez le mécanisme : les flèches courbes de chaque étape, chaque intermédiaire, puis le produit.',
      product: 'Dessinez le ou les produits majeurs après la flèche de réaction.',
      pathway: 'Choisissez la voie que prend la réaction, puis dessinez le produit majoritaire après la flèche de réaction.',
      // What the student starts from, by the reaction's family (reactions.js familyOf): drawn in Réactifs; in Substrat,
      // the answer, so no family (reported 2026-12-01: « l’alcyne de départ » before Na, NH₃ gave it away).
      /** @param {string} family */
      reagents: (family) => `Choisissez les conditions qui transforment ${STARTS[family]} en ce produit.`,
      substrate: 'Dessinez la molécule de départ avant la flèche de réaction.',
    },
    help: 'Une flèche courbe part d’un doublet ou d’une liaison : l’outil Doublet en ajoute un sur un ion ou sur l’eau. Un H visé par une flèche se dessine (outil Atome).',
    // The Produit and Substrat styles, where nothing moves electrons.
    helpDraw: 'Dessinez avec les outils Chaîne, Cycle, Liaison et Atome ; deux produits se dessinent côte à côte, un + entre eux n’est pas nécessaire.',
    // The Réactifs style: four conditions to touch.
    helpPick: 'Touchez les conditions de votre choix : le retour dit ce qu’elles donneraient.',
    // The Voie style: a path to touch, a product to draw, both checked by Vérifier.
    helpPathway: 'Touchez la voie de votre choix, dessinez le produit, puis Vérifier : la voie est corrigée d’abord, puis le produit.',
    // Over the reaction arrows, as in the textbook: figure 7.6 for HX, figure 7.13 for the global hydration.
    slow: 'Étape lente', fast: 'Étape rapide', acid: 'H₂SO₄', heat: 'Δ',
    // The reagent of an acid hydration, as the title writes it; an alkyne's with its catalyst (figure 7.36 a).
    water: 'H₂O (H₂SO₄)', waterMercury: 'H₂O (H₂SO₄, HgSO₄)', mercury: 'HgSO₄',
    // HBr with a peroxide (figure 7.12): the title of the item, what the arrows carry, the title of each line.
    radical: { reagent: 'HBr (ROOR)', peroxide: 'ROOR', energy: 'hν ou Δ', titles: ['Amorçage', 'Propagation, étape 1', 'Propagation, étape 2'] },
    // An aromatic substitution, step 2 (figures 8.8 and 8.11): the title of each line, of each step, of each state.
    aromatic: {
      lines: ['Étape 2 : substitution électrophile', 'Stabilisation de l’ion benzénium par résonance'],
      steps: ['Étape 2a', 'Étape 2b', 'Forme limite 1', 'Forme limite 2'],
      states: ['Réactifs', 'Ion benzénium', 'Produits', 'Forme limite 1', 'Forme limite 2', 'Forme limite 3'],
      // The conditions as the teacher's exam scheme writes them (« Schéma benzène »), by variant (generate.js WAYS).
      halogen: { BrFe: 'Br₂ + FeBr₃', ClFe: 'Cl₂ + FeCl₃', ClAl: 'Cl₂ + AlCl₃' },
      nitration: 'HNO₃ + H₂SO₄', sulfonation: 'H₂SO₄ + H₂SO₄',
      alkyl: { Me: 'CH₃Cl', Et: 'CH₃CH₂Cl', iPr: '(CH₃)₂CHCl', tBu: '(CH₃)₃CCl' },
      acyl: { Me: 'CH₃COCl', Et: 'CH₃CH₂COCl' },
      // The halides and acyl chlorides by name, as a solution says them: « le Cl du chloroéthane ».
      named: { Me: 'du chlorométhane', Et: 'du chloroéthane', iPr: 'du 2-chloropropane', tBu: 'du 2-chloro-2-méthylpropane', COMe: 'du chlorure d’éthanoyle', COEt: 'du chlorure de propanoyle' },
      aluminium: 'AlCl₃',
      // The product the namer leaves out (figure 8.13).
      sulfonic: 'acide benzènesulfonique',
    },
    // A Grignard reagent (table 9.12): each electrophile by its name, and the conditions over and under the arrow.
    grignard: {
      names: /** @type {Record<string, string>} */ ({ water: 'H₂O', methanal: 'méthanal', ethanal: 'éthanal', propanone: 'propanone', oxirane: 'oxirane', co2: 'CO₂', acetate: 'éthanoate de méthyle', propanoate: 'propanoate de méthyle' }),
      /** @param {string} x */
      // Diethyl ether as the teacher writes it (SPEC).
      conditions: (x) => ['1) Mg, Et₂O anhydre', x === 'water' ? '2) H₂O' : `2) ${fr.mechanism.grignard.names[x]} 3) H₂O, H₃O⁺`],
    },
    // The Voie style (the course's table, Compétition SN/E): the four paths to choose, then the product; a wrong path
    // told why, from the halide's class first (figure 9.10; no carbocation on a primary), from the table's case
    // otherwise, the minor path of that case said so.
    pathway: {
      names: PATHS,
      pick: 'Choisissez d’abord la voie : SN2, SN1, E2 ou E1.',
      row: ROW,
      /** @param {string} picked @param {string} right @param {string} cation @param {boolean} [heated] */
      wrong: (picked, right, cation, heated) => `${PATHS[picked]} ${picked === MINOR(right, cation, heated) ? 'se fait aussi, mais elle est minoritaire.' : 'n’est pas la voie majoritaire.'} ${
        picked === 'sn2' && cation === 'tertiary' ? 'Un composé tertiaire ne fait pas de SN2 : son carbone est trop encombré pour l’attaque du nucléophile (figure 9.10).'
          : ['sn1', 'e1'].includes(picked) && ['methyl', 'primary'].includes(cation) ? 'Un composé primaire ne forme pas de carbocation : ni SN1 ni E1.' : ROW(right, cation, heated)}`,
    },
    // An alcohol's reactions (chapter 10): HCl with ZnCl₂ for a primary (figure 10.9, the test de Lucas), ZnCl₂ over the arrow.
    // The dehydration's acid (figures 10.13 and 10.14), Δ written beside it or under the arrow.
    alcohol: { zinc: 'ZnCl₂', dilute: 'H₂SO₄ dilué', concentrated: 'H₂SO₄ conc.' },
    // The substitutions of a halide (chapter 9), by nucleophile: an SN2's reagent, Na⁺ left out of the drawing, and its
    // polar aprotic solvent (tables 9.2 and 9.9); an SN1's polar protic solvent, its nucleophile (figure 9.11).
    halide: {
      // NH₃ in excess has no solvent written (table 12.7).
      sn2: /** @type {Record<string, [string, string]>} */ ({ OH: ['NaOH', 'DMSO'], OCH3: ['CH₃ONa', 'DMF'], OCH2CH3: ['CH₃CH₂ONa', 'DMF'], I: ['NaI', 'acétone'],
        CN: ['NaCN', 'DMSO'], SH: ['NaSH', 'DMF'], NH3: ['NH₃ (excès)', ''] }),
      sn1: /** @type {Record<string, string>} */ ({ OH: 'H₂O', OCH3: 'CH₃OH', OCH2CH3: 'CH₃CH₂OH' }),
      // An E2's strong base, not crowded, and what is written over the arrow (figure 9.17, exercise 9.21).
      // In a polar aprotic solvent, heated: the course's table (Compétition SN/E), where figure 9.17 has ethanol.
      e2: /** @type {Record<string, [string, string]>} */ ({ OH: ['NaOH', 'DMSO, Δ'], OCH2CH3: ['CH₃CH₂ONa', 'DMF, Δ'] }),
      // An SN2's nucleophile or an E2's base, as the solution names it.
      ion: /** @type {Record<string, string>} */ ({ OH: 'HO⁻', OCH3: 'CH₃O⁻', OCH2CH3: 'CH₃CH₂O⁻', I: 'I⁻', CN: 'CN⁻', SH: 'HS⁻', NH3: 'NH₃' }),
    },
    // The two lines of two HX or two Br₂ on an alkyne (figure 7.35).
    additions: ['Première addition', 'Deuxième addition'],
    // HX or Br₂ on an alkyne, with its equivalents as the textbook writes them (figure 7.34, exercise 7.33).
    /** @param {string} reagent @param {boolean} once */ equivalents: (reagent, once) => `${reagent} (${once ? 1 : 2} éq.)`,
    // The two lines of an alkyne's hydration: to the enol, then its ketone.
    tautomerism: ['Hydratation', 'Tautomérie'],
    // The acetylide ion (figure 7.39): the conditions over and under the arrow, joined in the title; the title of each
    // line: the ion, then the SN2 or the addition to C=O and the protonation.
    acetylide: {
      base: '1) NaNH₂, NH₃(l)',
      // As steps of a synthesis, each on its own arrow: the base that makes the ion; an aldehyde or a ketone, then H₃O⁺.
      alone: ['NaNH₂', 'NH₃(l)'],
      /** @param {string} name */ carbonyl: (name) => [`1) ${name}`, '2) H₃O⁺'],
      /** @param {string} name what the ion attacks @param {boolean} carbonyl */
      then: (name, carbonyl) => `2) ${name}${carbonyl ? ' 3) H₃O⁺' : ''}`,
      // Not « SN2 »: a title is drawn as a formula, its 2 set below.
      titles: ['Ion acétylure', 'Substitution nucléophile', 'Addition au C=O', 'Protonation'],
    },
    restart: 'Recommencer',
    wrong: 'Pas tout à fait',
    // A step by its number, or by its title where the textbook names them (figure 7.12: Amorçage, Propagation…).
    /** @param {number} k @param {string[]} [titles] one per reaction arrow */ step: (k, titles) => titles?.[k - 1] ?? `Étape ${k}`,
    // A state by the steps around it (model.js regions): on one line, Réactifs, Après l’étape k, Produit; on several
    // lines (figure 7.12), each line's reactants and what its step gives; with titles, as the textbook names them.
    /** @param {number} k the state @param {{from: number, to: number}[]} steps @param {string[]} [titles] */
    state: (k, steps, titles) => {
      const before = steps.findIndex((s) => s.to === k), next = steps.findIndex((s) => s.from === k);
      if (titles) return before < 0 ? `${titles[next]}, réactifs` : next < 0 ? `${titles[before]}, produits` : `${titles[before]}, intermédiaire`;
      if (steps.every((s, i) => s.from === i)) return k === 0 ? 'Réactifs' : next < 0 ? 'Produit' : `Après l’étape ${k}`;
      return before < 0 ? `Réactifs de l’étape ${next + 1}` : `Après l’étape ${before + 1}`;
    },
    solution: {
      cations: { methyl: 'nullaire', primary: 'primaire', secondary: 'secondaire', tertiary: 'tertiaire' },
      // A product with an enantiomer: the addition on the other face of the ring gives it (stereo.js chiral).
      racemic: 'L’addition sur l’autre face donne son énantiomère, en même quantité : un mélange racémique.',
      hx: {
        /** @param {string} x @param {string} cation */
        first: (x, cation) => `Étape 1, lente : le doublet π de l’alcène (nucléophile) attaque le H de H${x} (électrophile, δ+) ; la liaison H–${x} se rompt et ses électrons partent avec le ${x}. Le H se lie au carbone de la double liaison qui porte le plus de H : il se forme le carbocation ${cation}, le plus substitué possible (Markovnikov).`,
        /** @param {string} x @param {string} product */
        second: (x, product) => `Étape 2, rapide : un doublet de ${x}⁻ (nucléophile) attaque le carbocation (électrophile). Produit : ${product}.`,
        /** @param {string} x @param {string} product */
        product: (x, product) => `Le H se lie au carbone de la double liaison qui porte le plus de H, et le ${x} au carbone le plus substitué (Markovnikov). Produit : ${product}.`,
      },
      // Acid hydration, as the textbook tells it (figure 7.14).
      hydration: {
        /** @param {string} cation */
        first: (cation) => `Étape 1 : dans l’eau, l’acide sulfurique donne l’ion hydronium (H₂SO₄ + H₂O → HSO₄⁻ + H₃O⁺). Le doublet π de l’alcène (nucléophile) attaque un H de H₃O⁺ (électrophile) ; la liaison H–O se rompt vers l’oxygène et libère H₂O. Le H se lie au carbone de la double liaison qui porte le plus de H : il se forme le carbocation ${cation}, le plus substitué possible (Markovnikov).`,
        second: () => 'Étape 2 : un doublet de H₂O (nucléophile) attaque le carbocation (électrophile) : il se forme un ion oxonium, dont l’oxygène à trois liaisons porte une charge +.',
        /** @param {string} product */
        third: (product) => `Étape 3, un équilibre acide-base : une molécule d’eau du solvant (la base) arrache un H de l’ion oxonium, et la liaison O–H se rompt vers l’oxygène. L’acide H₃O⁺ est régénéré. Produit : ${product}.`,
        /** @param {string} product */
        product: (product) => `En milieu acide (H₂SO₄), l’eau s’additionne : le H va sur le carbone de la double liaison qui porte le plus de H, et le groupe OH sur le carbone le plus substitué (Markovnikov). Produit : ${product}.`,
      },
      // Two HX on an alkyne, as figure 7.35 tells it.
      alkynehx: {
        /** @param {string} x @param {string} cation */
        first: (x, cation) => `Première addition : le doublet π de la triple liaison (nucléophile) attaque le H de H${x} (électrophile) ; la liaison H–${x} se rompt vers le ${x}. Le H se lie au carbone de la triple liaison qui porte le plus de H : il se forme le carbocation vinylique ${cation}, le plus substitué (Markovnikov). ${x}⁻ attaque ce carbocation : un halogénure vinylique.`,
        /** @param {string} x @param {string} product */
        second: (x, product) => `Deuxième addition : la double liaison qui reste attaque le H d’un second H${x}, le H toujours sur le carbone qui porte le plus de H. Le carbocation se forme sur le carbone qui porte déjà le ${x} : ses doublets le stabilisent par résonance. ${x}⁻ l’attaque : les deux ${x} sont sur le même carbone, un dihalogénure géminal. Produit : ${product}.`,
        /** @param {string} x @param {string} product */
        product: (x, product) => `Deux H${x} s’additionnent sur la triple liaison, chaque fois selon Markovnikov : les deux H vont sur le carbone qui porte le plus de H, les deux ${x} sur l’autre (dihalogénure géminal). Produit : ${product}.`,
        // One equivalent: the first addition only.
        /** @param {string} x @param {string} product */
        once: (x, product) => `Avec un seul équivalent de H${x}, une seule addition se fait, selon Markovnikov : le H sur le carbone de la triple liaison qui porte le plus de H, le ${x} sur l’autre ; il reste une double liaison (halogénure vinylique). Produit : ${product}.`,
      },
      // Two Br₂ on an alkyne: the bridged ion at the first addition only, as the course teaches it.
      alkynehalogenation: {
        first: () => 'Première addition, comme pour un alcène (figure 7.23) : la liaison Br–Br se polarise à l’approche de la triple liaison. Un doublet π attaque le Br le plus proche (δ+), et la liaison Br–Br se rompt vers l’autre Br, qui part en Br⁻. Le Br se lie au carbone qui porte le plus de H : il se forme un carbocation vinylique. Dans la même molécule, un doublet du Br attaque le carbone qui porte la charge + : l’ion bromonium, ponté. Br⁻ l’ouvre sur le carbone le plus substitué, du côté opposé au pont : les deux Br sont de part et d’autre de la double liaison (addition anti).',
        /** @param {string} product */
        second: (product) => `Deuxième addition : les deux Br déjà liés encombrent la double liaison, et un second ion ponté ne se forme pas ; l’addition passe par un carbocation classique. Le doublet π attaque un Br du second Br₂, qui se lie au carbone qui porte le plus de H ; la charge + reste sur le plus substitué, qui porte déjà un Br. Br⁻ attaque ce carbocation : chaque carbone porte deux Br. Produit : ${product}.`,
        /** @param {string} product */
        product: (product) => `Deux Br₂ s’additionnent sur la triple liaison : chacun de ses deux carbones reçoit deux Br. Produit : ${product}.`,
        /** @param {string} product */
        once: (product) => `Avec un seul équivalent de Br₂, une seule addition se fait, par l’ion ponté : un Br sur chaque carbone de la triple liaison, de part et d’autre (addition anti) ; il reste une double liaison. Produit : ${product}.`,
      },
      // The acetylide ion and the chain it grows (figure 7.39).
      acetylide: {
        ion: () => 'Ion acétylure : NH₂⁻ (de NaNH₂, une base forte ; Na⁺ ne participe pas) arrache le H de la triple liaison, assez acide pour cette base. La liaison C–H se rompt vers le carbone, qui garde le doublet : il se forme l’ion acétylure, un nucléophile, et NH₃.',
        /** @param {string} product */
        sn2: (product) => `Substitution (SN2) : le doublet de l’ion acétylure attaque le carbone lié à l’halogène, du côté opposé à l’halogène ; la liaison C–X se rompt vers l’halogène, qui part en ion halogénure. La chaîne s’allonge. Produit : ${product}.`,
        addition: () => 'Addition au C=O : le doublet de l’ion acétylure attaque le carbone du C=O, pauvre en électrons (δ+) ; le doublet π du C=O va vers l’oxygène : il se forme un ion alcoolate.',
        /** @param {string} product */
        protonation: (product) => `Protonation : l’ion alcoolate arrache un H de H₃O⁺ ; la liaison H–O se rompt vers l’oxygène et libère H₂O. Il se forme un alcool. Produit : ${product}.`,
        /** @param {string} product */
        halide: (product) => `NaNH₂ forme l’ion acétylure, qui remplace l’halogène de l’halogénure (SN2) : la chaîne s’allonge du côté du H de la triple liaison. Produit : ${product}.`,
        /** @param {string} product */
        carbonyl: (product) => `NaNH₂ forme l’ion acétylure, qui s’additionne sur le C=O ; H₃O⁺ protone ensuite l’ion alcoolate : un groupe OH sur le carbone voisin de la triple liaison. Produit : ${product}.`,
      },
      // An alkyne's hydration, then its enol's tautomerism as the course draws it.
      alkynehydration: {
        /** @param {string} cation */
        first: (cation) => `Hydratation, comme pour un alcène (figure 7.14) : le doublet π de la triple liaison attaque un H de H₃O⁺, qui se lie au carbone qui porte le plus de H ; il se forme le carbocation vinylique ${cation}, le plus substitué (Markovnikov). H₂O attaque ce carbocation : un ion oxonium. Une molécule d’eau du solvant lui arrache un H : il se forme un énol, un alcool sur un carbone de la double liaison, et H₃O⁺ est régénéré.`,
        /** @param {string} product */
        second: (product) => `Tautomérie, dans la même molécule : le doublet π de l’énol attaque le H du groupe OH, qui se lie à l’autre carbone de la double liaison ; les électrons de la liaison O–H forment la double liaison C=O. L’énol se réarrange ainsi en cétone, plus stable. Produit : ${product}.`,
        /** @param {string} product */
        product: (product) => `En milieu acide, avec HgSO₄, l’eau s’additionne sur la triple liaison selon Markovnikov : le groupe OH va sur le carbone qui porte le moins de H. L’énol formé se réarrange en cétone (tautomérie). Produit : ${product}.`,
      },
      // HBr with a peroxide, as figure 7.12 tells it.
      // An alkane's radical halogenation (figures 6.9, 6.10), then why its product is the major one (6.3.2).
      // A double dehydrohalogenation (9.6, figure 9.29): two E2, vicinal or geminal alike.
      /** @param {string} product */
      dehydrohalogenation: (product) => `NH₂⁻ (de NaNH₂ en excès), une base très forte, fait deux éliminations E2 de suite : chacune arrache un H d’un carbone et chasse un halogène du carbone voisin. La première donne un alcène qui garde un halogène, la seconde la triple liaison (figure 9.29). Produit : ${product}.`,
      // A Grignard reagent (9.8): its carbon a nucleophile, then what each electrophile gives (table 9.12).
      /** @param {string} e @param {string} product */
      grignard: (e, product) => (e === 'water' ? `R–MgX, une base très forte, arrache un H de l’eau : il reste R–H, l’alcane (figure 9.35). Produit : ${product}.`
        : `Le magnésium s’insère entre le carbone et l’halogène : R–MgX, dont le carbone devient nucléophile (inversion de polarité, figure 9.33). Il attaque ${({
          oxirane: 'un carbone de l’oxirane, qui s’ouvre ; après l’hydrolyse acide (H₃O⁺), l’alcool a deux carbones de plus',
          co2: 'le carbone de CO₂ ; après l’hydrolyse acide (H₃O⁺), l’acide carboxylique a un carbone de plus',
          acetate: 'le C=O de l’ester, deux fois : la cétone formée d’abord est attaquée par un second R–MgX ; après l’hydrolyse acide (H₃O⁺), l’alcool tertiaire porte deux fois R',
          propanoate: 'le C=O de l’ester, deux fois : la cétone formée d’abord est attaquée par un second R–MgX ; après l’hydrolyse acide (H₃O⁺), l’alcool tertiaire porte deux fois R',
        })[e] ?? `le carbone du C=O ${e === 'methanal' ? 'du méthanal : un alcool primaire' : e === 'ethanal' ? 'de l’aldéhyde : un alcool secondaire' : 'de la cétone : un alcool tertiaire'}, après l’hydrolyse acide (H₃O⁺)`}. Produit : ${product}.`),
      // The substitutions of a halide, flat: what a stereocentre would do is said, not asked (figures 9.9 and 9.12).
      halide: {
        /** @param {string} nu @param {string} product */
        sn2: (nu, product) => `En une seule étape (SN2) : ${nu}, un nucléophile fort, attaque le carbone lié à l’halogène, peu encombré, du côté opposé à l’halogène ; en même temps, la liaison C–X se rompt vers l’halogène, qui part en ion halogénure. Produit : ${product}.`,
        inversion: 'Si ce carbone était stéréogénique, sa configuration s’inverserait : l’attaque se fait du côté opposé à l’halogène (inversion de Walden, figure 9.9).',
        /** @param {string} cation */
        ionization: (cation) => `Étape lente : la liaison C–X se rompt seule ; l’halogène part avec le doublet, en ion halogénure, et laisse un carbocation ${cation}, stabilisé par ses groupes alkyles.`,
        /** @param {string} solvent */
        attack: (solvent) => `Étape rapide : ${solvent}, le solvant, un nucléophile faible, attaque le carbocation par un de ses doublets : il se forme un ion oxonium.`,
        /** @param {string} solvent @param {string} product */
        base: (solvent, product) => `Étape rapide : une autre molécule de ${solvent}, comme base, arrache un H de l’ion oxonium. Produit : ${product}.`,
        racemic: 'Le carbocation est plan : le solvant l’attaque par l’une ou l’autre face ; si le carbone était stéréogénique, il se formerait un mélange racémique (figure 9.12).',
        /** @param {string} nu @param {string} product */
        sn2Product: (nu, product) => `${nu} remplace l’halogène en une seule étape (SN2). Produit : ${product}.`,
        /** @param {string} solvent @param {string} product */
        sn1Product: (solvent, product) => `${solvent}, le solvant, remplace l’halogène, par un carbocation (SN1). Produit : ${product}.`,
        // NH₃ in excess (exemple 9.2, table 12.7): an SN2, then NH₃ again, the base, takes an H of the ammonium ion.
        ammonia: 'Étape 1 (SN2) : NH₃ attaque, par le doublet de son azote, le carbone lié à l’halogène, du côté opposé à l’halogène ; en même temps, la liaison C–X se rompt vers l’halogène. Il se forme un ion alkylammonium, chargé positivement.',
        /** @param {string} product */
        ammoniaBase: (product) => `Étape 2 : une autre molécule de NH₃, en excès, comme base, arrache un H de l’ion alkylammonium : il reste l’amine, et NH₄⁺. Produit : ${product}.`,
        /** @param {string} product */
        ammoniaProduct: (product) => `NH₃ remplace l’halogène (SN2), puis une autre molécule de NH₃, en excès, arrache un H de l’ion alkylammonium. Produit : ${product}.`,
        // The eliminations (figures 9.17 and 9.23), then Zaïtsev's rule, and Hofmann's, not asked (figure 9.18).
        /** @param {string} base @param {string} product */
        e2: (base, product) => `En une seule étape (E2) : ${base}, une base forte, arrache un H d’un carbone β, voisin du carbone lié à l’halogène ; la liaison C–H devient la liaison π de l’alcène et, en même temps, la liaison C–X se rompt vers l’halogène. Produit majoritaire : ${product}.`,
        /** @param {string} solvent @param {string} product */
        e1: (solvent, product) => `Étape rapide : ${solvent}, le solvant, une base faible, arrache un H d’un carbone β, voisin du carbocation ; la liaison C–H devient la liaison π de l’alcène. Produit majoritaire : ${product}.`,
        /** @param {string} base @param {string} product */
        e2Product: (base, product) => `${base}, une base forte, élimine un H et l’halogène de deux carbones voisins, en une étape (E2) : il se forme une double liaison. Produit majoritaire : ${product}.`,
        /** @param {string} solvent @param {string} product */
        e1Product: (solvent, product) => `Par un carbocation, ${solvent} arrache un H d’un carbone voisin (E1) : il se forme une double liaison. Produit majoritaire : ${product}.`,
        /** @param {string[]} minors */
        zaitsev: (minors) => (minors.length ? `Règle de Zaïtsev : l’alcène le plus substitué, qui a le moins de H sur sa double liaison, est majoritaire ; minoritaire : ${minors.join(', ')}.` : 'Les H des carbones β mènent tous au même alcène.'),
        hofmann: 'Avec une base encombrée, comme le tert-butanolate, l’alcène le moins substitué serait majoritaire (règle de Hofmann, figure 9.18).',
      },
      // The reactions of an alcohol (chapter 10): its OH, a poor leaving group, protonated first (10.3.1).
      // An aromatic substitution (figures 8.8 to 8.15): step 1, which the exercise gives done, then step 2.
      aromatic: {
        /** @param {string} x the halogen @param {string} m the metal */
        halogen: (x, m) => `Étape 1 (donnée) : ${m}${x}₃, un acide de Lewis, se lie à un ${x} de ${x}₂. La liaison ${x}–${x} se polarise, et le ${x} du bout devient très électrophile ; l’ion ${x}⁺ ne se forme pas (figure 8.11).`,
        nitration: 'Étape 1 (donnée) : H₂SO₄ protone HNO₃, qui perd une molécule d’eau : il se forme l’ion nitronium NO₂⁺, un électrophile très puissant (figure 8.12).',
        sulfonation: 'Étape 1 (donnée) : une molécule de H₂SO₄ en protone une autre, qui perd une molécule d’eau : il se forme l’ion HSO₃⁺, un électrophile puissant, et HSO₄⁻ (figure 8.13).',
        /** @param {string} name the halide, « du … » */
        primary: (name) => `Étape 1 (donnée) : AlCl₃, un acide de Lewis, se lie au Cl ${name}. La liaison C–Cl se polarise sans se rompre : un carbocation primaire serait trop instable (figure 8.14).`,
        /** @param {string} name the halide, « du … » @param {string} cation its class */
        cation: (name, cation) => `Étape 1 (donnée) : AlCl₃, un acide de Lewis, arrache le Cl ${name} : il se forme le carbocation ${cation} et AlCl₄⁻ (figure 8.14).`,
        /** @param {string} name the acyl chloride, « du … » */
        acylium: (name) => `Étape 1 (donnée) : AlCl₃ arrache le Cl ${name} : il se forme l’ion acylium, stabilisé par résonance, et AlCl₄⁻ (figure 8.15).`,
        // What a π bond of the ring attacks, as step 2a says it.
        electrophile: {
          /** @param {string} x @param {string} m */ halogen: (x, m) => `le ${x} du bout de ${x}–${x}–${m}${x}₃, rendu δ+ par induction`,
          nitration: 'l’azote de NO₂⁺', sulfonation: 'le soufre de HSO₃⁺', primary: 'le carbone lié au Cl du complexe avec AlCl₃, rendu δ+',
          cation: 'le carbocation', acylium: 'le carbone de l’ion acylium',
        },
        /** @param {string} e the electrophile */
        attack: (e) => `Étape 2a, lente : une double liaison du benzène (nucléophile) attaque l’électrophile, ${e}. Le cycle perd son aromaticité : il se forme l’ion benzénium, un carbocation secondaire.`,
        forms: 'L’ion benzénium est stabilisé par résonance : la charge + passe deux carbones plus loin d’une forme limite à l’autre, en ortho puis en para puis dans l’autre ortho du carbone sp³. Leur hybride porte une charge partielle + sur ces trois carbones.',
        /** @param {string} base @param {string} product */
        base: (base, product) => `Étape 2b, rapide : ${base}, la base, arrache le H du carbone sp³ ; la liaison C–H reforme la double liaison, et le cycle redevient aromatique. Produit : ${product}.`,
        why: 'La base arrache le H plutôt que d’attaquer le C⁺ : une addition ferait perdre l’aromaticité pour de bon (figure 8.10).',
        /** @param {string} catalyst */ catalyst: (catalyst) => `Le catalyseur ${catalyst} est régénéré.`,
        /** @param {string} conditions @param {string} product */
        product: (conditions, product) => `Avec ${conditions}, un H du benzène est remplacé : une substitution électrophile aromatique. Produit : ${product}.`,
      },
      alcohol: {
        protonation: 'Étape rapide : un doublet de l’oxygène de l’alcool capte un H de H₃O⁺ ; la liaison H–O se rompt vers l’oxygène et libère H₂O. Il se forme un ion alkyloxonium : l’OH, un mauvais groupe partant, devient H₂O, un bon groupe partant (10.3.1).',
        /** @param {string} cation */
        water: (cation) => `Étape lente : la liaison C–O se rompt seule ; l’eau part avec le doublet et laisse un carbocation ${cation}, stabilisé par ses groupes alkyles.`,
        /** @param {string} x @param {string} product */
        attack: (x, product) => `Étape rapide : un doublet de ${x}⁻ attaque le carbocation. Produit : ${product}.`,
        /** @param {string} x @param {string} product */
        sn1Product: (x, product) => `H${x} remplace l’OH de l’alcool, par l’ion alkyloxonium puis un carbocation (SN1). Produit : ${product}.`,
        // A primary (figure 10.9): no carbocation, one step once the OH is protonated or bonded to Zn.
        /** @param {string} x @param {string} product */
        sn2: (x, product) => `En une seule étape (SN2) : ${x}⁻ attaque le carbone lié à l’oxygène, du côté opposé ; en même temps, la liaison C–O se rompt vers l’oxygène, et l’eau part. Produit : ${product}.`,
        zinc: 'Un doublet de l’oxygène de l’alcool se lie à Zn de ZnCl₂, un acide de Lewis : l’oxygène porte une charge +, et le carbone devient plus pauvre en électrons (δ+).',
        /** @param {string} product */
        sn2Zinc: (product) => `En une seule étape (SN2) : Cl⁻ attaque le carbone lié à l’oxygène, du côté opposé ; en même temps, la liaison C–O se rompt vers l’oxygène, qui part avec le zinc en [Zn(OH)Cl₂]⁻. Produit : ${product}.`,
        lucas: 'Sans ZnCl₂, Cl⁻ est un nucléophile trop faible pour un alcool primaire ; Br⁻ et I⁻ n’en ont pas besoin. C’est le test de Lucas : un alcool tertiaire réagit tout de suite, un primaire très lentement. ZnCl₂ se régénère : [Zn(OH)Cl₂]⁻ + H₃O⁺ → ZnCl₂ + 2 H₂O (figure 10.9).',
        /** @param {string} x @param {string} product */
        sn2Product: (x, product) => `${x === 'Cl' ? 'HCl, avec ZnCl₂,' : `H${x}`} remplace l’OH de l’alcool primaire en une seule étape (SN2). Produit : ${product}.`,
        // The dehydration (10.3.4): E1 (figure 10.13), E2 (figure 10.14), and the ether beside it (figure 10.15).
        /** @param {string} product */
        e1: (product) => `Étape rapide : une molécule d’eau, comme base, arrache un H d’un carbone β, voisin du carbocation ; la liaison C–H devient la liaison π de l’alcène, et H₃O⁺ est régénéré. Produit majoritaire : ${product}.`,
        /** @param {string} product */
        e1Product: (product) => `L’acide protone l’OH, l’eau part en laissant un carbocation, puis un H β s’en va (E1). Produit majoritaire : ${product}.`,
        e2Protonation: 'Étape 1 : un doublet de l’oxygène de l’alcool capte le H de H₂SO₄ ; la liaison H–O se rompt vers l’oxygène. Il se forme l’ion alkyloxonium et HSO₄⁻ : l’eau sera un bon groupe partant.',
        /** @param {string} product */
        e2: (product) => `Étape 2, en une seule étape (E2) : une molécule d’eau (ou d’alcool), une base faible, arrache un H du carbone β ; en même temps, la liaison C–H devient la liaison π et la liaison C–O se rompt vers l’oxygène : l’eau part. Aucun carbocation ne se forme : il serait primaire. Produit : ${product}.`,
        ether: 'Une partie de l’alcool, comme nucléophile, attaque aussi l’ion alkyloxonium (SN2) : l’éther symétrique se forme à côté, un produit secondaire (figure 10.15).',
      },
      alkane: {
        /** @param {string} x */
        initiation: (x) => `Amorçage : la lumière (hν) ou la chaleur (Δ) rompt la liaison ${x}–${x} ; chaque ${x} en garde un électron : deux radicaux ${x}• (rupture homolytique).`,
        /** @param {string} x @param {string} cation */
        first: (x, cation) => `Propagation, étape 1 : ${x}• arrache un H de l’alcane. La nouvelle liaison H–${x} reçoit un électron de chaque côté : l’électron célibataire de ${x}• et un électron de la liaison C–H ; l’autre électron reste sur le carbone : un radical ${cation}.`,
        /** @param {string} x @param {string} product */
        second: (x, product) => `Propagation, étape 2 : le radical arrache un ${x} de ${x}₂ ; la liaison C–${x} reçoit l’électron célibataire du radical et un électron de la liaison ${x}–${x}, et ${x}• est régénéré : la chaîne continue. Produit majoritaire : ${product}. La terminaison, deux radicaux qui se combinent, arrête la chaîne.`,
        /** @param {string} x @param {string} product */
        product: (x, product) => `Un ${x} remplace un H de l’alcane (substitution radicalaire) ; il se forme aussi H–${x}. Produit majoritaire : ${product}.`,
        same: 'Tous les H de l’alcane sont équivalents : un seul produit.',
        // Example 6.2: each kind of H, its number × its radical's rate; then each product's share.
        /** @param {{hs: number, cation: string, rate: number}[]} kinds @param {{name: string, share: number}[]} products */
        chlorination: (kinds, products) => {
          const comma = (/** @type {number} */ n) => n.toFixed(1).replace('.', ',');
          const total = kinds.reduce((s, k) => s + k.hs * k.rate, 0);
          return `En chloration, ${CHLORINATION} : ${kinds.map((k) => `${k.hs} H ${k.cation}${k.hs > 1 ? 's' : ''} × ${comma(k.rate)} = ${comma(k.hs * k.rate)}`).join(' ; ')} ; total ${comma(total)}. ${products.map((p) => `${p.name} : ${p.share} %`).join(' ; ')}.`;
        },
        bromination: `La bromation est très régiosélective : Br• arrache presque seulement le H qui donne ${STABLE}, peu importe le nombre de H (99 % pour le 2-méthylpropane, figure 6.15).`,
      },
      radical: {
        initiation: () => 'Amorçage : la lumière ou la chaleur rompt la liaison O–O du peroxyde, faible ; chaque oxygène garde un électron de la liaison (demi-flèches) : il se forme deux radicaux RO•.',
        first: () => 'Propagation, étape 1 : RO• arrache le H de HBr. La nouvelle liaison O–H reçoit un électron de chaque côté : l’électron célibataire de RO• et un électron de la liaison H–Br ; l’autre électron reste sur le Br, qui devient le radical Br•.',
        /** @param {string} cation @param {string} product */
        second: (cation, product) => `Propagation, étape 2 : Br• se lie au carbone de la double liaison qui porte le plus de H ; un électron π forme la liaison C–Br, l’autre reste sur l’autre carbone : il se forme le radical ${cation}, le plus substitué, le plus stable. Ce radical arrache ensuite le H de HBr, et Br• est régénéré : la chaîne continue. Produit : ${product} (anti-Markovnikov). La terminaison, deux radicaux qui se combinent, arrête la chaîne.`,
        /** @param {string} product */
        product: (product) => `Avec un peroxyde (ROOR) et de la lumière ou de la chaleur, HBr s’additionne par des radicaux : le Br se lie au carbone de la double liaison qui porte le plus de H, et le H au plus substitué (anti-Markovnikov). Produit : ${product}.`,
      },
      // X₂, as figures 7.23 and 7.24 tell it.
      halogenation: {
        /** @param {string} x */
        first: (x) => `Étape 1 : à l’approche de l’alcène, la liaison ${x}–${x} se polarise (dipôle induit). Le doublet π (nucléophile) attaque le ${x} le plus proche (δ+, électrophile), et la liaison ${x}–${x} se rompt vers l’autre ${x}, qui part en ${x}⁻. Le ${x} se lie au carbone qui porte le plus de H : il se forme le carbocation le plus substitué, instable, car il ne respecte pas l’octet.`,
        /** @param {string} x */
        second: (x) => `Étape 2, dans la même molécule : un doublet du ${x} attaque le carbone qui porte la charge +. Il se forme l’ion ${x === 'Br' ? 'bromonium' : 'chloronium'}, un ion ponté plus stable, où tous les atomes respectent l’octet (figure 7.23).`,
        /** @param {string} x @param {string} product */
        third: (x, product) => `Étape 3 : un doublet de ${x}⁻ (nucléophile) attaque le carbone le plus substitué de l’ion ponté (électrophile), du côté opposé au pont ; la liaison C–${x} du pont se rompt vers le ${x}. Les deux ${x} s’additionnent de part et d’autre de la double liaison (addition anti). Produit : ${product}.`,
        /** @param {string} x @param {string} product */
        product: (x, product) => `Un ${x} se lie à chaque carbone de la double liaison, par un ion ponté, de part et d’autre (addition anti). Produit : ${product}.`,
      },
      // The global reactions, one sentence each, then the products (empty when none can be named).
      /** @param {string} product */
      hydroboration: (product) => `BH₃ s’additionne sur la double liaison, puis H₂O₂ en milieu basique remplace le bore par un groupe OH : le groupe OH va sur le carbone de la double liaison qui porte le plus de H, et le H sur le plus substitué (anti-Markovnikov).${product ? ` Produit : ${product}.` : ''}`,
      /** @param {string} product */
      hydrogenation: (product) => `Le catalyseur (Pt, Pd ou Ni) fixe un H sur chaque carbone de la double liaison : l’alcène devient un alcane.${product ? ` Produit : ${product}.` : ''}`,
      /** @param {string} product */
      dihydroxylation: (product) => `Le permanganate dilué, en milieu basique et à froid, ajoute un groupe OH sur chaque carbone de la double liaison : un diol vicinal (oxydation douce).${product ? ` Produit : ${product}.` : ''}`,
      /** @param {string} product */
      ozonolysis: (product) => `L’ozone coupe la double liaison, puis le zinc en milieu acide, un réducteur, laisse un C=O sur chacun de ses deux carbones : les aldéhydes restent des aldéhydes (ozonolyse réductrice).${product ? ` Produits : ${product}.` : ''}`,
      /** @param {string} product */
      cleavage: (product) => `La double liaison se coupe et chacun de ses deux carbones reçoit un C=O ; dans ce milieu oxydant, un aldéhyde va jusqu’à l’acide carboxylique, et un CH₂ jusqu’à CO₂ et H₂O (oxydation forte, ou ozonolyse oxydante).${product ? ` Produits : ${product}.` : ''}`,
      // The alkynes (section 7.6).
      /** @param {string} product */
      alkynehydrogenation: (product) => `Avec H₂ en excès et un catalyseur (Ni, Pt ou Pd/C), deux H s’additionnent sur chaque carbone de la triple liaison : l’alcyne devient un alcane.${product ? ` Produit : ${product}.` : ''}`,
      /** @param {string} product */
      alkynehydroboration: (product) => `BH₃ s’additionne sur la triple liaison, puis H₂O₂ en milieu basique donne un énol, le groupe OH sur le carbone qui porte le plus de H (anti-Markovnikov). L’énol se réarrange (tautomérie) : un aldéhyde pour un alcyne en bout de chaîne.${product ? ` Produit : ${product}.` : ''}`,
      /** @param {string} product */
      alkyneoxidation: (product) => `L’oxydation forte (KMnO₄ concentré) ou l’ozonolyse coupe la triple liaison : chacun de ses carbones devient celui d’un acide carboxylique ; un carbone de bout de chaîne va jusqu’à CO₂ et H₂O.${product ? ` Produits : ${product}.` : ''}`,
      /** @param {string} product */
      alkynelindlar: (product) => `Le catalyseur de Lindlar (Pd sur CaCO₃, désactivé par l’acétate de plomb) arrête l’hydrogénation à l’alcène : un seul H₂ s’additionne.${product ? ` Produit : ${product}.` : ''}`,
      /** @param {string} product */
      alkynesodium: (product) => `Le sodium dans l’ammoniac liquide réduit la triple liaison en double liaison : il donne un électron à l’alcyne, NH₃ un H, et cela deux fois.${product ? ` Produit : ${product}.` : ''}`,
      // An alcohol's oxidation (10.3.5, figures 10.17 to 10.20).
      /** @param {string} product */
      alcoholmild: (product) => `Le carbone de l’OH perd un H : C–OH devient C=O. Un oxydant doux (PCC, Swern) arrête un alcool primaire à l’aldéhyde ; un secondaire donne la cétone ; un tertiaire, sans H sur ce carbone, ne s’oxyde pas.${product ? ` Produit : ${product}.` : ''}`,
      /** @param {string} product */
      alcoholstrong: (product) => `Le carbone de l’OH perd un H : C–OH devient C=O. Un oxydant fort (Jones, KMnO₄, K₂Cr₂O₇) mène un alcool primaire jusqu’à l’acide carboxylique, en passant par l’aldéhyde ; un secondaire donne la cétone ; un tertiaire, sans H sur ce carbone, ne s’oxyde pas.${product ? ` Produit : ${product}.` : ''}`,
      // Back from the products to the alkene (Substrat): by what the reaction does.
      back: {
        /** @param {string} alkene */ add: (alkene) => `Pour remonter au substrat, on enlève ce que la réaction a ajouté et on remet la double liaison entre les deux carbones qui le portent. Substrat : ${alkene}.`,
        /** @param {string} alkene */ cut: (alkene) => `Pour remonter au substrat, on enlève les oxygènes des C=O et on relie leurs deux carbones par une double liaison (manuel, p. 342). Substrat : ${alkene}.`,
        /** @param {string} alkene */ any: (alkene) => `Plusieurs alcènes donnent cet alcane : une double liaison entre deux carbones voisins du squelette, n’importe où, est juste. Par exemple : ${alkene}.`,
        // The alkynes: back to the triple bond.
        /** @param {string} alkyne */ alkynehydrogenation: (alkyne) => `Plusieurs alcynes donnent cet alcane : une triple liaison entre deux carbones voisins du squelette qui portent chacun au moins deux H dans l’alcane est juste. Par exemple : ${alkyne}.`,
        /** @param {string} alkyne */ alkynehydroboration: (alkyne) => `Pour remonter au substrat, on enlève l’oxygène du C=O et on relie son carbone à son voisin par une triple liaison. Substrat : ${alkyne}.`,
        /** @param {string} alkyne */ alkyneoxidation: (alkyne) => `Pour remonter au substrat, on enlève les oxygènes des deux acides et on relie leurs deux carbones par une triple liaison (un CO₂ était le carbone d’un bout de chaîne). Substrat : ${alkyne}.`,
        /** @param {string} alkyne */ alkynelindlar: (alkyne) => `Pour remonter au substrat, on remet une triple liaison à la place de la double liaison. Substrat : ${alkyne}.`,
        /** @param {string} alkyne */ alkynesodium: (alkyne) => `Pour remonter au substrat, on remet une triple liaison à la place de la double liaison. Substrat : ${alkyne}.`,
        // The alcohols: back to the C–OH.
        /** @param {string} alcohol */ alcoholmild: (alcohol) => `Pour remonter au substrat, le C=O redevient un C–OH : un aldéhyde (CH=O devient CH₂–OH) vient d’un alcool primaire, une cétone (C=O devient CH–OH) d’un secondaire. Substrat : ${alcohol}.`,
        /** @param {string} alcohol */ alcoholstrong: (alcohol) => `Pour remonter au substrat, le C=O redevient un C–OH : un acide carboxylique (CO–OH devient CH₂–OH) vient d’un alcool primaire, une cétone (C=O devient CH–OH) d’un secondaire. Substrat : ${alcohol}.`,
      },
    },
    findings: {
      /** @param {{n: number, lines?: number}} p */
      steps: ({ n, lines = 1 }) => `Ce mécanisme compte ${n} étape${n > 1 ? 's' : ''}${lines > 1 ? `, sur ${lines} lignes` : ''} : une flèche de réaction par étape.`,
      // A single electron forgotten or put on another atom (a radical, figure 7.12).
      /** @param {{single: string}} p */
      radical: ({ single }) => (single ? `${(ELEMENTS[single] ?? single).replace(/^le /, 'Le ').replace(/^l’/, 'L’')} porte un électron célibataire (un point) : c’est un radical.` : 'Cette espèce n’a pas d’électron célibataire.'),
      // An alkane's radical (chapter 6): where X• takes the H, by the halogen's rule.
      /** @param {{reaction?: string, x?: string}} p */
      radicalPosition: ({ reaction, x }) => (reaction !== 'alkanehalogenation' ? 'Le Br se lie au carbone de la double liaison qui porte le plus de H : l’électron célibataire reste sur le carbone le plus substitué, le radical le plus stable (anti-Markovnikov).'
        : x === 'Br' ? `Br• arrache le H qui donne ${STABLE} : la bromation est très régiosélective.`
          : `${x}• arrache le H qui mène au produit majoritaire. En chloration, ${CHLORINATION}.`),
      /** @param {{name: string, last?: boolean}} p */
      missingSpecies: ({ name, last }) => (last ? `Il manque ${name || 'un produit'} parmi les produits.` : `Il manque ${name || 'une espèce'} : ce qui se forme à une étape reste dessiné jusqu’à ce qu’il réagisse.`),
      extraSpecies: () => 'Une espèce de trop : chacune vient de l’étape d’avant.',
      /** @param {{name: string}} p */
      twice: ({ name }) => (name ? `${name} est déjà dessiné : une seule fois, avec son coefficient devant (2 ${name}).` : 'Cette espèce est déjà dessinée : une seule fois, avec son coefficient devant.'),
      // The + elsewhere: the carbocation of HX or hydration (the H on the carbon with more H), of X₂ (the X on it), of
      // a halide (where X was, figure 9.11).
      /** @param {{charged: string, reaction?: string, family?: string}} p */
      cationPosition: ({ charged, reaction, family }) => (charged === 'C+' ? (family === 'aromatic' ? 'La charge + d’un ion benzénium est en ortho ou en para du carbone sp³ : sur son voisin dans la forme 1, puis deux carbones plus loin à chaque forme limite.'
        : family === 'alcohol' ? 'La charge + est sur le carbone qui portait l’OH : la liaison C–O est partie avec son doublet.'
        : family === 'halide' ? 'La charge + est sur le carbone qui portait l’halogène : la liaison C–X est partie avec son doublet.'
        : ['halogenation', 'alkynehalogenation'].includes(reaction ?? '') ? 'Le Br se lie au carbone de la double liaison qui porte le plus de H : le carbocation le plus substitué, le plus stable, se forme.'
        : 'Le H se lie au carbone de la double liaison qui porte le plus de H : le carbocation le plus substitué, le plus stable, se forme (Markovnikov).')
        : charged === 'O+' ? 'La charge + est sur l’atome qui fait une liaison de plus que d’habitude : l’oxygène à trois liaisons de l’ion oxonium.'
          : `La charge + est sur ${ELEMENTS[charged.slice(0, -1)] ?? charged} du pont, qui fait deux liaisons au lieu d’une.`),
      /** @param {{charged: string, family?: string}} p */
      charge: ({ charged, family }) => `Vérifiez les charges : ${{ 'C+': `le carbone qui a perdu la liaison ${family === 'halide' ? 'C–X' : family === 'alcohol' ? 'C–O' : 'π'} porte une charge +`, 'O+': 'l’oxygène à trois liaisons de l’ion oxonium porte une charge +', 'C-': 'le carbone de l’ion acétylure, qui a gardé le doublet de la liaison C–H, porte une charge −' }[charged]
        ?? (charged.endsWith('-') ? `l’ion ${charged.slice(0, -1)}⁻ porte une charge −`
          : charged.endsWith('+') ? `${ELEMENTS[charged.slice(0, -1)] ?? charged} du pont, à deux liaisons, porte une charge +` : 'cette espèce n’en porte pas')}.`,
      // The same atoms bonded otherwise: said by the rule of the reaction.
      // An alkane's minor product (chapter 6): share and major, in %, for a chlorination; no share when it is not one of
      // its products at all.
      // A benzenium ion's form with its double bonds elsewhere (chapter 8).
      /** @param {{name: string, group: string, reaction: string, family?: string, share?: number, major?: string, majorShare?: number}} p */
      isomer: ({ name, group, reaction, family, share, major, majorShare }) => (family === 'aromatic' ? 'Vérifiez les doubles liaisons du cycle : le carbone sp³ et le C⁺ n’en ont aucune, les quatre autres carbones en forment deux.'
        : reaction === 'alkanehalogenation' ? (share === undefined ? `Votre produit : ${name}. Un ${group} remplace un H de l’alcane : le squelette ne change pas.`
        : group === 'Br' ? `Votre produit : ${name}. C’est un produit minoritaire : la bromation est très régiosélective. Br• arrache presque seulement le H qui donne ${STABLE}, peu importe le nombre de H.`
          : `Votre produit : ${name} (${share} %). C’est un produit minoritaire : en chloration, ${CHLORINATION}. Le produit majoritaire : ${major} (${majorShare} %).`)
        : `${name ? `Votre produit : ${name}. ` : ''}${({
        halogenation: `Un ${group} se lie à chacun des deux carbones de la double liaison.`,
        radical: 'Avec un peroxyde, le Br se lie au carbone de la double liaison qui porte le plus de H : le radical le plus stable se forme (anti-Markovnikov).',
        hydroboration: 'Le groupe OH se lie au carbone de la double liaison qui porte le plus de H (anti-Markovnikov).',
        dihydroxylation: 'Un groupe OH se lie à chacun des deux carbones de la double liaison.',
        hydrogenation: 'Un H se lie à chaque carbone de la double liaison : le squelette ne change pas.',
        ozonolysis: 'La double liaison se coupe : chacun de ses deux carbones reçoit un C=O.',
        cleavage: 'La double liaison se coupe : chacun de ses deux carbones reçoit un C=O.',
        alkynehx: `Le ${group} se lie au carbone de la triple liaison qui porte le moins de H (Markovnikov) ; avec 2 éq., les deux ${group} sur ce même carbone : un dihalogénure géminal.`,
        alkynehalogenation: 'Un Br se lie à chacun des deux carbones de la triple liaison ; avec 2 éq., deux Br sur chacun.',
        alkynealkylation: 'Le groupe de l’halogénure se lie au carbone de la triple liaison qui portait le H : l’ion acétylure attaque par ce carbone.',
        alkynecarbonyl: 'Le carbone du C=O se lie au carbone de la triple liaison qui portait le H, et son oxygène devient un groupe OH.',
        // The enol left as the product, or the C=O on the other carbon.
        alkynehydration: 'Le produit est une cétone : l’énol se réarrange en cétone (tautomérie), le C=O sur le carbone de la triple liaison qui porte le moins de H (Markovnikov).',
        alkynehydroboration: 'Le C=O se forme sur le carbone de la triple liaison qui porte le plus de H (anti-Markovnikov) : un aldéhyde pour un alcyne en bout de chaîne.',
        alkyneoxidation: 'La triple liaison se coupe : chacun de ses deux carbones devient celui d’un acide carboxylique.',
        alkynelindlar: 'Un H se lie à chaque carbone de la triple liaison, qui devient double : le squelette ne change pas.',
        alkynesodium: 'Un H se lie à chaque carbone de la triple liaison, qui devient double : le squelette ne change pas.',
        sn2: 'Le nucléophile prend la place de l’halogène, sur le même carbone : le squelette ne change pas.',
        grignard: 'Le carbone qui portait l’halogène se lie au carbone électrophile du réactif : celui du C=O, de CO₂ ou de l’oxirane.',
        sn1: 'Le solvant prend la place de l’halogène, sur le carbone du carbocation : le squelette ne change pas.',
        alcoholsn1: 'L’halogène prend la place de l’OH, sur le carbone du carbocation : le squelette ne change pas.',
        alcoholsn2: 'L’halogène prend la place de l’OH, sur le même carbone : le squelette ne change pas.',
        e2: `La double liaison se forme entre le carbone qui portait l’halogène et un de ses voisins (β) ; règle de Zaïtsev : l’alcène le plus substitué, qui a le moins de H sur sa double liaison, est majoritaire : ${major}.`,
        e1: `La double liaison se forme entre le carbone qui portait l’halogène et un de ses voisins (β) ; règle de Zaïtsev : l’alcène le plus substitué, qui a le moins de H sur sa double liaison, est majoritaire : ${major}.`,
        // The dehydration of an alcohol (figure 10.16): the same, from the carbon of the OH.
        alcohole1: `La double liaison se forme entre le carbone qui portait l’OH et un de ses voisins (β) ; règle de Zaïtsev : l’alcène le plus substitué, qui a le moins de H sur sa double liaison, est majoritaire : ${major}.`,
        alcohole2: `La double liaison se forme entre le carbone qui portait l’OH et son voisin (β) : ${major}.`,
      })[reaction] ?? `${GROUPS[group] ?? group} se lie au carbone le plus substitué, celui du carbocation (Markovnikov).`}`),
      // The stereo a reaction fixes (stereo.js): on a ring, two centres by their wedges; from an alkyne, the C=C.
      /** @param {{reaction: string, group: string}} p */
      stereo: ({ reaction, group }) => ({
        hydrogenation: 'L’hydrogénation est une addition syn : les deux H s’additionnent du même côté du cycle, et les deux groupes qui étaient sur la double liaison se retrouvent ensemble de l’autre côté (cis).',
        hydroboration: 'L’hydroboration est une addition syn : le H et le OH s’additionnent du même côté du cycle ; le OH se retrouve donc de l’autre côté que le groupe qui était sur la double liaison (trans).',
        dihydroxylation: 'L’oxydation douce est une addition syn : les deux OH s’additionnent du même côté du cycle (cis).',
        halogenation: `L’addition de ${group}₂ est anti : le second ${group} attaque du côté opposé au pont, et les deux ${group} se retrouvent de part et d’autre du cycle (trans).`,
        alkynehalogenation: 'La première addition de Br₂ est anti : les deux Br se retrouvent de part et d’autre de la double liaison (trans).',
        alkynelindlar: 'Le catalyseur de Lindlar additionne les deux H du même côté de la triple liaison (addition syn) : l’alcène cis.',
        alkynesodium: 'Na dans NH₃ additionne les deux H de part et d’autre de la triple liaison (addition anti) : l’alcène trans.',
        e2: 'L’isomère E est majoritaire : les groupes de plus haute priorité de part et d’autre de la double liaison, avec moins d’interactions gauches entre les plus volumineux (figure 9.21).',
        e1: 'L’isomère E est majoritaire : les groupes de plus haute priorité de part et d’autre de la double liaison, avec moins d’interactions gauches entre les plus volumineux (figure 9.21).',
        alcohole1: 'L’isomère E est majoritaire : les groupes de plus haute priorité de part et d’autre de la double liaison, avec moins d’interactions gauches entre les plus volumineux (figure 9.21).',
      })[reaction] ?? 'Vérifiez de quel côté va chaque groupe ajouté.',
      stereoMissing: () => 'Deux centres stéréogènes se forment sur le cycle : montrez avec les coins de l’outil Liaison de quel côté du cycle va chaque groupe.',
      wedgeBackwards: () => 'Le bout étroit d’un coin va sur le centre stéréogène, le carbone du cycle (ST-0.3) : touchez le coin avec ce même coin de l’outil Liaison pour le retourner.',
      /** @param {{name: string, other: string, reaction: string}} p */
      otherReaction:({ name, other, reaction }) => `${name ? `Votre produit : ${name}. ` : ''}C’est le produit ${fr.mechanism.of[other]}, pas celui ${fr.mechanism.of[reaction]}.`,
      // The Substrat style: what is drawn before the arrow.
      // An alkene or, for an alkyne's reaction, an alkyne (family).
      /** @param {{family: string}} p */
      noAlkene: ({ family }) => (family === 'alkyne' ? 'Dessinez un alcyne, une seule molécule avec une seule triple liaison C≡C, avant la flèche de réaction.'
        : 'Dessinez un alcène, une seule molécule avec une seule double liaison C=C, avant la flèche de réaction.'),
      /** @param {{family: string}} p */
      undecided: ({ family }) => `${family === 'alkyne' ? 'Cet alcyne' : 'Cet alcène'} donnerait deux produits en quantités semblables : ses deux carbones portent autant de H.`,
      /** @param {{names: string, family: string}} p */
      otherAlkene: ({ names, family }) => { const it = family === 'alkyne' ? 'Votre alcyne' : 'Votre alcène'; return names ? `${it} donnerait : ${names}.` : `${it} ne donnerait pas ces produits.`; },
      // The Réactifs style: what the conditions chosen would give.
      /** @param {{names: string}} p */
      otherConditions: ({ names }) => (names ? `Avec ces conditions, on obtiendrait : ${names}.` : 'Ces conditions ne donneraient pas ce produit.'),
      /** @param {{name: string}} p */ otherSpecies: ({ name }) => `${name ? `Votre dessin : ${name}. ` : ''}Ce n’est pas l’espèce attendue ici.`,
      // pi: to the H of an acid, or to the nearer atom of X₂ (δ+ by induction, figure 7.23); leaving: a bond toward
      // one of its atoms, the bond written that atom last (H–Br, Br–Br, C–Br); bridge: a lone pair of the halogen
      // closing the ring of a bromonium ion; open: X⁻ opening it on the more substituted carbon (figure 7.24).
      missingArrow: {
        /** @param {{target: string, el: string}} p */
        pi: ({ target, el }) => (el === 'H' ? `Il manque la flèche du doublet π vers le H de ${target}.` : `Il manque la flèche du doublet π vers le ${el} le plus proche de ${target} (δ+).`),
        /** @param {{el: string, bond: string}} p */
        leaving: ({ el, bond }) => { const [first] = bond.split('–'); return `Il manque la flèche de la liaison ${bond} vers ${ELEMENTS[el] ?? el} : sans elle, le ${first} aurait ${first === 'C' ? 'cinq' : 'deux'} liaisons.`; },
        /** @param {{source: string}} p */ attack: ({ source }) => `Il manque la flèche d’un doublet ${de(source)} vers le carbocation.`,
        /** @param {{source: string, reaction?: string}} p */
        base: ({ source, reaction }) => `Il manque la flèche d’un doublet ${de(source)} (la base${reaction === 'sn2' ? '' : ', le solvant'}) vers un H de ${ONIUM(reaction)}.`,
        // The tautomerism, as the course draws it, in one molecule: the π bond takes the H of the OH, the O–H
        // bond forms the C=O.
        enol: () => 'Il manque la flèche du doublet π vers le H du groupe OH : dans la même molécule, ce H passe sur le carbone de la double liaison qui ne porte pas le OH.',
        carbonyl: () => 'Il manque la flèche de la liaison O–H vers la liaison C–O : ses électrons forment la double liaison C=O, et le carbone retrouve son octet.',
        // The acetylide ion and the chain it grows (figure 7.39).
        /** @param {{source: string}} p */ deprotonation: ({ source }) => `Il manque la flèche d’un doublet ${de(source)} (la base) vers le H de la triple liaison.`,
        // The SN2 (figure 9.8), of the acetylide ion too (figure 7.39).
        /** @param {{source: string, family?: string}} p */
        sn2: ({ source, family }) => { const by = family === 'alcohol' ? 'l’oxygène' : 'l’halogène'; return `Il manque la flèche d’un doublet ${source ? de(source) : 'du nucléophile'} vers le carbone lié à ${by}, du côté opposé à ${by} (SN2).`; },
        // ZnCl₂, a Lewis acid, takes a lone pair of the alcohol's O (figure 10.9).
        coordination: () => 'Il manque la flèche d’un doublet de l’oxygène de l’alcool vers Zn : ZnCl₂, un acide de Lewis, se lie à l’oxygène et rend le carbone plus pauvre en électrons (δ+).',
        // An SN1's first step (figure 9.11): C–X breaks alone.
        /** @param {{el: string, bond: string}} p */
        // An alcohol's: its O, protonated, leaves as water (figure 10.8).
        /** @param {{el: string, bond: string, family?: string}} p */
        ionization: ({ el, bond, family }) => `Il manque la flèche de la liaison ${bond} vers ${ELEMENTS[el] ?? el} : la liaison se rompt seule, et ${family === 'alcohol' ? 'l’eau part avec le doublet' : 'l’halogène part avec son doublet'} (rupture hétérolytique), ce qui laisse un carbocation.`,
        // An elimination (figures 9.17 and 9.23): the base takes an H of a β carbon, whose C–H bond becomes the π bond.
        // In an E1 the halogen has left: the β carbon is the carbocation's neighbour.
        /** @param {{source: string, reaction?: string}} p */
        beta: ({ source, reaction }) => `Il manque la flèche d’un doublet ${de(source)} (la base) vers un H d’un carbone β, voisin ${BETA(reaction)}.`,
        double: () => 'Il manque la flèche de la liaison C–H vers la liaison C–C : ses électrons forment la double liaison.',
        addition: () => 'Il manque la flèche du doublet de l’ion acétylure vers le carbone du C=O, pauvre en électrons (δ+).',
        oxygen: () => 'Il manque la flèche du doublet π du C=O vers l’oxygène : il devient un ion alcoolate, et le carbone garde quatre liaisons.',
        // The acetylide ion's alkoxide (figure 7.40), or an alcohol's OH, a poor leaving group until protonated (10.3.1).
        // The acid it takes an H from: H₃O⁺, or H₂SO₄ for an E2 (figure 10.14).
        /** @param {{family?: string, target?: string}} p */
        protonation: ({ family, target }) => (family === 'alcohol' ? `Il manque la flèche d’un doublet de l’oxygène de l’alcool vers un H de ${target || 'H₃O⁺'} : l’OH se protone, et l’eau sera un bon groupe partant.`
          : 'Il manque la flèche d’un doublet de l’ion alcoolate (O⁻) vers un H de H₃O⁺.'),
        bridge: () => 'Il manque la flèche d’un doublet de l’halogène vers le carbone qui porte la charge + : elle ferme le pont de l’ion ponté (figure 7.23).',
        /** @param {{source: string}} p */ open: ({ source }) => `Il manque la flèche d’un doublet ${de(source)} vers le carbone le plus substitué de l’ion ponté.`,
        // Half arrows (figure 7.12): homolysis, a bond breaking, an electron to each atom; radical, the single
        // electron of a radical toward the bond it forms; half, an electron of a bond toward that same new bond.
        /** @param {{el: string, bond: string}} p */
        homolysis: ({ el, bond }) => `Il manque la demi-flèche de la liaison ${bond} vers ${ELEMENTS[el] ?? el} : une liaison qui se rompt en deux radicaux laisse un électron à chaque atome.`,
        /** @param {{source: string}} p */ radical: ({ source }) => `Il manque la demi-flèche de l’électron célibataire ${de(source || 'ce radical')} vers la liaison qu’il forme.`,
        /** @param {{bond: string}} p */ half: ({ bond }) => `Il manque la demi-flèche d’un électron de la liaison ${bond} vers la liaison en formation : chaque liaison nouvelle reçoit un électron de chaque côté.`,
        // An aromatic substitution (figure 8.8): ring, a π bond of the ring toward the electrophile (a carbocation has
        // no name: its C⁺); proton, the base toward the H of the sp³ carbon; aromatic, that C–H toward C–C⁺; shift,
        // from one resonance form to the next.
        /** @param {{target: string, el: string}} p */
        ring: ({ target, el }) => `Il manque la flèche d’une double liaison du cycle vers ${target ? `le ${el} de ${target}` : 'le carbone qui porte la charge +'} : le benzène, nucléophile, attaque l’électrophile.`,
        /** @param {{source: string}} p */ proton: ({ source }) => `Il manque la flèche de la base, ${source}, vers le H du carbone sp³ du cycle : en partant, ce H rend au cycle son aromaticité.`,
        aromatic: () => 'Il manque la flèche de la liaison C–H vers la liaison C–C⁺ : ses électrons reforment la double liaison, et le cycle redevient aromatique.',
        shift: () => 'Il manque la flèche de la double liaison voisine du carbocation vers la liaison C–C⁺ : la charge + passe deux carbones plus loin, ce qui donne la forme limite suivante.',
        // NO₂⁺ attacked (figure 8.12): a π bond of N=O goes to its O, or N would make five bonds.
        nitronium: () => 'Il manque la flèche d’une liaison π N=O vers son oxygène : sans elle, l’azote aurait cinq liaisons.',
      },
      wrongTarget: {
        /** @param {{el: string, bond: string}} p */ homolysis: ({ el, bond }) => `Un électron de la liaison ${bond} reste sur ${ELEMENTS[el] ?? el}.`,
        // The single electron toward the H it takes; Br• toward an alkene's carbon (figure 7.12); an alkane's radical toward X₂.
        /** @param {{source: string, el: string, target: string, reaction: string}} p */
        radical: ({ source, el, target, reaction }) => (el === 'H' ? `L’électron célibataire ${de(source || 'ce radical')} forme une liaison avec le H de ${target}.`
          : reaction === 'alkanehalogenation' ? `L’électron célibataire ${de(source || 'ce radical')} forme une liaison avec le ${el} le plus proche de ${target}.`
            : `${source} se lie au carbone de la double liaison qui porte le plus de H : il se forme le radical le plus substitué, le plus stable (anti-Markovnikov).`),
        /** @param {{bond: string}} p */ half: ({ bond }) => `Un électron de la liaison ${bond} va vers la liaison en formation, rejoindre l’électron célibataire du radical.`,
        /** @param {{target: string, el: string}} p */
        pi: ({ target, el }) => (el === 'H' ? `Le doublet π attaque un H de ${target}, pauvre en électrons (δ+).` : `Le doublet π attaque le ${el} le plus proche de ${target}, rendu δ+ par induction.`),
        /** @param {{el: string, bond: string}} p */
        leaving: ({ el, bond }) => { const [first, second] = bond.split('–'); return first === second ? `Les électrons de la liaison ${bond} partent avec le ${el} le plus éloigné (δ−).` : `Les électrons de la liaison ${bond} partent avec ${ELEMENTS[el] ?? el}, plus électronégatif.`; },
        /** @param {{source: string}} p */ attack: ({ source }) => `${cap(source)} attaque le carbone qui porte la charge +.`,
        /** @param {{source: string, reaction?: string}} p */ base: ({ source, reaction }) => `${cap(source)}, la base, arrache un H de ${ONIUM(reaction)} : sa flèche pointe vers ce H.`,
        enol: () => 'Le doublet π attaque le H du groupe OH de la même molécule : ce H se lie au carbone de la double liaison qui ne porte pas le OH.',
        carbonyl: () => 'Les électrons de la liaison O–H forment la double liaison C=O : la flèche pointe vers la liaison C–O.',
        /** @param {{source: string}} p */ deprotonation: ({ source }) => `${cap(source)}, une base forte, arrache le H de la triple liaison, le plus acide : sa flèche pointe vers ce H.`,
        /** @param {{source: string, family?: string}} p */
        sn2: ({ source, family }) => `${source ? cap(source) : 'Le nucléophile'} attaque le carbone lié à ${family === 'alcohol' ? 'l’oxygène' : 'l’halogène'}, pauvre en électrons (δ+).`,
        coordination: () => 'Le doublet de l’oxygène va vers Zn, l’acide de Lewis : sa flèche pointe vers Zn.',
        /** @param {{el: string, bond: string}} p */ ionization: ({ el, bond }) => `Les électrons de la liaison ${bond} partent avec ${ELEMENTS[el] ?? el}, plus électronégatif.`,
        /** @param {{source: string, reaction?: string}} p */
        beta: ({ source, reaction }) => `${cap(source)}, la base, arrache le H d’un carbone β, voisin ${BETA(reaction)} (figure 9.14) : celui qui mène à l’alcène le plus substitué (règle de Zaïtsev).`,
        double: () => 'Les électrons de la liaison C–H forment la double liaison avec le carbone qui portait l’halogène : la flèche pointe vers la liaison C–C.',
        addition: () => 'L’ion acétylure attaque le carbone du C=O, pauvre en électrons (δ+), pas l’oxygène.',
        oxygen: () => 'Le doublet π du C=O va vers l’oxygène, plus électronégatif.',
        /** @param {{family?: string, target?: string}} p */
        protonation: ({ family, target }) => (family === 'alcohol' ? `L’oxygène de l’alcool capte un H de ${target || 'H₃O⁺'} : sa flèche pointe vers ce H.` : 'L’ion alcoolate (O⁻) arrache un H de H₃O⁺ : sa flèche pointe vers ce H.'),
        bridge: () => 'Un doublet de l’halogène se lie au carbone qui porte la charge +, pour fermer le pont.',
        /** @param {{source: string}} p */ open: ({ source }) => `${cap(source)} attaque le carbone le plus substitué de l’ion ponté, du côté opposé au pont (figure 7.24).`,
        /** @param {{target: string, el: string}} p */
        ring: ({ target, el }) => `Une double liaison du cycle attaque ${target ? `le ${el} de ${target}, l’atome pauvre en électrons (δ+)` : 'le carbone qui porte la charge +'}.`,
        /** @param {{source: string}} p */ proton: ({ source }) => `La base, ${source}, arrache le H du carbone sp³, celui qui porte aussi l’électrophile : sa flèche pointe vers ce H.`,
        aromatic: () => 'Les électrons de la liaison C–H reforment la double liaison avec le carbone qui porte la charge + : la flèche pointe vers la liaison C–C⁺.',
        shift: () => 'Les électrons de la double liaison voisine vont vers le carbone qui porte la charge + : la flèche pointe vers la liaison qu’ils forment avec lui.',
        nitronium: () => 'Les électrons d’une liaison π N=O partent vers l’oxygène, plus électronégatif, qui porte alors la charge −.',
      },
      // A reaction arrow of the wrong kind: → between two resonance forms, or ↔ for a step (resonance: what is expected).
      /** @param {{resonance: number}} p */
      kind: ({ resonance }) => (resonance ? 'Deux formes limites se relient par une flèche de résonance ↔ : seuls les électrons se déplacent, aucun atome.'
        : 'Une flèche de résonance ↔ relie deux formes limites ; une étape de réaction se note →.'),
      reversed: () => 'Une flèche part des électrons (un doublet ou une liaison) et pointe vers l’atome qui les reçoit.',
      markovnikovArrow: () => 'Le H se lie au carbone de la double liaison qui porte le plus de H (Markovnikov).',
      /** @param {{electrons: number}} p the electrons the expected arrow moves */
      halfArrow: ({ electrons }) => (electrons === 1 ? 'Un seul électron se déplace : une demi-flèche (une seule barbe), pas une flèche à pointe complète.' : 'Deux électrons se déplacent : une flèche à pointe complète, pas une demi-flèche.'),
      extraArrow: () => 'Une flèche de trop à cette étape.',
    },
  },
  // The syntheses (synthesis/exercise.js): a route the student draws, checked step by step; a map, letter by letter.
  // A molecule goes by its name alone, after a colon or in parentheses: no article to agree with it.
  synthesis: {
    pick: 'Choisissez les conditions de chaque flèche, et dessinez la molécule de chaque case.',
    // A molecule the namer leaves out (a name in parentheses), where a line would say its name.
    unnamed: 'une molécule que l’app ne nomme pas',
    // The steps whose partner the student draws over the arrow (SPEC, Le partenaire dessiné): the menu's entry, and
    // what is written over and under the arrow, over left to the drawing. The Grignard's as its conditions write it.
    partners: {
      halide: { text: 'Ion acétylure + halogénure dessiné', over: ['', 'NH₃(l)'] },
      carbonyl: { text: 'Ion acétylure + aldéhyde ou cétone dessiné, puis H₃O⁺', over: ['', 'H₃O⁺'] },
      grignard: { text: 'Grignard + partenaire dessiné', over: ['', '1) Mg, Et₂O anhydre\n3) H₂O, H₃O⁺'] },
    },
    // A route the student drew, arrow k and the cell after it.
    /** @param {number} n */
    noConditions: (n) => `Flèche ${n} : choisissez ses conditions.`,
    /** @param {number} n */
    missingCell: (n) => `Il manque la molécule après la flèche ${n}.`,
    /** @param {number} n */
    oneCell: (n) => `Une seule molécule après la flèche ${n}.`,
    /** @param {number} n @param {string} name the molecule the step was tried on */
    nothing: (n, name) => `Étape ${n} : ces conditions ne donnent rien de prévisible ici (${name}) : aucune réaction, ou un mélange que le cours ne départage pas.`,
    /** @param {number} n @param {string} name what the student drew */
    wrongCell: (n, name) => `Étape ${n} : votre dessin (${name}) n’est pas ce que donnent ces conditions.`,
    /** @param {number} n */
    notTarget: (n) => `Étape ${n} : ces conditions ne mènent pas au produit demandé.`,
    /** @param {number} n */
    split: (n) => `L’étape ${n} donne deux molécules différentes : une voie ne se poursuit pas après elle.`,
    /** @param {number} n */
    shorter: (n) => `Votre voie est juste. Une voie en ${n} étapes existe aussi.`,
    // A partner drawn over arrow k (SPEC, Le partenaire dessiné), and the panel's line once such a step is chosen.
    /** @param {number} n */
    noPartner: (n) => `Flèche ${n} : dessinez son partenaire au-dessus.`,
    /** @param {number} n */
    onePartner: (n) => `Flèche ${n} : un seul partenaire au-dessus.`,
    /** @param {number} n @param {string} name the partner drawn */
    badPartner: (n, name) => `Étape ${n} : le partenaire dessiné (${name}) ne convient pas à cette réaction.`,
    /** @param {number} n */
    eliminates: (n) => `Étape ${n} : sur un halogénure secondaire ou tertiaire, l’ion acétylure, base forte, fait une élimination (E2), pas un allongement.`,
    /** @param {number} n */
    notDrawn: (n) => `Flèche ${n} : ces conditions ne prennent pas de partenaire dessiné.`,
    drawPartner: 'Dessinez le partenaire au-dessus de la flèche.',
    // A step of the solution, in a numbered list.
    /** @param {string} text its conditions @param {string} reaction @param {string} names */
    step: (text, reaction, names) => `${reaction} : ${text} → ${names}.`,
    // A map (a casse-tête): each letter corrected at its place.
    drawLetters: 'Remplacez chaque lettre par sa molécule.',
    /** @param {string} letters */
    missing: (letters) => `Il manque ${letters}.`,
    /** @param {string} letters @param {string} names what is drawn there, when it has a name */
    wrongLetter: (letters, names) => `${letters} : votre dessin${names ? ` (${names})` : ''} n’est pas ce que donne cette flèche.`,
    // A mistake carried forward, as a teacher marks it on paper.
    /** @param {string} letters @param {string} parent the letter its arrow comes from */
    carried: (letters, parent) => `${letters} découle bien de votre ${parent} : c’est ${parent} qui est à revoir.`,
    /** @param {string} letters @param {string} names @param {string} reaction a line of the solution */
    letter: (letters, names, reaction) => `${letters} : ${names}. Réaction : ${reaction}.`,
    // The exercise in the panel (editor.js KINDS).
    title: 'Exercice de synthèse',
    /** @param {number} n ten routes, or five maps */ seriesOf: (n) => `Série de ${n} synthèses`,
    type: 'Type',
    levels: { route: 'Voie de synthèse', puzzle: 'Casse-tête' },
    /** @param {string} from @param {string} to */ target: (from, to) => `${from} → ${to}`,
    prompt: 'Faites la voie : les conditions de chaque flèche, et la molécule qu’elles donnent dans la case qui suit.',
    help: 'Dessinez avec les outils Chaîne, Cycle, Liaison et Atome ; le − d’un ion se pose avec l’outil Charge, réglé sur − dans sa petite fenêtre. Plusieurs voies peuvent être justes.',
    // Until an arrow is touched; then its menu.
    touch: 'Touchez une flèche pour choisir ses conditions.',
    // Over Copier and Coller (SPEC, Recopier une molécule).
    copyRoute: 'Touchez une molécule avec la Sélection, puis Copier : Coller la recopie dans la case vide suivante.',
    copyMap: 'Touchez une molécule avec la Sélection, puis Copier : Coller la recopie à côté, à glisser près de sa lettre.',
    /** @param {number} n */ arrowLabel: (n) => `Flèche ${n}`,
    choose: 'Choisir les conditions…',
    // Short, side by side: with four steps, Vérifier stays in sight.
    addStep: '+ Étape',
    dropStep: '− Étape',
    addStepTitle: 'Ajouter une étape',
    dropStepTitle: 'Enlever la dernière étape',
    /** @param {number} n how long the shortest route is, as the recap says it */ steps: (n) => `${n} étapes`,
    // A map (a casse-tête): what it starts from, what to do, and how the recap says it.
    /** @param {string} from */ mapTarget: (from) => `Carte de réactions : ${from}`,
    // As on paper: the letter is where its molecule goes (SPEC, Casse-tête).
    mapPrompt: 'Remplacez chaque lettre par sa molécule : effacez-la avec la Gomme, puis dessinez à sa place. Deux lettres jointes par un + : deux molécules côte à côte. Une flèche « ? » : touchez-la et choisissez ses conditions.',
    mapHelp: 'Chaque flèche porte ses conditions. Dessinez avec les outils Chaîne, Cycle, Liaison et Atome ; le − d’un ion se pose avec l’outil Charge, réglé sur − dans sa petite fenêtre. Vérifier et Solution valent pour la lettre choisie, ou pour toutes.',
    // One letter at a time (SPEC): the menu over Vérifier and Solution.
    letterLabel: 'Lettre',
    allLetters: 'Toutes',
    // An arrow to find (SPEC, Casse-tête): called by the molecule drawn after it, given.
    /** @param {string} name */ hiddenArrow: (name) => `Flèche → ${name}`,
    /** @param {string} label */ chooseArrow: (label) => `${label} : touchez la flèche et choisissez ses conditions.`,
    /** @param {string} label */ wrongArrow: (label) => `${label} : ces conditions ne donnent pas cette molécule.`,
    /** @param {string} label @param {string} text @param {string} reaction a line of the solution */
    arrowLine: (label, text, reaction) => `${label} : ${text}. Réaction : ${reaction}.`,
    /** @param {number} n */ letters: (n) => `${n} lettres`,
  },
  // The Exercice mode: a series of molecules to name or to draw (naming/exercise.js).
  exercise: {
    // The three exercises of the Exercice menu.
    kinds: { naming: 'Nomenclature', mechanism: 'Mécanismes', synthesis: 'Synthèses' },
    title: 'Exercice de nomenclature',
    /** @param {number} n */ seriesOf: (n) => `Série de ${n} molécules`,
    // The catalogue (SPEC, Exercices de nomenclature, Choisir la série); its other words are the mechanisms'.
    chooser: {
      /** @param {string} section */ line: (section) => `Nomenclature · ${section}`,
      mixSection: 'figure 2.21',
      mixLine: 'Plusieurs familles à la fois · figure 2.21',
      intro: 'Chapitre 2 · une section du manuel par série, dans l’ordre du cours',
      // The direction (SPEC, Le sens): its name, its short name in a pill, its sentence.
      dirs: { both: 'Nommer et dessiner', name: 'Nommer seulement', draw: 'Dessiner seulement' },
      dirsShort: { both: 'Nommer + dessiner', name: 'Nommer', draw: 'Dessiner' },
      dirHelp: { both: 'Une molécule à nommer, puis un nom à dessiner, à tour de rôle.', name: 'Des molécules dessinées : écrivez leur nom.', draw: 'Des noms : dessinez chaque molécule au-dessus de son nom.' },
      /** @param {string} dir */ dirOf: (dir) => `Changer de sens : ${dir}`,
    },
    levels: { alkanes: 'Alcanes (2.5.1)', cycloalkanes: 'Cycloalcanes (2.5.2)', halogens: 'Halogénés (2.5.3)', alkenes: 'Alcènes (2.5.4)', alkynes: 'Alcynes (2.5.5)', aromatics: 'Benzéniques (2.5.6)', ethers: 'Éthers (2.5.7)', alcohols: 'Alcools (2.5.8)', aldehydes: 'Aldéhydes (2.5.9)', ketones: 'Cétones (2.5.10)', mix: 'Mélange' },
    /** @param {number} k @param {number} n */ question: (k, n) => `Question ${k} sur ${n}`,
    nameIt: 'Nommez cette molécule selon les règles de l’UICPA.',
    drawIt: 'Dessinez la molécule au-dessus de son nom :',
    drawHelp: 'Dessinez la molécule avec les outils à gauche, puis vérifiez.',
    answer: 'Votre réponse',
    placeholder: 'ex. 2-méthylpentane',
    check: 'Vérifier',
    clear: 'Effacer le dessin',
    solution: 'Solution',
    next: 'Suivant',
    score: 'Voir le score',
    firstCheck: 'Suivant s’active après une vérification ou la solution. Seule la première vérification compte dans le score.',
    right: 'Bonne réponse',
    remark: 'Compté bon, avec une remarque',
    // The student's marks, judged in a remark (SPEC, Annotations): the name they lead to, when the namer gives one.
    /** @param {string} name @param {string} rule */
    markChain: (name, rule) => `${name ? `Avec la chaîne surlignée, le nom serait ${name}.` : 'La chaîne surlignée n’est pas la chaîne principale.'} ${rule}`,
    /** @param {string} name @param {string} rule */
    markNumbering: (name, rule) => `${name ? `Numérotée depuis votre 1, la chaîne donnerait ${name}.` : 'Votre 1 n’est pas au bon carbone.'} ${rule}`,
    markBranched: 'La partie surlignée n’est pas une seule chaîne : surlignez seulement la chaîne principale.',
    wrongRule: 'Une règle est brisée',
    wrong: 'Ce n’est pas le nom attendu',
    tryAgain: 'Vérifiez dans l’ordre : la chaîne principale, la numérotation, puis l’ordre alphabétique des substituants.',
    /** @param {string} name */ write: (name) => `On écrit : ${name}.`,
    emptyName: 'Tapez un nom avant de vérifier.',
    emptyDraw: 'Dessinez d’abord la molécule.',
    // No article before the name: it would need its gender and elision (la butanone, l’éthanol).
    /** @param {string} name */ drawnRight: (name) => `C’est bien la molécule demandée : ${name}.`,
    drawnWrong: 'Ce n’est pas la molécule demandée',
    /** @param {string} name */ yourDrawing: (name) => `Votre dessin : ${name}.`,
    /** @param {number} a @param {number} b */ carbons: (a, b) => `Votre dessin compte ${a} carbone${a > 1 ? 's' : ''} ; il en faut ${b}.`,
    others: 'Vérifiez les atomes autres que le carbone : l’outil Atome change l’élément d’un atome.',
    place: 'Les atomes sont les bons, mais pas à leur place : vérifiez la numérotation de la chaîne principale.',
    doubles: 'Vérifiez les liaisons doubles et triples : leur nombre et leur place.',
    steps: {
      /** @param {boolean} ring @param {number} n @param {string} name @param {string} why the principal group's suffix, 'multiples' or 'longest' */
      parent: (ring, n, name, why) => (ring ? `Chaîne principale : le cycle de ${n} carbones, ${name}.`
        : `Chaîne principale : ${/** @type {Record<string, string>} */ ({ ol: 'celle qui porte l’OH', al: 'celle qui porte le CHO', one: 'celle qui porte le C=O', multiples: 'celle qui porte les liaisons multiples', longest: 'la plus longue' })[why]}, ${n} carbone${n > 1 ? 's' : ''}, ${name}.`),
      // The principal group, by its suffix; written: whether the name shows its locant.
      principal: {
        /** @param {number[]} at @param {boolean} written */
        ol: (at, written) => `Fonction prioritaire : alcool, suffixe -ol en ${at.join(' et ')}${written ? '' : ' ; seule place possible, son indice ne s’écrit pas'}.`,
        al: () => 'Fonction prioritaire : aldéhyde, suffixe -al, toujours en bout de chaîne : son indice 1 ne s’écrit pas.',
        carbaldéhyde: () => 'Fonction prioritaire : aldéhyde sur un cycle, suffixe -carbaldéhyde ; le carbone du CHO ne compte pas dans le cycle.',
        /** @param {number[]} at @param {boolean} written */
        one: (at, written) => `Fonction prioritaire : cétone, suffixe -one en ${at.join(' et ')}${written ? '' : ' ; seule place possible, son indice ne s’écrit pas'}.`,
      },
      /** @param {string} group @param {string} word */
      retained: (group, word) => `${group} donne au benzène son nom familier, ${word} : il prend l’indice 1.`,
      /** @param {string} list */ prefixes: (list) => `Substituants et indices : ${list}.`,
      none: 'Aucun substituant.',
      /** @param {string} name @param {number[]} locants */ at: (name, locants) => `${name} en ${locants.join(' et ')}`,
      /** @param {string} name */ name: (name) => `Nom : ${name}.`,
    },
    done: 'Série terminée',
    again: 'Recommencer la série',
    newSeries: 'Nouvelle série',
    nameDir: 'nommer',
    drawDir: 'dessiner',
    withRemark: 'avec remarque',
    /** @param {number} k @param {number} n @param {string} level @param {number} seed */
    status: (k, n, level, seed) => `Question ${k} sur ${n} · ${level} · graine ${seed}`,
    /** @param {number} good @param {number} n */ scoreStatus: (good, n) => `Score : ${good} sur ${n}`,
  },
  /** @param {number} q */
  chargeText: (q) => (q === 0 ? '0' : `${Math.abs(q) > 1 ? Math.abs(q) : ''}${q > 0 ? '+' : '−'}`),
};
