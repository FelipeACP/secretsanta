import { GiftSuggestion, GiftSuggestionInput } from "../types";

const SPREADSHEET_ID = "1mCsBWYX3pDcCxBiHGf3L_FNtzQbXEDqBKUjb3cwhI3w";
const SHEET_NAME = "secretsanta";
const RANGE = "A2:F";
const API_KEY = "AIzaSyAN665U7JHjtJnBEVnvTsMZpBsbu60dsgE";

/**
 * Cole aqui a URL do Web App publicado no Google Apps Script (terminada em /exec)
 * ou defina a variável de ambiente VITE_GOOGLE_APPS_SCRIPT_URL.
 * Veja o passo a passo em: google-apps-script/README.md
 */
const DEFAULT_APPS_SCRIPT_URL =
  import.meta.env.VITE_GOOGLE_APPS_SCRIPT_URL?.trim() ||
  "https://script.google.com/macros/s/AKfycbx-TEejN37Ocj0MvpAzcbCJrrS2lD_L9QyMbfLuLK2aQD-bX_P95DIDuIeK4SlyhW3K/exec";

const LOCAL_STORAGE_SCRIPT_URL_KEY = "secretSantaAppsScriptUrl";

interface GoogleSheetsResponse {
  values?: string[][];
}

interface AppsScriptResponse<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
}

export function getAppsScriptUrl(): string {
  if (DEFAULT_APPS_SCRIPT_URL) {
    return DEFAULT_APPS_SCRIPT_URL;
  }
  try {
    return localStorage.getItem(LOCAL_STORAGE_SCRIPT_URL_KEY)?.trim() || "";
  } catch {
    return "";
  }
}

export function setCustomAppsScriptUrl(url: string): void {
  try {
    const trimmed = url.trim();
    if (trimmed) {
      localStorage.setItem(LOCAL_STORAGE_SCRIPT_URL_KEY, trimmed);
    } else {
      localStorage.removeItem(LOCAL_STORAGE_SCRIPT_URL_KEY);
    }
  } catch {
    // Ignore storage errors in private mode
  }
}

export function hasDefaultAppsScriptUrl(): boolean {
  return Boolean(DEFAULT_APPS_SCRIPT_URL);
}

export function hasWriteSupport(): boolean {
  return Boolean(getAppsScriptUrl());
}

export function normalizeExternalUrl(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) {
    return undefined;
  }
  if (/^javascript:/i.test(trimmed)) {
    return undefined;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

async function callAppsScript<T>(
  payload: Record<string, unknown>
): Promise<T> {
  const scriptUrl = getAppsScriptUrl();
  if (!scriptUrl) {
    throw new Error("Google Apps Script URL is not configured");
  }

  // Usamos text/plain para evitar preflight OPTIONS de CORS no Google Apps Script
  const response = await fetch(scriptUrl, {
    method: "POST",
    redirect: "follow",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Apps Script request failed: ${response.statusText}`);
  }

  const result: AppsScriptResponse<T> = await response.json();
  if (!result.ok) {
    throw new Error(result.error || "Apps Script returned an error");
  }

  return result.data as T;
}

export async function fetchGiftSuggestions(): Promise<GiftSuggestion[]> {
  const scriptUrl = getAppsScriptUrl();

  if (scriptUrl) {
    const separator = scriptUrl.includes("?") ? "&" : "?";
    const response = await fetch(
      `${scriptUrl}${separator}action=list&_t=${Date.now()}`,
      { redirect: "follow" }
    );

    if (!response.ok) {
      throw new Error(
        `Failed to fetch gift suggestions from Apps Script: ${response.statusText}`
      );
    }

    const result: AppsScriptResponse<GiftSuggestion[]> = await response.json();
    if (!result.ok) {
      throw new Error(result.error || "Failed to load suggestions");
    }

    return (result.data || []).map((item) => ({
      ...item,
      person: item.person?.trim() || "",
      gift: item.gift?.trim() || "",
      details: item.details?.trim() || "",
      link: normalizeExternalUrl(item.link),
    }));
  }

  // Fallback somente-leitura via Google Sheets API v4 enquanto o Apps Script não estiver configurado
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${SHEET_NAME}!${RANGE}?key=${API_KEY}`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      `Failed to fetch gift suggestions: ${response.statusText}`
    );
  }

  const data: GoogleSheetsResponse = await response.json();

  if (!data.values || data.values.length === 0) {
    return [];
  }

  // Columns: A=Timestamp, B=Person, C=Gift, D=Details, E=Link, F=ID
  return data.values
    .map((row, index) => ({ row, rowNumber: index + 2 }))
    .filter(({ row }) => {
      return row.length >= 3 && row[1]?.trim() && row[2]?.trim();
    })
    .map(({ row, rowNumber }) => ({
      id: row[5]?.trim() || `sheet-row-${rowNumber}`,
      timestamp: row[0] || "",
      person: row[1]?.trim() || "",
      gift: row[2]?.trim() || "",
      details: row[3]?.trim() || "",
      link: normalizeExternalUrl(row[4]),
    }));
}

export async function createGiftSuggestion(
  input: GiftSuggestionInput
): Promise<GiftSuggestion> {
  const created = await callAppsScript<GiftSuggestion>({
    action: "create",
    suggestion: {
      person: input.person.trim(),
      gift: input.gift.trim(),
      details: input.details?.trim() || "",
      link: normalizeExternalUrl(input.link) || "",
    },
  });

  return {
    ...created,
    link: normalizeExternalUrl(created.link),
  };
}

export async function updateGiftSuggestion(
  id: string,
  input: GiftSuggestionInput
): Promise<GiftSuggestion> {
  const updated = await callAppsScript<GiftSuggestion>({
    action: "update",
    id,
    suggestion: {
      person: input.person.trim(),
      gift: input.gift.trim(),
      details: input.details?.trim() || "",
      link: normalizeExternalUrl(input.link) || "",
    },
  });

  return {
    ...updated,
    link: normalizeExternalUrl(updated.link),
  };
}

export async function deleteGiftSuggestion(id: string): Promise<void> {
  await callAppsScript<void>({
    action: "delete",
    id,
  });
}
