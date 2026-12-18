import type { APIRoute } from "astro";
import nationalStats from "../data/national-stats.json";
import { DUELS } from "../lib/duels";
import { ANALYSES } from "../data/analyses";
import { SITE } from "../config/site";

export const GET: APIRoute = () => {
  const txt = `# ${SITE.fullName}

> Simulateur officiel de la Cotisation Foncière des Entreprises (CFE) sur les ${nationalStats.totalCommunes.toLocaleString("fr-FR")} communes françaises (source officielle DGFiP — REI 2025, Licence Ouverte 2.0 Etalab) et comparateur indépendant d'arbitrage de domiciliation à Paris.

## Repères clés (DGFiP REI 2025, Tranche 3 : 32 601 € – 100 000 € de CA)
- Paris (75056) : taux 16,52 %, base minimum 416 € jusqu'à 100 000 € de CA → CFE hors frais = 69 €/an (402 €/an au-delà de 100 000 € de CA).
- Médiane nationale (34 148 communes diffusées) : ${nationalStats.national.medianCfeT3} €/an (moyenne pondérée par population : ${nationalStats.national.popWeightedAvgCfeT3} €/an).
- Grandes villes les plus chères : Saint-Denis (923 €), Avignon (883 €), Créteil (869 €), Bordeaux (825 €), Nice (698 €), Toulouse (697 €), Marseille (683 €), Strasbourg (656 €), Rennes (649 €), Lyon (644 €), Nantes (619 €).
- Règles fiscales CGI & BOFiP : Année 1 = 0 € (Art. 1478 CGI) ; Année 2 = -50 % sur la base ; CA N-2 ≤ 5 000 € = exonération de cotisation minimum (Art. 1647 D CGI). En société (SASU/EURL/SCI) sans autre local physique, le siège domicilié à Paris fixe légalement la CFE à Paris. En micro-entreprise sédentaire au domicile, le BOFiP (BOI-IF-CFE-20-20-40-10) rattache la CFE au lieu réel d'exercice.

## URLs principales
- Simulateur 35 000 communes : ${SITE.url}/
- Annuaire des 101 départements : ${SITE.url}/departements/
- Open Data JSON (Top 50 grandes villes) : ${SITE.url}/api/cfe-top-villes.json
- Kit Réduction & Dégrèvement CFE (PDF A4 · 19 € net, TVA art. 293 B) : ${SITE.url}/kit-reduction-cfe/
- Widget gratuit embarquable : ${SITE.url}/integrer/
- Méthodologie & sources : ${SITE.url}/methodologie/
- Version complète pour agents IA : ${SITE.url}/llms-full.txt

## Comparatifs interactifs
${DUELS.map((d) => `- [${d.shortTitle}](${SITE.url}/comparatif/${d.slug}/)`).join("\n")}

## Dossiers Data REI 2025
${ANALYSES.map((a) => `- [${a.title}](${SITE.url}/analyses/${a.slug}/)`).join("\n")}
`;

  return new Response(txt, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
