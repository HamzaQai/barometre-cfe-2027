import affiliatesJson from "../../config/affiliates.json";

export interface AffiliateProviderEntry {
  id: string;
  name: string;
  category: "domiciliation" | "juridique" | "compte_pro";
  tagline: string;
  direct_url: string;
  affiliate_url: string;
  is_affiliate: boolean;
  subid_param: string;
  allowed_hosts: string[];
  pricing: Record<string, string | number | boolean>;
}

export interface OutboundLinkProps {
  href: string;
  rel: string;
  target: "_blank";
  isAffiliate: boolean;
  providerId: string;
  providerName: string;
  disclosureBadge: string;
}

const providersMap = affiliatesJson.providers as Record<string, AffiliateProviderEntry>;

export function getProviderEntry(providerId: string): AffiliateProviderEntry | undefined {
  return providersMap[providerId];
}

export function getProvidersByCategory(
  category: "domiciliation" | "juridique" | "compte_pro",
): AffiliateProviderEntry[] {
  const ids = (affiliatesJson.categories as Record<string, string[]>)[category] ?? [];
  return ids.map((id) => providersMap[id]).filter(Boolean);
}

export function hasAnyActiveAffiliate(): boolean {
  return Object.values(providersMap).some(
    (p) => p.is_affiliate === true && typeof p.affiliate_url === "string" && p.affiliate_url.trim().length > 0,
  );
}

export function buildOutboundLink(
  providerId: string,
  placement: string,
  insee = "",
): OutboundLinkProps {
  const entry = providersMap[providerId];
  if (!entry) {
    return {
      href: "/",
      rel: "noopener noreferrer",
      target: "_blank",
      isAffiliate: false,
      providerId,
      providerName: providerId,
      disclosureBadge: "Site officiel",
    };
  }

  const active =
    entry.is_affiliate === true &&
    typeof entry.affiliate_url === "string" &&
    entry.affiliate_url.trim().startsWith("https://");

  if (active) {
    const qs = new URLSearchParams();
    qs.set("p", placement.replace(/[^a-z0-9_-]/gi, "").slice(0, 48) || "site");
    if (insee && /^[0-9A-B]{5}$/i.test(insee)) {
      qs.set("insee", insee.toUpperCase());
    }
    return {
      href: `/go/${entry.id}?${qs.toString()}`,
      rel: "sponsored noopener noreferrer",
      target: "_blank",
      isAffiliate: true,
      providerId: entry.id,
      providerName: entry.name,
      disclosureBadge: "Lien partenaire",
    };
  }

  return {
    href: entry.direct_url,
    rel: "noopener noreferrer",
    target: "_blank",
    isAffiliate: false,
    providerId: entry.id,
    providerName: entry.name,
    disclosureBadge: "Lien direct officiel",
  };
}
