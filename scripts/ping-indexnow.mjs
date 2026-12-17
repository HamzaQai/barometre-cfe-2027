#!/usr/bin/env node
/**
 * ping-indexnow.mjs — Soumet les URLs stratégiques à IndexNow (Bing / Yandex / Seznam / ChatGPT Search).
 * Usage : node scripts/ping-indexnow.mjs [--all-analyses] [--best-effort] [--dry-run]
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const HOST = "barometre-cfe.com";
const ORIGIN = `https://${HOST}`;
const DEFAULT_KEY = "027f0faff8eb6819dd2329751c70ce6b";
const KEY = process.env.INDEXNOW_KEY || DEFAULT_KEY;
const KEY_FILE = path.join(ROOT, "public", `${KEY}.txt`);
const SITEMAP_CORE_FILE = path.join(ROOT, "dist", "sitemap-core.xml");

const STATIC_PRIORITY_URLS = [
  `${ORIGIN}/`,
  `${ORIGIN}/departements/`,
  `${ORIGIN}/comparatif/`,
  `${ORIGIN}/analyses/`,
  `${ORIGIN}/integrer/`,
  `${ORIGIN}/methodologie/`,
  `${ORIGIN}/cfe/paris-75056/`,
  `${ORIGIN}/cfe/bordeaux-33063/`,
  `${ORIGIN}/cfe/toulouse-31555/`,
  `${ORIGIN}/cfe/marseille-13055/`,
  `${ORIGIN}/cfe/lyon-69123/`,
  `${ORIGIN}/cfe/nantes-44109/`,
  `${ORIGIN}/cfe/puteaux-92062/`,
  `${ORIGIN}/cfe/saint-denis-93066/`,
  `${ORIGIN}/comparatif/les-tricolores-vs-sedomicilier/`,
  `${ORIGIN}/comparatif/domiciliation-paris-vs-domicile/`,
  `${ORIGIN}/comparatif/sasu-vs-micro-entreprise-cfe/`,
];

const argv = process.argv.slice(2);
const dryRun = argv.includes("--dry-run");
const bestEffort = argv.includes("--best-effort");
const allAnalyses = argv.includes("--all-analyses") || fs.existsSync(SITEMAP_CORE_FILE);

const urlSet = new Set(STATIC_PRIORITY_URLS);
if (allAnalyses && fs.existsSync(SITEMAP_CORE_FILE)) {
  const xml = fs.readFileSync(SITEMAP_CORE_FILE, "utf-8");
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    try {
      const u = new URL(m[1]);
      if (u.protocol === "https:" && u.hostname === HOST) {
        urlSet.add(u.toString());
      }
    } catch {
      // ignore malformed URL
    }
  }
}

const URLS = [...urlSet].slice(0, 100);

if (fs.existsSync(KEY_FILE)) {
  const diskKey = fs.readFileSync(KEY_FILE, "utf-8").trim();
  if (diskKey !== KEY) {
    throw new Error(`IndexNow key file mismatch in ${KEY_FILE}`);
  }
}

if (dryRun) {
  console.log(`[IndexNow] DRY-RUN (${URLS.length} URLs):`, URLS.join("\n"));
  process.exit(0);
}

const body = {
  host: HOST,
  key: KEY,
  keyLocation: `${ORIGIN}/${KEY}.txt`,
  urlList: URLS,
};

try {
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(body),
  });
  console.log(`[IndexNow] HTTP ${res.status} (${URLS.length} URLs soumises)`);
  if (!res.ok) {
    const txt = await res.text();
    console.error(txt);
    if (!bestEffort) process.exit(1);
  }
} catch (err) {
  console.error(`[IndexNow] Network error:`, err);
  if (!bestEffort) process.exit(1);
}
