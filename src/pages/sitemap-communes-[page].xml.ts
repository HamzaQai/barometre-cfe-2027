import type { APIRoute, GetStaticPaths } from "astro";
import sitemapCommunes from "../data/sitemap-communes.json";
import nationalStats from "../data/national-stats.json";
import { SITE } from "../config/site";

const CHUNK_SIZE = 7000;
const pairs = sitemapCommunes as Array<[string, string]>;

export const getStaticPaths: GetStaticPaths = () => {
  const totalChunks = Math.ceil(pairs.length / CHUNK_SIZE);
  return Array.from({ length: totalChunks }, (_, idx) => ({
    params: { page: String(idx + 1) },
  }));
};

export const GET: APIRoute = ({ params }) => {
  const pageNum = Number.parseInt(params.page || "1", 10);
  const start = (pageNum - 1) * CHUNK_SIZE;
  const slice = pairs.slice(start, start + CHUNK_SIZE);
  const lastmod = nationalStats.generatedAt;

  const body = slice
    .map(
      ([slug, insee], idx) =>
        `  <url><loc>${SITE.url}/cfe/${slug}-${insee}/</loc><lastmod>${lastmod}</lastmod><priority>${
          start + idx < 1000 ? "0.8" : "0.6"
        }</priority></url>`,
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
