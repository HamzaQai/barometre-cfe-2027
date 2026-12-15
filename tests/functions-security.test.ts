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
    expect(res.location).toContain("af=site_33063");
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
