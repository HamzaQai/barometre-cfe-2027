import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import affiliatesConfig from "../config/affiliates.json";

const DIST_DIR = path.resolve(process.cwd(), "dist");
const HAS_DIST = fs.existsSync(DIST_DIR);

function walkFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else {
      out.push(full);
    }
  }
  return out;
}

describe.skipIf(!HAS_DIST)("Production Build Integrity & Cloudflare Pages Limits (dist/)", () => {
  it("stays strictly below 6,000 static files (well under Cloudflare 20,000 limit)", () => {
    const files = walkFiles(DIST_DIR);
    expect(files.length).toBeGreaterThan(5100);
    expect(files.length).toBeLessThan(6000);
  });

  it("includes proper CSP, /embed frame-ancestors * override, and _routes.json Worker guard", () => {
    const headers = fs.readFileSync(path.join(DIST_DIR, "_headers"), "utf-8");
    expect(headers).toContain("font-src 'self' data:");
    expect(headers).toContain("/embed\n  ! X-Frame-Options");
    expect(headers).toContain("frame-ancestors *;");

    const routesJson = JSON.parse(fs.readFileSync(path.join(DIST_DIR, "_routes.json"), "utf-8"));
    expect(routesJson.version).toBe(1);
    expect(routesJson.include).toEqual(["/go/*", "/api/out"]);
  });

  it("generates sitemaps covering high-intent eligible communes (>= 20k hab), RSS, Open Data JSON, and llms.txt", () => {
    const smIndex = fs.readFileSync(path.join(DIST_DIR, "sitemap-index.xml"), "utf-8");
    expect(smIndex).toContain("sitemap-core.xml");
    expect(smIndex).toContain("sitemap-departements.xml");
    expect(smIndex).toContain("sitemap-communes-1.xml");
    expect(smIndex).not.toContain("sitemap-communes-2.xml");

    const xml = fs.readFileSync(path.join(DIST_DIR, "sitemap-communes-1.xml"), "utf-8");
    const totalCommuneUrls = (xml.match(/<url>/g) || []).length;
    const expectedCommunes = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), "src/data/sitemap-communes.json"), "utf-8"),
    );
    expect(totalCommuneUrls).toBe(expectedCommunes.length);
    expect(totalCommuneUrls).toBeGreaterThanOrEqual(450);
    expect(totalCommuneUrls).toBeLessThanOrEqual(550);

    expect(fs.existsSync(path.join(DIST_DIR, "feed.xml"))).toBe(true);
    expect(fs.existsSync(path.join(DIST_DIR, "llms.txt"))).toBe(true);
    expect(fs.existsSync(path.join(DIST_DIR, "llms-full.txt"))).toBe(true);
    expect(fs.existsSync(path.join(DIST_DIR, "robots.txt"))).toBe(true);

    const apiJson = JSON.parse(
      fs.readFileSync(path.join(DIST_DIR, "api/cfe-top-villes.json"), "utf-8"),
    );
    expect(apiJson.top_50_grandes_villes_par_cfe_t3.length).toBe(50);
  });

  it("enforces legal notices and zero sponsored attribute leak when affiliates are inactive", () => {
    const legalHtml = fs.readFileSync(path.join(DIST_DIR, "mentions-legales/index.html"), "utf-8");
    expect(legalHtml).toContain("Hamza Qaissi");
    expect(legalHtml).toContain("943 851 030");
    expect(legalHtml).toContain("Puteaux");
    expect(legalHtml).toContain("293 B");
    expect(legalHtml).toContain("contact@barometre-cfe.com");
    expect(legalHtml).toContain("Cloudflare");

    const anyActive = Object.values(affiliatesConfig.providers).some((p) => p.is_affiliate);
    if (!anyActive) {
      const homeHtml = fs.readFileSync(path.join(DIST_DIR, "index.html"), "utf-8");
      expect(homeHtml).not.toContain('rel="sponsored');
    }

    // Strict CSP check: zero inline executable <script> across key pages (only JSON-LD or external src=)
    for (const rel of [
      "index.html",
      "integrer/index.html",
      "embed/index.html",
      "comparatif/les-tricolores-vs-sedomicilier/index.html",
      "departements/index.html",
    ]) {
      const html = fs.readFileSync(path.join(DIST_DIR, rel), "utf-8");
      const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
      for (const [, attrs, body] of scripts) {
        const isJsonLd = /type=["']application\/ld\+json["']/i.test(attrs);
        const hasSrc = /\bsrc=/i.test(attrs);
        expect(isJsonLd || hasSrc || body.trim().length === 0, `Inline executable <script> found in ${rel}`).toBe(true);
      }
    }
  });
});
