import affiliatesConfig from "../../config/affiliates.json";

const SAFE_SLUG_RE = /^[a-z0-9-]{2,48}$/;
const SAFE_INSEE_RE = /^(?:[0-9]{5}|2[AB][0-9]{3})$/i;
const SAFE_PARAM_RE = /^[a-z0-9_-]{2,24}$/i;
const BOT_UA_RE = /bot|crawl|spider|slurp|bingpreview|headlesschrome|playwright|puppeteer|lighthouse|curl|wget|python-requests|httpx|aiohttp|go-http-client|facebookexternalhit|twitterbot|linkedinbot|slackbot|discordbot|whatsapp|telegrambot|uptimerobot|ahrefs|semrush|mj12|bytespider/i;

export function isBotOrQaRequest(request, urlObj) {
  if (!request) return false;
  const method = String(request.method || "GET").toUpperCase();
  if (method === "HEAD") return true;
  if (urlObj?.searchParams?.get("qa") === "1") return true;
  const ua = request.headers?.get?.("user-agent") || "";
  if (!ua) return false;
  return BOT_UA_RE.test(ua);
}

// Closed taxonomy of legitimate placements emitted by Baromètre CFE (prevents PII leakage into SubIDs)
const ALLOWED_PLACEMENTS = new Set([
  "site",
  "home",
  "home_hero",
  "home_hero_legal",
  "home_hero_bank",
  "home_grid",
  "simulator_home",
  "simulator_home_legal",
  "simulator_home_bank",
  "commune_ssr",
  "embed_widget",
  "duel_les-tricolores-vs-sedomicilier",
  "duel_sedomicilier-vs-kandbaz",
  "duel_les-tricolores-vs-kandbaz",
  "duel_domiciliation-paris-vs-domicile",
  "duel_sasu-vs-micro-entreprise-cfe",
  "duel_legalplace-vs-legalstart-transfert-siege",
]);

const COMMUNE_PLACEMENT_RE = /^commune_(?:[0-9]{5}|2[AB][0-9]{3})(?:_(?:legal|bank))?$/i;

export function sanitizePlacement(rawPlacement) {
  const clean = String(rawPlacement || "").trim();
  if (ALLOWED_PLACEMENTS.has(clean) || COMMUNE_PLACEMENT_RE.test(clean)) {
    return clean;
  }
  return "site";
}

export function isAllowedDestinationHost(hostname, entry, config = affiliatesConfig) {
  const host = String(hostname || "").toLowerCase().trim();
  if (!host || host.includes("..") || !/^[a-z0-9.-]+$/.test(host)) {
    return false;
  }

  const partnerHosts = Array.isArray(entry?.allowed_hosts)
    ? entry.allowed_hosts.map((h) => String(h).toLowerCase().trim())
    : [];
  for (const allowed of partnerHosts) {
    if (!allowed) continue;
    if (host === allowed || host.endsWith(`.${allowed}`)) {
      return true;
    }
  }

  const suffixes = Array.isArray(config?.allowed_host_suffixes)
    ? config.allowed_host_suffixes
    : [];
  for (const rawSuffix of suffixes) {
    const suffix = String(rawSuffix || "").toLowerCase().trim();
    if (!suffix.startsWith(".")) continue;
    if (host.endsWith(suffix) && host.length > suffix.length) {
      return true;
    }
  }

  return false;
}

export function resolveSubIdParam(hostname, configuredParam) {
  const host = String(hostname || "").toLowerCase();
  if (host === "awin1.com" || host.endsWith(".awin1.com")) return "clickref";
  if (host.endsWith(".sjv.io") || host.endsWith(".pxf.io") || host.endsWith(".impact.com")) {
    return "subId1";
  }
  if (host.endsWith(".prf.hn")) return "pubref";
  const clean = typeof configuredParam === "string" ? configuredParam.trim() : "";
  return SAFE_PARAM_RE.test(clean) ? clean : "utm_campaign";
}

export function resolveProviderRedirect(providerSlug, urlObj, config = affiliatesConfig, options = {}) {
  const slug = String(providerSlug || "").toLowerCase().trim();
  if (!SAFE_SLUG_RE.test(slug)) {
    return { status: 404, location: null, isAffiliate: false };
  }

  if (!config?.providers || !Object.hasOwn(config.providers, slug)) {
    return { status: 404, location: null, isAffiliate: false };
  }

  const entry = config.providers[slug];
  if (!entry) {
    return { status: 404, location: null, isAffiliate: false };
  }

  const isAffiliate =
    !options.forceDirect &&
    entry.is_affiliate === true &&
    typeof entry.affiliate_url === "string" &&
    entry.affiliate_url.trim().length > 0;

  const rawTarget = isAffiliate ? entry.affiliate_url.trim() : String(entry.direct_url || "").trim();
  let targetUrl;
  try {
    targetUrl = new URL(rawTarget);
  } catch {
    return { status: 404, location: null, isAffiliate: false };
  }

  if (targetUrl.protocol !== "https:") {
    return { status: 404, location: null, isAffiliate: false };
  }

  if (!isAllowedDestinationHost(targetUrl.hostname, entry, config)) {
    return { status: 404, location: null, isAffiliate: false };
  }

  const placement = sanitizePlacement(urlObj?.searchParams?.get("p"));
  const rawInsee = (urlObj?.searchParams?.get("insee") || "").toUpperCase();
  const insee = SAFE_INSEE_RE.test(rawInsee) ? rawInsee : "";

  if (isAffiliate) {
    const paramName = resolveSubIdParam(targetUrl.hostname, entry.subid_param);
    const subIdVal = insee ? `${placement}_${insee}` : placement;
    const isAffilae =
      targetUrl.hostname === "affilae.com" || targetUrl.hostname.endsWith(".affilae.com");
    const lpRaw = targetUrl.searchParams.get("lp");

    if (isAffilae && lpRaw) {
      let lpUrl;
      try {
        lpUrl = new URL(lpRaw);
      } catch {
        return { status: 404, location: null, isAffiliate: false };
      }
      if (lpUrl.protocol !== "https:" || !isAllowedDestinationHost(lpUrl.hostname, entry, config)) {
        return { status: 404, location: null, isAffiliate: false };
      }
      lpUrl.searchParams.set("utm_content", subIdVal);
      targetUrl.searchParams.set("lp", lpUrl.toString());
    } else if (!targetUrl.searchParams.has(paramName)) {
      targetUrl.searchParams.set(paramName, subIdVal);
    }
  }

  return {
    status: 302,
    location: targetUrl.toString(),
    isAffiliate,
    provider: slug,
    placement,
    insee,
  };
}

export async function onRequestGet(context) {
  const slug = context.params?.provider;
  const reqUrl = new URL(context.request.url);
  const botOrQa = isBotOrQaRequest(context.request, reqUrl);
  const result = resolveProviderRedirect(slug, reqUrl, affiliatesConfig, { forceDirect: botOrQa });

  if (result.status !== 302 || !result.location) {
    return new Response("Partenaire introuvable", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  const headers = {
    Location: result.location,
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer-when-downgrade",
    "X-Robots-Tag": "noindex, nofollow",
  };
  if (botOrQa) {
    headers["X-Click-Filtered"] = "bot-or-qa";
  }

  return new Response(null, {
    status: 302,
    headers,
  });
}

export const onRequestHead = onRequestGet;
