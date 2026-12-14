export const SITE = {
  name: "Baromètre CFE",
  fullName: "Baromètre CFE & Domiciliation (35 000 Communes)",
  domain: "barometre-cfe.com",
  url: "https://barometre-cfe.com",
  tagline: "Simulateur officiel CFE 2025–2026 & arbitrage domiciliation Paris",
  description:
    "Calculez votre Cotisation Foncière des Entreprises (CFE) sur les 34 905 communes françaises (REI 2025 DGFiP) et comparez honnêtement l'économie nette d'une domiciliation à Paris.",
  locale: "fr_FR",
  contactEmail: "contact@barometre-cfe.com",
  publisher: {
    legalName: "Hamza Qaissi",
    status: "Entrepreneur Individuel — nom commercial IntelliaCore",
    siren: "943 851 030",
    city: "Puteaux (92800), France",
    vatNotice: "TVA non applicable — art. 293 B du CGI",
  },
  host: {
    name: "Cloudflare, Inc.",
    address: "101 Townsend St, San Francisco, CA 94107, États-Unis",
    website: "https://www.cloudflare.com",
  },
  dataSource: {
    label: "DGFiP — REI 2025 (Licence Ouverte 2.0 Etalab)",
    datasetUrl: "https://www.data.gouv.fr/fr/datasets/6aa94b9e5ddd8c00a2b4ab15/",
    reiOfficialUrl: "https://www.data.gouv.fr/fr/datasets/6657c57abbefc8869c7c6364/",
    millesime: 2025,
    inseeNonDiffusionUrl: "https://statut-diffusion-siret.insee.fr/",
  },
} as const;
