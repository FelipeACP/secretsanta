import { decryptCompactBytes, encryptCompactBytes } from "./crypto";
import { ReceiverData } from "../types";

const ESCAPE_CHAR = "\x10";
const PHRASE_DICTIONARY: ReadonlyArray< readonly [string, string] > = [
  ["\x11", " sugestões de presente no site para ajudar quem tirou você!"],
  ["\x12", " sugestão de presente no site para ajudar quem tirou você!"],
  ["\x13", "\nGuarde segredo até o dia da revelação."],
  ["\x14", "Guarde segredo até o dia da revelação."],
  ["\x15", "Cadastre pelo menos "],
  ["\x16", "💰 Valor: "],
  ["\x17", "📅 Data: "],
  ["\x18", "📍 Local: "],
  ["\x19", "R$ "],
];

const TOKEN_TO_PHRASE = new Map<string, string>(PHRASE_DICTIONARY);

const MAGIC_RAW = 0xa0;
const MAGIC_DEFLATE = 0xa1;
const MAGIC_SIG = 0x53;

export function compressPhrases(input: string): string {
  // Escape literal control chars \x10..\x19 first so transformation is 100% bijective
  let escaped = "";
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code >= 0x10 && code <= 0x19) {
      escaped += ESCAPE_CHAR + input[i];
    } else {
      escaped += input[i];
    }
  }

  for (const [token, phrase] of PHRASE_DICTIONARY) {
    escaped = escaped.split(phrase).join(token);
  }

  return escaped;
}

export function decompressPhrases(compressed: string): string {
  let out = "";
  for (let i = 0; i < compressed.length; i++) {
    const ch = compressed[i];
    if (ch === ESCAPE_CHAR) {
      if (i + 1 >= compressed.length) {
        throw new Error("Malformed escaped sequence");
      }
      out += compressed[++i];
    } else if (TOKEN_TO_PHRASE.has(ch)) {
      out += TOKEN_TO_PHRASE.get(ch)!;
    } else {
      out += ch;
    }
  }
  return out;
}

function writeVarUint(out: number[], value: number) {
  let v = value >>> 0;
  while (v >= 0x80) {
    out.push((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  out.push(v);
}

function readVarUint(
  bytes: Uint8Array,
  offset: number
): [value: number, nextOffset: number] {
  let result = 0;
  let shift = 0;
  let pos = offset;

  while (pos < bytes.length) {
    const byte = bytes[pos++];
    result |= (byte & 0x7f) << shift;
    if ((byte & 0x80) === 0) {
      return [result >>> 0, pos];
    }
    shift += 7;
    if (shift > 28) {
      throw new Error("VarUint overflow");
    }
  }

  throw new Error("Unexpected end of buffer reading VarUint");
}

function serializeFields(fields: string[]): Uint8Array {
  const encoder = new TextEncoder();
  const encodedFields = fields.map((f) => encoder.encode(f));
  const out: number[] = [encodedFields.length];

  for (const fieldBytes of encodedFields) {
    writeVarUint(out, fieldBytes.length);
    for (let i = 0; i < fieldBytes.length; i++) {
      out.push(fieldBytes[i]);
    }
  }

  return new Uint8Array(out);
}

function deserializeFields(bytes: Uint8Array): string[] {
  if (bytes.length < 1) {
    throw new Error("Empty payload");
  }

  const decoder = new TextDecoder();
  const count = bytes[0];
  if (count < 2 || count > 4) {
    throw new Error("Invalid field count");
  }

  const fields: string[] = [];
  let offset = 1;

  for (let i = 0; i < count; i++) {
    const [len, nextOffset] = readVarUint(bytes, offset);
    if (nextOffset + len > bytes.length) {
      throw new Error("Truncated field");
    }
    fields.push(decoder.decode(bytes.subarray(nextOffset, nextOffset + len)));
    offset = nextOffset + len;
  }

  if (offset !== bytes.length) {
    throw new Error("Trailing bytes in payload");
  }

  return fields;
}

async function tryDeflateRaw(data: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === "undefined") {
    return null;
  }
  try {
    const stream = new Blob([new Uint8Array(data)]).stream().pipeThrough(
      new CompressionStream("deflate-raw")
    );
    const ab = await new Response(stream).arrayBuffer();
    return new Uint8Array(ab);
  } catch {
    return null;
  }
}

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("DecompressionStream is not supported in this browser");
  }
  const stream = new Blob([new Uint8Array(data)]).stream().pipeThrough(
    new DecompressionStream("deflate-raw")
  );
  const ab = await new Response(stream).arrayBuffer();
  return new Uint8Array(ab);
}

export interface CompactPairingPayload {
  giver: string;
  receiver: ReceiverData;
  instructions: string | null;
}

export async function encodeCompactPairingToken(
  giver: string,
  receiver: string,
  receiverHint?: string,
  instructions?: string
): Promise<string> {
  const cleanHint = receiverHint?.trim() || "";
  const cleanInstructions = instructions?.trim() || "";

  const fields = [giver, receiver];
  if (cleanHint || cleanInstructions) {
    fields.push(cleanHint);
  }
  if (cleanInstructions) {
    fields.push(compressPhrases(cleanInstructions));
  }

  const rawBody = serializeFields(fields);
  const deflated =
    rawBody.length >= 48 ? await tryDeflateRaw(rawBody) : null;

  const useDeflate = Boolean(deflated && deflated.length + 2 < rawBody.length);
  const chosenBody = useDeflate ? deflated! : rawBody;

  const framed = new Uint8Array(2 + chosenBody.length);
  framed[0] = useDeflate ? MAGIC_DEFLATE : MAGIC_RAW;
  framed[1] = MAGIC_SIG;
  framed.set(chosenBody, 2);

  return encryptCompactBytes(framed);
}

export async function decodeCompactPairingToken(
  token: string
): Promise<CompactPairingPayload> {
  const framed = await decryptCompactBytes(token);
  if (
    framed.length < 3 ||
    framed[1] !== MAGIC_SIG ||
    (framed[0] !== MAGIC_RAW && framed[0] !== MAGIC_DEFLATE)
  ) {
    throw new Error("Invalid compact pairing token");
  }

  const body =
    framed[0] === MAGIC_DEFLATE
      ? await inflateRaw(framed.subarray(2))
      : framed.subarray(2);

  const fields = deserializeFields(body);
  const [giver, receiverName, rawHint = "", rawInstructions = ""] = fields;

  return {
    giver,
    receiver: {
      name: receiverName,
      hint: rawHint || undefined,
    },
    instructions: rawInstructions ? decompressPhrases(rawInstructions) : null,
  };
}

export async function generateAssignmentLink(
  giver: string,
  receiver: string,
  receiverHint?: string,
  instructions?: string
) {
  const baseUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${window.location.pathname.replace(
          /\/[^/]*$/,
          ""
        )}`
      : "";

  const token = await encodeCompactPairingToken(
    giver,
    receiver,
    receiverHint,
    instructions
  );

  return `${baseUrl}/#/p/${token}`;
}

export function generateCSV(assignments: [string, string][]) {
  const csvContent = assignments
    .map(([giver, receiver]) => `${giver}\t${receiver}`)
    .join("\n");
  return `Giver\tReceiver\n${csvContent}`;
}
