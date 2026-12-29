const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const brl0 = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const pct = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

export const fmtBRL = (v: number | null | undefined) => (v == null || Number.isNaN(v) ? "—" : brl.format(v));
export const fmtBRL0 = (v: number | null | undefined) => (v == null || Number.isNaN(v) ? "—" : brl0.format(v));
export const fmtPct = (v: number | null | undefined) => (v == null ? "—" : `${pct.format(v)}%`);

/** Compact: R$ 1,2 mil / R$ 3,4 mi */
export function fmtCompact(v: number) {
  const abs = Math.abs(v);
  if (abs >= 1_000_000) return `R$ ${pct.format(v / 1_000_000)} mi`;
  if (abs >= 10_000) return `R$ ${pct.format(v / 1_000)} mil`;
  return fmtBRL0(v);
}

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MONTHS_LONG = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** "2026-12" -> "dez/26" */
export function fmtMonthShort(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTHS[m - 1]}/${String(y).slice(2)}`;
}
/** "2026-12" -> "Dezembro de 2026" */
export function fmtMonthLong(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  const s = `${MONTHS_LONG[m - 1]} de ${y}`;
  return s[0].toUpperCase() + s.slice(1);
}
/** Date -> "Jun/2028" */
export function fmtMonthYear(d: Date) {
  const s = MONTHS[d.getMonth()];
  return `${s[0].toUpperCase()}${s.slice(1)}/${d.getFullYear()}`;
}

export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
export const fmtDateLong = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Local YYYY-MM-DD for a date. */
export function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function ym(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
/** "2026-12" -> "12-2026" (format the AUVP tools expect) */
export const toMesParam = (yyyymm: string) => {
  const [y, m] = yyyymm.split("-");
  return `${m}-${y}`;
};
export function addMonths(yyyymm: string, delta: number) {
  const [y, m] = yyyymm.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return ym(d);
}
export function monthRange(yyyymm: string) {
  const [y, m] = yyyymm.split("-").map(Number);
  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 0);
  return { start, end, from: ymd(start), to: ymd(end), days: end.getDate() };
}

export function initials(name: string) {
  return name
    .replace(/[^\p{L}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}
