export interface SearchEntry {
  insee: string;
  name: string;
  normName: string;
  cps: string[];
  dept: string;
  popTier: number;
}

export function normalizeQuery(input: string): string {
  return input
    .replace(/[œŒ]/g, "oe")
    .replace(/[æÆ]/g, "ae")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[-'’]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseSearchIndex(rawText: string): SearchEntry[] {
  const entries: SearchEntry[] = [];
  const lines = rawText.split("\n");
  let currentDept = "";
  let cpPrefix = "";

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (line.charCodeAt(0) === 64) {
      // '@'
      currentDept = line.slice(1);
      cpPrefix =
        currentDept.length === 2 && /^\d\d$/.test(currentDept)
          ? currentDept
          : currentDept === "2A" || currentDept === "2B"
            ? "20"
            : currentDept.slice(0, 2);
      continue;
    }

    const p1 = line.indexOf("|");
    if (p1 === -1) continue;
    const p2 = line.indexOf("|", p1 + 1);
    if (p2 === -1) continue;
    const p3 = line.indexOf("|", p2 + 1);
    if (p3 === -1) continue;

    const rawInsee = line.slice(0, p1);
    const insee = rawInsee.charCodeAt(0) === 61 ? rawInsee.slice(1) : currentDept + rawInsee;
    const name = line.slice(p1 + 1, p2);
    const rawCps = line.slice(p2 + 1, p3);
    const popTier = Number.parseInt(line.slice(p3 + 1), 10) || 0;

    const cps: string[] = [];
    if (rawCps) {
      const parts = rawCps.split(",");
      for (let j = 0; j < parts.length; j++) {
        const part = parts[j];
        if (!part) continue;
        cps.push(part.charCodeAt(0) === 61 ? part.slice(1) : cpPrefix + part);
      }
    }

    entries.push({
      insee,
      name,
      normName: normalizeQuery(name),
      cps,
      dept: currentDept,
      popTier,
    });
  }

  return entries;
}

export function searchCommunes(entries: SearchEntry[], rawQuery: string, limit = 8): SearchEntry[] {
  const q = normalizeQuery(rawQuery);
  if (!q) return [];

  const isNumeric = /^\d+$/.test(q);
  const scored: Array<{ entry: SearchEntry; score: number }> = [];

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    let score = 0;

    if (isNumeric) {
      if (e.insee === q) {
        score = 1000 + e.popTier;
      } else if (e.cps.some((cp) => cp === q)) {
        score = 900 + e.popTier * 5;
      } else if (e.cps.some((cp) => cp.startsWith(q))) {
        score = 700 + e.popTier * 5;
      } else if (e.insee.startsWith(q)) {
        score = 500 + e.popTier * 3;
      }
    } else {
      if (e.normName === q) {
        score = 1000 + e.popTier * 10;
      } else if (e.normName.startsWith(q)) {
        score = 800 + e.popTier * 12 - Math.min(40, e.normName.length);
      } else if (e.normName.includes(` ${q}`)) {
        score = 600 + e.popTier * 10;
      } else if (q.length >= 3 && e.normName.includes(q)) {
        score = 400 + e.popTier * 8;
      }
    }

    if (score > 0) {
      scored.push({ entry: e, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name, "fr"));
  return scored.slice(0, limit).map((x) => x.entry);
}
