import type { StatutJuridique, MailOption } from "./cfeEngine";

export type DuelCaTier = "lt32k" | "t3" | "gt100k";

export interface DuelScenarioInput {
  statut: StatutJuridique;
  mail: MailOption;
  ca: DuelCaTier;
}

export interface DuelSideVerdict {
  id: string;
  name: string;
  providerId: string; // key in config/affiliates.json
  annualCostEur: number;
  monthlyLabel: string;
  headlineStat: string;
  ctaLabel: string;
  pros: string[];
  cons: string[];
}

export interface DuelResult {
  winnerSide: "left" | "right";
  winnerName: string;
  deltaEurPerYear: number;
  verdictHeadline: string;
  verdictReason: string;
  left: DuelSideVerdict;
  right: DuelSideVerdict;
}

export interface DuelConfig {
  slug: string;
  title: string;
  shortTitle: string;
  metaDescription: string;
  subtitle: string;
  leftName: string;
  rightName: string;
  faq: Array<{ q: string; a: string }>;
  evaluate: (input: DuelScenarioInput) => DuelResult;
}

// Representative Bordeaux CFE reference by CA tier (REI 2025: T2=413 €, T3=825 €, T4=1158 € vs Paris T2=69 €, T3=69 €, T4=402 €)
const BORDEAUX_CFE_BY_CA: Record<DuelCaTier, number> = {
  lt32k: 413,
  t3: 825,
  gt100k: 1158,
};
const PARIS_CFE_BY_CA: Record<DuelCaTier, number> = {
  lt32k: 69,
  t3: 69,
  gt100k: 402,
};

export const DUELS: readonly DuelConfig[] = [
  {
    slug: "les-tricolores-vs-sedomicilier",
    title: "Les Tricolores vs SeDomicilier (2026) : lequel choisir à Paris ?",
    shortTitle: "Les Tricolores vs SeDomicilier",
    metaDescription:
      "Comparatif chiffré Les Tricolores vs SeDomicilier à Paris : tarifs HT réels, scan du courrier, réexpédition physique et coût total CFE Paris incluse.",
    subtitle:
      "Les deux leaders de la domiciliation en ligne à Paris s'affrontent sur la gestion du courrier : scan inclus dès le départ chez SeDomicilier, réexpédition mensuelle incluse chez Les Tricolores.",
    leftName: "Les Tricolores",
    rightName: "SeDomicilier",
    faq: [
      {
        q: "Qui est le moins cher entre Les Tricolores et SeDomicilier en scan seul ?",
        a: "En scan de courrier sans réexpédition papier, SeDomicilier est moins cher (16 € HT/mois en formule standard, et dès 11 € HT/mois sur engagement 2–3 ans) que la formule Trico Scan des Tricolores (19,80 € HT/mois).",
      },
      {
        q: "Qui gagne si j'ai besoin d'une réexpédition physique de mon courrier ?",
        a: "Les Tricolores l'emporte nettement : la réexpédition mensuelle est déjà incluse dans Trico Scan à 19,80 € HT/mois (237,60 € HT/an), alors que SeDomicilier facture la réexpédition en option (+10 € HT/mois, soit 312 € HT/an).",
      },
      {
        q: "Les deux donnent-ils accès à la CFE Paris à 69 € jusqu'à 100 000 € de CA ?",
        a: "Oui. Les Tricolores et SeDomicilier disposent tous deux d'adresses agréées Préfecture de Police de Paris (75), soumises au même barème DGFiP (16,52 %, base 416 € jusqu'à 100 k€ de CA).",
      },
    ],
    evaluate: ({ mail, ca }) => {
      const parisCfe = PARIS_CFE_BY_CA[ca];
      const tricoMonthly = 19.8;
      const tricoAnnual = Math.round(tricoMonthly * 12) + parisCfe;
      const sedomMonthly = mail === "scan" ? 16.0 : 26.0;
      const sedomAnnual = Math.round(sedomMonthly * 12) + parisCfe;
      const winnerSide = tricoAnnual < sedomAnnual ? "left" : "right";
      const delta = Math.abs(tricoAnnual - sedomAnnual);

      return {
        winnerSide,
        winnerName: winnerSide === "left" ? "Les Tricolores" : "SeDomicilier",
        deltaEurPerYear: delta,
        verdictHeadline:
          winnerSide === "left"
            ? `Les Tricolores gagne de ${delta} €/an en Scan + Réexpédition`
            : `SeDomicilier gagne de ${delta} €/an en Scan seul`,
        verdictReason:
          winnerSide === "left"
            ? "Chez Les Tricolores, la formule Trico Scan (19,80 € HT/mois) inclut à la fois la numérisation quotidienne et la réexpédition mensuelle du courrier papier, sans surcoût."
            : "Chez SeDomicilier, la numérisation du courrier est incluse dès 16 € HT/mois (et descend à 11–14 € HT/mois en engagement 1–3 ans), ce qui en fait l'option la plus économique sans courrier papier.",
        left: {
          id: "les-tricolores",
          name: "Les Tricolores",
          providerId: "les-tricolores",
          annualCostEur: tricoAnnual,
          monthlyLabel: "19,80 € HT/mois (Trico Scan)",
          headlineStat: `${tricoAnnual} €/an (domiciliation + CFE Paris ${parisCfe} €)`,
          ctaLabel:
            winnerSide === "left"
              ? "Choisir Les Tricolores (gagnant)"
              : "Voir l'offre Les Tricolores",
          pros: [
            "Réexpédition mensuelle + scan quotidien tout compris à 19,80 € HT/mois",
            "Tarif unique Société (SASU/EURL) et Micro-entreprise sans majoration",
            "Propriétaire de ses locaux parisiens (Paris 1er, 8e, 12e, 17e)",
          ],
          cons: [
            "Formule d'entrée à 14,90 € HT/mois sans numérisation incluse",
            "Engagement initial de 3 mois minimum",
          ],
        },
        right: {
          id: "sedomicilier",
          name: "SeDomicilier",
          providerId: "sedomicilier",
          annualCostEur: sedomAnnual,
          monthlyLabel:
            mail === "scan"
              ? "16,00 € HT/mois (dès 11 € en 2–3 ans)"
              : "26,00 € HT/mois (scan + réexpédition)",
          headlineStat: `${sedomAnnual} €/an (domiciliation + CFE Paris ${parisCfe} €)`,
          ctaLabel:
            winnerSide === "right"
              ? "Choisir SeDomicilier (gagnant)"
              : "Voir l'offre SeDomicilier",
          pros: [
            "Scan du courrier inclus de base sur toutes les formules",
            "Tarifs dégressifs jusqu'à 11–14 € HT/mois sur engagement long",
            "Adresses prestigieuses Paris 8e Champs-Élysées / 1er / 17e",
          ],
          cons: [
            "Réexpédition physique facturée en option (+10 € HT/mois)",
            "Tarif d'appel à 11 € soumis à un engagement pluriannuel",
          ],
        },
      };
    },
  },
  {
    slug: "sedomicilier-vs-kandbaz",
    title: "SeDomicilier vs Kandbaz (2026) : prix réel, réseau et options courrier",
    shortTitle: "SeDomicilier vs Kandbaz",
    metaDescription:
      "Duel SeDomicilier vs Kandbaz à Paris : écart de coût annuel HT pour SASU/EURL ou micro-entreprise, numérisation et réexpédition du courrier.",
    subtitle:
      "Pure player 100 % digital (SeDomicilier) face au réseau historique de 100+ centres d'affaires physiques (Kandbaz).",
    leftName: "SeDomicilier",
    rightName: "Kandbaz",
    faq: [
      {
        q: "Quel est l'écart de prix annuel entre SeDomicilier et Kandbaz en SASU ?",
        a: "En société (SASU/EURL), SeDomicilier coûte 192 € HT/an en scan seul (26 € HT/mois avec réexpédition) contre 288 € HT/an chez Kandbaz en formule de base société (39 € HT/mois avec réexpédition), soit 96 € à 156 € HT/an d'écart.",
      },
      {
        q: "Quand Kandbaz reste-t-il pertinent malgré un tarif supérieur ?",
        a: "Kandbaz se distingue si vous avez besoin de louer ponctuellement des salles de réunion physiques, d'une permanence téléphonique humaine ou d'un maillage de 100+ adresses partout en France.",
      },
    ],
    evaluate: ({ statut, mail, ca }) => {
      const parisCfe = PARIS_CFE_BY_CA[ca];
      const sedomMonthly = mail === "scan" ? 16.0 : 26.0;
      const kandMonthly =
        mail === "scan" ? (statut === "micro" ? 19.0 : 24.0) : statut === "micro" ? 34.0 : 39.0;
      const sedomAnnual = Math.round(sedomMonthly * 12) + parisCfe;
      const kandAnnual = Math.round(kandMonthly * 12) + parisCfe;
      const delta = Math.abs(kandAnnual - sedomAnnual);

      return {
        winnerSide: "left",
        winnerName: "SeDomicilier",
        deltaEurPerYear: delta,
        verdictHeadline: `SeDomicilier économise ${delta} €/an (${statut === "sasu" ? "Société" : "Micro"} · ${mail === "scan" ? "Scan seul" : "Scan + Réexpédition"})`,
        verdictReason:
          statut === "sasu"
            ? "SeDomicilier n'applique pas de majoration de tarif entre micro-entreprise et SASU/EURL et inclut le scan du contenu dès l'entrée, contrairement aux options cumulatives de Kandbaz."
            : "Même en micro-entreprise, SeDomicilier reste moins cher à prestation courrier égale grâce à l'inclusion native de la numérisation et à une option réexpédition moins coûteuse.",
        left: {
          id: "sedomicilier",
          name: "SeDomicilier",
          providerId: "sedomicilier",
          annualCostEur: sedomAnnual,
          monthlyLabel: `${sedomMonthly.toFixed(2).replace(".", ",")} € HT/mois`,
          headlineStat: `${sedomAnnual} €/an (CFE Paris ${parisCfe} € incluse)`,
          ctaLabel: "Choisir SeDomicilier (gagnant)",
          pros: [
            "Tarif identique Micro et SASU/EURL sans surcoût société",
            "Numérisation complète du courrier incluse dès le forfait de base",
            "Dégressif sur 1 à 3 ans (jusqu'à 11 € HT/mois)",
          ],
          cons: [
            "Moins axé sur la location physique de bureaux et secrétariat téléphonique",
          ],
        },
        right: {
          id: "kandbaz",
          name: "Kandbaz",
          providerId: "kandbaz",
          annualCostEur: kandAnnual,
          monthlyLabel: `${kandMonthly.toFixed(2).replace(".", ",")} € HT/mois`,
          headlineStat: `${kandAnnual} €/an (CFE Paris ${parisCfe} € incluse)`,
          ctaLabel: "Voir l'offre Kandbaz",
          pros: [
            "Plus de 100 adresses physiques en France et salles de réunion",
            "Services de permanence téléphonique et standard dédiés",
          ],
          cons: [
            "Tarif société (24 € HT/mois) et options réexpédition (+15 €) nettement plus élevés",
            "Promo d'appel (1 € les 3 premiers mois) suivie du tarif plein",
          ],
        },
      };
    },
  },
  {
    slug: "les-tricolores-vs-kandbaz",
    title: "Les Tricolores vs Kandbaz (2026) : le match tarif tout compris vs réseau physique",
    shortTitle: "Les Tricolores vs Kandbaz",
    metaDescription:
      "Comparatif transparent Les Tricolores vs Kandbaz : coûts annuels réels en SASU/EURL et micro-entreprise avec CFE Paris incluse.",
    subtitle:
      "Faut-il privilégier la grille tout compris sans surprise des Tricolores ou l'écosystème de centres d'affaires Kandbaz ?",
    leftName: "Les Tricolores",
    rightName: "Kandbaz",
    faq: [
      {
        q: "Pourquoi Les Tricolores est-il plus compétitif en SASU/EURL ?",
        a: "Les Tricolores applique un tarif unique (19,80 € HT/mois en Trico Scan tout compris) quel que soit le statut juridique, là où Kandbaz facture 24 € HT/mois hors réexpédition pour les sociétés commerciales.",
      },
      {
        q: "Et en micro-entreprise sans réexpédition papier ?",
        a: "En micro-entreprise avec scan seul, Kandbaz démarre à 19 € HT/mois (scan enveloppes) contre 19,80 € HT/mois chez Les Tricolores (qui inclut toutefois le scan complet du contenu ET la réexpédition mensuelle).",
      },
    ],
    evaluate: ({ statut, mail, ca }) => {
      const parisCfe = PARIS_CFE_BY_CA[ca];
      const tricoMonthly = 19.8;
      const kandMonthly =
        mail === "scan" ? (statut === "micro" ? 19.0 : 24.0) : statut === "micro" ? 34.0 : 39.0;
      const tricoAnnual = Math.round(tricoMonthly * 12) + parisCfe;
      const kandAnnual = Math.round(kandMonthly * 12) + parisCfe;

      // Note: if micro + scan, Kandbaz base is 19 € vs 19.80 €, still slightly cheaper raw HT (10 €/yr)
      const winnerSide = tricoAnnual <= kandAnnual ? "left" : "right";
      const delta = Math.abs(tricoAnnual - kandAnnual);

      return {
        winnerSide,
        winnerName: winnerSide === "left" ? "Les Tricolores" : "Kandbaz",
        deltaEurPerYear: delta,
        verdictHeadline:
          winnerSide === "left"
            ? `Les Tricolores gagne de ${delta} €/an tout compris`
            : `Kandbaz démarre ${delta} €/an plus bas en micro (enveloppes seules)`,
        verdictReason:
          winnerSide === "left"
            ? "Les Tricolores évite les options payantes empilées : scan quotidien + réexpédition mensuelle restent à 19,80 € HT/mois, aussi bien en SASU qu'en micro."
            : "En micro-entreprise sans réexpédition papier, le forfait d'entrée Kandbaz (19 € HT/mois) coûte 0,80 €/mois de moins que Trico Scan (19,80 €), mais n'inclut que le scan des enveloppes sans réexpédition.",
        left: {
          id: "les-tricolores",
          name: "Les Tricolores",
          providerId: "les-tricolores",
          annualCostEur: tricoAnnual,
          monthlyLabel: "19,80 € HT/mois (Scan + Réexp.)",
          headlineStat: `${tricoAnnual} €/an (CFE Paris ${parisCfe} € incluse)`,
          ctaLabel:
            winnerSide === "left"
              ? "Choisir Les Tricolores (gagnant)"
              : "Voir l'offre Les Tricolores",
          pros: [
            "Aucune surtaxe SASU/EURL et zéro option cachée sur la réexpédition",
            "Formule Essentiel encore plus basse (14,90 € HT/mois sans scan)",
          ],
          cons: [
            "Réseau plus concentré sur Paris, Lyon et les grandes métropoles",
          ],
        },
        right: {
          id: "kandbaz",
          name: "Kandbaz",
          providerId: "kandbaz",
          annualCostEur: kandAnnual,
          monthlyLabel: `${kandMonthly.toFixed(2).replace(".", ",")} € HT/mois`,
          headlineStat: `${kandAnnual} €/an (CFE Paris ${parisCfe} € incluse)`,
          ctaLabel:
            winnerSide === "right" ? "Choisir Kandbaz (gagnant prix base)" : "Voir l'offre Kandbaz",
          pros: [
            "100+ adresses partout en France et services bureau/standard",
            "Tarif micro d'entrée à 19 € HT/mois (hors réexpédition)",
          ],
          cons: [
            "La réexpédition physique (+15 € HT/mois) fait grimper la facture à 34–39 € HT/mois",
            "Tarif société plus élevé (24 € HT/mois base)",
          ],
        },
      };
    },
  },
  {
    slug: "domiciliation-paris-vs-domicile",
    title: "Domiciliation Paris vs Domicile personnel : à partir de quel montant est-ce rentable ?",
    shortTitle: "Domiciliation Paris vs Domicile",
    metaDescription:
      "Calcul de rentabilité exact entre domicilier sa société à Paris (CFE 69 €) ou rester à son domicile personnel (ex. Bordeaux 825 €), plus enjeu vie privée Pappers.",
    subtitle:
      "Simulation basée sur une grande métropole à forte CFE (référence Bordeaux REI 2025) vs une domiciliation parisienne agréée Préfecture.",
    leftName: "Domiciliation Paris (75)",
    rightName: "Domicile personnel (ex. Bordeaux)",
    faq: [
      {
        q: "À partir de quelle CFE locale une domiciliation à Paris s'autofinance-t-elle ?",
        a: "Avec une CFE parisienne de 69 €/an (jusqu'à 100 000 € de CA) et un contrat de domiciliation dès 192 € HT/an (SeDomicilier) à 238 € HT/an (Les Tricolores), le point mort fiscal se situe autour de 261 € à 307 € de CFE locale.",
      },
      {
        q: "Et si je suis en micro-entreprise à mon domicile ?",
        a: "En micro-entreprise sédentaire, la domiciliation ne supprime pas la CFE locale (BOI-IF-CFE-20-20-40-10). Pour masquer votre adresse gratuitement, activez d'abord la non-diffusion sur statut-diffusion-siret.insee.fr.",
      },
    ],
    evaluate: ({ statut, mail, ca }) => {
      const localCfe = BORDEAUX_CFE_BY_CA[ca];
      const parisCfe = PARIS_CFE_BY_CA[ca];
      const domMonthly = mail === "scan" ? 16.0 : 19.8;
      const domProviderId = mail === "scan" ? "sedomicilier" : "les-tricolores";
      const domAnnual = Math.round(domMonthly * 12);

      // For micro sedentary, fiscal savings are NOT secured -> cost = localCfe + domAnnual if domiciled
      if (statut === "micro") {
        return {
          winnerSide: "right",
          winnerName: "Domicile + Non-diffusion INSEE (côté fiscal)",
          deltaEurPerYear: domAnnual,
          verdictHeadline: `En micro-entreprise sédentaire, rester au domicile économise ${domAnnual} €/an`,
          verdictReason:
            "Le BOFiP (BOI-IF-CFE-20-20-40-10) rattache la CFE d'une micro-entreprise sans local au lieu réel d'exercice. Domicilier à Paris reste utile pour votre adresse commerciale sur factures, mais n'efface pas la CFE locale.",
          left: {
            id: "domiciliation-paris",
            name: "Domiciliation Paris (75)",
            providerId: domProviderId,
            annualCostEur: localCfe + domAnnual,
            monthlyLabel: `${domMonthly.toFixed(2).replace(".", ",")} € HT/mois + CFE locale`,
            headlineStat: `${localCfe + domAnnual} €/an (confidentialité factures/devis)`,
            ctaLabel: "Voir l'offre de domiciliation Paris",
            pros: [
              "Adresse parisienne sur vos factures, devis et mentions légales",
              "Séparation totale entre courrier pro et boîte aux lettres personnelle",
            ],
            cons: [
              "Ne réduit pas la CFE d'une micro-entreprise travaillant exclusivement chez soi",
            ],
          },
          right: {
            id: "domicile-perso",
            name: "Domicile + Non-diffusion INSEE",
            providerId: "abby",
            annualCostEur: localCfe,
            monthlyLabel: "0 € de domiciliation + CFE locale",
            headlineStat: `${localCfe} €/an (réf. Bordeaux REI 2025)`,
            ctaLabel: "Gérer sa micro gratuitement (Abby)",
            pros: [
              "0 € de loyer de domiciliation",
              "Masquage gratuit de l'adresse personnelle sur statut-diffusion-siret.insee.fr",
            ],
            cons: [
              "Votre adresse perso peut tout de même figurer sur vos factures clients",
              "Pas de réduction de CFE",
            ],
          },
        };
      }

      const parisTotal = parisCfe + domAnnual;
      const winnerSide = parisTotal < localCfe ? "left" : "right";
      const delta = Math.abs(localCfe - parisTotal);

      return {
        winnerSide,
        winnerName: winnerSide === "left" ? "Domiciliation Paris (75)" : "Domicile personnel",
        deltaEurPerYear: delta,
        verdictHeadline:
          winnerSide === "left"
            ? `La domiciliation Paris rapporte +${delta} €/an nets en société (réf. Bordeaux)`
            : `Le domicile reste ${delta} €/an moins cher sur ce profil`,
        verdictReason:
          winnerSide === "left"
            ? `En SASU/EURL sans autre local physique, passer de ${localCfe} € à ${parisCfe} € de CFE paie l'intégralité de la domiciliation (${domAnnual} € HT/an, charge déductible IS) tout en masquant votre adresse perso sur Pappers.`
            : "Sur cette configuration de CA, l'écart de CFE est inférieur au coût annuel HT du domiciliataire ; la domiciliation reste avant tout un choix de confidentialité.",
        left: {
          id: "domiciliation-paris",
          name: "Domiciliation Paris (75)",
          providerId: domProviderId,
          annualCostEur: parisTotal,
          monthlyLabel: `${domMonthly.toFixed(2).replace(".", ",")} € HT/mois + CFE Paris ${parisCfe} €`,
          headlineStat: `${parisTotal} €/an tout compris (charge déductible IS)`,
          ctaLabel:
            winnerSide === "left"
              ? `Domicilier à Paris (${mail === "scan" ? "SeDomicilier" : "Les Tricolores"})`
              : "Comparer les offres Paris",
          pros: [
            `CFE ramenée à ${parisCfe} €/an légalement (Art. 1473 CGI)`,
            "Adresse personnelle absente du Kbis, Pappers, Societe.com et Google",
            "Loyer HT déductible du résultat imposable de la société",
          ],
          cons: [
            "Frais uniques de transfert de siège (~250–350 €) si la société existe déjà",
          ],
        },
        right: {
          id: "domicile-perso",
          name: "Domicile personnel (réf. Bordeaux)",
          providerId: "legalplace",
          annualCostEur: localCfe,
          monthlyLabel: `0 € loyer + CFE locale ${localCfe} €`,
          headlineStat: `${localCfe} €/an de CFE à fonds perdus`,
          ctaLabel: "Préparer un transfert de siège (LegalPlace)",
          pros: [
            "Aucune formalité initiale si la société y est déjà immatriculée",
          ],
          cons: [
            `CFE élevée (${localCfe} €/an à Bordeaux sur cette tranche)`,
            "Adresse personnelle exposée publiquement sur Pappers et Google",
          ],
        },
      };
    },
  },
  {
    slug: "sasu-vs-micro-entreprise-cfe",
    title: "SASU / EURL vs Micro-entreprise : différences réelles sur la CFE et la domiciliation",
    shortTitle: "SASU / EURL vs Micro-entreprise (CFE)",
    metaDescription:
      "Analyse fiscale rigoureuse SASU/EURL vs Micro-entreprise face à la CFE : base minimum Art. 1647 D, doctrine BOFiP domiciliation et déductibilité des charges.",
    subtitle:
      "Même barème communal de CFE en apparence, mais deux traitements totalement différents en matière de domiciliation et de déductibilité.",
    leftName: "Société (SASU / EURL)",
    rightName: "Micro-entreprise / EI",
    faq: [
      {
        q: "Une micro-entreprise paie-t-elle la même CFE qu'une SASU ?",
        a: "À chiffre d'affaires N-2 égal dans la même commune et sans local professionnel, la cotisation minimum Art. 1647 D CGI est identique. La différence se joue sur la possibilité de domicilier le siège à Paris et de déduire la CFE et la domiciliation en charges réelles.",
      },
      {
        q: "Pourquoi la domiciliation Paris est-elle plus sûre en SASU/EURL qu'en micro ?",
        a: "Une société dispose d'une personnalité morale distincte avec un siège social légal inscrit au RCS (Kbis). En micro-entreprise, le BOFiP rattache l'imposition CFE au lieu d'exercice effectif lorsqu'il n'y a pas de local dédié.",
      },
    ],
    evaluate: ({ mail, ca }) => {
      const localCfe = BORDEAUX_CFE_BY_CA[ca];
      const parisCfe = PARIS_CFE_BY_CA[ca];
      const domAnnual = Math.round((mail === "scan" ? 16.0 : 19.8) * 12);
      const sasuTotal = parisCfe + domAnnual;
      const microTotal = localCfe; // micro sedentary stays on local CFE

      const winnerSide = sasuTotal < microTotal ? "left" : "right";
      const delta = Math.abs(microTotal - sasuTotal);

      return {
        winnerSide,
        winnerName: winnerSide === "left" ? "SASU / EURL domiciliée à Paris" : "Micro-entreprise (coût fixe nul)",
        deltaEurPerYear: delta,
        verdictHeadline:
          winnerSide === "left"
            ? `La SASU/EURL domiciliée à Paris réduit la charge CFE+siège de ${delta} €/an (réf. Bordeaux)`
            : `En dessous de 32 600 € de CA, la simplicité micro reste plus souple`,
        verdictReason:
          winnerSide === "left"
            ? "En société, la CFE est rattachée au siège parisien et la facture HT de domiciliation passe en charge déductible (réduisant l'IS), là où le micro-entrepreneur paie la CFE locale plein pot sur son net personnel."
            : "Sur les petites tranches de CA, le coût administratif d'une société (comptabilité, frais juridiques) dépasse l'écart CFE ; la micro-entreprise reste optimale tant que le CA reste modeste.",
        left: {
          id: "sasu-eurl",
          name: "SASU / EURL domiciliée Paris",
          providerId: "legalplace",
          annualCostEur: sasuTotal,
          monthlyLabel: `CFE Paris ${parisCfe} € + Domiciliation ${domAnnual} € HT/an`,
          headlineStat: `${sasuTotal} €/an (déductible de l'IS)`,
          ctaLabel: "Créer sa SASU / EURL (LegalPlace)",
          pros: [
            "Rattachement CFE au siège parisien légalement sécurisé (sans local physique)",
            "CFE et domiciliation 100 % déductibles du bénéfice imposable",
            "Protection complète de l'adresse personnelle sur le Kbis",
          ],
          cons: [
            "Frais comptables et juridiques annuels plus élevés qu'en micro",
          ],
        },
        right: {
          id: "micro-ei",
          name: "Micro-entreprise / EI (domicile)",
          providerId: "indy",
          annualCostEur: microTotal,
          monthlyLabel: `CFE locale ${localCfe} € (réf. Bordeaux)`,
          headlineStat: `${microTotal} €/an non déductibles (abattement forfaitaire)`,
          ctaLabel: "Gérer sa micro / EI (Indy)",
          pros: [
            "Zéro frais de création ni de bilan comptable obligatoire",
            "Exonération totale de CFE si CA N-2 ≤ 5 000 €",
          ],
          cons: [
            "Aucune déduction réelle de la CFE ni de la domiciliation",
            "Domiciliation commerciale non suffisante pour réduire la CFE si activité à domicile",
          ],
        },
      };
    },
  },
  {
    slug: "legalplace-vs-legalstart-transfert-siege",
    title: "LegalPlace vs Legalstart (2026) : quel service pour transférer son siège social à Paris ?",
    shortTitle: "LegalPlace vs Legalstart (Transfert)",
    metaDescription:
      "Comparatif LegalPlace vs Legalstart pour un transfert de siège social hors ressort (ex. province vers Paris 75) : frais de greffe, annonce légale et délai.",
    subtitle:
      "Transférer votre SASU/EURL vers Paris implique un changement de ressort (2 annonces légales + greffe). Comparons les deux plateformes juridiques leaders.",
    leftName: "LegalPlace",
    rightName: "Legalstart",
    faq: [
      {
        q: "Quel est le coût total réel d'un transfert de siège hors ressort vers Paris ?",
        a: "Comptez environ 230 € à 280 € de frais administratifs obligatoires (greffe + 2 annonces légales JAL hors département) + 99 € à 199 € HT d'accompagnement plateforme, soit ~350 € à 480 € au total — amorti en moins d'un an si vous économisez 500 € à 750 €/an de CFE.",
      },
      {
        q: "Quand le transfert de siège prend-il effet pour la CFE ?",
        a: "La CFE est due au 1er janvier de chaque année (Art. 1478 CGI). Un transfert effectué avant le 31 décembre de l'année N permet d'appliquer le barème parisien dès la CFE de l'année N+1.",
      },
    ],
    evaluate: ({ statut, mail, ca }) => {
      // LegalPlace bundles its own domiciliation; Legalstart wins if user wants express standalone formality with external domiciliation (e.g. SeDomicilier/Les Tricolores)
      const mandatoryFees = 265; // greffe + 2 JAL hors ressort
      const lpFormality = 149;
      const lsFormality = 169;
      const lpAnnualDom = Math.round((mail === "scan" ? (statut === "micro" ? 17 : 24) : statut === "micro" ? 27 : 34) * 12);
      const extAnnualDom = Math.round((mail === "scan" ? 16 : 19.8) * 12);

      const lpYear1 = mandatoryFees + lpFormality + lpAnnualDom;
      const lsYear1 = mandatoryFees + lsFormality + extAnnualDom;
      const winnerSide = lpYear1 <= lsYear1 ? "left" : "right";
      const delta = Math.abs(lpYear1 - lsYear1);
      const parisCfe = PARIS_CFE_BY_CA[ca];

      return {
        winnerSide,
        winnerName:
          winnerSide === "left"
            ? "LegalPlace (guichet unique)"
            : "Legalstart + Domiciliataire indépendant",
        deltaEurPerYear: delta,
        verdictHeadline:
          winnerSide === "left"
            ? `LegalPlace économise ${delta} € la 1re année en guichet unique`
            : `Legalstart + domiciliataire dédié économise ${delta} € dès l'année 1`,
        verdictReason:
          winnerSide === "left"
            ? "Sur ce profil, combiner le transfert de siège et la domiciliation directement chez LegalPlace limite les démarches (un seul dossier) et réduit le budget global année 1."
            : `En société avec ${mail === "scan" ? "scan seul" : "réexpédition"}, passer par Legalstart pour le transfert + un spécialiste Paris (${mail === "scan" ? "SeDomicilier 16 €" : "Les Tricolores 19,80 €"}) réduit fortement le coût récurrent annuel (CFE Paris : ${parisCfe} €/an).`,
        left: {
          id: "legalplace",
          name: "LegalPlace",
          providerId: "legalplace",
          annualCostEur: lpYear1,
          monthlyLabel: `Transfert ~${mandatoryFees + lpFormality} € + Domiciliation ${lpAnnualDom} € HT/an`,
          headlineStat: `${lpYear1} € total année 1 (frais greffe/JAL inclus)`,
          ctaLabel:
            winnerSide === "left"
              ? "Transférer avec LegalPlace (gagnant)"
              : "Voir LegalPlace Transfert",
          pros: [
            "Guichet unique : attestation de domiciliation Paris + transfert en 1 parcours",
            "Honoraires transfert compétitifs dès 99–149 € HT",
          ],
          cons: [
            "Tarif de domiciliation société (24 € HT/mois) plus élevé que SeDomicilier ou Les Tricolores",
          ],
        },
        right: {
          id: "legalstart",
          name: "Legalstart",
          providerId: "legalstart",
          annualCostEur: lsYear1,
          monthlyLabel: `Transfert ~${mandatoryFees + lsFormality} € + Domiciliation externe ${extAnnualDom} € HT/an`,
          headlineStat: `${lsYear1} € total année 1 (avec SeDomicilier / Les Tricolores)`,
          ctaLabel:
            winnerSide === "right"
              ? "Transférer avec Legalstart (gagnant)"
              : "Voir Legalstart Transfert",
          pros: [
            "Libre choix du domiciliataire parisien le moins cher (16 € à 19,80 € HT/mois)",
            "Traitement express des dossiers hors ressort (48h ouvrées)",
          ],
          cons: [
            "Vous devez d'abord signer votre contrat de domiciliation avant de lancer le dossier",
          ],
        },
      };
    },
  },
] as const;

export function getDuelBySlug(slug: string): DuelConfig | undefined {
  return DUELS.find((d) => d.slug === slug);
}
