/**
 * Collects artwork and metadata for 180+ popular Brazilian credit cards from public rankings,
 * saves optimized WebP images into `public/cards/`, and generates `lib/cards/catalog.ts`.
 *
 * Run: `npx tsx scripts/collect-cards.ts`
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "public", "cards");
const CATALOG_FILE = path.join(ROOT, "lib", "cards", "catalog.ts");

const RANKINGS = [
  "https://www.melhorescartoes.com.br/melhores-cartoes-credito-pontos-milhas",
  "https://www.melhorescartoes.com.br/melhores-cartoes-credito-cashback",
  "https://www.melhorescartoes.com.br/melhores-cartoes-credito-sala-vip-lounge",
  "https://www.melhorescartoes.com.br/melhores-cartoes-credito-sem-anuidade",
];

type CardTier =
  | "centurion"
  | "private"
  | "world_legend"
  | "infinite"
  | "black"
  | "diners"
  | "nanquim"
  | "signature"
  | "platinum"
  | "grafite"
  | "gold"
  | "internacional"
  | "nacional"
  | "other";

interface RawCard {
  id: string;
  name: string;
  issuer: string;
  brand: string;
  segment: string;
  tier: CardTier;
  sourceImg: string;
  image: string;
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function detectTier(name: string): CardTier {
  const n = name.toLowerCase();
  if (n.includes("centurion")) return "centurion";
  if (n.includes("world legend")) return "world_legend";
  if (n.includes("private")) return "private";
  if (n.includes("infinite")) return "infinite";
  if (n.includes("black") || n.includes("ultravioleta") || n.includes("carbon") || n.includes("ultrablue")) return "black";
  if (n.includes("diners")) return "diners";
  if (n.includes("nanquim")) return "nanquim";
  if (n.includes("signature")) return "signature";
  if (n.includes("platinum")) return "platinum";
  if (n.includes("grafite")) return "grafite";
  if (n.includes("gold")) return "gold";
  if (n.includes("internacional")) return "internacional";
  if (n.includes("nacional")) return "nacional";
  return "other";
}

function normalizeBrand(raw: string, name: string): string {
  const b = raw.trim().toUpperCase();
  const n = name.toUpperCase();
  if (b.includes("AMERICAN") || b.includes("AMEX") || n.includes("AMERICAN EXPRESS") || n.includes("AMEX")) return "AMEX";
  if (b.includes("MASTER") || n.includes("MASTERCARD")) return "MASTERCARD";
  if (b.includes("VISA") || n.includes("VISA")) return "VISA";
  if (b.includes("ELO") || n.includes("ELO")) return "ELO";
  return b || "OTHER";
}

function isWebp(buf: Buffer) {
  return buf.length > 1000 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP";
}

async function downloadWithRetry(url: string, fallbackUrl: string): Promise<Buffer> {
  for (const target of [url, fallbackUrl]) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(target, {
          headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
          signal: AbortSignal.timeout(20_000),
        });
        if (!res.ok) continue;
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length > 1000) return buf;
      } catch {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
    }
  }
  throw new Error(`Failed to download ${url}`);
}

async function main() {
  const map = new Map<string, RawCard>();

  for (const url of RANKINGS) {
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!res.ok) throw new Error(`HTTP ${res.status} on ${url}`);
    const html = await res.text();
    const re = /<div class="ls_cartoes_linha"([^>]*)>([\s\S]*?)<div class="pedir-cartao">/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(html))) {
      const attrs = m[1] ?? "";
      const body = m[2] ?? "";
      const rawBrand = (attrs.match(/data-bandeira="([^"]*)"/i) || [])[1] || "";
      const issuer = (attrs.match(/data-emissor="([^"]*)"/i) || [])[1]?.trim() || "";
      const segment = (attrs.match(/data-segmento="([^"]*)"/i) || [])[1]?.trim() || "";
      const img =
        (body.match(/<img[^>]+src="([^"]+)"[^>]*class="img-cartao"/i) ||
          body.match(/class="img-cartao"[^>]*src="([^"]+)"/i) ||
          body.match(/src="(https:\/\/imgmd\.net\/[^"]+)"/i) ||
          [])[1] || "";
      const name = (body.match(/<h2>([^<]+)<\/h2>/i) || [])[1]?.trim() || "";
      if (!name || !img) continue;
      const id = slugify(name);
      if (map.has(id)) continue;
      map.set(id, {
        id,
        name,
        issuer,
        brand: normalizeBrand(rawBrand, name),
        segment,
        tier: detectTier(name),
        sourceImg: img,
        image: `/cards/${id}.webp`,
      });
    }
  }

  const cards = [...map.values()];
  console.log(`Discovered ${cards.length} unique Brazilian credit cards.`);

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(path.dirname(CATALOG_FILE), { recursive: true });

  const CONCURRENCY = 12;
  let done = 0;
  let totalBytes = 0;
  const succeeded: RawCard[] = [];
  const failed: string[] = [];

  for (let i = 0; i < cards.length; i += CONCURRENCY) {
    const batch = cards.slice(i, i + CONCURRENCY);
    await Promise.all(
      batch.map(async (card) => {
        const dest = path.join(OUT_DIR, `${card.id}.webp`);
        try {
          if (fs.existsSync(dest) && isWebp(fs.readFileSync(dest))) {
            totalBytes += fs.statSync(dest).size;
            succeeded.push(card);
          } else {
            const hiUrl = card.sourceImg.replace(/c_limit,w_\d+/, "c_limit,w_640,f_webp,q_88");
            const fallbackUrl = card.sourceImg.replace(/c_limit,w_\d+/, "c_limit,w_480,f_webp,q_85");
            const buf = await downloadWithRetry(hiUrl, fallbackUrl);
            if (!isWebp(buf)) throw new Error("Not a valid WebP payload");
            fs.writeFileSync(dest, buf);
            totalBytes += buf.length;
            succeeded.push(card);
          }
        } catch (e) {
          failed.push(`${card.id}: ${(e as Error).message}`);
        } finally {
          done++;
        }
      }),
    );
    process.stdout.write(`\rDownloaded ${done}/${cards.length} (${(totalBytes / 1024 / 1024).toFixed(2)} MB)`);
  }
  console.log("");

  // Preserve original discovery order
  const okSet = new Set(succeeded.map((c) => c.id));
  const ordered = cards.filter((c) => okSet.has(c.id));

  const ts = `// Auto-generated by scripts/collect-cards.ts — ${ordered.length} Brazilian credit card artworks.

export type CardTier =
  | "centurion"
  | "private"
  | "world_legend"
  | "infinite"
  | "black"
  | "diners"
  | "nanquim"
  | "signature"
  | "platinum"
  | "grafite"
  | "gold"
  | "internacional"
  | "nacional"
  | "other";

export interface CardArtwork {
  id: string;
  name: string;
  issuer: string;
  brand: string;
  segment: string;
  tier: CardTier;
  image: string;
}

export const CARD_CATALOG: readonly CardArtwork[] = ${JSON.stringify(
    ordered.map(({ id, name, issuer, brand, segment, tier, image }) => ({
      id,
      name,
      issuer,
      brand,
      segment,
      tier,
      image,
    })),
    null,
    2,
  )} as const;

export const CARD_BY_ID: ReadonlyMap<string, CardArtwork> = new Map(CARD_CATALOG.map((c) => [c.id, c]));
`;

  fs.writeFileSync(CATALOG_FILE, ts, "utf8");
  console.log(`Generated ${CATALOG_FILE} with ${ordered.length} cards (${(totalBytes / 1024 / 1024).toFixed(2)} MB total).`);
  if (failed.length) {
    console.warn("Failed downloads:", failed);
    process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
