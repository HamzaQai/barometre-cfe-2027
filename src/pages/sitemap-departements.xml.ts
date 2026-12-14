import type { APIRoute } from "astro";
import departements from "../data/departements.json";
import nationalStats from "../data/national-stats.json";
import { SITE } from "../config/site";

export const GET: APIRoute = () => {
  const lastmod = nationalStats.generatedAt;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${departements
  .map(
    (d) => `  <url>
    <loc>${SITE.url}/departement/${d.code}-${d.slug}/</loc>
    <lastmod>${lastmod}</lastmod>
    <priority>0.8</priority>
  </url>`,
  )
  .join("\n")}
</urlset>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
