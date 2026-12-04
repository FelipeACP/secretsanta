// Use a consistent key (this is just for obfuscation, not security)
const ENCRYPTION_KEY_BYTES = new Uint8Array([
  132, 41, 242, 153, 104, 87, 23, 190,
  54, 187, 224, 176, 15, 198, 167, 249,
  89, 120, 78, 45, 12, 201, 156, 34,
  165, 43, 98, 133, 251, 49, 176, 88
]);

let cachedKey: CryptoKey | null = null;
let cachedCtrKey: CryptoKey | null = null;

function getWebCrypto(): Crypto {
  return globalThis.crypto;
}

export async function getEncryptionKey(): Promise<CryptoKey> {
  if (cachedKey) return cachedKey;
  
  cachedKey = await getWebCrypto().subtle.importKey(
    "raw",
    ENCRYPTION_KEY_BYTES,
    { name: "AES-GCM" },
    false, // not extractable
    ["encrypt", "decrypt"]
  );
  
  return cachedKey;
}

async function getCtrEncryptionKey(): Promise<CryptoKey> {
  if (cachedCtrKey) return cachedCtrKey;

  cachedCtrKey = await getWebCrypto().subtle.importKey(
    "raw",
    ENCRYPTION_KEY_BYTES,
    { name: "AES-CTR" },
    false,
    ["encrypt", "decrypt"]
  );

  return cachedCtrKey;
}

export function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function fromBase64Url(str: string): Uint8Array {
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export async function encryptCompactBytes(plainBytes: Uint8Array): Promise<string> {
  const key = await getCtrEncryptionKey();
  const nonce = getWebCrypto().getRandomValues(new Uint8Array(4));
  const counter = new Uint8Array(16);
  counter.set(nonce, 0);

  const encrypted = await getWebCrypto().subtle.encrypt(
    {
      name: "AES-CTR",
      counter,
      length: 64,
    },
    key,
    new Uint8Array(plainBytes)
  );

  const encryptedBytes = new Uint8Array(encrypted);
  const combined = new Uint8Array(nonce.length + encryptedBytes.length);
  combined.set(nonce, 0);
  combined.set(encryptedBytes, nonce.length);
  return toBase64Url(combined);
}

export async function decryptCompactBytes(token: string): Promise<Uint8Array> {
  const combined = fromBase64Url(token);
  if (combined.length < 6) {
    throw new Error("Invalid compact token");
  }

  const nonce = combined.slice(0, 4);
  const encryptedBytes = combined.slice(4);
  const counter = new Uint8Array(16);
  counter.set(nonce, 0);

  const key = await getCtrEncryptionKey();
  const decrypted = await getWebCrypto().subtle.decrypt(
    {
      name: "AES-CTR",
      counter,
      length: 64,
    },
    key,
    encryptedBytes
  );

  return new Uint8Array(decrypted);
}

export async function encryptText(text: string): Promise<string> {
  const key = await getEncryptionKey();
  const encodedText = new TextEncoder().encode(text);
  const iv = getWebCrypto().getRandomValues(new Uint8Array(12));
  
  const encryptedData = await getWebCrypto().subtle.encrypt(
    {
      name: "AES-GCM",
      iv
    },
    key,
    encodedText
  );

  // Combine IV and encrypted data
  const combined = new Uint8Array(iv.length + new Uint8Array(encryptedData).length);
  combined.set(iv);
  combined.set(new Uint8Array(encryptedData), iv.length);
  
  return btoa(String.fromCharCode(...combined));
}

export async function decryptText(encryptedText: string): Promise<string> {
  try {
    const key = await getEncryptionKey();
    const combined = Uint8Array.from(atob(encryptedText), c => c.charCodeAt(0));
    
    // Split IV and data
    const iv = combined.slice(0, 12);
    const encryptedData = combined.slice(12);

    const decrypted = await getWebCrypto().subtle.decrypt(
      {
        name: "AES-GCM",
        iv
      },
      key,
      encryptedData
    );

    return new TextDecoder().decode(decrypted);
  } catch (error) {
    console.error('Decryption error:', error);
    throw new Error('Failed to decrypt text');
  }
} 