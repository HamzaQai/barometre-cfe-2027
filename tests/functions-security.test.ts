import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  isAllowedDestinationHost,
  onRequestGet as goGet,
  resolveProviderRedirect,
} from "../functions/go/[provider].js";
import { onRequestGet as outGet, onRequestPost as outPost } from "../functions/api/out.js";
import {
  onRequestGet as cfeGet,
  parseCommuneSlug,
} from "../functions/cfe/[slug].js";
import affiliatesConfig from "../config/affiliates.json";

describe("Security: /go/[provider] Strict Allowlist & 404", () => {
  it("returns strict 404 on unknown provider slugs, prototype keys, and traversal attempts", async () => {
    for (const badSlug of ["unknown", "evil-redirect", "../etc/passwd", "google", "", "toString", "constructor", "__proto__"]) {
      const resp = await goGet({
        params: { provider: badSlug },
        request: new Request(`https://barometre-cfe.com/go/${encodeURIComponent(badSlug)}`),
      });
      expect(resp.status).toBe(404);
      expect(resp.headers.get("X-Robots-Tag")).toContain("noindex");
    }
  });

  it("strips arbitrary or PII-like placement tokens to 'site' in /go SubIDs", () => {
    const customCfg = structuredClone(affiliatesConfig);
    customCfg.providers["les-tricolores"].is_affiliate = true;
    customCfg.providers["les-tricolores"].affiliate_url = "https://www.lestricolores.fr/?ref=baro";
    const res = resolveProviderRedirect(
      "les-tricolores",
      new URL("https://barometre-cfe.com/go/les-tricolores?p=0612345678&insee=33063"),
      customCfg,
    );
    expect(res.status).toBe(302);
    expect(res.placement).toBe("site");
    expect(res.location).not.toContain("0612345678");
    expect(res.location).toContain("af=site_33063");
  });

  it("redirects known non-affiliated provider directly to verified HTTPS official URL", async () => {
    const resp = await goGet({
      params: { provider: "les-tricolores" },
      request: new Request("https://barometre-cfe.com/go/les-tricolores?p=home&insee=33063"),
    });
    expect(resp.status).toBe(302);
    expect(resp.headers.get("Location")).toBe(
      "https://www.lestricolores.fr/domiciliation-entreprise-paris",
    );
  });

  it("injects SubID when is_affiliate is true on allowlisted host", () => {
    const customCfg = structuredClone(affiliatesConfig);
    customCfg.providers["les-tricolores"].is_affiliate = true;
    customCfg.providers["les-tricolores"].affiliate_url = "https://www.lestricolores.fr/?ref=baro";

    const res = resolveProviderRedirect(
      "les-tricolores",
      new URL("https://barometre-cfe.com/go/les-tricolores?p=home_hero&insee=33063"),
      customCfg,
    );
    expect(res.status).toBe(302);
    expect(res.location).toContain("af=home_hero_33063");
  });

  it("blocks open-redirect, non-HTTPS, and subdomain spoofing attacks", () => {
    const entry = affiliatesConfig.providers["les-tricolores"];
    expect(isAllowedDestinationHost("www.lestricolores.fr", entry, affiliatesConfig)).toBe(true);
    expect(isAllowedDestinationHost("track.awin1.com", entry, affiliatesConfig)).toBe(true);
    expect(isAllowedDestinationHost("evil-lestricolores.fr", entry, affiliatesConfig)).toBe(false);
    expect(isAllowedDestinationHost("evil.com", entry, affiliatesConfig)).toBe(false);
    expect(isAllowedDestinationHost("awin1.com", entry, affiliatesConfig)).toBe(false);

    const poisonedCfg = structuredClone(affiliatesConfig);
    poisonedCfg.providers["les-tricolores"].is_affiliate = true;
    poisonedCfg.providers["les-tricolores"].affiliate_url = "https://evil.example/steal";
    const blocked = resolveProviderRedirect(
      "les-tricolores",
      new URL("https://barometre-cfe.com/go/les-tricolores"),
      poisonedCfg,
    );
    expect(blocked.status).toBe(404);

    poisonedCfg.providers["les-tricolores"].affiliate_url = "http://www.lestricolores.fr/";
    const blockedHttp = resolveProviderRedirect(
      "les-tricolores",
      new URL("https://barometre-cfe.com/go/les-tricolores"),
      poisonedCfg,
    );
    expect(blockedHttp.status).toBe(404);
  });
});

describe("Zero-Cookie Outbound Beacon /api/out", () => {
  it("returns 204 No Content on POST with zero Set-Cookie", async () => {
    const req = new Request("https://barometre-cfe.com/api/out", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: "sedomicilier", placement: "home_hero", insee: "33063" }),
    });
    const resp = await outPost({ request: req, env: {} });
    expect(resp.status).toBe(204);
    expect(resp.headers.get("Set-Cookie")).toBeNull();
  });

  it("returns 404 on unknown or prototype provider in POST /api/out", async () => {
    for (const bad of ["unknown-vendor", "constructor", "__proto__"]) {
      const req = new Request("https://barometre-cfe.com/api/out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: bad, placement: "home_hero", insee: "33063" }),
      });
      const resp = await outPost({ request: req, env: {} });
      expect(resp.status).toBe(404);
    }
  });

  it("returns 405 on GET /api/out", async () => {
    const resp = await outGet();
    expect(resp.status).toBe(405);
  });
});

describe("Edge SSR /cfe/[slug] for 34,000 Rural Communes", () => {
  const shard01Path = path.resolve(process.cwd(), "public/data/dept/01.json");
  const shard01 = JSON.parse(fs.readFileSync(shard01Path, "utf-8"));

  it("parses valid mainland, Corsica, and DOM-TOM slugs and rejects invalid ones", () => {
    expect(parseCommuneSlug("l-abergement-clemenciat-01001")).toEqual({
      slugPart: "l-abergement-clemenciat",
      insee: "01001",
      dept: "01",
    });
    expect(parseCommuneSlug("ajaccio-2a004")).toEqual({
      slugPart: "ajaccio",
      insee: "2A004",
      dept: "2A",
    });
    expect(parseCommuneSlug("saint-denis-97411")).toEqual({
      slugPart: "saint-denis",
      insee: "97411",
      dept: "974",
    });
    expect(parseCommuneSlug("not-a-valid-slug")).toBeNull();
  });

  it("renders full HTML 200 with canonical, JSON-LD and Cache-Control for rural commune 01001", async () => {
    const resp = await cfeGet({
      params: { slug: "l-abergement-clemenciat-01001" },
      request: new Request("https://barometre-cfe.com/cfe/l-abergement-clemenciat-01001/"),
      next: async () => new Response("Not Found", { status: 404 }),
      env: {
        ASSETS: {
          fetch: async () =>
            new Response(JSON.stringify(shard01), {
              status: 200,
              headers: { "Content-Type": "application/json" },
            }),
        },
      },
    });

    expect(resp.status).toBe(200);
    expect(resp.headers.get("Cache-Control")).toContain("max-age=86400");
    expect(resp.headers.get("Content-Security-Policy")).toContain("script-src 'self'");
    expect(resp.headers.get("X-Frame-Options")).toBe("DENY");
    const html = await resp.text();
    expect(html).toContain('<link rel="canonical" href="https://barometre-cfe.com/cfe/l-abergement-clemenciat-01001/" />');
    expect(html).toContain("FAQPage");
    expect(html).toContain("L&#39;Abergement-Clémenciat");
    expect(html).not.toContain("NaN");
  });

  it("returns 301 when trailing slash is missing and 503 on upstream shard 500 error", async () => {
    const noSlashResp = await cfeGet({
      params: { slug: "l-abergement-clemenciat-01001" },
      request: new Request("https://barometre-cfe.com/cfe/l-abergement-clemenciat-01001"),
      next: async () => new Response("Not Found", { status: 404 }),
      env: {
        ASSETS: {
          fetch: async () => new Response(JSON.stringify(shard01), { status: 200 }),
        },
      },
    });
    expect(noSlashResp.status).toBe(301);
    expect(noSlashResp.headers.get("Location")).toBe(
      "https://barometre-cfe.com/cfe/l-abergement-clemenciat-01001/",
    );

    const errResp = await cfeGet({
      params: { slug: "l-abergement-clemenciat-01001" },
      request: new Request("https://barometre-cfe.com/cfe/l-abergement-clemenciat-01001/"),
      next: async () => new Response("Not Found", { status: 404 }),
      env: {
        ASSETS: {
          fetch: async () => new Response("Internal Error", { status: 500 }),
        },
      },
    });
    expect(errResp.status).toBe(503);
    expect(errResp.headers.get("Cache-Control")).toBe("no-store");
  });

  it("returns 301 redirect if slug prefix mismatches canonical commune name", async () => {
    const resp = await cfeGet({
      params: { slug: "mauvais-nom-01001" },
      request: new Request("https://barometre-cfe.com/cfe/mauvais-nom-01001/"),
      next: async () => new Response("Not Found", { status: 404 }),
      env: {
        ASSETS: {
          fetch: async () => new Response(JSON.stringify(shard01), { status: 200 }),
        },
      },
    });
    expect(resp.status).toBe(301);
    expect(resp.headers.get("Location")).toBe(
      "https://barometre-cfe.com/cfe/l-abergement-clemenciat-01001/",
    );
  });

  it("returns strict 404 for nonexistent INSEE code", async () => {
    const resp = await cfeGet({
      params: { slug: "ville-imaginaire-01999" },
      request: new Request("https://barometre-cfe.com/cfe/ville-imaginaire-01999/"),
      next: async () => new Response("Not Found", { status: 404 }),
      env: {
        ASSETS: {
          fetch: async () => new Response(JSON.stringify(shard01), { status: 200 }),
        },
      },
    });
    expect(resp.status).toBe(404);
  });

  it("has zero Wrangler-3-incompatible `with { type: \"json\" }` syntax in functions/", () => {
    const fnFiles = [
      "functions/go/[provider].js",
      "functions/api/out.js",
      "functions/cfe/[slug].js",
    ];
    for (const rel of fnFiles) {
      const content = fs.readFileSync(path.resolve(process.cwd(), rel), "utf-8");
      expect(content).not.toMatch(/with\s*\{\s*type\s*:\s*['"]json['"]\s*\}/);
      expect(content).not.toMatch(/assert\s*\{\s*type\s*:\s*['"]json['"]\s*\}/);
    }
  });
});
