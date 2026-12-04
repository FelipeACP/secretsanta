import { FixedRules } from "../types";

/**
 * Regras fixas padrão do Amigo Oculto.
 * Você pode alterar estes valores diretamente aqui no código se quiser que já venham
 * preenchidos por padrão todos os anos ou em qualquer navegador, além de poder
 * editá-los livremente na aba "Regras Fixas" da página inicial.
 */
export const DEFAULT_FIXED_RULES: FixedRules = {
  budget: "R$ 50 a R$ 100",
  date: "",
  location: "",
  notes:
    "Cadastre pelo menos 2 sugestões de presente no site para ajudar quem tirou você!\nGuarde segredo até o dia da revelação.",
};

export function hasAnyFixedRule(rules: FixedRules): boolean {
  return Boolean(
    rules.budget.trim() ||
      rules.date.trim() ||
      rules.location.trim() ||
      rules.notes.trim()
  );
}

/**
 * Formata as regras fixas em um texto enxuto e legível para ser incluído
 * nos links secretos (parâmetro `info`) e nas mensagens do WhatsApp.
 */
export function formatFixedRulesText(rules: FixedRules): string {
  const lines: string[] = [];

  if (rules.budget.trim()) {
    lines.push(`💰 Valor: ${rules.budget.trim()}`);
  }
  if (rules.date.trim()) {
    lines.push(`📅 Data: ${rules.date.trim()}`);
  }
  if (rules.location.trim()) {
    lines.push(`📍 Local: ${rules.location.trim()}`);
  }
  if (rules.notes.trim()) {
    if (lines.length > 0) {
      lines.push("");
    }
    lines.push(rules.notes.trim());
  }

  return lines.join("\n");
}

export function migrateFixedRules(
  storedValue: unknown,
  legacyInstructions?: string
): FixedRules {
  if (
    storedValue &&
    typeof storedValue === "object" &&
    ("budget" in storedValue ||
      "date" in storedValue ||
      "location" in storedValue ||
      "notes" in storedValue)
  ) {
    const obj = storedValue as Partial<FixedRules>;
    return {
      budget: typeof obj.budget === "string" ? obj.budget : "",
      date: typeof obj.date === "string" ? obj.date : "",
      location: typeof obj.location === "string" ? obj.location : "",
      notes: typeof obj.notes === "string" ? obj.notes : "",
    };
  }

  if (legacyInstructions && legacyInstructions.trim()) {
    return {
      budget: "",
      date: "",
      location: "",
      notes: legacyInstructions.trim(),
    };
  }

  return { ...DEFAULT_FIXED_RULES };
}
