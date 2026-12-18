import { sha256 } from "../protocol/sha256.js";

export function isSecureRequest(request: Request): boolean {
  const cfVisitor = request.headers.get("cf-visitor");
  if (cfVisitor && cfVisitor.includes('"scheme":"https"')) {
    return true;
  }
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

export function buildCookie(
  name: string,
  value: string,
  maxAgeSeconds: number,
  secure: boolean,
): string {
  const parts = [
    `${name}=${value}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function hmacSha256(keyStr: string, message: string): string {
  const enc = new TextEncoder();
  const key = enc.encode(keyStr);
  const msg = enc.encode(message);
  const blockSize = 64;
  const k = new Uint8Array(blockSize);
  if (key.length > blockSize) {
    k.set(sha256(key));
  } else {
    k.set(key);
  }
  const oKeyPad = new Uint8Array(blockSize);
  const iKeyPad = new Uint8Array(blockSize);
  for (let i = 0; i < blockSize; i++) {
    oKeyPad[i] = (k[i] ?? 0) ^ 0x5c;
    iKeyPad[i] = (k[i] ?? 0) ^ 0x36;
  }
  const inner = new Uint8Array(blockSize + msg.length);
  inner.set(iKeyPad);
  inner.set(msg, blockSize);
  const innerHash = sha256(inner);

  const outer = new Uint8Array(blockSize + innerHash.length);
  outer.set(oKeyPad);
  outer.set(innerHash, blockSize);
  const outerHash = sha256(outer);

  let hex = "";
  for (const b of outerHash) {
    hex += b.toString(16).padStart(2, "0");
  }
  return hex;
}

export function randomToken(len = 24): string {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let hex = "";
  for (const b of bytes) {
    hex += b.toString(16).padStart(2, "0");
  }
  return hex;
}

export function constantTimeStringEquals(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function parseCookies(cookieHeader: string | null): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) {
    return cookies;
  }
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const rawVal = trimmed.slice(eq + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch {
      cookies[key] = rawVal;
    }
  }
  return cookies;
}

export function signPayload(payload: Record<string, unknown>, secret: string): string {
  const payloadStr = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(payloadStr);
  let dataHex = "";
  for (const b of bytes) {
    dataHex += b.toString(16).padStart(2, "0");
  }
  const sig = hmacSha256(secret, dataHex);
  return `${dataHex}.${sig}`;
}

export function verifyPayload(token: string, secret: string): Record<string, unknown> | undefined {
  if (!secret) return undefined;
  const dot = token.indexOf(".");
  if (dot === -1) return undefined;
  const dataHex = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!dataHex || !sig) return undefined;
  const expectedSig = hmacSha256(secret, dataHex);
  if (!constantTimeStringEquals(sig, expectedSig)) return undefined;
  try {
    const bytes = new Uint8Array(dataHex.length / 2);
    for (let i = 0; i < dataHex.length; i += 2) {
      bytes[i / 2] = parseInt(dataHex.slice(i, i + 2), 16);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
}
