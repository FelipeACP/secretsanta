import { describe, expect, it } from "vitest";
import i18n from "./config";

describe("i18n Portuguese configuration", () => {
  it("uses Portuguese (pt) as the active language", () => {
    expect(i18n.language).toBe("pt");
  });

  it("resolves pluralized giftsCount keys for 1 and multiple items", () => {
    expect(i18n.t("giftSuggestions.giftsCount", { count: 1 })).toBe("1 sugestão");
    expect(i18n.t("giftSuggestions.giftsCount", { count: 2 })).toBe("2 sugestões");
    expect(i18n.t("giftSuggestions.giftsCount", { count: 3 })).toBe("3 sugestões");
    expect(i18n.t("giftSuggestions.giftsCount", { count: 5 })).toBe("5 sugestões");
  });

  it("resolves pluralized rulesCount keys for 1 and multiple rules", () => {
    expect(i18n.t("participants.rulesCount", { count: 1 })).toBe("1 conjunto de regras");
    expect(i18n.t("participants.rulesCount", { count: 2 })).toBe("2 conjuntos de regras");
    expect(i18n.t("participants.rulesCount", { count: 4 })).toBe("4 conjuntos de regras");
  });
});
