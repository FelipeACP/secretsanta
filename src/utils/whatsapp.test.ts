import { describe, expect, it } from "vitest";
import {
  buildWhatsAppAssignmentMessage,
  buildWhatsAppAssignmentUrl,
  normalizeWhatsAppPhone,
} from "./whatsapp";
import {
  DEFAULT_FIXED_RULES,
  formatFixedRulesText,
  hasAnyFixedRule,
  migrateFixedRules,
} from "./fixedRules";

describe("normalizeWhatsAppPhone", () => {
  it("normalizes Brazilian 11-digit mobile numbers adding country code 55", () => {
    expect(normalizeWhatsAppPhone("(11) 98765-4321")).toBe("5511987654321");
    expect(normalizeWhatsAppPhone("21999887766")).toBe("5521999887766");
  });

  it("keeps explicit country codes when prefixed with + or 55", () => {
    expect(normalizeWhatsAppPhone("+55 11 98765-4321")).toBe("5511987654321");
    expect(normalizeWhatsAppPhone("+351 912 345 678")).toBe("351912345678");
    expect(normalizeWhatsAppPhone("5511987654321")).toBe("5511987654321");
  });

  it("returns empty string for empty or invalid short numbers", () => {
    expect(normalizeWhatsAppPhone("")).toBe("");
    expect(normalizeWhatsAppPhone("   ")).toBe("");
    expect(normalizeWhatsAppPhone("123")).toBe("");
  });
});

describe("buildWhatsAppAssignmentUrl", () => {
  it("creates direct wa.me link when phone is provided", () => {
    const url = buildWhatsAppAssignmentUrl({
      giverName: "Felipe",
      secretLink: "https://example.com/#/pairing?from=Felipe&to=abc",
      phone: "(11) 99999-8888",
      fixedRulesText: "💰 Valor: R$ 100",
      suggestionsUrl: "https://example.com/#/gift-suggestions?addFor=Felipe",
    });

    expect(url.startsWith("https://wa.me/5511999998888?text=")).toBe(true);
    const decoded = decodeURIComponent(url.split("?text=")[1]);
    expect(decoded).toContain("*Felipe*");
    expect(decoded).toContain("https://example.com/#/pairing?from=Felipe&to=abc");
    expect(decoded).toContain("💰 Valor: R$ 100");
    expect(decoded).toContain("addFor=Felipe");
  });

  it("falls back to contact picker wa.me link when phone is omitted", () => {
    const url = buildWhatsAppAssignmentUrl({
      giverName: "Ana",
      secretLink: "https://example.com/#/pairing?from=Ana&to=xyz",
    });

    expect(url.startsWith("https://wa.me/?text=")).toBe(true);
  });

  it("omits rules and suggestions sections when empty", () => {
    const msg = buildWhatsAppAssignmentMessage({
      giverName: "Ana",
      secretLink: "https://example.com/#/pairing",
    });

    expect(msg).not.toContain("Regras do Amigo Oculto");
    expect(msg).not.toContain("Cadastre suas sugestões");
  });
});

describe("fixedRules", () => {
  it("formats filled fields cleanly", () => {
    const text = formatFixedRulesText({
      budget: "R$ 80 a R$ 120",
      date: "24/12 às 21h",
      location: "Casa da Vó",
      notes: "Sem vale-presente!",
    });

    expect(text).toBe(
      "💰 Valor: R$ 80 a R$ 120\n" +
        "📅 Data: 24/12 às 21h\n" +
        "📍 Local: Casa da Vó\n\n" +
        "Sem vale-presente!"
    );
    expect(
      hasAnyFixedRule({ budget: "", date: "", location: "", notes: "" })
    ).toBe(false);
  });

  it("migrates legacy string instructions when stored fixed rules are absent", () => {
    const migrated = migrateFixedRules(null, "Entrega dia 25, valor R$ 50");
    expect(migrated).toEqual({
      budget: "",
      date: "",
      location: "",
      notes: "Entrega dia 25, valor R$ 50",
    });

    const defaults = migrateFixedRules(null, "");
    expect(defaults).toEqual(DEFAULT_FIXED_RULES);
  });
});
