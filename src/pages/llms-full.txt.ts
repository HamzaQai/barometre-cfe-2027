import type { APIRoute } from "astro";
import nationalStats from "../data/national-stats.json";
import { DOMICILIATION_PROVIDERS } from "../lib/cfeEngine";
import { DUELS } from "../lib/duels";
import { ANALYSES } from "../data/analyses";
import { SITE } from "../config/site";

export const GET: APIRoute = () => {
  const topCitiesMd = nationalStats.top50LargeCitiesByCfeDesc
    .map(
      (c, i) =>
        `${i + 1}. ${c.commune} (${c.dept}, INSEE ${c.code_insee}) : taux ${c.taux.toFixed(2)} %, base T3 ${c.base_t3} €, CFE T3 ${c.cfe_t3} €/an (+${c.diff_paris_t3} € vs Paris) — ${SITE.url}/cfe/${c.slug}-${c.code_insee}/`,
    )
    .join("\n");

  const providersMd = DOMICILIATION_PROVIDERS.map(
    (p) =>
      `- **${p.name}** (${p.adressesParis}) : ${p.fromLabel}. ${p.scanNote}. Agrément Préfecture de Paris : Oui.`,
  ).join("\n");

  const txt = `# ${SITE.fullName} — Documentation Complète (llms-full.txt)

Site officiel : ${SITE.url}
Kit Réduction & Dégrèvement CFE (PDF A4 · 19 € net, TVA art. 293 B du CGI) : ${SITE.url}/kit-reduction-cfe/
Éditeur : ${SITE.publisher.legalName} (${SITE.publisher.status}), SIREN ${SITE.publisher.siren}, ${SITE.publisher.city}.
Source fiscale : ${nationalStats.source} (SHA-256 CSV : ${nationalStats.csvSha256}).
Couverture : ${nationalStats.totalCommunes} communes (${nationalStats.validCommunes} complètes, ${nationalStats.baseNonDiffuseeCount} bases non diffusées, ${nationalStats.aucunTauxCount} sans taux) sur ${nationalStats.totalDepartments} départements.

## 1. Barème de référence Paris (75056)
- Taux CFE : 16,52 %
- Bases minimum Art. 1647 D CGI : T1=416 €, T2=416 €, T3=416 € (→ 69 €/an hors frais de gestion ~1 %), T4=2 432 €, T5=2 432 €, T6=2 432 € (→ 402 €/an).

## 2. Règles juridiques & fiscales exactes
- Année 1 (création) : 0 € (Art. 1478 CGI).
- Année 2 : réduction de 50 % sur la base minimum.
- CA N-2 ≤ 5 000 € : exonération de cotisation minimum (Art. 1647 D CGI).
- Société (SASU / EURL / SAS / SARL / SCI) sans local physique : siège social chez un domiciliataire agréé Préfecture de Paris = CFE légalement rattachée à Paris + adresse perso retirée de Pappers / Societe.com / Google + loyer HT déductible IS.
- Micro-entreprise / EI sédentaire au domicile : doctrine BOFiP BOI-IF-CFE-20-20-40-10 rattache la CFE au lieu réel d'exercice. Masquage adresse gratuit possible sur https://statut-diffusion-siret.insee.fr/.

## 3. Acteurs de domiciliation Paris vérifiés (tarifs publics HT 2026)
${providersMd}

## 4. Top 50 des grandes villes françaises classées par CFE Tranche 3 (32 601 € – 100 000 € de CA)
${topCitiesMd}

## 5. Duels interactifs
${DUELS.map((d) => `- ${d.title} : ${SITE.url}/comparatif/${d.slug}/`).join("\n")}

## 6. Études Data publiées
${ANALYSES.map((a) => `- ${a.title} (${SITE.url}/analyses/${a.slug}/) — ${a.keyTakeaway}`).join("\n")}
`;

  return new Response(txt, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
