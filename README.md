# Baromètre CFE & Domiciliation (35 000 Communes)

Comparateur et simulateur indépendant sur la **Cotisation Foncière des Entreprises (CFE)** des **34 905 communes françaises** (source officielle **DGFiP — REI 2025**, Licence Ouverte 2.0 Etalab) et l'arbitrage de domiciliation à Paris.

- **Domaine cible :** `https://barometre-cfe.com`
- **Architecture :** Astro 5 + Tailwind CSS v4 + **Cloudflare Pages & Pages Functions** (`0 €/mois`, zéro cron horaire, `< 1 300` fichiers statiques, build ~13 s).
- **Éditeur :** Hamza Qaissi (Entrepreneur Individuel — nom commercial IntelliaCore), SIREN `943 851 030`, Puteaux (`92800`), France.

## Architecture hybride haute performance
1. **Données officielles vérifiées (`scripts/fetch_rei_cfe.py`) :** télécharge, valide par assertions de vérité terrain (Paris, Bordeaux, Toulouse, Marseille, Lyon, Puteaux) et compile les 34 905 communes du REI 2025 en :
   - `public/data/search-index.txt` (`< 330 Ko` gzip pour autocomplete `< 10 ms` sur 34 905 communes par nom, code postal ou INSEE)
   - `public/data/dept/[code].json` (101 shards légers par département)
   - `public/api/cfe-top-villes.json` (Open Data JSON CORS pour citations IA & journalistes)
2. **Pré-rendu statique Astro 5 (`~1 260` fichiers statiques) :**
   - Top 1 000 communes les plus peuplées (`/cfe/[slug]-[insee]/`)
   - 101 pages départements (`/departement/[code]-[slug]/`) avec maillage interne complet
   - 6 duels interactifs (`/comparatif/*`) avec switcher 3 axes (`Statut × Courrier × CA`)
   - 8 dossiers Data Style Stripe Press (`/analyses/*`) + `/feed.xml`, `/llms.txt`, `/llms-full.txt`
   - Widget embarquable gratuit (`/integrer/` + `/embed/` avec override CSP `frame-ancestors *`)
3. **Edge SSR Cloudflare Pages Functions (Wrangler 3 & 4 compatible, zéro `with { type: "json" }`) :**
   - `functions/cfe/[slug].js` : sert en `< 5 ms` les ~33 905 autres communes en HTML complet (`HTTP 200`, canonical, `FAQPage` JSON-LD, headers CSP, `Cache-Control: public, max-age=86400`, `301` canonique, `404` propre)
   - `functions/go/[provider].js` : allowlist stricte, `HTTP 302` avec SubID partenaire, `HTTP 404` strict sur tout slug inconnu ou domaine non vérifié
   - `functions/api/out.js` : beacon anonyme `POST -> HTTP 204` (`0` cookie, `0` PII)

## Commandes
```powershell
python scripts/fetch_rei_cfe.py      # Télécharge et valide le REI 2025 DGFiP
npm install
npm run verify                       # Vitest + astro check + build production
npx wrangler pages dev dist --port 8788
```

## Activation affiliation (non destructive)
```powershell
.\scripts\activate_affiliates.ps1 -LesTricoloresUrl "https://www.lestricolores.fr/?af=VOTRE_ID" -Push
```
Les partenaires non fournis affichent `[KEEP]` sans jamais être écrasés ; `-Disable <id>` désactive explicitement un partenaire.
