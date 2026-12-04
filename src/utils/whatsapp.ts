export function getBaseAppUrl(): string {
  if (typeof window === "undefined") {
    return "";
  }
  return `${window.location.origin}${window.location.pathname.replace(
    /\/[^/]*$/,
    ""
  )}`;
}

export function getGiftSuggestionsUrl(personName?: string): string {
  const baseUrl = getBaseAppUrl();
  if (personName?.trim()) {
    const params = new URLSearchParams({ addFor: personName.trim() });
    return `${baseUrl}/#/gift-suggestions?${params.toString()}`;
  }
  return `${baseUrl}/#/gift-suggestions`;
}

/**
 * Normaliza telefone para o formato esperado pelo `https://wa.me/<digits>`.
 * - Remove caracteres não numéricos.
 * - Números brasileiros com DDD (10 ou 11 dígitos) sem `+` ganham automaticamente o DDI `55`.
 * - Retorna string vazia se não houver número válido.
 */
export function normalizeWhatsAppPhone(rawPhone?: string): string {
  if (!rawPhone) {
    return "";
  }

  const trimmed = rawPhone.trim();
  if (!trimmed) {
    return "";
  }

  const hasExplicitPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "").replace(/^0+/, "");

  if (digits.length < 8) {
    return "";
  }

  if (!hasExplicitPlus && (digits.length === 10 || digits.length === 11)) {
    return `55${digits}`;
  }

  return digits;
}

export interface BuildWhatsAppAssignmentParams {
  giverName: string;
  secretLink: string;
  phone?: string;
  fixedRulesText?: string;
  suggestionsUrl?: string;
}

export function buildWhatsAppAssignmentMessage({
  giverName,
  secretLink,
  fixedRulesText,
  suggestionsUrl,
}: Omit<BuildWhatsAppAssignmentParams, "phone">): string {
  const parts: string[] = [
    `Olá, *${giverName}*! 🎄🎁`,
    `O sorteio do nosso *Amigo Oculto* já saiu!`,
    `👉 Toque no seu link secreto abaixo para descobrir quem você tirou:\n${secretLink}`,
  ];

  if (fixedRulesText?.trim()) {
    parts.push(`📌 *Regras do Amigo Oculto:*\n${fixedRulesText.trim()}`);
  }

  if (suggestionsUrl?.trim()) {
    parts.push(
      `📝 *Cadastre suas sugestões de presente aqui:*\n${suggestionsUrl.trim()}`
    );
  }

  return parts.join("\n\n");
}

export function buildWhatsAppUrl(message: string, rawPhone?: string): string {
  const normalizedPhone = normalizeWhatsAppPhone(rawPhone);
  const encodedText = encodeURIComponent(message);

  if (normalizedPhone) {
    return `https://wa.me/${normalizedPhone}?text=${encodedText}`;
  }

  return `https://wa.me/?text=${encodedText}`;
}

export function buildWhatsAppAssignmentUrl(
  params: BuildWhatsAppAssignmentParams
): string {
  const message = buildWhatsAppAssignmentMessage(params);
  return buildWhatsAppUrl(message, params.phone);
}

export function buildWhatsAppGroupRulesMessage(
  fixedRulesText: string,
  suggestionsUrl?: string
): string {
  const parts: string[] = [`🎄 *Regras do nosso Amigo Oculto* 🎁`];

  if (fixedRulesText.trim()) {
    parts.push(fixedRulesText.trim());
  }

  if (suggestionsUrl?.trim()) {
    parts.push(
      `📝 *Lista de sugestões de presentes (cadastre as suas!):*\n${suggestionsUrl.trim()}`
    );
  }

  return parts.join("\n\n");
}
