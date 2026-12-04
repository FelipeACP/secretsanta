import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  createGiftSuggestion,
  deleteGiftSuggestion,
  fetchGiftSuggestions,
  normalizeExternalUrl,
  setCustomAppsScriptUrl,
  updateGiftSuggestion,
} from "./googleSheets";

describe("googleSheets utils", () => {
  const storage = new Map<string, string>();

  beforeEach(() => {
    storage.clear();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, val: string) => storage.set(key, val),
      removeItem: (key: string) => storage.delete(key),
    });
    vi.restoreAllMocks();
  });

  describe("normalizeExternalUrl", () => {
    it("returns undefined for empty or unsafe urls", () => {
      expect(normalizeExternalUrl("")).toBeUndefined();
      expect(normalizeExternalUrl("   ")).toBeUndefined();
      expect(normalizeExternalUrl("javascript:alert(1)")).toBeUndefined();
    });

    it("preserves http/https urls and prepends https:// when missing", () => {
      expect(normalizeExternalUrl("https://amazon.com.br/item")).toBe(
        "https://amazon.com.br/item"
      );
      expect(normalizeExternalUrl("amazon.com.br/item")).toBe(
        "https://amazon.com.br/item"
      );
    });
  });

  it("fetches and normalizes suggestions from Apps Script when configured", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        data: [
          {
            id: "uuid-1",
            timestamp: "2025-12-01",
            person: " Felipe ",
            gift: " Livro Duna ",
            details: " Capa dura ",
            link: "amazon.com.br/duna",
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", mockFetch);

    const list = await fetchGiftSuggestions();
    expect(list).toEqual([
      {
        id: "uuid-1",
        timestamp: "2025-12-01",
        person: "Felipe",
        gift: "Livro Duna",
        details: "Capa dura",
        link: "https://amazon.com.br/duna",
      },
    ]);
  });

  it("performs create, update, and delete via Google Apps Script using CORS-safe text/plain POST", async () => {
    setCustomAppsScriptUrl("https://script.google.com/macros/s/test/exec");

    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: {
            id: "uuid-1",
            timestamp: "2026-12-04T10:00:00Z",
            person: "Maria",
            gift: "Caneca",
            details: "Cerâmica",
            link: "https://loja.com/caneca",
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: {
            id: "uuid-1",
            timestamp: "2026-12-04T10:00:00Z",
            person: "Maria",
            gift: "Caneca Térmica",
            details: "Preta",
            link: "",
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true }),
      });

    vi.stubGlobal("fetch", mockFetch);

    const created = await createGiftSuggestion({
      person: "Maria",
      gift: "Caneca",
      details: "Cerâmica",
      link: "loja.com/caneca",
    });

    expect(created.id).toBe("uuid-1");
    expect(created.link).toBe("https://loja.com/caneca");
    expect(mockFetch.mock.calls[0][1]).toMatchObject({
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
    });

    const updated = await updateGiftSuggestion("uuid-1", {
      person: "Maria",
      gift: "Caneca Térmica",
      details: "Preta",
    });
    expect(updated.gift).toBe("Caneca Térmica");
    expect(updated.link).toBeUndefined();

    await deleteGiftSuggestion("uuid-1");
    expect(JSON.parse(mockFetch.mock.calls[2][1].body)).toEqual({
      action: "delete",
      id: "uuid-1",
    });
  });
});
