import { countWords, decodeHtmlEntities, ensureHttpUrl } from "./utils";
import type { LinkStatus } from "./types";

export interface SiteInspectionResult {
  linkStatus: LinkStatus;
  httpStatus: number | null;
  finalUrl: string;
  pageTitle: string;
  metaDescription: string;
  h1: string;
  ogImage: string;
  reachable: boolean;
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host.endsWith(".local") ||
    host.startsWith("10.") ||
    host.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    host === "::1"
  );
}

function extractMeta(html: string, baseUrl: string) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const descMatch =
    html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([\s\S]*?)["']/i) ||
    html.match(/<meta[^>]*content=["']([\s\S]*?)["'][^>]*name=["']description["']/i);
  const ogDescMatch =
    html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([\s\S]*?)["']/i) ||
    html.match(/<meta[^>]*content=["']([\s\S]*?)["'][^>]*property=["']og:description["']/i);
  const ogImageMatch =
    html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([\s\S]*?)["']/i) ||
    html.match(/<meta[^>]*content=["']([\s\S]*?)["'][^>]*property=["']og:image["']/i);
  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);

  const cleanText = (raw: string | undefined) =>
    decodeHtmlEntities((raw || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()).slice(0, 320);

  let ogImage = (ogImageMatch?.[1] || "").trim();
  if (ogImage && !/^https?:\/\//i.test(ogImage)) {
    try {
      ogImage = new URL(ogImage, baseUrl).toString();
    } catch {
      ogImage = "";
    }
  }

  return {
    pageTitle: cleanText(titleMatch?.[1]),
    metaDescription: cleanText(descMatch?.[1] || ogDescMatch?.[1]),
    h1: cleanText(h1Match?.[1]),
    ogImage,
  };
}

export async function inspectLiveSite(rawUrl: string): Promise<SiteInspectionResult> {
  const url = ensureHttpUrl(rawUrl);
  if (!url) {
    return {
      linkStatus: "unknown",
      httpStatus: null,
      finalUrl: "",
      pageTitle: "",
      metaDescription: "",
      h1: "",
      ogImage: "",
      reachable: false,
    };
  }

  try {
    const parsed = new URL(url);
    if (isPrivateOrLocalHostname(parsed.hostname)) {
      return {
        linkStatus: "unknown",
        httpStatus: null,
        finalUrl: url,
        pageTitle: "",
        metaDescription: "",
        h1: "",
        ogImage: "",
        reachable: false,
      };
    }
  } catch {
    return {
      linkStatus: "broken",
      httpStatus: null,
      finalUrl: url,
      pageTitle: "",
      metaDescription: "",
      h1: "",
      ogImage: "",
      reachable: false,
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "ReachUs-Prototype-Showcase/1.0 (+https://reachus.dev)",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    const contentType = res.headers.get("content-type") || "";
    const html = contentType.includes("text/html") ? (await res.text()).slice(0, 120000) : "";
    const meta = html
      ? extractMeta(html, res.url || url)
      : { pageTitle: "", metaDescription: "", h1: "", ogImage: "" };

    const ok = res.status >= 200 && res.status < 400;
    const redirected = ok && res.url && new URL(res.url).hostname !== new URL(url).hostname;

    return {
      linkStatus: !ok ? "broken" : redirected ? "redirected" : "live",
      httpStatus: res.status,
      finalUrl: res.url || url,
      ...meta,
      reachable: ok,
    };
  } catch {
    return {
      linkStatus: "broken",
      httpStatus: null,
      finalUrl: url,
      pageTitle: "",
      metaDescription: "",
      h1: "",
      ogImage: "",
      reachable: false,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export function buildAutoScreenshotUrl(rawUrl: string): string {
  const url = ensureHttpUrl(rawUrl);
  if (!url) return "";

  const customTemplate = process.env.SCREENSHOT_API_URL;
  if (customTemplate && customTemplate.includes("{url}")) {
    return customTemplate.replace("{url}", encodeURIComponent(url));
  }

  const provider = (process.env.SCREENSHOT_PROVIDER || "thumio").toLowerCase();
  if (provider === "none") return "";
  if (provider === "microlink") {
    return `https://api.microlink.io/?url=${encodeURIComponent(url)}&screenshot=true&meta=false&embed=screenshot.url`;
  }
  return `https://image.thum.io/get/width/1200/crop/750/noanimate/${url}`;
}

export async function resolveWebsiteThumbnail(rawUrl: string, ogImage?: string): Promise<string> {
  if (ogImage && /^https?:\/\//i.test(ogImage)) {
    return ogImage;
  }
  const url = ensureHttpUrl(rawUrl);
  if (!url) return "";

  const customTemplate = process.env.SCREENSHOT_API_URL;
  if (customTemplate && customTemplate.includes("{url}")) {
    return customTemplate.replace("{url}", encodeURIComponent(url));
  }

  // Prefer Microlink JSON lookup when configured, with fast fallback to thum.io image URL.
  if ((process.env.SCREENSHOT_PROVIDER || "").toLowerCase() === "microlink") {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const apiUrl = `https://api.microlink.io/?url=${encodeURIComponent(url)}&screenshot=true&meta=false`;
      const res = await fetch(apiUrl, { signal: controller.signal });
      if (res.ok) {
        const json = await res.json();
        const shotUrl = json?.data?.screenshot?.url;
        if (typeof shotUrl === "string" && shotUrl.startsWith("http")) {
          return shotUrl;
        }
      }
    } catch {
      // Fallback below
    } finally {
      clearTimeout(timeout);
    }
  }

  return "";
}

/**
 * Generates an honest, verifiable ~30–48 word description without inventing features.
 * If only sparse info is available (or site is unreachable), flags as draft for admin approval.
 */
export function composeProjectDescription(input: {
  name: string;
  industryName: string;
  productType: string;
  pageTitle?: string;
  metaDescription?: string;
  h1?: string;
  reachable?: boolean;
}): {
  shortDescription: string;
  overview: string;
  isDescriptionDraft: boolean;
  isVerified: boolean;
} {
  const { name, industryName, productType, pageTitle, metaDescription, h1, reachable } = input;
  const cleanTitle = (pageTitle || "").replace(/\s*[|—–-]\s*/g, " — ").trim();
  const cleanMeta = (metaDescription || "").trim().replace(/\.+$/, "");
  const cleanH1 = (h1 || "").trim().replace(/\.+$/, "");

  const hasRichMetadata = Boolean(cleanMeta && cleanMeta.length >= 24);
  const parts: string[] = [];

  if (cleanMeta) {
    parts.push(`${cleanMeta}.`);
  } else if (cleanTitle && cleanTitle.toLowerCase() !== name.toLowerCase()) {
    parts.push(`${cleanTitle}.`);
  } else {
    parts.push(`${name} is a ${productType} prototype developed for the ${industryName} sector.`);
  }

  if (
    cleanH1 &&
    !parts.join(" ").toLowerCase().includes(cleanH1.toLowerCase()) &&
    !cleanH1.toLowerCase().includes("sign in") &&
    !cleanH1.toLowerCase().includes("login") &&
    countWords(parts.join(" ")) < 32
  ) {
    parts.push(`Positioned as "${cleanH1}".`);
  }

  const currentWords = countWords(parts.join(" "));
  if (currentWords < 28) {
    if (reachable) {
      parts.push(
        `Available as an interactive ${productType} prototype for ${industryName} teams evaluating digital workflows and centralized operations with ReachUs.`
      );
    } else {
      parts.push(
        `Suggested draft description generated from the imported project record for the ${industryName} sector pending live verification and administrator approval.`
      );
    }
  }

  const shortDescription = parts.join(" ").replace(/\s+/g, " ").trim();

  const overviewParts: string[] = [shortDescription];
  if (reachable && cleanTitle) {
    overviewParts.push(
      `The live demonstration is reachable and presents itself as "${cleanTitle}". Specific internal modules, integrations, and operational workflows can be verified directly in the live demo or reviewed with the ReachUs team.`
    );
  } else {
    overviewParts.push(
      `This project record was imported for the ${industryName} category as a ${productType} solution. Detailed business problems and verified functionalities are awaiting administrator review.`
    );
  }

  return {
    shortDescription,
    overview: overviewParts.join(" "),
    isDescriptionDraft: !reachable || !hasRichMetadata,
    isVerified: Boolean(reachable && hasRichMetadata),
  };
}
