import type { APIRoute } from "astro";
import { ANALYSES } from "../data/analyses";
import { SITE } from "../config/site";

function escXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export const GET: APIRoute = () => {
  const items = ANALYSES.map(
    (a) => `    <item>
      <title>${escXml(a.title)}</title>
      <link>${SITE.url}/analyses/${a.slug}/</link>
      <guid isPermaLink="true">${SITE.url}/analyses/${a.slug}/</guid>
      <pubDate>${new Date(`${a.publishedAt}T08:00:00Z`).toUTCString()}</pubDate>
      <description>${escXml(a.description)}</description>
      <category>${escXml(a.category)}</category>
    </item>`,
  ).join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escXml(SITE.fullName)} — Analyses</title>
    <link>${SITE.url}/analyses/</link>
    <atom:link href="${SITE.url}/feed.xml" rel="self" type="application/rss+xml" />
    <description>${escXml(SITE.description)}</description>
    <language>fr-fr</language>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
};
