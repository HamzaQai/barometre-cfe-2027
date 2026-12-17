import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  isAllowedDestinationHost,
  onRequestGet as goGet,
  resolveProviderRedirect,
} from "../functions/go/[provider].js";
import { onRequestGet as outGet, onRequestPost as outPost } from "../functions/api/out.js";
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
    expect(res.location).toContain("utm_content=site_33063");
  });

  it("redirects known non-affiliated provider directly to verified HTTPS official URL", async () => {
    const nonAffCfg = structuredClone(affiliatesConfig);
    nonAffCfg.providers["les-tricolores"].is_affiliate = false;
    nonAffCfg.providers["les-tricolores"].affiliate_url = "";
    const directRes = resolveProviderRedirect(
      "les-tricolores",
      new URL("https://barometre-cfe.com/go/les-tricolores?p=home&insee=33063"),
      nonAffCfg,
    );
    expect(directRes.status).toBe(302);
    expect(directRes.location).toBe("https://www.lestricolores.fr/domiciliation-entreprise-paris");

    const nonAff = Object.values(affiliatesConfig.providers).find((p) => !p.is_affiliate);
    if (nonAff) {
      const resp = await goGet({
        params: { provider: nonAff.id },
        request: new Request(`https://barometre-cfe.com/go/${nonAff.id}?p=home&insee=33063`),
      });
      expect(resp.status).toBe(302);
      expect(resp.headers.get("Location")).toBe(nonAff.direct_url);
    }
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
    expect(res.location).toContain("utm_content=home_hero_33063");
  });

  it("uses clickref (never awc) for Awin URLs and propagates utm_content inside Affilae lp=", () => {
    const customCfg = structuredClone(affiliatesConfig);
    customCfg.providers["sedomicilier"].is_affiliate = true;
    customCfg.providers["sedomicilier"].affiliate_url = "https://www.awin1.com/cread.php?awinmid=999&awinaffid=3189065";

    const awinRes = resolveProviderRedirect(
      "sedomicilier",
      new URL("https://barometre-cfe.com/go/sedomicilier?p=home_hero&insee=33063"),
      customCfg,
    );
    expect(awinRes.status).toBe(302);
    expect(awinRes.location).toContain("clickref=home_hero_33063");
    expect(awinRes.location).not.toContain("awc=");

    const affilaeRes = resolveProviderRedirect(
      "abby",
      new URL("https://barometre-cfe.com/go/abby?p=home_hero&insee=33063"),
      affiliatesConfig,
    );
    expect(affilaeRes.status).toBe(302);
    expect(affilaeRes.location).toContain("af=1265");
    expect(affilaeRes.location).toContain("utm_content%3Dhome_hero_33063");

    const legalplaceRes = resolveProviderRedirect(
      "legalplace-domiciliation",
      new URL("https://barometre-cfe.com/go/legalplace-domiciliation?p=home_hero&insee=33063"),
      affiliatesConfig,
    );
    expect(legalplaceRes.status).toBe(302);
    expect(legalplaceRes.location).toContain("utm_content=home_hero_33063");
    expect(legalplaceRes.location).toContain("utm_campaign=barometre-cfe");
  });

  it("blocks open-redirect, non-HTTPS, disallowed Affilae lp, and subdomain spoofing attacks", () => {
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

    poisonedCfg.providers["abby"].affiliate_url = "https://lb.affilae.com/r/?p=x&af=1265&lp=https%3A%2F%2Fevil.example%2Fphish";
    const blockedLp = resolveProviderRedirect(
      "abby",
      new URL("https://barometre-cfe.com/go/abby?p=home_hero"),
      poisonedCfg,
    );
    expect(blockedLp.status).toBe(404);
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

describe("Cloudflare Pages Functions Routing Guard (_routes.json)", () => {
  it("restricts Pages Functions strictly to /go/* and /api/out with zero /cfe/* Worker overhead", () => {
    const routesCfg = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), "public/_routes.json"), "utf-8"),
    );
    expect(routesCfg.version).toBe(1);
    expect(routesCfg.include).toEqual(["/go/*", "/api/out"]);
    expect(routesCfg.include).not.toContain("/cfe/*");
    expect(fs.existsSync(path.resolve(process.cwd(), "functions/cfe/[slug].js"))).toBe(false);
  });

  it("has zero Wrangler-3-incompatible `with { type: \"json\" }` syntax in functions/", () => {
    const fnFiles = [
      "functions/go/[provider].js",
      "functions/api/out.js",
    ];
    for (const rel of fnFiles) {
      const content = fs.readFileSync(path.resolve(process.cwd(), rel), "utf-8");
      expect(content).not.toMatch(/with\s*\{\s*type\s*:\s*['"]json['"]\s*\}/);
      expect(content).not.toMatch(/assert\s*\{\s*type\s*:\s*['"]json['"]\s*\}/);
    }
  });
});

describe("Anti-Bot & QA Click Bypass (/go/* & /api/out)", () => {
  it("strips affiliate tracking and marks X-Click-Filtered for bots, HeadlessChrome, HEAD, and ?qa=1", async () => {
    for (const [label, req] of [
      ["HeadlessChrome", new Request("https://barometre-cfe.com/go/les-tricolores?p=home_hero", { headers: { "User-Agent": "Mozilla/5.0 HeadlessChrome/131.0.0.0" } })],
      ["Googlebot", new Request("https://barometre-cfe.com/go/les-tricolores?p=home_hero", { headers: { "User-Agent": "Googlebot/2.1 (+http://www.google.com/bot.html)" } })],
      ["qa=1", new Request("https://barometre-cfe.com/go/les-tricolores?p=home_hero&qa=1", { headers: { "User-Agent": "Mozilla/5.0 Chrome/131.0.0.0" } })],
      ["HEAD", new Request("https://barometre-cfe.com/go/les-tricolores?p=home_hero", { method: "HEAD", headers: { "User-Agent": "Mozilla/5.0 Chrome/131.0.0.0" } })],
    ]) {
      const resp = await goGet({ params: { provider: "les-tricolores" }, request: req });
      expect(resp.status, String(label)).toBe(302);
      expect(resp.headers.get("X-Click-Filtered"), String(label)).toBe("bot-or-qa");
      expect(resp.headers.get("Location"), String(label)).toBe("https://www.lestricolores.fr/domiciliation-entreprise-paris");
      expect(resp.headers.get("Location"), String(label)).not.toContain("ae=427");
    }
  });

  it("keeps affiliate tracking for standard human browsers and skips CLICK_METRICS for bot /api/out", async () => {
    const humanResp = await goGet({
      params: { provider: "les-tricolores" },
      request: new Request("https://barometre-cfe.com/go/les-tricolores?p=home_hero", {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36" },
      }),
    });
    expect(humanResp.status).toBe(302);
    expect(humanResp.headers.get("X-Click-Filtered")).toBeNull();
    expect(humanResp.headers.get("Location")).toContain("ae=427");

    let metricsWrites = 0;
    const botOutResp = await outPost({
      request: new Request("https://barometre-cfe.com/api/out", {
        method: "POST",
        headers: { "Content-Type": "application/json", "User-Agent": "Playwright/1.49.0" },
        body: JSON.stringify({ provider: "les-tricolores", placement: "home_hero", insee: "33063" }),
      }),
      env: { CLICK_METRICS: { writeDataPoint: () => { metricsWrites++; } } },
    });
    expect(botOutResp.status).toBe(204);
    expect(botOutResp.headers.get("X-Click-Filtered")).toBe("bot-or-qa");
    expect(metricsWrites).toBe(0);
  });

  it("disallows /go/ and /api/out in robots.txt across AI crawlers", () => {
    const robots = fs.readFileSync(path.resolve(process.cwd(), "public/robots.txt"), "utf-8");
    expect(robots).toContain("Disallow: /go/");
    expect(robots).toContain("Disallow: /api/out");
  });
});
