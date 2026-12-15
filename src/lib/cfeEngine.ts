export type CaBracketId = "t0" | "t1" | "t2" | "t3" | "t4" | "t5" | "t6";
export type StatutJuridique = "sasu" | "micro";
export type ActivityYear = "year1" | "year2" | "full";
export type MailOption = "scan" | "reexpedition";
export type MicroWorkMode = "itinerant" | "domicile";

export interface CommuneRecord {
  code_insee: string;
  commune: string;
  slug: string;
  dept: string;
  cps: string[];
  pop: number;
  epci: string;
  regime: string;
  taux: number | null;
  taux_fallback?: boolean;
  bases: number[] | null; // length 6 [t1..t6]
  etat: "ok" | "base_non_diffusee" | "aucun_taux";
  cfe_t3: number | null;
  is_top?: boolean;
}

export interface CaBracketMeta {
  id: CaBracketId;
  index: number | null; // 0..5 for bases array, null for t0 (<= 5000 exempt)
  shortLabel: string;
  label: string;
  cgiNote: string;
}

export const CA_BRACKETS: readonly CaBracketMeta[] = [
  {
    id: "t0",
    index: null,
    shortLabel: "≤ 5 000 €",
    label: "≤ 5 000 € (Exonéré de CFE)",
    cgiNote: "Exonération permanente Art. 1647 D CGI si CA N-2 ≤ 5 000 €",
  },
  {
    id: "t1",
    index: 0,
    shortLabel: "5 001 – 10 000 €",
    label: "Tranche 1 : 5 001 € – 10 000 €",
    cgiNote: "Base minimum Art. 1647 D CGI — Tranche 1 (CA ≤ 10 000 €)",
  },
  {
    id: "t2",
    index: 1,
    shortLabel: "10 001 – 32 600 €",
    label: "Tranche 2 : 10 001 € – 32 600 €",
    cgiNote: "Base minimum Art. 1647 D CGI — Tranche 2",
  },
  {
    id: "t3",
    index: 2,
    shortLabel: "32 601 – 100 000 €",
    label: "Tranche 3 : 32 601 € – 100 000 €",
    cgiNote: "Base minimum Art. 1647 D CGI — Tranche 3 (freelances & TPE)",
  },
  {
    id: "t4",
    index: 3,
    shortLabel: "100 001 – 250 000 €",
    label: "Tranche 4 : 100 001 € – 250 000 €",
    cgiNote: "Base minimum Art. 1647 D CGI — Tranche 4",
  },
  {
    id: "t5",
    index: 4,
    shortLabel: "250 001 – 500 000 €",
    label: "Tranche 5 : 250 001 € – 500 000 €",
    cgiNote: "Base minimum Art. 1647 D CGI — Tranche 5",
  },
  {
    id: "t6",
    index: 5,
    shortLabel: "> 500 000 €",
    label: "Tranche 6 : > 500 000 €",
    cgiNote: "Base minimum Art. 1647 D CGI — Tranche 6",
  },
] as const;

export const PARIS_REF: CommuneRecord = {
  code_insee: "75056",
  commune: "Paris",
  slug: "paris",
  dept: "75",
  cps: ["75001", "75002", "75008", "75012", "75017"],
  pop: 2103778,
  epci: "Métropole du Grand Paris",
  regime: "FPU",
  taux: 16.52,
  bases: [416, 416, 416, 2432, 2432, 2432],
  etat: "ok",
  cfe_t3: 69,
};

export interface DomiciliationProviderSpec {
  id: "les-tricolores" | "sedomicilier" | "legalplace-domiciliation" | "kandbaz";
  name: string;
  tagline: string;
  adressesParis: string;
  agrementPrefecture: boolean;
  engagement: string;
  fromLabel: string;
  scanNote: string;
  pricing: {
    microScanHt: number;
    societeScanHt: number;
    microReexpHt: number;
    societeReexpHt: number;
    essentielHt: number;
  };
}

export const DOMICILIATION_PROVIDERS: readonly DomiciliationProviderSpec[] = [
  {
    id: "les-tricolores",
    name: "Les Tricolores",
    tagline: "Paris 12e / 1er / 8e / 17e — Réexpédition mensuelle incluse",
    adressesParis: "Paris 1er, 8e, 12e, 17e",
    agrementPrefecture: true,
    engagement: "3 mois min.",
    fromLabel: "dès 14,90 € HT/mois",
    scanNote: "Réexpédition mensuelle incluse (14,90 €) · Scan quotidien + réexpédition : 19,80 € HT/mois",
    pricing: {
      microScanHt: 19.8,
      societeScanHt: 19.8,
      microReexpHt: 19.8,
      societeReexpHt: 19.8,
      essentielHt: 14.9,
    },
  },
  {
    id: "sedomicilier",
    name: "SeDomicilier",
    tagline: "Paris 8e / 1er / 17e — Scan courrier inclus dès l'entrée",
    adressesParis: "Paris 1er, 8e Champs-Élysées, 17e",
    agrementPrefecture: true,
    engagement: "Mensuel ou 1–3 ans",
    fromLabel: "dès 11 € à 16 € HT/mois",
    scanNote: "Scan inclus (16 € HT/mois standard, dès 11 € en engagement long) · Réexpédition +10 € HT/mois",
    pricing: {
      microScanHt: 16.0,
      societeScanHt: 16.0,
      microReexpHt: 26.0,
      societeReexpHt: 26.0,
      essentielHt: 11.0,
    },
  },
  {
    id: "legalplace-domiciliation",
    name: "LegalPlace Domiciliation",
    tagline: "Paris 2e / 8e — Guichet unique création & transfert de siège",
    adressesParis: "Paris 2e rue Vivienne, 8e François 1er",
    agrementPrefecture: true,
    engagement: "3 mois ou annuel",
    fromLabel: "17 € (micro) à 24 € HT/mois (société)",
    scanNote: "Scan quotidien inclus (17 € micro / 24 € société) · Réexpédition papier +10 € HT/mois",
    pricing: {
      microScanHt: 17.0,
      societeScanHt: 24.0,
      microReexpHt: 27.0,
      societeReexpHt: 34.0,
      essentielHt: 17.0,
    },
  },
  {
    id: "kandbaz",
    name: "Kandbaz",
    tagline: "Réseau 100+ centres Paris & régions + salles de réunion",
    adressesParis: "Paris 8e, 9e, 16e, 17e + 100 villes",
    agrementPrefecture: true,
    engagement: "3 mois min.",
    fromLabel: "19 € (micro) à 24 € HT/mois (société)",
    scanNote: "Scan enveloppes inclus (19 € micro / 24 € société) · Réexpédition papier +15 € HT/mois",
    pricing: {
      microScanHt: 19.0,
      societeScanHt: 24.0,
      microReexpHt: 34.0,
      societeReexpHt: 39.0,
      essentielHt: 19.0,
    },
  },
] as const;

export interface CfeCalculationResult {
  status: "ok" | "exempt" | "incomplete";
  exemptionReason: "none" | "creation_year1" | "ca_under_5000";
  year2ReductionApplied: boolean;
  etat: CommuneRecord["etat"];
  taux: number | null;
  baseMinimumBrute: number | null;
  baseMinimumEffective: number | null;
  cfeHorsFrais: number | null;
  fraisGestionDgfip: number | null; // ~1% art. 1641 CGI
  cfeTotaleEstimee: number | null;
}

export interface ProviderEvaluation {
  provider: DomiciliationProviderSpec;
  monthlyHt: number;
  annualHt: number;
  parisCfeHorsFrais: number;
  totalAnnualCostWithParisCfe: number;
  grossCfeSavings: number | null;
  netAnnualGain: number | null; // positive = net savings; negative = net cost after CFE delta
  reimbursementPct: number | null;
  badge: string;
}

export type VerdictCategory =
  | "societe_net_gain"
  | "societe_autofinance"
  | "micro_domicile_caution"
  | "micro_itinerant_nuance"
  | "privacy_and_prestige"
  | "exempt_zero_cfe"
  | "incomplete_data";

export interface SimulationParams {
  caBracket: CaBracketId;
  statut: StatutJuridique;
  activityYear: ActivityYear;
  mailOption: MailOption;
  microWorkMode: MicroWorkMode;
}

export const DEFAULT_SIMULATION_PARAMS: SimulationParams = {
  caBracket: "t3",
  statut: "sasu",
  activityYear: "full",
  mailOption: "scan",
  microWorkMode: "domicile",
};

export interface SimulationVerdict {
  commune: CommuneRecord;
  params: SimulationParams;
  communeCfe: CfeCalculationResult;
  parisCfe: CfeCalculationResult;
  fullYearCommuneCfe: CfeCalculationResult;
  fullYearParisCfe: CfeCalculationResult;
  rawCfeDiff: number | null; // commune - paris (can be <= 0)
  grossCfeSavings: number | null; // max(0, rawCfeDiff)
  verdictCategory: VerdictCategory;
  headline: string;
  subheadline: string;
  legalNote: string;
  showInseeFreeTip: boolean;
  deductibleChargeNote: boolean;
  providers: ProviderEvaluation[];
  bestProvider: ProviderEvaluation;
}

export function getBracketMeta(id: CaBracketId): CaBracketMeta {
  return CA_BRACKETS.find((b) => b.id === id) ?? CA_BRACKETS[3];
}

/**
 * Exact half-up integer calculation avoiding IEEE-754 float drift
 * (e.g. 5000 * 25.83 / 100 = 1291.50 -> 1292 EUR).
 */
export function computeCfeAmountExact(base: number, tauxPct: number): number {
  const tauxBps = Math.round(tauxPct * 100);
  return Math.floor((base * tauxBps + 5000) / 10000);
}

export function computeCommuneCfe(
  commune: CommuneRecord,
  caBracket: CaBracketId,
  activityYear: ActivityYear = "full",
): CfeCalculationResult {
  if (activityYear === "year1") {
    return {
      status: "exempt",
      exemptionReason: "creation_year1",
      year2ReductionApplied: false,
      etat: commune.etat,
      taux: commune.taux,
      baseMinimumBrute: null,
      baseMinimumEffective: 0,
      cfeHorsFrais: 0,
      fraisGestionDgfip: 0,
      cfeTotaleEstimee: 0,
    };
  }

  if (caBracket === "t0") {
    return {
      status: "exempt",
      exemptionReason: "ca_under_5000",
      year2ReductionApplied: false,
      etat: commune.etat,
      taux: commune.taux,
      baseMinimumBrute: null,
      baseMinimumEffective: 0,
      cfeHorsFrais: 0,
      fraisGestionDgfip: 0,
      cfeTotaleEstimee: 0,
    };
  }

  const bracket = getBracketMeta(caBracket);
  if (
    commune.etat !== "ok" ||
    commune.taux === null ||
    !commune.bases ||
    bracket.index === null ||
    commune.bases[bracket.index] == null
  ) {
    return {
      status: "incomplete",
      exemptionReason: "none",
      year2ReductionApplied: activityYear === "year2",
      etat: commune.etat,
      taux: commune.taux,
      baseMinimumBrute: null,
      baseMinimumEffective: null,
      cfeHorsFrais: null,
      fraisGestionDgfip: null,
      cfeTotaleEstimee: null,
    };
  }

  const rawBase = commune.bases[bracket.index];
  const year2ReductionApplied = activityYear === "year2";
  const effectiveBase = year2ReductionApplied ? Math.round(rawBase * 0.5) : rawBase;
  const cfeHorsFrais = computeCfeAmountExact(effectiveBase, commune.taux);
  // Art. 1641 CGI: 1% frais d'assiette et recouvrement + 2% dégrèvements/non-valeurs = 3%
  const fraisGestionDgfip = Math.floor((cfeHorsFrais * 3 + 50) / 100);

  return {
    status: "ok",
    exemptionReason: "none",
    year2ReductionApplied,
    etat: commune.etat,
    taux: commune.taux,
    baseMinimumBrute: rawBase,
    baseMinimumEffective: effectiveBase,
    cfeHorsFrais,
    fraisGestionDgfip,
    cfeTotaleEstimee: cfeHorsFrais + fraisGestionDgfip,
  };
}

export function getProviderMonthlyPrice(
  provider: DomiciliationProviderSpec,
  statut: StatutJuridique,
  mailOption: MailOption,
): number {
  if (mailOption === "reexpedition") {
    return statut === "micro" ? provider.pricing.microReexpHt : provider.pricing.societeReexpHt;
  }
  return statut === "micro" ? provider.pricing.microScanHt : provider.pricing.societeScanHt;
}

export function evaluateSimulation(
  commune: CommuneRecord,
  rawParams: Partial<SimulationParams> = {},
): SimulationVerdict {
  const params: SimulationParams = {
    ...DEFAULT_SIMULATION_PARAMS,
    ...rawParams,
  };

  const communeCfe = computeCommuneCfe(commune, params.caBracket, params.activityYear);
  const parisCfe = computeCommuneCfe(PARIS_REF, params.caBracket, params.activityYear);

  // Also calculate full-year reference (useful when user is on year1 to anticipate year 2/3)
  const fullYearCommuneCfe = computeCommuneCfe(commune, params.caBracket, "full");
  const fullYearParisCfe = computeCommuneCfe(PARIS_REF, params.caBracket, "full");

  const rawCfeDiff =
    communeCfe.cfeHorsFrais !== null && parisCfe.cfeHorsFrais !== null
      ? communeCfe.cfeHorsFrais - parisCfe.cfeHorsFrais
      : null;
  const grossCfeSavings = rawCfeDiff !== null ? Math.max(0, rawCfeDiff) : null;

  const parisCfeValue = parisCfe.cfeHorsFrais ?? 0;

  const evaluated: ProviderEvaluation[] = DOMICILIATION_PROVIDERS.map((provider) => {
    const monthlyHt = getProviderMonthlyPrice(provider, params.statut, params.mailOption);
    const annualHt = Math.round(monthlyHt * 12);
    const totalAnnualCostWithParisCfe = parisCfeValue + annualHt;

    let netAnnualGain: number | null = null;
    let reimbursementPct: number | null = null;

    if (communeCfe.status === "ok" && communeCfe.cfeHorsFrais !== null && grossCfeSavings !== null) {
      netAnnualGain = communeCfe.cfeHorsFrais - totalAnnualCostWithParisCfe;
      reimbursementPct = annualHt > 0 ? Math.round((grossCfeSavings / annualHt) * 100) : 0;
    }

    let badge = provider.adressesParis;
    if (provider.id === "sedomicilier" && params.mailOption === "scan") {
      badge = "Meilleur tarif Scan seul";
    } else if (provider.id === "les-tricolores" && params.mailOption === "reexpedition") {
      badge = "Meilleur tarif Scan + Réexpédition";
    } else if (provider.id === "les-tricolores") {
      badge = "Réexpédition mensuelle incluse";
    } else if (provider.id === "legalplace-domiciliation") {
      badge = "Idéal si création / transfert de siège";
    } else if (provider.id === "kandbaz") {
      badge = "100+ centres & salles de réunion";
    }

    return {
      provider,
      monthlyHt,
      annualHt,
      parisCfeHorsFrais: parisCfeValue,
      totalAnnualCostWithParisCfe,
      grossCfeSavings,
      netAnnualGain,
      reimbursementPct,
      badge,
    };
  });

  // Deterministic sort: lowest annual HT first; on tie, prefer Les Tricolores for reexpedition, SeDomicilier for scan
  evaluated.sort((a, b) => {
    if (a.annualHt !== b.annualHt) return a.annualHt - b.annualHt;
    if (params.mailOption === "reexpedition") {
      return a.provider.id === "les-tricolores" ? -1 : 1;
    }
    return a.provider.id === "sedomicilier" ? -1 : 1;
  });

  const best = evaluated[0];
  const isParis = commune.code_insee === "75056";

  // Determine honest legal & economic verdict (Cas A, B, C + Exemptions + Incomplete)
  let verdictCategory: VerdictCategory;
  let headline: string;
  let subheadline: string;
  let legalNote: string;
  const showInseeFreeTip = params.statut === "micro";
  const deductibleChargeNote = params.statut === "sasu";

  if (communeCfe.status === "exempt") {
    verdictCategory = "exempt_zero_cfe";
    if (communeCfe.exemptionReason === "creation_year1") {
      const nextYearNote =
        fullYearCommuneCfe.cfeHorsFrais !== null && fullYearParisCfe.cfeHorsFrais !== null
          ? ` Dès l'année 3 (régime plein), la CFE à ${commune.commune} atteindra ~${fullYearCommuneCfe.cfeHorsFrais} €/an contre ${fullYearParisCfe.cfeHorsFrais} €/an à Paris.`
          : "";
      headline = "0 € de CFE la 1re année — Protégez déjà votre adresse perso";
      subheadline = `Exonération légale de droit jusqu'au 31 décembre de l'année de création (Art. 1478 CGI).${nextYearNote}`;
      legalNote =
        "Aucune économie de CFE n'existe en année 1. L'intérêt d'une domiciliation dès la création est d'éviter un transfert de siège payant (~250–350 € de frais de greffe/JAL) l'an prochain et d'empêcher la publication de votre adresse personnelle sur Pappers / Societe.com / Google.";
    } else {
      headline = "Cotisation minimum CFE exonérée (0 € si CA N-2 ≤ 5 000 €)";
      subheadline =
        "La cotisation minimum CFE est exonérée dans toute la France lorsque votre chiffre d'affaires de référence (N-2) est ≤ 5 000 € (Art. 1647 D CGI, hors local commercial à valeur locative propre).";
      legalNote =
        "Nous n'inventons aucune économie fiscale : la domiciliation à Paris ne se justifie ici que pour masquer votre adresse personnelle sur les registres publics ou afficher un siège parisien. En micro-entreprise/EI, pensez aussi à l'option gratuite de non-diffusion INSEE.";
    }
  } else if (communeCfe.status === "incomplete") {
    verdictCategory = "incomplete_data";
    headline = `Barème CFE partiel pour ${commune.commune} (REI 2025)`;
    subheadline =
      commune.taux !== null
        ? `Taux officiel CFE : ${commune.taux.toFixed(2)} %, mais la base minimum n'est pas diffusée au fichier REI 2025 DGFiP pour cette commune.`
        : "Ni le taux ni la base minimum ne sont diffusés au fichier REI 2025 DGFiP pour cette commune.";
    legalNote =
      "Vérifiez votre base minimum directement sur votre espace professionnel impots.gouv.fr. À titre de repère, une société domiciliée à Paris (75) paie 69 €/an hors frais de gestion jusqu'à 100 000 € de CA.";
  } else if (isParis || (rawCfeDiff !== null && rawCfeDiff <= 50)) {
    verdictCategory = "privacy_and_prestige";
    headline = isParis
      ? "Vous bénéficiez déjà du barème CFE le plus bas de Paris (75)"
      : `CFE déjà basse à ${commune.commune} (${communeCfe.cfeHorsFrais} €/an) — Arbitrage confidentialité`;
    subheadline = isParis
      ? `À Paris, la CFE minimum est déjà de ${parisCfeValue} €/an sur cette tranche. La domiciliation commerciale sert à protéger votre adresse personnelle (Pappers / Societe.com / Google) et à disposer d'une adresse de prestige.`
      : `L'écart de CFE avec Paris (${rawCfeDiff && rawCfeDiff > 0 ? `${rawCfeDiff} €/an` : "nul ou favorable à votre commune"}) ne couvre pas un contrat de domiciliation : l'enjeu ici est la protection de votre domicile privé et l'image professionnelle.`;
    legalNote =
      params.statut === "micro"
        ? "En micro-entreprise ou EI, vous pouvez déjà masquer gratuitement votre adresse personnelle sur le répertoire Sirene (statut-diffusion-siret.insee.fr). Une domiciliation reste utile si vous voulez une adresse commerciale distincte sur vos factures, devis et CGV."
        : "En société (SASU/EURL/SCI), l'adresse du siège social figure publiquement sur le Kbis, Pappers et Societe.com : la domiciliation agréée Préfecture reste le moyen le plus propre de séparer votre vie privée de votre société (charge 100 % déductible).";
  } else if (params.statut === "micro" && params.microWorkMode === "domicile") {
    verdictCategory = "micro_domicile_caution";
    headline = `Attention BOFiP : en micro sédentaire au domicile, la CFE reste due à ${commune.commune}`;
    subheadline = `L'écart théorique est de ${grossCfeSavings} €/an (${communeCfe.cfeHorsFrais} € vs ${parisCfeValue} € à Paris), mais l'administration fiscale (BOI-IF-CFE-20-20-40-10 & Art. 1473 CGI) rattache la micro-entreprise sans local au lieu d'exercice réel.`;
    legalNote =
      "Transparence fiscale : la domiciliation commerciale protège à 100 % votre adresse personnelle sur vos factures et devis (en complément de la non-diffusion gratuite INSEE sur statut-diffusion-siret.insee.fr), mais l'économie de CFE n'est fiscalement sécurisée qu'en société (SASU/EURL) ou pour une activité exercée hors domicile / chez les clients.";
  } else if (params.statut === "micro" && params.microWorkMode === "itinerant") {
    verdictCategory = "micro_itinerant_nuance";
    const gainText =
      best.netAnnualGain !== null && best.netAnnualGain > 0
        ? `jusqu'à +${best.netAnnualGain} €/an nets`
        : `domiciliation remboursée à ${best.reimbursementPct ?? 0} %`;
    headline = `Écart CFE de -${grossCfeSavings} €/an (${gainText}) — Sous réserve d'activité hors domicile`;
    subheadline = `Pour une micro-entreprise / EI réellement exercée hors domicile (clients, chantiers, itinérance), la domiciliation à Paris permet d'aligner adresse commerciale et protection de votre vie privée.`;
    legalNote =
      "Précision BOFiP (BOI-IF-CFE-20-20-40-10) : en EI/micro-entreprise, le SIE peut vérifier le lieu effectif d'exercice. Si vous travaillez majoritairement de chez vous, seule la création d'une société (SASU/EURL) sécurise pleinement le rattachement CFE au siège domicilié à Paris.";
  } else if (best.netAnnualGain !== null && best.netAnnualGain > 0) {
    verdictCategory = "societe_net_gain";
    const y2Caveat =
      params.activityYear === "year2"
        ? " Note année 2 : la réduction de -50 % (Art. 1478 II CGI) s'applique à la base ordinaire avant comparaison au plancher communal ; vérifiez votre avis SIE."
        : "";
    headline = `+${best.netAnnualGain} €/an économisés avant IS (dès le 1er janvier suivant)`;
    subheadline = `CFE ${commune.commune} (${communeCfe.cfeHorsFrais} €) → Paris (${parisCfeValue} €) : ${grossCfeSavings} € économisés − ${best.annualHt} € HT de domiciliation (${best.provider.name}) = +${best.netAnnualGain} €/an avant IS (hors frais uniques de transfert ~250–350 € si société existante).`;
    legalNote = `Condition légale (Art. 1473 & 1647 D CGI · BOI-IF-CFE-20-20-40-10) : valable uniquement si votre société (SASU/EURL/SCI) ne dispose d'aucun autre local ou terrain professionnel physique. Le siège agréé Préfecture de Paris masque votre domicile de Pappers/Societe.com et le loyer HT est déductible de l'IS.${y2Caveat}`;
  } else {
    verdictCategory = "societe_autofinance";
    const netCost = Math.abs(best.netAnnualGain ?? 0);
    const netMonthly = (netCost / 12).toFixed(2).replace(".", ",");
    const y2Caveat =
      params.activityYear === "year2"
        ? " Note année 2 : la réduction de -50 % s'applique avant comparaison au plancher communal."
        : "";
    headline = `Domiciliation Paris autofinancée à ${best.reimbursementPct ?? 0} % par la baisse de CFE`;
    subheadline = `Vous réduisez la CFE de ${grossCfeSavings} €/an (${communeCfe.cfeHorsFrais} € → ${parisCfeValue} €, effet au 1er janvier suivant). Après domiciliation chez ${best.provider.name} (${best.annualHt} € HT/an), votre adresse parisienne + vie privée revient à ${netCost} €/an (${netMonthly} €/mois net).`;
    legalNote = `Condition légale (Art. 1473 CGI) : valable pour une société sans autre local physique dédié. Le siège domicilié à Paris masque votre adresse personnelle sur le Kbis, Pappers et Societe.com, et les frais HT sont déductibles de l'IS.${y2Caveat}`;
  }

  return {
    commune,
    params,
    communeCfe,
    parisCfe,
    fullYearCommuneCfe,
    fullYearParisCfe,
    rawCfeDiff,
    grossCfeSavings,
    verdictCategory,
    headline,
    subheadline,
    legalNote,
    showInseeFreeTip,
    deductibleChargeNote,
    providers: evaluated,
    bestProvider: best,
  };
}

export function formatEur(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "N/D";
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(value))} €`;
}

export function formatEurExact(value: number): string {
  return `${new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)} €`;
}

export function formatPct(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "N/D";
  return `${value.toFixed(2).replace(".", ",")} %`;
}

export function buildMarkdownSummary(verdict: SimulationVerdict): string {
  const { commune, params, communeCfe, parisCfe, bestProvider } = verdict;
  const bracket = getBracketMeta(params.caBracket);
  const statutLabel = params.statut === "sasu" ? "Société (SASU / EURL / SCI)" : "Micro-entreprise / EI";
  const lines = [
    `## Simulation CFE & Domiciliation — ${commune.commune} (${commune.code_insee})`,
    `- **Source :** DGFiP REI 2025 (Baromètre CFE — https://barometre-cfe.com/cfe/${commune.slug}-${commune.code_insee}/)`,
    `- **Profil :** ${statutLabel} · ${bracket.label}`,
    `- **Taux CFE ${commune.commune} :** ${formatPct(commune.taux)} (vs Paris 16,52 %)`,
    `- **CFE estimée à ${commune.commune} :** ${formatEur(communeCfe.cfeHorsFrais)}/an (hors ~1 % frais de gestion DGFiP)`,
    `- **CFE estimée à Paris (75) :** ${formatEur(parisCfe.cfeHorsFrais)}/an`,
    `- **Économie CFE brute :** ${verdict.grossCfeSavings !== null ? `-${formatEur(verdict.grossCfeSavings)}/an` : "N/D"}`,
    `- **Meilleure offre Paris (${params.mailOption === "scan" ? "Scan inclus" : "Scan + Réexpédition"}) :** ${bestProvider.provider.name} à ${formatEurExact(bestProvider.monthlyHt)} HT/mois (${formatEur(bestProvider.annualHt)} HT/an)`,
    `- **Verdict :** ${verdict.headline}`,
  ];
  return lines.join("\n");
}
