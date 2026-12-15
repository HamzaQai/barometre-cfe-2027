import affiliatesConfig from "../../config/affiliates.json";
import { isBotOrQaRequest, sanitizePlacement } from "../go/[provider].js";

const SAFE_INSEE_RE = /^(?:[0-9]{5}|2[AB][0-9]{3})$/i;

export async function onRequestPost(context) {
  let payload = null;
  try {
    const contentType = context.request.headers.get("content-type") || "";
    if (contentType.includes("application/json") || contentType.includes("text/plain")) {
      const text = await context.request.text();
      if (text && text.length <= 1024) {
        payload = JSON.parse(text);
      }
    }
  } catch {
    return new Response("Bad Request", {
      status: 400,
      headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" },
    });
  }

  const provider = String(payload?.provider || "").toLowerCase().trim();
  if (!provider || !Object.hasOwn(affiliatesConfig.providers, provider)) {
    return new Response("Unknown provider", {
      status: 404,
      headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" },
    });
  }

  const placement = sanitizePlacement(payload?.placement);
  const rawInsee = String(payload?.insee || "").toUpperCase().trim();
  const insee = SAFE_INSEE_RE.test(rawInsee) ? rawInsee : "none";
  const reqUrl = new URL(context.request.url);
  const botOrQa = isBotOrQaRequest(context.request, reqUrl);

  // Zero cookie, zero IP, zero PII — aggregate anonymous counter only if Workers Analytics Engine is bound
  if (!botOrQa && context.env?.CLICK_METRICS?.writeDataPoint) {
    context.env.CLICK_METRICS.writeDataPoint({
      blobs: [provider, placement, insee],
      doubles: [1],
      indexes: [provider],
    });
  }

  const headers = {
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex, nofollow",
  };
  if (botOrQa) {
    headers["X-Click-Filtered"] = "bot-or-qa";
  }

  return new Response(null, {
    status: 204,
    headers,
  });
}

export async function onRequestGet() {
  return new Response("Method Not Allowed", {
    status: 405,
    headers: { Allow: "POST", "Cache-Control": "no-store" },
  });
}
