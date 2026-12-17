import nationalStats from "./national-stats.json";

export interface EditorialSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  table?: {
    headers: string[];
    rows: Array<Array<string>>;
  };
}

export interface EditorialArticle {
  slug: string;
  category: string;
  title: string;
  shortTitle: string;
  description: string;
  publishedAt: string;
  readingTimeMin: number;
  keyTakeaway: string;
  sections: EditorialSection[];
  relatedCommunes: Array<{ label: string; href: string }>;
  relatedDuelHref?: string;
  relatedDuelLabel?: string;
}

const top10Exp = nationalStats.top50LargeCitiesByCfeDesc.slice(0, 12);
const top10Cheap = nationalStats.top50LargeCitiesByCfeAsc.slice(0, 10);
const topDeptsExp = nationalStats.mostExpensiveDepts.slice(0, 10);
const topDeptsCheap = nationalStats.cheapestDepts.slice(0, 10);

export const ANALYSES: readonly EditorialArticle[] = [
  {
    slug: "palmares-50-grandes-villes-cfe-france",
    category: "Palmarès Data · REI 2025",
    title: "Palmarès officiel des 50 grandes villes où la CFE est la plus chère (et la moins chère) en France",
    shortTitle: "Palmarès des 50 grandes villes CFE",
    description:
      "Classement intégral issu du fichier officiel DGFiP REI 2025 pour les 50 communes les plus peuplées de France en tranche 3 (32 601 € – 100 000 € de CA) : de 69 € à Paris jusqu'à 923 € à Saint-Denis.",
    publishedAt: "2026-12-14",
    readingTimeMin: 6,
    keyTakeaway: `Sur les ${nationalStats.validCommunes.toLocaleString("fr-FR")} communes à barème diffusé du REI 2025, la CFE médiane en tranche 3 atteint ${nationalStats.national.medianCfeT3} € (${nationalStats.national.popWeightedAvgCfeT3} € en moyenne pondérée par la population). Seules ${nationalStats.national.pctCheaperOrEqualParis} % des communes françaises égalent ou battent Paris (69 €).`,
    sections: [
      {
        heading: "Un rapport de 1 à 13 entre grandes villes françaises",
        paragraphs: [
          "Deux freelances ou dirigeants de SASU réalisant exactement 60 000 € de chiffre d'affaires annuel sans local commercial paient une Cotisation Foncière des Entreprises radicalement différente selon la commune de leur siège social. Les données brutes du Recensement des Éléments d'Imposition (REI 2025, DGFiP) révèlent un écart supérieur à 850 € par an entre Paris (69 €) et les grandes villes les plus taxées.",
          "Contrairement à une idée reçue, le taux voté ne suffit jamais à prédire la facture : la CFE minimum résulte de la multiplication du taux global intercommunal/communal par la base minimum votée par la commune dans chacune des 6 tranches légales de l'article 1647 D du CGI.",
        ],
      },
      {
        heading: "Top 12 des grandes villes les plus chères (Tranche 3 : 32 601 € – 100 000 €)",
        paragraphs: [
          "Voici les 12 grandes villes françaises (parmi les 50 communes les plus peuplées) affichant la cotisation minimum la plus lourde en tranche 3, hors frais de gestion DGFiP (~1 %).",
        ],
        table: {
          headers: ["Ville (Dept)", "Taux CFE", "Base min. T3", "CFE T3", "Écart vs Paris"],
          rows: top10Exp.map((c) => [
            `${c.commune} (${c.dept})`,
            `${c.taux.toFixed(2).replace(".", ",")} %`,
            `${c.base_t3.toLocaleString("fr-FR")} €`,
            `${c.cfe_t3} €`,
            `+${c.diff_paris_t3} €`,
          ]),
        },
      },
      {
        heading: "Les grandes villes les moins chères en tranche 3",
        paragraphs: [
          "À l'autre extrémité du classement des 50 plus grandes villes, Paris écrase la concurrence grâce à une combinaison unique : un taux CFE très modéré (16,52 %) couplé à une base minimum de seulement 416 € sur les trois premières tranches (jusqu'à 100 000 € de chiffre d'affaires).",
        ],
        table: {
          headers: ["Ville (Dept)", "Taux CFE", "Base min. T3", "CFE T3", "Écart vs Paris"],
          rows: top10Cheap.map((c) => [
            `${c.commune} (${c.dept})`,
            `${c.taux.toFixed(2).replace(".", ",")} %`,
            `${c.base_t3.toLocaleString("fr-FR")} €`,
            `${c.cfe_t3} €`,
            c.diff_paris_t3 === 0 ? "Référence" : `+${c.diff_paris_t3} €`,
          ]),
        },
      },
      {
        heading: "Ce que cela implique concrètement pour un dirigeant",
        paragraphs: [
          "Pour une société (SASU, EURL, SAS, SARL, SCI) sans local commercial physique implantée dans une métropole dépassant 400 € de CFE T3 (Bordeaux, Toulouse, Marseille, Nice, Strasbourg, Rennes, Lyon, Nantes, Saint-Denis, Créteil), le coût annuel HT d'une domiciliation agréée à Paris (192 € à 238 € HT/an) est intégralement absorbé par la baisse de CFE — tout en retirant l'adresse personnelle du dirigeant de Pappers et Societe.com.",
        ],
      },
    ],
    relatedCommunes: [
      { label: "Saint-Denis (923 €)", href: "/cfe/saint-denis-93066/" },
      { label: "Bordeaux (825 €)", href: "/cfe/bordeaux-33063/" },
      { label: "Toulouse (697 €)", href: "/cfe/toulouse-31555/" },
      { label: "Paris (69 €)", href: "/cfe/paris-75056/" },
    ],
    relatedDuelHref: "/comparatif/domiciliation-paris-vs-domicile/",
    relatedDuelLabel: "Calculer le seuil de rentabilité Domiciliation Paris vs Domicile",
  },
  {
    slug: "pourquoi-paris-facture-69-euros-cfe-contre-825-bordeaux",
    category: "Analyse Fiscale",
    title: "Pourquoi Paris facture 69 € de CFE jusqu'à 100 000 € de CA quand Bordeaux facture 825 €",
    shortTitle: "Paris 69 € vs Bordeaux 825 € : l'explication",
    description:
      "Décryptage chiffré de l'anomalie fiscale parisienne : taux à 16,52 %, base plate à 416 € sur les tranches 1 à 3, et rupture brutale au passage des 100 000 € de CA.",
    publishedAt: "2026-12-14",
    readingTimeMin: 5,
    keyTakeaway:
      "Paris cumule le double avantage d'un taux 2,1× plus bas que Bordeaux (16,52 % vs 35,06 %) et d'une base minimum 5,6× inférieure en tranche 3 (416 € vs 2 353 €). Attention toutefois au palier des 100 000 € de CA où la base parisienne saute à 2 432 € (402 € de CFE).",
    sections: [
      {
        heading: "La mécanique exacte des deux multiplicateurs",
        paragraphs: [
          "La cotisation minimum de CFE (article 1647 D du CGI) répond à une formule arithmétique simple : Base minimum communale × Taux global CFE (plus ~1 % de frais de gestion DGFiP). Or Paris et Bordeaux ont fait deux choix politiques diamétralement opposés sur ces deux leviers.",
          "À Paris (code INSEE 75056), le Conseil de Paris s'appuie sur une assiette géante de grandes entreprises et de sièges sociaux disposant de vastes bureaux taxés à la valeur locative réelle. Cela lui permet de maintenir un taux de 16,52 % et une base minimum plancher de 416 € pour toutes les entreprises sous 100 000 € de chiffre d'affaires.",
          "À Bordeaux (code INSEE 33063), le taux global atteint 35,06 % et la base minimum en tranche 3 (32 601 € à 100 000 € de CA) est fixée à 2 353 €, soit quasi au plafond légal autorisé par le CGI. Résultat immédiat : 2 353 € × 35,06 % = 825 € (hors frais de gestion), contre 416 € × 16,52 % = 69 € à Paris.",
        ],
        table: {
          headers: ["Tranche CA (N-2)", "Base Paris", "CFE Paris", "Base Bordeaux", "CFE Bordeaux", "Économie brute"],
          rows: [
            ["5 001 – 10 000 € (T1)", "416 €", "69 €", "589 €", "207 €", "-138 €"],
            ["10 001 – 32 600 € (T2)", "416 €", "69 €", "1 179 €", "413 €", "-344 €"],
            ["32 601 – 100 000 € (T3)", "416 €", "69 €", "2 353 €", "825 €", "-756 €"],
            ["100 001 – 250 000 € (T4)", "2 432 €", "402 €", "3 303 €", "1 158 €", "-756 €"],
            ["250 001 – 500 000 € (T5)", "2 432 €", "402 €", "5 897 €", "2 067 €", "-1 665 €"],
            ["> 500 000 € (T6)", "2 432 €", "402 €", "7 669 €", "2 689 €", "-2 287 €"],
          ],
        },
      },
      {
        heading: "Le détail que les comparateurs oublient : le saut au-delà de 100 000 €",
        paragraphs: [
          "Beaucoup d'articles promettent une « CFE à 69 € à Paris » sans préciser le plafond de chiffre d'affaires. Dès que votre CA N-2 dépasse 100 000 € (Tranche 4), la base minimum parisienne passe de 416 € à 2 432 €, portant la CFE parisienne à 402 € hors frais de gestion.",
          "Pour autant, même en tranche 4, l'écart face à Bordeaux (1 158 €) reste exactement de 756 €/an — et explose à 1 665 €/an en tranche 5 (250k–500k €) et 2 287 €/an au-delà de 500 000 € de CA !",
        ],
      },
    ],
    relatedCommunes: [
      { label: "Bordeaux (825 €)", href: "/cfe/bordeaux-33063/" },
      { label: "Paris (69 €)", href: "/cfe/paris-75056/" },
      { label: "Lyon (644 €)", href: "/cfe/lyon-69123/" },
      { label: "Marseille (683 €)", href: "/cfe/marseille-13055/" },
    ],
    relatedDuelHref: "/comparatif/les-tricolores-vs-sedomicilier/",
    relatedDuelLabel: "Comparer Les Tricolores vs SeDomicilier à Paris",
  },
  {
    slug: "domiciliation-sasu-eurl-vs-micro-entreprise-bofip",
    category: "Doctrine Fiscale · BOFiP",
    title: "Domiciliation SASU/EURL vs Micro-entreprise : ce que dit réellement le BOFiP",
    shortTitle: "Domiciliation & BOFiP : SASU vs Micro",
    description:
      "Pourquoi la domiciliation commerciale à Paris sécurise légalement la CFE en SASU/EURL, mais peut être requalifiée pour un micro-entrepreneur travaillant depuis chez lui.",
    publishedAt: "2026-12-14",
    readingTimeMin: 6,
    keyTakeaway:
      "En société (SASU, EURL, SAS, SARL, SCI) sans autre local physique, le siège domicilié à Paris fixe légalement le lieu d'imposition CFE. En micro-entreprise/EI sédentaire, la doctrine BOI-IF-CFE-20-20-40-10 rattache l'impôt au lieu réel d'exercice.",
    sections: [
      {
        heading: "Ce que prévoient l'article 1473 du CGI et le BOI-IF-CFE-20-20-40-10",
        paragraphs: [
          "Aux termes de l'article 1473 du Code général des impôts, la CFE est établie dans chaque commune où le redevable dispose de locaux ou de terrains. Lorsqu'un indépendant ou une société ne dispose d'aucun local commercial dédié (consultant, développeur, formateur, e-commerçant sans entrepôt), la règle de la cotisation minimum (Art. 1647 D CGI) s'applique au lieu du principal établissement.",
          "C'est ici que la distinction juridique entre personne morale (société) et personne physique (EI / micro-entreprise) devient déterminante.",
        ],
        bullets: [
          "Société commerciale ou civile (SASU, EURL, SAS, SARL, SCI) : le contrat de domiciliation auprès d'une société agréée par la Préfecture établit légalement le siège social inscrit au RCS (Kbis). En l'absence d'établissement secondaire matériel ailleurs, la société relève du Service des Impôts des Entreprises (SIE) de son siège parisien.",
          "Micro-entreprise / Entreprise Individuelle sédentaire (travail exclusif à domicile) : la doctrine administrative (BOI-IF-CFE-20-20-40-10) précise que les exploitants individuels n'ayant pas de local professionnel propre sont imposés au lieu où ils exercent effectivement leur activité, c'est-à-dire à leur habitation si tout y est réalisé.",
          "Micro-entreprise / EI réellement itinérante ou exercée chez les clients : lorsqu'aucune pièce du domicile n'est dédiée et que la prestation se déroule hors domicile (missions en régie, chantiers, déplacements), la domiciliation est plus défendable, mais reste soumise à l'appréciation factuelle du SIE.",
        ],
      },
      {
        heading: "Attention aux promesses marketing trompeuses",
        paragraphs: [
          "De nombreux comparateurs généralistes affichent « Économisez 700 € de CFE » à un auto-entrepreneur travaillant 100 % depuis son salon à Bordeaux ou Toulouse. C'est fiscalement risqué : en cas de contrôle ou de déclaration 1447-C mentionnant un exercice au domicile, le SIE local peut réclamer la CFE de votre commune de résidence.",
          "Sur Baromètre CFE, notre simulateur bascule automatiquement un bandeau d'avertissement BOFiP dès que vous sélectionnez Micro-entreprise / EI, et distingue honnêtement l'avantage fiscal (sécurisé en société) de l'avantage vie privée (valable pour tous les statuts).",
        ],
      },
    ],
    relatedCommunes: [
      { label: "Paris (75056)", href: "/cfe/paris-75056/" },
      { label: "Toulouse (31555)", href: "/cfe/toulouse-31555/" },
      { label: "Nantes (44109)", href: "/cfe/nantes-44109/" },
    ],
    relatedDuelHref: "/comparatif/sasu-vs-micro-entreprise-cfe/",
    relatedDuelLabel: "Voir le comparatif SASU / EURL vs Micro-entreprise",
  },
  {
    slug: "masquer-gratuitement-adresse-personnelle-pappers-insee",
    category: "Vie Privée · INSEE & Kbis",
    title: "Comment masquer gratuitement son adresse personnelle sur Pappers, Societe.com et l'INSEE",
    shortTitle: "Masquer son adresse sur Pappers & INSEE",
    description:
      "Guide honnête : quand l'option gratuite de non-diffusion INSEE suffit (micro-entreprise/EI), et pourquoi elle ne fonctionne pas pour masquer le siège d'une SASU/EURL.",
    publishedAt: "2026-12-14",
    readingTimeMin: 4,
    keyTakeaway:
      "Si vous êtes en micro-entreprise ou EI, l'INSEE permet de masquer gratuitement votre adresse sur le répertoire Sirene en 2 minutes (statut-diffusion-siret.insee.fr). En revanche, pour une SASU/EURL, l'adresse du siège social reste obligatoirement publique au RCS.",
    sections: [
      {
        heading: "1. Micro-entreprise / EI : le réflexe 100 % gratuit avant de payer une domiciliation",
        paragraphs: [
          "Beaucoup d'indépendants souscrivent une domiciliation commerciale à 200 €/an uniquement pour disparaître de Google, Pappers et Societe.com. Si vous exercez en Entreprise Individuelle ou micro-entreprise, sachez qu'il existe une procédure officielle gratuite.",
          "Rendez-vous sur statut-diffusion-siret.insee.fr (portail officiel de l'INSEE) et demandez le passage en « diffusion partielle » (non-diffusion commerciale). Sous quelques jours, votre adresse personnelle disparaît des flux open data Sirene puis des agrégateurs (Pappers, Societe.com, Annuaire des Entreprises).",
        ],
        bullets: [
          "Limites de la non-diffusion INSEE : votre adresse personnelle reste obligatoire sur vos factures clients, devis et mentions légales de site web (sauf domiciliation commerciale).",
          "Si vous souhaitez une adresse professionnelle distincte sur vos factures, la domiciliation commerciale reste la seule solution conforme.",
        ],
      },
      {
        heading: "2. Société (SASU, EURL, SAS, SARL, SCI) : la domiciliation comme seul bouclier complet",
        paragraphs: [
          "Une société est une personne morale immatriculée au Registre du Commerce et des Sociétés (RCS). L'adresse de son siège social est une mention légale publique inscrite sur l'extrait Kbis et les statuts déposés au greffe : elle ne peut pas être masquée via la non-diffusion INSEE.",
          "Depuis les décrets récents permettant l'occultation de l'adresse personnelle du dirigeant dans certains actes, le siège social lui-même demeure public. Si le siège social est votre domicile personnel, votre adresse reste visible sur tous les registres publics. Domicilier le siège chez un prestataire agréé Préfecture résout le problème à la racine tout en abaissant la CFE à 69 €/an à Paris (jusqu'à 100 k€ de CA).",
        ],
      },
    ],
    relatedCommunes: [
      { label: "Puteaux (469 €)", href: "/cfe/puteaux-92062/" },
      { label: "Lyon (644 €)", href: "/cfe/lyon-69123/" },
      { label: "Paris (69 €)", href: "/cfe/paris-75056/" },
    ],
    relatedDuelHref: "/comparatif/domiciliation-paris-vs-domicile/",
    relatedDuelLabel: "Arbitrer Domiciliation Paris vs Domicile",
  },
  {
    slug: "transfert-siege-social-paris-cout-delai-rentabilite",
    category: "Formalités · Transfert de Siège",
    title: "Transfert de siège social vers Paris pour réduire sa CFE : coût réel, délai et seuil de rentabilité",
    shortTitle: "Transfert de siège vers Paris : coût & ROI",
    description:
      "Budget détaillé d'un transfert de siège hors ressort vers Paris (greffe, 2 annonces légales, formaliste), calendrier du 31 décembre et temps d'amortissement réel.",
    publishedAt: "2026-12-14",
    readingTimeMin: 5,
    keyTakeaway:
      "Un transfert hors département vers Paris coûte entre 350 € et 480 € une seule fois (greffe + 2 annonces légales + accompagnement). Dans une ville comme Bordeaux (825 €) ou Toulouse (697 €), il est rentabilisé dès les 9 à 12 premiers mois.",
    sections: [
      {
        heading: "Décomposition exacte des frais de transfert hors ressort",
        paragraphs: [
          "Lorsque vous transférez une SASU ou EURL existante depuis un autre département vers Paris (75), il s'agit d'un transfert « hors ressort » (changement de tribunal de commerce). Voici les postes de coûts réels constatés :",
        ],
        bullets: [
          "Frais de greffe (Guichet Unique INPI / Greffe de Paris) : environ 220 € à 240 € TTC.",
          "Publication de 2 avis dans un Journal d'Annonces Légales (JAL) — un dans l'ancien département, un à Paris : environ 210 € à 240 € HT au total selon la forme juridique (forfait légal).",
          "Accompagnement juridique optionnel (LegalPlace, Legalstart ou expert-comptable) : 99 € à 199 € HT (0 € si vous rédigez vous-même votre PV d'AG et vos statuts mis à jour sur formalites.entreprises.gouv.fr).",
          "Frais récurrents : abonnement de domiciliation Paris dès 192 € HT/an (SeDomicilier scan seul) ou 238 € HT/an (Les Tricolores Trico Scan), 100 % déductible du résultat imposable.",
        ],
      },
      {
        heading: "La règle d'or calendaire : la date du 1er janvier (Art. 1478 CGI)",
        paragraphs: [
          "La CFE est établie pour l'année entière d'après les faits existants au 1er janvier. Si votre transfert de siège vers Paris est effectif avant le 31 décembre de l'année N, c'est le barème de Paris qui s'applique dès la CFE de l'année N+1. Si vous le réalisez le 15 janvier de l'année N+1, vous paierez encore une année pleine dans votre ancienne commune.",
          "Anticipez toujours 3 à 4 semaines avant la fin d'année (délai moyen de délivrance du nouveau Kbis via le Guichet Unique INPI).",
        ],
      },
    ],
    relatedCommunes: [
      { label: "Bordeaux (825 €)", href: "/cfe/bordeaux-33063/" },
      { label: "Marseille (683 €)", href: "/cfe/marseille-13055/" },
      { label: "Rennes (649 €)", href: "/cfe/rennes-35238/" },
    ],
    relatedDuelHref: "/comparatif/legalplace-vs-legalstart-transfert-siege/",
    relatedDuelLabel: "Comparer LegalPlace vs Legalstart pour le transfert de siège",
  },
  {
    slug: "exonerations-cfe-creation-annee-1-annee-2-ca-5000",
    category: "Réglementation · CGI",
    title: "Exonérations CFE légales : 1re année à 0 €, -50 % la 2e année et seuil des 5 000 € de CA",
    shortTitle: "Exonérations CFE (Année 1, Année 2, 5 000 €)",
    description:
      "Toutes les exonérations de plein droit inscrites au Code général des impôts (Art. 1478 & 1647 D CGI) et les démarches 1447-C à ne pas manquer.",
    publishedAt: "2026-12-14",
    readingTimeMin: 4,
    keyTakeaway:
      "Vous ne payez jamais de CFE l'année civile de création (0 €), bénéficiez de -50 % sur la base la 2e année, et êtes exonéré de façon permanente tant que votre chiffre d'affaires N-2 ne dépasse pas 5 000 €.",
    sections: [
      {
        heading: "Les 3 mécanismes d'allègement automatiques",
        paragraphs: [
          "Avant même d'envisager une domiciliation pour optimiser votre CFE, vérifiez si vous n'êtes pas déjà exonéré de plein droit :",
        ],
        bullets: [
          "Année 1 (création — Art. 1478 II CGI) : 0 € de CFE du jour de la création jusqu'au 31 décembre de la même année civile. Pensez à renvoyer la déclaration initiale 1447-C-SD avant le 31 décembre.",
          "Année 2 (première année d'imposition) : la base minimum communale est divisée par deux (-50 %). À Bordeaux en T3, la CFE de 2e année est donc d'environ 412 € avant de passer à 825 € en année 3.",
          "Très petits chiffres d'affaires (Art. 1647 D CGI) : exonération totale et permanente de CFE (et des taxes consulaires associées) lorsque le chiffre d'affaires de la période de référence (N-2) est inférieur ou égal à 5 000 €.",
        ],
      },
      {
        heading: "Autres exonérations sectorielles à vérifier",
        paragraphs: [
          "Certaines activités bénéficient également d'exonérations spécifiques (artisans travaillant seuls ou avec un apprenti sous conditions strictes de l'article 1452 du CGI, auteurs/artistes, professeurs particuliers à domicile, zones ZRR/FRR ou QPV). Consultez votre espace professionnel impots.gouv.fr dès le mois de novembre (échéance de paiement fixée au 15 décembre).",
        ],
      },
    ],
    relatedCommunes: [
      { label: "Paris (75056)", href: "/cfe/paris-75056/" },
      { label: "Strasbourg (656 €)", href: "/cfe/strasbourg-67482/" },
      { label: "Nice (698 €)", href: "/cfe/nice-06088/" },
    ],
  },
  {
    slug: "departements-cfe-plus-chere-moins-chere-france",
    category: "Cartographie · 101 Départements",
    title: "Carte des 101 départements : où la CFE minimum pèse le plus (et le moins) sur les indépendants",
    shortTitle: "Classement des 101 départements CFE",
    description:
      "Moyennes départementales calculées sur les 34 905 communes du REI 2025 DGFiP : disparités géographiques entre Île-de-France, façade méditerranéenne et territoires ruraux.",
    publishedAt: "2026-12-14",
    readingTimeMin: 5,
    keyTakeaway: `Les écarts moyens entre départements dépassent 500 €/an en tranche 3 : de Paris (69 €) jusqu'aux départements les plus taxés comme la ${topDeptsExp[0]?.name} (${topDeptsExp[0]?.avgCfeT3} € en moyenne).`,
    sections: [
      {
        heading: "Top 10 des départements les plus chers en CFE moyenne (Tranche 3)",
        paragraphs: [
          "En agrégeant l'ensemble des communes à barème diffusé par département (REI 2025), les départements urbains de petite couronne parisienne et du sud-est affichent les cotisations minimum moyennes les plus élevées de France.",
        ],
        table: {
          headers: ["Département", "Taux moyen", "CFE T3 moyenne"],
          rows: topDeptsExp.map((d) => [
            `${d.name} (${d.code})`,
            d.avgTaux !== null ? `${d.avgTaux.toFixed(2).replace(".", ",")} %` : "N/D",
            `${d.avgCfeT3} €`,
          ]),
        },
      },
      {
        heading: "Les 10 départements les plus modérés en CFE moyenne (Tranche 3)",
        paragraphs: [
          "À l'inverse, Paris et plusieurs départements à dominante rurale maintiennent des taux et des bases minimum sensiblement inférieurs à la moyenne pondérée nationale (473 €).",
        ],
        table: {
          headers: ["Département", "Taux moyen", "CFE T3 moyenne"],
          rows: topDeptsCheap.map((d) => [
            `${d.name} (${d.code})`,
            d.avgTaux !== null ? `${d.avgTaux.toFixed(2).replace(".", ",")} %` : "N/D",
            `${d.avgCfeT3} €`,
          ]),
        },
      },
    ],
    relatedCommunes: [
      { label: "Explorer les 101 départements", href: "/departements/" },
      { label: "Seine-Saint-Denis (93)", href: "/departement/93-seine-saint-denis/" },
      { label: "Gironde (33)", href: "/departement/33-gironde/" },
    ],
  },
  {
    slug: "arbitrage-paris-petite-couronne-92-93-94-cfe",
    category: "Focus Grand Paris",
    title: "Paris (69 €) vs Petite Couronne (Saint-Denis 923 €, Créteil 869 €, Puteaux 469 €) : le paradoxe du Grand Paris",
    shortTitle: "Grand Paris : 69 € intra-muros vs 923 € en banlieue",
    description:
      "À quelques stations de métro de distance, la CFE d'une SASU passe de 69 € dans Paris intra-muros à 923 € à Saint-Denis ou 869 € à Créteil. Analyse REI 2025.",
    publishedAt: "2026-12-14",
    readingTimeMin: 4,
    keyTakeaway:
      "Franchir le boulevard périphérique multiplie la CFE minimum par 6 à 13 : Puteaux (469 €), Montreuil (664 €), Créteil (869 €) et Saint-Denis (923 €) sont tous dans le Grand Paris mais facturent bien plus que Paris intra-muros (69 €).",
    sections: [
      {
        heading: "Le choc fiscal du périphérique parisien",
        paragraphs: [
          "Pour les consultants, agences et sociétés de services situés en Hauts-de-Seine (92), Seine-Saint-Denis (93) ou Val-de-Marne (94), l'arbitrage domiciliation Paris est souvent le plus évident de toute la France : le nouveau siège parisien se trouve à 15 minutes de RER, tout en divisant la CFE par un facteur de 7 à 13.",
        ],
        table: {
          headers: ["Commune (Grand Paris)", "Taux CFE", "Base T3", "CFE T3", "Gain net SASU* (SeDomicilier)"],
          rows: [
            ["Paris (75056)", "16,52 %", "416 €", "69 €", "Référence"],
            ["Puteaux (92062)", "20,54 %", "2 281 €", "469 €", "+208 €/an"],
            ["Montreuil (93048)", "38,67 %", "1 717 €", "664 €", "+403 €/an"],
            ["Créteil (94028)", "35,87 %", "2 424 €", "869 €", "+608 €/an"],
            ["Saint-Denis (93066)", "38,44 %", "2 400 €", "923 €", "+662 €/an"],
          ],
        },
      },
      {
        heading: "Un gain net immédiat dès la première année pleine",
        paragraphs: [
          "*Calcul net SASU basé sur une domiciliation Paris avec scan inclus à 16 € HT/mois (192 € HT/an, charge déductible de l'IS) + 69 € de CFE Paris = 261 €/an tout compris. À Saint-Denis ou Créteil, la seule économie de CFE finance plus de 3 années de domiciliation chaque année !",
        ],
      },
    ],
    relatedCommunes: [
      { label: "Saint-Denis (923 €)", href: "/cfe/saint-denis-93066/" },
      { label: "Créteil (869 €)", href: "/cfe/creteil-94028/" },
      { label: "Montreuil (664 €)", href: "/cfe/montreuil-93048/" },
      { label: "Puteaux (469 €)", href: "/cfe/puteaux-92062/" },
    ],
    relatedDuelHref: "/comparatif/les-tricolores-vs-sedomicilier/",
    relatedDuelLabel: "Comparer les meilleures adresses Paris",
  },
  {
    slug: "cfe-sci-lmnp-location-meublee-bareme-exonerations-2026",
    category: "Régimes spécifiques · REI 2025",
    title: "CFE pour SCI et LMNP (location meublée) en 2026 : calcul, exonérations et impact d'une domiciliation Paris",
    shortTitle: "CFE en SCI et LMNP : barème & cas",
    description:
      "Quand une SCI ou un loueur en meublé non professionnel (LMNP) paie-t-il la CFE minimum ? Seuils des 5 000 € de recettes, résidence principale et effet commune.",
    publishedAt: "2026-12-17",
    readingTimeMin: 5,
    keyTakeaway: `En LMNP ou en SCI soumise à la CFE, la base minimum communale s'applique dès 5 001 € de recettes annuelles (hors exonérations BOFiP). Selon la commune de rattachement, la CFE en tranche 3 varie de 69 € à Paris jusqu'à ${nationalStats.top50LargeCitiesByCfeDesc[0]?.cfe_t3 ?? 923} € à Saint-Denis (${nationalStats.national.medianCfeT3} € en médiane nationale REI 2025).`,
    sections: [
      {
        heading: "LMNP et location meublée : pourquoi la CFE surprend la majorité des bailleurs",
        paragraphs: [
          "La location meublée (classée ou non) constitue fiscalement une activité commerciale à caractère habituel au sens de l'article 1447 du CGI. Contrairement à la location nue patrimoniale d'un particulier, un LMNP est imposable à la CFE au lieu de situation du bien loué, sauf cas d'exonération prévus par la loi.",
          "Bonne nouvelle toutefois : deux exonérations majeures protègent les petits bailleurs. D'une part, la cotisation minimum disparaît intégralement si vos recettes annuelles de période de référence (N-2) n'excèdent pas 5 000 € (CGI, art. 1647 D). D'autre part, la location occasionnelle ou d'une partie de votre résidence principale à prix raisonnable reste exonérée dans les conditions posées par l'article 1459 du CGI.",
        ],
      },
      {
        heading: "SCI immobilière : location nue, meublée et plafond des 100 000 €",
        paragraphs: [
          "Une SCI exerçant exclusivement une activité de location d'immeubles nus à usage d'habitation n'est en principe pas soumise à la CFE. En revanche, dès lors qu'une SCI loue en meublé ou donne en location des locaux professionnels/nus générant au moins 100 000 € de recettes brutes annuelles (article 1447 du CGI), la cotisation redevient due.",
          "Dans le cas d'une SCI de gestion ou d'une holding immobilière domiciliée sans bail propre, la base minimum retenue est celle du siège social : l'écart REI 2025 entre une grande métropole dépassant 700 € et Paris (69 €) détermine directement l'intérêt d'une adresse parisienne agréée.",
        ],
        table: {
          headers: ["Situation fiscale", "Seuil d'assujettissement", "CFE Tranche 1 (< 10 k€)", "CFE Tranche 3 (32,6–100 k€)"],
          rows: [
            ["LMNP recettes ≤ 5 000 € (N-2)", "Exonéré (art. 1647 D)", "0 €", "Hors tranche"],
            ["LMNP recettes > 5 000 € à Paris", "Imposable lieu du bien", "69 €", "69 €"],
            ["LMNP recettes > 5 000 € à Bordeaux", "Imposable lieu du bien", "124 € à 237 €*", "825 €"],
            ["SCI holding / prestations imposables (Paris)", "Imposable siège social", "69 €", "69 €"],
          ],
        },
      },
      {
        heading: "Attention : ne jamais transférer le siège d'un LMNP hors lieu du bien",
        paragraphs: [
          "*Rappel BOFiP décisif : pour une activité de location meublée directe en nom propre, le lieu d'imposition à la CFE est la commune où se situe le bien loué (et non votre domicile ou une boîte postale). Seule une société (SCI/SARL de famille/SAS) imposée sur son établissement principal ou siège de direction sans local matériel propre arbitre légalement sa CFE par sa domiciliation.",
        ],
      },
    ],
    relatedCommunes: [
      { label: "Paris (69 €)", href: "/cfe/paris-75056/" },
      { label: "Bordeaux (825 €)", href: "/cfe/bordeaux-33063/" },
      { label: "Lyon (644 €)", href: "/cfe/lyon-69123/" },
      { label: "Nice (762 €)", href: "/cfe/nice-06088/" },
    ],
    relatedDuelHref: "/comparatif/domiciliation-paris-vs-domicile/",
    relatedDuelLabel: "Tester la domiciliation Paris vs domicile",
  },
  {
    slug: "calendrier-paiement-cfe-2026-acompte-solde-degrevement-impots-gouv",
    category: "Procédure & Échéances · DGFiP",
    title: "Calendrier CFE 2026–2027 : avis en ligne, acompte du 15 juin, solde du 15 décembre et réclamation",
    shortTitle: "Calendrier CFE : acompte, solde, recours",
    description:
      "Toutes les dates limites CFE sur impots.gouv.fr (déclaration 1447-C/M, acompte 15 juin si > 3 000 €, solde 15 décembre) et comment obtenir un dégrèvement.",
    publishedAt: "2026-12-17",
    readingTimeMin: 5,
    keyTakeaway:
      "Aucun avis CFE n'est envoyé par courrier papier : la mise en ligne intervient fin octobre ou début novembre dans l'espace professionnel impots.gouv.fr, avec paiement obligatoire du solde avant le 15 décembre (et acompte le 15 juin uniquement si la CFE N-1 dépassait 3 000 €).",
    sections: [
      {
        heading: "Les 4 échéances annuelles à verrouiller pour éviter la majoration de 5 %",
        paragraphs: [
          "L'oubli de règlement CFE entraîne automatiquement une majoration de 5 % dès le lendemain de l'échéance (à laquelle s'ajoutent les intérêts de retard mensuels de 0,20 %). Parce que l'administration fiscale n'expédie plus d'avis papier aux entreprises, la surveillance de votre messagerie sécurisée impots.gouv.fr est indispensable.",
        ],
        table: {
          headers: ["Échéance", "Formulaire / Action", "Qui est concerné ?", "Risque en cas d'oubli"],
          rows: [
            ["31 décembre (année création)", "Déclaration initiale 1447-C-SD", "Toute nouvelle entreprise / transfert", "Perte exonération N ou taxation d'office"],
            ["Avant le 3 mai (N)", "Déclaration modificative 1447-M", "Changement surface / salarié / cessation", "Maintien base N-1 erronée"],
            ["15 juin (N)", "Acompte de 50 %", "Uniquement si CFE N-1 ≥ 3 000 €", "Majoration 5 % + rejet télérèglement"],
            ["15 décembre (N)", "Solde CFE (télérèglement)", "Toutes entreprises redevables (CA > 5 k€)", "Majoration 5 % + intérêts 0,20 %/mois"],
          ],
        },
      },
      {
        heading: "Acompte du 15 juin vs mensualisation : comment lisser sa trésorerie",
        paragraphs: [
          "La grande majorité des indépendants, micro-entrepreneurs et SASU mono-établissement paient une CFE comprise entre 69 € et 950 € selon leur commune et ne sont donc PAS soumis à l'acompte de juin (réservé aux cotisations annuelles d'au moins 3 000 €).",
          "Si vous êtes redevable d'une cotisation annuelle élevée dans une métropole taxée (ou possédez plusieurs locaux), le prélèvement mensuel sur impots.gouv.fr reste activable jusqu'au 30 juin pour l'année en cours (ou le 15 décembre pour N+1).",
        ],
      },
      {
        heading: "Erreur de tranche ou cessation d'activité : réclamation et dégrèvement",
        paragraphs: [
          "Deux motifs ouvrent droit à un dégrèvement rapide via la messagerie sécurisée impots.gouv.fr (rubrique « Je pose une autre question / J'ai un problème concernant la CFE ») : un classement dans une tranche de chiffre d'affaires excessive (ex. CA réel N-2 ≤ 5 000 € imposé par erreur, délai de réclamation jusqu'au 31 décembre N+1), ou une cessation d'activité en cours d'année ouvrant droit au prorata temporis des mois non exercés.",
        ],
      },
    ],
    relatedCommunes: [
      { label: "Paris (69 €)", href: "/cfe/paris-75056/" },
      { label: "Saint-Denis (923 €)", href: "/cfe/saint-denis-93066/" },
      { label: "Marseille (683 €)", href: "/cfe/marseille-13055/" },
      { label: "Toulouse (697 €)", href: "/cfe/toulouse-31555/" },
    ],
    relatedDuelHref: "/comparatif/sasu-vs-micro-entreprise-cfe/",
    relatedDuelLabel: "Comparer SASU vs Micro-entreprise face à la CFE",
  },
] as const;

export function getAnalysisBySlug(slug: string): EditorialArticle | undefined {
  return ANALYSES.find((a) => a.slug === slug);
}
