import {
  buildCookie,
  constantTimeStringEquals,
  hmacSha256,
  isSecureRequest,
  parseCookies,
  randomToken,
  signPayload,
  verifyPayload,
} from "./session-crypto.js";

export {
  buildCookie,
  constantTimeStringEquals,
  hmacSha256,
  isSecureRequest,
  parseCookies,
  randomToken,
};

export const SESSION_COOKIE = "opencode_admin_session";
export const CRED_COOKIE = "opencode_admin_cred";
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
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
let dynamicCredVersion = "v1";
let dynamicSecret: string | undefined;
let dynamicPassSalt: string | undefined;

export function getExpectedUser(env?: Record<string, string | undefined>): string {
  return dynamicUsername ?? env?.ADMIN_USERNAME ?? "admin";
}

export function getExpectedPass(env?: Record<string, string | undefined>): string {
  return dynamicPassword ?? env?.ADMIN_PASSWORD ?? env?.WEBUI_PASSWORD ?? "";
}

export function getDynamicPasswordHash(): string | undefined {
  return dynamicPasswordHash;
}

export function getDynamicCredVersion(): string {
  return dynamicCredVersion;
}

export function getDynamicPassSalt(): string | undefined {
  return dynamicPassSalt;
}

export function setDynamicPassSalt(salt?: string): void {
  dynamicPassSalt = salt && salt !== "" ? salt : undefined;
}

export function getDynamicSessionSecret(): string | undefined {
  return dynamicSecret;
}

export function setDynamicSessionSecret(secret?: string): void {
  dynamicSecret = secret && secret !== "" ? secret : undefined;
}

export function setDynamicCredentials(
  username?: string,
  password?: string,
  passHash?: string,
  credVersion?: string,
): void {
  if (username !== undefined) {
    dynamicUsername = username.trim() !== "" ? username.trim() : undefined;
  }
  if (password !== undefined) {
    dynamicPassword = password !== "" ? password : undefined;
  }
  if (passHash !== undefined) {
    dynamicPasswordHash = passHash !== "" ? passHash : undefined;
  }
  if (credVersion !== undefined && credVersion !== "") {
    dynamicCredVersion = credVersion;
  }
  if (!dynamicUsername && !dynamicPassword && !dynamicPasswordHash) {
    dynamicSecret = undefined;
    dynamicPassSalt = undefined;
    dynamicCredVersion = "v1";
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
  const envPass = env?.ADMIN_PASSWORD ?? env?.WEBUI_PASSWORD ?? "";
  const envSecret = env?.SESSION_SECRET ?? "";
  const hash = dynamicPasswordHash ?? "";
  if (!envPass && !envSecret && !hash) {
    return "";
  }
  const user = getExpectedUser(env);
  if (!envSecret && !envPass && !dynamicSecret) {
    dynamicSecret = randomToken(16);
  }
  return `${user}:${envPass}:${hash}:${dynamicCredVersion}:${envSecret || dynamicSecret || ""}`;
}

export function createSignedSessionToken(
  username: string,
  csrf: string,
  expires: number,
  secret: string,
): string {
  return signPayload({ u: username, c: csrf, e: expires }, secret);
}

export function parseSignedToken(token: string, secret: string): AdminSession | undefined {
  const parsed = verifyPayload(token, secret);
  if (!parsed) return undefined;
  const u = parsed["u"];
  const c = parsed["c"];
  const e = parsed["e"];
  if (typeof u !== "string" || typeof c !== "string" || typeof e !== "number") {
    return undefined;
  }
  if (Date.now() > e) {
    return undefined;
  }
  return { username: u, csrf: c, expires: e };
}

export function createSignedCredentialToken(
  username: string,
  passHash: string,
  secret: string,
  version = "v1",
): string {
  return signPayload({ u: username, p: passHash, v: version }, secret);
}

export function parseSignedCredentialToken(
  token: string,
  secret: string,
): { username: string; passHash: string; version: string } | undefined {
  const parsed = verifyPayload(token, secret);
  if (!parsed) return undefined;
  const u = parsed["u"];
  const p = parsed["p"];
  const v = parsed["v"];
  if (typeof u === "string" && typeof p === "string") {
    return { username: u, passHash: p, version: typeof v === "string" && v ? v : "v1" };
  }
  return undefined;
}

export function getSavedCredFromRequest(
  request: Request,
  env?: Record<string, string | undefined>,
): { username: string; passHash: string; version: string } | undefined {
  const secret = env?.SESSION_SECRET;
  if (!secret) return undefined;
  const cookieHeader = request.headers.get("cookie");
  const cookies = parseCookies(cookieHeader);
  const credToken = cookies[CRED_COOKIE];
  if (!credToken) return undefined;
  const cred = parseSignedCredentialToken(credToken, secret);
  if (cred) {
    if (!dynamicUsername) dynamicUsername = cred.username;
    if (!dynamicPasswordHash) dynamicPasswordHash = cred.passHash;
    if (dynamicCredVersion === "v1" && cred.version) dynamicCredVersion = cred.version;
    return cred;
  }
  return undefined;
}

export function getValidSession(
  request: Request,
  env?: Record<string, string | undefined>,
): AdminSession | undefined {
  if (!env?.ADMIN_PASSWORD && !env?.WEBUI_PASSWORD && !dynamicPassword && !dynamicPasswordHash) {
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

  const cached = sessions.get(token);
  if (cached) {
    if (Date.now() > cached.expires) {
      sessions.delete(token);
      return undefined;
    }
    return cached;
  }

  const secret = getSessionSecret(env);
  const parsed = parseSignedToken(token, secret);
  if (parsed) {
    sessions.set(token, parsed);
    return parsed;
  }

  return undefined;
}
