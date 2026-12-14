#!/usr/bin/env node
/**
 * ping-indexnow.mjs — Soumet les URLs stratégiques à IndexNow (Bing / Yandex / Seznam).
 * Usage : INDEXNOW_KEY=<votre_cle> node scripts/ping-indexnow.mjs
 */
const HOST = "barometre-cfe.com";
const KEY = process.env.INDEXNOW_KEY || "";

const URLS = [
  `https://${HOST}/`,
  `https://${HOST}/departements/`,
  `https://${HOST}/comparatif/`,
  `https://${HOST}/analyses/`,
  `https://${HOST}/integrer/`,
  `https://${HOST}/methodologie/`,
  `https://${HOST}/cfe/paris-75056/`,
  `https://${HOST}/cfe/bordeaux-33063/`,
  `https://${HOST}/cfe/toulouse-31555/`,
  `https://${HOST}/cfe/marseille-13055/`,
  `https://${HOST}/cfe/lyon-69123/`,
  `https://${HOST}/cfe/nantes-44109/`,
  `https://${HOST}/cfe/puteaux-92062/`,
  `https://${HOST}/comparatif/les-tricolores-vs-sedomicilier/`,
  `https://${HOST}/comparatif/domiciliation-paris-vs-domicile/`,
  `https://${HOST}/comparatif/sasu-vs-micro-entreprise-cfe/`,
];

if (!KEY) {
  console.log("[IndexNow] INDEXNOW_KEY non définie — mode dry-run.");
  console.log(`URLs prêtes (${URLS.length}) :`, URLS.join("\n"));
  process.exit(0);
}

const body = {
  host: HOST,
  key: KEY,
  keyLocation: `https://${HOST}/${KEY}.txt`,
  urlList: URLS,
};

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify(body),
});

console.log(`[IndexNow] HTTP ${res.status} (${URLS.length} URLs soumises)`);
if (!res.ok) {
  console.error(await res.text());
  process.exit(1);
}
