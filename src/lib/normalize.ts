import { ensureHttpUrl } from "./utils";

interface IndustryRule {
  canonical: string;
  icon: string;
  patterns: RegExp[];
  aliases: string[];
  description: string;
}

export const INDUSTRY_RULES: IndustryRule[] = [
  {
    canonical: "Healthcare",
    icon: "Stethoscope",
    patterns: [/\bhealth\s*care\b/i, /\bhospitals?\b/i, /\bmedical\b/i, /\bclinics?\b/i, /\bpharma/i, /\bwellness\b/i],
    aliases: ["HealthCare", "Health Care", "Hospital", "Medical"],
    description: "Patient workflows, hospital operations, and healthcare CRM systems.",
  },
  {
    canonical: "Construction",
    icon: "HardHat",
    patterns: [/construct/i, /civil/i, /infrastructure/i, /contractor/i],
    aliases: ["Construction Industry", "Building & Construction"],
    description: "Site management, contractor coordination, and project delivery tools.",
  },
  {
    canonical: "Wholesale and Distribution",
    icon: "Boxes",
    patterns: [/wholesale/i, /distribut/i, /b2b\s*supply/i],
    aliases: [
      "Wholesale-Distribution Industry",
      "Wholesale & Distribution",
      "Wholesale",
      "Distribution",
    ],
    description: "Multi-tenant wholesale ordering, inventory, and distributor networks.",
  },
  {
    canonical: "Information Technology",
    icon: "Cpu",
    patterns: [/\bit\b/i, /program/i, /information\s*tech/i, /software/i, /saas/i, /tech/i],
    aliases: ["IT & Programming Industry", "IT", "Software", "IT & Services"],
    description: "Business operating systems for software teams and IT service firms.",
  },
  {
    canonical: "Education",
    icon: "GraduationCap",
    patterns: [/educat/i, /school/i, /university/i, /college/i, /campus/i, /edtech/i, /academy/i],
    aliases: ["Education Industry", "EdTech", "Schools"],
    description: "Academic administration, attendance, student records, and campus portals.",
  },
  {
    canonical: "Retail",
    icon: "ShoppingBag",
    patterns: [/retail/i, /grocery/i, /groceery/i, /supermarket/i, /e-?commerce/i, /pos\b/i, /store/i],
    aliases: ["Retail Industry", "Grocery", "E-Commerce"],
    description: "Smart storefront, inventory, billing, and retail customer operations.",
  },
  {
    canonical: "Real Estate",
    icon: "Building2",
    patterns: [/real[\s-]*estate/i, /property/i, /broker/i, /leasing/i, /housing/i],
    aliases: ["Real-estate", "Real-Estate", "Property Management"],
    description: "Property listings, lead pipelines, tenant operations, and deal tracking.",
  },
  {
    canonical: "Manufacturing",
    icon: "Factory",
    patterns: [/manufactur/i, /factory/i, /production/i, /food\s*ops/i, /industrial/i],
    aliases: ["Manufacturing Industry", "Industrial", "Food Manufacturing"],
    description: "Production workflows, quality management, and industrial CRM suites.",
  },
  {
    canonical: "Hospitality",
    icon: "Hotel",
    patterns: [/accommodat/i, /accomodation/i, /hospitality/i, /hotel/i, /resort/i, /travel/i, /tourism/i],
    aliases: ["Accomodation", "Accommodation", "Hotels", "Hospitality & Travel"],
    description: "Guest experiences, reservations, housekeeping, and hotel management.",
  },
  {
    canonical: "Counselling and Management",
    icon: "Compass",
    patterns: [/counsel+ing/i, /career/i, /advisory/i, /consulting/i, /coaching/i],
    aliases: ["Councelling and Management", "Counseling", "Career Management"],
    description: "Advisory pipelines, career guidance, and client engagement workflows.",
  },
  {
    canonical: "Automobile",
    icon: "Car",
    patterns: [/auto(mobile|motive)/i, /vehicle/i, /workshop/i, /garage/i, /dealership/i, /car\s/i],
    aliases: ["Automotive", "Auto Service", "Automobile Industry"],
    description: "Workshop operations, vehicle service tracking, and dealership CRMs.",
  },
  {
    canonical: "Agriculture",
    icon: "Sprout",
    patterns: [/agri(culture)?/i, /farm/i, /crop/i, /agtech/i, /dairy/i],
    aliases: ["AgriTech", "Farming", "Agriculture Industry"],
    description: "Farm operations, resource planning, and multi-tenant agricultural ERPs.",
  },
  {
    canonical: "Logistics",
    icon: "Truck",
    patterns: [/logistic/i, /supply\s*chain/i, /freight/i, /fleet/i, /shipping/i, /transport/i],
    aliases: ["Supply Chain", "Logistics & Transport", "Fleet Management"],
    description: "Fleet visibility, shipment analytics, dispatch, and logistics automation.",
  },
  {
    canonical: "Finance",
    icon: "Landmark",
    patterns: [/financ/i, /bank/i, /fintech/i, /account/i, /insurance/i],
    aliases: ["FinTech", "Banking & Finance"],
    description: "Financial workflows, billing automation, and client portfolio systems.",
  },
];

export function slugify(input: string): string {
  return (input || "")
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function normalizeIndustryName(raw: string): string {
  const cleaned = (raw || "").trim().replace(/\s+/g, " ");
  if (!cleaned) return "Other";

  // 1. Exact canonical match first (prevents e.g. "Hospitality" matching substring rules)
  for (const rule of INDUSTRY_RULES) {
    if (rule.canonical.toLowerCase() === cleaned.toLowerCase()) {
      return rule.canonical;
    }
  }

  // 2. Exact alias match
  for (const rule of INDUSTRY_RULES) {
    if (rule.aliases.some((a) => a.toLowerCase() === cleaned.toLowerCase())) {
      return rule.canonical;
    }
  }

  // 3. Pattern match
  for (const rule of INDUSTRY_RULES) {
    if (rule.patterns.some((p) => p.test(cleaned))) {
      return rule.canonical;
    }
  }

  // Strip trailing "industry" / "sector" and convert to Title Case
  const stripped = cleaned.replace(/\s+(industry|sector)$/i, "").trim();
  return stripped
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

export function getIndustryMeta(name: string): { icon: string; description: string; aliases: string[] } {
  const canonical = normalizeIndustryName(name);
  const found = INDUSTRY_RULES.find((r) => r.canonical.toLowerCase() === canonical.toLowerCase());
  if (found) {
    return { icon: found.icon, description: found.description, aliases: found.aliases };
  }
  return {
    icon: "Layers",
    description: `Software prototypes and business solutions tailored for ${canonical}.`,
    aliases: [],
  };
}

export function normalizeProductType(raw: string): string {
  const cleaned = (raw || "").trim().replace(/\s+/g, " ");
  if (!cleaned) return "CRM";
  const lower = cleaned.toLowerCase();
  if (lower === "crm") return "CRM";
  if (lower === "erp") return "ERP";
  if (lower === "saas") return "SaaS";
  if (lower === "pos") return "POS";
  if (lower === "lms") return "LMS";
  if (lower === "hrms") return "HRMS";
  if (lower.includes("automation")) return "Automation Platform";
  return cleaned;
}

export function normalizeStatus(raw: string): string {
  const cleaned = (raw || "").trim().replace(/\s+/g, " ");
  if (!cleaned) return "Working Demo";
  if (/^working\s*demo$/i.test(cleaned)) return "Working Demo";
  if (/^in\s*progress$/i.test(cleaned)) return "In Progress";
  if (/^live$/i.test(cleaned)) return "Working Demo";
  return cleaned;
}

export function normalizeProjectName(raw: string): string {
  return (raw || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ");
}

export function normalizeProjectUrl(raw: string): string {
  const candidate = ensureHttpUrl(raw);
  if (!candidate) return "";
  try {
    const parsed = new URL(candidate);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const pathname = parsed.pathname.toLowerCase().replace(/\/+$/, "");
    return pathname ? `${host}${pathname}` : host;
  } catch {
    return (raw || "").trim().toLowerCase().replace(/\/+$/, "");
  }
}

export function getIndustryAccent(industryName: string): {
  bg: string;
  surface: string;
  border: string;
  text: string;
  dot: string;
  patternColor: string;
} {
  const key = normalizeIndustryName(industryName);
  const palette: Record<string, { bg: string; surface: string; border: string; text: string; dot: string; patternColor: string }> = {
    Healthcare: { bg: "bg-teal-50", surface: "#f0fdfa", border: "border-teal-200/70", text: "text-teal-700", dot: "bg-teal-500", patternColor: "#0d9488" },
    Construction: { bg: "bg-amber-50", surface: "#fffbeb", border: "border-amber-200/70", text: "text-amber-700", dot: "bg-amber-500", patternColor: "#d97706" },
    "Wholesale and Distribution": { bg: "bg-indigo-50", surface: "#eef2ff", border: "border-indigo-200/70", text: "text-indigo-700", dot: "bg-indigo-500", patternColor: "#4f46e5" },
    "Information Technology": { bg: "bg-blue-50", surface: "#eff6ff", border: "border-blue-200/70", text: "text-blue-700", dot: "bg-blue-500", patternColor: "#2563eb" },
    Education: { bg: "bg-sky-50", surface: "#f0f9ff", border: "border-sky-200/70", text: "text-sky-700", dot: "bg-sky-500", patternColor: "#0284c7" },
    Retail: { bg: "bg-rose-50", surface: "#fff1f2", border: "border-rose-200/70", text: "text-rose-700", dot: "bg-rose-500", patternColor: "#e11d48" },
    "Real Estate": { bg: "bg-slate-100", surface: "#f1f5f9", border: "border-slate-300/70", text: "text-slate-700", dot: "bg-slate-600", patternColor: "#475569" },
    Manufacturing: { bg: "bg-orange-50", surface: "#fff7ed", border: "border-orange-200/70", text: "text-orange-700", dot: "bg-orange-500", patternColor: "#ea580c" },
    Hospitality: { bg: "bg-cyan-50", surface: "#ecfeff", border: "border-cyan-200/70", text: "text-cyan-700", dot: "bg-cyan-500", patternColor: "#0891b2" },
    "Counselling and Management": { bg: "bg-emerald-50", surface: "#ecfdf5", border: "border-emerald-200/70", text: "text-emerald-700", dot: "bg-emerald-500", patternColor: "#059669" },
    Automobile: { bg: "bg-zinc-100", surface: "#f4f4f5", border: "border-zinc-300/70", text: "text-zinc-700", dot: "bg-zinc-600", patternColor: "#52525b" },
    Agriculture: { bg: "bg-green-50", surface: "#f0fdf4", border: "border-green-200/70", text: "text-green-700", dot: "bg-green-600", patternColor: "#16a34a" },
    Logistics: { bg: "bg-blue-50", surface: "#eff6ff", border: "border-blue-200/70", text: "text-blue-800", dot: "bg-blue-600", patternColor: "#1d4ed8" },
  };
  return (
    palette[key] || {
      bg: "bg-slate-100",
      surface: "#f8fafc",
      border: "border-slate-200",
      text: "text-slate-700",
      dot: "bg-slate-500",
      patternColor: "#475569",
    }
  );
}
