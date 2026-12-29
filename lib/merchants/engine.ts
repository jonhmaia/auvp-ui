import type { SimpleIcon } from "simple-icons";
import { categoryGroupOf, type CategoryGroup } from "@/lib/domain/categories";
import { MERCHANTS } from "./dictionary";

export interface MerchantMatch {
  id: string | null;
  cleanName: string;
  key: string; // normalized grouping key for recurrence & bulk actions
  icon?: SimpleIcon;
  faviconUrl?: string;
  bg: string;
  fg: string;
  isPix: boolean;
  personName: string | null;
  categoryGroup: CategoryGroup;
  suggestedCategoryId: number | null;
  suggestedBudgetKey: string | null;
}

const ACQUIRER_PREFIXES = /^(?:mercado\*|ebn\s*\*|pag\*|ifd\*|mp\s*\*|pg\s*\*|dlg\*|paypal\s*\*|ec\s*\*|hm\s*\*|sq\s*\*|google\s*\*|apple\.com\/bill\s*)/i;
const PIX_PREFIX = /^(?:pix\s+(?:para|de|enviado\s+para|recebido\s+de)|transfer[êe]ncia\s+(?:enviada|recebida)\s+(?:pelo\s+pix)?|reembolso\s+recebido\s+pelo\s+pix)\|?\s*/i;
const TRAILING_CODES = /\s+(?:\d{1,2}\/\d{1,2}|[a-z0-9]{6,}|[a-z]{2}\s*-\s*[a-z]{2})$/i;

export function cleanDescription(raw: string): string {
  let s = raw.trim().replace(/\s+/g, " ");
  s = s.replace(ACQUIRER_PREFIXES, "").trim();
  s = s.replace(/\|/g, " · ");
  s = s.replace(TRAILING_CODES, "").trim();
  // Title-case ALL CAPS bank strings nicely.
  if (s.length > 3 && s === s.toUpperCase() && /[A-Z]/.test(s)) {
    s = s.toLowerCase().replace(/(^|\s|·)([a-záàâãéêíóôõúç])/g, (m) => m.toUpperCase());
  }
  return s || raw;
}

export function normalizeKey(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(ACQUIRER_PREFIXES, "")
    .replace(/\b\d+\/\d+\b/g, "")
    .replace(/[0-9*#/_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 36);
}

/**
 * Resolves brand logo, cleaned display name, category icon fallback and auto-categorization suggestions
 * for any transaction description. Pure function — safe on both server and client.
 */
export function resolveMerchant(input: {
  description: string;
  categoryId?: number | null;
  operationType?: string | null;
  counterpart?: string | null;
}): MerchantMatch {
  const { description, categoryId, operationType, counterpart } = input;
  const categoryGroup = categoryGroupOf(categoryId);

  for (const m of MERCHANTS) {
    if (m.match.test(description)) {
      return {
        id: m.id,
        cleanName: m.name,
        key: `m:${m.id}`,
        icon: m.icon,
        faviconUrl: !m.icon && m.domain ? `https://www.google.com/s2/favicons?domain=${m.domain}&sz=128` : undefined,
        bg: m.bg,
        fg: m.fg ?? "#ffffff",
        isPix: operationType === "PIX" || PIX_PREFIX.test(description),
        personName: null,
        categoryGroup,
        suggestedCategoryId: categoryId == null ? m.suggestedCategoryId : null,
        suggestedBudgetKey: m.suggestedBudgetKey ?? null,
      };
    }
  }

  const isPix = operationType === "PIX" || PIX_PREFIX.test(description);
  const personName = isPix
    ? counterpart || description.replace(PIX_PREFIX, "").split(/[·|-]/)[0]?.trim() || null
    : null;

  return {
    id: null,
    cleanName: cleanDescription(description),
    key: `k:${normalizeKey(description)}`,
    bg: categoryGroup.color,
    fg: "#ffffff",
    isPix,
    personName,
    categoryGroup,
    suggestedCategoryId: null,
    suggestedBudgetKey: null,
  };
}
