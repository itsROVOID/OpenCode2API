import { sha256 } from "../protocol/sha256.js";

export const SESSION_COOKIE = "opencode_admin_session";
export const CRED_COOKIE = "opencode_admin_cred";
// 8 hours in milliseconds
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
// 8 hours in seconds
export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

export interface AdminSession {
  readonly username: string;
  readonly csrf: string;
  readonly expires: number;
}

export const sessions = new Map<string, AdminSession>();

let dynamicUsername: string | undefined;
let dynamicPassword: string | undefined;
let dynamicPasswordHash: string | undefined;

export function getExpectedUser(env?: Record<string, string | undefined>): string {
  return dynamicUsername ?? env?.ADMIN_USERNAME ?? "admin";
}

export function getExpectedPass(env?: Record<string, string | undefined>): string {
  return dynamicPassword ?? env?.ADMIN_PASSWORD ?? env?.WEBUI_PASSWORD ?? "";
}

export function getDynamicPasswordHash(): string | undefined {
  return dynamicPasswordHash;
}

export function setDynamicCredentials(
  username?: string,
  password?: string,
  passHash?: string,
): void {
  if (username !== undefined && username.trim() !== "") {
    dynamicUsername = username.trim();
  }
  if (password !== undefined && password !== "") {
    dynamicPassword = password;
  }
  if (passHash !== undefined && passHash !== "") {
    dynamicPasswordHash = passHash;
  }
}

export function isPasswordConfigured(
  env?: Record<string, string | undefined>,
  request?: Request,
): boolean {
  if (Boolean(env?.ADMIN_PASSWORD || env?.WEBUI_PASSWORD)) return true;
  if (Boolean(dynamicPassword || dynamicPasswordHash)) return true;
  if (request && getSavedCredFromRequest(request, env)) return true;
  return false;
}

export function getSessionSecret(env?: Record<string, string | undefined>): string {
  const pass = getExpectedPass(env);
  const user = getExpectedUser(env);
  const hash = dynamicPasswordHash ?? "";
  return `${user}:${pass}:${hash}:${env?.SESSION_SECRET ?? ""}`;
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

export function createSignedSessionToken(
  username: string,
  csrf: string,
  expires: number,
  secret: string,
): string {
  const payloadStr = JSON.stringify({ u: username, c: csrf, e: expires });
  const bytes = new TextEncoder().encode(payloadStr);
  let dataHex = "";
  for (const b of bytes) {
    dataHex += b.toString(16).padStart(2, "0");
  }
  const sig = hmacSha256(secret, dataHex);
  return `${dataHex}.${sig}`;
}

export function parseSignedToken(token: string, secret: string): AdminSession | undefined {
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
    const jsonStr = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(jsonStr) as { u?: string; c?: string; e?: number };
    if (typeof parsed.u !== "string" || typeof parsed.c !== "string" || typeof parsed.e !== "number") {
      return undefined;
    }
    if (Date.now() > parsed.e) {
      return undefined;
    }
    return {
      username: parsed.u,
      csrf: parsed.c,
      expires: parsed.e,
    };
  } catch {
    return undefined;
  }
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
    const [rawKey = "", rawVal = ""] = part.trim().split("=");
    if (rawKey) {
      cookies[rawKey.trim()] = decodeURIComponent(rawVal.trim());
    }
  }
  return cookies;
}

export function createSignedCredentialToken(
  username: string,
  passHash: string,
  secret: string,
): string {
  const payloadStr = JSON.stringify({ u: username, p: passHash });
  const bytes = new TextEncoder().encode(payloadStr);
  let dataHex = "";
  for (const b of bytes) dataHex += b.toString(16).padStart(2, "0");
  const sig = hmacSha256(secret, dataHex);
  return `${dataHex}.${sig}`;
}

export function parseSignedCredentialToken(
  token: string,
  secret: string,
): { username: string; passHash: string } | undefined {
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
    const jsonStr = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(jsonStr) as { u?: string; p?: string };
    if (typeof parsed.u === "string" && typeof parsed.p === "string") {
      return { username: parsed.u, passHash: parsed.p };
    }
  } catch {}
  return undefined;
}

export function getSavedCredFromRequest(
  request: Request,
  env?: Record<string, string | undefined>,
): { username: string; passHash: string } | undefined {
  const cookieHeader = request.headers.get("cookie");
  const cookies = parseCookies(cookieHeader);
  const credToken = cookies[CRED_COOKIE];
  if (!credToken) return undefined;
  const secret = `${env?.SESSION_SECRET ?? "opencode-default-secret"}`;
  const cred = parseSignedCredentialToken(credToken, secret);
  if (cred) {
    if (!dynamicUsername) dynamicUsername = cred.username;
    if (!dynamicPasswordHash) dynamicPasswordHash = cred.passHash;
    return cred;
  }
  return undefined;
}

export function getValidSession(
  request: Request,
  env?: Record<string, string | undefined>,
): AdminSession | undefined {
  if (!dynamicPassword && !dynamicPasswordHash) {
    getSavedCredFromRequest(request, env);
  }
  const cookieHeader = request.headers.get("cookie");
  const cookies = parseCookies(cookieHeader);
  const token =
    cookies[SESSION_COOKIE] ??
    request.headers.get("x-admin-token") ??
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) {
    return undefined;
  }

  // 1. Check in-memory session store
  const cached = sessions.get(token);
  if (cached) {
    if (Date.now() > cached.expires) {
      sessions.delete(token);
      return undefined;
    }
    return cached;
  }

  // 2. Validate stateless cryptographically signed token (survives isolate cold-starts)
  const secret = getSessionSecret(env);
  const parsed = parseSignedToken(token, secret);
  if (parsed) {
    // Cache into in-memory store for fast sub-millisecond retrieval on this isolate
    sessions.set(token, parsed);
    return parsed;
  }

  return undefined;
}
