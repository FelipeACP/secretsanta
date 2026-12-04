import { describe, expect, it } from "vitest";
import {
  compressPhrases,
  decodeCompactPairingToken,
  decompressPhrases,
  encodeCompactPairingToken,
  generateAssignmentLink,
} from "./links";

describe("compact pairing links", () => {
  it("round-trips phrase compression losslessly including emojis and accents", () => {
    const original =
      "💰 Valor: R$ 400 a R$ 450\n" +
      "📅 Data: 24/12\n" +
      "📍 Local: Casa da Vó\n\n" +
      "Cadastre pelo menos uma sugestão de presente no site para ajudar quem tirou você!\n" +
      "Guarde segredo até o dia da revelação.";

    const compressed = compressPhrases(original);
    expect(compressed.length).toBeLessThan(original.length / 2);
    expect(decompressPhrases(compressed)).toBe(original);
  });

  it("encodes and decodes simple giver/receiver pairs into a very short token", async () => {
    const token = await encodeCompactPairingToken("Felipe", "Maria");
    expect(token.length).toBeLessThan(36);
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);

    const decoded = await decodeCompactPairingToken(token);
    expect(decoded).toEqual({
      giver: "Felipe",
      receiver: { name: "Maria", hint: undefined },
      instructions: null,
    });
  });

  it("dramatically shortens full rules + hints URL compared to legacy query params", async () => {
    const instructions =
      "💰 Valor: R$ 400 a R$ 450\n" +
      "📅 Data: 24/12\n" +
      "📍 Local: Casa da Vó\n\n" +
      "Cadastre pelo menos uma sugestão de presente no site para ajudar quem tirou você!\n" +
      "Guarde segredo até o dia da revelação.";

    const url = await generateAssignmentLink(
      "Felipe",
      "João Pedro",
      "Camiseta G ou livros de ficção",
      instructions
    );

    expect(url).toContain("/#/p/");
    // Legacy URL was ~410+ chars; compact URL stays well under 180 chars even with hint + full rules
    expect(url.length).toBeLessThan(180);

    const token = url.split("/#/p/")[1];
    const decoded = await decodeCompactPairingToken(token);
    expect(decoded).toEqual({
      giver: "Felipe",
      receiver: {
        name: "João Pedro",
        hint: "Camiseta G ou livros de ficção",
      },
      instructions,
    });
  });

  it("rejects corrupted tokens", async () => {
    await expect(decodeCompactPairingToken("abc")).rejects.toThrow();
    await expect(
      decodeCompactPairingToken("AAAAAAAAAAAAAAAAAAAA")
    ).rejects.toThrow();
  });
});
