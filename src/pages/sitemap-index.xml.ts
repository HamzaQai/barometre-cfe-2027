import type { APIRoute } from "astro";
import sitemapCommunes from "../data/sitemap-communes.json";
import nationalStats from "../data/national-stats.json";
import { SITE } from "../config/site";

export const CHUNK_SIZE = 7000;

export const GET: APIRoute = () => {
  const totalChunks = Math.ceil((sitemapCommunes as Array<[string, string]>).length / CHUNK_SIZE);
  const lastmod = nationalStats.generatedAt;

  const sitemaps = [
    `${SITE.url}/sitemap-core.xml`,
    `${SITE.url}/sitemap-departements.xml`,
    ...Array.from({ length: totalChunks }, (_, idx) => `${SITE.url}/sitemap-communes-${idx + 1}.xml`),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemaps
  .map(
    (loc) => `  <sitemap>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
  </sitemap>`,
  )
  .join("\n")}
</sitemapindex>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
