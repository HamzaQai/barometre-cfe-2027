import type { APIRoute } from "astro";
import { DUELS } from "../lib/duels";
import { ANALYSES } from "../data/analyses";
import nationalStats from "../data/national-stats.json";
import { SITE } from "../config/site";

export const GET: APIRoute = () => {
  const lastmod = nationalStats.generatedAt;
  const urls = [
    { loc: `${SITE.url}/`, priority: "1.0" },
    { loc: `${SITE.url}/departements/`, priority: "0.9" },
    { loc: `${SITE.url}/comparatif/`, priority: "0.9" },
    { loc: `${SITE.url}/analyses/`, priority: "0.9" },
    { loc: `${SITE.url}/kit-reduction-cfe/`, priority: "0.8" },
    { loc: `${SITE.url}/integrer/`, priority: "0.7" },
    { loc: `${SITE.url}/methodologie/`, priority: "0.7" },
    { loc: `${SITE.url}/mentions-legales/`, priority: "0.3" },
    { loc: `${SITE.url}/confidentialite/`, priority: "0.3" },
    ...DUELS.map((d) => ({ loc: `${SITE.url}/comparatif/${d.slug}/`, priority: "0.85" })),
    ...ANALYSES.map((a) => ({ loc: `${SITE.url}/analyses/${a.slug}/`, priority: "0.85" })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
