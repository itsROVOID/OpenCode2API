import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { Config } from "../../types/config.js";
import { fingerprintSecret, maskSecret } from "../../config/secrets.js";

// The name of the session cookie.
export const SESSION_COOKIE = "opencode2api_session";

// The number of minutes a session stays valid (8 hours).
export const DEFAULT_SESSION_TTL_MINUTES = 480;

// The maximum number of sessions the store holds.
const MAX_SESSIONS = 2048;

// The length of the session token and the CSRF token, in bytes.
const SESSION_TOKEN_BYTES = 32;
const CSRF_TOKEN_BYTES = 24;

// The session record.
export interface AdminSession {
  username: string;
  authVersion: string;
  csrf: string;
  expires: number;
}

// SessionStore holds the admin sessions. The raw token is never stored, only
// its digest.
export class SessionStore {
  private readonly sessions = new Map<string, AdminSession>();
  private readonly changeListeners = new Set<() => void>();

  // onChange registers a listener invoked whenever sessions are created, renewed, or dropped.
  onChange(listener: () => void): () => void {
    this.changeListeners.add(listener);
    return () => {
      this.changeListeners.delete(listener);
    };
  }

  private notifyChange(): void {
    for (const listener of this.changeListeners) {
      listener();
    }
  }

  // create issues a new session and returns its token and CSRF token.
  create(username: string, authVersion: string, ttlMinutes: number): {
    token: string;
    csrf: string;
  } {
    if (this.sessions.size >= MAX_SESSIONS) {
      this.evictOldest();
    }
    const token = randomToken(SESSION_TOKEN_BYTES);
    const csrf = randomToken(CSRF_TOKEN_BYTES);
    const minutes =
      Number.isFinite(ttlMinutes) && ttlMinutes > 0
        ? ttlMinutes
        : DEFAULT_SESSION_TTL_MINUTES;
    const expires = Date.now() + minutes * 60_000;
    this.sessions.set(digest(token), {
      username,
      authVersion,
      csrf,
      expires,
    });
    this.notifyChange();
    return { token, csrf };
  }

  // renew extends a valid session's expiration time and returns the updated record.
  renew(token: string, ttlMinutes: number): AdminSession | undefined {
    const session = this.get(token);
    if (session === undefined) {
      return undefined;
    }
    const minutes =
      Number.isFinite(ttlMinutes) && ttlMinutes > 0
        ? ttlMinutes
        : DEFAULT_SESSION_TTL_MINUTES;
    session.expires = Date.now() + minutes * 60_000;
    this.notifyChange();
    return session;
  }

  // get returns the session a token belongs to, or undefined when it is
  // unknown or expired.
  get(token: string): AdminSession | undefined {
    if (token === "") {
      return undefined;
    }
    const key = digest(token);
    const session = this.sessions.get(key);
    if (session === undefined) {
      return undefined;
    }
    if (session.expires <= Date.now()) {
      this.sessions.delete(key);
      return undefined;
    }
    return session;
  }

  // drop removes a session.
  drop(token: string): void {
    if (this.sessions.delete(digest(token))) {
      this.notifyChange();
    }
  }

  // dropAll removes every session, which a password change forces.
  dropAll(): void {
    if (this.sessions.size > 0) {
      this.sessions.clear();
      this.notifyChange();
    }
  }

  // count reports how many sessions the store holds.
  count(): number {
    return this.sessions.size;
  }

  // exportState returns all non-expired sessions for persistence.
  exportState(): Record<string, AdminSession> {
    const records: Record<string, AdminSession> = {};
    const now = Date.now();
    for (const [key, session] of this.sessions) {
      if (session.expires > now) {
        records[key] = { ...session };
      }
    }
    return records;
  }

  // restoreState loads persistent sessions, pruning expired entries.
  restoreState(state: Record<string, AdminSession>): void {
    const now = Date.now();
    this.sessions.clear();
    if (!state || typeof state !== "object") {
      return;
    }
    for (const [key, session] of Object.entries(state)) {
      if (
        session &&
        typeof session.username === "string" &&
        typeof session.authVersion === "string" &&
        typeof session.csrf === "string" &&
        typeof session.expires === "number" &&
        session.expires > now
      ) {
        this.sessions.set(key, { ...session });
      }
    }
  }

  // evictOldest removes the session that expires first.
  private evictOldest(): void {
    let oldestKey = "";
    let oldest = Number.POSITIVE_INFINITY;
    for (const [key, session] of this.sessions) {
      if (session.expires < oldest) {
        oldest = session.expires;
        oldestKey = key;
      }
    }
    if (oldestKey !== "") {
      this.sessions.delete(oldestKey);
    }
  }
}

// randomToken returns a base64url token of the requested byte length.
export function randomToken(bytes: number): string {
  return randomBytes(bytes).toString("base64url");
}

// digest returns the hex SHA-256 of a token.
export function digest(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// constantTimeEquals compares two secrets without leaking their length.
export function constantTimeEquals(left: string, right: string): boolean {
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

// authVersionOf returns the version a session's credentials carry. Changing
// the password changes the version and invalidates every session.
export function authVersionOf(config: Config): string {
  return fingerprintSecret(config.webui.password_hash ?? config.webui.password ?? "");
}

// maskSecretValue masks a secret for display.
export function maskSecretValue(value: string): string {
  return maskSecret(value);
}
