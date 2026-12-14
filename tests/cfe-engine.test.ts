import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { describe, expect, it } from "vitest";
import topCommunes from "../src/data/top-communes.json";
import {
  PARIS_REF,
  buildMarkdownSummary,
  computeCfeAmountExact,
  computeCommuneCfe,
  evaluateSimulation,
  type CommuneRecord,
} from "../src/lib/cfeEngine";
import { parseSearchIndex, searchCommunes } from "../src/lib/searchIndex";
import { DUELS, type DuelCaTier } from "../src/lib/duels";

const communesMap = new Map((topCommunes as CommuneRecord[]).map((c) => [c.code_insee, c]));

describe("REI 2025 DGFiP Ground Truth Assertions", () => {
  it("matches Paris (75056) exact rates & 6 bases", () => {
    const paris = communesMap.get("75056")!;
    expect(paris).toBeDefined();
    expect(paris.taux).toBe(16.52);
    expect(paris.bases).toEqual([416, 416, 416, 2432, 2432, 2432]);
    const t3 = computeCommuneCfe(paris, "t3", "full");
    expect(t3.cfeHorsFrais).toBe(69);
    const t4 = computeCommuneCfe(paris, "t4", "full");
    expect(t4.cfeHorsFrais).toBe(402);
  });

  it("matches Bordeaux (33063), Toulouse (31555), Marseille (13055), Lyon (69123), Puteaux (92062)", () => {
    const cases: Array<[string, number, number, number, number]> = [
      ["33063", 35.06, 2353, 825, 825],
      ["31555", 36.58, 1906, 697, 697],
      ["13055", 33.03, 2068, 683, 683],
      ["69123", 30.34, 2123, 644, 644],
      ["92062", 20.54, 2281, 468, 469],
    ];
    for (const [insee, taux, baseT3, minCfe, maxCfe] of cases) {
      const c = communesMap.get(insee)!;
      expect(c, `Missing ${insee}`).toBeDefined();
      expect(c.taux).toBe(taux);
      expect(c.bases?.[2]).toBe(baseT3);
      const calc = computeCommuneCfe(c, "t3", "full");
      expect(calc.cfeHorsFrais).toBeGreaterThanOrEqual(minCfe);
      expect(calc.cfeHorsFrais).toBeLessThanOrEqual(maxCfe);
    }
  });
});

describe("CFE Fiscal Engine (Art. 1647 D, 1478 CGI & BOFiP)", () => {
  const bordeaux = communesMap.get("33063")!;

  it("applies Year 1 total exemption (0 EUR)", () => {
    const res = evaluateSimulation(bordeaux, { activityYear: "year1", statut: "sasu", caBracket: "t3" });
    expect(res.communeCfe.cfeHorsFrais).toBe(0);
    expect(res.parisCfe.cfeHorsFrais).toBe(0);
    expect(res.verdictCategory).toBe("exempt_zero_cfe");
  });

  it("applies Year 2 -50% reduction on minimum base", () => {
    const y2 = computeCommuneCfe(bordeaux, "t3", "year2");
    expect(y2.year2ReductionApplied).toBe(true);
    expect(y2.baseMinimumEffective).toBe(Math.round(2353 * 0.5));
    expect(y2.cfeHorsFrais).toBe(Math.round((1177 * 35.06) / 100));
  });

  it("applies permanent exemption when CA <= 5 000 EUR (t0)", () => {
    const res = evaluateSimulation(bordeaux, { caBracket: "t0", statut: "sasu" });
    expect(res.communeCfe.cfeHorsFrais).toBe(0);
    expect(res.verdictCategory).toBe("exempt_zero_cfe");
  });

  it("Cas A: SASU in Bordeaux T3 produces exact positive net gain and deductible note", () => {
    const res = evaluateSimulation(bordeaux, { statut: "sasu", caBracket: "t3", mailOption: "scan" });
    expect(res.verdictCategory).toBe("societe_net_gain");
    expect(res.grossCfeSavings).toBe(825 - 69); // 756 €
    expect(res.bestProvider.provider.id).toBe("sedomicilier");
    expect(res.bestProvider.annualHt).toBe(192);
    expect(res.bestProvider.netAnnualGain).toBe(825 - (69 + 192)); // +564 €
    expect(res.deductibleChargeNote).toBe(true);

    // Switching to scan + reexpedition makes Les Tricolores #1
    const resReexp = evaluateSimulation(bordeaux, {
      statut: "sasu",
      caBracket: "t3",
      mailOption: "reexpedition",
    });
    expect(resReexp.bestProvider.provider.id).toBe("les-tricolores");
    expect(resReexp.bestProvider.netAnnualGain).toBe(825 - (69 + 238)); // +518 €
  });

  it("Cas B: Micro-entreprise at domicile triggers honest BOFiP caution + free INSEE tip", () => {
    const res = evaluateSimulation(bordeaux, {
      statut: "micro",
      microWorkMode: "domicile",
      caBracket: "t3",
    });
    expect(res.verdictCategory).toBe("micro_domicile_caution");
    expect(res.showInseeFreeTip).toBe(true);
    expect(res.legalNote).toContain("statut-diffusion-siret.insee.fr");
    expect(res.subheadline).toContain("BOI-IF-CFE-20-20-40-10");
  });

  it("Cas B2: Micro-entreprise itinerant produces nuanced verdict", () => {
    const res = evaluateSimulation(bordeaux, {
      statut: "micro",
      microWorkMode: "itinerant",
      caBracket: "t3",
    });
    expect(res.verdictCategory).toBe("micro_itinerant_nuance");
    expect(res.showInseeFreeTip).toBe(true);
  });

  it("Cas C: Paris or low-CFE commune switches honestly to privacy & prestige without fake savings", () => {
    const res = evaluateSimulation(PARIS_REF, { statut: "sasu", caBracket: "t3" });
    expect(res.verdictCategory).toBe("privacy_and_prestige");
    expect(res.grossCfeSavings).toBe(0);
  });

  it("handles base_non_diffusee communes honestly without inventing bases", () => {
    const incompleteCommune: CommuneRecord = {
      code_insee: "01033",
      commune: "Valserhône",
      slug: "valserhone",
      dept: "01",
      cps: ["01200"],
      pop: 16500,
      epci: "CC Terre Valserhône",
      regime: "FPU",
      taux: 26.5,
      bases: null,
      etat: "base_non_diffusee",
      cfe_t3: null,
    };
    const res = evaluateSimulation(incompleteCommune);
    expect(res.verdictCategory).toBe("incomplete_data");
    expect(res.communeCfe.cfeHorsFrais).toBeNull();
  });

  it("avoids IEEE-754 float drift on half-euro boundaries (e.g. 5000 * 25.83% = 1292) and computes 3% Art. 1641 CGI fees", () => {
    expect(computeCfeAmountExact(5000, 25.83)).toBe(1292);
    expect(computeCfeAmountExact(416, 16.52)).toBe(69);
    expect(computeCfeAmountExact(2353, 35.06)).toBe(825);
    const bdx = computeCommuneCfe(communesMap.get("33063")!, "t3", "full");
    expect(bdx.fraisGestionDgfip).toBe(25); // 3% of 825 = 24.75 -> 25 EUR (Art. 1641 CGI)
  });

  it("builds valid Markdown export summary without NaN", () => {
    const res = evaluateSimulation(bordeaux);
    const md = buildMarkdownSummary(res);
    expect(md).toContain("Bordeaux");
    expect(md).toContain("33063");
    expect(md).not.toContain("NaN");
  });
});

describe("35,000 Communes Compact Search Index", () => {
  const indexPath = path.resolve(process.cwd(), "public/data/search-index.txt");
  const raw = fs.readFileSync(indexPath, "utf-8");

  it("stays strictly below 350 KB gzipped and parses all ~34,905 communes fast", () => {
    const gz = zlib.gzipSync(Buffer.from(raw, "utf-8"), { level: 9 });
    expect(gz.length).toBeLessThan(350_000);

    const t0 = performance.now();
    const entries = parseSearchIndex(raw);
    const parseMs = performance.now() - t0;
    expect(entries.length).toBeGreaterThanOrEqual(34_000);
    expect(parseMs).toBeLessThan(250);

    // Search by city name, postal code, rural name, and INSEE code
    expect(searchCommunes(entries, "bordeaux")[0]?.insee).toBe("33063");
    expect(searchCommunes(entries, "92800")[0]?.insee).toBe("92062");
    expect(searchCommunes(entries, "75056")[0]?.insee).toBe("75056");
    expect(searchCommunes(entries, "abergement clemenciat")[0]?.insee).toBe("01001");
  });
});

describe("All 6 Duels × 12 Combinations (72 Scenarios)", () => {
  const statuts = ["sasu", "micro"] as const;
  const mails = ["scan", "reexpedition"] as const;
  const cas: DuelCaTier[] = ["lt32k", "t3", "gt100k"];

  it("evaluates every combination with valid winner, numeric costs and zero NaN", () => {
    expect(DUELS.length).toBe(6);
    for (const duel of DUELS) {
      for (const statut of statuts) {
        for (const mail of mails) {
          for (const ca of cas) {
            const res = duel.evaluate({ statut, mail, ca });
            expect(["left", "right"]).toContain(res.winnerSide);
            expect(Number.isFinite(res.deltaEurPerYear)).toBe(true);
            expect(Number.isFinite(res.left.annualCostEur)).toBe(true);
            expect(Number.isFinite(res.right.annualCostEur)).toBe(true);
            expect(res.verdictHeadline).not.toContain("NaN");
            expect(res.left.ctaLabel.length).toBeGreaterThan(5);
            expect(res.right.ctaLabel.length).toBeGreaterThan(5);
          }
        }
      }
    }
  });

  it("dynamically flips winner on les-tricolores-vs-sedomicilier between Scan and Scan+Reexpedition", () => {
    const duel = DUELS.find((d) => d.slug === "les-tricolores-vs-sedomicilier")!;
    const scanRes = duel.evaluate({ statut: "sasu", mail: "scan", ca: "t3" });
    const reexpRes = duel.evaluate({ statut: "sasu", mail: "reexpedition", ca: "t3" });
    expect(scanRes.winnerSide).toBe("right"); // SeDomicilier wins on scan only
    expect(reexpRes.winnerSide).toBe("left"); // Les Tricolores wins on scan + reexpedition
    expect(scanRes.left.ctaLabel).not.toBe(reexpRes.left.ctaLabel);
  });
});
