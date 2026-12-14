import affiliatesConfig from "../../config/affiliates.json";

const SLUG_INSEE_RE = /^([a-z0-9-]+)-([0-9]{5}|2[AB][0-9]{3})$/i;

const PARIS_TAUX = 16.52;
const PARIS_BASES = [416, 416, 416, 2432, 2432, 2432];

const BRACKET_LABELS = [
  "Tranche 1 : 5 001 € – 10 000 €",
  "Tranche 2 : 10 001 € – 32 600 €",
  "Tranche 3 : 32 601 € – 100 000 €",
  "Tranche 4 : 100 001 € – 250 000 €",
  "Tranche 5 : 250 001 € – 500 000 €",
  "Tranche 6 : > 500 000 €",
];

const SECURITY_HEADERS = {
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; connect-src 'self' https://cloudflareinsights.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
};

function computeCfeExact(base, tauxPct) {
  const tauxBps = Math.round(tauxPct * 100);
  return Math.floor((base * tauxBps + 5000) / 10000);
}

function safeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, "\\u003c");
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function parseCommuneSlug(rawSlug) {
  const clean = String(rawSlug || "").replace(/\/+$/, "").trim();
  const match = SLUG_INSEE_RE.exec(clean);
  if (!match) return null;
  const slugPart = match[1].toLowerCase();
  const insee = match[2].toUpperCase();
  const dept = insee.startsWith("97") ? insee.slice(0, 3) : insee.slice(0, 2);
  return { slugPart, insee, dept };
}

function formatEur(val) {
  if (val === null || val === undefined || !Number.isFinite(val)) return "N/D";
  return `${Math.round(val).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f")} €`;
}

function formatPct(val) {
  if (val === null || val === undefined || !Number.isFinite(val)) return "N/D";
  return `${Number(val).toFixed(2).replace(".", ",")} %`;
}

function getProviderHref(id, placement, insee) {
  const entry = affiliatesConfig?.providers?.[id];
  if (!entry) return { href: "/", rel: "noopener noreferrer", isAffiliate: false };
  const active = entry.is_affiliate === true && typeof entry.affiliate_url === "string" && entry.affiliate_url.startsWith("https://");
  if (active) {
    return {
      href: `/go/${id}?p=${encodeURIComponent(placement)}&insee=${encodeURIComponent(insee)}`,
      rel: "sponsored noopener noreferrer",
      isAffiliate: true,
    };
  }
  return {
    href: entry.direct_url,
    rel: "noopener noreferrer",
    isAffiliate: false,
  };
}

export function renderCommuneSsrHtml(commune, deptMeta) {
  const insee = commune.i;
  const name = commune.n;
  const slug = commune.s;
  const dept = commune.d;
  const deptName = deptMeta?.name || `Département ${dept}`;
  const deptSlug = deptMeta?.slug || dept.toLowerCase();
  const canonicalUrl = `https://barometre-cfe.com/cfe/${slug}-${insee}/`;
  const taux = typeof commune.t === "number" ? commune.t : null;
  const bases = Array.isArray(commune.b) && commune.b.length === 6 ? commune.b : null;
  const isOk = commune.st === "ok" && taux !== null && bases !== null;

  const cfeT3 = isOk ? computeCfeExact(bases[2], taux) : null;
  const parisT3 = computeCfeExact(PARIS_BASES[2], PARIS_TAUX); // 69 €
  const grossSavings = cfeT3 !== null ? Math.max(0, cfeT3 - parisT3) : null;
  const sedomAnnual = 192; // 16 € HT/mois
  const tricoAnnual = 238; // 19,80 € HT/mois
  const netGainSedom = cfeT3 !== null ? cfeT3 - (parisT3 + sedomAnnual) : null;
  const netGainTrico = cfeT3 !== null ? cfeT3 - (parisT3 + tricoAnnual) : null;

  const title = isOk
    ? `CFE ${name} (${dept}) 2025–2026 : ${formatEur(cfeT3)} en tranche 3 (${formatPct(taux)}) vs Paris 69 €`
    : `CFE ${name} (${dept}) 2025–2026 : taux et barème officiel DGFiP`;
  const description = isOk
    ? `Barème officiel CFE à ${name} (${insee}) issu du REI 2025 DGFiP : taux ${formatPct(taux)}, base minimum T3 ${formatEur(bases[2])}, soit ${formatEur(cfeT3)}/an contre 69 €/an à Paris. Simulez votre économie nette.`
    : `Données officielles CFE pour ${name} (${insee}, ${deptName}) issues du fichier REI 2025 DGFiP et comparaison avec une domiciliation à Paris.`;

  const faqItems = isOk
    ? [
        {
          q: `Quel est le taux de CFE à ${name} (${insee}) ?`,
          a: `D'après le Recensement des Éléments d'Imposition (REI 2025) de la DGFiP, le taux global CFE hors zone d'activité à ${name} est de ${formatPct(taux)} (contre 16,52 % à Paris).`,
        },
        {
          q: `Combien coûte la CFE à ${name} pour un freelance ou une SASU entre 32 601 € et 100 000 € de CA ?`,
          a: `Sur la tranche 3 (32 601 € à 100 000 € de CA N-2), la base minimum votée à ${name} est de ${formatEur(bases[2])}, soit une CFE estimée à ${formatEur(cfeT3)}/an hors frais de gestion DGFiP (3 %, art. 1641 CGI), contre 69 €/an à Paris.`,
        },
        {
          q: `Est-il légal de domicilier son entreprise à Paris pour réduire la CFE de ${name} ?`,
          a: `Sous réserve de ne disposer d'aucun autre local ou terrain professionnel physique, une société (SASU, EURL, SAS, SARL, SCI) domiciliée chez un prestataire agréé Préfecture à Paris rattache sa cotisation minimum à Paris dès le 1er janvier suivant (Art. 1473 & 1647 D CGI). En micro-entreprise sédentaire au domicile, le BOFiP (BOI-IF-CFE-20-20-40-10) rattache la CFE au lieu réel d'exercice.`,
        },
      ]
    : [
        {
          q: `Pourquoi la base minimum CFE de ${name} n'est-elle pas affichée ?`,
          a: `La DGFiP n'a pas diffusé de base minimum consolidée pour ${name} (${insee}) dans le fichier REI 2025 (souvent lié à une commune nouvelle ou une délibération spécifique). Votre avis sur impots.gouv.fr fait foi.`,
        },
        {
          q: `Quel est le montant de la CFE minimum à Paris en comparaison ?`,
          a: `À Paris (75056), le taux CFE est de 16,52 % et la base minimum est de 416 € jusqu'à 100 000 € de chiffre d'affaires, soit 69 €/an hors frais de gestion.`,
        },
      ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Accueil", item: "https://barometre-cfe.com/" },
          {
            "@type": "ListItem",
            position: 2,
            name: `${deptName} (${dept})`,
            item: `https://barometre-cfe.com/departement/${dept}-${deptSlug}/`,
          },
          { "@type": "ListItem", position: 3, name: `${name} (${insee})`, item: canonicalUrl },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqItems.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  const sedomLink = getProviderHref("sedomicilier", "commune_ssr", insee);
  const tricoLink = getProviderHref("les-tricolores", "commune_ssr", insee);
  const lpLink = getProviderHref("legalplace-domiciliation", "commune_ssr", insee);

  const tableRows = BRACKET_LABELS.map((label, idx) => {
    const base = bases ? bases[idx] : null;
    const cfeVal = isOk && base !== null ? computeCfeExact(base, taux) : null;
    const pBase = PARIS_BASES[idx];
    const pCfe = computeCfeExact(pBase, PARIS_TAUX);
    const diff = cfeVal !== null ? cfeVal - pCfe : null;
    const highlight = idx === 2 ? ' class="row-highlight"' : "";
    return `<tr${highlight}>
      <td>${escapeHtml(label)}</td>
      <td class="num">${formatEur(base)}</td>
      <td class="num"><strong>${formatEur(cfeVal)}</strong></td>
      <td class="num">${formatEur(pCfe)}</td>
      <td class="num ${diff !== null && diff > 0 ? "txt-emerald" : ""}">${diff !== null ? (diff > 0 ? `-${formatEur(diff)}` : formatEur(Math.abs(diff))) : "N/D"}</td>
    </tr>`;
  }).join("");

  const verdictHtml = !isOk
    ? `<div class="verdict-card verdict-neutral">
        <p class="eyebrow">Données REI 2025 partielles</p>
        <h2>Base minimum non diffusée au REI 2025 pour ${escapeHtml(name)}</h2>
        <p>${taux !== null ? `Le taux CFE officiel est de <strong>${formatPct(taux)}</strong>, mais la base minimum n'est pas publiée dans le fichier REI 2025 DGFiP.` : "Les taux et bases minimum ne sont pas publiés dans le fichier REI 2025 DGFiP pour cette commune."} Vérifiez votre avis sur impots.gouv.fr. À Paris (75), la CFE minimum est garantie à <strong>69 €/an</strong> jusqu'à 100 000 € de CA.</p>
      </div>`
    : netGainSedom !== null && netGainSedom > 0
      ? `<div class="verdict-card verdict-emerald">
          <p class="eyebrow">Verdict Société (SASU / EURL / SCI) · Tranche 3 (32,6k–100k €)</p>
          <div class="verdict-hero-num">+${formatEur(netGainSedom)}/an nets gagnés</div>
          <p>En domiciliant votre société à Paris (75), votre CFE passe de <strong>${formatEur(cfeT3)}</strong> à <strong>${formatEur(parisT3)}</strong> (économie brute <strong>-${formatEur(grossSavings)}/an</strong>). Même après paiement de la domiciliation Paris (dès 192 € HT/an, charge déductible IS), vous gagnez jusqu'à <strong>+${formatEur(netGainSedom)}/an nets</strong> et masquez votre adresse personnelle sur Pappers / Google.</p>
        </div>`
      : grossSavings !== null && grossSavings > 50
        ? `<div class="verdict-card verdict-slate">
            <p class="eyebrow">Verdict Société (SASU / EURL / SCI) · Tranche 3</p>
            <div class="verdict-hero-num">Domiciliation Paris autofinancée à ${Math.round((grossSavings / sedomAnnual) * 100)} %</div>
            <p>L'économie de CFE est de <strong>${formatEur(grossSavings)}/an</strong> (${formatEur(cfeT3)} → ${formatEur(parisT3)}). Votre domiciliation Paris + protection de votre adresse personnelle ne revient qu'à <strong>${formatEur(Math.abs(netGainSedom ?? 0))}/an nets</strong> (charge déductible IS).</p>
          </div>`
        : `<div class="verdict-card verdict-neutral">
            <p class="eyebrow">Verdict honnête · CFE locale déjà basse</p>
            <div class="verdict-hero-num">Arbitrage vie privée &amp; prestige uniquement</div>
            <p>Avec une CFE de <strong>${formatEur(cfeT3)}/an</strong> à ${escapeHtml(name)}, nous n'inventons aucune économie fiscale. Une domiciliation à Paris sert ici uniquement à protéger votre domicile personnel de Pappers / Societe.com / Google.</p>
          </div>`;

  const clientPayload = escapeHtml(
    JSON.stringify({
      code_insee: insee,
      commune: name,
      slug,
      dept,
      taux,
      bases,
      etat: commune.st === "ok" ? "ok" : commune.st === "bnd" ? "base_non_diffusee" : "aucun_taux",
    }),
  );

  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${canonicalUrl}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${canonicalUrl}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="stylesheet" href="/styles/ssr-commune.css" />
  <script type="application/ld+json">${safeJsonLd(jsonLd)}</script>
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a href="/" class="brand">Baromètre <span>CFE</span></a>
      <nav class="nav">
        <a href="/">Simulateur 35 000 communes</a>
        <a href="/departements/">Départements</a>
        <a href="/comparatif/">Comparatifs</a>
        <a href="/analyses/">Analyses</a>
      </nav>
    </div>
  </header>

  <main class="container page-main" data-commune="${clientPayload}">
    <nav class="breadcrumb" aria-label="Fil d'Ariane">
      <a href="/">Accueil</a> /
      <a href="/departement/${escapeHtml(dept)}-${escapeHtml(deptSlug)}/">${escapeHtml(deptName)} (${escapeHtml(dept)})</a> /
      <span>${escapeHtml(name)}</span>
    </nav>

    <section class="hero-block">
      <div class="hero-copy">
        <p class="source-pill">Source officielle DGFiP · REI 2025 · Code INSEE ${escapeHtml(insee)}</p>
        <h1>CFE à ${escapeHtml(name)} (${escapeHtml(dept)}) : barème 2025–2026 et arbitrage Paris</h1>
        <p class="lead">
          ${commune.e ? `Intercommunalité : <strong>${escapeHtml(commune.e)}</strong> (${escapeHtml(commune.r || "FPU")}). ` : ""}
          Population : <strong class="num">${new Intl.NumberFormat("fr-FR").format(commune.p || 0)}</strong> hab.
          ${commune.cp ? ` · Code postal : <strong class="num">${escapeHtml(commune.cp.split(",").slice(0, 3).join(", "))}</strong>.` : ""}
        </p>
      </div>
      <div class="kpi-strip">
        <div class="kpi-card">
          <span class="kpi-label">Taux CFE ${escapeHtml(name)}</span>
          <span class="kpi-val num">${formatPct(taux)}</span>
          <span class="kpi-sub">vs 16,52 % à Paris</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">CFE T3 (32,6k–100k €)</span>
          <span class="kpi-val num">${formatEur(cfeT3)}</span>
          <span class="kpi-sub">vs 69 €/an à Paris</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Écart annuel vs Paris</span>
          <span class="kpi-val num ${grossSavings && grossSavings > 0 ? "txt-emerald" : ""}">${grossSavings !== null ? `-${formatEur(grossSavings)}` : "N/D"}</span>
          <span class="kpi-sub">hors ~1 % frais de gestion</span>
        </div>
      </div>
    </section>

    ${verdictHtml}

    <section class="sim-controls-card" aria-label="Ajuster votre tranche de CA">
      <div class="sim-controls-row">
        <label>
          <span>Tranche de chiffre d'affaires (N-2)</span>
          <select id="ssr-bracket">
            <option value="t0">≤ 5 000 € (Exonéré 0 €)</option>
            <option value="t1">Tranche 1 : 5 001 € – 10 000 €</option>
            <option value="t2">Tranche 2 : 10 001 € – 32 600 €</option>
            <option value="t3" selected>Tranche 3 : 32 601 € – 100 000 €</option>
            <option value="t4">Tranche 4 : 100 001 € – 250 000 €</option>
            <option value="t5">Tranche 5 : 250 001 € – 500 000 €</option>
            <option value="t6">Tranche 6 : &gt; 500 000 €</option>
          </select>
        </label>
        <label>
          <span>Statut juridique</span>
          <select id="ssr-statut">
            <option value="sasu" selected>Société (SASU / EURL / SCI)</option>
            <option value="micro">Micro-entreprise / EI</option>
          </select>
        </label>
        <a class="btn-outline" href="/?insee=${escapeHtml(insee)}&ca=t3&statut=sasu">Ouvrir dans le simulateur complet →</a>
      </div>
      <div id="ssr-dynamic-out" class="dynamic-out" aria-live="polite"></div>
    </section>

    <section class="card">
      <h2>Grille officielle des 6 tranches CFE à ${escapeHtml(name)} (Art. 1647 D CGI)</h2>
      <p class="muted">Montants hors frais de gestion DGFiP (3 % — art. 1641 CGI). Année 1 de création exonérée (Art. 1478 CGI) ; cotisation minimum exonérée si CA N-2 ≤ 5 000 € (Art. 1647 D CGI). En année 2, la réduction de 50 % s'applique à la base ordinaire avant comparaison au plancher communal.</p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Tranche de CA annuel (N-2)</th>
              <th class="num">Base minimum</th>
              <th class="num">CFE ${escapeHtml(name)}</th>
              <th class="num">CFE Paris (75)</th>
              <th class="num">Écart vs Paris</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>
    </section>

    <section class="card">
      <h2>Top 3 domiciliations agréées Préfecture à Paris (tarifs HT 2026)</h2>
      <p class="muted">Distinction juridique BOFiP (BOI-IF-CFE-20-20-40-10) : en société (SASU/EURL/SCI) sans local physique, le siège domicilié à Paris rattache légalement la CFE à Paris et masque l'adresse personnelle. En micro-entreprise sédentaire au domicile, la CFE reste due au lieu d'exercice réel (non-diffusion INSEE gratuite sur statut-diffusion-siret.insee.fr).</p>
      <div class="offers-grid">
        <article class="offer-card">
          <span class="offer-badge">Scan courrier inclus</span>
          <h3>SeDomicilier</h3>
          <p class="offer-price num">16,00 € HT/mois <span>(dès 11 € en 2–3 ans)</span></p>
          <p class="offer-meta">Coût annuel CFE Paris T3 incluse : <strong class="num">${formatEur(sedomAnnual + parisT3)}</strong>${netGainSedom !== null && netGainSedom > 0 ? ` · Gain net : <strong class="txt-emerald num">+${formatEur(netGainSedom)}/an</strong>` : ""}</p>
          <a class="btn-primary" href="${escapeHtml(sedomLink.href)}" rel="${sedomLink.rel}" target="_blank" data-out-provider="sedomicilier" data-out-placement="commune_ssr" data-out-insee="${escapeHtml(insee)}">Voir SeDomicilier Paris →</a>
        </article>
        <article class="offer-card">
          <span class="offer-badge">Scan + Réexpédition inclus</span>
          <h3>Les Tricolores</h3>
          <p class="offer-price num">14,90 € à 19,80 € HT/mois</p>
          <p class="offer-meta">Coût annuel Trico Scan + CFE Paris T3 : <strong class="num">${formatEur(tricoAnnual + parisT3)}</strong>${netGainTrico !== null && netGainTrico > 0 ? ` · Gain net : <strong class="txt-emerald num">+${formatEur(netGainTrico)}/an</strong>` : ""}</p>
          <a class="btn-primary" href="${escapeHtml(tricoLink.href)}" rel="${tricoLink.rel}" target="_blank" data-out-provider="les-tricolores" data-out-placement="commune_ssr" data-out-insee="${escapeHtml(insee)}">Voir Les Tricolores Paris →</a>
        </article>
        <article class="offer-card">
          <span class="offer-badge">Création &amp; Transfert inclus</span>
          <h3>LegalPlace Domiciliation</h3>
          <p class="offer-price num">17 € (micro) / 24 € HT/mois (société)</p>
          <p class="offer-meta">Paris 2e / 8e · Guichet unique si vous créez votre SASU/EURL ou transférez votre siège.</p>
          <a class="btn-outline" href="${escapeHtml(lpLink.href)}" rel="${lpLink.rel}" target="_blank" data-out-provider="legalplace-domiciliation" data-out-placement="commune_ssr" data-out-insee="${escapeHtml(insee)}">Voir LegalPlace →</a>
        </article>
      </div>
    </section>

    <section class="card">
      <h2>Questions fréquentes — CFE ${escapeHtml(name)}</h2>
      <div class="faq-list">
        ${faqItems
          .map(
            (f) => `<details open>
              <summary>${escapeHtml(f.q)}</summary>
              <p>${escapeHtml(f.a)}</p>
            </details>`,
          )
          .join("")}
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <p>Baromètre CFE — Données officielles DGFiP REI 2025 (Licence Ouverte 2.0 Etalab). Édité par Hamza Qaissi (EI — IntelliaCore), SIREN 943 851 030, Puteaux (92800).</p>
      <p class="footer-links">
        <a href="/methodologie/">Méthodologie</a> ·
        <a href="/integrer/">Widget gratuit</a> ·
        <a href="/mentions-legales/">Mentions légales</a> ·
        <a href="/confidentialite/">Confidentialité</a>
      </p>
    </div>
  </footer>
  <script src="/js/commune-ssr.js" defer></script>
</body>
</html>`;
}

function notFoundHtml() {
  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Commune introuvable — Baromètre CFE</title>
  <meta name="robots" content="noindex" />
  <link rel="stylesheet" href="/styles/ssr-commune.css" />
</head>
<body>
  <main class="container page-main">
    <section class="card">
      <h1>Commune introuvable (404)</h1>
      <p>Ce code INSEE ne figure pas dans le référentiel officiel DGFiP REI 2025 des 34 905 communes françaises.</p>
      <p><a class="btn-primary" href="/">Rechercher votre commune sur le simulateur →</a></p>
    </section>
  </main>
</body>
</html>`;
}

export async function onRequestGet(context) {
  // 1. Let pre-rendered Top 1,000 static Astro pages (and their 301/308 canonical redirects) serve directly from CDN
  const staticResponse = await context.next();
  if (staticResponse && (staticResponse.status === 200 || (staticResponse.status >= 300 && staticResponse.status < 400))) {
    return staticResponse;
  }

  const parsed = parseCommuneSlug(context.params?.slug);
  if (!parsed) {
    return new Response(notFoundHtml(), {
      status: 404,
      headers: {
        ...SECURITY_HEADERS,
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  const reqUrl = new URL(context.request.url);
  const shardUrl = new URL(`/data/dept/${parsed.dept}.json`, reqUrl.origin);

  let shardResp;
  try {
    if (context.env?.ASSETS?.fetch) {
      shardResp = await context.env.ASSETS.fetch(shardUrl);
    } else {
      shardResp = await fetch(shardUrl);
    }
  } catch {
    return new Response("Service temporairement indisponible", {
      status: 503,
      headers: {
        ...SECURITY_HEADERS,
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  if (!shardResp) {
    return new Response("Service temporairement indisponible", {
      status: 503,
      headers: {
        ...SECURITY_HEADERS,
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  if (shardResp.status >= 500) {
    return new Response("Service temporairement indisponible", {
      status: 503,
      headers: {
        ...SECURITY_HEADERS,
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  if (!shardResp.ok) {
    return new Response(notFoundHtml(), {
      status: 404,
      headers: {
        ...SECURITY_HEADERS,
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  const shard = await shardResp.json();
  const commune = Object.hasOwn(shard?.communes || {}, parsed.insee) ? shard.communes[parsed.insee] : null;
  if (!commune) {
    return new Response(notFoundHtml(), {
      status: 404,
      headers: {
        ...SECURITY_HEADERS,
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  const canonicalSlug = `${commune.s}-${commune.i}`;
  const expectedPath = `/cfe/${canonicalSlug}/`;
  if (reqUrl.pathname !== expectedPath) {
    return Response.redirect(new URL(expectedPath, reqUrl.origin).toString(), 301);
  }

  const html = renderCommuneSsrHtml(commune, shard);
  return new Response(html, {
    status: 200,
    headers: {
      ...SECURITY_HEADERS,
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
