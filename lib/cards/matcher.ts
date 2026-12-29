import { CARD_BY_ID, CARD_CATALOG, type CardArtwork, type CardTier } from "./catalog";

export interface CardLike {
  id?: number;
  name: string;
  bankName?: string | null;
  brand?: string | null;
  level?: string | null;
}

export interface CardMatchResult {
  card: CardArtwork;
  score: number;
  source: "manual" | "auto";
}

function norm(s: string | null | undefined): string {
  return (s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const ISSUER_ALIASES: Array<[RegExp, string]> = [
  [/\b(nubank|nu\s*pagamentos|croma|ultravioleta)\b/, "nubank"],
  [/\b(bradesco|bradescard|aeternum)\b/, "bradesco"],
  [/\b(itau|itaucard|personnalite|uniclass|iti)\b/, "itau"],
  [/\b(banco\s*do\s*brasil|\bbb\b|ourocard|altus)\b/, "banco do brasil"],
  [/\b(santander)\b/, "santander"],
  [/\b(caixa|cef)\b/, "caixa economica federal"],
  [/\b(inter|intermedium)\b/, "inter"],
  [/\b(c6|carbon|graphene)\b/, "c6 bank"],
  [/\b(btg|ultrablue)\b/, "btg pactual"],
  [/\b(\bxp\b|xp\s*investimentos)\b/, "xp"],
  [/\b(porto\s*seguro|porto\s*bank)\b/, "porto bank"],
  [/\b(brb|dux)\b/, "brb"],
  [/\b(sicoob)\b/, "sicoob"],
  [/\b(sicredi)\b/, "sicredi"],
  [/\b(unicred)\b/, "unicred"],
  [/\b(sisprime)\b/, "sisprime"],
  [/\b(picpay)\b/, "picpay"],
  [/\b(mercado\s*pago)\b/, "mercado pago"],
  [/\b(recargapay)\b/, "recargapay"],
  [/\b(rico)\b/, "rico"],
  [/\b(safra)\b/, "safra"],
  [/\b(genial)\b/, "genial"],
  [/\b(revolut)\b/, "revolut"],
  [/\b(nomad)\b/, "nomad"],
  [/\b(neon)\b/, "neon"],
  [/\b(pagbank|pagseguro)\b/, "pagseguro"],
  [/\b(banrisul)\b/, "banrisul"],
  [/\b(banestes|banescard)\b/, "banestes"],
  [/\b(cresol)\b/, "cresol"],
  [/\b(banpara)\b/, "banpara"],
  [/\b(sofisa)\b/, "sofisa direto"],
  [/\b(amazon)\b/, "bradesco"],
  [/\b(\bbv\b|votorantim)\b/, "bv"],
  [/\b(agora)\b/, "agora investimentos"],
  [/\b(sem\s*parar)\b/, "sem parar"],
  [/\b(trigg)\b/, "trigg"],
  [/\b(banese)\b/, "banese"],
];

/** Product names unique enough to match even if bankName is absent or generic. */
const SIGNATURE_PHRASES: Array<{ re: RegExp; tokens: string[]; preferId?: string }> = [
  { re: /\bthe\s+platinum\s+card\b/, tokens: ["the", "platinum", "card"], preferId: "bradesco-american-express-the-platinum-card-metal" },
  { re: /\bcenturion\b/, tokens: ["centurion"] },
  { re: /\bcroma\b/, tokens: ["croma"], preferId: "nubank-croma-mastercard-platinum" },
  { re: /\bultravioleta\b/, tokens: ["ultravioleta"], preferId: "nubank-ultravioleta-mastercard-black" },
  { re: /\baeternum\b/, tokens: ["aeternum"], preferId: "bradesco-aeternum-visa-infinite" },
  { re: /\bdux\b/, tokens: ["dux"] },
  { re: /\bcarbon\b/, tokens: ["carbon"], preferId: "c6-carbon-mastercard-black" },
  { re: /\bgraphene\b/, tokens: ["graphene"] },
  { re: /\bultrablue\b/, tokens: ["ultrablue"], preferId: "btg-pactual-ultrablue-mastercard-black" },
  { re: /\baltus\b/, tokens: ["altus"] },
  { re: /\bthe\s+one\b/, tokens: ["the", "one"] },
  { re: /\bamazon\s*prime\b/, tokens: ["amazon", "prime"] },
  { re: /\bskyline\b/, tokens: ["skyline"] },
  { re: /\bzenith\b/, tokens: ["zenith"] },
  { re: /\bicon[e]?\b/, tokens: ["icone"] },
  { re: /\babsoluto\b/, tokens: ["absoluto"] },
];

function detectIssuer(text: string): string | null {
  for (const [re, canonical] of ISSUER_ALIASES) {
    if (re.test(text)) return canonical;
  }
  return null;
}

function detectBrand(brandRaw: string | null | undefined, text: string): string | null {
  const b = norm(brandRaw);
  if (b && b !== "other") {
    if (b.includes("amex") || b.includes("american")) return "AMEX";
    if (b.includes("master")) return "MASTERCARD";
    if (b.includes("visa")) return "VISA";
    if (b.includes("elo")) return "ELO";
  }
  if (/\b(amex|american\s*express|the\s+platinum\s+card|centurion)\b/.test(text)) return "AMEX";
  if (/\b(elo|nanquim|diners)\b/.test(text)) return "ELO";
  if (/\b(visa|infinite|signature)\b/.test(text)) return "VISA";
  if (/\b(mastercard|master|world\s+legend|\bblack\b)\b/.test(text)) return "MASTERCARD";
  return null;
}

function detectTier(text: string): CardTier | null {
  if (/\bcenturion\b/.test(text)) return "centurion";
  if (/\bworld\s*legend\b/.test(text)) return "world_legend";
  if (/\bprivate\b/.test(text)) return "private";
  if (/\binfinite\b/.test(text)) return "infinite";
  if (/\b(black|ultravioleta|carbon|ultrablue)\b/.test(text)) return "black";
  if (/\bdiners\b/.test(text)) return "diners";
  if (/\bnanquim\b/.test(text)) return "nanquim";
  if (/\bsignature\b/.test(text)) return "signature";
  if (/\bplatinum\b/.test(text)) return "platinum";
  if (/\bgrafite\b/.test(text)) return "grafite";
  if (/\bgold\b/.test(text)) return "gold";
  if (/\binternacional\b/.test(text)) return "internacional";
  if (/\bnacional\b/.test(text)) return "nacional";
  return null;
}

const STOP_TOKENS = new Set(["banco", "cartao", "card", "de", "do", "da", "e", "s", "a", "sa", "ltda", "instituicao", "pagamento", "pagamentos", "the", "prime"]);

function significantTokens(s: string): string[] {
  return norm(s)
    .split(" ")
    .filter((t) => t.length >= 2 && !STOP_TOKENS.has(t));
}

/**
 * Matches a connected Open Finance / AUVP credit card to the closest artwork in our 181-card Brazilian catalog.
 * Respects manual user overrides first (`overrides[card.id]`).
 */
export function resolveCardArtwork(
  input: CardLike,
  overrides?: Record<string, string>,
): CardMatchResult | null {
  if (input.id != null && overrides) {
    const manualId = overrides[String(input.id)];
    if (manualId) {
      const found = CARD_BY_ID.get(manualId);
      if (found) return { card: found, score: 1000, source: "manual" };
    }
  }

  const combined = norm(`${input.bankName ?? ""} ${input.name} ${input.level ?? ""}`);
  if (!combined) return null;

  const issuer = detectIssuer(combined);
  const brand = detectBrand(input.brand, combined);
  const tier = detectTier(combined);
  const queryTokens = significantTokens(`${input.name} ${input.level ?? ""}`);
  const sigMatch = SIGNATURE_PHRASES.find((p) => p.re.test(combined));

  let best: CardArtwork | null = null;
  let bestScore = 0;

  for (const cand of CARD_CATALOG) {
    const candIssuer = norm(cand.issuer);
    const candName = norm(cand.name);
    let score = 0;

    // 1. Issuer match is the primary anchor
    const issuerMatches = Boolean(issuer && (candIssuer === issuer || candIssuer.includes(issuer) || issuer.includes(candIssuer)));
    if (issuer) {
      if (issuerMatches) score += 50;
      else if (!sigMatch) continue; // Don't cross-match a different bank unless a unique card name overrides it
    }

    // 2. Signature phrase exact boost (e.g. "the platinum card", "croma", "ultravioleta", "aeternum")
    if (sigMatch) {
      const hasAll = sigMatch.tokens.every((t) => candName.includes(t));
      if (hasAll) {
        score += 75;
        if (sigMatch.preferId && cand.id === sigMatch.preferId) score += 12;
      }
    }

    // 3. Brand match
    if (brand) {
      if (cand.brand === brand) score += 22;
      else score -= 18;
    }

    // 4. Tier match
    if (tier) {
      if (cand.tier === tier) score += 28;
      else score -= 8;
    }

    // 5. Token overlap between account name and catalog card name
    const candTokens = new Set(significantTokens(cand.name));
    let matched = 0;
    for (const t of queryTokens) {
      if (candTokens.has(t)) {
        matched++;
        score += 14;
      }
    }

    // 6. Prefer "prime" -> "metal" or "prime" variant when card name has prime (e.g. THE PLATINUM CARD PRIME / Inter Prime)
    if (/\bprime\b/.test(combined)) {
      if (candName.includes("prime")) score += 24;
      else if (candName.includes("metal")) score += 8;
    }

    // 7. Slightly prefer simpler / flagship variants when scores tie (avoid random co-branded airline/store cards unless named)
    const isCoBranded = /\b(smiles|latam|azul|magalu|pao de acucar|compre bem|petrobras|ayrton|amazon|tap|aadvantage|corinthians|flamengo)\b/.test(candName);
    if (isCoBranded && matched < 2) {
      score -= 16;
    }

    // Slight preference for Pontos / standard over Cashback duplicate unless user name says cashback
    if (candName.includes("cashback") && !combined.includes("cashback")) {
      score -= 2;
    }

    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  // Require strong enough confidence so unknown cards fall back gracefully
  if (!best || bestScore < 60) return null;
  return { card: best, score: bestScore, source: "auto" };
}

export function getCardIssuers(): string[] {
  const counts = new Map<string, number>();
  for (const c of CARD_CATALOG) {
    counts.set(c.issuer, (counts.get(c.issuer) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"))
    .map(([issuer]) => issuer);
}

export function filterCardCatalog(opts: { query?: string; issuer?: string; brand?: string }): CardArtwork[] {
  const q = norm(opts.query);
  const terms = q ? q.split(" ").filter(Boolean) : [];
  return CARD_CATALOG.filter((c) => {
    if (opts.issuer && c.issuer !== opts.issuer) return false;
    if (opts.brand && c.brand !== opts.brand) return false;
    if (terms.length > 0) {
      const hay = norm(`${c.name} ${c.issuer} ${c.brand} ${c.segment}`);
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });
}
