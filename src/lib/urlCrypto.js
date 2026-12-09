import CryptoJS from "crypto-js";

// Synchronous AES-CBC obfuscation for URL query params.
// This is OBFUSCATION, not security — the key is in the bundle. Its purpose is
// to keep internal IDs (vendor request id, emp_code) out of the
// visible address bar. Authorization must still be enforced server-side.

const SECRET = CryptoJS.enc.Utf8.parse("URL_VAS_2026_SK1"); // 16 chars = AES-128
const IV = CryptoJS.enc.Utf8.parse("URL_VAS_2026_SK1");

// Keys whose values should be encrypted when building URLs and decrypted when reading them.
// Anything NOT in this set passes through untouched (e.g. `tab`, `from`).
const ENCRYPTED_KEYS = new Set([
  "id",
  "vendor_id",
  "vendorId",
  "emp_code",
  "empCode",
]);

export function isEncryptedKey(key) {
  return ENCRYPTED_KEYS.has(key);
}

function toUrlSafeBase64(b64) {
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromUrlSafeBase64(str) {
  let b64 = str.replace(/-/g, "+").replace(/_/g, "/");
  while (b64.length % 4) b64 += "=";
  return b64;
}

export function encryptParam(value) {
  if (value === null || value === undefined || value === "") return "";
  const encrypted = CryptoJS.AES.encrypt(String(value), SECRET, {
    iv: IV,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  });
  return toUrlSafeBase64(encrypted.toString());
}

export function decryptParam(value) {
  if (value === null || value === undefined || value === "") return "";
  const raw = String(value);
  try {
    const decrypted = CryptoJS.AES.decrypt(fromUrlSafeBase64(raw), SECRET, {
      iv: IV,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });
    const text = decrypted.toString(CryptoJS.enc.Utf8);
    // Only trust the decrypted value if it round-trips back to the exact input ciphertext.
    // A plain value (e.g. "115") decrypts to non-empty garbage; the round-trip check rejects it
    // so we fall back to the raw input instead of returning garbage.
    if (text && encryptParam(text) === raw) return text;
    return raw;
  } catch {
    return raw;
  }
}

// Build a URL with encrypted ID-bearing params. Non-sensitive keys (view, tab, …) pass through.
export function buildUrl(path, params = {}) {
  const qs = Object.entries(params)
    .filter(([, v]) => v !== null && v !== undefined && v !== "")
    .map(([k, v]) => {
      const encoded = ENCRYPTED_KEYS.has(k) ? encryptParam(v) : String(v);
      return `${encodeURIComponent(k)}=${encodeURIComponent(encoded)}`;
    })
    .join("&");
  return qs ? `${path}?${qs}` : path;
}

// Read a param from Next.js useSearchParams() — decrypts if the key is in the encrypt list.
export function getParam(searchParams, key) {
  const raw = searchParams?.get ? searchParams.get(key) : null;
  if (raw === null || raw === undefined) return null;
  return ENCRYPTED_KEYS.has(key) ? decryptParam(raw) : raw;
}