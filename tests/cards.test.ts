import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CARD_CATALOG } from "@/lib/cards/catalog";
import { filterCardCatalog, resolveCardArtwork } from "@/lib/cards/matcher";

describe("Brazilian credit card artwork catalog & matcher", () => {
  it("contains at least 100 unique Brazilian credit cards with local WebP files", () => {
    expect(CARD_CATALOG.length).toBeGreaterThanOrEqual(100);
    const root = path.resolve(import.meta.dirname, "..");
    for (const c of CARD_CATALOG) {
      const file = path.join(root, "public", c.image.replace(/^\//, ""));
      expect(fs.existsSync(file), `Missing artwork file ${c.image}`).toBe(true);
    }
  });

  it("matches the real AUVP Open Finance cards accurately", () => {
    const nubankCroma = resolveCardArtwork({
      id: 1,
      name: "croma-platinum",
      bankName: "Nubank",
      brand: "MASTERCARD",
    });
    expect(nubankCroma?.card.id).toBe("nubank-croma-mastercard-platinum");

    const bradescoTpc = resolveCardArtwork({
      id: 2,
      name: "THE PLATINUM CARD PRIME",
      bankName: "Bradesco",
      brand: "OTHER",
    });
    expect(bradescoTpc?.card.id).toBe("bradesco-american-express-the-platinum-card-metal");

    const interGold = resolveCardArtwork({
      id: 3,
      name: "GOLD",
      bankName: "Inter",
      brand: "MASTERCARD",
    });
    expect(interGold?.card.id).toBe("inter-mastercard-gold");
  });

  it("matches other iconic Brazilian cards", () => {
    expect(resolveCardArtwork({ name: "Ultravioleta", bankName: "Nu Pagamentos", brand: "MASTERCARD" })?.card.id).toBe(
      "nubank-ultravioleta-mastercard-black",
    );
    expect(resolveCardArtwork({ name: "C6 Carbon", bankName: "C6 Bank", brand: "MASTERCARD" })?.card.id).toBe(
      "c6-carbon-mastercard-black",
    );
    expect(resolveCardArtwork({ name: "Aeternum Infinite", bankName: "Bradesco", brand: "VISA" })?.card.id).toBe(
      "bradesco-aeternum-visa-infinite",
    );
    expect(resolveCardArtwork({ name: "DUX", bankName: "BRB", brand: "VISA" })?.card.id).toBe("brb-dux-visa-infinite");
    expect(resolveCardArtwork({ name: "Ultrablue", bankName: "BTG Pactual", brand: "MASTERCARD" })?.card.id).toBe(
      "btg-pactual-ultrablue-mastercard-black",
    );
    expect(resolveCardArtwork({ name: "Inter Prime", bankName: "BANCO INTER", brand: "MASTERCARD" })?.card.id).toBe(
      "inter-prime-mastercard-black",
    );
  });

  it("honors manual user overrides and supports catalog search", () => {
    const manual = resolveCardArtwork(
      { id: 99, name: "Cartão genérico", bankName: null, brand: null },
      { "99": "bradesco-american-express-centurion" },
    );
    expect(manual?.source).toBe("manual");
    expect(manual?.card.id).toBe("bradesco-american-express-centurion");

    const amex = filterCardCatalog({ brand: "AMEX" });
    expect(amex.length).toBeGreaterThanOrEqual(4);
    expect(filterCardCatalog({ query: "platinum card" }).length).toBeGreaterThanOrEqual(2);
  });
});
