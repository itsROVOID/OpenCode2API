// src/protocol/sha256.ts
var K = new Uint32Array([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
function sha256(input) {
  const h = new Uint32Array([
    1779033703,
    3144134277,
    1013904242,
    2773480762,
    1359893119,
    2600822924,
    528734635,
    1541459225
  ]);
  const bitLength = input.length * 8;
  const paddedLength = Math.ceil((input.length + 9) / 64) * 64;
  const block = new Uint8Array(paddedLength);
  block.set(input);
  block[input.length] = 128;
  const view = new DataView(block.buffer);
  view.setUint32(paddedLength - 4, bitLength >>> 0, false);
  view.setUint32(paddedLength - 8, Math.floor(bitLength / 4294967296), false);
  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLength; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15] ?? 0, 7) ^ (rotr(w[i - 15] ?? 0, 18) ^ (w[i - 15] ?? 0) >>> 3);
      const s1 = rotr(w[i - 2] ?? 0, 17) ^ (rotr(w[i - 2] ?? 0, 19) ^ (w[i - 2] ?? 0) >>> 10);
      w[i] = (w[i - 16] ?? 0) + s0 + (w[i - 7] ?? 0) + s1 >>> 0;
    }
    let a = h[0] ?? 0;
    let b = h[1] ?? 0;
    let c = h[2] ?? 0;
    let d = h[3] ?? 0;
    let e = h[4] ?? 0;
    let f = h[5] ?? 0;
    let g = h[6] ?? 0;
    let hh = h[7] ?? 0;
    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = e & f ^ ~e & g;
      const temp1 = hh + S1 + ch + (K[i] ?? 0) + (w[i] ?? 0) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = a & b ^ a & c ^ b & c;
      const temp2 = S0 + maj >>> 0;
      hh = g;
      g = f;
      f = e;
      e = d + temp1 >>> 0;
      d = c;
      c = b;
      b = a;
      a = temp1 + temp2 >>> 0;
    }
    h[0] = (h[0] ?? 0) + a >>> 0;
    h[1] = (h[1] ?? 0) + b >>> 0;
    h[2] = (h[2] ?? 0) + c >>> 0;
    h[3] = (h[3] ?? 0) + d >>> 0;
    h[4] = (h[4] ?? 0) + e >>> 0;
    h[5] = (h[5] ?? 0) + f >>> 0;
    h[6] = (h[6] ?? 0) + g >>> 0;
    h[7] = (h[7] ?? 0) + hh >>> 0;
  }
  const digest = new Uint8Array(32);
  const digestView = new DataView(digest.buffer);
  for (let i = 0; i < 8; i += 1) {
    digestView.setUint32(i * 4, h[i] ?? 0, false);
  }
  return digest;
}
function rotr(value, bits) {
  return (value >>> bits | value << 32 - bits) >>> 0;
}
function sha256Hex(input) {
  return toHex(sha256(utf8(input)));
}
function sha256Bytes(input) {
  return sha256(utf8(input));
}
function toHex(bytes) {
  let out = "";
  for (const byte of bytes) {
    out += byte.toString(16).padStart(2, "0");
  }
  return out;
}
function utf8(input) {
  return new TextEncoder().encode(input);
}
function randomBytes(size) {
  const bytes = new Uint8Array(size);
  crypto.getRandomValues(bytes);
  return bytes;
}

// src/protocol/identity.ts
var BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
var CANONICAL_SESSION_PATTERN = /^ses_[0-9a-f]{12}[0-9A-Za-z]{14}$/;
var DESCENDING_TIME_PART_PATTERN = /^[0-9a-f]{9}f[c-f][0-9a-f]$/;
var CLAUDE_CODE_SESSION_PATTERN = /_session_([0-9A-Fa-f-]{36})$/;
function isOfficialSessionID(signal) {
  return CANONICAL_SESSION_PATTERN.test(signal) && DESCENDING_TIME_PART_PATTERN.test(signal.slice(4, 16));
}
function canonicalSessionID(signal) {
  if (isOfficialSessionID(signal)) {
    return signal;
  }
  const sum = sha256Bytes(`ses\0${signal}`);
  const timePart = descendingTimePart(sum.subarray(0, 6));
  const randomPart = base62Fixed(sum.subarray(6, 16), 14);
  return `ses_${timePart}${randomPart}`;
}
function descendingTimePart(hash) {
  const current = (BigInt(hash[0] ?? 0) << 28n | BigInt(hash[1] ?? 0) << 20n | BigInt(hash[2] ?? 0) << 12n | BigInt(hash[3] ?? 0) << 4n | BigInt(hash[4] ?? 0) >> 4n) << 12n;
  const withCounter = current | 1n;
  const inverted = ~withCounter & 0xffffffffffffn;
  return inverted.toString(16).padStart(12, "0");
}
function base62Fixed(bytes, width) {
  let value = 0n;
  for (const byte of bytes) {
    value = value << 8n | BigInt(byte);
  }
  const base = 62n;
  const out = new Array(width);
  for (let i = width - 1; i >= 0; i--) {
    const remainder = value % base;
    value /= base;
    out[i] = BASE62[Number(remainder)] ?? "0";
  }
  return out.join("");
}
function randomBase62(length) {
  const bytes = randomBytes(length);
  let out = "";
  for (const byte of bytes) {
    out += BASE62[byte % 62];
  }
  return out;
}
var ascendingLast = 0n;
var ascendingCounter = 0n;
function ascendingID(prefix, now = Date.now()) {
  const ms = BigInt(now);
  if (ms !== ascendingLast) {
    ascendingLast = ms;
    ascendingCounter = 0n;
  }
  ascendingCounter += 1n;
  const value = BigInt.asUintN(48, ms << 12n | ascendingCounter);
  const timePart = value.toString(16).padStart(12, "0");
  return `${prefix}_${timePart}${randomBase62(14)}`;
}
function mintFreshSessionID(now = Date.now()) {
  const ms = BigInt(now);
  if (ms !== ascendingLast) {
    ascendingLast = ms;
    ascendingCounter = 0n;
  }
  ascendingCounter = ascendingCounter + 1n & 0xfffn;
  if (ascendingCounter === 0n) {
    ascendingCounter = 1n;
  }
  const raw = ms << 12n | ascendingCounter;
  const inverted = ~raw & 0xffffffffffffn;
  const timePart = inverted.toString(16).padStart(12, "0");
  return `ses_${timePart}${randomBase62(14)}`;
}
function randomID(prefix, size) {
  return `${prefix}_${toHex(randomBytes(size))}`;
}
function asPrefix(id, prefix) {
  if (id.startsWith(`${prefix}_`)) {
    return id;
  }
  let trimmed = id;
  for (const current of ["chatcmpl_", "resp_", "msg_"]) {
    if (trimmed.startsWith(current)) {
      trimmed = trimmed.slice(current.length);
    }
  }
  return `${prefix}_${trimmed}`;
}
function claudeCodeSessionID(userId) {
  if (!userId) {
    return "";
  }
  const match = CLAUDE_CODE_SESSION_PATTERN.exec(userId);
  if (match?.[1]) {
    return match[1];
  }
  try {
    const value = JSON.parse(userId);
    if (typeof value === "object" && value !== null && !Array.isArray(value) && typeof value.session_id === "string") {
      return value.session_id;
    }
  } catch {
  }
  return "";
}
function scopedSessionID(scope, signal) {
  if (isOfficialSessionID(signal)) {
    return signal;
  }
  const seeded = scope ? `${scope}\0${signal}` : signal;
  return canonicalSessionID(seeded);
}

// src/protocol/json-util.ts
function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function stringAt(value, ...path) {
  let current = value;
  for (const key of path) {
    if (!isPlainObject(current)) {
      return "";
    }
    current = current[key];
  }
  return typeof current === "string" ? current : "";
}
function boolAt(value, ...path) {
  let current = value;
  for (const key of path) {
    if (!isPlainObject(current)) {
      return void 0;
    }
    current = current[key];
  }
  return typeof current === "boolean" ? current : void 0;
}
function mapAt(value, ...path) {
  let current = value;
  for (const key of path) {
    if (!isPlainObject(current)) {
      return {};
    }
    current = current[key];
  }
  return isPlainObject(current) ? current : {};
}
function sliceAt(value, ...path) {
  let current = value;
  for (const key of path) {
    if (!isPlainObject(current)) {
      return [];
    }
    current = current[key];
  }
  return Array.isArray(current) ? current : [];
}
function anyAt(value, ...path) {
  let current = value;
  for (const key of path) {
    if (!isPlainObject(current)) {
      return void 0;
    }
    current = current[key];
  }
  return current;
}
function intAt(value, ...path) {
  const found = anyAt(value, ...path);
  return typeof found === "number" ? Math.trunc(found) : 0;
}
function firstAny(...values) {
  for (const value of values) {
    if (value !== void 0 && value !== null) {
      return value;
    }
  }
  return void 0;
}
function firstString(...values) {
  for (const value of values) {
    if (value) {
      return value.trim();
    }
  }
  return "";
}
function put(target, key, value) {
  if (value === void 0 || value === null) {
    return;
  }
  target[key] = value;
}

// src/protocol/request-identity.ts
function headerValue(headers, name) {
  const value = headers[name];
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }
  return typeof value === "string" ? value : "";
}
function conversationSeed(body) {
  const prelude = [];
  for (const field of ["system", "instructions"]) {
    if (body[field] !== void 0 && body[field] !== null) {
      prelude.push(body[field]);
    }
  }
  const first = firstUserTurn(body, prelude);
  if (first === void 0) {
    return "";
  }
  try {
    return JSON.stringify([...prelude, first]);
  } catch {
    return "";
  }
}
function firstUserTurn(body, prelude) {
  const input = body["input"];
  if (typeof input === "string" && input !== "") {
    return input;
  }
  for (const field of ["messages", "input"]) {
    for (const raw of sliceAt(body, field)) {
      if (!isPlainObject(raw)) {
        continue;
      }
      const role = stringAt(raw, "role");
      if (role === "system" || role === "developer") {
        prelude.push(raw["content"]);
      } else if (role === "user") {
        const content = raw["content"];
        if (content !== void 0 && content !== null) {
          return content;
        }
      }
    }
  }
  return void 0;
}
function turnFingerprint(count, content) {
  let encoded;
  try {
    encoded = JSON.stringify(content) ?? "";
  } catch {
    encoded = String(content);
  }
  const sum = sha256Bytes(encoded);
  return `${count}:${toHex(sum.subarray(0, 8))}`;
}
function carriesToolResult(content) {
  if (!Array.isArray(content)) {
    return false;
  }
  return content.some(
    (block) => isPlainObject(block) && stringAt(block, "type") === "tool_result"
  );
}
function userTurn(body) {
  const input = body["input"];
  if (typeof input === "string" && input !== "") {
    return turnFingerprint(1, input);
  }
  let count = 0;
  let last;
  for (const field of ["messages", "input"]) {
    for (const raw of sliceAt(body, field)) {
      if (!isPlainObject(raw) || stringAt(raw, "role") !== "user") {
        continue;
      }
      if (carriesToolResult(raw["content"])) {
        continue;
      }
      count += 1;
      last = raw["content"];
    }
  }
  if (count === 0) {
    return "";
  }
  return turnFingerprint(count, last);
}
var MESSAGE_TTL_MS = 6 * 60 * 60 * 1e3;
var MESSAGE_STORE_LIMIT = 8192;
var MessageStore = class {
  turns = /* @__PURE__ */ new Map();
  latest = /* @__PURE__ */ new Map();
  idFor(session, turn, now) {
    const key = `${session}\0${turn}`;
    let entry = turn ? this.turns.get(key) : this.latest.get(session);
    if (!entry || now - entry.seen > MESSAGE_TTL_MS) {
      entry = { id: ascendingID("msg", now), seen: now };
    }
    entry.seen = now;
    if (turn) {
      this.turns.set(key, entry);
    }
    this.latest.set(session, entry);
    if (this.turns.size > MESSAGE_STORE_LIMIT || this.latest.size > MESSAGE_STORE_LIMIT) {
      this.prune(now);
    }
    return entry.id;
  }
  prune(now) {
    for (const [key, entry] of this.turns) {
      if (now - entry.seen > MESSAGE_TTL_MS) {
        this.turns.delete(key);
      }
    }
    for (const [key, entry] of this.latest) {
      if (now - entry.seen > MESSAGE_TTL_MS) {
        this.latest.delete(key);
      }
    }
    while (this.turns.size > MESSAGE_STORE_LIMIT * 3 / 4) {
      const oldest = this.turns.keys().next();
      if (oldest.done) {
        break;
      }
      this.turns.delete(oldest.value);
    }
    while (this.latest.size > MESSAGE_STORE_LIMIT * 3 / 4) {
      const oldest = this.latest.keys().next();
      if (oldest.done) {
        break;
      }
      this.latest.delete(oldest.value);
    }
  }
};
var userMessages = new MessageStore();
function userMessageID(headers, body, session) {
  const header = headerValue(headers, "x-opencode-request");
  if (MESSAGE_ID.test(header)) {
    return header;
  }
  return userMessages.idFor(session, userTurn(body), Date.now());
}
var MESSAGE_ID = /^msg_[0-9a-f]{12}[0-9A-Za-z]{14}$/;
function deriveRequestIDs(headers, body, scope) {
  const signal = firstString(
    headerValue(headers, "x-opencode-session"),
    headerValue(headers, "x-opencode-session-id"),
    headerValue(headers, "x-session-affinity"),
    headerValue(headers, "x-session-id"),
    headerValue(headers, "session_id"),
    headerValue(headers, "conversation-id"),
    headerValue(headers, "conversation_id"),
    stringAt(body, "conversation_id"),
    stringAt(body, "metadata", "session_id"),
    claudeCodeSessionID(stringAt(body, "metadata", "user_id"))
  );
  let effective = signal;
  if (!effective) {
    effective = conversationSeed(body);
  }
  if (!effective) {
    effective = stringAt(body, "previous_response_id");
  }
  if (!effective || effective === "{}") {
    effective = randomID("fallback", 16);
  }
  const session = scopedSessionID(scope, effective);
  let projectSignal = firstString(
    headerValue(headers, "x-opencode-project"),
    stringAt(body, "metadata", "project_id")
  );
  if (!projectSignal) {
    projectSignal = "opencode2api:default-project";
    if (scope) {
      projectSignal += `:${scope}`;
    }
  }
  const parentSession = firstString(
    headerValue(headers, "x-parent-session-id"),
    stringAt(body, "metadata", "parent_session_id")
  );
  return {
    session,
    request: randomID("req", 16),
    message: userMessageID(headers, body, session),
    project: projectSignal,
    parentSession
  };
}

// src/config/version.ts
var APP_VERSION = "1.2.2";
var GITHUB_REPO = "itsROVOID/OpenCode2API";
var NPM_PACKAGE = "opencode2api-proxy";
var CF_API_TOKEN_CREATE_URL = "https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=%5B%7B%22key%22%3A%22workers_scripts%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22account_settings%22%2C%22type%22%3A%22read%22%7D%5D&name=OpenCode2API-Updater&accountId=*";

// src/webui/theme.ts
var THEME_TOKENS = `
:root {
  color-scheme: light dark;
}

:root,
.dark,
[data-theme="dark"] {
  color-scheme: dark;

  /* Theme Colors (Dark Mode) */
  --accent: oklch(96.19% 0.0000 0.00);
  --accent-hover: oklch(90.00% 0.0000 0.00);
  --accent-foreground: oklch(15.00% 0.0000 0.00);
  --background: oklch(12.00% 0.0000 0.00);
  --border: oklch(28.00% 0.0000 0.00);
  --danger: #ef4444;
  --danger-hover: #dc2626;
  --danger-foreground: #ffffff;
  --default: oklch(27.40% 0.0000 0.00);
  --default-foreground: oklch(99.11% 0 0);
  --field-background: oklch(21.03% 0.0000 0.00);
  --field-border: transparent;
  --field-foreground: oklch(99.11% 0.0000 0.00);
  --field-placeholder: oklch(70.50% 0.0000 0.00);
  --focus: oklch(96.19% 0.0000 0.00);
  --foreground: oklch(99.11% 0.0000 0.00);
  --muted: oklch(70.50% 0.0000 0.00);
  --overlay: oklch(21.03% 0.0000 0.00);
  --overlay-foreground: oklch(99.11% 0 0);
  --scrollbar: oklch(70.50% 0.0000 0.00);
  --segment: oklch(39.64% 0.0000 0.00);
  --segment-foreground: oklch(99.11% 0 0);
  --separator: oklch(25.00% 0.0000 0.00);
  --success: oklch(73.29% 0.1935 120.35);
  --success-foreground: oklch(21.03% 0.0059 120.35);
  --surface: oklch(21.03% 0.0000 0.00);
  --surface-foreground: oklch(99.11% 0.0000 0.00);
  --surface-secondary: oklch(25.70% 0.0000 0.00);
  --surface-secondary-foreground: oklch(99.11% 0.0000 0.00);
  --surface-tertiary: oklch(27.21% 0.0000 0.00);
  --surface-tertiary-foreground: oklch(99.11% 0.0000 0.00);
  --warning: oklch(82.03% 0.1388 45.88);
  --warning-foreground: oklch(21.03% 0.0059 45.88);
  --backdrop: rgba(0, 0, 0, 0.75);

  /* Border Radius */
  --radius: 1rem;
  --field-radius: 0.75rem;
  --disabled-opacity: 0.5;

  /* Backwards-compatibility aliases */
  --bg: var(--background);
  --bg-subtle: var(--surface-secondary);
  --surface-2: var(--surface-secondary);
  --text-1: var(--foreground);
  --text-2: var(--muted);
  --text-3: color-mix(in srgb, var(--muted) 65%, transparent);
  --border-1: var(--border);
  --border-2: var(--separator);
  --inverse-bg: var(--accent);
  --inverse-text: var(--accent-foreground);
  --inverse-hover: var(--accent-hover);
  --focus-ring: color-mix(in srgb, var(--accent) 30%, transparent);
  --ok: var(--success);
  --warn: var(--warning);
  --warn-bg: color-mix(in srgb, var(--warning) 15%, transparent);
  --bad: var(--danger);
  --bad-bg: color-mix(in srgb, var(--danger) 15%, transparent);

  /* Typography, scaling and layout */
  --fs-xs: 12px;
  --fs-sm: 13px;
  --fs-md: 14px;
  --fs-lg: 16px;
  --fs-xl: 20px;
  --fs-2xl: 24px;
  --fs-3xl: 30px;
  --sp-1: 4px;
  --sp-2: 8px;
  --sp-3: 12px;
  --sp-4: 16px;
  --sp-5: 20px;
  --sp-6: 24px;
  --sp-8: 32px;
  --sp-10: 40px;
  --sp-12: 48px;
  --r-sm: 6px;
  --r-md: 10px;
  --r-lg: 16px;
  --r-full: 9999px;
  --sidebar-w: 240px;
  --content-max: 1280px;
}

.light,
[data-theme="light"] {
  color-scheme: light;

  /* Theme Colors (Greyscale Light Mode) */
  --accent: oklch(0.20 0.0000 0.00);
  --accent-hover: oklch(0.28 0.0000 0.00);
  --accent-foreground: oklch(0.99 0.0000 0.00);
  --background: oklch(0.99 0.0000 0.00);
  --border: oklch(0.88 0.0000 0.00);
  --danger: #ef4444;
  --danger-hover: #dc2626;
  --danger-foreground: #ffffff;
  --default: oklch(0.92 0.0000 0.00);
  --default-foreground: oklch(0.18 0.0000 0.00);
  --field-background: oklch(0.95 0.0000 0.00);
  --field-border: oklch(0.86 0.0000 0.00);
  --field-foreground: oklch(0.15 0.0000 0.00);
  --field-placeholder: oklch(0.50 0.0000 0.00);
  --focus: oklch(0.20 0.0000 0.00);
  --foreground: oklch(0.18 0.0000 0.00);
  --muted: oklch(0.48 0.0000 0.00);
  --overlay: oklch(1.00 0.0000 0.00);
  --overlay-foreground: oklch(0.18 0.0000 0.00);
  --scrollbar: oklch(0.70 0.0000 0.00);
  --segment: oklch(0.91 0.0000 0.00);
  --segment-foreground: oklch(0.18 0.0000 0.00);
  --separator: oklch(0.90 0.0000 0.00);
  --success: oklch(62.00% 0.1700 138.00);
  --success-foreground: #ffffff;
  --surface: oklch(0.96 0.0000 0.00);
  --surface-foreground: oklch(0.18 0.0000 0.00);
  --surface-secondary: oklch(0.93 0.0000 0.00);
  --surface-secondary-foreground: oklch(0.18 0.0000 0.00);
  --surface-tertiary: oklch(0.90 0.0000 0.00);
  --surface-tertiary-foreground: oklch(0.18 0.0000 0.00);
  --warning: oklch(75.00% 0.1500 55.00);
  --warning-foreground: oklch(0.20 0.0059 45.88);
  --backdrop: rgba(0, 0, 0, 0.35);

  /* Backwards-compatibility aliases for Light Mode */
  --bg: var(--background);
  --bg-subtle: var(--surface-secondary);
  --surface-2: var(--surface-secondary);
  --text-1: var(--foreground);
  --text-2: var(--muted);
  --text-3: color-mix(in srgb, var(--muted) 65%, transparent);
  --border-1: var(--border);
  --border-2: var(--separator);
  --inverse-bg: var(--accent);
  --inverse-text: var(--accent-foreground);
  --inverse-hover: var(--accent-hover);
  --focus-ring: color-mix(in srgb, var(--accent) 30%, transparent);
  --ok: var(--success);
  --warn: var(--warning);
  --warn-bg: color-mix(in srgb, var(--warning) 15%, transparent);
  --bad: var(--danger);
  --bad-bg: color-mix(in srgb, var(--danger) 15%, transparent);
}
`;

// src/webui/styles-base.ts
var WEBUI_STYLES_BASE = `
* { box-sizing: border-box; margin: 0; padding: 0; }
::selection { background: #ffffff !important; color: #121212 !important; }
::-moz-selection { background: #ffffff !important; color: #121212 !important; }

html, body {
  height: 100%;
  background: var(--background);
  color: var(--foreground);
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  font-size: var(--fs-md);
  font-weight: 400;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--muted) 40%, transparent) transparent;
}

* {
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--muted) 40%, transparent) transparent;
}
::-webkit-scrollbar { width: 4px; height: 4px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--muted) 35%, transparent); border-radius: 4px; }
::-webkit-scrollbar-thumb:hover { background: var(--muted); }

a { color: var(--foreground); text-decoration: none; }
a:hover { color: var(--accent); }

code, pre, .mono {
  font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
  font-size: var(--fs-sm);
}

#layout {
  display: flex;
  min-height: 100%;
  width: 100%;
}

#sidebar {
  width: var(--sidebar-w);
  flex: 0 0 var(--sidebar-w);
  background: var(--background);
  border: none;
  border-right: 1px solid var(--separator);
  padding: var(--sp-6) var(--sp-3);
  position: sticky;
  top: 0;
  height: 100vh;
  max-height: 100vh;
  align-self: flex-start;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-sizing: border-box;
}

#main-area {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  min-width: 0;
  width: 100%;
}

.sidebar-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 0 var(--sp-2) var(--sp-3); margin-bottom: 6px; min-height: 28px;
}
#brand {
  display: flex; align-items: center; font-size: var(--fs-lg);
  font-weight: 600; letter-spacing: -0.015em; color: var(--foreground);
}
.sidebar-toggle-btn {
  position: fixed; top: 24px; left: calc(var(--sidebar-w) - 44px); z-index: 50;
  display: inline-flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; border-radius: var(--r-sm); background: transparent;
  border: none; color: var(--muted); cursor: pointer;
  transition: left 0.25s cubic-bezier(0.16, 1, 0.3, 1), top 0.25s cubic-bezier(0.16, 1, 0.3, 1), background 120ms ease, color 120ms ease;
  padding: 0; flex-shrink: 0;
}
.sidebar-toggle-btn:hover { background: var(--surface-secondary); color: var(--foreground); }
body.sidebar-collapsed .sidebar-toggle-btn { left: 24px; top: 24px; }

.sidebar-profile {
  display: flex; align-items: center; gap: 10px; padding: 6px 10px;
  margin: 0 4px var(--sp-4); border-radius: var(--r-md); cursor: pointer;
  background: transparent; transition: background 120ms ease; user-select: none;
}
.sidebar-profile:hover { background: var(--surface-secondary); }
.profile-orb {
  position: relative; width: 34px; height: 34px; border-radius: 50%;
  overflow: hidden; flex-shrink: 0; box-shadow: 0 0 14px rgba(168, 85, 247, 0.4);
}
.orb-inner {
  position: absolute; inset: -50%; width: 200%; height: 200%;
  background: conic-gradient(from 0deg, #6366f1, #a855f7, #ec4899, #06b6d4, #6366f1);
  animation: orb-spin 6s linear infinite; filter: blur(4px);
}
@keyframes orb-spin {
  0% { transform: rotate(0deg) scale(1); }
  50% { transform: rotate(180deg) scale(1.08); }
  100% { transform: rotate(360deg) scale(1); }
}
.profile-meta { display: flex; flex-direction: column; min-width: 0; gap: 2px; }
.profile-name { font-size: 13px; font-weight: 600; color: var(--foreground); line-height: 1.2; }
.profile-badge {
  align-self: flex-start; font-size: 10px; font-weight: 600;
  text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); line-height: 1;
}
.sidebar-footer { padding-top: var(--sp-4); }
.nav-group { margin-bottom: var(--sp-4); }
.nav-group h3 {
  font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em;
  color: var(--muted); padding: 0 var(--sp-3) var(--sp-2);
}
.nav-item {
  display: flex; align-items: center; gap: 10px; padding: 8px 14px; margin-bottom: 4px;
  border-radius: var(--r-full); color: var(--muted); font-size: 13px; font-weight: 500;
  border: none; background: transparent; transition: all 120ms ease; user-select: none;
  cursor: pointer; text-decoration: none;
}
.nav-item .nav-icon {
  width: 16px; height: 16px; stroke: currentColor; opacity: 0.75; flex-shrink: 0;
  transition: opacity 120ms ease;
}
.nav-item:hover { background: var(--surface-secondary); color: var(--foreground); }
.nav-item:hover .nav-icon { opacity: 1; }
.nav-external-icon { margin-left: auto; opacity: 0.6; color: var(--muted); transition: all 120ms ease; }
.nav-item:hover .nav-external-icon { opacity: 1; color: var(--foreground); }
.nav-item.active { background: var(--surface-secondary); color: var(--foreground); font-weight: 600; }
.nav-item.active .nav-icon { opacity: 1; stroke-width: 2.2; }
.logout-btn {
  width: 100%; justify-content: flex-start; text-align: left; padding: 10px 14px; margin-bottom: 0;
}
.logout-btn:hover { background: color-mix(in srgb, #ef4444 14%, transparent); color: #ef4444; }

.password-wrap {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
}
.password-wrap input { padding-right: 38px; }
.password-toggle {
  position: absolute; right: 8px; background: transparent; border: none;
  padding: 4px; cursor: pointer; color: var(--muted); border-radius: 4px;
  display: inline-flex; align-items: center; justify-content: center;
}
.password-toggle:hover { color: var(--foreground); }
.password-toggle svg { width: 16px; height: 16px; }

#content {
  flex: 1 1 auto;
  width: 100%;
  max-width: var(--content-max, 1280px);
  margin: 0 auto;
  padding: 32px 36px 48px;
  min-width: 0;
  transition: max-width 0.22s cubic-bezier(0.16, 1, 0.3, 1);
}

body.sidebar-collapsed #content {
  max-width: calc(var(--content-max, 1280px) + var(--sidebar-w, 240px));
}

#mobile-nav { display: none; }
#sidebar-backdrop { display: none; }

@media (max-width: 768px) {
  body.drawer-open { overflow: hidden; }
  .sidebar-toggle-btn { display: none !important; }

  #mobile-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 56px;
    padding: 0 var(--sp-4);
    position: sticky;
    top: 0;
    z-index: 45;
    background: rgba(18, 18, 18, 0.88);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border-bottom: 1px solid var(--separator);
  }

  .mobile-brand {
    font-size: var(--fs-md);
    font-weight: 600;
    color: var(--foreground);
  }

  #menu-toggle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: var(--r-md);
    background: transparent !important;
    border: none !important;
    box-shadow: none !important;
    color: #ffffff !important;
    cursor: pointer;
    transition: transform 120ms ease, opacity 120ms ease;
  }
  #menu-toggle svg { fill: currentColor !important; }
  #menu-toggle:active { transform: scale(0.95); }

  #sidebar-backdrop {
    display: block; position: fixed; inset: 0; background: var(--backdrop);
    backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
    z-index: 50; opacity: 0; pointer-events: none;
    transition: opacity 0.25s cubic-bezier(0.16, 1, 0.3, 1);
  }

  body.drawer-open #sidebar-backdrop { opacity: 1; pointer-events: auto; }

  #sidebar {
    position: fixed; top: 0; left: 0; bottom: 0; z-index: 55;
    width: min(280px, 82vw); transform: translateX(-100%);
    transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    box-shadow: 0 0 32px rgba(0, 0, 0, 0.7);
    border-right: 1px solid var(--separator); overflow-y: auto; padding-bottom: var(--sp-6);
  }

  body.drawer-open #sidebar { transform: translateX(0); }
  #content { padding: var(--sp-4) var(--sp-4) var(--sp-10); }
}

@media (min-width: 769px) {
  #mobile-nav { display: none !important; }
  #sidebar-backdrop { display: none !important; }
  #sidebar {
    position: sticky;
    top: 0;
    height: 100vh;
    max-height: 100vh;
    align-self: flex-start;
    transform: none !important;
    margin-left: 0;
    transition: margin-left 0.25s cubic-bezier(0.16, 1, 0.3, 1),
                border-color 0.25s ease;
  }
  body.sidebar-collapsed #sidebar {
    margin-left: calc(-1 * var(--sidebar-w));
    border-right-color: transparent;
  }
}
`;

// src/webui/styles-components.ts
var WEBUI_STYLES_COMPONENTS = `
.page-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-4);
  margin-bottom: var(--sp-6);
  flex-wrap: wrap;
}

.page-head h1 {
  font-size: var(--fs-2xl);
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--foreground);
}

.page-head p {
  color: var(--muted);
  font-size: 13px;
  font-weight: 500;
  margin-top: 4px;
}

.card {
  background: var(--surface);
  border: none;
  border-radius: var(--radius);
  padding: 24px;
  margin-bottom: 20px;
  box-shadow: none;
}

.catalog-section, .catalog-card {
  margin-bottom: 24px;
}

.catalog-section h2 {
  font-size: var(--fs-lg);
  font-weight: 600;
  margin-bottom: 16px;
  color: var(--foreground);
}

.card:has(.table-container) {
  padding: 0;
  overflow: hidden;
}

.card:has(.table-container) > h2 {
  padding: 20px 24px 16px;
  margin-bottom: 0;
}

.card h2 {
  font-size: var(--fs-lg);
  font-weight: 600;
  letter-spacing: -0.01em;
  margin-bottom: 18px;
  color: var(--foreground);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-2);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.grid-stats-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

@media (min-width: 900px) {
  .grid-stats-row {
    grid-template-columns: repeat(4, 1fr);
  }
}

@media (max-width: 600px) {
  .grid {
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  }
}

.stat {
  background: var(--surface);
  border: none;
  border-radius: var(--radius);
  padding: 20px 22px;
  box-shadow: none;
  transition: background 150ms ease;
}

.stat:hover { background: color-mix(in srgb, var(--surface) 95%, white); }

.stat .label {
  color: var(--muted);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  font-weight: 600;
  margin-bottom: 8px;
}

.stat .value {
  font-size: 28px;
  font-weight: 600;
  letter-spacing: -0.025em;
  color: var(--foreground);
  line-height: 1.15;
}

.stat .sub {
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
  margin-top: 8px;
}

button, .btn {
  appearance: none;
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--sp-2);
  border: none;
  background: var(--surface-secondary);
  color: var(--foreground);
  border-radius: var(--field-radius);
  padding: 8px 18px;
  font-size: 13px;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  transition: transform 120ms ease, background 120ms ease, box-shadow 120ms ease;
  user-select: none;
  white-space: nowrap;
  outline: none;
}

button:hover, .btn:hover {
  background: var(--surface-tertiary);
  color: var(--foreground);
}

button:active:not(:disabled), .btn:active:not(:disabled) {
  transform: scale(0.97);
}

button:focus-visible, .btn:focus-visible, input:not(.search-input):focus-visible,
select:focus-visible, textarea:focus-visible {
  outline: 1px solid var(--focus);
  outline-offset: 1px;
}

button.primary, .btn.primary {
  background: var(--accent);
  color: var(--accent-foreground);
  font-weight: 600;
}

button.primary:hover, .btn.primary:hover {
  background: var(--accent-hover);
}

button.ghost, .btn.ghost {
  background: var(--surface-secondary);
  color: var(--foreground);
}

button.ghost:hover, .btn.ghost:hover {
  background: var(--surface-tertiary);
}

button.danger, .btn.danger {
  background: var(--danger);
  color: var(--danger-foreground);
  font-weight: 600;
}

button.danger:hover, .btn.danger:hover {
  background: var(--danger-hover);
}

button:disabled, .btn:disabled {
  opacity: var(--disabled-opacity);
  cursor: not-allowed;
  transform: none !important;
}

button.sm, .btn.sm {
  padding: 5px 12px;
  font-size: 12px;
  border-radius: 8px;
}

input, select, textarea {
  width: 100%;
  background: var(--surface-secondary);
  border: none;
  border-radius: var(--field-radius);
  color: var(--foreground);
  padding: 10px 14px;
  font-size: 13px;
  font-weight: 500;
  font-family: inherit;
  outline: none;
  transition: background 150ms ease, box-shadow 150ms ease;
}

select {
  cursor: pointer;
  appearance: none;
  background-color: rgba(22, 22, 22, 0.78);
  backdrop-filter: blur(28px) saturate(190%);
  -webkit-backdrop-filter: blur(28px) saturate(190%);
  border: 1px solid rgba(255, 255, 255, 0.08);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='rgba(255,255,255,0.55)' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 12px center;
  padding-right: 34px;
}

select option {
  background: #181818;
  color: var(--foreground);
  padding: 8px 12px;
}

input:not(.search-input):hover:not(:disabled), textarea:hover:not(:disabled) { background: var(--surface-tertiary); }
select:hover:not(:disabled) { background-color: var(--surface-tertiary); }

input:not(.search-input):focus, select:focus, textarea:focus {
  background: var(--surface-tertiary);
  box-shadow: 0 0 0 1px var(--focus);
}

textarea { min-height: 140px; resize: vertical; line-height: 1.5; }
input::placeholder, textarea::placeholder { color: var(--muted); font-size: 13px; font-weight: 500; opacity: 1; }

.field { margin-bottom: var(--sp-4); }
.field label {
  display: block; font-size: 11px; text-transform: uppercase;
  letter-spacing: 0.07em; font-weight: 600; color: var(--muted); margin-bottom: 8px;
}
.field .hint { color: var(--muted); font-size: 12px; margin-top: 4px; font-weight: 500; }

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--sp-3);
  margin-top: var(--sp-5);
}

.row { display: flex; gap: var(--sp-3); flex-wrap: wrap; align-items: center; }
.row > * { flex: 1 1 200px; }
.row > .shrink { flex: 0 0 auto; }

.badge {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px;
  border-radius: var(--r-full); font-size: 12px; font-weight: 500;
  border: none; background: var(--surface-secondary); color: var(--foreground);
  white-space: nowrap; line-height: 1.4;
}

.badge::before {
  content: ""; display: inline-block; width: 6px; height: 6px;
  border-radius: 50%; background: currentColor;
}

.badge.ok { color: var(--success); background: color-mix(in srgb, var(--success) 16%, transparent); }
.badge.warn { color: var(--warning); background: color-mix(in srgb, var(--warning) 16%, transparent); }
.badge.bad { color: var(--danger); background: color-mix(in srgb, var(--danger) 16%, transparent); }
`;

// src/webui/styles-connection.ts
var WEBUI_STYLES_CONNECTION = `
.connection-card {
  padding: 20px 24px;
  margin-bottom: 20px;
}

.connection-card h2 {
  margin-bottom: 14px;
}

.connection-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 5px 0;
  flex-wrap: wrap;
}

.connection-label {
  flex: 0 0 88px;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  font-weight: 600;
  color: var(--muted);
}

.connection-value {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 1 1 260px;
  min-width: 0;
  background: var(--surface-secondary);
  border-radius: var(--field-radius);
  padding: 4px 10px;
}

.connection-code {
  flex: 1 1 auto;
  min-width: 0;
  overflow-x: auto;
  white-space: nowrap;
  font-size: 12px;
  color: var(--foreground);
  scrollbar-width: thin;
}

.connection-value .copy-btn {
  margin-left: 2px;
  flex: 0 0 auto;
}
`;

// src/webui/styles-toolbar.ts
var WEBUI_STYLES_TOOLBAR = `
.search-box {
  position: relative;
  display: flex;
  align-items: center;
  height: 36px;
  width: 36px;
  border-radius: 50%;
  background: var(--surface-secondary);
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
  transition: width 0.28s cubic-bezier(0.16, 1, 0.3, 1), border-radius 0.28s ease, background 0.15s ease;
  overflow: hidden;
  cursor: pointer;
}
.search-box.expanded, .search-box:focus-within {
  width: 220px;
  border-radius: var(--field-radius);
  background: #181818;
  cursor: default;
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
}
.search-input {
  width: 100%;
  height: 100%;
  padding: 8px 12px 8px 34px;
  font-size: 13px;
  font-weight: 500;
  background: transparent !important;
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
  color: var(--foreground);
  opacity: 0;
  transition: opacity 0.2s ease;
  pointer-events: none;
}
.search-box.expanded .search-input, .search-box:focus-within .search-input {
  opacity: 1;
  pointer-events: auto;
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
}
.search-input::placeholder {
  color: var(--muted);
  font-size: 13px;
  font-weight: 500;
  opacity: 1;
}
.search-icon {
  position: absolute;
  left: 10px;
  pointer-events: none;
  width: 15px;
  height: 15px;
  color: var(--muted);
  flex-shrink: 0;
}

.bulk-test-btn {
  position: relative;
  height: 36px;
  padding: 0 16px;
  border-radius: var(--r-full);
  background: var(--surface-secondary);
  color: var(--foreground);
  font-size: 13px;
  font-weight: 500;
  border: none;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
  overflow: hidden;
  white-space: nowrap;
}
.bulk-test-btn:hover:not(:disabled) { background: var(--surface-tertiary); }
.bulk-test-btn.testing {
  min-width: 140px;
  background: #181818;
  cursor: wait;
}
.bulk-test-track {
  position: absolute;
  left: 14px;
  right: 14px;
  bottom: 4px;
  height: 3px;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 2px;
  overflow: hidden;
}
.bulk-test-progress-fill {
  display: block;
  height: 100%;
  background: var(--accent);
  border-radius: 2px;
  transition: width 0.15s ease;
}
.bulk-test-label {
  font-size: 12px;
  font-weight: 600;
  padding-bottom: 2px;
}

.popover-wrap { position: relative; }
.popover-menu {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  z-index: 80;
  background: rgba(18, 18, 18, 0.82);
  border-radius: var(--radius);
  border: 1px solid rgba(255, 255, 255, 0.08);
  padding: 8px;
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.75);
  min-width: 200px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  backdrop-filter: blur(32px) saturate(200%);
  -webkit-backdrop-filter: blur(32px) saturate(200%);
  opacity: 0;
  visibility: hidden;
  transform: translateY(-8px) scale(0.96);
  pointer-events: none;
  transition: opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1), transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.22s;
}
.popover-menu.open {
  opacity: 1;
  visibility: visible;
  transform: translateY(0) scale(1);
  pointer-events: auto;
}
.popover-section-title {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--muted);
  padding: 6px 10px 2px;
}
.models-filter-masonry {
  display: grid;
  grid-template-columns: repeat(2, minmax(130px, 1fr));
  gap: 6px 14px;
}
.models-filter-col {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.popover-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 10px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  color: var(--foreground);
  cursor: pointer;
  border: none;
  background: transparent;
  width: 100%;
  text-align: left;
  transition: background 120ms ease;
}
.popover-item:hover { background: var(--surface-secondary); }
.popover-item.selected { font-weight: 600; color: var(--accent); }

.combobox-wrap { position: relative; display: inline-flex; }
.field .combobox-wrap { display: flex; width: 100%; }
.combobox-trigger {
  height: 36px;
  padding: 0 14px;
  border-radius: var(--field-radius);
  background: #181818;
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: var(--foreground);
  font-size: 13px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
  transition: background 120ms ease, border-color 120ms ease;
  user-select: none;
  outline: none;
  width: 100%;
}
.combobox-trigger:hover {
  background: #222222;
  border-color: rgba(255, 255, 255, 0.22);
}
.pagination-controls .combobox-trigger,
.pagination-bar .combobox-trigger {
  border-radius: var(--r-full);
  width: auto;
  border: none !important;
  box-shadow: none !important;
  outline: none !important;
}
.chart-header-actions .combobox-trigger {
  border-radius: var(--r-full);
  background: var(--surface-secondary) !important;
  border: none !important;
  box-shadow: none !important;
  outline: none !important;
  color: var(--foreground);
  font-weight: 500;
  width: auto;
}
.chart-header-actions .combobox-trigger:hover {
  background: var(--surface-tertiary) !important;
  border: none !important;
}
.combobox-arrow {
  width: 14px;
  height: 14px;
  stroke: var(--muted);
  transition: transform 0.2s ease;
  flex-shrink: 0;
}
.combobox-wrap.open .combobox-arrow { transform: rotate(180deg); }
.combobox-menu {
  position: absolute;
  top: calc(100% + 6px);
  bottom: auto;
  left: 0;
  min-width: 130px;
  width: 100%;
  max-height: 240px;
  overflow-y: auto;
}
.pagination-controls .combobox-menu,
.pagination-bar .combobox-menu {
  top: auto;
  bottom: calc(100% + 6px);
  width: auto;
  transform-origin: bottom center;
  transform: translateY(8px) scale(0.96);
}
.pagination-controls .combobox-menu.open,
.pagination-bar .combobox-menu.open {
  transform: translateY(0) scale(1);
}
.chart-header-actions .combobox-menu {
  width: auto;
  min-width: 140px;
  right: 0;
  left: auto;
}
`;

// src/webui/styles-table.ts
var WEBUI_STYLES_TABLE = `
.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.list-title {
  display: flex;
  align-items: center;
  gap: 10px;
}
.list-title h2 {
  font-size: var(--fs-lg);
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--foreground);
  margin: 0;
}
.count-badge {
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
  background: var(--surface-secondary);
  padding: 2px 8px;
  border-radius: var(--r-full);
}

.list-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.toolbar-left, .toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.pill-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 16px;
  border-radius: var(--r-full);
  background: var(--surface-secondary);
  color: var(--foreground);
  font-size: 13px;
  font-weight: 500;
  border: none;
  cursor: pointer;
  transition: background 120ms ease;
  user-select: none;
}
.pill-btn:hover { background: var(--surface-tertiary); }
.pill-btn.active { background: var(--surface-tertiary); color: var(--foreground); }
.pill-btn.icon-only { width: 36px; padding: 0; justify-content: center; }
.pill-icon { width: 15px; height: 15px; stroke: currentColor; flex-shrink: 0; }

.table-card {
  background: #232323;
  border-radius: var(--radius);
  padding: 0 6px 6px 6px;
  margin-bottom: 24px;
  overflow: hidden;
}

.table-container {
  width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: thin;
  border-radius: 12px;
}

table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0 2px;
  font-size: 14px;
  white-space: nowrap;
}

th {
  text-align: left;
  font-weight: 500;
  color: var(--muted);
  font-size: 13px;
  letter-spacing: -0.01em;
  padding: 8px 16px;
  background: transparent;
  user-select: none;
}
th:last-child { text-align: right; }
th.sortable { cursor: pointer; transition: color 120ms ease; }
th.sortable:hover { color: var(--foreground); }
.sort-icon { display: inline-flex; vertical-align: middle; margin-left: 6px; }
.sort-icon svg { width: 13px; height: 13px; stroke: currentColor; }

tbody tr td {
  background: #181818;
  padding: 14px 18px;
  color: var(--foreground);
  font-size: 13px;
  font-weight: 500;
  vertical-align: middle;
  border-radius: 0;
  transition: background 100ms ease;
}
tbody tr:hover td { background: #1d1d1d; }
tbody tr td:last-child { text-align: right; }
tbody tr:first-child td:first-child { border-top-left-radius: 12px; }
tbody tr:first-child td:last-child { border-top-right-radius: 12px; }
tbody tr:last-child td:first-child { border-bottom-left-radius: 12px; }
tbody tr:last-child td:last-child { border-bottom-right-radius: 12px; }
tbody tr:only-child td:first-child { border-radius: 12px 0 0 12px; }
tbody tr:only-child td:last-child { border-radius: 0 12px 12px 0; }

.cell-primary { font-weight: 600; color: var(--foreground); }
.cell-muted { color: var(--muted); font-weight: 400; }

.copy-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 3px;
  margin-left: 6px;
  border-radius: 4px;
  color: var(--muted);
  vertical-align: middle;
  transition: color 120ms ease;
}
.copy-btn:hover { color: var(--foreground); }
.copy-btn svg { width: 14px; height: 14px; }

.pagination-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px 4px;
  flex-wrap: wrap;
  gap: 12px;
}
.pagination-info { font-size: 13px; font-weight: 500; color: var(--muted); }
.pagination-controls { display: flex; align-items: center; gap: 6px; }
.filter-select { height: 36px; padding: 0 34px 0 14px; }
.page-btn {
  height: 36px;
  padding: 0 14px;
  border-radius: var(--r-full);
  font-size: 12px;
  font-weight: 500;
  background: var(--surface-secondary);
  border: none;
  color: var(--foreground);
  cursor: pointer;
  min-width: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background 120ms ease;
}
.page-btn.page-step { padding: 0 16px; }
.page-btn:hover:not(:disabled) { background: var(--surface-tertiary); }
.page-btn.active { background: var(--accent); color: var(--accent-foreground); font-weight: 600; }
.page-btn:disabled { opacity: 0.35; cursor: not-allowed; }
.page-ellipsis { display: inline-flex; align-items: center; justify-content: center; min-width: 22px; height: 36px; color: var(--muted); }

.empty-state-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 38px 16px;
  gap: 10px;
  text-align: center;
}
.empty-state-icon { width: 22px; height: 22px; stroke: var(--muted); opacity: 0.75; }
.empty-state-text { font-size: 13px; font-weight: 500; color: var(--muted); margin: 0; line-height: 1.4; }

.quota-progress-cell {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  justify-content: flex-end;
}
.quota-progress-track {
  width: 90px;
  height: 6px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 9999px;
  overflow: hidden;
}
.quota-progress-fill {
  height: 100%;
  border-radius: 9999px;
  background: #ffffff;
  transition: width 0.3s ease, background 0.3s ease;
}
.quota-progress-fill.critical {
  background: var(--danger, #ef4444);
}
.quota-progress-label {
  min-width: 44px;
  text-align: right;
  font-weight: 600;
}

.field-reset-btn {
  background: transparent;
  border: none;
  color: var(--muted);
  cursor: pointer;
  padding: 2px 4px;
  font-size: 13px;
  line-height: 1;
  margin-left: 6px;
  border-radius: 4px;
  transition: color 0.15s, background 0.15s;
  vertical-align: middle;
}
.field-reset-btn:hover {
  color: var(--foreground);
  background: rgba(255, 255, 255, 0.08);
}

.quota-stacked-col {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.quota-win-row {
  display: flex;
  align-items: center;
  min-height: 24px;
}
td:last-child .quota-win-row {
  justify-content: flex-end;
}
`;

// src/webui/styles-views.ts
var WEBUI_STYLES_VIEWS = `
.action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 6px 14px;
  border-radius: var(--r-full);
  background: var(--surface-secondary);
  border: none;
  color: var(--foreground);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 120ms ease;
  line-height: 1.4;
}

.action-btn:hover {
  background: var(--surface-tertiary);
  color: var(--foreground);
}

.action-btn.icon-only {
  width: 32px;
  height: 32px;
  padding: 0;
  border-radius: 50%;
  color: var(--muted);
}

.action-btn.icon-only:hover {
  background: var(--surface-tertiary);
  color: var(--foreground);
}

#btn-reset-defaults {
  background: transparent;
}
#btn-reset-defaults:hover,
#btn-reset-defaults:focus,
#btn-reset-defaults:active {
  background: transparent;
  color: var(--foreground);
}

.action-btn.icon-only.delete { color: #ef4444; }
.action-btn.icon-only.delete:hover { background: rgba(239, 68, 68, 0.16); color: #ef4444; }

.keys-actions-cell {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  vertical-align: middle;
}

.toggle-switch {
  appearance: none;
  border: none;
  background: transparent;
  padding: 0;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
}
.switch-track {
  width: 38px;
  height: 22px;
  background: var(--surface-tertiary);
  border-radius: 9999px;
  padding: 2px;
  transition: background 0.2s ease, border-color 0.2s ease;
  display: flex;
  align-items: center;
  border: 1px solid rgba(255, 255, 255, 0.15);
}
.switch-track.active { background: #ffffff; border-color: #ffffff; }
.switch-thumb {
  width: 16px;
  height: 16px;
  background: #888888;
  border-radius: 50%;
  transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), background 0.2s ease;
  transform: translateX(0);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
}
.switch-track.active .switch-thumb { transform: translateX(16px); background: #121212; }

.models-cards-wrap { display: flex; flex-direction: column; gap: 8px; }
.models-grid-wrap { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
.model-card-item {
  background: #181818;
  border-radius: var(--radius);
  padding: 16px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 12px;
  border: 1px solid var(--separator);
  transition: background 120ms ease;
}
.model-card-item:hover { background: #1d1d1d; }
.model-card-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.model-card-tags { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }

#toast {
  position: fixed;
  right: var(--sp-6);
  bottom: var(--sp-6);
  background: var(--surface-secondary);
  border: none;
  border-radius: var(--radius);
  padding: var(--sp-3) var(--sp-5);
  font-size: var(--fs-sm);
  font-weight: 500;
  max-width: 400px;
  display: none;
  z-index: 100;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
}

#toast.show {
  display: block;
  animation: toast-in 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

#toast.error {
  color: var(--danger);
  background: color-mix(in srgb, var(--danger) 12%, var(--surface-secondary));
}

#modal-container {
  position: fixed;
  inset: 0;
  background: var(--backdrop);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  z-index: 90;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--sp-4);
  transition: opacity 0.18s cubic-bezier(0.16, 1, 0.3, 1);
}
#modal-container.modal-closing { opacity: 0; pointer-events: none; }

.modal-box {
  background: var(--surface);
  border: none;
  border-radius: var(--radius);
  width: 100%;
  max-width: 420px;
  padding: 28px;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.7);
  animation: modal-in 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.18s cubic-bezier(0.16, 1, 0.3, 1);
}
#modal-container.modal-closing .modal-box { transform: scale(0.96); opacity: 0; }

.modal-box h2 {
  font-size: var(--fs-xl);
  font-weight: 600;
  letter-spacing: -0.02em;
  margin-bottom: var(--sp-4);
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--sp-3);
  margin-top: var(--sp-5);
}

.log-line {
  display: grid;
  grid-template-columns: 88px 64px 1fr;
  gap: var(--sp-3);
  padding: 8px 0;
  border-bottom: 1px solid var(--separator);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: var(--fs-xs);
  align-items: baseline;
}

.log-line .time { color: var(--muted); }
.log-line .level {
  text-transform: uppercase;
  font-weight: 600;
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 4px;
  display: inline-block;
  text-align: center;
}

.log-line .level.debug { color: var(--muted); background: var(--surface-secondary); }
.log-line .level.info { color: var(--accent); background: color-mix(in srgb, var(--accent) 15%, transparent); }
.log-line .level.warn { color: var(--warning); background: var(--warn-bg); }
.log-line .level.error { color: var(--danger); background: var(--bad-bg); }
.log-line .message { color: var(--foreground); word-break: break-word; }

#login {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--sp-6);
}

#login .card {
  width: 100%;
  max-width: 400px;
  margin: 0;
  padding: 32px;
  border-radius: var(--radius);
  background: var(--surface);
  border: none;
}

#login h1 {
  font-size: var(--fs-2xl);
  font-weight: 700;
  letter-spacing: -0.02em;
  margin-bottom: var(--sp-2);
}

#login p {
  color: var(--muted);
  font-size: var(--fs-sm);
  margin-bottom: var(--sp-6);
}

.hidden { display: none !important; }

.bar {
  height: 6px;
  background: var(--surface-secondary);
  border-radius: 3px;
  overflow: hidden;
}

.bar > span {
  display: block;
  height: 100%;
  background: var(--accent);
  border-radius: 3px;
}

.empty {
  color: var(--muted);
  font-size: 13px;
  font-weight: 500;
  padding: 38px 16px;
  text-align: center;
  line-height: 1.4;
}

@keyframes toast-in {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes modal-in {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}

@media (max-width: 768px) {
  #toast {
    left: var(--sp-4);
    right: var(--sp-4);
    bottom: var(--sp-4);
    max-width: none;
  }

  .log-line {
    grid-template-columns: 74px 54px 1fr;
    font-size: 11px;
    gap: 6px;
  }
}
`;

// src/webui/styles-charts.ts
var WEBUI_STYLES_CHARTS = `
.overview-charts-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}
@media (max-width: 900px) {
  .overview-charts-grid { grid-template-columns: 1fr; }
}

.chart-card {
  background: var(--surface);
  border-radius: var(--radius);
  padding: 24px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
  min-height: 320px;
}

.chart-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 12px;
}
.chart-card-header h2 {
  font-size: var(--fs-lg);
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--foreground);
  margin: 0;
}
.chart-header-actions { display: flex; align-items: center; gap: 12px; }

.chart-legend {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  font-weight: 500;
  color: var(--muted);
}
.chart-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 4px;
  transition: opacity 0.15s ease, background 0.15s ease;
}
.chart-legend-item:hover { background: rgba(255, 255, 255, 0.06); }
.chart-legend-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
.dot-white { background: #ffffff; }
.dot-gray { background: rgba(255, 255, 255, 0.45); }

.perf-stats {
  display: flex;
  align-items: center;
  gap: 24px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}
.perf-stat-item { display: flex; flex-direction: column; }
.perf-stat-val {
  font-size: 18px;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: -0.02em;
  line-height: 1.2;
}
.perf-stat-label { font-size: 11px; font-weight: 500; color: var(--muted); margin-top: 2px; }

.traffic-stat { margin-bottom: 18px; }
.traffic-val {
  font-size: 24px;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: -0.025em;
  line-height: 1.15;
}
.traffic-label { font-size: 11px; font-weight: 500; color: var(--muted); margin-top: 2px; }

.chart-container-box { position: relative; width: 100%; }
.chart-content-area { position: relative; width: 100%; display: flex; }
.chart-y-axis {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  font-size: 11px;
  color: var(--muted);
  padding-right: 12px;
  width: 36px;
  user-select: none;
  text-align: right;
  line-height: 1;
  height: 130px;
  flex-shrink: 0;
}
.chart-grid-area { position: relative; flex: 1 1 auto; min-width: 0; }
.chart-grid-line {
  position: absolute;
  left: 0;
  right: 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  pointer-events: none;
}

.chart-columns {
  display: flex;
  justify-content: space-between;
  align-items: stretch;
  height: 154px;
  width: 100%;
}
.chart-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  flex: 1 1 0;
  cursor: pointer;
  position: relative;
  min-width: 0;
}
.chart-col-bar-slot {
  height: 130px;
  width: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  position: relative;
}
.chart-bar-pill {
  width: 14px;
  max-width: 75%;
  background: #ffffff;
  border-radius: 9999px;
  transition: height 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.15s ease, filter 0.15s ease;
  min-height: 4px;
}
.chart-columns:hover .chart-bar-pill { opacity: 0.22; }
.chart-col:hover .chart-bar-pill {
  opacity: 1 !important;
  filter: drop-shadow(0 0 6px rgba(255, 255, 255, 0.7));
  background: #ffffff;
}
.chart-col-label {
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: var(--muted);
  user-select: none;
  transition: opacity 0.15s ease, color 0.15s ease;
  width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}
.chart-columns:hover .chart-col-label { opacity: 0.35; }
.chart-col:hover .chart-col-label { opacity: 1 !important; color: #ffffff; font-weight: 600; }
.chart-col-tooltip {
  position: absolute;
  bottom: calc(100% + 6px);
  left: 50%;
  transform: translateX(-50%) translateY(4px);
  background: rgba(18, 18, 18, 0.78);
  backdrop-filter: blur(20px) saturate(190%);
  -webkit-backdrop-filter: blur(20px) saturate(190%);
  border: none !important;
  border-radius: 6px;
  padding: 4px 8px;
  font-size: 11px;
  font-weight: 600;
  color: #ffffff;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.15s ease, transform 0.15s ease;
  z-index: 20;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.75);
}
.chart-col:hover .chart-col-tooltip { opacity: 1; transform: translateX(-50%) translateY(0); }

.chart-line-area { position: relative; height: 130px; width: 100%; }
.chart-svg-wrap { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.chart-svg-path { transition: opacity 0.2s ease, stroke-width 0.2s ease; cursor: pointer; }
.chart-svg-wrap.dim-2 .line-2 { opacity: 0.15; }
.chart-svg-wrap.dim-1 .line-1 { opacity: 0.15; }
.chart-svg-wrap.dim-2 .line-1 { opacity: 1; stroke-width: 3.5px; filter: drop-shadow(0 0 6px rgba(255, 255, 255, 0.8)); }
.chart-svg-wrap.dim-1 .line-2 { opacity: 1; stroke-width: 3px; stroke: #ffffff; filter: drop-shadow(0 0 6px rgba(255, 255, 255, 0.8)); }

.chart-guide-line { stroke: rgba(255, 255, 255, 0.3); stroke-width: 1px; stroke-dasharray: 3 3; pointer-events: none; }
.chart-marker-dot { fill: #ffffff; stroke: #181818; stroke-width: 2px; pointer-events: none; filter: drop-shadow(0 0 4px rgba(255, 255, 255, 0.7)); }
.chart-marker-dot.dot-2 { fill: rgba(255, 255, 255, 0.65); }
.chart-line-tooltip {
  position: absolute;
  top: 10px;
  background: rgba(18, 18, 18, 0.78);
  backdrop-filter: blur(20px) saturate(190%);
  -webkit-backdrop-filter: blur(20px) saturate(190%);
  border: none !important;
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 11px;
  font-weight: 500;
  color: #ffffff;
  pointer-events: none;
  z-index: 20;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.75);
  transform: translateX(-50%);
  line-height: 1.5;
  white-space: nowrap;
}
.chart-x-axis {
  position: relative;
  width: 100%;
  height: 24px;
  font-size: 11px;
  color: var(--muted);
  user-select: none;
  margin-top: 6px;
}
.chart-x-label {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  white-space: nowrap;
}

.overview-upstream-card { background: var(--surface) !important; }
`;

// src/webui/styles-segmented.ts
var SEGMENTED_STYLES = `
.segmented-control {
  position: relative;
  display: inline-flex;
  align-items: center;
  background: var(--surface-secondary);
  border: none;
  border-radius: var(--field-radius);
  padding: 3px;
  user-select: none;
  min-height: 38px;
  box-sizing: border-box;
}
.field .segmented-control,
.segmented-control.full-width {
  display: flex;
  width: 100%;
}
.field .segmented-control .segmented-btn,
.segmented-control.full-width .segmented-btn {
  flex: 1;
}
.segmented-thumb {
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 0;
  width: 0;
  background: rgba(255, 255, 255, 0.14);
  border: none;
  border-radius: 7px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
  transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1), width 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  pointer-events: none;
  z-index: 1;
}
.segmented-btn {
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  background: transparent !important;
  border: none !important;
  color: var(--muted);
  font-size: 13px;
  font-weight: 500;
  padding: 6px 14px;
  cursor: pointer;
  border-radius: 7px;
  transition: color 0.15s ease;
  text-align: center;
  outline: none;
  white-space: nowrap;
}
.segmented-btn svg { display: block; flex-shrink: 0; }
.segmented-btn:hover {
  color: var(--foreground);
}
.segmented-btn.active {
  color: #ffffff;
  font-weight: 600;
}
`;

// src/webui/styles-chat.ts
var WEBUI_STYLES_CHAT = `
body.chat-mode #content {
  max-width: 100% !important; padding: 0 !important; height: 100vh !important;
  display: flex !important; flex-direction: column !important; overflow: hidden !important;
}
body.chat-mode #mobile-nav { display: none !important; }
body.chat-mode .sidebar-profile { display: none !important; }

.chat-container, .chat-container *,
.chat-sidebar, .chat-sidebar *,
.chat-header, .chat-header *,
.chat-subtitle, .chat-title,
.chat-bubble, .chat-msg, .chat-textarea,
.chat-sources, .chat-sources *,
.chat-source-pill, .chat-sources-toggle {
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
}

body.chat-mode #sidebar { padding-top: 18px !important; }
body.chat-mode .sidebar-header { justify-content: flex-start; gap: 8px; padding: 0 0 8px 0 !important; margin: 0 0 12px 0 !important; min-height: 28px; }
body.chat-mode .sidebar-brand-wrap { flex: 1; display: flex; align-items: center; gap: 8px; }
body.chat-mode:not(.sidebar-collapsed) .sidebar-toggle-btn { top: 18px !important; }
body.chat-mode.sidebar-collapsed .sidebar-toggle-btn { display: none !important; }
.sidebar-back-btn {
  display: none; align-items: center; justify-content: center; width: 26px; height: 26px; padding: 0 !important;
  background: transparent !important; border: none !important; color: var(--muted); cursor: pointer; border-radius: 6px;
  flex-shrink: 0; transition: color 120ms ease, background 120ms ease;
}
.sidebar-back-btn:hover { color: var(--foreground); background: var(--surface-secondary) !important; }
body.chat-mode .sidebar-back-btn { display: inline-flex !important; margin-left: -4px !important; }

.chat-container {
  display: flex; flex-direction: column; height: 100%; width: 100%; position: relative;
  overflow-x: hidden !important; overflow-y: hidden; background: var(--background);
  animation: chat-fade-in 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
@keyframes chat-fade-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }

.chat-sidebar { display: flex; flex-direction: column; gap: 8px; width: 100%; }
.chat-new-btn {
  display: flex !important; align-items: center !important; gap: 8px !important; width: 100% !important;
  padding: 8px 10px !important; border-radius: var(--field-radius) !important;
  background: transparent !important; border: none !important;
  color: var(--foreground) !important; font-size: 13px !important; font-weight: 500 !important;
  cursor: pointer !important; justify-content: flex-start !important; text-align: left !important; margin-bottom: 12px;
  box-sizing: border-box !important; transition: all 120ms ease;
}
.chat-new-btn:hover { background: rgba(255, 255, 255, 0.06) !important; color: #ffffff !important; }

.chat-recents-header { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); padding: 8px 10px 4px; }
.chat-recents-list { display: flex; flex-direction: column; gap: 2px; }
.chat-item {
  display: flex; align-items: center; justify-content: space-between; padding: 7px 10px;
  border-radius: var(--r-md); color: var(--muted); font-size: 13px; font-weight: 500;
  cursor: pointer; transition: all 120ms ease; border: none; background: transparent; text-align: left; width: 100%;
  position: relative; overflow: hidden;
}
.chat-item:hover, .chat-item.active { background: var(--surface-secondary); color: var(--foreground); }
.chat-item.active { font-weight: 600; }
.chat-item-title {
  display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1;
  position: relative; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
}
.chat-item-icon { width: 14px; height: 14px; flex-shrink: 0; color: var(--muted); transition: color 120ms ease; }
.chat-item:hover .chat-item-icon, .chat-item.active .chat-item-icon { color: var(--foreground); }
.chat-item:hover .chat-item-title {
  mask-image: linear-gradient(to right, black calc(100% - 28px), transparent 100%);
  -webkit-mask-image: linear-gradient(to right, black calc(100% - 28px), transparent 100%);
}
.chat-actions { display: none; align-items: center; gap: 4px; flex-shrink: 0; z-index: 2; }
.chat-item:hover .chat-actions { display: flex; }
.chat-act-icon { background: transparent; border: none; color: var(--muted); cursor: pointer; padding: 2px; border-radius: 4px; display: inline-flex; }
.chat-act-icon:hover { color: var(--foreground); background: var(--surface-tertiary); }
.chat-act-icon.chat-action-delete { color: #ef4444 !important; }
.chat-act-icon.chat-action-delete:hover { color: #f87171 !important; background: rgba(239, 68, 68, 0.15) !important; }
.chat-expand-btn {
  background: transparent; border: none; color: var(--muted); font-size: 12px; font-weight: 500;
  padding: 6px 10px; cursor: pointer; text-align: left; border-radius: var(--r-md); transition: color 120ms ease;
}
.chat-expand-btn:hover { color: var(--foreground); }

.chat-header {
  height: 64px; min-height: 64px; display: flex; align-items: center; justify-content: space-between;
  padding: 10px 24px 0; background: var(--background) !important; z-index: 10; border: none; flex-shrink: 0; position: relative;
}
.chat-header::after {
  content: ""; position: absolute; left: 0; right: 0; bottom: -16px; height: 16px;
  background: linear-gradient(to bottom, var(--background), transparent); pointer-events: none;
}
.chat-header-left { display: flex; align-items: center; gap: 14px; min-width: 0; flex: 1 1 auto; }
.chat-header-collapse-btn {
  display: none !important; align-items: center; justify-content: center; width: 28px; height: 28px;
  background: transparent; border: none; color: var(--muted); cursor: pointer; border-radius: 6px; padding: 0; transition: all 120ms ease;
}
.chat-header-collapse-btn:hover { color: var(--foreground); background: var(--surface-secondary); }
body.sidebar-collapsed .chat-header-collapse-btn { display: inline-flex !important; }
@media (max-width: 768px) {
  .chat-header-collapse-btn { display: inline-flex !important; }
}

.chat-header-meta { display: flex; flex-direction: column; min-width: 0; flex: 1 1 auto; }
.chat-title-row { display: flex; align-items: center; gap: 6px; min-width: 0; max-width: 100%; }
.chat-title { font-size: 15px; font-weight: 600; color: var(--foreground); max-width: min(720px, calc(100vw - 380px)); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; transition: max-width 0.22s cubic-bezier(0.16, 1, 0.3, 1); }
.chat-rename-btn { background: transparent; border: none; color: var(--muted); cursor: pointer; padding: 3px; border-radius: 4px; display: inline-flex; }
.chat-rename-btn:hover { color: var(--foreground); background: var(--surface-secondary); }
.chat-subtitle { font-size: 11px; color: var(--muted); }
.chat-header-right { display: flex; align-items: center; gap: 8px; }

.chat-search-pill, .chat-export-btn {
  display: inline-flex !important; align-items: center !important; gap: 6px !important; height: 32px !important;
  padding: 0 14px !important; border-radius: 9999px !important; background: var(--surface-secondary) !important;
  color: var(--foreground) !important; font-size: 13px !important; font-weight: 500 !important; border: none !important;
  cursor: pointer !important; transition: background 120ms ease, width 0.2s ease; outline: none !important; box-shadow: none !important;
}
.chat-search-pill:hover, .chat-export-btn:hover { background: var(--surface-tertiary) !important; color: #ffffff !important; }
.chat-search-input { display: none; background: transparent !important; border: none !important; outline: none !important; box-shadow: none !important; color: var(--foreground) !important; font-size: 13px !important; width: 140px; }
.chat-search-pill.open .chat-search-input { display: inline-block; }
.chat-search-pill.open .chat-search-label { display: none; }
.chat-more-btn {
  width: 32px !important; height: 32px !important; border-radius: 50% !important; padding: 0 !important;
  background: var(--surface-secondary) !important; border: none !important; display: inline-flex !important;
  align-items: center !important; justify-content: center !important; color: var(--muted) !important; cursor: pointer; transition: all 120ms ease;
}
.chat-more-btn:hover { background: var(--surface-tertiary) !important; color: var(--foreground) !important; }
#chat-more-popover .popover-item { display: flex !important; align-items: center !important; justify-content: flex-start !important; gap: 8px !important; text-align: left !important; width: 100% !important; }

.chat-scroll-area {
  flex: 1 1 auto; overflow-y: auto; overflow-x: hidden !important; width: 100%; scrollbar-width: thin; transition: margin 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
.chat-container.empty-chat .chat-scroll-area { flex: 0 0 auto !important; margin-top: auto !important; margin-bottom: 24px !important; width: 100% !important; max-width: 768px !important; margin-left: auto !important; margin-right: auto !important; padding: 0 20px !important; }
.chat-container.empty-chat .chat-composer-wrap { margin-top: 0 !important; margin-bottom: auto !important; max-width: 768px !important; }
.chat-container.empty-chat .chat-messages { padding: 0 !important; }
.chat-container.empty-chat .chat-empty-state { text-align: left !important; align-items: flex-start !important; margin: 0 !important; width: 100% !important; }
.chat-container.empty-chat .chat-empty-title { font-size: 28px !important; font-weight: 100 !important; letter-spacing: -0.02em !important; color: #cbcbcb !important; padding: 0 15px; }
.chat-messages {
  padding: 18px 20px 20px; display: flex; flex-direction: column; gap: 18px;
  width: 100%; max-width: 768px !important; margin: 0 auto; box-sizing: border-box; overflow-x: hidden !important;
}
.chat-empty-state { margin: auto; text-align: center; color: var(--muted); display: flex; flex-direction: column; align-items: center; gap: 12px; }
.chat-empty-icon { width: 44px; height: 44px; opacity: 0.5; color: var(--muted); }
.chat-empty-title { font-size: 18px; font-weight: 600; color: var(--foreground); }
.chat-msg { display: flex; flex-direction: column; gap: 4px; max-width: 82%; animation: chat-msg-in 0.2s cubic-bezier(0.16, 1, 0.3, 1); }
@keyframes chat-msg-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
.chat-msg.user { align-self: flex-end; align-items: flex-end; }
.chat-msg.assistant { align-self: flex-start; align-items: flex-start; width: 100% !important; max-width: 100% !important; }

.chat-attachments-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 4px; }
.chat-attachment-card {
  position: relative; display: flex; align-items: center; gap: 8px; padding: 4px 8px 4px 4px !important; border-radius: var(--r-md);
  background: var(--surface-secondary); cursor: pointer; max-width: 220px; overflow: hidden; transition: background 120ms ease;
}
.chat-attachment-card:hover { background: var(--surface-tertiary); }
.chat-attachment-thumb { width: 48px; height: 48px; border-radius: 6px; object-fit: cover; flex-shrink: 0; background: #000; }
.chat-attachment-info { display: flex; flex-direction: column; min-width: 0; font-size: 12px; }
.chat-attachment-name { font-weight: 500; color: var(--foreground); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chat-attachment-size { color: var(--muted); font-size: 11px; }

.chat-bubble { padding: 12px 18px; border-radius: 1.25rem; font-size: 14px; line-height: 1.6; word-break: break-word; border: none; }
.chat-msg.user .chat-bubble { background: var(--surface-secondary); color: var(--foreground); border-bottom-right-radius: 4px; }
.chat-msg.assistant .chat-bubble { background: transparent; color: var(--foreground); padding-left: 0; width: 100%; box-sizing: border-box; }

.chat-msg-footer { display: flex; align-items: center; gap: 2px; margin-top: 2px; }
.chat-msg-actions { display: flex; align-items: center; justify-content: space-between; width: 100%; margin-top: 2px; }
.chat-btn-action {
  background: transparent !important; border: none !important; color: var(--muted) !important; cursor: pointer; display: inline-flex;
  align-items: center; gap: 4px; font-size: 12px; padding: 3px 4px !important; border-radius: 4px; transition: color 120ms ease;
}
.chat-btn-action:hover { color: var(--foreground) !important; background: var(--surface-secondary) !important; }

.chat-sources { display: flex; flex-direction: column; gap: 6px; width: 100%; margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(255, 255, 255, 0.08); }
.chat-sources-toggle, .chat-sources-toggle:hover, .chat-sources-toggle:focus {
  display: inline-flex !important; align-items: center !important; gap: 6px !important; background: transparent !important;
  border: none !important; outline: none !important; box-shadow: none !important; color: var(--muted) !important;
  font-size: 12px !important; font-weight: 500 !important; cursor: pointer; padding: 2px 4px !important; width: auto !important; align-self: flex-start !important;
}
.chat-sources-toggle svg { transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1); }
.chat-sources-toggle.open svg { transform: rotate(180deg); }
.chat-sources-toggle:hover { color: var(--foreground) !important; background: transparent !important; }
.chat-sources-pills { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.chat-source-pill {
  display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: var(--r-full);
  background: var(--surface-secondary); color: var(--foreground); font-size: 12px; text-decoration: none;
  transition: background 120ms ease; border: none;
}
.chat-source-pill:hover { background: var(--surface-tertiary); color: var(--foreground); }
.chat-source-favicon { width: 14px; height: 14px; border-radius: 50%; object-fit: contain; flex-shrink: 0; }
.chat-source-icon { width: 12px; height: 12px; color: var(--muted); flex-shrink: 0; }

.chat-composer-wrap { width: 100%; max-width: 768px; margin: 0 auto; padding: 0 20px 14px; flex-shrink: 0; position: relative; }
.chat-composer-box, .chat-composer-box:hover, .chat-composer-box:focus-within {
  background: #181818 !important; border-radius: 1.5rem; padding: 8px 14px 8px; display: flex; flex-direction: column;
  gap: 6px; box-shadow: 0 12px 36px rgba(0,0,0,0.4); border: none !important; outline: none !important; position: relative; overflow: visible !important;
  transition: padding 0.25s cubic-bezier(0.16, 1, 0.3, 1), min-height 0.25s cubic-bezier(0.16, 1, 0.3, 1), border-radius 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
.chat-container.empty-chat .chat-composer-box { padding: 16px 18px 12px !important; border-radius: 1.75rem !important; min-height: 124px !important; }

.chat-drop-overlay, .chat-drop-overlay * { pointer-events: none !important; }
.chat-drop-overlay {
  position: absolute; inset: 0; border-radius: inherit; background: rgba(24, 24, 27, 0.95); backdrop-filter: blur(8px);
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; color: var(--foreground);
  font-size: 13px; font-weight: 500; opacity: 0; transform: scale(0.97); transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1); z-index: 20;
}
.chat-composer-box.drag-over .chat-drop-overlay { opacity: 1; transform: scale(1); }

.chat-media-staging { display: flex; flex-wrap: wrap; gap: 8px; max-height: 120px; overflow-y: auto; align-items: center; margin-bottom: 4px; }
.chat-media-staging:empty { display: none !important; margin: 0 !important; padding: 0 !important; }

.chat-textarea, .chat-textarea:hover, .chat-textarea:focus, .chat-textarea:focus-visible {
  width: 100%; background: transparent !important; border: none !important; outline: none !important;
  box-shadow: none !important; resize: none; font-size: 14px; line-height: 1.5; color: var(--foreground);
  max-height: 200px; min-height: 28px; padding: 4px 2px; overflow-y: auto; white-space: pre-wrap; word-break: break-word;
  transition: min-height 0.25s cubic-bezier(0.16, 1, 0.3, 1), font-size 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
.chat-textarea:empty::before, .chat-textarea.is-empty::before, .chat-textarea:has(> br:only-child)::before { content: attr(data-placeholder); color: var(--muted); pointer-events: none; display: block; }
.chat-textarea a, .chat-textarea a:visited, .chat-textarea .chat-md-link {
  color: #3b82f6 !important; text-decoration: underline !important; font-weight: 500; cursor: pointer;
}
.chat-textarea a:hover, .chat-textarea .chat-md-link:hover { color: #60a5fa !important; }
.chat-container.empty-chat .chat-textarea { min-height: 60px !important; font-size: 15px !important; }
.chat-composer-bottom { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.chat-composer-left { display: flex; align-items: center; gap: 8px; }
.chat-upload-btn {
  width: 36px !important; height: 36px !important; padding: 0 !important; border-radius: 50% !important;
  display: inline-flex !important; align-items: center !important; justify-content: center !important;
  border: none !important; cursor: pointer !important; outline: none !important; box-shadow: none !important;
  background: transparent !important; color: #a1a1aa !important; transition: background 140ms ease, color 140ms ease;
}
.chat-upload-btn:hover { background: rgba(255, 255, 255, 0.1) !important; color: #ffffff !important; }
.chat-send-btn {
  width: 32px !important; height: 32px !important; padding: 0 !important; border-radius: 50% !important;
  display: inline-flex !important; align-items: center !important; justify-content: center !important;
  border: none !important; cursor: pointer !important; outline: none !important; box-shadow: none !important;
  background: #ffffff !important; color: #000000 !important;
}
.chat-send-btn:hover:not(:disabled) { background: #e4e4e7 !important; transform: scale(1.04); }
.chat-send-btn:disabled { opacity: 0.35 !important; cursor: not-allowed !important; transform: none; }
.chat-send-btn svg { stroke: #000000 !important; }
.chat-send-btn.chat-stop-btn { background: #ef4444 !important; color: #ffffff !important; opacity: 1 !important; cursor: pointer !important; }
.chat-send-btn.chat-stop-btn:hover { background: #dc2626 !important; }
.chat-send-btn.chat-stop-btn svg { fill: #ffffff !important; stroke: none !important; }

.chat-model-popover {
  position: absolute; bottom: calc(100% + 8px); left: 0; z-index: 100; min-width: 260px; max-height: 320px;
  background: rgba(18, 18, 18, 0.95); backdrop-filter: blur(28px); border-radius: var(--radius);
  box-shadow: 0 16px 40px rgba(0,0,0,0.8); display: flex; flex-direction: column; overflow: hidden;
  opacity: 0; pointer-events: none; transform: translateY(6px); transition: all 0.2s cubic-bezier(0.16,1,0.3,1);
}
.chat-model-popover.open { opacity: 1; pointer-events: auto; transform: translateY(0); }
.chat-model-search-wrap { padding: 8px; border-bottom: 1px solid var(--separator); }
.chat-model-search, .chat-model-search:focus, .chat-model-search:focus-visible {
  width: 100%; padding: 6px 10px; font-size: 12px; background: var(--surface-secondary);
  border: none !important; outline: none !important; box-shadow: none !important; border-radius: var(--field-radius); color: var(--foreground);
}
.chat-model-list { overflow-y: auto; max-height: 240px; padding: 4px; display: flex; flex-direction: column; gap: 2px; }

.chat-lightbox {
  position: fixed; inset: 0; z-index: 200; background: rgba(0,0,0,0.85); backdrop-filter: blur(12px);
  display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px;
  opacity: 0; transition: opacity 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}
.chat-lightbox.open { opacity: 1; }
.chat-lightbox-content { max-width: 90vw; max-height: 80vh; border-radius: 12px; object-fit: contain; transform: scale(0.95); transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1); }
.chat-lightbox.open .chat-lightbox-content { transform: scale(1); }
.chat-lightbox-actions { position: absolute; top: 20px; right: 24px; display: flex; align-items: center; gap: 8px; z-index: 210; }
.chat-lightbox-icon-btn {
  width: 36px; height: 36px; border-radius: 50%; background: rgba(255, 255, 255, 0.1); border: none;
  color: #ffffff; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: all 120ms ease;
}
.chat-lightbox-icon-btn:hover { background: rgba(255, 255, 255, 0.2); transform: scale(1.05); }

.chat-bubble h2, .chat-bubble h3, .chat-bubble h4 { color: var(--foreground); font-weight: 600; margin: 10px 0 4px; }
.chat-bubble h2 { font-size: 16px; } .chat-bubble h3 { font-size: 14px; } .chat-bubble h4 { font-size: 13px; }
.chat-blockquote { border-left: 3px solid var(--accent); padding-left: 10px; margin: 6px 0; color: var(--muted); }
.chat-li, .chat-li-num { margin: 2px 0 2px 16px; }
.chat-inline-code { background: rgba(255,255,255,0.08); padding: 2px 6px; border-radius: 4px; font-size: 12px; color: var(--foreground); }
.chat-para-break { height: 8px; }

@media (max-width: 640px) {
  #chat-search-pill span, #chat-export-combobox span { display: none !important; }
  .chat-search-pill:not(.open), .chat-export-btn {
    width: 32px !important; height: 32px !important; min-width: 32px !important; border-radius: 50% !important;
    padding: 0 !important; justify-content: center !important;
  }
  .chat-header { padding: 10px 12px 0 !important; }
  .chat-header-left { gap: 8px !important; }
  .chat-title-row { gap: 2px !important; }
  .chat-rename-btn { padding: 2px !important; flex-shrink: 0; }
  .chat-title { max-width: calc(100vw - 72px) !important; }
  .chat-header:has(.chat-header-right) .chat-title { max-width: calc(100vw - 165px) !important; }
  .chat-header:has(.chat-search-pill.open) .chat-title,
  .chat-header.search-open .chat-title {
    max-width: 50px !important;
    mask-image: linear-gradient(to right, black calc(100% - 14px), transparent 100%);
    -webkit-mask-image: linear-gradient(to right, black calc(100% - 14px), transparent 100%);
  }
}
`;

// src/webui/styles-chat-md.ts
var WEBUI_STYLES_CHAT_MD = `
.chat-md-link {
  color: #3b82f6 !important;
  text-decoration: none !important;
  font-weight: 500;
  transition: color 120ms ease;
}
.chat-md-link:hover {
  color: #60a5fa !important;
  text-decoration: underline !important;
}

.chat-link-preview {
  position: fixed;
  z-index: 999;
  max-width: 280px;
  padding: 10px 12px;
  border-radius: var(--r-md);
  background: rgba(20, 20, 22, 0.96);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.7);
  pointer-events: none;
  opacity: 0;
  transform: translateY(6px);
  transition: opacity 0.16s ease, transform 0.16s ease;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.chat-link-preview.show { opacity: 1; transform: translateY(0); }
.chat-link-preview-header { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--muted); }
.chat-link-preview-favicon { width: 14px; height: 14px; border-radius: 50%; object-fit: contain; }
.chat-link-preview-title { font-size: 13px; font-weight: 600; color: var(--foreground); }
.chat-link-preview-desc { font-size: 11px; color: var(--muted); line-height: 1.35; }

.chat-code-block {
  background: #111113 !important;
  border-radius: 12px !important;
  margin: 10px 0 !important;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.08) !important;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.35);
}
.chat-code-header {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  padding: 6px 14px !important;
  background: rgba(255, 255, 255, 0.035) !important;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06) !important;
  font-size: 12px !important;
  font-weight: 500 !important;
  color: var(--muted) !important;
}
.chat-code-header span { text-transform: lowercase; }
.chat-code-actions, .chat-flowchart-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.chat-action-btn, .chat-code-copy-btn {
  background: transparent !important;
  border: none !important;
  color: var(--muted) !important;
  cursor: pointer;
  padding: 3px 6px !important;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  transition: all 120ms ease;
}
.chat-action-btn:hover, .chat-code-copy-btn:hover {
  color: #ffffff !important;
  background: rgba(255, 255, 255, 0.08) !important;
}
.chat-code-block pre {
  margin: 0 !important;
  padding: 12px 14px !important;
  overflow-x: auto;
  font-size: 13px !important;
  line-height: 1.55;
  box-sizing: border-box;
}

.tok-kw { color: #f43f5e; font-weight: 600; }
.tok-str { color: #a3e635; }
.tok-num { color: #fb923c; }
.tok-comm { color: #71717a; font-style: italic; }
.tok-fn { color: #38bdf8; }
.tok-type { color: #c084fc; }

.chat-table-wrap {
  overflow: hidden !important;
  overflow-x: auto !important;
  margin: 12px 0 !important;
  border-radius: 12px !important;
  border: 1px solid rgba(255, 255, 255, 0.1) !important;
  max-width: 100%;
}
.chat-md-table { width: 100%; border-collapse: collapse !important; border-spacing: 0 !important; font-size: 12px; }
.chat-md-table th, .chat-md-table td { padding: 8px 12px; border: 1px solid rgba(255, 255, 255, 0.07); text-align: left; }
.chat-md-table th { background: rgba(255, 255, 255, 0.05); font-weight: 600; color: var(--foreground); }
.chat-md-table tr:hover td { background: rgba(255, 255, 255, 0.02); }
.chat-md-table tbody tr td,
.chat-md-table tbody tr:first-child td,
.chat-md-table tbody tr:last-child td,
.chat-md-table tbody tr td:first-child,
.chat-md-table tbody tr td:last-child {
  border-radius: 0 !important;
}

/* Greyscale Flowchart Styling */
.chat-flowchart-card {
  background: rgba(255, 255, 255, 0.02) !important;
  border: 1px solid rgba(255, 255, 255, 0.1) !important;
  border-radius: 12px !important;
  padding: 12px 16px !important;
  margin: 12px 0 !important;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
  max-width: 100%;
  overflow-x: auto;
}
.chat-flowchart-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--foreground);
  margin-bottom: 10px;
}
.chat-flowchart-title-left { display: flex; align-items: center; gap: 8px; }
.chat-flowchart-body { line-height: 2; font-size: 13px; margin: 0; }
.chat-flow-node {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: #f4f4f5;
  font-weight: 600;
  font-size: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}
.chat-flow-arrow { color: #a1a1aa; font-weight: bold; padding: 0 4px; }

/* Unified Checklist Container & Greyscale Checkboxes */
.chat-checklist-card {
  background: rgba(255, 255, 255, 0.025);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 10px 14px;
  margin: 10px 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.chat-task-item { display: flex; align-items: center; gap: 8px; font-size: 13px; line-height: 1.4; }
.chat-checkbox-sq {
  width: 17px;
  height: 17px;
  border-radius: 5px;
  border: 1.5px solid rgba(255, 255, 255, 0.35);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all 120ms ease;
  box-sizing: border-box;
}
.chat-checkbox-sq.checked {
  background: #e4e4e7;
  border-color: #e4e4e7;
  color: #18181b;
}

/* Thought Process Accordion & Slide Transition */
.chat-thoughts-wrap {
  margin-bottom: 10px;
  width: 100%;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.06);
  overflow: hidden;
}
.chat-thoughts-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 7px 12px;
  background: transparent;
  border: none;
  cursor: pointer;
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
  transition: color 120ms ease;
}
.chat-thoughts-toggle:hover { color: var(--foreground); }
.chat-thoughts-toggle:focus, .chat-thoughts-toggle:focus-visible, .chat-thoughts-wrap:focus-within {
  outline: none !important; box-shadow: none !important; border-color: rgba(255, 255, 255, 0.06) !important;
}
.chat-thoughts-toggle:active { transform: none !important; }
.chat-thoughts-toggle svg { transform: none !important; }
.chat-thoughts-toggle .chat-thoughts-chevron { transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1) !important; }
.chat-thoughts-toggle.open .chat-thoughts-chevron { transform: rotate(180deg) !important; }
.chat-thoughts-content {
  padding: 0 12px;
  max-height: 0;
  opacity: 0;
  overflow: hidden;
  font-size: 12px;
  line-height: 1.55;
  color: #a1a1aa;
  border-top: 1px solid transparent;
  font-style: italic;
  transition: max-height 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.25s ease, padding 0.3s ease;
}
.chat-thoughts-content.open {
  max-height: 800px;
  opacity: 1;
  padding: 8px 12px 10px;
  border-top-color: rgba(255, 255, 255, 0.04);
}

.chat-msg-meta {
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
  font-size: 11px;
  color: var(--muted);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
}

.chat-recommendations {
  width: 100%;
  max-width: 720px;
  margin: 18px auto 0;
  display: flex;
  flex-direction: column;
}
.chat-rec-header { display: flex; align-items: center; justify-content: space-between; font-size: 13px; margin-bottom: 4px; }
.chat-rec-header span { color: #cbcbcb !important; font-size: 13px; font-weight: 500; }
.chat-rec-header-actions { display: flex; align-items: center; gap: 4px; }
.chat-rec-refresh-btn, .chat-rec-dismiss-btn {
  background: transparent; border: none; color: var(--muted); cursor: pointer;
  width: 26px; height: 26px; border-radius: 4px; display: inline-flex; align-items: center; justify-content: center;
  padding: 0; transition: color 140ms ease, background 140ms ease, transform 260ms cubic-bezier(0.16, 1, 0.3, 1);
}
.chat-rec-refresh-btn:hover, .chat-rec-dismiss-btn:hover { color: var(--foreground); background: var(--surface-secondary); }
.chat-rec-list { display: flex; flex-direction: column; transition: opacity 150ms cubic-bezier(0.16, 1, 0.3, 1), transform 150ms cubic-bezier(0.16, 1, 0.3, 1); }
.chat-rec-list.anim-out { opacity: 0; transform: translateY(-4px); }
.chat-rec-item { display: flex; align-items: baseline; gap: 16px; padding: 10px 2px; border-top: 1px solid rgba(255, 255, 255, 0.06); cursor: pointer; transition: opacity 120ms ease; }
.chat-rec-item:hover { opacity: 0.85; }
.chat-rec-cat { font-size: 13px; font-weight: 600; color: #cbcbcb !important; white-space: nowrap; flex-shrink: 0; min-width: 160px; }
.chat-rec-prompt { font-size: 13px; color: var(--muted); line-height: 1.4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (max-width: 640px) {
  .chat-rec-item { gap: 8px; padding: 8px 0; }
  .chat-rec-cat { min-width: 100px; font-size: 12px; }
  .chat-rec-prompt { font-size: 12px; }
}

/* In-place Markdown highlighting for Textarea */
.chat-input-wrap { position: relative; width: 100%; min-height: 28px; }
.chat-input-backdrop {
  position: absolute; inset: 0; pointer-events: none; white-space: pre-wrap; word-break: break-word;
  color: var(--foreground); font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
  font-size: 14px; line-height: 1.5; padding: 4px 2px; overflow: hidden; box-sizing: border-box; opacity: 0;
}
.chat-input-wrap.has-md .chat-input-backdrop { opacity: 0; }
.md-marker { display: none !important; font-size: 0 !important; opacity: 0 !important; width: 0 !important; }

/* Custom Right-Click Markdown Menu */
.chat-md-context-menu {
  position: fixed; z-index: 1000; min-width: 170px; padding: 6px; border-radius: 10px;
  background: rgba(24, 24, 27, 0.96); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.12); box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65);
  display: none; flex-direction: column; gap: 2px;
}
.chat-md-context-menu.show { display: flex; }
.chat-md-menu-item {
  display: flex; align-items: center; justify-content: space-between; padding: 5px 8px; border-radius: 6px;
  background: transparent; border: none; color: var(--foreground); font-size: 12px; cursor: pointer; text-align: left;
  transition: background 100ms ease;
}
.chat-md-menu-item:hover { background: rgba(255, 255, 255, 0.08); }
.chat-md-menu-item kbd { font-size: 10px; color: var(--muted); font-family: monospace; }
.chat-md-menu-sep { height: 1px; background: rgba(255, 255, 255, 0.08); margin: 3px 0; }
`;

// src/webui/styles-chat-nav.ts
var WEBUI_STYLES_CHAT_NAV = `
/* Message Jump Track & Ticks on Middle-Left */
.chat-scroll-area-wrap { position: relative; flex: 1; min-height: 0; display: flex; }
.chat-jump-track {
  position: absolute; left: 14px; top: 50%; transform: translateY(-50%);
  display: flex; flex-direction: column; align-items: center; gap: 8px; z-index: 15; pointer-events: none;
}
@media (max-width: 768px) { .chat-jump-track { left: 4px; } }
.chat-jump-tick {
  width: 6px; height: 6px; border-radius: 50%; background: #52525b; opacity: 0.5;
  cursor: pointer; pointer-events: auto; transition: all 180ms ease; position: relative;
}
.chat-jump-tick:hover, .chat-jump-tick.active {
  opacity: 1; background: #ffffff; transform: scale(1.3);
}
.chat-jump-tooltip {
  position: absolute; left: 18px; top: 50%; transform: translateY(-50%);
  background: var(--surface); border: 1px solid var(--separator); box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  padding: 6px 10px; border-radius: 6px; font-size: 11px; color: var(--foreground);
  min-width: 110px; max-width: 220px; pointer-events: none; opacity: 0; transition: opacity 120ms ease; z-index: 20;
}
.chat-jump-tooltip-title {
  min-width: 90px; max-width: 200px; white-space: nowrap; overflow: hidden;
  mask-image: linear-gradient(to right, black calc(100% - 24px), transparent 100%);
  -webkit-mask-image: linear-gradient(to right, black calc(100% - 24px), transparent 100%);
}
.chat-jump-tooltip-time { display: block; font-size: 10px; color: var(--muted); margin-top: 2px; }
.chat-jump-tick:hover .chat-jump-tooltip { opacity: 1; }
@media (max-width: 1024px) {
  .chat-jump-tooltip { display: none !important; opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; }
}

/* Floating Scroll Down Button */
.chat-scroll-down-btn {
  position: absolute; top: -46px; left: 50%; transform: translateX(-50%) translateY(6px);
  width: 36px; height: 36px; min-width: 36px; min-height: 36px; border-radius: 50%;
  background: rgba(24, 24, 27, 0.85); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.14); color: #ffffff;
  display: inline-flex; align-items: center; justify-content: center; padding: 0; box-sizing: border-box;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45); cursor: pointer; opacity: 0; pointer-events: none;
  transition: opacity 180ms ease, transform 180ms ease, background 120ms ease; z-index: 25;
}
.chat-scroll-down-btn.visible { opacity: 1; pointer-events: auto; transform: translateX(-50%) translateY(0); }
.chat-scroll-down-btn:hover { background: rgba(39, 39, 42, 0.95); }
.chat-scroll-down-btn svg { width: 16px; height: 16px; stroke: #ffffff !important; color: #ffffff !important; }

/* In-Chat Search Highlighting & Floating Result Box */
.chat-search-match { background: rgba(234, 179, 8, 0.35); color: inherit; border-radius: 3px; padding: 1px 2px; }
.chat-search-match-active { background: #f59e0b !important; color: #000000 !important; font-weight: 600; outline: 2px solid #fbbf24; }
.chat-search-floating-bar {
  position: absolute; top: 12px; left: 50%; transform: translateX(-50%); display: inline-flex;
  align-items: center; gap: 8px; padding: 6px 14px; background: var(--surface); border: 1px solid var(--separator);
  border-radius: 20px; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45); z-index: 30; font-size: 13px; animation: chatFadeDown 160ms ease-out;
}
@keyframes chatFadeDown { from { opacity: 0; transform: translate(-50%, -8px); } to { opacity: 1; transform: translate(-50%, 0); } }
.chat-search-floating-bar span { color: var(--muted); font-variant-numeric: tabular-nums; }
.chat-search-nav-btn {
  background: transparent; border: none; color: var(--foreground); cursor: pointer;
  padding: 4px; border-radius: 4px; display: inline-flex; align-items: center; justify-content: center;
}
.chat-search-nav-btn:hover { background: var(--surface-secondary); }

/* Sidebar Timeline Headers & Collapsible Sections */
.chat-timeline-header { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); padding: 10px 12px 4px 12px; }
.chat-timeline-list { display: flex; flex-direction: column; gap: 2px; }
.chat-timeline-expand {
  font-size: 12px; color: var(--muted); background: transparent; border: none; cursor: pointer;
  padding: 6px 12px; text-align: left; border-radius: 6px; transition: color 120ms ease;
}
.chat-timeline-expand:hover { color: var(--foreground); }

/* Staged Media Item 50/50 Split & Hover Dimming */
.chat-staged-media-item {
  position: relative; display: inline-flex; align-items: center; gap: 8px; height: 32px;
  padding: 4px 8px 4px 4px !important; background: var(--surface-secondary); border: 1px solid var(--separator);
  border-radius: 8px; font-size: 12px; cursor: pointer; overflow: hidden; max-width: 180px;
  user-select: none; box-sizing: border-box;
}
.chat-media-stage-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap !important; max-width: 120px; }
.chat-staged-content { display: inline-flex; align-items: center; gap: 6px; min-width: 0; transition: opacity 140ms ease, filter 140ms ease; }
.chat-staged-media-item:hover .chat-staged-content { opacity: 0.55; filter: brightness(0.6); }
.chat-staged-split-overlay { position: absolute; inset: 0; display: flex; opacity: 1; pointer-events: none; }
.chat-staged-overlay-preview, .chat-staged-overlay-delete {
  height: 100%; display: inline-flex; align-items: center;
  font-size: 11px; font-weight: 600; opacity: 0; pointer-events: auto;
  transition: opacity 140ms ease, background 140ms ease;
}
.chat-staged-overlay-preview {
  width: 58%; justify-content: flex-start; padding-left: 10px; color: #ffffff;
  background: #3f3f46;
  mask-image: linear-gradient(to right, black 25%, transparent 100%);
  -webkit-mask-image: linear-gradient(to right, black 25%, transparent 100%);
}
.chat-staged-overlay-preview:hover {
  opacity: 1; background: #52525b;
}
.chat-staged-overlay-delete {
  width: 58%; margin-left: auto; justify-content: flex-end; padding-right: 10px; color: #ffffff;
  background: #dc2626;
  mask-image: linear-gradient(to left, black 25%, transparent 100%);
  -webkit-mask-image: linear-gradient(to left, black 25%, transparent 100%);
}
.chat-staged-overlay-delete:hover {
  opacity: 1; background: #ef4444;
}

/* Clear All Staged Files Button */
.chat-clear-all-btn {
  height: 32px; padding: 0 12px; border-radius: 8px; background: rgba(239, 68, 68, 0.15);
  border: 1px solid rgba(239, 68, 68, 0.3); color: #ef4444; font-size: 12px; font-weight: 600;
  cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 4px;
  transition: all 120ms ease; box-sizing: border-box;
}
.chat-clear-all-btn:hover { background: #ef4444; color: #ffffff; }

/* Lightbox Image Zoom Controls */
.chat-lightbox-img-wrap { position: relative; max-width: 92vw; max-height: 86vh; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.chat-lightbox-img { max-width: 92vw; max-height: 86vh; object-fit: contain; transition: transform 120ms ease-out; user-select: none; }
.chat-lightbox-zoom-bar {
  position: absolute; bottom: 24px; left: 50%; transform: translateX(-50%); display: inline-flex;
  align-items: center; gap: 6px; background: rgba(24, 24, 27, 0.85); border: none !important;
  backdrop-filter: blur(12px); padding: 6px 14px; border-radius: 24px; z-index: 40;
}
.chat-lightbox-zoom-btn {
  background: transparent; border: none; color: #ffffff; padding: 4px 8px; font-size: 12px;
  font-weight: 500; cursor: pointer; border-radius: 4px; display: inline-flex; align-items: center; justify-content: center;
}
.chat-lightbox-zoom-btn:hover { background: rgba(255, 255, 255, 0.15); }
`;

// src/webui/styles-chat-preview.ts
var WEBUI_STYLES_CHAT_PREVIEW = `
.chat-workspace {
  display: flex; width: 100%; height: 100%; position: relative; overflow: hidden;
}
.chat-workspace #chat-container {
  flex: 1 1 100%; min-width: 0;
  transition: width 0.3s cubic-bezier(0.16, 1, 0.3, 1), flex 0.3s cubic-bezier(0.16, 1, 0.3, 1),
              max-width 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.22s ease;
}

.chat-preview-panel {
  display: flex; flex-direction: column; background: var(--background);
  border-left: 1px solid var(--separator); height: 100%; position: relative;
  box-sizing: border-box; overflow: hidden; z-index: 20;
}

.chat-preview-panel, .chat-preview-panel *,
.chat-preview-panel:focus, .chat-preview-panel:focus-visible,
.chat-preview-icon-btn:focus, .chat-preview-icon-btn:focus-visible,
.chat-preview-copy-btn:focus, .chat-preview-copy-btn:focus-visible,
.chat-preview-dl-toggle:focus, .chat-preview-dl-toggle:focus-visible {
  outline: none !important; box-shadow: none !important;
}

@media (min-width: 1025px) {
  .chat-preview-panel {
    width: 0; min-width: 0; max-width: 0; opacity: 0; pointer-events: none;
    transform: translateX(20px); border-left-color: transparent;
    transition: width 0.3s cubic-bezier(0.16, 1, 0.3, 1), max-width 0.3s cubic-bezier(0.16, 1, 0.3, 1),
                flex 0.3s cubic-bezier(0.16, 1, 0.3, 1), transform 0.3s cubic-bezier(0.16, 1, 0.3, 1),
                opacity 0.22s ease, border-left-color 0.2s ease;
  }
  .chat-preview-panel.open {
    width: 50%; min-width: 420px; max-width: 860px; opacity: 1; pointer-events: auto;
    transform: translateX(0); border-left-color: var(--separator);
  }
  .chat-workspace.has-preview #chat-container {
    flex: 1 1 50%; width: 50%; max-width: 50%;
  }
}

@media (max-width: 1024px) {
  .chat-preview-panel {
    position: fixed; inset: 0; width: 100vw !important; max-width: 100vw !important;
    height: 100vh !important; z-index: 150; background: rgba(18, 18, 18, 0.98);
    backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px); border-left: none;
    transform: translateY(100%); opacity: 0; pointer-events: none;
    transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.22s ease;
  }
  .chat-preview-panel.open { transform: translateY(0); opacity: 1; pointer-events: auto; }
}

#sidebar {
  transition: margin-left 0.3s cubic-bezier(0.16, 1, 0.3, 1) !important;
}
body.chat-preview-fullscreen #sidebar {
  margin-left: calc(-1 * var(--sidebar-w)) !important; pointer-events: none !important;
}
body.chat-preview-fullscreen #chat-container {
  width: 0 !important; max-width: 0 !important; min-width: 0 !important;
  flex: 0 0 0% !important; opacity: 0 !important; overflow: hidden !important; pointer-events: none !important;
}
body.chat-preview-fullscreen .chat-preview-panel {
  position: relative !important; width: 100% !important; max-width: 100% !important;
  flex: 1 1 100% !important; border-left: none !important; transform: none !important;
  opacity: 1 !important; pointer-events: auto !important;
}

.chat-preview-header {
  height: 56px; min-height: 56px; padding: 0 16px; display: flex; align-items: center;
  justify-content: space-between; gap: 12px; border-bottom: 1px solid var(--separator);
  background: var(--background); flex-shrink: 0;
}
.chat-preview-header-left { display: flex; align-items: center; gap: 12px; min-width: 0; flex: 1; }
.chat-preview-header-left .segmented-control { min-height: 32px; padding: 2px; border-radius: 8px; }
.chat-preview-header-left .segmented-btn { padding: 4px 10px; border-radius: 6px; font-size: 12px; line-height: 1; }
.chat-preview-header-left .segmented-thumb { top: 2px; bottom: 2px; border-radius: 6px; }

.chat-preview-title-wrap { display: flex; align-items: center; gap: 8px; min-width: 0; overflow: hidden; }
.chat-preview-title {
  font-size: 13px; font-weight: 600; color: var(--foreground);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.chat-preview-format-badge {
  display: inline-flex; align-items: center; justify-content: center; padding: 2px 7px;
  border-radius: 6px; background: var(--surface-secondary); border: 1px solid rgba(255, 255, 255, 0.12);
  color: var(--muted); font-size: 10px; font-weight: 700; letter-spacing: 0.06em;
  text-transform: uppercase; flex-shrink: 0;
}

.chat-preview-header-right { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
.chat-preview-action-group {
  display: inline-flex; align-items: center; background: var(--surface-secondary);
  border-radius: 9999px; padding: 2px; position: relative; transition: background 120ms ease;
  border: 1px solid rgba(255, 255, 255, 0.08);
}
.chat-preview-action-group:hover { background: var(--surface-tertiary); }
.chat-preview-copy-btn {
  background: transparent !important; border: none !important; color: var(--foreground) !important;
  font-size: 12px !important; font-weight: 500 !important; padding: 5px 10px !important;
  border-radius: 9999px 0 0 9999px !important; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;
}
.chat-preview-copy-btn:hover { color: #ffffff !important; }
.chat-preview-dl-toggle {
  background: transparent !important; border: none !important; color: var(--muted) !important;
  padding: 5px 8px !important; border-radius: 0 9999px 9999px 0 !important; cursor: pointer; display: inline-flex;
  align-items: center; justify-content: center; border-left: 1px solid rgba(255, 255, 255, 0.16) !important;
}
.chat-preview-dl-toggle:hover { color: var(--foreground) !important; }
.chat-preview-dl-header {
  padding: 6px 12px 6px; font-size: 10px; font-weight: 700; color: var(--muted);
  text-transform: uppercase; letter-spacing: 0.06em; border-bottom: 1px solid var(--separator);
  margin-bottom: 4px; user-select: none;
}

.chat-preview-icon-btn {
  width: 32px !important; height: 32px !important; border-radius: 50% !important; background: transparent !important;
  border: none !important; color: var(--muted) !important; display: inline-flex !important;
  align-items: center !important; justify-content: center !important; cursor: pointer; padding: 0 !important;
  transition: all 120ms ease;
}
.chat-preview-icon-btn:hover { background: var(--surface-secondary) !important; color: var(--foreground) !important; }

.chat-preview-body {
  flex: 1 1 auto; overflow: auto; position: relative;
  box-sizing: border-box; scrollbar-width: thin; scrollbar-color: rgba(255, 255, 255, 0.18) transparent;
}
.chat-preview-body::-webkit-scrollbar, .chat-preview-code-wrap::-webkit-scrollbar {
  width: 7px; height: 7px;
}
.chat-preview-body::-webkit-scrollbar-track, .chat-preview-code-wrap::-webkit-scrollbar-track {
  background: transparent;
}
.chat-preview-body::-webkit-scrollbar-thumb, .chat-preview-code-wrap::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.18); border-radius: 4px;
}
.chat-preview-body::-webkit-scrollbar-thumb:hover, .chat-preview-code-wrap::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.3);
}

.chat-preview-doc {
  max-width: 820px; margin: 0 auto; color: var(--foreground); line-height: 1.65;
  padding: 16px 28px 40px; min-width: 0; box-sizing: border-box;
}
.chat-preview-doc > :first-child { margin-top: 0 !important; }
.chat-preview-doc pre, .chat-preview-doc table { overflow-x: auto; max-width: 100%; }
.chat-preview-doc h1 {
  font-size: 22px; font-weight: 700; letter-spacing: -0.02em; color: #ffffff;
  margin: 0 0 16px 0; padding-bottom: 12px; border-bottom: 1px solid var(--separator);
}
.chat-preview-doc h2 { font-size: 17px; font-weight: 600; margin: 20px 0 8px; color: #ffffff; }
.chat-preview-doc h3 { font-size: 14px; font-weight: 600; margin: 16px 0 6px; }
.chat-preview-doc p { margin-bottom: 12px; color: #e4e4e7; font-size: 13.5px; }

.chat-preview-ide {
  display: flex; min-height: 100%; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12.5px; line-height: 1.6; padding: 10px 0;
}
.chat-preview-gutter {
  flex: 0 0 36px; width: 36px; padding: 0 8px 0 4px; text-align: right; color: #52525b;
  border-right: 1px solid rgba(255, 255, 255, 0.08); user-select: none; font-size: 11.5px;
}
.chat-preview-code-wrap { flex: 1 1 auto; padding: 0 16px 0 14px; overflow-x: auto; white-space: pre; }

.chat-preview-iframe {
  width: 100%; height: 100%; min-height: 520px; border: none; border-radius: 8px; background: #ffffff;
}

.chat-file-card {
  display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: 10px;
  background: var(--surface-secondary); border: 1px solid rgba(255, 255, 255, 0.08);
  cursor: pointer; transition: all 120ms ease; margin: 6px 0; user-select: none; max-width: 320px;
}
.chat-file-card:hover {
  background: var(--surface-tertiary); border-color: rgba(255, 255, 255, 0.16); transform: translateY(-1px);
}
.chat-file-card-icon {
  width: 30px; height: 30px; border-radius: 6px; background: rgba(255, 255, 255, 0.06);
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.chat-file-card-meta { display: flex; flex-direction: column; min-width: 0; flex: 1; }
.chat-file-card-name {
  font-size: 13px; font-weight: 600; color: var(--foreground); overflow: hidden;
  text-overflow: ellipsis; white-space: nowrap;
}
.chat-file-card-desc { font-size: 11px; color: var(--muted); }
`;

// src/webui/styles-chat-tools.ts
var WEBUI_STYLES_CHAT_TOOLS = `
@keyframes chat-shimmer-sweep {
  0% { -webkit-mask-position: 200% 0; mask-position: 200% 0; }
  100% { -webkit-mask-position: -200% 0; mask-position: -200% 0; }
}

.chat-live-status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 0;
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
  font-size: 13.5px;
  font-weight: 500;
  letter-spacing: -0.01em;
  color: #f4f4f5;
  user-select: none;
  -webkit-mask-image: linear-gradient(90deg, rgba(255, 255, 255, 0.38) 0%, rgba(255, 255, 255, 0.7) 20%, #ffffff 50%, rgba(255, 255, 255, 0.7) 80%, rgba(255, 255, 255, 0.38) 100%);
  mask-image: linear-gradient(90deg, rgba(255, 255, 255, 0.38) 0%, rgba(255, 255, 255, 0.7) 20%, #ffffff 50%, rgba(255, 255, 255, 0.7) 80%, rgba(255, 255, 255, 0.38) 100%);
  -webkit-mask-size: 250% 100%;
  mask-size: 250% 100%;
  animation: chat-shimmer-sweep 2.5s infinite linear;
}

.chat-shimmer-text {
  display: inline-block;
  font-family: inherit;
  font-weight: 500;
}

.chat-live-status-icon {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  color: inherit;
}

.chat-live-status-logo {
  width: 14px;
  height: 14px;
}

.chat-live-status-timer {
  font-family: inherit;
  font-variant-numeric: tabular-nums;
  font-size: 12.5px;
  margin-left: 2px;
  color: inherit;
}

.chat-process-container {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  margin: 4px 0 8px;
}

.chat-tool-card {
  display: flex;
  flex-direction: column;
  border-radius: 8px;
  transition: background 120ms ease;
  width: 100%;
  box-sizing: border-box;
}

.chat-tool-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 5px 8px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  background: transparent;
  transition: background 120ms ease, color 120ms ease;
  user-select: none;
  width: 100%;
  box-sizing: border-box;
  text-align: left;
  border: none;
  color: inherit;
}

.chat-tool-header:hover {
  background: rgba(255, 255, 255, 0.04);
}

.chat-tool-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.chat-tool-icon {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  color: #a1a1aa;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.chat-tool-label {
  color: #a1a1aa;
  font-weight: 500;
  white-space: nowrap;
}

.chat-tool-desc {
  color: #f4f4f5;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
  margin-left: 2px;
}

.chat-tool-chevron {
  width: 12px;
  height: 12px;
  flex-shrink: 0;
  color: #71717a;
  transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  margin-left: 6px;
}

.chat-tool-card.open > .chat-tool-header .chat-tool-chevron,
.chat-tool-group.open > .chat-tool-group-header .chat-tool-chevron {
  transform: rotate(90deg);
}

.chat-tool-code {
  background: #111113;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  padding: 10px 14px;
  font-family: "JetBrains Mono", Menlo, Monaco, Consolas, "Courier New", monospace !important;
  font-size: 12px;
  line-height: 1.55;
  color: #f4f4f5;
  margin: 4px 0 6px 22px;
  overflow-x: auto;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4);
  white-space: pre-wrap;
  word-break: break-word;
}

.chat-tool-code .tok-comm {
  color: #71717a;
  font-style: normal;
}

.chat-tool-group {
  display: flex;
  flex-direction: column;
  border-radius: 8px;
  width: 100%;
}

.chat-tool-group-header {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  color: #d4d4d8;
  background: transparent;
  border: none;
  width: auto;
  align-self: flex-start;
  box-sizing: border-box;
  text-align: left;
}

.chat-tool-group-header:hover {
  background: rgba(255, 255, 255, 0.04);
}

.chat-tool-sublist {
  display: none;
  flex-direction: column;
  gap: 3px;
  padding-left: 14px;
  margin-left: 10px;
  border-left: 1px solid rgba(255, 255, 255, 0.08);
  margin-top: 2px;
  margin-bottom: 4px;
}

.chat-tool-group.open > .chat-tool-sublist {
  display: flex;
}

.chat-thought-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: #a1a1aa;
  padding: 4px 8px;
}

.chat-thought-atom-icon {
  width: 14px;
  height: 14px;
  color: #71717a;
  flex-shrink: 0;
}

.chat-process-accordion {
  margin-bottom: 8px;
}

.chat-model-combobox { border-radius: 9999px !important; padding: 6px 12px !important; gap: 6px !important; }
.chat-model-selected-effort { font-size: 11.5px; font-weight: 500; color: var(--muted, #8b949e); margin-left: 1px; }
.chat-model-item {
  display: flex; align-items: center; justify-content: space-between; width: 100%;
  padding: 6px 10px; font-size: 13px; color: #e4e4e7; border-radius: 6px;
  background: transparent; border: none; cursor: pointer; text-align: left;
  box-sizing: border-box; transition: background 100ms ease; user-select: none;
}
.chat-model-item:hover, .chat-model-item.hovered { background: #27272a; color: #ffffff; }
.chat-model-item.selected { font-weight: 500; color: #ffffff; }
.chat-model-item-name { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.chat-model-item-effort { font-size: 12px; color: #a1a1aa; margin-left: auto; margin-right: 6px; font-weight: 400; }
.chat-model-item-chevron { width: 12px; height: 12px; color: #a1a1aa; flex-shrink: 0; }
.chat-effort-flyout {
  position: absolute; left: calc(100% + 6px); z-index: 105; min-width: 120px;
  background: rgba(18, 18, 18, 0.98); backdrop-filter: blur(28px); border: 1px solid #27272a;
  border-radius: 12px; box-shadow: 0 16px 40px rgba(0, 0, 0, 0.8); padding: 4px;
  display: flex; flex-direction: column; gap: 2px;
}
.chat-effort-subitem {
  display: flex; align-items: center; justify-content: space-between; width: 100%;
  padding: 6px 10px; font-size: 13px; color: #e4e4e7; border-radius: 6px;
  background: transparent; border: none; cursor: pointer; text-align: left;
  box-sizing: border-box; transition: background 100ms ease;
}
.chat-effort-subitem:hover { background: #27272a; color: #ffffff; }
.chat-effort-subitem.selected { color: #ffffff; font-weight: 600; }
.chat-effort-subitem .check { color: #ffffff; font-size: 12px; margin-left: 8px; }
`;

// src/webui/styles-theme-light.ts
var WEBUI_STYLES_THEME_LIGHT = `
/* Sidebar Footer Actions Layout */
.sidebar-footer-actions {
  display: flex; align-items: center; gap: var(--sp-2); position: relative; width: 100%;
}
.sidebar-footer-actions .logout-btn { flex: 1 1 auto; min-width: 0; }

/* Theme Toggle Button: No BG & No Border */
.theme-combobox-wrapper { position: relative; flex: 0 0 auto; }
.theme-toggle-btn {
  display: inline-flex; align-items: center; justify-content: center;
  width: 36px; height: 36px; border-radius: var(--r-full);
  border: none !important; background: transparent !important;
  color: var(--muted); cursor: pointer; padding: 0;
  transition: all 120ms ease; user-select: none;
}
.theme-toggle-btn:hover { background: var(--surface-secondary) !important; color: var(--foreground) !important; }
.theme-toggle-btn:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
.theme-toggle-btn svg {
  width: 17px; height: 17px; stroke: currentColor; stroke-width: 2;
  fill: none; stroke-linecap: round; stroke-linejoin: round; display: block;
}

/* Upward ComboBox Menu */
.theme-combobox-menu {
  position: absolute; bottom: calc(100% + 8px); right: 0; min-width: 148px;
  background: var(--overlay); border: 1px solid var(--border); border-radius: var(--r-md);
  box-shadow: 0 10px 25px -5px rgba(0,0,0,0.25), 0 8px 10px -6px rgba(0,0,0,0.15);
  padding: 4px; z-index: 100; display: flex; flex-direction: column; gap: 2px;
}
.theme-combobox-menu[hidden] { display: none !important; }
.theme-option {
  display: flex; align-items: center; gap: 8px; width: 100%; padding: 7px 10px;
  border-radius: var(--r-sm); border: none; background: transparent; color: var(--foreground);
  font-size: 13px; font-weight: 500; cursor: pointer; text-align: left; transition: background 120ms ease;
}
.theme-option:hover, .theme-option:focus-visible { background: var(--surface-secondary); outline: none; }
.theme-option.selected { font-weight: 600; background: color-mix(in srgb, var(--accent) 12%, transparent); }
.theme-opt-icon { font-size: 14px; display: inline-flex; align-items: center; justify-content: center; width: 18px; color: currentColor; }
.theme-opt-icon svg { stroke: currentColor; display: block; }
.theme-opt-label { flex: 1 1 auto; }
.theme-opt-check { font-size: 13px; font-weight: 700; color: var(--foreground); opacity: 0; display: inline-flex; align-items: center; }
.theme-opt-check svg { stroke: currentColor; display: block; }
.theme-option.selected .theme-opt-check { opacity: 1; }

/* [data-theme="light"] Greyscale Overrides Across All Views */
[data-theme="light"] { color-scheme: light; }
[data-theme="light"] #mobile-nav { background: rgba(255, 255, 255, 0.92); border-bottom: 1px solid var(--separator); }
[data-theme="light"] #menu-toggle { color: var(--foreground) !important; }

/* Sidebar Navigation & Red Logout on Hover */
[data-theme="light"] .sidebar-profile:hover { background: var(--surface-secondary); }
[data-theme="light"] .nav-item:not(.logout-btn):hover,
[data-theme="light"] .nav-item:not(.logout-btn).active { background: var(--surface-secondary); color: var(--foreground); }
[data-theme="light"] .logout-btn:hover { background: color-mix(in srgb, #ef4444 14%, transparent) !important; color: #ef4444 !important; }
[data-theme="light"] .logout-btn:hover .nav-icon { stroke: #ef4444 !important; }

/* Hover Text Visibility Fix (No white text on light buttons) */
[data-theme="light"] .chat-new-btn:hover,
[data-theme="light"] .chat-search-pill:hover,
[data-theme="light"] .chat-export-btn:hover,
[data-theme="light"] .chat-action-btn:hover,
[data-theme="light"] .chat-code-copy-btn:hover,
[data-theme="light"] .chat-preview-copy-btn:hover,
[data-theme="light"] .chat-upload-btn:hover,
[data-theme="light"] .chat-more-btn:hover {
  color: var(--foreground) !important; background: var(--surface-secondary) !important;
}
[data-theme="light"] .chat-search-pill:hover svg,
[data-theme="light"] .chat-export-btn:hover svg,
[data-theme="light"] .chat-upload-btn:hover svg { stroke: var(--foreground) !important; }

/* New Chat Greeting & Suggested Questions Titles Darker */
[data-theme="light"] .chat-empty-title,
[data-theme="light"] .chat-container.empty-chat .chat-empty-title { color: var(--foreground) !important; font-weight: 500 !important; }
[data-theme="light"] .chat-rec-header,
[data-theme="light"] .chat-rec-header span,
[data-theme="light"] .chat-rec-cat { color: var(--foreground) !important; font-weight: 600 !important; }
[data-theme="light"] .chat-rec-prompt { color: var(--muted) !important; }
[data-theme="light"] .chat-rec-item { border-top: 1px solid var(--border) !important; }
[data-theme="light"] .chat-rec-item:hover .chat-rec-prompt { color: var(--foreground) !important; }

/* Remove Catalog Border on Models Page & Style Grid/Cards */
[data-theme="light"] .catalog-card,
[data-theme="light"] .catalog-section,
[data-theme="light"] .card:has(.grid) { border: none !important; box-shadow: none !important; background: transparent !important; }
[data-theme="light"] .model-card-item {
  background: var(--surface) !important; border: 1px solid var(--border) !important; box-shadow: 0 1px 3px rgba(0,0,0,0.05);
}
[data-theme="light"] .model-card-item:hover { background: #ffffff !important; border-color: var(--foreground) !important; }

/* Cards, Sections, Modals & Login Panel */
[data-theme="light"] .card,
[data-theme="light"] .login-card,
[data-theme="light"] .modal-dialog,
[data-theme="light"] .chart-card {
  background: var(--surface) !important; border: 1px solid var(--border) !important;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04) !important;
}

/* List Containers & Separated Row Item Backgrounds */
[data-theme="light"] .table-card { background: var(--surface-secondary) !important; border: 1px solid var(--border) !important; }
[data-theme="light"] .table-container { border-color: var(--border) !important; }
[data-theme="light"] th { color: var(--muted) !important; background: transparent !important; }
[data-theme="light"] tbody tr td { background: var(--surface) !important; color: var(--foreground) !important; }
[data-theme="light"] tbody tr:hover td { background: #ffffff !important; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
[data-theme="light"] .cell-primary { color: var(--foreground) !important; }
[data-theme="light"] .cell-muted { color: var(--muted) !important; }
[data-theme="light"] .copy-btn:hover { color: var(--foreground) !important; }

/* Toggle Switches */
[data-theme="light"] .switch-track.active { background: var(--foreground) !important; border-color: var(--foreground) !important; }
[data-theme="light"] .switch-track.active .switch-thumb { background: var(--background) !important; }
[data-theme="light"] .switch-track:not(.active) { background: var(--border) !important; border: 1px solid var(--border) !important; }
[data-theme="light"] .switch-track:not(.active) .switch-thumb { background: #ffffff !important; }

/* Form Controls, Inputs & Comboboxes */
[data-theme="light"] input[type="text"],
[data-theme="light"] input[type="password"],
[data-theme="light"] input[type="search"],
[data-theme="light"] select,
[data-theme="light"] textarea {
  background: var(--field-background) !important; border: 1px solid var(--border) !important; color: var(--foreground) !important;
}
[data-theme="light"] input:focus, [data-theme="light"] select:focus, [data-theme="light"] textarea:focus {
  border-color: var(--foreground) !important; box-shadow: 0 0 0 2px color-mix(in srgb, var(--foreground) 15%, transparent) !important;
}
[data-theme="light"] .combobox-trigger {
  background: var(--field-background) !important; border: 1px solid var(--border) !important; color: var(--foreground) !important;
}
[data-theme="light"] .combobox-trigger:hover { background: var(--surface-secondary) !important; border-color: var(--foreground) !important; }
[data-theme="light"] .popover-menu,
[data-theme="light"] .combobox-menu,
[data-theme="light"] .combobox-dropdown,
[data-theme="light"] .filter-popover,
[data-theme="light"] .columns-popover,
[data-theme="light"] .chat-md-context-menu {
  background: var(--overlay) !important; border: 1px solid var(--border) !important;
  box-shadow: 0 12px 36px rgba(0,0,0,0.12) !important; color: var(--foreground) !important;
}
[data-theme="light"] .popover-item,
[data-theme="light"] .chat-md-menu-item { color: var(--foreground) !important; }
[data-theme="light"] .popover-item:hover,
[data-theme="light"] .chat-md-menu-item:hover { background: var(--surface-secondary) !important; }
[data-theme="light"] .chat-md-menu-sep { background: var(--border) !important; }

/* Segmented Controls & Buttons */
[data-theme="light"] .segmented-control { background: var(--surface-secondary) !important; border: 1px solid var(--border) !important; }
[data-theme="light"] .segmented-thumb { background: #ffffff !important; box-shadow: 0 1px 3px rgba(0,0,0,0.1), 0 1px 2px rgba(0,0,0,0.06) !important; }
[data-theme="light"] .segmented-btn { color: var(--muted) !important; }
[data-theme="light"] .segmented-btn:hover { color: var(--foreground) !important; }
[data-theme="light"] .segmented-btn.active { color: var(--foreground) !important; font-weight: 600 !important; }
[data-theme="light"] button.primary, [data-theme="light"] .btn.primary {
  background: var(--foreground) !important; color: var(--background) !important; border: none !important;
}
[data-theme="light"] button.primary:hover, [data-theme="light"] .btn.primary:hover {
  background: color-mix(in srgb, var(--foreground) 85%, transparent) !important;
}
[data-theme="light"] .pill-btn { background: var(--surface) !important; border: 1px solid var(--border) !important; color: var(--foreground) !important; }
[data-theme="light"] .pill-btn:hover { background: var(--surface-secondary) !important; }
[data-theme="light"] .action-btn { border: 1px solid var(--border); }

/* AI Chat Composer, Inputs, Bubbles & Chips */
[data-theme="light"] .chat-composer-box,
[data-theme="light"] .chat-composer-box:hover,
[data-theme="light"] .chat-composer-box:focus-within {
  background: var(--surface) !important; border: 1px solid var(--border) !important; box-shadow: 0 4px 20px rgba(0,0,0,0.06) !important;
}
[data-theme="light"] .chat-textarea,
[data-theme="light"] .chat-textarea:hover,
[data-theme="light"] .chat-textarea:focus,
[data-theme="light"] .chat-textarea:focus-visible { color: var(--foreground) !important; }
[data-theme="light"] .chat-textarea::before { color: var(--muted) !important; }
[data-theme="light"] .chat-drop-overlay { background: rgba(255, 255, 255, 0.95) !important; color: var(--foreground) !important; }
[data-theme="light"] .chat-model-pill {
  background: var(--surface-secondary) !important; color: var(--foreground) !important; border: 1px solid var(--border) !important;
}
[data-theme="light"] .chat-send-btn { background: var(--foreground) !important; color: var(--background) !important; }
[data-theme="light"] .chat-send-btn svg { stroke: var(--background) !important; }
[data-theme="light"] .chat-action-btn { color: var(--muted) !important; }
[data-theme="light"] .chat-attachment-card,
[data-theme="light"] .chat-file-card { background: var(--surface) !important; border: 1px solid var(--border) !important; }
[data-theme="light"] .chat-attachment-card:hover,
[data-theme="light"] .chat-file-card:hover { background: var(--surface-secondary) !important; }
[data-theme="light"] .chat-attachment-thumb,
[data-theme="light"] .chat-file-card-icon {
  background: var(--surface-secondary) !important; color: var(--foreground) !important; border: 1px solid var(--border) !important;
}
[data-theme="light"] .chat-bubble.user {
  background: var(--surface-secondary) !important; color: var(--foreground) !important; border: 1px solid var(--border) !important;
}
[data-theme="light"] .chat-rec-chip { background: var(--surface) !important; border: 1px solid var(--border) !important; color: var(--foreground) !important; }
[data-theme="light"] .chat-rec-chip:hover { background: var(--surface-secondary) !important; border-color: var(--foreground) !important; }
[data-theme="light"] .chat-thought-block { background: var(--surface-secondary) !important; border-left-color: var(--border) !important; }
[data-theme="light"] .chat-thought-block summary { color: var(--muted) !important; }
[data-theme="light"] .chat-search-pill {
  background: var(--surface) !important; border-color: var(--border) !important; box-shadow: 0 4px 12px rgba(0,0,0,0.08) !important;
}
[data-theme="light"] .chat-scroll-down-btn {
  background: var(--surface) !important; color: var(--foreground) !important; border: 1px solid var(--border) !important;
}
[data-theme="light"] .chat-scroll-down-btn:hover { background: var(--surface-secondary) !important; }
[data-theme="light"] .chat-jump-track { background: var(--surface-secondary) !important; border-color: var(--border) !important; }
[data-theme="light"] .chat-jump-dot { background: var(--muted) !important; }
[data-theme="light"] .chat-jump-dot.active { background: var(--foreground) !important; }
[data-theme="light"] .chat-jump-tooltip {
  background: var(--overlay) !important; color: var(--foreground) !important;
  border: 1px solid var(--border) !important; box-shadow: 0 4px 12px rgba(0,0,0,0.1) !important;
}

/* Markdown Tables with BG, Shaded Header & Borders */
[data-theme="light"] .chat-table-wrap {
  background: var(--surface) !important; border: 1px solid var(--border) !important; box-shadow: 0 1px 3px rgba(0,0,0,0.05) !important;
}
[data-theme="light"] .chat-md-table { background: var(--surface) !important; }
[data-theme="light"] .chat-md-table th {
  background: var(--surface-secondary) !important; color: var(--foreground) !important;
  font-weight: 600 !important; border-bottom: 1px solid var(--border) !important;
  border-top: none !important; border-left: none !important; border-right: none !important;
}
[data-theme="light"] .chat-md-table td {
  border-bottom: 1px solid var(--border) !important; border-top: none !important;
  border-left: none !important; border-right: none !important; color: var(--foreground) !important;
}
[data-theme="light"] .chat-md-table tr:hover td { background: var(--surface-secondary) !important; }
[data-theme="light"] .chat-inline-code,
[data-theme="light"] p code, [data-theme="light"] li code, [data-theme="light"] td code {
  background: var(--surface-secondary) !important; border: 1px solid var(--border) !important; color: var(--foreground) !important;
}

/* Code Blocks, Flowcharts, Headings & Preview Panel */
[data-theme="light"] .chat-preview-doc h1,
[data-theme="light"] .chat-preview-doc h2,
[data-theme="light"] .chat-preview-doc h3 { color: var(--foreground) !important; border-bottom-color: var(--border) !important; }
[data-theme="light"] .chat-preview-doc p { color: var(--foreground) !important; }
[data-theme="light"] .chat-preview-dl-toggle { border-left: 1px solid var(--border) !important; }
[data-theme="light"] .chat-preview-action-group { background: var(--surface) !important; border-color: var(--border) !important; }
[data-theme="light"] .chat-preview-action-group:hover { background: var(--surface-secondary) !important; }
[data-theme="light"] .chat-code-block {
  background: var(--surface) !important; border: 1px solid var(--border) !important; box-shadow: 0 2px 8px rgba(0,0,0,0.04) !important;
}
[data-theme="light"] .chat-code-header {
  background: var(--surface-secondary) !important; border-bottom: 1px solid var(--border) !important; color: var(--muted) !important;
}
[data-theme="light"] .chat-code-block pre, [data-theme="light"] .chat-code-block code {
  background: transparent !important; color: var(--foreground) !important;
}
[data-theme="light"] .chat-code-pre { background: var(--surface) !important; }
[data-theme="light"] .chat-preview-panel { background: var(--surface) !important; border-left: 1px solid var(--border) !important; }
[data-theme="light"] .chat-preview-header { background: var(--surface) !important; border-bottom: 1px solid var(--border) !important; }
[data-theme="light"] .chat-preview-ide-gutter {
  background: var(--surface-secondary) !important; color: var(--muted) !important; border-right: 1px solid var(--border) !important;
}
[data-theme="light"] .chat-preview-dl-menu {
  background: var(--overlay) !important; border: 1px solid var(--border) !important; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.12) !important;
}
[data-theme="light"] .chat-flowchart-card {
  background: var(--surface) !important; border-color: var(--border) !important; box-shadow: 0 2px 8px rgba(0,0,0,0.04) !important;
}
[data-theme="light"] .chat-flow-node {
  background: var(--surface-secondary) !important; border-color: var(--border) !important; color: var(--foreground) !important;
}
[data-theme="light"] .chat-checklist-card { background: var(--surface) !important; border-color: var(--border) !important; }
[data-theme="light"] .tok-kw { color: #e11d48; font-weight: 600; }
[data-theme="light"] .tok-str { color: #059669; }
[data-theme="light"] .tok-comm { color: #71717a; font-style: italic; }
[data-theme="light"] .tok-fn { color: #2563eb; }
[data-theme="light"] .tok-num { color: #d97706; }
[data-theme="light"] .tok-type { color: #7c3aed; }

/* Charts: SVG Lines, Tooltips & Bar Fills */
[data-theme="light"] .monitor-chart-grid line { stroke: var(--border); }
[data-theme="light"] .monitor-chart-axis text { fill: var(--muted); }
[data-theme="light"] .monitor-chart-tooltip {
  background: var(--overlay); color: var(--foreground); border: 1px solid var(--border); box-shadow: 0 6px 18px rgba(0,0,0,0.1);
}
[data-theme="light"] .chart-bar { fill: var(--foreground); }
[data-theme="light"] .chart-bar-bg { fill: var(--surface-secondary); }
`;

// src/webui/styles-update.ts
var WEBUI_STYLES_UPDATE = `
.sidebar-footer-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.sidebar-update-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  position: relative;
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  margin-right: -4px;
  padding: 0;
  border-radius: var(--r-full);
  background: transparent !important;
  border: none !important;
  color: var(--muted);
  cursor: pointer;
  transition: all 120ms ease;
  user-select: none;
  animation: update-icon-blink 2s infinite ease-in-out;
}

.sidebar-update-btn:hover {
  animation: none;
  opacity: 1;
  background: var(--surface-secondary) !important;
  color: var(--foreground) !important;
}

@keyframes update-icon-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

.sidebar-update-btn:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
}

.sidebar-update-btn svg {
  width: 17px;
  height: 17px;
  stroke: currentColor;
  stroke-width: 2;
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
  display: block;
}

.update-card {
  margin-bottom: 20px;
}

.update-card .card-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.update-version-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.update-stat-box {
  background: var(--surface-secondary);
  border-radius: var(--field-radius);
  padding: 12px 14px;
}

.update-stat-box .stat-label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  font-weight: 600;
  color: var(--muted);
  margin-bottom: 4px;
}

.update-stat-box .stat-val {
  font-size: 15px;
  font-weight: 600;
  color: var(--foreground);
  display: flex;
  align-items: center;
  gap: 8px;
}

.label-with-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.redirect-icon-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--accent);
  font-size: 11px;
  text-transform: none;
  letter-spacing: normal;
  font-weight: 500;
  text-decoration: none;
  padding: 2px 6px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  transition: all 120ms ease;
}

.redirect-icon-link:hover {
  background: color-mix(in srgb, var(--accent) 22%, transparent);
  color: #ffffff;
}

.update-guide-callout {
  background: color-mix(in srgb, var(--surface-secondary) 85%, transparent);
  border: 1px solid var(--separator);
  border-radius: var(--field-radius);
  padding: 12px 14px;
  font-size: 12px;
  color: var(--muted);
  line-height: 1.5;
  margin-bottom: 14px;
}

.update-guide-callout ol {
  margin-left: 18px;
  margin-top: 6px;
}

.update-guide-callout li {
  margin-bottom: 4px;
}

.update-status-msg {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  margin-top: 6px;
}

.update-error-box {
  background: color-mix(in srgb, var(--danger) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--danger) 30%, transparent);
  border-radius: var(--field-radius);
  padding: 14px 16px;
  margin-top: 14px;
  color: var(--foreground);
}

.update-error-box .error-title {
  color: var(--danger);
  font-weight: 600;
  font-size: 13px;
  margin-bottom: 6px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.update-fallback-block {
  margin-top: 10px;
  background: rgba(0, 0, 0, 0.4);
  border-radius: var(--r-sm);
  padding: 10px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
}

.update-actions-bar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 16px;
  flex-wrap: wrap;
}


`;

// src/webui/styles-skeleton.ts
var WEBUI_STYLES_SKELETON = `
@keyframes skeleton-shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.skeleton-shimmer,
.skeleton-box,
.skeleton-line,
.skeleton-circle,
.skeleton-avatar,
.skeleton-btn,
.skeleton-pill {
  position: relative;
  overflow: hidden;
  background: linear-gradient(
    90deg,
    var(--surface-secondary, rgba(255, 255, 255, 0.06)) 25%,
    var(--surface-tertiary, rgba(255, 255, 255, 0.12)) 37%,
    var(--surface-secondary, rgba(255, 255, 255, 0.06)) 63%
  );
  background-size: 200% 100%;
  animation: skeleton-shimmer 1.4s ease-in-out infinite;
  border-radius: var(--r-sm, 6px);
  pointer-events: none;
}

[data-theme="light"] .skeleton-shimmer,
[data-theme="light"] .skeleton-box,
[data-theme="light"] .skeleton-line,
[data-theme="light"] .skeleton-circle,
[data-theme="light"] .skeleton-avatar,
[data-theme="light"] .skeleton-btn,
[data-theme="light"] .skeleton-pill {
  background: linear-gradient(
    90deg,
    rgba(0, 0, 0, 0.05) 25%,
    rgba(0, 0, 0, 0.10) 37%,
    rgba(0, 0, 0, 0.05) 63%
  );
  background-size: 200% 100%;
}

.skeleton-line {
  height: 14px;
  margin-bottom: 8px;
}
.skeleton-line:last-child { margin-bottom: 0; }
.skeleton-line.w-20 { width: 20%; }
.skeleton-line.w-35 { width: 35%; }
.skeleton-line.w-50 { width: 50%; }
.skeleton-line.w-65 { width: 65%; }
.skeleton-line.w-80 { width: 80%; }
.skeleton-line.w-100 { width: 100%; }
.skeleton-line.h-title { height: 26px; border-radius: var(--r-md, 8px); }
.skeleton-line.h-sub { height: 16px; }

.skeleton-avatar,
.skeleton-circle {
  border-radius: 50%;
  flex-shrink: 0;
}
.skeleton-avatar { width: 40px; height: 40px; }

.skeleton-btn {
  height: 36px;
  width: 96px;
  border-radius: var(--r-md, 8px);
}
.skeleton-btn.sm { height: 30px; width: 72px; }

.skeleton-pill {
  height: 28px;
  width: 76px;
  border-radius: var(--r-full, 9999px);
}

.skeleton-card {
  background: var(--surface, rgba(255, 255, 255, 0.03));
  border: none;
  border-radius: var(--radius, 14px);
  padding: var(--sp-5, 20px);
  margin-bottom: var(--sp-4, 16px);
}

.skeleton-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--sp-6, 24px);
  gap: var(--sp-4, 16px);
}
.skeleton-header-left {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
}

.skeleton-stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: var(--sp-4, 16px);
  margin-bottom: var(--sp-6, 24px);
}
.skeleton-stat-card {
  background: var(--surface, rgba(255, 255, 255, 0.03));
  border: none;
  border-radius: var(--radius, 14px);
  padding: var(--sp-5, 20px);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.skeleton-toolbar {
  display: flex;
  align-items: center;
  gap: var(--sp-3, 12px);
  margin-bottom: var(--sp-4, 16px);
  flex-wrap: wrap;
}
.skeleton-search-bar {
  flex: 1;
  min-width: 200px;
  height: 40px;
  border-radius: var(--r-md, 10px);
}

.skeleton-table {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.skeleton-table-header {
  height: 38px;
  border-radius: var(--r-sm, 6px);
  background: var(--surface-secondary, rgba(255, 255, 255, 0.04));
}
.skeleton-table-row {
  height: 46px;
  border-radius: var(--r-sm, 6px);
  display: flex;
  align-items: center;
  padding: 0 16px;
  gap: 16px;
}

.skeleton-chart-card {
  min-height: 240px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.skeleton-chart-bars {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  height: 150px;
  padding-top: 16px;
}
.skeleton-chart-bar {
  flex: 1;
  border-radius: 4px 4px 0 0;
}

.skeleton-chat {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 24px 0;
  max-width: 820px;
  margin: 0 auto;
}
.skeleton-chat-row {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}
.skeleton-chat-row.user {
  flex-direction: row-reverse;
}
.skeleton-chat-bubble {
  padding: 16px 20px;
  border-radius: 14px;
  background: var(--surface, rgba(255, 255, 255, 0.04));
  border: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 220px;
  max-width: 70%;
}
.skeleton-chat-row.user .skeleton-chat-bubble {
  background: var(--surface-secondary, rgba(255, 255, 255, 0.06));
}

.skeleton-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: var(--sp-4, 16px);
}
.skeleton-input {
  height: 42px;
  border-radius: var(--field-radius, 10px);
}
`;

// src/webui/styles.ts
var WEBUI_STYLES = `${WEBUI_STYLES_BASE}
${WEBUI_STYLES_COMPONENTS}
${WEBUI_STYLES_CONNECTION}
${WEBUI_STYLES_TOOLBAR}
${WEBUI_STYLES_TABLE}
${WEBUI_STYLES_VIEWS}
${WEBUI_STYLES_CHARTS}
${SEGMENTED_STYLES}
${WEBUI_STYLES_CHAT}
${WEBUI_STYLES_CHAT_MD}
${WEBUI_STYLES_CHAT_NAV}
${WEBUI_STYLES_CHAT_PREVIEW}
${WEBUI_STYLES_CHAT_TOOLS}
${WEBUI_STYLES_THEME_LIGHT}
${WEBUI_STYLES_UPDATE}
${WEBUI_STYLES_SKELETON}`;

// src/webui/script-core.ts
var WEBUI_CORE = `
const state = { csrf: "", page: "dashboard", base: "", config: null, monitor: null };

const el = (id) => document.getElementById(id);

function apiUrl(path) {
  let base = (typeof state !== "undefined" && state && state.base) ? state.base : "";
  if (!base && typeof getRouterContext === "function") {
    base = getRouterContext().base;
    if (base && typeof state !== "undefined" && state) state.base = base;
  }
  if (base && path.startsWith("/api/")) return base + path;
  return path;
}

function toast(message, isError) {
  const node = el("toast");
  if (!node) return;
  node.textContent = message;
  node.className = "show" + (isError ? " error" : "");
  clearTimeout(node._timer);
  node._timer = setTimeout(() => { node.className = ""; }, 4000);
}

async function api(path, options) {
  const settings = Object.assign({ credentials: "same-origin" }, options || {});
  settings.headers = Object.assign(
    { "Content-Type": "application/json" },
    settings.headers || {},
  );
  if (state.csrf && settings.method && settings.method !== "GET") {
    settings.headers["X-CSRF-Token"] = state.csrf;
  }
  const response = await fetch(apiUrl(path), settings);
  const text = await response.text();
  let payload = null;
  if (text) {
    try { payload = JSON.parse(text); } catch { payload = text; }
  }
  if (response.status === 401) {
    showLogin(payload);
    const message = payload && payload.error && payload.error.message
      ? payload.error.message
      : "session expired";
    throw new Error(message);
  }
  if (!response.ok) {
    const message = payload && payload.error && payload.error.message
      ? payload.error.message
      : "request failed with HTTP " + response.status;
    throw new Error(message);
  }
  return payload;
}

function showLogin(info) {
  toggleDrawer(false);
  el("app").classList.add("hidden");
  const loginBox = el("login");
  loginBox.classList.remove("hidden");
  const isSignup = typeof info === "boolean"
    ? info
    : Boolean(info && (info.needs_setup || info.setup_required));
  setAuthMode(isSignup);
}

function setAuthMode(isSignup) {
  state.isSignup = Boolean(isSignup);
  const loginBox = el("login");
  if (!loginBox) return;
  const title = loginBox.querySelector("h1");
  const subtitle = loginBox.querySelector("p");
  const btn = el("login-form") ? el("login-form").querySelector("button[type='submit']") : null;
  const toggleBtn = el("login-mode-toggle");
  if (state.isSignup) {
    if (title) title.textContent = "Create Admin Account";
    if (subtitle) subtitle.textContent = "Set an admin username and password to secure your Control Panel.";
    if (btn) btn.textContent = "Sign up & Enter Dashboard";
    if (toggleBtn) toggleBtn.textContent = "Already configured? Sign in";
    const userField = el("login-user");
    if (userField && !userField.value) userField.value = "admin";
  } else {
    if (title) title.textContent = "OpenCode2API Control Panel";
    if (subtitle) subtitle.textContent = "Sign in to access and manage the OpenCode2API control panel gateway.";
    if (btn) btn.textContent = "Sign in";
    if (toggleBtn) toggleBtn.textContent = "First-time setup? Create admin account";
  }
}

function showApp() {
  el("login").classList.add("hidden");
  el("app").classList.remove("hidden");
}

function toggleDrawer(open) {
  const isOpen = typeof open === "boolean"
    ? open
    : !document.body.classList.contains("drawer-open");
  document.body.classList.toggle("drawer-open", isOpen);
  const toggleBtn = el("menu-toggle");
  if (toggleBtn) {
    toggleBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
  }
}

function setupDrawer() {
  const toggleBtn = el("menu-toggle");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => toggleDrawer());
  }
  const toggleSidebarCollapsed = () => {
    if (window.innerWidth <= 768) {
      toggleDrawer();
    } else {
      const isCollapsed = document.body.classList.toggle("sidebar-collapsed");
      if (sidebarBtn) {
        sidebarBtn.setAttribute("title", isCollapsed ? "Expand sidebar" : "Collapse sidebar");
        sidebarBtn.setAttribute("aria-label", isCollapsed ? "Expand sidebar" : "Collapse sidebar");
      }
      try {
        localStorage.setItem("opencode_sidebar_collapsed", isCollapsed ? "1" : "0");
      } catch {}
    }
  };
  const sidebarBtn = el("sidebar-toggle");
  if (sidebarBtn) sidebarBtn.addEventListener("click", toggleSidebarCollapsed);
  const backBtn = el("sidebar-back-btn");
  if (backBtn) backBtn.addEventListener("click", () => navigateTo("dashboard"));
  try {
    if (localStorage.getItem("opencode_sidebar_collapsed") === "1" && window.innerWidth > 768) {
      document.body.classList.add("sidebar-collapsed");
      if (sidebarBtn) {
        sidebarBtn.setAttribute("title", "Expand sidebar");
        sidebarBtn.setAttribute("aria-label", "Expand sidebar");
      }
    }
  } catch {}
  const backdrop = el("sidebar-backdrop");
  if (backdrop) {
    backdrop.addEventListener("click", () => toggleDrawer(false));
  }
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      toggleDrawer(false);
      closeModal();
    }
  });
}

function setupLogout() {
  const btn = el("sidebar-logout");
  if (btn) {
    btn.addEventListener("click", async () => {
      try { await api("/api/auth/logout", { method: "POST" }); } catch {}
      state.csrf = "";
      showLogin();
    });
  }
}

function setupProfileNav() {
  const profile = document.querySelector(".sidebar-profile");
  if (profile) {
    profile.addEventListener("click", () => {
      toggleDrawer(false);
      navigateTo("account");
    });
  }
}

function setupPasswordToggles() {
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".password-toggle");
    if (!btn) return;
    const wrap = btn.closest(".password-wrap");
    if (!wrap) return;
    const input = wrap.querySelector("input");
    if (!input) return;
    const isPass = input.type === "password";
    input.type = isPass ? "text" : "password";
    btn.innerHTML = isPass
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
  });
}

let activeModalConfirm = null;

function showModal(opts) {
  el("modal-title").textContent = opts.title || "";
  el("modal-body").innerHTML = opts.bodyHtml || "";
  el("modal-cancel").textContent = opts.cancelText || "Cancel";
  el("modal-confirm").textContent = opts.confirmText || "Confirm";
  activeModalConfirm = opts.onConfirm || null;
  const container = el("modal-container");
  if (container) {
    container.classList.remove("hidden", "modal-closing");
  }
  const firstInput = el("modal-body").querySelector("input, select, textarea");
  if (firstInput) firstInput.focus();
  for (const inp of el("modal-body").querySelectorAll("input, textarea")) {
    inp.addEventListener("keydown", async (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const action = activeModalConfirm;
        if (action && (await action()) === false) return;
        closeModal();
      }
    });
  }
}

function closeModal() {
  const container = el("modal-container");
  if (container) {
    container.classList.add("modal-closing");
    setTimeout(() => {
      container.classList.add("hidden");
      container.classList.remove("modal-closing");
      const body = el("modal-body");
      if (body) body.innerHTML = "";
    }, 180);
  }
  activeModalConfirm = null;
}

function setupModal() {
  const cancelBtn = el("modal-cancel");
  if (cancelBtn) cancelBtn.addEventListener("click", closeModal);
  const confirmBtn = el("modal-confirm");
  if (confirmBtn) {
    confirmBtn.addEventListener("click", async () => {
      const action = activeModalConfirm;
      if (action && (await action()) === false) return;
      closeModal();
    });
  }
  const container = el("modal-container");
  if (container) {
    container.addEventListener("click", (e) => {
      if (e.target === container) closeModal();
    });
  }
}

function fmt(n) {
  if (n === undefined || n === null) return "0";
  return Number(n).toLocaleString("en-US");
}

function pct(value) {
  return (Math.round(value * 1000) / 10).toFixed(1) + "%";
}

function escapeHtml(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stat(label, value, sub) {
  return '<div class="stat"><div class="label">' + escapeHtml(label) +
    '</div><div class="value">' + escapeHtml(value) +
    '</div><div class="sub">' + escapeHtml(sub) + '</div></div>';
}

async function copyToClipboard(text, label) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const t = document.createElement("textarea");
      t.value = text;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      document.body.removeChild(t);
    }
    toast("Copied " + (label || text) + " to clipboard");
  } catch {
    toast("Failed to copy", true);
  }
}

function renderEmptyState(text, iconSvg) {
  const icon = iconSvg || '<svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>';
  return '<div class="empty-state-box">' + icon + '<p class="empty-state-text">' + escapeHtml(text) + '</p></div>';
}
`;

// src/webui/script-router.ts
var WEBUI_ROUTER = `
const ROUTE_PAGES = new Set([
  "dashboard",
  "overview",
  "models",
  "keys",
  "quota",
  "playground",
  "config",
  "logs",
  "account",
]);

const PAGE_ICONS = {
  dashboard: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect></svg>',
  overview: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect></svg>',
  models: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>',
  keys: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"></circle><path d="m21 2-9.6 9.6"></path><path d="m15.5 7.5 3 3L22 7l-3-3"></path></svg>',
  quota: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4"></path><path d="m4.93 4.93 2.83 2.83"></path><path d="M2 12h4"></path><path d="m4.93 19.07 2.83-2.83"></path><path d="M12 22v-4"></path><path d="m19.07 19.07-2.83-2.83"></path><path d="M22 12h-4"></path><path d="m19.07 4.93-2.83 2.83"></path></svg>',
  playground: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>',
  config: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>',
  account: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>',
  logs: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>',
  docs: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>',
};

// Documentation link: prefer the custom domain, fall back to the GitHub Pages
// mirror when the custom domain is unreachable. Resolved once at boot.
const DOCS_PRIMARY = "https://opencode2api.rovoid.tech/docs";
const DOCS_FALLBACK = "https://itsrovoid.github.io/OpenCode2API/docs";

let docsHref = DOCS_PRIMARY;

async function resolveDocsHref() {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const response = await fetch(DOCS_PRIMARY, {
      method: "HEAD",
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timeout);
    docsHref = response.ok ? DOCS_PRIMARY : DOCS_FALLBACK;
  } catch {
    docsHref = DOCS_FALLBACK;
  }
}

const PAGES = [
  { group: "Monitor", id: "dashboard", label: "Dashboard" },
  { group: "Monitor", id: "models", label: "Models" },
  { group: "Monitor", id: "keys", label: "API Keys" },
  { group: "Monitor", id: "quota", label: "Quota" },
  { group: "Tools", id: "playground", label: "Playground" },
  { group: "Settings", id: "config", label: "Configuration" },
  { group: "Settings", id: "logs", label: "Logs" },
  { group: "Help", id: "docs", label: "Documentation", external: true },
];

function getRouterContext() {
  const hash = (location.hash || "").replace(/^#\\/?/, "").trim();
  const rawPath = location.pathname || "/";
  const path = rawPath.replace(/\\/index\\.html$/, "");
  const segments = path.split("/").filter(Boolean);

  let page = "";
  let subId = "";
  let base = "";

  let routeIdx = -1;
  for (let i = 0; i < segments.length; i++) {
    if (ROUTE_PAGES.has(segments[i])) {
      routeIdx = i;
      break;
    }
  }

  if (routeIdx !== -1) {
    page = segments[routeIdx] === "overview" ? "dashboard" : segments[routeIdx];
    if (segments.length > routeIdx + 1) {
      subId = segments.slice(routeIdx + 1).join("/");
    }
    if (routeIdx > 0) {
      base = "/" + segments.slice(0, routeIdx).join("/");
    }
  } else if (segments.length > 0) {
    base = "/" + segments.join("/");
  }

  if (!base && typeof state !== "undefined" && state && state.base) {
    base = state.base;
  }

  if (!page && hash) {
    const hashSegments = hash.split("/").filter(Boolean);
    if (ROUTE_PAGES.has(hashSegments[0])) {
      page = hashSegments[0] === "overview" ? "dashboard" : hashSegments[0];
      if (hashSegments.length > 1) subId = hashSegments.slice(1).join("/");
    }
  }

  return { page: page || "dashboard", subId: subId || "", base: base || "" };
}

function pagePath(pageId, subId) {
  const target = (!pageId || pageId === "overview") ? "dashboard" : pageId;
  const base = (typeof state !== "undefined" && state && state.base) ? state.base : getRouterContext().base;
  const prefix = base ? base : "";
  return subId ? (prefix + "/" + target + "/" + encodeURIComponent(subId)) : (prefix + "/" + target);
}

function pageHref(pageId) {
  return pagePath(pageId);
}

function pageUrl(page) {
  if (page.external) {
    return page.id === "docs" ? docsHref : (page.href || "");
  }
  return pageHref(page.id);
}

function navigateTo(pageId, replace, subId) {
  const target = (!pageId || pageId === "overview") ? "dashboard" : pageId;
  const targetPath = pagePath(target, subId);
  if (replace) {
    history.replaceState({ page: target, subId: subId || "" }, "", targetPath);
  } else if (location.pathname !== targetPath || location.hash) {
    history.pushState({ page: target, subId: subId || "" }, "", targetPath);
  }
  return render();
}

function renderNav() {
  const brand = el("brand");
  if (state.page === "playground") {
    document.body.classList.add("chat-mode");
    if (brand) brand.textContent = "Playground";
    if (typeof renderChatSidebar === "function") {
      renderChatSidebar();
      return;
    }
  } else {
    document.body.classList.remove("chat-mode");
    if (brand) brand.textContent = "OpenCode2API";
  }
  const groups = [];
  for (const page of PAGES) {
    let group = groups.find((entry) => entry.name === page.group);
    if (!group) {
      group = { name: page.group, items: [] };
      groups.push(group);
    }
    group.items.push(page);
  }
  const nav = el("nav");
  if (!nav) return;
  nav.innerHTML = groups.map((group) => (
    '<div class="nav-group"><h3>' + group.name + '</h3>' +
    group.items.map((page) => (
      page.external
        ? '<a class="nav-item external-nav-item" href="' + pageUrl(page) + '" target="_blank" rel="noopener noreferrer">' +
          (PAGE_ICONS[page.id] || "") +
          '<span>' + page.label + '</span>' +
          '<svg class="nav-external-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg></a>'
        : '<a class="nav-item" href="' + pageHref(page.id) + '" data-page="' + page.id + '">' +
          (PAGE_ICONS[page.id] || "") +
          '<span>' + page.label + '</span></a>'
    )).join("") +
    '</div>'
  )).join("");
  for (const node of document.querySelectorAll(".nav-item")) {
    node.addEventListener("click", (e) => {
      if (node.getAttribute("target") === "_blank" || !node.dataset.page) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
      toggleDrawer(false);
      navigateTo(node.dataset.page);
    });
  }
}

function markActive() {
  if (state.page === "playground") {
    document.body.classList.add("chat-mode");
    if (typeof renderChatSidebar === "function") renderChatSidebar();
    return;
  }
  document.body.classList.remove("chat-mode");
  for (const node of document.querySelectorAll(".nav-item")) {
    node.classList.toggle("active", node.dataset.page === state.page);
  }
}

function setupRouting() {
  window.addEventListener("popstate", () => {
    void render();
  });
  window.addEventListener("hashchange", () => {
    void render();
  });
  const brand = el("brand");
  if (brand) {
    brand.style.cursor = "pointer";
    brand.addEventListener("click", () => {
      toggleDrawer(false);
      navigateTo("dashboard");
    });
  }
  const mobileBrand = document.querySelector(".mobile-brand");
  if (mobileBrand) {
    mobileBrand.style.cursor = "pointer";
    mobileBrand.addEventListener("click", () => {
      toggleDrawer(false);
      navigateTo("dashboard");
    });
  }
}

// Resolve the documentation URL once (custom domain with GitHub Pages fallback)
// and re-render the sidebar so the link reflects the reachable target.
resolveDocsHref().then(() => {
  if (typeof renderNav === "function") renderNav();
});
`;

// src/webui/script-combobox.ts
var WEBUI_COMBOBOX = `
function renderCombobox(id, options, selectedVal, width) {
  const sel = options.find((o) => String(o.value) === String(selectedVal)) || options[0] || { value: "", label: "" };
  const wStyle = width ? ' style="width:' + width + '"' : '';
  return '<div class="popover-wrap combobox-wrap" id="' + id + '-wrap"' + wStyle + '>' +
    '<button class="combobox-trigger" id="' + id + '" type="button" data-val="' + escapeHtml(sel.value) + '"' + wStyle + '>' +
    '<span>' + escapeHtml(sel.label) + '</span>' +
    '<svg class="combobox-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"></path></svg>' +
    '</button>' +
    '<div class="popover-menu combobox-menu" id="' + id + '-menu">' +
    options.map((opt) => '<button class="popover-item' + (String(opt.value) === String(sel.value) ? ' selected' : '') + '" data-val="' + escapeHtml(opt.value) + '">' + escapeHtml(opt.label) + (String(opt.value) === String(sel.value) ? ' \u2713' : '') + '</button>').join("") +
    '</div></div>';
}

function bindCombobox(id, onChange) {
  const wrap = el(id + "-wrap");
  const btn = el(id);
  const menu = el(id + "-menu");
  if (!wrap || !btn || !menu) return;
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = menu.classList.contains("open");
    for (const m of document.querySelectorAll(".combobox-menu.open")) {
      if (m !== menu) {
        m.classList.remove("open");
        const p = m.closest(".combobox-wrap");
        if (p) p.classList.remove("open");
      }
    }
    menu.classList.toggle("open", !isOpen);
    wrap.classList.toggle("open", !isOpen);
  });
  menu.addEventListener("click", (e) => {
    const item = e.target.closest("[data-val]");
    if (!item) return;
    const val = item.dataset.val;
    btn.dataset.val = val;
    btn.querySelector("span").textContent = item.textContent.replace(" \u2713", "");
    for (const it of menu.querySelectorAll(".popover-item")) {
      const isSel = it.dataset.val === val;
      it.classList.toggle("selected", isSel);
      it.textContent = it.textContent.replace(" \u2713", "") + (isSel ? " \u2713" : "");
    }
    menu.classList.remove("open");
    wrap.classList.remove("open");
    if (onChange) onChange(val);
  });
  document.addEventListener("click", (e) => {
    if (!wrap.contains(e.target)) {
      menu.classList.remove("open");
      wrap.classList.remove("open");
    }
  });
}

function getComboboxVal(id) {
  const btn = el(id);
  return btn ? btn.dataset.val : "";
}

function setComboboxVal(id, val) {
  const btn = el(id);
  const menu = el(id + "-menu");
  if (!btn || !menu) return;
  btn.dataset.val = String(val);
  for (const it of menu.querySelectorAll(".popover-item")) {
    const isSel = String(it.dataset.val) === String(val);
    it.classList.toggle("selected", isSel);
    it.textContent = it.textContent.replace(" \u2713", "") + (isSel ? " \u2713" : "");
    if (isSel) {
      const sp = btn.querySelector("span");
      if (sp) sp.textContent = it.textContent.replace(" \u2713", "");
    }
  }
}
`;

// src/webui/script-segmented.ts
var WEBUI_SEGMENTED = `
function renderSegmented(id, options, defaultVal, fullWidth = false) {
  const cur = String(defaultVal ?? (options[0] ? options[0].value : ""));
  const btns = options.map((opt) => {
    const val = String(opt.value);
    const isActive = val === cur;
    const labelHtml = opt.html || escapeHtml(opt.label || opt.value);
    return '<button type="button" class="segmented-btn' + (isActive ? ' active' : '') +
      '" data-seg-val="' + escapeHtml(val) + '">' + labelHtml + '</button>';
  }).join("");

  return '<div class="segmented-control' + (fullWidth ? ' full-width' : '') +
    '" id="seg-' + id + '" data-segmented-id="' + id + '">' +
    '<div class="segmented-thumb" id="seg-thumb-' + id + '"></div>' +
    btns +
    '<input type="hidden" id="' + id + '" value="' + escapeHtml(cur) + '">' +
    '</div>';
}

function updateSegmentedThumb(id) {
  const container = el("seg-" + id);
  if (!container) return;
  const thumb = el("seg-thumb-" + id);
  if (!thumb) return;
  const activeBtn = container.querySelector(".segmented-btn.active");
  if (!activeBtn || !activeBtn.offsetWidth) {
    thumb.style.opacity = "0";
    return;
  }
  thumb.style.opacity = "1";
  thumb.style.width = activeBtn.offsetWidth + "px";
  thumb.style.transform = "translateX(" + activeBtn.offsetLeft + "px)";
}

function bindSegmented(id, onChange) {
  const container = el("seg-" + id);
  if (!container) return;
  const hiddenInput = el(id);

  const btns = container.querySelectorAll(".segmented-btn");
  for (const btn of btns) {
    btn.addEventListener("click", () => {
      const val = btn.dataset.segVal;
      for (const b of btns) b.classList.remove("active");
      btn.classList.add("active");
      if (hiddenInput) {
        hiddenInput.value = val;
        hiddenInput.dispatchEvent(new Event("change", { bubbles: true }));
        hiddenInput.dispatchEvent(new Event("input", { bubbles: true }));
      }
      updateSegmentedThumb(id);
      if (typeof onChange === "function") onChange(val);
    });
  }

  requestAnimationFrame(() => updateSegmentedThumb(id));
  setTimeout(() => updateSegmentedThumb(id), 50);
  setTimeout(() => updateSegmentedThumb(id), 150);

  if (typeof ResizeObserver !== "undefined") {
    try {
      new ResizeObserver(() => updateSegmentedThumb(id)).observe(container);
    } catch {}
  }
}

function setSegmentedVal(id, val) {
  const container = el("seg-" + id);
  if (!container) return;
  const hiddenInput = el(id);
  const targetVal = String(val);
  const btns = container.querySelectorAll(".segmented-btn");
  let matched = false;
  for (const btn of btns) {
    const isTarget = btn.dataset.segVal === targetVal;
    btn.classList.toggle("active", isTarget);
    if (isTarget) matched = true;
  }
  if (matched && hiddenInput) {
    hiddenInput.value = targetVal;
    hiddenInput.dispatchEvent(new Event("change", { bubbles: true }));
    hiddenInput.dispatchEvent(new Event("input", { bubbles: true }));
  }
  updateSegmentedThumb(id);
}

function getSegmentedVal(id) {
  const hiddenInput = el(id);
  if (hiddenInput) return hiddenInput.value;
  const container = el("seg-" + id);
  if (!container) return "";
  const active = container.querySelector(".segmented-btn.active");
  return active ? active.dataset.segVal : "";
}

window.addEventListener("resize", () => {
  for (const seg of document.querySelectorAll(".segmented-control")) {
    const id = seg.dataset.segmentedId;
    if (id) updateSegmentedThumb(id);
  }
});
`;

// src/webui/script-theme.ts
var WEBUI_THEME = `
const THEME_STORAGE_KEY = "opencode_theme_preference";

const THEME_ICONS = {
  system: '<svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>',
  dark: '<svg viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>',
  light: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>'
};

function getSystemTheme() {
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function resolveThemeMode(preference) {
  if (preference === "dark") return "dark";
  if (preference === "light") return "light";
  return getSystemTheme();
}

function applyThemeMode(preference) {
  const pref = preference === "dark" || preference === "light" ? preference : "system";
  try {
    localStorage.setItem(THEME_STORAGE_KEY, pref);
  } catch (err) {}

  const resolved = resolveThemeMode(pref);
  document.documentElement.setAttribute("data-theme", resolved);
  document.documentElement.setAttribute("data-theme-preference", pref);

  const toggleBtn = document.getElementById("theme-toggle-btn");
  if (toggleBtn) {
    toggleBtn.innerHTML = THEME_ICONS[pref] || THEME_ICONS.system;
    toggleBtn.setAttribute("aria-label", "Theme: " + pref + " (" + resolved + ")");
    toggleBtn.title = "Theme: " + (pref.charAt(0).toUpperCase() + pref.slice(1));
  }

  const options = document.querySelectorAll("#theme-combobox-menu .theme-option");
  options.forEach((opt) => {
    const val = opt.getAttribute("data-theme-value");
    const isSelected = val === pref;
    opt.classList.toggle("selected", isSelected);
    opt.setAttribute("aria-selected", isSelected ? "true" : "false");
  });

  // Re-render monitor charts if active to refresh series strokes
  if (typeof renderMonitorCharts === "function" && document.getElementById("monitor-view") && !document.getElementById("monitor-view").hidden) {
    renderMonitorCharts();
  }
}

function setupThemeSwitcher() {
  const toggleBtn = document.getElementById("theme-toggle-btn");
  const menu = document.getElementById("theme-combobox-menu");
  if (!toggleBtn || !menu) return;

  function closeMenu() {
    menu.hidden = true;
    toggleBtn.setAttribute("aria-expanded", "false");
  }

  function openMenu() {
    menu.hidden = false;
    toggleBtn.setAttribute("aria-expanded", "true");
    const selected = menu.querySelector(".theme-option.selected") || menu.querySelector(".theme-option");
    if (selected) selected.focus();
  }

  toggleBtn.onclick = function (e) {
    e.stopPropagation();
    if (menu.hidden) {
      openMenu();
    } else {
      closeMenu();
    }
  };

  const options = menu.querySelectorAll(".theme-option");
  options.forEach((opt, idx) => {
    opt.onclick = function (e) {
      e.stopPropagation();
      const val = opt.getAttribute("data-theme-value");
      applyThemeMode(val);
      closeMenu();
      toggleBtn.focus();
    };

    opt.onkeydown = function (e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        const next = options[(idx + 1) % options.length];
        if (next) next.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prev = options[(idx - 1 + options.length) % options.length];
        if (prev) prev.focus();
      } else if (e.key === "Escape") {
        e.preventDefault();
        closeMenu();
        toggleBtn.focus();
      }
    };
  });

  document.addEventListener("click", function (e) {
    if (!menu.hidden && !menu.contains(e.target) && e.target !== toggleBtn) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !menu.hidden) {
      closeMenu();
      toggleBtn.focus();
    }
  });

  // React to OS-level system dark/light mode switches dynamically
  if (window.matchMedia) {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = function () {
      let pref = "system";
      try {
        pref = localStorage.getItem(THEME_STORAGE_KEY) || "system";
      } catch (err) {}
      if (pref === "system") {
        applyThemeMode("system");
      }
    };
    if (media.addEventListener) {
      media.addEventListener("change", handler);
    } else if (media.addListener) {
      media.addListener(handler);
    }
  }

  // Initial synchronization with persisted preference
  let initialPref = "system";
  try {
    initialPref = localStorage.getItem(THEME_STORAGE_KEY) || "system";
  } catch (err) {}
  applyThemeMode(initialPref);
}
`;

// src/webui/script-monitor-charts.ts
var WEBUI_MONITOR_CHARTS = `
const OVERVIEW_TIMELINES = [
  { value: "24h", label: "24 Hours" },
  { value: "1w", label: "1 Week" },
  { value: "2w", label: "2 Weeks" },
  { value: "1m", label: "1 Month" },
  { value: "6m", label: "6 Month" },
  { value: "1y", label: "1 Year" },
];

const overviewChartsState = {
  timelineReq: "1m",
  timelineMod: "1m",
  lineData: null,
};

function getTimelineConfig(tl) {
  if (tl === "24h") return { labels: ["00", "02", "04", "06", "08", "10", "12", "14", "16", "18", "20", "22"], count: 12, unit: "Hourly" };
  if (tl === "1w") return { labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], count: 7, unit: "Daily" };
  if (tl === "2w") return { labels: ["01", "03", "05", "07", "09", "11", "13"], count: 7, unit: "Daily" };
  if (tl === "6m") return { labels: ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"], count: 6, unit: "Monthly" };
  if (tl === "1y") return { labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], count: 12, unit: "Monthly" };
  return { labels: ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"], count: 12, unit: "Daily" };
}

function computeRequestsData(metrics, tl) {
  const cfg = getTimelineConfig(tl);
  const series = metrics.series || [];
  const totalLifetime = (metrics.lifetime || {}).total || 0;
  const values = new Array(cfg.count).fill(0);

  if (series.length > 0) {
    series.forEach((pt, i) => {
      values[i % cfg.count] += pt.total || 0;
    });
  }
  const seriesTotal = values.reduce((a, b) => a + b, 0);
  if (seriesTotal === 0 && totalLifetime > 0) {
    values[cfg.count - 1] = totalLifetime;
  }

  const sum = values.reduce((a, b) => a + b, 0) || totalLifetime;
  const max = Math.max(...values, sum > 0 ? 1 : 0);
  const avg = sum > 0 ? Math.round(sum / cfg.count) || 1 : 0;
  const peak = Math.max(...values);
  return { cfg, values, sum, max, avg, peak };
}

function renderRequestsCard(metrics) {
  const tl = overviewChartsState.timelineReq;
  const data = computeRequestsData(metrics, tl);
  const maxScaled = data.max > 0 ? Math.ceil(data.max / 10) * 10 || 10 : 10;
  const yLabels = [maxScaled, Math.round(maxScaled * 0.66), Math.round(maxScaled * 0.33), 0];

  const colsHtml = data.values.map((val, i) => {
    const heightPct = data.max > 0 && val > 0 ? Math.max(Math.round((val / maxScaled) * 100), 6) : 4;
    const label = data.cfg.labels[i] || "";
    return '<div class="chart-col">' +
      '<div class="chart-col-bar-slot">' +
      '<div class="chart-bar-pill" style="height:' + heightPct + '%"></div>' +
      '<div class="chart-col-tooltip">' + label + ': ' + fmt(val) + ' requests</div>' +
      '</div>' +
      '<div class="chart-col-label">' + label + '</div>' +
      '</div>';
  }).join("");

  return '<div class="chart-card" id="card-overview-requests">' +
    '<div class="chart-card-header">' +
    '<h2>Requests</h2>' +
    '<div class="chart-header-actions">' +
    renderCombobox("req-timeline-btn", OVERVIEW_TIMELINES, tl) +
    '</div></div>' +
    '<div class="perf-stats">' +
    '<div class="perf-stat-item"><div class="perf-stat-val">' + fmt(data.sum) + '</div><div class="perf-stat-label">Total Requests</div></div>' +
    '<div class="perf-stat-item"><div class="perf-stat-val">' + fmt(data.avg) + '</div><div class="perf-stat-label">' + data.cfg.unit + ' Avg</div></div>' +
    '<div class="perf-stat-item"><div class="perf-stat-val">' + fmt(data.peak) + '</div><div class="perf-stat-label">Peak Requests</div></div>' +
    '</div>' +
    '<div class="chart-container-box">' +
    '<div class="chart-content-area">' +
    '<div class="chart-y-axis">' + yLabels.map((yl) => '<span>' + yl + '</span>').join("") + '</div>' +
    '<div class="chart-grid-area">' +
    '<div class="chart-grid-line" style="top:0%"></div>' +
    '<div class="chart-grid-line" style="top:33.3%"></div>' +
    '<div class="chart-grid-line" style="top:66.6%"></div>' +
    '<div class="chart-grid-line" style="bottom:24px"></div>' +
    '<div class="chart-columns">' + colsHtml + '</div>' +
    '</div></div>' +
    '</div></div>';
}

function renderModelsLineCard(metrics) {
  const tl = overviewChartsState.timelineMod;
  const cfg = getTimelineConfig(tl);
  const models = metrics.models || {};
  const modelEntries = Object.entries(models).sort((a, b) => b[1] - a[1]);
  const totalInvocations = modelEntries.reduce((acc, e) => acc + e[1], 0);

  const topList = modelEntries.slice(0, 5);
  if (!topList.length) {
    topList.push(["beam-free", 0], ["big-pickle", 0]);
  } else if (topList.length === 1) {
    topList.push(["big-pickle", 0]);
  }

  const MODEL_COLORS = [
    "var(--foreground)",
    "var(--muted)",
    "#60a5fa",
    "#a78bfa",
    "#34d399",
  ];

  const n = cfg.count;
  const step = 500 / (n - 1 || 1);
  const maxModel = Math.max(...topList.map(([, c]) => c), 0);
  const maxScaled = maxModel > 0 ? Math.ceil(maxModel / 10) * 10 || 10 : 10;

  const series = topList.map(([name, count], mIdx) => {
    const color = MODEL_COLORS[mIdx % MODEL_COLORS.length];
    const vals = [];
    const pts = [];
    for (let i = 0; i < n; i++) {
      const x = Math.round(i * step);
      const v = (i === n - 1) ? count : 0;
      vals.push(v);
      const y = maxScaled > 0 && v > 0 ? Math.round(125 - (v / maxScaled) * 105) : 125;
      pts.push({ x, y });
    }
    const pathD = "M " + pts.map((p) => p.x + "," + p.y).join(" L ");
    return { name, count, color, vals, pts, pathD };
  });

  overviewChartsState.lineData = { series, cfg, n };

  const pathsHtml = series.map((s, idx) =>
    '<path id="models-path-' + idx + '" class="chart-svg-path" d="' + s.pathD +
    '" fill="none" stroke="' + s.color + '" stroke-width="' + (idx === 0 ? '2.5' : '2') +
    '" stroke-linecap="round" stroke-linejoin="round" />'
  ).join("");

  const dotsHtml = series.map((s, idx) =>
    '<circle id="models-dot-' + idx + '" class="chart-marker-dot" cx="0" cy="0" r="' +
    (idx === 0 ? '4.5' : '3.5') + '" fill="' + s.color + '" style="display:none"></circle>'
  ).join("");

  const legendHtml = series.map((s, idx) =>
    '<span class="chart-legend-item" id="legend-m' + idx + '">' +
    '<span class="chart-legend-dot" style="background:' + s.color + '"></span>' +
    escapeHtml(s.name) + '</span>'
  ).join("");

  const xLabelsHtml = cfg.labels.map((lbl, i) => {
    const pos = i === 0 ? 'left:0;transform:translateY(-50%)' :
      (i === n - 1 ? 'right:0;left:auto;transform:translateY(-50%)' :
      'left:' + ((i / (n - 1)) * 100).toFixed(2) + '%');
    return '<span class="chart-x-label" style="' + pos + '">' + lbl + '</span>';
  }).join("");

  const yLabels = maxModel > 0
    ? [maxScaled, Math.round(maxScaled * 0.66), Math.round(maxScaled * 0.33), 0]
    : [10, 6, 3, 0];

  return '<div class="chart-card" id="card-overview-models">' +
    '<div class="chart-card-header">' +
    '<h2>Models</h2>' +
    '<div class="chart-header-actions">' +
    '<div class="chart-legend">' + legendHtml + '</div>' +
    renderCombobox("mod-timeline-btn", OVERVIEW_TIMELINES, tl) +
    '</div></div>' +
    '<div class="traffic-stat">' +
    '<div class="traffic-val">' + fmt(totalInvocations) + '</div>' +
    '<div class="traffic-label">Invocations</div>' +
    '</div>' +
    '<div class="chart-container-box">' +
    '<div class="chart-content-area">' +
    '<div class="chart-y-axis">' + yLabels.map((yl) => '<span>' + yl + '</span>').join("") + '</div>' +
    '<div class="chart-grid-area">' +
    '<div class="chart-line-area" id="models-line-area">' +
    '<div class="chart-grid-line" style="top:0%"></div>' +
    '<div class="chart-grid-line" style="top:33.3%"></div>' +
    '<div class="chart-grid-line" style="top:66.6%"></div>' +
    '<div class="chart-grid-line" style="bottom:0%"></div>' +
    '<svg class="chart-svg-wrap" id="models-line-svg" viewBox="0 0 500 130" preserveAspectRatio="none">' +
    '<line id="models-guide-line" class="chart-guide-line" x1="0" y1="0" x2="0" y2="130" style="display:none"></line>' +
    pathsHtml +
    dotsHtml +
    '</svg>' +
    '<div id="models-line-tooltip" class="chart-line-tooltip" style="display:none"></div>' +
    '</div>' +
    '<div class="chart-x-axis">' + xLabelsHtml + '</div>' +
    '</div></div>' +
    '</div></div>';
}

function renderOverviewChartsGrid(metrics) {
  return '<div class="overview-charts-grid" id="overview-charts-wrap">' +
    renderRequestsCard(metrics) +
    renderModelsLineCard(metrics) +
    '</div>';
}

function bindOverviewChartsEvents(metrics) {
  bindCombobox("req-timeline-btn", (newTl) => {
    overviewChartsState.timelineReq = newTl;
    const card = el("card-overview-requests");
    if (card) {
      card.outerHTML = renderRequestsCard(metrics);
      bindOverviewChartsEvents(metrics);
    }
  });
  bindCombobox("mod-timeline-btn", (newTl) => {
    overviewChartsState.timelineMod = newTl;
    const card = el("card-overview-models");
    if (card) {
      card.outerHTML = renderModelsLineCard(metrics);
      bindOverviewChartsEvents(metrics);
    }
  });

  const area = el("models-line-area");
  const svg = el("models-line-svg");
  const guide = el("models-guide-line");
  const tip = el("models-line-tooltip");
  const ld = overviewChartsState.lineData;

  if (area && svg && guide && tip && ld && ld.series) {
    area.addEventListener("mousemove", (e) => {
      const rect = area.getBoundingClientRect();
      const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const idx = Math.round(relX * (ld.n - 1));
      const ptX = (idx / (ld.n - 1 || 1)) * 500;
      const lbl = ld.cfg.labels[idx] || "";

      guide.setAttribute("x1", String(ptX));
      guide.setAttribute("x2", String(ptX));
      guide.style.display = "block";

      ld.series.forEach((s, sIdx) => {
        const dot = el("models-dot-" + sIdx);
        if (dot && s.pts[idx]) {
          dot.setAttribute("cx", String(s.pts[idx].x));
          dot.setAttribute("cy", String(s.pts[idx].y));
          dot.style.display = "block";
        }
      });

      const rowsHtml = ld.series.map((s) =>
        '<div><span class="chart-legend-dot" style="background:' + s.color + '"></span> ' +
        escapeHtml(s.name) + ': <b>' + fmt(s.vals[idx]) + '</b></div>'
      ).join("");

      tip.innerHTML = '<div style="font-weight:600;color:var(--muted);margin-bottom:2px">' + lbl + '</div>' + rowsHtml;

      const pxX = (idx / (ld.n - 1 || 1)) * rect.width;
      const tipX = Math.max(60, Math.min(rect.width - 60, pxX));
      tip.style.left = tipX + "px";
      tip.style.display = "block";
    });

    area.addEventListener("mouseleave", () => {
      guide.style.display = "none";
      ld.series.forEach((_, sIdx) => {
        const dot = el("models-dot-" + sIdx);
        if (dot) dot.style.display = "none";
      });
      tip.style.display = "none";
    });

    const l1 = el("legend-m1");
    const l2 = el("legend-m2");
    const p1 = el("models-path-1");
    const p2 = el("models-path-2");
    if (l1) {
      l1.addEventListener("mouseenter", () => svg.classList.add("dim-2"));
      l1.addEventListener("mouseleave", () => svg.classList.remove("dim-2"));
    }
    if (l2) {
      l2.addEventListener("mouseenter", () => svg.classList.add("dim-1"));
      l2.addEventListener("mouseleave", () => svg.classList.remove("dim-1"));
    }
    if (p1) {
      p1.addEventListener("mouseenter", () => svg.classList.add("dim-2"));
      p1.addEventListener("mouseleave", () => svg.classList.remove("dim-2"));
    }
    if (p2) {
      p2.addEventListener("mouseenter", () => svg.classList.add("dim-1"));
      p2.addEventListener("mouseleave", () => svg.classList.remove("dim-1"));
    }
  }
}
`;

// src/webui/script-monitor.ts
var WEBUI_MONITOR_VIEW = `
const CONN_COPY_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
const CONN_EYE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
const CONN_EYE_OFF_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>';

function connectionCard(endpoint, apiKey, maskedKey) {
  return '<div class="card connection-card">' +
    '<h2>Connection</h2>' +
    '<div class="connection-row">' +
      '<span class="connection-label">Endpoint</span>' +
      '<div class="connection-value">' +
        '<code class="mono connection-code" id="conn-endpoint">' + escapeHtml(endpoint) + '</code>' +
        '<button type="button" class="copy-btn" id="conn-endpoint-copy" title="Copy endpoint" aria-label="Copy endpoint">' + CONN_COPY_ICON + '</button>' +
      '</div>' +
    '</div>' +
    '<div class="connection-row">' +
      '<span class="connection-label">API Key</span>' +
      '<div class="connection-value">' +
        '<code class="mono connection-code" id="conn-apikey">' + escapeHtml(maskedKey) + '</code>' +
        '<button type="button" class="copy-btn" id="conn-apikey-toggle" title="Show API key" aria-label="Show API key" aria-pressed="false">' + CONN_EYE_ICON + '</button>' +
        '<button type="button" class="copy-btn" id="conn-apikey-copy" title="Copy API key" aria-label="Copy API key">' + CONN_COPY_ICON + '</button>' +
      '</div>' +
    '</div>' +
  '</div>';
}

function bindConnectionCard(endpoint, apiKey, maskedKey) {
  const endpointCopy = el("conn-endpoint-copy");
  if (endpointCopy) {
    endpointCopy.addEventListener("click", () => copyToClipboard(endpoint, "endpoint"));
  }
  const keyCopy = el("conn-apikey-copy");
  if (keyCopy) {
    keyCopy.addEventListener("click", () => {
      if (!apiKey) {
        toast("No API key configured", true);
        return;
      }
      void copyToClipboard(apiKey, "API key");
    });
  }
  const toggle = el("conn-apikey-toggle");
  const keyCode = el("conn-apikey");
  if (toggle && keyCode) {
    let visible = false;
    toggle.addEventListener("click", () => {
      visible = !visible;
      keyCode.textContent = visible ? (apiKey || "Not configured") : maskedKey;
      toggle.innerHTML = visible ? CONN_EYE_OFF_ICON : CONN_EYE_ICON;
      toggle.title = visible ? "Hide API key" : "Show API key";
      toggle.setAttribute("aria-label", toggle.title);
      toggle.setAttribute("aria-pressed", visible ? "true" : "false");
    });
  }
}

async function loadOverview() {
  const data = await api("/api/monitor");
  state.monitor = data;
  const metrics = data.metrics || {};
  const lifetime = metrics.lifetime || {};
  const window = metrics.last_hour || {};
  const upstream = metrics.upstream || {};
  const connection = data.connection || {};
  const endpoint = connection.endpoint || (typeof location !== "undefined" ? location.origin : "");
  const apiKey = connection.api_key || "";
  const maskedKey = apiKey ? "\u2022".repeat(Math.min(40, Math.max(12, apiKey.length))) : "Not configured";
  el("content").innerHTML = (
    '<div class="page-head"><div><h1>Dashboard</h1>' +
    '<p>Live traffic, token usage and upstream health</p></div></div>' +
    connectionCard(endpoint, apiKey, maskedKey) +
    '<div class="grid-stats-row">' +
    stat("Total requests", fmt(lifetime.total), fmt(lifetime.errors) + " errors") +
    stat("Success rate", pct(lifetime.success_rate || 0), window.total ? fmt(window.total) + " last hour" : "lifetime") +
    stat("Active requests", fmt(metrics.active_requests), fmt(metrics.active_streams) + " streaming") +
    stat("Uptime", formatUptime(metrics.uptime_seconds), "since start") +
    '</div>' +
    renderOverviewChartsGrid(metrics) +
    '<div class="list-head"><div class="list-title"><h2>Recent upstream requests</h2><span class="count-badge">' + fmt((upstream.requests || []).length) + '</span></div></div>' +
    '<div class="table-card overview-upstream-card">' + upstreamTable(upstream.requests || []) + '</div>'
  );
  bindConnectionCard(endpoint, apiKey, maskedKey);
  bindOverviewChartsEvents(metrics);
}

const loadDashboard = loadOverview;

function usageLifetime(usage, field) {
  const lifetime = usage.lifetime || {};
  const tokens = lifetime.tokens || {};
  return tokens[field] || 0;
}

function formatUptime(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  if (total >= 31536000) return Math.floor(total / 31536000) + "y " + Math.floor((total % 31536000) / 2592000) + "mo";
  if (total >= 2592000) return Math.floor(total / 2592000) + "mo " + Math.floor((total % 2592000) / 86400) + "d";
  if (total >= 604800) return Math.floor(total / 604800) + "w " + Math.floor((total % 604800) / 86400) + "d";
  if (total >= 86400) return Math.floor(total / 86400) + "d " + Math.floor((total % 86400) / 3600) + "h";
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours > 0) return hours + "h " + minutes + "m";
  return minutes + "m " + (total % 60) + "s";
}

function statusBadge(status) {
  const s = Number(status) || 0;
  if (s >= 200 && s < 300) return '<span class="badge ok">' + s + '</span>';
  if (s >= 300 && s < 400) return '<span class="badge">' + s + '</span>';
  if (s >= 400 && s < 500) return '<span class="badge warn">' + s + '</span>';
  return '<span class="badge bad">' + (s || "err") + '</span>';
}

function outcomeBadge(outcome) {
  const o = String(outcome || "\u2014").toLowerCase();
  if (o === "success") return '<span class="badge ok">success</span>';
  if (o.includes("quota") || o.includes("rate") || o === "rejected") return '<span class="badge warn">' + escapeHtml(outcome) + '</span>';
  if (o.includes("error") || o.includes("fail")) return '<span class="badge bad">' + escapeHtml(outcome) + '</span>';
  return '<span class="badge">' + escapeHtml(outcome || "\u2014") + '</span>';
}

function upstreamTable(requests) {
  if (!requests.length) {
    return renderEmptyState("No upstream requests yet",
      '<svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>'
    );
  }
  return '<div class="table-container"><table><thead><tr><th>Time</th><th>Model</th><th>Tier</th>' +
    '<th>Status</th><th>Duration</th><th style="text-align:right">Outcome</th></tr></thead><tbody>' +
    requests.slice().reverse().slice(0, 50).map((entry) =>
      '<tr><td class="cell-muted">' + escapeHtml(new Date(entry.time).toLocaleTimeString()) +
      '</td><td class="cell-primary">' + escapeHtml(entry.model) +
      '</td><td' + (entry.tier ? "" : ' class="cell-muted"') + '>' + escapeHtml(entry.tier || "\u2014") +
      '</td><td>' + statusBadge(entry.status) +
      '</td><td>' + fmt(entry.duration_ms) + " ms" +
      '</td><td style="text-align:right">' + outcomeBadge(entry.outcome) + '</td></tr>'
    ).join("") + '</tbody></table></div>';
}

async function loadQuota() {
  const data = await api("/api/model-quotas");
  const accounts = data.accounts || [];
  el("content").innerHTML = (
    '<div class="page-head"><div><h1>Quota</h1>' +
    '<p>' + escapeHtml(data.note || "") + '</p></div></div>' +
    '<div class="list-head"><div class="list-title"><h2>Accounts</h2><span class="count-badge">' + fmt(accounts.length) + '</span></div></div>' +
    '<div class="table-card">' + quotaTable(accounts) + '</div>'
  );
}

function quotaTable(accounts) {
  if (!accounts.length) {
    return renderEmptyState("No Go keys configured",
      '<svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"></circle><path d="m21 2-9.6 9.6"></path><path d="m15.5 7.5 3 3L22 7l-3-3"></path></svg>'
    );
  }
  return '<div class="table-container"><table><thead><tr><th style="width:30%">Account</th><th>Status</th><th>Window</th>' +
    '<th style="text-align:right">Used</th></tr></thead><tbody>' +
    accounts.map((entry) => {
      const windows = entry.windows || {};
      const winNames = Object.keys(windows);
      if (!winNames.length) {
        return '<tr><td class="cell-primary">' + escapeHtml(entry.name || entry.id) +
          '</td><td><span class="badge ok">' + escapeHtml(entry.status || "active") + '</span></td><td class="cell-muted">\u2014</td><td style="text-align:right" class="cell-muted">\u2014</td></tr>';
      }
      const winListHtml = '<div class="quota-stacked-col">' +
        winNames.map((name) => '<div class="quota-win-row cell-muted">' + escapeHtml(name) + '</div>').join("") +
        '</div>';
      const progListHtml = '<div class="quota-stacked-col">' +
        winNames.map((name) => {
          const win = windows[name] || {};
          const usedP = win.used_percent || 0;
          const pctNum = Math.min(100, Math.max(0, Math.round(usedP * 100)));
          const isCrit = usedP >= 0.8;
          return '<div class="quota-win-row"><div class="quota-progress-cell"><div class="quota-progress-track">' +
            '<div class="quota-progress-fill' + (isCrit ? ' critical' : '') + '" style="width:' + pctNum + '%"></div>' +
            '</div><span class="quota-progress-label">' + pct(usedP) + '</span></div></div>';
        }).join("") +
        '</div>';

      return '<tr><td class="cell-primary">' + escapeHtml(entry.name || entry.id) + '</td>' +
        '<td><span class="badge ok">' + escapeHtml(entry.status || "active") + '</span></td>' +
        '<td>' + winListHtml + '</td>' +
        '<td style="text-align:right">' + progListHtml + '</td></tr>';
    }).join("") + '</tbody></table></div>';
}
`;
var WEBUI_MONITOR_PAGES = `${WEBUI_MONITOR_CHARTS}${WEBUI_MONITOR_VIEW}`;

// src/webui/script-keys.ts
var WEBUI_KEYS_PAGE = `
async function loadKeys() {
  const data = await api("/api/api-keys");
  const keys = data.keys || [];
  const upstream = data.upstream_keys || [];
  el("content").innerHTML = (
    '<div class="page-head"><div><h1>API Keys</h1>' +
    '<p>Client authentication and upstream credentials</p></div></div>' +
    '<div class="list-head"><div class="list-title"><h2>Client API Keys</h2><span class="count-badge">' + fmt(keys.length) + '</span></div>' +
    '<button class="primary shrink" id="create-key">Create key</button></div>' +
    '<div class="table-card">' + keysTable(keys) + '</div>' +
    '<div class="list-head" style="margin-top:28px"><div class="list-title"><h2>Upstream Keys (OpenCode Zen & Go)</h2><span class="count-badge">' + fmt(upstream.length) + '</span></div>' +
    '<button class="primary shrink" id="add-upstream-key">Add Key</button></div>' +
    '<div class="table-card">' + upstreamKeysTable(upstream) + '</div>'
  );
  el("create-key").addEventListener("click", createKey);
  const addUpBtn = el("add-upstream-key");
  if (addUpBtn) addUpBtn.addEventListener("click", createUpstreamKeyModal);
  for (const btn of document.querySelectorAll("[data-toggle]")) {
    btn.addEventListener("click", () => toggleKey(btn.dataset.toggle, btn.dataset.enabled === "true"));
  }
  for (const btn of document.querySelectorAll("[data-delete]")) {
    btn.addEventListener("click", () => deleteKey(btn.dataset.delete));
  }
  for (const btn of document.querySelectorAll("[data-copy]")) {
    btn.addEventListener("click", () => copyToClipboard(btn.dataset.copy, "key"));
  }
  for (const btn of document.querySelectorAll("[data-toggle-upstream]")) {
    btn.addEventListener("click", () => toggleUpstreamKey(btn.dataset.toggleUpstream, btn.dataset.enabled === "true"));
  }
  for (const btn of document.querySelectorAll("[data-delete-upstream]")) {
    btn.addEventListener("click", () => deleteUpstreamKey(btn.dataset.deleteUpstream));
  }
}

function keysTable(keys) {
  if (!keys.length) {
    return renderEmptyState("No keys configured",
      '<svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"></circle><path d="m21 2-9.6 9.6"></path><path d="m15.5 7.5 3 3L22 7l-3-3"></path></svg>'
    );
  }
  return '<div class="table-container"><table><thead><tr><th style="width:24%">Name</th><th style="width:28%">Value</th><th>Source</th><th>State</th>' +
    '<th>Requests</th><th>Created</th><th style="text-align:right">Actions</th></tr></thead><tbody>' +
    keys.map((entry) =>
      '<tr><td class="cell-primary">' + escapeHtml(entry.name) +
      '</td><td class="mono cell-muted">' + escapeHtml(entry.display) +
      '<button class="copy-btn" data-copy="' + escapeHtml(entry.key || entry.display) + '" title="Copy key value">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
      '</button></td><td>' +
      (entry.source === "env" ? '<span class="badge" style="background:rgba(59,130,246,0.15);color:#60a5fa">env</span>' : '<span class="badge cell-muted">config</span>') +
      '</td><td>' + (entry.enabled ? '<span class="badge ok">enabled</span>' : '<span class="badge bad">disabled</span>') +
      '</td><td>' + fmt((entry.usage || {}).lifetime ? entry.usage.lifetime.requests : 0) +
      '</td><td class="cell-muted">' + escapeHtml(entry.created_at ? new Date(entry.created_at).toLocaleDateString() : "\u2014") +
      '</td><td style="text-align:right"><div class="keys-actions-cell">' +
      '<button class="toggle-switch" role="switch" aria-checked="' + (entry.enabled ? "true" : "false") +
      '" title="' + (entry.enabled ? "Disable key" : "Enable key") + '" data-toggle="' + escapeHtml(entry.id) +
      '" data-enabled="' + (entry.enabled ? "true" : "false") + '">' +
      '<span class="switch-track' + (entry.enabled ? ' active' : '') + '"><span class="switch-thumb"></span></span></button>' +
      (entry.deletable !== false
        ? '<button class="action-btn icon-only delete" title="Delete key" data-delete="' + escapeHtml(entry.id) +
          '"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button>'
        : '') +
      '</div></td></tr>'
    ).join("") + '</tbody></table></div>';
}

function upstreamKeysTable(keys) {
  if (!keys.length) {
    return renderEmptyState("No upstream keys configured",
      '<svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"></circle><path d="m21 2-9.6 9.6"></path><path d="m15.5 7.5 3 3L22 7l-3-3"></path></svg>'
    );
  }
  return '<div class="table-container"><table><thead><tr><th style="width:14%">Tier</th><th style="width:24%">Name</th><th style="width:28%">Value</th><th>Source</th><th>State</th>' +
    '<th style="text-align:right">Actions</th></tr></thead><tbody>' +
    keys.map((entry) =>
      '<tr><td><span class="badge' + (entry.tier === "go" ? ' warn' : ' ok') + '">' + escapeHtml((entry.tier || "").toUpperCase()) + '</span>' +
      '</td><td class="cell-primary">' + escapeHtml(entry.name) +
      '</td><td class="mono cell-muted">' + escapeHtml(entry.display) +
      '<button class="copy-btn" data-copy="' + escapeHtml(entry.key || entry.display) + '" title="Copy key value">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
      '</button></td><td>' +
      (entry.source === "env" ? '<span class="badge" style="background:rgba(59,130,246,0.15);color:#60a5fa">env</span>' : '<span class="badge cell-muted">config</span>') +
      '</td><td>' + (entry.enabled ? '<span class="badge ok">enabled</span>' : '<span class="badge bad">disabled</span>') +
      '</td><td style="text-align:right"><div class="keys-actions-cell">' +
      '<button class="toggle-switch" role="switch" aria-checked="' + (entry.enabled ? "true" : "false") +
      '" title="' + (entry.enabled ? "Disable key" : "Enable key") + '" data-toggle-upstream="' + escapeHtml(entry.id) +
      '" data-enabled="' + (entry.enabled ? "true" : "false") + '">' +
      '<span class="switch-track' + (entry.enabled ? ' active' : '') + '"><span class="switch-thumb"></span></span></button>' +
      (entry.deletable !== false
        ? '<button class="action-btn icon-only delete" title="Delete key" data-delete-upstream="' + escapeHtml(entry.id) +
          '"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button>'
        : '') +
      '</div></td></tr>'
    ).join("") + '</tbody></table></div>';
}

function createKey() {
  showModal({
    title: "Create API Key",
    bodyHtml: '<div class="field"><label for="new-key-name">Key Name</label>' +
      '<input id="new-key-name" placeholder="e.g. Production Client" autofocus></div>' +
      '<div class="field"><label for="new-key-val">API Key <span style="color:var(--muted);font-weight:400">(optional)</span></label>' +
      '<input id="new-key-val" placeholder="e.g. sk_live_... (auto-generated if empty)"></div>',
    confirmText: "Create Key",
    onConfirm: async () => {
      const input = el("new-key-name");
      const name = input ? input.value.trim() : "";
      if (!name) {
        toast("Please enter a key name", true);
        return false;
      }
      const valInput = el("new-key-val");
      const value = valInput ? valInput.value.trim() : "";
      try {
        const payload = { name };
        if (value) payload.value = value;
        const result = await api("/api/api-keys", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        toast("Key created: " + result.key);
        await loadKeys();
      } catch (error) {
        toast(error.message, true);
        return false;
      }
    },
  });
}

function createUpstreamKeyModal() {
  showModal({
    title: "Add Upstream Key",
    bodyHtml: '<div class="field"><label>Tier</label>' +
      renderSegmented("new-up-tier", [{ value: "zen", label: "Zen" }, { value: "go", label: "Go" }], "zen", true) + '</div>' +
      '<div class="field"><label for="new-up-key">Key Value</label>' +
      '<input id="new-up-key" placeholder="opencode key..." autofocus></div>' +
      '<div class="field"><label for="new-up-name">Optional Label</label>' +
      '<input id="new-up-name" placeholder="e.g. Primary Go"></div>',
    confirmText: "Add Key",
    onConfirm: async () => {
      const tier = getSegmentedVal("new-up-tier") || "zen";
      const keyInput = el("new-up-key");
      const key = keyInput ? keyInput.value.trim() : "";
      const nameInput = el("new-up-name");
      const name = nameInput ? nameInput.value.trim() : "";
      if (!key) {
        toast("Please enter an upstream key value", true);
        return false;
      }
      try {
        await api("/api/upstream-keys", {
          method: "POST",
          body: JSON.stringify({ tier, key, name }),
        });
        toast("Upstream key added");
        await loadKeys();
      } catch (error) {
        toast(error.message, true);
        return false;
      }
    },
  });
  bindSegmented("new-up-tier");
  const keyInput = el("new-up-key");
  if (keyInput) {
    keyInput.addEventListener("input", (e) => {
      const v = e.target.value.toLowerCase().trim();
      if (
        v.startsWith("go_") ||
        v.startsWith("go-") ||
        v.startsWith("go:") ||
        v.includes("opencode-go") ||
        v.includes("opencode_go")
      ) {
        setSegmentedVal("new-up-tier", "go");
      } else if (
        v.startsWith("oc_sk_") ||
        v.startsWith("zen_") ||
        v.startsWith("zen-") ||
        v.includes("opencode-zen") ||
        v.includes("opencode_zen")
      ) {
        setSegmentedVal("new-up-tier", "zen");
      }
    });
  }
}

async function toggleKey(id, currentEnabled) {
  try {
    await api("/api/api-keys/" + encodeURIComponent(id), {
      method: "PATCH",
      body: JSON.stringify({ enabled: !currentEnabled }),
    });
    toast(currentEnabled ? "Key disabled" : "Key enabled");
    await loadKeys();
  } catch (error) {
    toast(error.message, true);
  }
}

async function deleteKey(id) {
  showModal({
    title: "Delete API Key",
    bodyHtml: '<p>Are you sure you want to permanently delete this API key? Clients using this key will lose access immediately.</p>',
    confirmText: "Delete Key",
    confirmDanger: true,
    onConfirm: async () => {
      try {
        await api("/api/api-keys/" + encodeURIComponent(id), { method: "DELETE" });
        toast("Key deleted");
        await loadKeys();
      } catch (error) {
        toast(error.message, true);
      }
    },
  });
}

async function toggleUpstreamKey(id, currentEnabled) {
  try {
    await api("/api/upstream-keys/" + encodeURIComponent(id), {
      method: "PATCH",
      body: JSON.stringify({ enabled: !currentEnabled }),
    });
    toast(currentEnabled ? "Upstream key disabled" : "Upstream key enabled");
    await loadKeys();
  } catch (error) {
    toast(error.message, true);
  }
}

async function deleteUpstreamKey(id) {
  showModal({
    title: "Delete Upstream Key",
    bodyHtml: '<p>Are you sure you want to delete this upstream key from configuration?</p>',
    confirmText: "Delete Key",
    confirmDanger: true,
    onConfirm: async () => {
      try {
        await api("/api/upstream-keys/" + encodeURIComponent(id), { method: "DELETE" });
        toast("Upstream key deleted");
        await loadKeys();
      } catch (error) {
        toast(error.message, true);
      }
    },
  });
}
`;

// src/webui/script-models-views.ts
var WEBUI_MODELS_VIEWS = `
function fmtCtx(entry) {
  const c = entry.context_window || entry.context_length || (entry.metadata ? entry.metadata.contextWindow : 0);
  if (!c) return "";
  const label = c >= 1000000 ? (c / 1000000).toFixed(1).replace(/\\.0$/, "") + "M" : Math.round(c / 1000) + "k";
  return '<span class="badge" title="' + c + ' tokens context">' + label + '</span>';
}

function renderModelsCards(paged) {
  if (!paged.length) {
    return renderEmptyState("No models match current filters", '<svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>');
  }
  return '<div class="models-cards-wrap">' +
    paged.map((entry) => {
      const modelName = entry.model || entry.id || "";
      const displayName = entry.name && entry.name !== modelName ? entry.name : modelName;
      const testRes = modelsState.testResults[modelName];
      const proto = entry.native_protocol || entry.nativeProtocol || "\u2014";
      const tier = entry.tier || "\u2014";
      const prov = modelProvider(entry);
      const err = entry.route_error || entry.routeError || "";
      const statusBadge = testRes
        ? (testRes.ok ? '<span class="badge ok">passed (' + testRes.ms + 'ms)</span>' : '<span class="badge bad" title="' + escapeHtml(testRes.err) + '">failed</span>')
        : (err ? '<span class="badge bad">' + escapeHtml(err) + '</span>' : '<span class="badge ok">available</span>');
      return '<div class="model-card-item">' +
        '<div class="model-card-header">' +
        '<div><div><span class="cell-primary" style="font-size:15px">' + escapeHtml(displayName) + '</span></div>' +
        (displayName !== modelName ? '<div style="display:flex;align-items:center;gap:4px;margin-top:2px"><span class="cell-muted" style="font-family:var(--mono);font-size:12px">' + escapeHtml(modelName) + '</span>' : '') +
        '<button class="copy-btn" data-copy="' + escapeHtml(modelName) + '" title="Copy model ID">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
        '</button>' + (displayName !== modelName ? '</div>' : '') + '</div>' +
        '<button class="action-btn icon-only test-btn" data-model="' + escapeHtml(modelName) + '" data-protocol="' + escapeHtml(proto === "\u2014" ? "chat" : proto) + '" title="Test model">' +
        FLASK_ICON +
        '</button>' +
        '</div>' +
        '<div class="model-card-tags">' +
        statusBadge +
        fmtCtx(entry) +
        '<span class="badge">' + escapeHtml(prov) + '</span>' +
        '<span class="badge">' + escapeHtml(tier) + '</span>' +
        '<span class="badge">' + escapeHtml(proto) + '</span>' +
        '</div>' +
        '</div>';
    }).join("") + '</div>';
}

function renderModelsGrid(paged) {
  if (!paged.length) {
    return renderEmptyState("No models match current filters", '<svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>');
  }
  return '<div class="models-grid-wrap">' +
    paged.map((entry) => {
      const modelName = entry.model || entry.id || "";
      const displayName = entry.name && entry.name !== modelName ? entry.name : modelName;
      const testRes = modelsState.testResults[modelName];
      const proto = entry.native_protocol || entry.nativeProtocol || "\u2014";
      const tier = entry.tier || "\u2014";
      const prov = modelProvider(entry);
      const err = entry.route_error || entry.routeError || "";
      const statusBadge = testRes
        ? (testRes.ok ? '<span class="badge ok">passed</span>' : '<span class="badge bad">failed</span>')
        : (err ? '<span class="badge bad">' + escapeHtml(err) + '</span>' : '<span class="badge ok">available</span>');
      return '<div class="model-card-item">' +
        '<div class="model-card-header">' +
        '<div style="overflow:hidden;text-overflow:ellipsis"><div style="display:inline-flex;align-items:center;max-width:100%"><span class="cell-primary" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escapeHtml(displayName) + '</span>' +
        '<button class="copy-btn" data-copy="' + escapeHtml(modelName) + '" title="Copy model ID">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
        '</button></div>' +
        (displayName !== modelName ? '<div class="cell-muted" style="font-family:var(--mono);font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escapeHtml(modelName) + '</div>' : '') + '</div>' +
        '<button class="action-btn icon-only test-btn" data-model="' + escapeHtml(modelName) + '" data-protocol="' + escapeHtml(proto === "\u2014" ? "chat" : proto) + '" title="Test model">' +
        FLASK_ICON +
        '</button>' +
        '</div>' +
        '<div class="model-card-tags">' +
        statusBadge +
        fmtCtx(entry) +
        '<span class="badge">' + escapeHtml(prov) + '</span>' +
        '<span class="badge">' + escapeHtml(tier) + '</span>' +
        '</div>' +
        '</div>';
    }).join("") + '</div>';
}
`;

// src/webui/script-models-toolbar.ts
var WEBUI_MODELS_TOOLBAR = `
const VIEW_ICONS = {
  columns: '<svg class="pill-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>',
  cards: '<svg class="pill-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="6" rx="2"></rect><rect x="3" y="14" width="18" height="6" rx="2"></rect></svg>',
  grid: '<svg class="pill-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>',
};
function getViewMeta(v) {
  if (v === "cards") return { label: "Cards", icon: VIEW_ICONS.cards };
  if (v === "grid") return { label: "Grid", icon: VIEW_ICONS.grid };
  return { label: "Columns", icon: VIEW_ICONS.columns };
}

function renderModelsToolbar() {
  const vMeta = getViewMeta(modelsState.view);
  return '<div class="list-toolbar">' +
    '<div class="toolbar-left">' +
    '<div class="popover-wrap">' +
    '<button class="pill-btn" id="btn-filter-toggle">' +
    '<svg class="pill-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="6" x2="20" y2="6"></line><line x1="7" y1="12" x2="17" y2="12"></line><line x1="10" y1="18" x2="14" y2="18"></line></svg>' +
    '<span>Filter</span></button>' +
    '<div class="popover-menu" id="models-filter-popover">' +
    renderFilterMenu() +
    '</div></div>' +
    '<div class="popover-wrap">' +
    '<button class="pill-btn" id="btn-view-toggle">' +
    vMeta.icon +
    '<span>' + vMeta.label + '</span></button>' +
    '<div class="popover-menu" id="models-view-popover">' +
    renderViewMenu() +
    '</div></div>' +
    '</div>' +
    '<div class="toolbar-right">' +
    '<button class="bulk-test-btn" id="btn-sync-models" title="Sync OpenCode models from upstream">' +
    '<svg class="pill-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"></path></svg>' +
    '<span>Sync</span>' +
    '</button>' +
    '<button class="bulk-test-btn" id="btn-test-all" title="Test filtered models">' +
    FLASK_ICON +
    '<span>Test</span>' +
    '</button>' +
    '<div class="search-box' + (modelsState.search ? ' expanded' : '') + '" id="models-search-box">' +
    '<svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>' +
    '<input class="search-input" id="models-search" placeholder="Search..." value="' + escapeHtml(modelsState.search) + '">' +
    '</div></div></div>';
}

function renderFilterMenu() {
  const item = (type, val, label) => '<button class="popover-item' + (modelsState[type] === val ? ' selected' : '') + '" data-filter-type="' + type + '" data-filter-val="' + val + '">' + label + (modelsState[type] === val ? ' \u2713' : '') + '</button>';
  return '<div class="models-filter-masonry">' +
    '<div class="models-filter-col">' +
    '<div id="models-filter-tier" class="popover-section-title">Tier</div>' +
    item("tier", "all", "All") + item("tier", "zen", "Zen") + item("tier", "go", "Go") +
    '<div id="models-filter-cost" class="popover-section-title">Cost</div>' +
    item("cost", "all", "All") + item("cost", "free", "Free (Anonymous)") + item("cost", "paid", "Paid") +
    '</div>' +
    '<div class="models-filter-col">' +
    '<div id="models-filter-protocol" class="popover-section-title">Protocol</div>' +
    item("protocol", "all", "All") + item("protocol", "chat", "Chat") + item("protocol", "responses", "Responses") + item("protocol", "anthropic", "Anthropic") +
    '</div></div>';
}

function renderViewMenu() {
  const opt = (val, label, iconSvg) => '<button class="popover-item' + (modelsState.view === val ? ' selected' : '') + '" data-set-view="' + val + '"><span style="display:inline-flex;align-items:center;gap:8px">' + iconSvg + label + '</span>' + (modelsState.view === val ? ' \u2713' : '') + '</button>';
  return '<div class="popover-section-title">Display layout</div>' +
    opt("columns", "Columns", VIEW_ICONS.columns) +
    opt("cards", "Cards", VIEW_ICONS.cards) +
    opt("grid", "Grid", VIEW_ICONS.grid);
}

function setupModelsEvents() {
  const searchBox = el("models-search-box");
  const searchInput = el("models-search");
  if (searchInput && searchBox) {
    searchBox.addEventListener("click", (e) => {
      e.stopPropagation();
      searchBox.classList.add("expanded");
      searchInput.focus();
    });
    searchInput.addEventListener("input", (e) => {
      modelsState.search = e.target.value;
      modelsState.page = 1;
      renderModelsContent();
    });
    document.addEventListener("click", (e) => {
      if (!searchBox.contains(e.target) && !modelsState.search) {
        searchBox.classList.remove("expanded");
      }
    });
  }
  const filterBtn = el("btn-filter-toggle");
  const filterPop = el("models-filter-popover");
  const viewBtn = el("btn-view-toggle");
  const viewPop = el("models-view-popover");
  if (filterBtn && filterPop) {
    filterBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = filterPop.classList.contains("open");
      filterPop.classList.toggle("open", !isOpen);
      if (viewPop) viewPop.classList.remove("open");
    });
  }
  if (viewBtn && viewPop) {
    viewBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = viewPop.classList.contains("open");
      viewPop.classList.toggle("open", !isOpen);
      if (filterPop) filterPop.classList.remove("open");
    });
  }
  document.addEventListener("click", (e) => {
    if (filterPop && !filterPop.contains(e.target) && e.target !== filterBtn) filterPop.classList.remove("open");
    if (viewPop && !viewPop.contains(e.target) && e.target !== viewBtn) viewPop.classList.remove("open");
  });
  if (filterPop) {
    filterPop.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter-type]");
      if (!btn) return;
      modelsState[btn.dataset.filterType] = btn.dataset.filterVal;
      modelsState.page = 1;
      filterPop.innerHTML = renderFilterMenu();
      renderModelsContent();
    });
  }
  if (viewPop) {
    viewPop.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-set-view]");
      if (!btn) return;
      modelsState.view = btn.dataset.setView;
      const newMeta = getViewMeta(modelsState.view);
      const vToggle = el("btn-view-toggle");
      if (vToggle) vToggle.innerHTML = newMeta.icon + '<span>' + newMeta.label + '</span>';
      viewPop.innerHTML = renderViewMenu();
      renderModelsContent();
    });
  }
  const syncBtn = el("btn-sync-models");
  if (syncBtn) {
    syncBtn.addEventListener("click", async () => {
      syncBtn.disabled = true;
      toast("Syncing models from upstream...");
      try {
        const res = await api("/api/models/sync", { method: "POST" });
        const syncedCount = res && typeof res.count === "number" ? res.count : null;
        toast(syncedCount !== null ? ("Synced " + syncedCount + " models from OpenCode") : "Models synced successfully");
        if (res && Array.isArray(res.models)) {
          renderModelsPage(res);
        } else {
          await loadModels();
        }
      } catch (err) {
        toast(err.message || "Failed to sync models", true);
      } finally {
        syncBtn.disabled = false;
      }
    });
  }
  const testAllBtn = el("btn-test-all");
  if (testAllBtn) testAllBtn.addEventListener("click", testAllModels);
}
`;

// src/webui/script-models-test.ts
var WEBUI_MODELS_TEST = `
const FLASK_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2v7.31L4.62 19.3A2 2 0 0 0 6.38 22h11.24a2 2 0 0 0 1.76-2.7L14 9.31V2"></path><path d="M8.5 2h7"></path><path d="M7 16h10"></path></svg>';

function modelProvider(entry) {
  if (entry.anonymous) return "Anonymous";
  const m = (entry.model || "").toLowerCase();
  if (m.startsWith("claude") || m.includes("anthropic")) return "Anthropic";
  if (m.startsWith("gpt") || m.startsWith("o1") || m.startsWith("o3") || m.startsWith("o4") || m.startsWith("chatgpt")) return "OpenAI";
  if (m.startsWith("gemini")) return "Google";
  if (m.startsWith("deepseek")) return "DeepSeek";
  if (m.startsWith("mistral") || m.startsWith("codestral") || m.startsWith("mixtral")) return "Mistral";
  if (m.startsWith("qwen")) return "Qwen";
  if (m.startsWith("llama")) return "Meta";
  if (m.startsWith("grok")) return "xAI";
  return entry.provider || "OpenCode";
}

function copyModel(name) {
  copyToClipboard(name, 'model "' + name + '"');
}

async function testModel(model, protocol, btn) {
  if (btn) btn.innerHTML = "...";
  const start = Date.now();
  try {
    const res = await api("/api/debug/inference", {
      method: "POST",
      body: JSON.stringify({
        protocol: protocol || "chat",
        request: { model, messages: [{ role: "user", content: "hi" }], input: "hi" },
      }),
    });
    const ms = Date.now() - start;
    if (!res || res.ok === false) {
      const err = (res && res.response && res.response.error && res.response.error.message) || ("HTTP " + (res && res.http_status));
      modelsState.testResults[model] = { ok: false, ms, err };
      toast(model + ": failed (" + err + ")", true);
    } else {
      modelsState.testResults[model] = { ok: true, ms };
      toast(model + ": OK (" + ms + "ms)");
    }
  } catch (err) {
    const ms = Date.now() - start;
    modelsState.testResults[model] = { ok: false, ms, err: err.message };
    toast(model + ": failed (" + err.message + ")", true);
  }
  if (btn) btn.innerHTML = FLASK_ICON;
  renderModelsContent();
}

async function testAllModels() {
  if (modelsState.testing) return;
  const filtered = getFilteredModels();
  if (!filtered.length) { toast("No models to test", true); return; }
  modelsState.testing = true;
  const btn = el("btn-test-all");
  if (btn) {
    btn.classList.add("testing");
    btn.innerHTML = '<span class="bulk-test-label">Testing 0/' + filtered.length + '</span>' +
      '<span class="bulk-test-track"><span class="bulk-test-progress-fill" style="width:0%"></span></span>';
  }
  let passed = 0, failed = 0;
  for (let i = 0; i < filtered.length; i++) {
    const item = filtered[i];
    const pctVal = Math.round(((i + 1) / filtered.length) * 100);
    if (btn) {
      const fill = btn.querySelector(".bulk-test-progress-fill");
      const lbl = btn.querySelector(".bulk-test-label");
      if (fill) fill.style.width = pctVal + "%";
      if (lbl) lbl.textContent = "Testing " + (i + 1) + "/" + filtered.length;
    }
    const start = Date.now();
    try {
      const res = await api("/api/debug/inference", {
        method: "POST",
        body: JSON.stringify({
          protocol: item.native_protocol || item.nativeProtocol || "chat",
          request: { model: item.model, messages: [{ role: "user", content: "hi" }], input: "hi" },
        }),
      });
      const ms = Date.now() - start;
      if (!res || res.ok === false) {
        const err = (res && res.response && res.response.error && res.response.error.message) || ("HTTP " + (res && res.http_status));
        modelsState.testResults[item.model] = { ok: false, ms, err };
        failed++;
      } else {
        modelsState.testResults[item.model] = { ok: true, ms };
        passed++;
      }
    } catch (err) {
      modelsState.testResults[item.model] = { ok: false, ms: Date.now() - start, err: err.message };
      failed++;
    }
  }
  modelsState.testing = false;
  if (btn) {
    const fill = btn.querySelector(".bulk-test-progress-fill");
    const lbl = btn.querySelector(".bulk-test-label");
    if (fill) fill.style.width = "100%";
    if (lbl) lbl.textContent = "Done (" + passed + "/" + filtered.length + ")";
    setTimeout(() => {
      btn.classList.remove("testing");
      btn.innerHTML = FLASK_ICON + '<span>Test</span>';
      btn.title = "Test filtered models";
    }, 1200);
  }
  toast("Tested " + filtered.length + " models: " + passed + " passed, " + failed + " failed");
  renderModelsContent();
}
`;

// src/webui/script-models.ts
var WEBUI_MODELS_VIEW = `
const modelsState = {
  all: [],
  page: 1,
  pageSize: 25,
  search: "",
  tier: "all",
  cost: "all",
  protocol: "all",
  sortCol: "model",
  sortDir: "asc",
  testResults: {},
  testing: false,
  view: "columns",
};

async function loadModels() {
  const data = await api("/api/debug/models");
  renderModelsPage(data);
}

function renderModelsPage(data) {
  modelsState.all = data.models || [];
  const catalog = data.catalog || {};
  el("content").innerHTML = (
    '<div class="page-head"><div><h1>Models</h1>' +
    '<p>' + fmt(catalog.total) + " discovered, " + fmt(catalog.exposed) +
    " exposed" + (catalog.stale ? " (stale)" : "") + '</p></div></div>' +
    '<div class="catalog-section catalog-card"><h2>Catalog</h2>' +
    '<div class="grid">' +
    stat("Zen models", fmt(catalog.zen), "") +
    stat("Go models", fmt(catalog.go), "") +
    stat("Total", fmt(catalog.total), "") +
    stat("Exposed", fmt(catalog.exposed), "") +
    '</div></div>' +
    '<div class="list-head">' +
    '<div class="list-title"><h2>Models</h2><span class="count-badge" id="models-count-badge">0</span></div>' +
    '</div>' +
    renderModelsToolbar() +
    '<div class="table-card" id="models-card">' +
    '<div id="models-table-wrap"></div>' +
    '<div id="models-pagination-wrap"></div>' +
    '</div>'
  );
  setupModelsEvents();
  renderModelsContent();
}

function getFilteredModels() {
  return modelsState.all.filter((m) => {
    if (modelsState.tier !== "all" && m.tier !== modelsState.tier) return false;
    if (modelsState.cost === "free" && !m.anonymous) return false;
    if (modelsState.cost === "paid" && m.anonymous) return false;
    const proto = m.native_protocol || m.nativeProtocol || "";
    if (modelsState.protocol !== "all" && proto !== modelsState.protocol) return false;
    if (modelsState.search) {
      const q = modelsState.search.toLowerCase();
      const modelName = m.model || m.id || "";
      const displayName = m.name || "";
      const match = modelName.toLowerCase().includes(q) ||
        displayName.toLowerCase().includes(q) ||
        proto.toLowerCase().includes(q) ||
        (m.tier || "").toLowerCase().includes(q) ||
        modelProvider(m).toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  }).sort((a, b) => {
    const col = modelsState.sortCol;
    const dir = modelsState.sortDir === "asc" ? 1 : -1;
    const vA = (col === "model" ? (a.model || a.id || "") : (a[col] !== undefined ? a[col] : (col === "provider" ? modelProvider(a) : ""))).toString().toLowerCase();
    const vB = (col === "model" ? (b.model || b.id || "") : (b[col] !== undefined ? b[col] : (col === "provider" ? modelProvider(b) : ""))).toString().toLowerCase();
    return vA.localeCompare(vB) * dir;
  });
}

function renderModelsContent() {
  const filtered = getFilteredModels();
  const total = filtered.length;
  const badge = el("models-count-badge");
  if (badge) badge.textContent = fmt(total);
  const maxPage = Math.max(1, Math.ceil(total / modelsState.pageSize));
  if (modelsState.page > maxPage) modelsState.page = maxPage;
  const start = (modelsState.page - 1) * modelsState.pageSize;
  const paged = filtered.slice(start, start + modelsState.pageSize);

  if (modelsState.view === "cards") {
    el("models-table-wrap").innerHTML = renderModelsCards(paged);
  } else if (modelsState.view === "grid") {
    el("models-table-wrap").innerHTML = renderModelsGrid(paged);
  } else {
    renderModelsTable(paged);
  }
  renderModelsPagination(total, start, paged.length, maxPage);
  bindTableInteractions();
}

function renderModelsTable(paged) {
  const sortArrow = (col) => (modelsState.sortCol === col
    ? '<span class="sort-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="' + (modelsState.sortDir === "asc" ? "M18 15l-6-6-6 6" : "M6 9l6 6 6-6") + '"></path></svg></span>'
    : "");

  let headers = '<th class="sortable' + (modelsState.sortCol === "model" ? " sorted" : "") + '" data-sort="model" style="width:30%">Model' + sortArrow("model") + '</th>' +
    '<th class="sortable' + (modelsState.sortCol === "native_protocol" ? " sorted" : "") + '" data-sort="native_protocol">Protocol' + sortArrow("native_protocol") + '</th>' +
    '<th class="sortable' + (modelsState.sortCol === "tier" ? " sorted" : "") + '" data-sort="tier">Tier' + sortArrow("tier") + '</th>' +
    '<th class="sortable' + (modelsState.sortCol === "provider" ? " sorted" : "") + '" data-sort="provider">Provider' + sortArrow("provider") + '</th>' +
    '<th>Source</th>' +
    '<th class="sortable' + (modelsState.sortCol === "route_error" ? " sorted" : "") + '" data-sort="route_error">Status' + sortArrow("route_error") + '</th>' +
    '<th style="text-align:right">Actions</th>';

  el("models-table-wrap").innerHTML = (
    '<div class="table-container"><table><thead><tr>' + headers + '</tr></thead><tbody>' +
    (!paged.length
      ? '<tr><td colspan="7">' + renderEmptyState("No models match current filters", '<svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>') + '</td></tr>'
      : paged.map((entry) => {
        const modelName = entry.model || entry.id || "";
        const displayName = entry.name && entry.name !== modelName ? entry.name : "";
        const testRes = modelsState.testResults[modelName];
        const proto = entry.native_protocol || entry.nativeProtocol || "\u2014";
        const tier = entry.tier || "\u2014";
        const src = entry.protocol_source || entry.protocolSource || "\u2014";
        const err = entry.route_error || entry.routeError || "";
        const prov = modelProvider(entry);
        const nameCell = displayName
          ? '<div class="cell-primary">' + escapeHtml(displayName) + '</div>' +
            '<div style="display:flex;align-items:center;gap:4px;margin-top:2px"><span class="cell-muted" style="font-family:var(--mono);font-size:12px">' + escapeHtml(modelName) + '</span>' +
            '<button class="copy-btn" data-copy="' + escapeHtml(modelName) + '" title="Copy model ID">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
            '</button></div>'
          : '<span class="cell-primary">' + escapeHtml(modelName) + '</span>' +
            '<button class="copy-btn" data-copy="' + escapeHtml(modelName) + '" title="Copy model ID">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
            '</button>';
        let cells = '<td style="width:30%">' + nameCell + '</td>' +
          '<td' + (proto === "\u2014" ? ' class="cell-muted"' : '') + '>' + escapeHtml(proto) + '</td>' +
          '<td' + (tier === "\u2014" ? ' class="cell-muted"' : '') + '>' + escapeHtml(tier) + '</td>' +
          '<td>' + (entry.anonymous ? '<span class="cell-muted">Anonymous</span>' : '<span>' + escapeHtml(prov) + '</span>') + '</td>' +
          '<td' + (src === "\u2014" ? ' class="cell-muted"' : '') + '>' + escapeHtml(src) + '</td>' +
          '<td>' + (testRes ? (testRes.ok ? '<span class="badge ok">passed (' + testRes.ms + 'ms)</span>' : '<span class="badge bad" title="' + escapeHtml(testRes.err) + '">failed</span>') : (err ? '<span class="badge bad" style="max-width:320px;overflow:hidden;text-overflow:ellipsis" title="' + escapeHtml(err) + '">' + escapeHtml(err) + '</span>' : '<span class="badge ok">available</span>')) + '</td>' +
          '<td style="text-align:right"><button class="action-btn icon-only test-btn" data-model="' + escapeHtml(modelName) + '" data-protocol="' + escapeHtml(proto === "\u2014" ? "chat" : proto) + '" title="Test model">' +
          FLASK_ICON +
          '</button></td>';
        return '<tr>' + cells + '</tr>';
      }).join("")) +
    '</tbody></table></div>'
  );
}

function renderModelsPagination(total, start, count, maxPage) {
  const from = total === 0 ? 0 : start + 1;
  const to = start + count;
  const cur = modelsState.page;
  const pageSet = new Set();
  pageSet.add(1);
  pageSet.add(maxPage);
  for (let p = Math.max(1, cur - 1); p <= Math.min(maxPage, cur + 1); p++) pageSet.add(p);
  if (cur <= 2) {
    for (let p = 1; p <= Math.min(maxPage, 4); p++) pageSet.add(p);
  }
  if (cur >= maxPage - 1) {
    for (let p = Math.max(1, maxPage - 3); p <= maxPage; p++) pageSet.add(p);
  }
  const sorted = Array.from(pageSet).sort((a, b) => a - b);
  let pagesHtml = "", lastP = 0;
  for (const p of sorted) {
    if (lastP && p > lastP + 1) pagesHtml += '<span class="page-ellipsis">\u2026</span>';
    pagesHtml += '<button class="page-btn' + (p === cur ? " active" : "") + '" data-page="' + p + '">' + p + '</button>';
    lastP = p;
  }

  el("models-pagination-wrap").innerHTML = (
    '<div class="pagination-bar">' +
    '<div class="pagination-info">Showing ' + from + '\u2013' + to + ' of ' + fmt(total) + ' models</div>' +
    '<div class="pagination-controls">' +
    renderCombobox("models-page-size", [10, 25, 50, 100].map((sz) => ({ value: sz, label: sz + " / page" })), modelsState.pageSize) +
    '<button class="page-btn page-step" id="btn-prev-page"' + (cur <= 1 ? " disabled" : "") + '>Prev</button>' +
    pagesHtml +
    '<button class="page-btn page-step" id="btn-next-page"' + (cur >= maxPage ? " disabled" : "") + '>Next</button>' +
    '</div></div>'
  );

  bindCombobox("models-page-size", (sz) => {
    modelsState.pageSize = Number(sz);
    modelsState.page = 1;
    renderModelsContent();
  });
  const prevBtn = el("btn-prev-page");
  if (prevBtn) prevBtn.addEventListener("click", () => { modelsState.page--; renderModelsContent(); });
  const nextBtn = el("btn-next-page");
  if (nextBtn) nextBtn.addEventListener("click", () => { modelsState.page++; renderModelsContent(); });
  for (const btn of el("models-pagination-wrap").querySelectorAll("[data-page]")) {
    btn.addEventListener("click", () => {
      modelsState.page = Number(btn.dataset.page);
      renderModelsContent();
    });
  }
}

function bindTableInteractions() {
  for (const th of el("models-table-wrap").querySelectorAll("th.sortable")) {
    th.addEventListener("click", () => {
      const col = th.dataset.sort;
      if (modelsState.sortCol === col) {
        modelsState.sortDir = modelsState.sortDir === "asc" ? "desc" : "asc";
      } else {
        modelsState.sortCol = col;
        modelsState.sortDir = "asc";
      }
      renderModelsContent();
    });
  }
  for (const btn of el("models-table-wrap").querySelectorAll("[data-copy]")) {
    btn.addEventListener("click", () => copyModel(btn.dataset.copy));
  }
  for (const btn of el("models-table-wrap").querySelectorAll(".test-btn")) {
    btn.addEventListener("click", () => testModel(btn.dataset.model, btn.dataset.protocol, btn));
  }
}
`;
var WEBUI_MODELS_PAGE = `${WEBUI_MODELS_VIEWS}${WEBUI_MODELS_TOOLBAR}${WEBUI_MODELS_VIEW}${WEBUI_MODELS_TEST}`;

// src/webui/script-logs.ts
var WEBUI_LOGS_PAGE = `
let logSource = null;
let logsBuffer = [];
let logsFilter = { level: "all", time: "all", search: "" };

function isSameLog(a, b) {
  if (a.sequence && b.sequence) return a.sequence === b.sequence;
  return a.time === b.time && a.message === b.message;
}

async function loadLogs() {
  el("content").innerHTML = (
    '<div class="page-head"><div><h1>Logs</h1><p>Live structured log stream</p></div></div>' +
    renderLogsToolbar() +
    '<div class="card"><h2>Stream</h2><div id="log-lines"></div></div>'
  );
  setupLogsEvents();
  renderFilteredLogs();
  try {
    const lastSeq = logsBuffer.reduce((m, e) => Math.max(m, e.sequence || 0), 0);
    const data = await api(lastSeq > 0 ? "/api/logs?after=" + lastSeq : "/api/logs");
    if (data && Array.isArray(data.events) && data.events.length) {
      for (const ev of data.events) {
        if (!logsBuffer.some((e) => isSameLog(e, ev))) logsBuffer.push(ev);
      }
      logsBuffer.sort((a, b) => Date.parse(b.time || 0) - Date.parse(a.time || 0));
      if (logsBuffer.length > 500) logsBuffer.length = 500;
      renderFilteredLogs();
    }
  } catch {}
  connectLogsStream();
}

function renderLogsToolbar() {
  return '<div class="list-toolbar" style="margin-bottom:16px">' +
    '<div class="toolbar-left">' +
    '<div class="popover-wrap">' +
    '<button class="pill-btn" id="btn-logs-filter">' +
    '<svg class="pill-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="6" x2="20" y2="6"></line><line x1="7" y1="12" x2="17" y2="12"></line><line x1="10" y1="18" x2="14" y2="18"></line></svg>' +
    '<span id="logs-filter-label">Filter: All</span></button>' +
    '<div class="popover-menu" id="logs-filter-popover" style="min-width:300px">' +
    '<div class="models-filter-masonry">' +
    '<div class="models-filter-col">' +
    '<div class="popover-section-title">Level</div>' +
    '<button class="popover-item selected" data-log-level="all">All \u2713</button>' +
    '<button class="popover-item" data-log-level="info">Info</button>' +
    '<button class="popover-item" data-log-level="warn">Warn</button>' +
    '<button class="popover-item" data-log-level="error">Error</button>' +
    '<button class="popover-item" data-log-level="debug">Debug</button>' +
    '</div>' +
    '<div class="models-filter-col">' +
    '<div class="popover-section-title">Time</div>' +
    '<button class="popover-item selected" data-log-time="all">All time \u2713</button>' +
    '<button class="popover-item" data-log-time="15m">Last 15m</button>' +
    '<button class="popover-item" data-log-time="1h">Last 1 hour</button>' +
    '<button class="popover-item" data-log-time="24h">Last 24 hours</button>' +
    '</div></div>' +
    '</div></div></div>' +
    '<div class="toolbar-right">' +
    '<div class="popover-wrap">' +
    '<button class="pill-btn" id="btn-logs-copy" title="Copy logs">' +
    '<svg class="pill-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
    '<span>Copy</span></button>' +
    '<div class="popover-menu" id="logs-copy-popover">' +
    '<button class="popover-item" data-log-copy="txt">Raw TXT</button>' +
    '<button class="popover-item" data-log-copy="json">JSON</button>' +
    '<button class="popover-item" data-log-copy="csv">CSV</button>' +
    '</div></div>' +
    '<div class="popover-wrap">' +
    '<button class="pill-btn" id="btn-logs-dl" title="Download logs">' +
    '<svg class="pill-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>' +
    '<span>Download</span></button>' +
    '<div class="popover-menu" id="logs-dl-popover">' +
    '<button class="popover-item" data-log-dl="txt">Raw TXT</button>' +
    '<button class="popover-item" data-log-dl="json">JSON</button>' +
    '<button class="popover-item" data-log-dl="csv">CSV</button>' +
    '</div></div>' +
    '<div class="search-box" id="logs-search-box">' +
    '<svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>' +
    '<input class="search-input" id="logs-search" placeholder="Search logs...">' +
    '</div></div></div>';
}

function connectLogsStream() {
  if (logSource) { logSource.close(); logSource = null; }
  const lastSeq = logsBuffer.reduce((m, e) => Math.max(m, e.sequence || 0), 0);
  const q = lastSeq > 0 ? "?after=" + lastSeq : "";
  const base = (typeof apiUrl === "function") ? apiUrl("/api/logs/stream") : "/api/logs/stream";
  const source = new EventSource(base + q);
  logSource = source;
  source.addEventListener("log", (event) => {
    try {
      const entry = JSON.parse(event.data);
      if (!logsBuffer.some((e) => isSameLog(e, entry))) {
        logsBuffer.unshift(entry);
        if (logsBuffer.length > 500) logsBuffer.pop();
        if (logMatches(entry)) appendLogLine(entry);
      }
    } catch {}
  });
  source.addEventListener("gap", () => {
    toast("Some log events were skipped", true);
  });
}

function logMatches(entry) {
  if (logsFilter.level !== "all" && (entry.level || "").toLowerCase() !== logsFilter.level) {
    return false;
  }
  if (logsFilter.time !== "all") {
    const t = new Date(entry.time).getTime();
    const diffMs = Date.now() - t;
    if (logsFilter.time === "15m" && diffMs > 15 * 60 * 1000) return false;
    if (logsFilter.time === "1h" && diffMs > 60 * 60 * 1000) return false;
    if (logsFilter.time === "24h" && diffMs > 24 * 60 * 60 * 1000) return false;
  }
  if (logsFilter.search) {
    const q = logsFilter.search.toLowerCase();
    const msg = (entry.message || "").toLowerCase();
    const comp = (entry.component || "").toLowerCase();
    if (!msg.includes(q) && !comp.includes(q)) return false;
  }
  return true;
}

function updateLogsButtons(hasLogs) {
  const copyBtn = el("btn-logs-copy");
  const dlBtn = el("btn-logs-dl");
  if (copyBtn) {
    copyBtn.disabled = !hasLogs;
    copyBtn.style.opacity = hasLogs ? "" : "0.38";
    copyBtn.style.pointerEvents = hasLogs ? "" : "none";
  }
  if (dlBtn) {
    dlBtn.disabled = !hasLogs;
    dlBtn.style.opacity = hasLogs ? "" : "0.38";
    dlBtn.style.pointerEvents = hasLogs ? "" : "none";
  }
}

function appendLogLine(entry) {
  const container = el("log-lines");
  if (!container) return;
  const empty = container.querySelector(".empty-state-box");
  if (empty) {
    container.innerHTML = "";
    updateLogsButtons(true);
  }
  const line = document.createElement("div");
  line.className = "log-line";
  line.innerHTML = '<span class="time">' +
    escapeHtml(new Date(entry.time).toLocaleTimeString()) +
    '</span><span class="level ' + escapeHtml(entry.level) + '">' +
    escapeHtml(entry.level) + '</span><span class="message">' +
    escapeHtml(entry.message) +
    (entry.component ? ' [' + escapeHtml(entry.component) + ']' : "") +
    '</span>';
  container.prepend(line);
  while (container.children.length > 500) {
    container.removeChild(container.lastChild);
  }
}

function renderFilteredLogs() {
  const container = el("log-lines");
  if (!container) return;
  const filtered = logsBuffer.filter(logMatches);
  updateLogsButtons(filtered.length > 0);
  if (filtered.length === 0) {
    container.innerHTML = renderEmptyState("No logs recorded",
      '<svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>'
    );
    return;
  }
  container.innerHTML = "";
  for (let i = filtered.length - 1; i >= 0; i--) {
    appendLogLine(filtered[i]);
  }
}

function getExportContent(format) {
  const list = logsBuffer.filter(logMatches);
  if (format === "json") {
    return { data: JSON.stringify(list, null, 2), mime: "application/json", ext: "json" };
  }
  if (format === "csv") {
    const header = '"Time","Level","Component","Message"\\n';
    const rows = list.map((e) =>
      '"' + (e.time || "") + '","' + (e.level || "") + '","' +
      (e.component || "").replace(/"/g, '""') + '","' +
      (e.message || "").replace(/"/g, '""') + '"'
    ).join("\\n");
    return { data: header + rows, mime: "text/csv", ext: "csv" };
  }
  const lines = list.map((e) =>
    '[' + new Date(e.time).toISOString() + '] [' + (e.level || "INFO").toUpperCase() +
    ']' + (e.component ? ' [' + e.component + ']' : "") + ' ' + (e.message || "")
  ).join("\\n");
  return { data: lines, mime: "text/plain", ext: "txt" };
}

function setupLogsEvents() {
  const searchBox = el("logs-search-box");
  const searchInput = el("logs-search");
  if (searchInput && searchBox) {
    searchBox.addEventListener("click", (e) => {
      e.stopPropagation();
      searchBox.classList.add("expanded");
      searchInput.focus();
    });
    searchInput.addEventListener("input", (e) => {
      logsFilter.search = e.target.value.trim();
      renderFilteredLogs();
    });
    document.addEventListener("click", (e) => {
      if (!searchBox.contains(e.target) && !logsFilter.search) {
        searchBox.classList.remove("expanded");
      }
    });
  }
  bindLogsPopover("btn-logs-filter", "logs-filter-popover");
  bindLogsPopover("btn-logs-copy", "logs-copy-popover");
  bindLogsPopover("btn-logs-dl", "logs-dl-popover");

  for (const item of document.querySelectorAll("[data-log-level]")) {
    item.addEventListener("click", () => {
      logsFilter.level = item.dataset.logLevel;
      for (const b of document.querySelectorAll("[data-log-level]")) {
        b.classList.toggle("selected", b.dataset.logLevel === logsFilter.level);
        b.textContent = b.textContent.replace(" \u2713", "") + (b.dataset.logLevel === logsFilter.level ? " \u2713" : "");
      }
      updateFilterLabel();
      renderFilteredLogs();
    });
  }

  for (const item of document.querySelectorAll("[data-log-time]")) {
    item.addEventListener("click", () => {
      logsFilter.time = item.dataset.logTime;
      for (const b of document.querySelectorAll("[data-log-time]")) {
        b.classList.toggle("selected", b.dataset.logTime === logsFilter.time);
        b.textContent = b.textContent.replace(" \u2713", "") + (b.dataset.logTime === logsFilter.time ? " \u2713" : "");
      }
      updateFilterLabel();
      renderFilteredLogs();
    });
  }

  for (const item of document.querySelectorAll("[data-log-copy]")) {
    item.addEventListener("click", () => {
      const exp = getExportContent(item.dataset.logCopy);
      navigator.clipboard.writeText(exp.data).then(() => toast("Logs copied (" + item.dataset.logCopy.toUpperCase() + ")"));
      el("logs-copy-popover").classList.remove("open");
    });
  }
  for (const item of document.querySelectorAll("[data-log-dl]")) {
    item.addEventListener("click", () => {
      const exp = getExportContent(item.dataset.logDl);
      const blob = new Blob([exp.data], { type: exp.mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "logs-" + Date.now() + "." + exp.ext;
      a.click();
      URL.revokeObjectURL(url);
      el("logs-dl-popover").classList.remove("open");
    });
  }
}

function updateFilterLabel() {
  const parts = [];
  if (logsFilter.level !== "all") parts.push("Level: " + logsFilter.level.toUpperCase());
  if (logsFilter.time !== "all") parts.push(logsFilter.time);
  const text = parts.length ? parts.join(" \xB7 ") : "All";
  const lbl = el("logs-filter-label");
  if (lbl) lbl.textContent = "Filter: " + text;
}

function bindLogsPopover(btnId, popId) {
  const btn = el(btnId);
  const pop = el(popId);
  if (!btn || !pop) return;
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = pop.classList.contains("open");
    for (const p of document.querySelectorAll(".popover-menu.open")) p.classList.remove("open");
    pop.classList.toggle("open", !isOpen);
  });
  document.addEventListener("click", (e) => {
    if (!pop.contains(e.target) && !btn.contains(e.target)) pop.classList.remove("open");
  });
}
`;

// src/webui/script-update.ts
var WEBUI_UPDATE = `
state.update = {
  data: null,
  tokenVerified: false,
  verifiedAccount: "",
  verifiedScript: "",
  tokenTimer: null,
};

async function initUpdateChecker() {
  const btn = el("sidebar-update-btn");
  if (btn) {
    btn.addEventListener("click", async () => {
      await navigateTo("config");
      const scrollToUpdate = () => {
        const sec = el("section-updates");
        if (sec) {
          sec.scrollIntoView({ behavior: "smooth", block: "start" });
          return true;
        }
        return false;
      };
      if (!scrollToUpdate()) {
        const timer = setInterval(() => {
          if (scrollToUpdate()) clearInterval(timer);
        }, 50);
        setTimeout(() => clearInterval(timer), 2500);
      }
    });
  }
  await fetchUpdateStatus(false);
  setInterval(() => { void fetchUpdateStatus(false); }, 30 * 60 * 1000);
}

async function fetchUpdateStatus(force) {
  try {
    const url = "/api/update/check" + (force ? "?force=true" : "");
    const res = await api(url);
    state.update.data = res;
    updateSidebarIndicator(res.update_available);
    return res;
  } catch (err) {
    return null;
  }
}

function updateSidebarIndicator(isAvailable) {
  const btn = el("sidebar-update-btn");
  if (btn) {
    btn.classList.toggle("hidden", !isAvailable);
  }
}

function renderUpdateCardHtml(data) {
  const u = data || state.update.data || {};
  const curVer = u.current_version || "1.1.0";
  const latVer = u.latest_version || curVer;
  const isAvail = Boolean(u.update_available);
  const isWorker = u.runtime === "cloudflare-worker";
  const statusBadge = isAvail
    ? '<span class="badge warn">Update available: ' + escapeHtml(latVer) + '</span>'
    : '<span class="badge ok">Up to date</span>';

  let workerHtml = "";
  if (isWorker && isAvail) {
    const cfUrl = u.cf_token_create_url || "https://dash.cloudflare.com/profile/api-tokens";
    const savedToken = (typeof localStorage !== "undefined" && localStorage.getItem("opencode_cf_api_token")) || "";
    workerHtml = (
      '<div class="field">' +
      '<div class="label-with-link">' +
      '<label for="cf-api-token" style="margin-bottom:0">Cloudflare API Token</label>' +
      '<a href="' + escapeHtml(cfUrl) + '" target="_blank" rel="noopener noreferrer" class="redirect-icon-link" title="Open Cloudflare Token Creation page with required permissions pre-selected">' +
      'Create Token <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>' +
      '</a>' +
      '</div>' +
      '<input id="cf-api-token" type="password" placeholder="Paste Cloudflare API Token with Workers Scripts permissions" value="' + escapeHtml(savedToken) + '">' +
      '<div id="cf-token-status" class="update-status-msg"></div>' +
      '</div>' +
      '<div class="update-guide-callout">' +
      '<strong>Auto-Update Guide:</strong>' +
      '<ol>' +
      '<li>Click <b>Create Token \u2197</b> above (Workers Scripts: Edit and Account Settings: Read permissions are pre-selected).</li>' +
      '<li>Click <b>Continue to summary</b> \u2192 <b>Create Token</b> in Cloudflare Dashboard and copy the token.</li>' +
      '<li>Paste it into the field above. The panel will automatically validate your token and enable the Update button.</li>' +
      '</ol>' +
      '</div>'
    );
  }

  const repoUrl = u.repo_url || u.github_url || "https://github.com/itsROVOID/OpenCode2API";
  const isEnabled = isWorker ? (isAvail && state.update.tokenVerified) : isAvail;

  return (
    '<div class="card-head-row">' +
    '<h2 style="margin:0">Updates</h2>' +
    '<a href="' + escapeHtml(repoUrl) + '" target="_blank" rel="noopener noreferrer" class="redirect-icon-link" id="update-github-link" title="Open GitHub repository">' +
    'GitHub Repo <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>' +
    '</a>' +
    '</div>' +
    '<div class="update-version-stats">' +
    '<div class="update-stat-box"><div class="stat-label">Current Version</div><div class="stat-val">' + escapeHtml(curVer) + '</div></div>' +
    '<div class="update-stat-box"><div class="stat-label">Latest Version</div><div class="stat-val">' + escapeHtml(latVer) + ' ' + statusBadge + '</div></div>' +
    '<div class="update-stat-box"><div class="stat-label">Runtime</div><div class="stat-val">' + (isWorker ? "Cloudflare Worker" : "Node.js Daemon") + '</div></div>' +
    '</div>' +
    workerHtml +
    '<div id="update-error-container" class="hidden"></div>' +
    '<div class="update-actions-bar">' +
    '<button id="btn-check-update" class="ghost">Check for updates</button>' +
    '<button id="btn-apply-update" class="primary' + (isEnabled ? '' : ' disabled') + '"' + (isEnabled ? '' : ' disabled') + '>Update</button>' +
    '</div>'
  );
}

function bindUpdateCardEvents() {
  const checkBtn = el("btn-check-update");
  if (checkBtn) {
    checkBtn.addEventListener("click", async () => {
      checkBtn.textContent = "Checking...";
      checkBtn.disabled = true;
      const res = await fetchUpdateStatus(true);
      checkBtn.textContent = "Check for updates";
      checkBtn.disabled = false;
      if (res) {
        refreshUpdateCard();
        toast(res.update_available ? "New update available: v" + res.latest_version : "You are on the latest version.");
      } else {
        toast("Failed to check for updates", true);
      }
    });
  }

  const applyBtn = el("btn-apply-update");
  if (applyBtn) {
    applyBtn.addEventListener("click", onApplyUpdateClick);
  }

  const tokenInput = el("cf-api-token");
  if (tokenInput) {
    tokenInput.addEventListener("input", onTokenInput);
    if (tokenInput.value.trim()) {
      triggerTokenValidation(tokenInput.value.trim());
    }
  }
}

function onTokenInput(e) {
  const val = e.target.value.trim();
  if (typeof localStorage !== "undefined") {
    localStorage.setItem("opencode_cf_api_token", val);
  }
  clearTimeout(state.update.tokenTimer);
  state.update.tokenTimer = setTimeout(() => {
    triggerTokenValidation(val);
  }, 450);
}

async function triggerTokenValidation(token) {
  const statusEl = el("cf-token-status");
  const applyBtn = el("btn-apply-update");
  const u = state.update.data || {};
  if (!token) {
    state.update.tokenVerified = false;
    if (statusEl) statusEl.innerHTML = "";
    if (applyBtn) applyBtn.disabled = true;
    return;
  }
  if (statusEl) {
    statusEl.innerHTML = '<span class="badge">Validating token permissions...</span>';
  }
  try {
    const res = await api("/api/update/verify-token", {
      method: "POST",
      body: JSON.stringify({ api_token: token }),
    });
    if (res.valid) {
      state.update.tokenVerified = true;
      state.update.verifiedAccount = res.account_id || "";
      state.update.verifiedScript = res.script_name || "";
      if (statusEl) {
        statusEl.innerHTML = '<span class="badge ok">\u2713 Token verified (' + escapeHtml(res.script_name || res.account_id) + ')</span>';
      }
      if (applyBtn && u.update_available) {
        applyBtn.disabled = false;
        applyBtn.classList.remove("disabled");
      }
    } else {
      throw new Error(res.error || "Token validation failed");
    }
  } catch (err) {
    state.update.tokenVerified = false;
    if (statusEl) {
      statusEl.innerHTML = '<span class="badge bad">\u2717 ' + escapeHtml(err.message) + '</span>';
    }
    if (applyBtn) {
      applyBtn.disabled = true;
      applyBtn.classList.add("disabled");
    }
  }
}

async function onApplyUpdateClick() {
  const applyBtn = el("btn-apply-update");
  const errBox = el("update-error-container");
  if (errBox) errBox.classList.add("hidden");

  if (applyBtn) {
    applyBtn.textContent = "Updating...";
    applyBtn.disabled = true;
  }

  const tokenInput = el("cf-api-token");
  const token = tokenInput ? tokenInput.value.trim() : "";
  const body = token ? { api_token: token } : {};

  try {
    const res = await api("/api/update/apply", {
      method: "POST",
      body: JSON.stringify(body),
    });

    if (res.updated) {
      toast(res.message || "Update installed successfully!");
      await fetchUpdateStatus(true);
      refreshUpdateCard();
    } else {
      renderUpdateError(res.error || "Update could not be applied automatically", res.manual_command, res.manual_guide);
    }
  } catch (err) {
    renderUpdateError(err.message, "npm install -g opencode2api-proxy@latest", "Please check your network and update manually.");
  } finally {
    if (applyBtn) {
      applyBtn.textContent = "Update";
      applyBtn.disabled = false;
    }
  }
}

function renderUpdateError(errorMsg, command, guide) {
  const errBox = el("update-error-container");
  if (!errBox) return;
  const cmdHtml = command
    ? ('<div class="update-fallback-block"><code>' + escapeHtml(command) + '</code>' +
       '<button type="button" class="action-btn sm" id="btn-copy-update-cmd">Copy</button></div>')
    : "";

  errBox.innerHTML = (
    '<div class="update-error-box">' +
    '<div class="error-title"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg> Update Failed</div>' +
    '<p>' + escapeHtml(errorMsg) + '</p>' +
    (guide ? '<p style="margin-top:8px;font-size:12px;color:var(--muted)">' + escapeHtml(guide) + '</p>' : '') +
    cmdHtml +
    '</div>'
  );
  errBox.classList.remove("hidden");

  const copyBtn = el("btn-copy-update-cmd");
  if (copyBtn && command) {
    copyBtn.addEventListener("click", () => {
      copyToClipboard(command, "Command");
    });
  }
}

function refreshUpdateCard() {
  const card = el("section-updates");
  if (card) {
    card.innerHTML = renderUpdateCardHtml();
    bindUpdateCardEvents();
  }
}
`;

// src/webui/script-config.ts
var WEBUI_CONFIG_PAGE = `
const CFG_DEFAULTS = {
  "cfg-zen": "https://opencode.ai/zen",
  "cfg-go": "https://opencode.ai/zen/go",
  "cfg-anon": "https://opencode.ai/inference",
  "cfg-prefer": "go",
  "cfg-attempts": "3",
  "cfg-timeout": "300",
  "cfg-refresh": "300",
  "cfg-level": "info",
  "cfg-ring": "2000",
  "cfg-freeonly": "false",
};

async function loadConfig() {
  const config = await api("/api/config");
  state.config = config;
  const upstream = config.upstream || {};
  const retry = config.retry || {};
  const models = config.models || {};
  const logging = config.logging || {};
  el("content").innerHTML = (
    '<div class="page-head"><div><h1>Configuration</h1>' +
    '<p>Upstream lanes, retries and server behavior</p></div>' +
    '<div style="display:flex;gap:8px;align-items:center">' +
    '<button class="action-btn icon-only" id="btn-reset-defaults" title="Reset all fields to defaults">' +
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path></svg>' +
    '</button>' +
    '<button class="primary shrink" id="save-config">Save</button></div></div>' +
    '<div class="card"><h2>Upstream</h2>' +
    cfgField("cfg-zen", "Zen base URL", upstream.zen || "") +
    cfgField("cfg-go", "Go base URL", upstream.go || "") +
    cfgField("cfg-anon", "Anonymous base URL", upstream.anonymous || "") +
    '</div>' +
    '<div class="card"><h2>Behavior</h2><div class="row">' +
    cfgSegmented("cfg-prefer", "Prefer tier", [{ value: "go", label: "go" }, { value: "zen", label: "zen" }], config.prefer || "go") +
    cfgField("cfg-attempts", "Max attempts", retry.max_attempts || 3, "number") +
    cfgField("cfg-timeout", "Timeout (seconds)", retry.timeout_seconds || 300, "number") +
    cfgField("cfg-refresh", "Catalog refresh", models.refresh_seconds || 300, "number") +
    '</div>' +
    '<div class="row">' +
    cfgSegmented("cfg-level", "Log level", ["debug", "info", "warn", "error"].map((lvl) => ({ value: lvl, label: lvl })), logging.level || "info") +
    cfgField("cfg-ring", "Log ring size", logging.ring_size || 2000, "number") +
    '</div>' +
    cfgCombobox("cfg-freeonly", "Free models only", [{ value: "false", label: "no" }, { value: "true", label: "yes" }], String(!models.free_only ? "false" : "true")) +
    '</div>' +
    '<div class="card update-card" id="section-updates">' +
    (typeof renderUpdateCardHtml === "function" ? renderUpdateCardHtml() : "") +
    '</div>' +
    (config.restart_required_fields && config.restart_required_fields.length
      ? '<div class="card"><span class="badge warn">Restart required: ' + escapeHtml(config.restart_required_fields.join(", ")) + '</span></div>'
      : "")
  );
  bindSegmented("cfg-prefer", () => checkFieldDiff("cfg-prefer"));
  bindSegmented("cfg-level", () => checkFieldDiff("cfg-level"));
  bindCombobox("cfg-freeonly", () => checkFieldDiff("cfg-freeonly"));
  if (typeof bindUpdateCardEvents === "function") {
    bindUpdateCardEvents();
  }
  setupConfigEvents();
  if (typeof fetchUpdateStatus === "function" && (!state.update || !state.update.data)) {
    void fetchUpdateStatus(false).then(() => {
      if (typeof refreshUpdateCard === "function") refreshUpdateCard();
    });
  }
}

function cfgField(id, label, val, type = "text") {
  const isDiff = String(val) !== String(CFG_DEFAULTS[id]);
  const btn = '<button type="button" class="field-reset-btn' + (isDiff ? '' : ' hidden') +
    '" data-reset-id="' + id + '" title="Reset to default">\u21BA</button>';
  return '<div class="field"><label>' + escapeHtml(label) + btn + '</label>' +
    '<input id="' + id + '" type="' + type + '" value="' + escapeHtml(val) + '"></div>';
}

function cfgSegmented(id, label, options, val) {
  const isDiff = String(val) !== String(CFG_DEFAULTS[id]);
  const btn = '<button type="button" class="field-reset-btn' + (isDiff ? '' : ' hidden') +
    '" data-reset-id="' + id + '" title="Reset to default">\u21BA</button>';
  return '<div class="field"><label>' + escapeHtml(label) + btn + '</label>' +
    renderSegmented(id, options, val, true) + '</div>';
}

function cfgCombobox(id, label, options, val) {
  const isDiff = String(val) !== String(CFG_DEFAULTS[id]);
  const btn = '<button type="button" class="field-reset-btn' + (isDiff ? '' : ' hidden') +
    '" data-reset-id="' + id + '" title="Reset to default">\u21BA</button>';
  return '<div class="field"><label>' + escapeHtml(label) + btn + '</label>' +
    renderCombobox(id, options, val, "100%") + '</div>';
}

function setupConfigEvents() {
  el("save-config").addEventListener("click", saveConfig);
  el("btn-reset-defaults").addEventListener("click", resetAllConfigDefaults);

  for (const btn of document.querySelectorAll("[data-reset-id]")) {
    btn.addEventListener("click", () => resetSingleField(btn.dataset.resetId));
  }
  for (const id of Object.keys(CFG_DEFAULTS)) {
    const input = el(id);
    if (input) {
      input.addEventListener("input", () => checkFieldDiff(id));
      input.addEventListener("change", () => checkFieldDiff(id));
    }
  }
}

function checkFieldDiff(id) {
  const cur = getSegmentedVal(id) || getComboboxVal(id) || (el(id) ? el(id).value.trim() : "");
  const def = CFG_DEFAULTS[id];
  const btn = document.querySelector('[data-reset-id="' + id + '"]');
  if (btn) btn.classList.toggle("hidden", String(cur) === String(def));
}

function resetSingleField(id) {
  const def = CFG_DEFAULTS[id];
  const seg = el("seg-" + id);
  if (seg) {
    setSegmentedVal(id, def);
  } else if (el(id + "-wrap")) {
    setComboboxVal(id, def);
  } else {
    const input = el(id);
    if (input) input.value = def;
  }
  checkFieldDiff(id);
  toast("Field reset to default (" + def + ")");
}

function resetAllConfigDefaults() {
  for (const [id, def] of Object.entries(CFG_DEFAULTS)) {
    const seg = el("seg-" + id);
    if (seg) {
      setSegmentedVal(id, def);
    } else if (el(id + "-wrap")) {
      setComboboxVal(id, def);
    } else {
      const input = el(id);
      if (input) input.value = def;
    }
    checkFieldDiff(id);
  }
  toast("All fields reset to defaults. Click Save to apply.");
}

async function saveConfig() {
  const config = state.config;
  const body = JSON.parse(JSON.stringify(config));
  body.upstream.zen = el("cfg-zen").value.trim();
  body.upstream.go = el("cfg-go").value.trim();
  body.upstream.anonymous = el("cfg-anon").value.trim();
  body.prefer = getSegmentedVal("cfg-prefer") || config.prefer;
  body.retry.max_attempts = Number(el("cfg-attempts").value);
  body.retry.timeout_seconds = Number(el("cfg-timeout").value);
  body.models.refresh_seconds = Number(el("cfg-refresh").value);
  body.models.free_only = (getComboboxVal("cfg-freeonly") || getSegmentedVal("cfg-freeonly")) === "true";
  body.logging.level = getSegmentedVal("cfg-level") || config.logging.level;
  body.logging.ring_size = Number(el("cfg-ring").value);
  delete body.effective;
  delete body.restart_required_fields;
  try {
    await api("/api/config", { method: "PUT", body: JSON.stringify(body) });
    toast("Configuration saved");
    await loadConfig();
  } catch (error) {
    toast(error.message, true);
  }
}
`;

// src/webui/script-skeleton.ts
var WEBUI_SKELETON = `
function renderSkeletonHtml(page) {
  const target = (!page || page === "overview") ? "dashboard" : page;
  switch (target) {
    case "dashboard":
      return '<div class="skeleton-dashboard">' +
        '<div class="skeleton-header">' +
        '<div class="skeleton-header-left">' +
        '<div class="skeleton-line h-title w-35"></div>' +
        '<div class="skeleton-line h-sub w-50"></div>' +
        '</div>' +
        '<div class="skeleton-btn sm"></div>' +
        '</div>' +
        '<div class="skeleton-stats-grid">' +
        '<div class="skeleton-stat-card"><div class="skeleton-line w-50"></div><div class="skeleton-line h-title w-80"></div><div class="skeleton-line w-35"></div></div>' +
        '<div class="skeleton-stat-card"><div class="skeleton-line w-50"></div><div class="skeleton-line h-title w-80"></div><div class="skeleton-line w-35"></div></div>' +
        '<div class="skeleton-stat-card"><div class="skeleton-line w-50"></div><div class="skeleton-line h-title w-80"></div><div class="skeleton-line w-35"></div></div>' +
        '<div class="skeleton-stat-card"><div class="skeleton-line w-50"></div><div class="skeleton-line h-title w-80"></div><div class="skeleton-line w-35"></div></div>' +
        '</div>' +
        '<div class="skeleton-card skeleton-chart-card">' +
        '<div class="skeleton-line w-35"></div>' +
        '<div class="skeleton-chart-bars">' +
        '<div class="skeleton-box skeleton-chart-bar" style="height:45%"></div>' +
        '<div class="skeleton-box skeleton-chart-bar" style="height:70%"></div>' +
        '<div class="skeleton-box skeleton-chart-bar" style="height:95%"></div>' +
        '<div class="skeleton-box skeleton-chart-bar" style="height:60%"></div>' +
        '<div class="skeleton-box skeleton-chart-bar" style="height:80%"></div>' +
        '<div class="skeleton-box skeleton-chart-bar" style="height:50%"></div>' +
        '<div class="skeleton-box skeleton-chart-bar" style="height:85%"></div>' +
        '<div class="skeleton-box skeleton-chart-bar" style="height:65%"></div>' +
        '</div></div>' +
        '<div class="skeleton-card">' +
        '<div class="skeleton-line w-20" style="margin-bottom:16px"></div>' +
        '<div class="skeleton-table">' +
        '<div class="skeleton-table-header skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '</div></div></div>';

    case "models":
      return '<div class="skeleton-models">' +
        '<div class="skeleton-header">' +
        '<div class="skeleton-header-left">' +
        '<div class="skeleton-line h-title w-35"></div>' +
        '<div class="skeleton-line h-sub w-50"></div>' +
        '</div>' +
        '<div style="display:flex;gap:8px"><div class="skeleton-btn sm"></div><div class="skeleton-btn sm"></div></div>' +
        '</div>' +
        '<div class="skeleton-toolbar">' +
        '<div class="skeleton-search-bar skeleton-shimmer"></div>' +
        '<div class="skeleton-pill"></div>' +
        '<div class="skeleton-pill"></div>' +
        '<div class="skeleton-pill"></div>' +
        '</div>' +
        '<div class="skeleton-card">' +
        '<div class="skeleton-table">' +
        '<div class="skeleton-table-header skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '</div></div></div>';

    case "keys":
      return '<div class="skeleton-keys">' +
        '<div class="skeleton-header">' +
        '<div class="skeleton-header-left">' +
        '<div class="skeleton-line h-title w-35"></div>' +
        '<div class="skeleton-line h-sub w-50"></div>' +
        '</div>' +
        '<div class="skeleton-btn"></div>' +
        '</div>' +
        '<div class="skeleton-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">' +
        '<div class="skeleton-line w-35" style="margin:0"></div>' +
        '<div class="skeleton-btn sm"></div>' +
        '</div>' +
        '<div class="skeleton-table">' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '</div></div></div>';

    case "quota":
      return '<div class="skeleton-quota">' +
        '<div class="skeleton-header">' +
        '<div class="skeleton-header-left">' +
        '<div class="skeleton-line h-title w-35"></div>' +
        '<div class="skeleton-line h-sub w-50"></div>' +
        '</div>' +
        '</div>' +
        '<div class="skeleton-stats-grid">' +
        '<div class="skeleton-stat-card"><div class="skeleton-line w-50"></div><div class="skeleton-line h-title w-80"></div></div>' +
        '<div class="skeleton-stat-card"><div class="skeleton-line w-50"></div><div class="skeleton-line h-title w-80"></div></div>' +
        '</div>' +
        '<div class="skeleton-card">' +
        '<div class="skeleton-line w-35" style="margin-bottom:16px"></div>' +
        '<div class="skeleton-line h-title w-100" style="margin-bottom:12px"></div>' +
        '<div class="skeleton-line w-65"></div>' +
        '</div></div>';

    case "playground":
      return '<div class="skeleton-chat">' +
        '<div class="skeleton-chat-row">' +
        '<div class="skeleton-avatar"></div>' +
        '<div class="skeleton-chat-bubble">' +
        '<div class="skeleton-line w-80"></div>' +
        '<div class="skeleton-line w-100"></div>' +
        '<div class="skeleton-line w-50"></div>' +
        '</div></div>' +
        '<div class="skeleton-chat-row user">' +
        '<div class="skeleton-chat-bubble">' +
        '<div class="skeleton-line w-100"></div>' +
        '<div class="skeleton-line w-65"></div>' +
        '</div></div>' +
        '<div class="skeleton-chat-row">' +
        '<div class="skeleton-avatar"></div>' +
        '<div class="skeleton-chat-bubble">' +
        '<div class="skeleton-line w-100"></div>' +
        '<div class="skeleton-line w-80"></div>' +
        '<div class="skeleton-line w-35"></div>' +
        '</div></div>' +
        '</div>';

    case "config":
      return '<div class="skeleton-config">' +
        '<div class="skeleton-header">' +
        '<div class="skeleton-header-left">' +
        '<div class="skeleton-line h-title w-35"></div>' +
        '<div class="skeleton-line h-sub w-50"></div>' +
        '</div>' +
        '<div class="skeleton-btn"></div>' +
        '</div>' +
        '<div class="skeleton-card">' +
        '<div class="skeleton-line w-20" style="margin-bottom:18px"></div>' +
        '<div class="skeleton-field"><div class="skeleton-line w-35"></div><div class="skeleton-input skeleton-shimmer"></div></div>' +
        '<div class="skeleton-field"><div class="skeleton-line w-35"></div><div class="skeleton-input skeleton-shimmer"></div></div>' +
        '</div>' +
        '<div class="skeleton-card">' +
        '<div class="skeleton-line w-20" style="margin-bottom:18px"></div>' +
        '<div class="skeleton-field"><div class="skeleton-line w-35"></div><div class="skeleton-input skeleton-shimmer"></div></div>' +
        '</div></div>';

    case "logs":
      return '<div class="skeleton-logs">' +
        '<div class="skeleton-header">' +
        '<div class="skeleton-header-left">' +
        '<div class="skeleton-line h-title w-35"></div>' +
        '<div class="skeleton-line h-sub w-50"></div>' +
        '</div>' +
        '<div style="display:flex;gap:8px"><div class="skeleton-btn sm"></div><div class="skeleton-btn sm"></div></div>' +
        '</div>' +
        '<div class="skeleton-card">' +
        '<div class="skeleton-toolbar"><div class="skeleton-search-bar skeleton-shimmer"></div></div>' +
        '<div class="skeleton-table">' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '</div></div></div>';

    case "account":
      return '<div class="skeleton-account">' +
        '<div class="skeleton-header">' +
        '<div class="skeleton-header-left">' +
        '<div class="skeleton-line h-title w-35"></div>' +
        '<div class="skeleton-line h-sub w-50"></div>' +
        '</div>' +
        '</div>' +
        '<div class="skeleton-card">' +
        '<div style="display:flex;gap:16px;align-items:center;margin-bottom:20px">' +
        '<div class="skeleton-avatar"></div>' +
        '<div style="flex:1"><div class="skeleton-line w-35"></div><div class="skeleton-line w-20"></div></div>' +
        '</div>' +
        '<div class="skeleton-field"><div class="skeleton-line w-20"></div><div class="skeleton-input skeleton-shimmer"></div></div>' +
        '<div class="skeleton-field"><div class="skeleton-line w-20"></div><div class="skeleton-input skeleton-shimmer"></div></div>' +
        '<div class="skeleton-btn" style="margin-top:12px"></div>' +
        '</div></div>';

    default:
      return '<div class="skeleton-card">' +
        '<div class="skeleton-line h-title w-35" style="margin-bottom:14px"></div>' +
        '<div class="skeleton-line w-80"></div>' +
        '<div class="skeleton-line w-65"></div>' +
        '</div>';
  }
}

function showSkeletonLoading(page) {
  const content = (typeof el === "function") ? el("content") : document.getElementById("content");
  if (content && typeof renderSkeletonHtml === "function") {
    content.innerHTML = renderSkeletonHtml(page);
  }
}
`;

// src/webui/script-settings.ts
var WEBUI_SETTINGS_PAGES = `
async function loadPlayground() {
  if (typeof loadChatPlayground === "function") {
    return loadChatPlayground();
  }
  el("content").innerHTML = (
    '<div class="page-head"><div><h1>Playground</h1>' +
    '<p>Send a test request through the proxy</p></div></div>' +
    '<div class="card"><h2>Request</h2>' +
    '<div class="row">' +
    '<div class="field"><label>Protocol</label>' +
    renderCombobox("pg-protocol", [
      { value: "chat", label: "chat" },
      { value: "responses", label: "responses" },
      { value: "anthropic", label: "anthropic" },
    ], "chat", "100%") +
    '</div>' +
    '<div class="field"><label>Model</label><input id="pg-model" placeholder="model id"></div>' +
    '</div>' +
    '<div class="field"><label>Body</label><textarea id="pg-body">' +
    '{"model":"","messages":[{"role":"user","content":"Hello"}]}' +
    '</textarea><div class="hint">The model field is filled in from the box above.</div></div>' +
    '<button class="primary" id="pg-send">Send request</button>' +
    '</div>' +
    '<div class="card"><h2>Response</h2><pre id="pg-result" class="mono">' +
    'No request sent yet.</pre></div>'
  );
  bindCombobox("pg-protocol");
  el("pg-send").addEventListener("click", sendPlayground);
}

async function sendPlayground() {
  const protocol = getComboboxVal("pg-protocol") || "chat";
  const model = el("pg-model").value.trim();
  let body;
  try {
    body = JSON.parse(el("pg-body").value);
  } catch {
    toast("The body must be valid JSON", true);
    return;
  }
  body.model = model;
  el("pg-result").textContent = "Sending...";
  try {
    const result = await api("/api/debug/inference", {
      method: "POST",
      body: JSON.stringify({ protocol, request: body }),
    });
    el("pg-result").textContent = JSON.stringify(result, null, 2);
  } catch (error) {
    el("pg-result").textContent = error.message;
    toast(error.message, true);
  }
}

async function loadAccount() {
  const eye = '<button type="button" class="password-toggle" title="Toggle password"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg></button>';
  el("content").innerHTML = (
    '<div class="page-head"><div><h1>Account</h1>' +
    '<p>Change the WebUI credentials</p></div></div>' +
    '<div class="card"><h2>Credentials</h2>' +
    '<div class="field"><label>Current password</label><div class="password-wrap"><input id="acc-current" type="password">' + eye + '</div></div>' +
    '<div class="field"><label>New username</label><input id="acc-username" placeholder="leave empty to keep"></div>' +
    '<div class="field"><label>New password</label><div class="password-wrap"><input id="acc-password" type="password" placeholder="leave empty to keep">' + eye + '</div></div>' +
    '<div class="form-actions"><button class="primary" id="acc-save">Update</button></div></div>'
  );
  el("acc-save").addEventListener("click", saveAccount);
}

async function saveAccount() {
  const body = {
    current_password: el("acc-current").value,
    username: el("acc-username").value.trim(),
    new_password: el("acc-password").value,
  };
  try {
    const result = await api("/api/account", { method: "PUT", body: JSON.stringify(body) });
    if (result && result.csrf_token) {
      state.csrf = result.csrf_token;
    }
    if (result && result.username && el("sidebar-username")) {
      el("sidebar-username").textContent = result.username;
    }
    el("acc-current").value = "";
    el("acc-username").value = "";
    el("acc-password").value = "";
    toast("Account updated successfully");
  } catch (error) {
    toast(error.message, true);
  }
}

const LOADERS = {
  dashboard: loadOverview,
  overview: loadOverview,
  models: loadModels,
  keys: loadKeys,
  quota: loadQuota,
  playground: loadPlayground,
  config: loadConfig,
  account: loadAccount,
  logs: loadLogs,
};

let renderToken = 0;

async function render() {
  const ctx = getRouterContext();
  if (ctx.base) state.base = ctx.base;
  const page = LOADERS[ctx.page] ? ctx.page : "dashboard";
  const subPart = ctx.subId ? ("/" + encodeURIComponent(ctx.subId)) : "";
  const prefix = ctx.base || state.base || "";
  const expectedPath = prefix + "/" + page + subPart;

  if (location.hash || location.pathname !== expectedPath) {
    history.replaceState({ page, subId: ctx.subId }, "", expectedPath);
  }

  const currentToken = ++renderToken;
  state.page = page;
  renderNav();
  if (state.page !== "logs" && logSource) {
    logSource.close();
    logSource = null;
  }
  markActive();

  if (typeof showSkeletonLoading === "function") {
    showSkeletonLoading(state.page);
  }

  try {
    await LOADERS[state.page]();
  } catch (error) {
    if (currentToken === renderToken) {
      el("content").innerHTML = '<div class="empty">' + escapeHtml(error.message) + '</div>';
    }
  }
}

async function login(event) {
  event.preventDefault();
  const username = (el("login-user") ? el("login-user").value : "").trim();
  const password = el("login-pass") ? el("login-pass").value : "";
  if (state.isSignup && !password) {
    toast("Please enter a password to secure your account", true);
    return;
  }
  const endpoint = state.isSignup ? "/api/auth/setup" : "/api/auth/login";
  try {
    const result = await api(endpoint, {
      method: "POST",
      body: JSON.stringify({ username: username || "admin", password }),
    });
    state.csrf = result.csrf_token;
    state.isSignup = false;
    if (el("sidebar-username")) el("sidebar-username").textContent = result.username || username || "admin";
    showApp();
    if (typeof initUpdateChecker === "function") initUpdateChecker();
    await render();
  } catch (error) {
    toast(error.message, true);
  }
}

async function boot() {
  setupThemeSwitcher();
  setupDrawer();
  setupModal();
  setupLogout();
  setupProfileNav();
  setupPasswordToggles();
  setupRouting();
  const ctx = typeof getRouterContext === "function" ? getRouterContext() : null;
  if (ctx && ctx.base) state.base = ctx.base;
  renderNav();
  el("login-form").addEventListener("submit", login);
  const toggleBtn = el("login-mode-toggle");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      setAuthMode(!state.isSignup);
    });
  }
  try {
    const session = await api("/api/auth/session");
    state.csrf = session.csrf_token;
    if (session.username && el("sidebar-username")) el("sidebar-username").textContent = session.username;
    showApp();
    if (typeof initUpdateChecker === "function") initUpdateChecker();
    await render();
  } catch {
    if (el("app") && !el("app").classList.contains("hidden")) {
      showLogin();
    }
  }
}

boot();
`;

// src/webui/script-chat-state.ts
var WEBUI_CHAT_STATE = `
const chatState = {
  chats: [],
  activeId: "",
  recentsExpanded: false,
  timelineExpanded: {},
  searchQuery: "",
  mediaStaging: [],
  activeLightbox: null,
};

function generateChatId() {
  return Math.random().toString(36).substring(2, 10) + Math.random().toString(36).substring(2, 6);
}

function initChatStorage() {
  try {
    const raw = localStorage.getItem("opencode_chat_threads_v1");
    if (raw) chatState.chats = JSON.parse(raw);
  } catch {}
  if (!Array.isArray(chatState.chats)) chatState.chats = [];
  chatState.chats = chatState.chats.filter((c) => c.title !== "Pro AI components showcase" && !c.messages?.some((m) => m.id?.startsWith("m_demo_")));
  const lastActive = localStorage.getItem("opencode_active_chat_id");
  chatState.activeId = (lastActive && chatState.chats.some((c) => c.id === lastActive))
    ? lastActive
    : (chatState.chats[0]?.id || "draft");
}

function saveChats() {
  try {
    localStorage.setItem("opencode_chat_threads_v1", JSON.stringify(chatState.chats));
    localStorage.setItem("opencode_active_chat_id", chatState.activeId);
  } catch {}
}

function saveChatDraft(chatId, text, staging) {
  try {
    const k = chatId || "draft";
    const all = JSON.parse(localStorage.getItem("opencode_chat_drafts_v1") || "{}");
    all[k] = { text: text || "", staging: Array.isArray(staging) ? staging : [] };
    localStorage.setItem("opencode_chat_drafts_v1", JSON.stringify(all));
  } catch {}
}

function loadChatDraft(chatId) {
  try {
    const k = chatId || "draft";
    const all = JSON.parse(localStorage.getItem("opencode_chat_drafts_v1") || "{}");
    return all[k] || { text: "", staging: [] };
  } catch { return { text: "", staging: [] }; }
}

function clearChatDraft(chatId) {
  try {
    const k = chatId || "draft";
    const all = JSON.parse(localStorage.getItem("opencode_chat_drafts_v1") || "{}");
    delete all[k];
    localStorage.setItem("opencode_chat_drafts_v1", JSON.stringify(all));
  } catch {}
}

function getActiveChat() {
  if (chatState.activeId === "draft" || !chatState.activeId) {
    return { id: "", title: "New Chat", messages: [], pinned: false, isDraft: true };
  }
  let found = chatState.chats.find((c) => c.id === chatState.activeId);
  if (!found) {
    found = chatState.chats[0];
    if (found) chatState.activeId = found.id;
    else return { id: "", title: "New Chat", messages: [], pinned: false, isDraft: true };
  }
  return found;
}

function createNewChat() {
  chatState.activeId = "draft";
  const draft = loadChatDraft("draft");
  chatState.mediaStaging = draft.staging ? [...draft.staging] : [];
  const target = (typeof pagePath === "function") ? pagePath("playground") : "/playground";
  if (location.pathname !== target) {
    history.pushState({ page: "playground" }, "", target);
  }
  renderChatSidebar();
  renderChatContent();
  if (typeof syncChatPreviewForActiveChat === "function") syncChatPreviewForActiveChat("draft");
}

function selectChat(id) {
  chatState.activeId = id;
  const draft = loadChatDraft(id);
  chatState.mediaStaging = draft.staging ? [...draft.staging] : [];
  saveChats();
  const path = (typeof pagePath === "function") ? pagePath("playground", id) : ("/playground/" + encodeURIComponent(id));
  if (location.pathname !== path) {
    history.pushState({ page: "playground", subId: id }, "", path);
  }
  renderChatSidebar();
  renderChatContent();
  if (typeof syncChatPreviewForActiveChat === "function") syncChatPreviewForActiveChat(id);
}

function renameChat(id) {
  const chat = chatState.chats.find((c) => c.id === id);
  if (!chat) return;
  const currentTitle = chat.title || "Untitled";
  showModal({
    title: "Rename Chat",
    bodyHtml: '<div class="field"><label>Chat Title</label><input id="modal-chat-rename" value="' + escapeHtml(currentTitle) + '"></div>',
    confirmText: "Save",
    onConfirm: () => {
      const input = el("modal-chat-rename");
      if (input) {
        const val = input.value.trim();
        if (val) {
          chat.title = val;
          chat.updatedAt = Date.now();
          saveChats();
          renderChatSidebar();
          renderChatHeader();
        }
      }
    },
  });
}

function togglePinChat(id) {
  const chat = chatState.chats.find((c) => c.id === id);
  if (!chat) return;
  chat.pinned = !chat.pinned;
  saveChats();
  renderChatSidebar();
  toast(chat.pinned ? "Chat pinned" : "Chat unpinned");
}

function deleteChat(id) {
  const chat = chatState.chats.find((c) => c.id === id);
  if (!chat) return;
  showModal({
    title: "Delete Chat",
    bodyHtml: '<p style="color:var(--muted)">Are you sure you want to delete &ldquo;' + escapeHtml(chat.title) + '&rdquo;? This cannot be undone.</p>',
    confirmText: "Delete",
    onConfirm: () => {
      chatState.chats = chatState.chats.filter((c) => c.id !== id); clearChatDraft(id);
      if (chatState.chats.length === 0) {
        createNewChat();
      } else {
        if (chatState.activeId === id) {
          chatState.activeId = chatState.chats[0].id;
          const p = (typeof pagePath === "function") ? pagePath("playground", chatState.activeId) : ("/playground/" + encodeURIComponent(chatState.activeId));
          history.replaceState({ page: "playground", subId: chatState.activeId }, "", p);
        }
        saveChats();
        renderChatSidebar();
        renderChatContent();
      }
      toast("Chat deleted");
    },
  });
}

function revertToMessage(chatId, messageIndex) {
  const chat = chatState.chats.find((c) => c.id === chatId);
  if (!chat || !chat.messages[messageIndex]) return;
  const targetMsg = chat.messages[messageIndex];
  const composerInput = el("chat-textarea");
  if (composerInput) {
    composerInput.value = targetMsg.content || "";
    autoResizeTextarea(composerInput);
  }
  chatState.mediaStaging = Array.isArray(targetMsg.attachments) ? JSON.parse(JSON.stringify(targetMsg.attachments)) : [];
  renderMediaStaging();
  chat.messages = chat.messages.slice(0, messageIndex);
  chat.updatedAt = Date.now();
  saveChats();
  renderChatMessages();
  if (composerInput) autoResizeTextarea(composerInput);
  toast("Reverted to previous message");
}

function extractSources(text) {
  const sources = [];
  const urlRegex = /https?:\\/\\/[^\\s)"]+/g;
  let match;
  while ((match = urlRegex.exec(text)) !== null) {
    try {
      const url = match[0].replace(/[.,;:!?]+$/, "");
      const host = new URL(url).hostname.replace(/^www\\./, "");
      if (host === "opencode.ai" || host.endsWith(".opencode.ai") || host === "localhost" || host === "127.0.0.1") continue;
      if (!sources.some((s) => s.url === url)) {
        sources.push({ title: host, url, type: "web" });
      }
    } catch {}
  }
  const fileRegex = /(?:file:\\/\\/|src\\/|[a-zA-Z0-9_-]+\\/)[a-zA-Z0-9_.-]+\\.[a-z]{2,4}/g;
  while ((match = fileRegex.exec(text)) !== null) {
    const fn = match[0].split("/").pop();
    if (!sources.some((s) => s.title === fn)) {
      sources.push({ title: fn, url: match[0], type: "file" });
    }
  }
  return sources;
}

function exportChat(format) {
  const chat = getActiveChat();
  if (!chat) return;
  const safeTitle = (chat.title || "chat").replace(/[^a-zA-Z0-9_-]/g, "_");
  if (format === "markdown") {
    let md = "# " + chat.title + "\\n\\n";
    for (const msg of chat.messages) {
      md += "### " + (msg.role === "user" ? "User" : "Assistant") + "\\n\\n" + msg.content + "\\n\\n";
      if (msg.attachments && msg.attachments.length) {
        md += "**Attachments:** " + msg.attachments.map((a) => a.name).join(", ") + "\\n\\n";
      }
    }
    downloadBlob(md, safeTitle + ".md", "text/markdown");
  } else if (format === "html") {
    let html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + escapeHtml(chat.title) + '</title>' +
      '<style>body{background:#121212;color:#f4f4f4;font-family:sans-serif;max-width:800px;margin:40px auto;padding:0 20px;line-height:1.6;}' +
      '.msg{margin-bottom:24px;padding:16px;border-radius:12px;background:#1e1e1e;}' +
      '.user{background:#282828;}.role{font-size:12px;text-transform:uppercase;color:#888;margin-bottom:8px;font-weight:bold;}' +
      'pre{background:#111;padding:12px;border-radius:8px;overflow:auto;}code{font-family:monospace;}</style></head><body>' +
      '<h1>' + escapeHtml(chat.title) + '</h1>';
    for (const msg of chat.messages) {
      html += '<div class="msg ' + escapeHtml(msg.role) + '"><div class="role">' + escapeHtml(msg.role) + '</div><div>' +
        escapeHtml(msg.content).replace(/\\n/g, "<br>") + '</div></div>';
    }
    html += '</body></html>';
    downloadBlob(html, safeTitle + ".html", "text/html");
  } else if (format === "pdf") {
    window.print();
  }
}

function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type: type + ";charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast("Exported " + filename);
}
`;

// src/webui/script-chat-markdown.ts
var WEBUI_CHAT_MARKDOWN = `
function renderAttachmentCard(att) {
  const isImg = att.type && att.type.startsWith("image/");
  const isVid = att.type && att.type.startsWith("video/");
  let iconOrThumb = "";
  if (isImg && att.url) {
    iconOrThumb = '<img class="chat-attachment-thumb" src="' + escapeHtml(att.url) + '">';
  } else if (isVid) {
    iconOrThumb = '<div class="chat-attachment-thumb" style="display:flex;align-items:center;justify-content:center;color:#fff"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg></div>';
  } else {
    iconOrThumb = '<div class="chat-attachment-thumb" style="display:flex;align-items:center;justify-content:center;color:var(--muted)">' + getFileSvgIcon(att.name) + '</div>';
  }
  const isDoc = !isImg && !isVid;
  const sub = isDoc ? ('Document \xB7 ' + (typeof getPreviewFileFormat === 'function' ? getPreviewFileFormat(att.name, att.type) : 'FILE')) : (att.size || "");
  return '<div class="chat-attachment-card' + (isDoc ? ' chat-file-card-style' : '') + '" data-preview-att="' + escapeHtml(JSON.stringify(att)) + '">' +
    iconOrThumb +
    '<div class="chat-attachment-info">' +
    '<span class="chat-attachment-name">' + escapeHtml(att.name) + '</span>' +
    '<span class="chat-attachment-size">' + escapeHtml(sub) + '</span>' +
    '</div></div>';
}

function getFileSvgIcon(name) {
  const ext = (name || "").split(".").pop().toLowerCase();
  if (ext === "pdf") return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>';
  if (["js", "ts", "json", "py", "html", "css"].includes(ext)) return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>';
  return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>';
}

function openLightbox(att) {
  const isImg = att.type && att.type.startsWith("image/");
  const isVid = att.type && att.type.startsWith("video/");
  let content = "";
  if (isImg && att.url) {
    content = '<div class="chat-lightbox-img-wrap"><img class="chat-lightbox-content chat-lightbox-img" id="lightbox-img" src="' + escapeHtml(att.url) + '"></div>';
  } else if (isVid && att.url) {
    content = '<video class="chat-lightbox-content" controls src="' + escapeHtml(att.url) + '"></video>';
  } else {
    content = '<div style="background:var(--surface);padding:32px;border-radius:12px;text-align:center" class="chat-lightbox-content">' +
      '<div style="font-size:36px;margin-bottom:12px">' + getFileSvgIcon(att.name) + '</div>' +
      '<h3>' + escapeHtml(att.name) + '</h3><p style="color:var(--muted)">' + escapeHtml(att.size || "") + '</p></div>';
  }
  const modal = document.createElement("div");
  modal.className = "chat-lightbox";
  modal.innerHTML = '<div class="chat-lightbox-actions">' +
    (att.url ? '<a class="chat-lightbox-icon-btn" href="' + escapeHtml(att.url) + '" download="' + escapeHtml(att.name) + '" title="Download">' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></a>' : '') +
    '<button class="chat-lightbox-icon-btn" id="lightbox-close" title="Close">' +
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' +
    '</div>' +
    content;
  document.body.appendChild(modal);
  requestAnimationFrame(() => modal.classList.add("open"));
  const imgEl = modal.querySelector("#lightbox-img");
  if (imgEl && typeof setupLightboxZoom === "function") {
    setupLightboxZoom(imgEl, modal);
  }
  const dismiss = () => {
    modal.classList.remove("open");
    setTimeout(() => modal.remove(), 200);
  };
  modal.querySelector("#lightbox-close")?.addEventListener("click", dismiss);
  modal.addEventListener("click", (e) => { if (e.target === modal || e.target.classList.contains("chat-lightbox-img-wrap")) dismiss(); });
}

function highlightCode(raw) {
  let c = escapeHtml(raw);
  c = c.replace(/(\\/\\/.*$|#.*$)/gm, '<span class="tok-comm">$1</span>');
  c = c.replace(/(&quot;[\\s\\S]*?&quot;|&#39;[\\s\\S]*?&#39;|\\\`[\\s\\S]*?\\\`)/g, '<span class="tok-str">$1</span>');
  const kw = "\\\\b(const|let|var|function|return|import|export|from|class|interface|type|extends|if|else|for|while|switch|case|break|try|catch|new|typeof|async|await|def|lambda|print|in|is|not|and|or|None|True|False)\\\\b";
  c = c.replace(new RegExp(kw, "g"), '<span class="tok-kw">$1</span>');
  c = c.replace(/\\b(\\d+(\\.\\d+)?)\\b/g, '<span class="tok-num">$1</span>');
  c = c.replace(/\\b([a-zA-Z_$][a-zA-Z0-9_$]*)(?=\\s*\\()/g, '<span class="tok-fn">$1</span>');
  return c;
}

function renderMarkdown(md) {
  if (!md) return "";
  let s = md;

  let thoughtsHtml = "";
  s = s.replace(/<think>([\\s\\S]*?)<\\/think>/i, (m, th) => {
    thoughtsHtml = '<div class="chat-thoughts-wrap">' +
      '<button class="chat-thoughts-toggle" type="button">' +
      '<span style="display:inline-flex;align-items:center;gap:6px">' +
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a8 8 0 0 0-8 8c0 3 2 5.5 5 7v3h6v-3c3-1.5 5-4 5-7a8 8 0 0 0-8-8z"/><line x1="9" y1="21" x2="15" y2="21"/></svg>' +
      '<span>Thought Process</span></span>' +
      '<svg class="chat-thoughts-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>' +
      '</button><div class="chat-thoughts-content">' + escapeHtml(th.trim()) + '</div></div>';
    return "";
  });

  const codeBlocks = [];
  s = s.replace(/\\\`\\\`\\\`([a-zA-Z0-9_-]*)\\n([\\s\\S]*?)\\\`\\\`\\\`/g, (m, lang, code) => {
    const l = (lang || "").toLowerCase().trim();
    if (l === "flowchart" || l === "mermaid") {
      const flow = escapeHtml(code.trim())
        .replace(/\\[([^\\]]+)\\]/g, '<span class="chat-flow-node">$1</span>')
        .replace(/(\u2500\u2500\u25B6|\u2500\u2500&gt;|--&gt;|--\u25B6)/g, '<span class="chat-flow-arrow">\u2500\u2500\u25B6</span>')
        .replace(/(\u25BC)/g, '<span class="chat-flow-arrow">\u25BC</span>')
        .replace(/(\u2502)/g, '<span class="chat-flow-arrow">\u2502</span>');
      const idx = codeBlocks.length;
      const flowActions = '<div class="chat-flowchart-actions">' +
        '<button class="chat-action-btn chat-chart-copy-btn" type="button" title="Copy flowchart">' +
        '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>Copy</span></button>' +
        '<button class="chat-action-btn chat-chart-dl-btn" type="button" title="Download flowchart">' +
        '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></button></div>';
      codeBlocks.push('<div class="chat-flowchart-card"><div class="chat-flowchart-title">' +
        '<div class="chat-flowchart-title-left"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg><span>System Flowchart</span></div>' +
        flowActions + '</div><pre class="mono chat-flowchart-body">' + flow + '</pre></div>');
      return "%%CODEBLOCK_" + idx + "%%";
    }
    const idx = codeBlocks.length;
    const codeActions = '<div class="chat-code-actions">' +
      '<button class="chat-code-copy-btn" type="button" title="Copy code"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>Copy</span></button>' +
      '<button class="chat-action-btn chat-code-dl-btn" type="button" title="Download code"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></button></div>';
    codeBlocks.push('<div class="chat-code-block"><div class="chat-code-header"><span>' + (lang || "code") + '</span>' + codeActions + '</div><pre class="mono"><code>' + highlightCode(code) + '</code></pre></div>');
    return "%%CODEBLOCK_" + idx + "%%";
  });

  s = escapeHtml(s);

  s = s.replace(/(?:^|\\n)((?:\\|.+?\\|(?:\\r?\\n|$))+)/g, (match, tableBlock) => {
    const lines = tableBlock.trim().split(/\\r?\\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return match;
    let html = '<div class="chat-table-wrap"><table class="chat-md-table">';
    let inBody = false;
    for (let i = 0; i < lines.length; i++) {
      if (/^\\|(?:\\s*:?-+:?\\s*\\|)+$/.test(lines[i])) { inBody = true; continue; }
      const cells = lines[i].split("|").slice(1, -1).map((c) => c.trim());
      const tag = inBody ? "td" : "th";
      const row = cells.map((c) => '<' + tag + '>' + c + '</' + tag + '>').join("");
      if (!inBody) html += '<thead><tr>' + row + '</tr></thead><tbody>';
      else html += '<tr>' + row + '</tr>';
    }
    if (inBody) html += '</tbody>';
    return html + '</table></div>';
  });

  const chkSvg = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
  s = s.replace(/(?:^|\\n)((?:- \\[(?: |x)\\] .*(?:\\r?\\n|$))+)/gi, (m, block) => {
    const items = block.trim().split(/\\r?\\n/).map((line) => {
      const isChecked = /^- \\[x\\] /i.test(line);
      const text = line.replace(/^- \\[(?: |x)\\] /i, "");
      return '<div class="chat-task-item"><span class="chat-checkbox-sq' + (isChecked ? ' checked' : '') + '">' + (isChecked ? chkSvg : '') + '</span><span>' + text + '</span></div>';
    }).join("");
    return '<div class="chat-checklist-card">' + items + '</div>';
  });

  s = s.replace(/^### (.*$)/gim, '<h4 class="chat-h4">$1</h4>');
  s = s.replace(/^## (.*$)/gim, '<h3 class="chat-h3">$1</h3>');
  s = s.replace(/^# (.*$)/gim, '<h2 class="chat-h2">$1</h2>');
  s = s.replace(/^&gt; (.*$)/gim, '<blockquote class="chat-blockquote">$1</blockquote>');
  s = s.replace(/^[*-] (.*$)/gim, '<li class="chat-li">$1</li>');
  s = s.replace(/^\\d+\\. (.*$)/gim, '<li class="chat-li-num">$1</li>');
  s = s.replace(/\\\`([^\\\`]+)\\\`/g, '<code class="mono chat-inline-code">$1</code>');
  s = s.replace(/\\*\\*([^\\*]+)\\*\\*/g, '<strong>$1</strong>');
  s = s.replace(/\\*([^\\*]+)\\*/g, '<em>$1</em>');
  s = s.replace(/\\[([^\\]]+)\\]\\(([^)]+)\\)/g, '<a class="chat-md-link" href="$2" target="_blank" rel="noopener">$1</a>');
  s = s.replace(/\\n\\n+/g, '<div class="chat-para-break"></div>');
  s = s.replace(/\\n/g, '<br>');

  s = s.replace(/%%CODEBLOCK_(\\d+)%%/g, (m, id) => codeBlocks[Number(id)] || "");
  return thoughtsHtml + s;
}

function stripMarkdown(md) {
  if (!md) return "";
  return md.replace(/<think>[\\s\\S]*?<\\/think>/gi, "")
    .replace(/\\\`\\\`\\\`[a-zA-Z0-9_-]*\\n([\\s\\S]*?)\\\`\\\`\\\`/g, "$1")
    .replace(/\\\`([^\\\`]+)\\\`/g, "$1")
    .replace(/\\*\\*([^\\*]+)\\*\\*/g, "$1")
    .replace(/\\*([^\\*]+)\\*/g, "$1")
    .replace(/^#+\\s+/gm, "")
    .replace(/^>\\s+/gm, "");
}

const CHAT_GREETINGS = [
  "What can I help you with today?",
  "What would you like to build or explore?",
  "What's on your mind today?",
  "How can I assist your workflow?",
  "Ready to code? What are we working on?",
  "Where should we start today?",
];

function getRandomGreeting() {
  return CHAT_GREETINGS[Math.floor(Math.random() * CHAT_GREETINGS.length)];
}

const CHAT_RECS = [
  { cat: "Code Analysis", prompt: "Review my repository architecture and identify bottlenecks" },
  { cat: "Test Generation", prompt: "Write comprehensive unit tests with 80%+ coverage" },
  { cat: "Security Audit", prompt: "Check for hardcoded secrets, injection, and auth bypasses" },
  { cat: "API Design", prompt: "Design a clean RESTful and streaming SSE API pattern" },
  { cat: "System Flowchart", prompt: "Generate a system architecture flowchart in text" },
  { cat: "Optimization", prompt: "Optimize latency budgets and streaming response speed" },
];
let chatRecOffset = 0;

function renderRecItemsHtml(slice) {
  return slice.map((r) => (
    '<div class="chat-rec-item" data-rec-prompt="' + escapeHtml(r.prompt) + '">' +
    '<span class="chat-rec-cat">' + escapeHtml(r.cat) + '</span>' +
    '<span class="chat-rec-prompt">' + escapeHtml(r.prompt) + '</span></div>'
  )).join("");
}

function bindRecItemClicks(container) {
  for (const it of container.querySelectorAll("[data-rec-prompt]")) {
    it.addEventListener("click", () => {
      const ta = el("chat-textarea");
      if (ta) { ta.value = it.dataset.recPrompt; autoResizeTextarea(ta); }
      sendChatMessage();
    });
  }
}

function renderRecommendationsHtml() {
  const slice = CHAT_RECS.slice(chatRecOffset, chatRecOffset + 3);
  return '<div class="chat-recommendations">' +
    '<div class="chat-rec-header"><span>Suggested questions</span>' +
    '<div class="chat-rec-header-actions">' +
    '<button class="chat-rec-refresh-btn" id="chat-rec-refresh" type="button" aria-label="Shuffle suggestions" title="Shuffle suggestions">' +
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg></button>' +
    '<button class="chat-rec-dismiss-btn" id="chat-rec-dismiss" type="button" aria-label="Dismiss suggestions" title="Dismiss">' +
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' +
    '</div></div>' +
    '<div class="chat-rec-list" id="chat-rec-list">' + renderRecItemsHtml(slice) + '</div></div>';
}

function formatMessageTime(ts, durationMs) {
  const d = new Date(ts || Date.now());
  const timeStr = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const durStr = durationMs ? " \xB7 " + (durationMs >= 1000 ? (durationMs / 1000).toFixed(1) + "s" : durationMs + "ms") : "";
  return timeStr + durStr;
}

function setupLinkPreviewEvents(container) {
  let pop = el("chat-link-preview");
  if (!pop) {
    pop = document.createElement("div");
    pop.id = "chat-link-preview";
    pop.className = "chat-link-preview";
    document.body.appendChild(pop);
  }
  for (const a of container.querySelectorAll(".chat-md-link")) {
    a.addEventListener("mouseenter", () => {
      const href = a.getAttribute("href") || "";
      let host = "";
      try { host = new URL(href).hostname.replace(/^www\\./, ""); } catch { host = href; }
      const fav = getFaviconUrl(href, host);
      const icon = fav ? '<img class="chat-link-preview-favicon" src="' + escapeHtml(fav) + '" onerror="this.remove()">' : '';
      pop.innerHTML = '<div class="chat-link-preview-header">' + icon + '<span>' + escapeHtml(host) + '</span></div>' +
        '<div class="chat-link-preview-title">' + escapeHtml(a.textContent || host) + '</div>' +
        '<div class="chat-link-preview-desc">External link \xB7 Click to open resource</div>';
      const rect = a.getBoundingClientRect();
      pop.style.left = Math.max(12, Math.min(rect.left, window.innerWidth - 300)) + "px";
      pop.style.top = (rect.bottom + 8) + "px";
      pop.classList.add("show");
    });
    a.addEventListener("mouseleave", () => pop.classList.remove("show"));
  }
}

function renderChatRecommendations() {
  const wrap = el("chat-rec-container");
  if (!wrap) return;
  wrap.innerHTML = renderRecommendationsHtml();
  bindRecItemClicks(wrap);
  let rot = 0;
  el("chat-rec-refresh")?.addEventListener("click", () => {
    rot += 180;
    const btn = el("chat-rec-refresh");
    if (btn) btn.style.transform = "rotate(" + rot + "deg)";
    const list = el("chat-rec-list");
    if (list) {
      list.classList.add("anim-out");
      setTimeout(() => {
        chatRecOffset = (chatRecOffset + 3) % CHAT_RECS.length;
        list.innerHTML = renderRecItemsHtml(CHAT_RECS.slice(chatRecOffset, chatRecOffset + 3));
        bindRecItemClicks(list);
        list.classList.remove("anim-out");
      }, 150);
    }
  });
  el("chat-rec-dismiss")?.addEventListener("click", () => {
    wrap.style.transition = "opacity 160ms ease";
    wrap.style.opacity = "0";
    setTimeout(() => { wrap.innerHTML = ""; wrap.style.opacity = ""; }, 160);
  });
}
`;

// src/webui/script-chat-view.ts
var WEBUI_CHAT_VIEW = `
function renderChatItem(c) {
  const isAct = c.id === chatState.activeId;
  const chatIcon = '<svg class="chat-item-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  return '<div class="chat-item' + (isAct ? ' active' : '') + '" data-chat-id="' + c.id + '">' +
    '<div class="chat-item-title">' + chatIcon + '<span>' + escapeHtml(c.title || "Untitled") + '</span></div><div class="chat-actions">' +
    '<button class="chat-act-icon chat-action-rename" title="Rename" data-act="rename"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg></button>' +
    '<button class="chat-act-icon chat-action-pin" title="' + (c.pinned ? 'Unpin' : 'Pin') + '" data-act="pin"><svg width="12" height="12" viewBox="0 0 24 24" fill="' + (c.pinned ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2"><path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z"/></svg></button>' +
    '<button class="chat-act-icon chat-action-delete" title="Delete" data-act="delete"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button></div></div>';
}

function getChatTimelineBucket(timestamp) {
  const diff = Date.now() - (timestamp || 0);
  const oneDay = 86400000;
  if (diff < oneDay) return "Today";
  if (diff < 2 * oneDay) return "Yesterday";
  if (diff < 7 * oneDay) return "Previous 7 Days";
  if (diff < 30 * oneDay) return "Previous 30 Days";
  return "Older";
}

function renderChatSidebar() {
  const nav = el("nav");
  if (!nav) return;
  const brand = el("brand"); if (brand) brand.textContent = "Playground";
  const pinned = chatState.chats.filter((c) => c.pinned), unpinned = chatState.chats.filter((c) => !c.pinned);
  const pinnedHtml = pinned.length ? ('<div class="chat-recents-header">Pinned</div><div class="chat-recents-list" id="chat-pinned">' + pinned.map(renderChatItem).join("") + '</div>') : '';
  const groups = { "Today": [], "Yesterday": [], "Previous 7 Days": [], "Previous 30 Days": [], "Older": [] }, order = ["Today", "Yesterday", "Previous 7 Days", "Previous 30 Days", "Older"];
  unpinned.forEach((c) => { const b = getChatTimelineBucket(c.updatedAt); (groups[b] || groups["Older"]).push(c); });

  let recentsHtml = "";
  order.forEach((bucket) => {
    const list = groups[bucket];
    if (!list.length) return;
    const isExp = chatState.timelineExpanded?.[bucket];
    const visible = isExp ? list : list.slice(0, 5);
    const hasMore = list.length > 5;
    recentsHtml += '<div class="chat-timeline-header">' + bucket + '</div><div class="chat-timeline-list">' + visible.map(renderChatItem).join("") + '</div>' +
      (hasMore ? '<button class="chat-timeline-expand chat-expand-btn" data-bucket="' + bucket + '">' + (isExp ? 'Show less' : 'Expand (' + (list.length - 5) + ' more)') + '</button>' : '');
  });

  nav.innerHTML = '<div class="chat-sidebar">' +
    '<button class="chat-new-btn" id="chat-new-btn">' +
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>' +
    '<span>New Chat</span></button>' + pinnedHtml + recentsHtml + '</div>';

  (el("sidebar-back-btn") || el("chat-back-btn"))?.addEventListener("click", () => navigateTo("dashboard"));
  el("chat-new-btn")?.addEventListener("click", () => createNewChat());
  for (const b of nav.querySelectorAll(".chat-timeline-expand")) {
    b.addEventListener("click", () => {
      const bucket = b.dataset.bucket;
      if (!chatState.timelineExpanded) chatState.timelineExpanded = {};
      chatState.timelineExpanded[bucket] = !chatState.timelineExpanded[bucket];
      renderChatSidebar();
    });
  }

  for (const item of nav.querySelectorAll(".chat-item")) {
    const id = item.dataset.chatId;
    item.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (b) {
        e.stopPropagation();
        const act = b.dataset.act;
        if (act === "rename") renameChat(id);
        else if (act === "pin") togglePinChat(id);
        else if (act === "delete") deleteChat(id);
        return;
      }
      selectChat(id);
    });
  }
}

function renderChatHeader() {
  const header = el("chat-header");
  if (!header) return;
  const chat = getActiveChat();
  const title = chat ? chat.title : "Playground Chat";
  const updatedText = chat && chat.updatedAt ? "Updated " + formatTimeAgo(chat.updatedAt) : "Updated Just now";
  const hasMessages = Boolean(chat && chat.messages && chat.messages.length > 0);

  const renameHtml = hasMessages ? '<button class="chat-rename-btn" id="chat-rename-btn" title="Rename chat"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg></button>' : '';

  const controlsHtml = hasMessages ? ('<div class="chat-header-right">' +
    '<div class="chat-search-pill' + (chatState.searchQuery ? ' open' : '') + '" id="chat-search-pill"><svg class="chat-search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg><span class="chat-search-label" id="chat-search-label">Search</span><input class="chat-search-input" id="chat-search-input" placeholder="Search in chat..." value="' + escapeHtml(chatState.searchQuery) + '"></div>' +
    '<div class="popover-wrap chat-export-combobox" id="chat-export-combobox"><button class="chat-export-btn" id="chat-export-btn" type="button" title="Export chat"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path><polyline points="16 6 12 2 8 6"></polyline><line x1="12" y1="2" x2="12" y2="15"></line></svg><span>Export</span></button><div class="popover-menu" id="chat-export-popover" style="right:0;left:auto;min-width:140px"><button class="popover-item" data-export-fmt="markdown">Markdown</button><button class="popover-item" data-export-fmt="html">HTML</button><button class="popover-item" data-export-fmt="pdf">PDF</button></div></div>' +
    '<div class="popover-wrap"><button class="chat-more-btn" id="chat-more-btn" title="Chat controls"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="1"></circle><circle cx="19" cy="12" r="1"></circle><circle cx="5" cy="12" r="1"></circle></svg></button>' +
    '<div class="popover-menu" id="chat-more-popover" style="right:0;left:auto;min-width:140px">' +
    '<button class="popover-item" id="chat-more-pin"><svg width="13" height="13" viewBox="0 0 24 24" fill="' + (chat && chat.pinned ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2"><path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z"/></svg><span>' + (chat && chat.pinned ? 'Unpin Chat' : 'Pin Chat') + '</span></button>' +
    '<button class="popover-item" id="chat-more-delete" style="color:#ef4444"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg><span>Delete Chat</span></button></div></div></div>') : '';

  header.innerHTML = '<div class="chat-header-left">' +
    '<button id="chat-sidebar-toggle-btn" class="chat-header-collapse-btn" aria-label="Toggle sidebar" title="Toggle sidebar">' +
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path fill="currentColor" fill-rule="evenodd" d="M6 3.5h6A1.5 1.5 0 0 1 13.5 5v6a1.5 1.5 0 0 1-1.5 1.5H6zm-1.5 0H4A1.5 1.5 0 0 0 2.5 5v6A1.5 1.5 0 0 0 4 12.5h.5zM1 5a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3z" clip-rule="evenodd"></path></svg></button>' +
    '<div class="chat-header-meta"><div class="chat-title-row"><h2 class="chat-title" id="chat-title">' + escapeHtml(title) + '</h2>' +
    renameHtml + '</div><span class="chat-subtitle">' + escapeHtml(updatedText) + '</span></div></div>' +
    controlsHtml;

  el("chat-sidebar-toggle-btn")?.addEventListener("click", () => {
    if (window.innerWidth <= 768) toggleDrawer();
    else el("sidebar-toggle")?.click();
  });
  el("chat-rename-btn")?.addEventListener("click", () => chat && renameChat(chat.id));

  const searchPill = el("chat-search-pill");
  const searchInp = el("chat-search-input");
  searchPill?.addEventListener("click", (e) => {
    if (e.target !== searchInp) {
      const open = searchPill.classList.toggle("open");
      header.classList.toggle("search-open", open);
      if (open) searchInp?.focus();
    }
  });
  searchInp?.addEventListener("input", (e) => {
    chatState.searchQuery = e.target.value;
    if (typeof highlightChatMatches === "function") highlightChatMatches(chatState.searchQuery);
  });
  searchInp?.addEventListener("blur", () => {
    if (!searchInp.value) { searchPill?.classList.remove("open"); header.classList.remove("search-open"); }
  });

  const exportBtn = el("chat-export-btn");
  const exportPop = el("chat-export-popover");
  exportBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    exportPop?.classList.toggle("open");
  });
  for (const item of header.querySelectorAll("[data-export-fmt]")) {
    item.addEventListener("click", () => {
      exportPop?.classList.remove("open");
      exportChat(item.dataset.exportFmt);
    });
  }

  const moreBtn = el("chat-more-btn");
  const morePop = el("chat-more-popover");
  moreBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    morePop?.classList.toggle("open");
  });
  el("chat-more-pin")?.addEventListener("click", () => {
    morePop?.classList.remove("open");
    if (chat) togglePinChat(chat.id);
  });
  el("chat-more-delete")?.addEventListener("click", () => {
    morePop?.classList.remove("open");
    if (chat) deleteChat(chat.id);
  });
  document.addEventListener("click", (e) => {
    if (morePop && !morePop.contains(e.target) && e.target !== moreBtn) morePop.classList.remove("open");
    if (exportPop && !exportPop.contains(e.target) && e.target !== exportBtn) exportPop.classList.remove("open");
  });
}

function formatTimeAgo(ts) {
  const d = Math.floor((Date.now() - ts) / 1000);
  return d < 60 ? "Just now" : d < 3600 ? Math.floor(d / 60) + "m ago" : d < 86400 ? Math.floor(d / 3600) + "h ago" : Math.floor(d / 86400) + "d ago";
}

function downloadTextFile(name, content) {
  const blob = new Blob([content || ""], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function renderChatMessages() {
  const container = el("chat-messages");
  if (!container) return;
  const chat = getActiveChat();
  const hasMessages = Boolean(chat && chat.messages && chat.messages.length > 0);
  const chatBox = el("chat-container");
  if (chatBox) chatBox.classList.toggle("empty-chat", !hasMessages);
  if (!hasMessages) {
    container.innerHTML = '<div class="chat-empty-state"><div class="chat-empty-title">' + escapeHtml(getRandomGreeting()) + '</div></div>';
    renderChatRecommendations();
    return;
  }
  const recC = el("chat-rec-container");
  if (recC) recC.innerHTML = "";
  let msgs = chat.messages;
  if (chatState.searchQuery) {
    const q = chatState.searchQuery.toLowerCase();
    msgs = msgs.filter((m) => (m.content || "").toLowerCase().includes(q));
  }
  container.innerHTML = msgs.map((m, idx) => {
    const isUser = m.role === "user";
    const attachmentsHtml = (m.attachments && m.attachments.length)
      ? '<div class="chat-attachments-row">' + m.attachments.map(renderAttachmentCard).join("") + '</div>'
      : '';
    const formattedContent = renderMarkdown(m.content);
    const processHtml = !isUser
      ? (m.isLive && m.liveProcessState
          ? (typeof renderLiveProcessHtml === "function" ? renderLiveProcessHtml(m.liveProcessState) : "")
          : (m.processItems?.length && typeof renderProcessAccordionHtml === "function" ? renderProcessAccordionHtml(m.processItems) : ""))
      : "";
    const sources = m.sources || (!isUser ? extractSources(m.content) : []);
    const sourcesHtml = (!isUser && sources.length) ? renderSourcesAccordion(sources, idx) : '';
    const metaStr = (!isUser) ? '<span class="chat-msg-meta">' + escapeHtml(formatMessageTime(m.timestamp, m.durationMs)) + '</span>' : '';

    const userFooterHtml = '<div class="chat-msg-footer">' +
      '<button class="chat-btn-action chat-copy-user-btn" data-copy-text="' + escapeHtml(m.content) + '" title="Copy"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></button>' +
      '<button class="chat-btn-action chat-revert-btn" data-revert-idx="' + idx + '" title="Revert to this message"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11"/></svg></button></div>';

    const aiCopyHtml = '<div class="chat-msg-actions">' +
      '<div class="popover-wrap">' +
      '<button class="chat-btn-action chat-copy-ai-btn" data-menu-id="copy-menu-' + idx + '" title="Copy response"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></button>' +
      '<div class="popover-menu chat-copy-menu" id="copy-menu-' + idx + '" style="bottom:100%;top:auto;min-width:140px">' +
      '<button class="popover-item" data-copy-raw="' + escapeHtml(stripMarkdown(m.content)) + '">Copy Raw (TXT)</button>' +
      '<button class="popover-item" data-copy-md="' + escapeHtml(m.content) + '">Copy Markdown</button>' +
      '</div></div>' + metaStr + '</div>';

    return '<div class="chat-msg ' + m.role + '" id="msg-' + idx + '">' +
      attachmentsHtml +
      '<div class="chat-bubble">' + (isUser ? formattedContent : ('<div class="chat-process-wrap">' + processHtml + '</div><div class="chat-msg-body">' + formattedContent + '</div>')) + '</div>' +
      (isUser ? userFooterHtml : (!m.isLive ? (aiCopyHtml + sourcesHtml) : "")) +
      '</div>';
  }).join("");

  bindChatMessagesEvents(container);
  const scrollArea = el("chat-scroll-area") || container;
  if (chatState.isScrolledToBottom !== false) scrollArea.scrollTop = scrollArea.scrollHeight;
  if (typeof renderMessageJumpTicks === "function") renderMessageJumpTicks();
}

function bindChatMessagesEvents(container) {
  for (const b of container.querySelectorAll("[data-copy-text]")) b.addEventListener("click", () => copyToClipboard(b.dataset.copyText, "message"));
  for (const b of container.querySelectorAll(".chat-copy-ai-btn")) b.addEventListener("click", (e) => { e.stopPropagation(); el(b.dataset.menuId)?.classList.toggle("open"); });
  for (const it of container.querySelectorAll("[data-copy-raw]")) it.addEventListener("click", () => { it.closest(".popover-menu")?.classList.remove("open"); copyToClipboard(it.dataset.copyRaw, "raw text"); });
  for (const it of container.querySelectorAll("[data-copy-md]")) it.addEventListener("click", () => { it.closest(".popover-menu")?.classList.remove("open"); copyToClipboard(it.dataset.copyMd, "markdown"); });
  for (const b of container.querySelectorAll(".chat-code-copy-btn")) b.addEventListener("click", (e) => { e.stopPropagation(); const c = b.closest(".chat-code-block")?.querySelector("code")?.innerText; if (c) copyToClipboard(c, "code"); });
  for (const b of container.querySelectorAll(".chat-code-dl-btn")) b.addEventListener("click", (e) => { e.stopPropagation(); const blk = b.closest(".chat-code-block"), c = blk?.querySelector("code")?.innerText || "", l = (blk?.querySelector(".chat-code-header span")?.innerText || "txt").toLowerCase(); downloadTextFile("snippet." + (l === "code" ? "txt" : l), c); });
  for (const b of container.querySelectorAll(".chat-chart-copy-btn")) b.addEventListener("click", (e) => { e.stopPropagation(); const t = b.closest(".chat-flowchart-card")?.querySelector(".chat-flowchart-body")?.innerText; if (t) copyToClipboard(t, "flowchart"); });
  for (const b of container.querySelectorAll(".chat-chart-dl-btn")) b.addEventListener("click", (e) => { e.stopPropagation(); const t = b.closest(".chat-flowchart-card")?.querySelector(".chat-flowchart-body")?.innerText; if (t) downloadTextFile("flowchart.txt", t); });
  if (typeof bindChatProcessEvents === "function") bindChatProcessEvents(container);
  for (const tg of container.querySelectorAll(".chat-thoughts-toggle")) tg.addEventListener("click", () => { tg.classList.toggle("open"); tg.nextElementSibling?.classList.toggle("open"); });
  for (const b of container.querySelectorAll("[data-revert-idx]")) b.addEventListener("click", () => {
    const idx = Number(b.dataset.revertIdx);
    showModal({
      title: "Revert to message",
      bodyHtml: '<p style="color:var(--muted)">Are you sure you want to revert to this message? Subsequent messages will be removed.</p>',
      confirmText: "Revert",
      onConfirm: () => revertToMessage(chatState.activeId, idx),
    });
  });
  for (const tg of container.querySelectorAll("[data-toggle-sources]")) tg.addEventListener("click", () => {
    const box = el(tg.dataset.toggleSources);
    if (box) { const isClosed = box.style.display === "none"; box.style.display = isClosed ? "flex" : "none"; tg.classList.toggle("open", isClosed); }
  });
  for (const cd of container.querySelectorAll("[data-preview-att]")) cd.addEventListener("click", () => {
    try {
      const att = JSON.parse(cd.dataset.previewAtt);
      if (typeof isSupportedPreviewFile === "function" && isSupportedPreviewFile(att)) openFilePreview(att);
      else openLightbox(att);
    } catch {}
  });
  for (const sp of container.querySelectorAll(".chat-source-pill")) {
    const h = sp.getAttribute("href") || "";
    if (!h.startsWith("http") && h !== "#") {
      sp.addEventListener("click", (e) => {
        e.preventDefault();
        if (typeof openFilePreview === "function") openFilePreview({ name: sp.textContent.trim(), content: "# " + sp.textContent.trim() + "\\n\\nSource reference: " + h });
      });
    }
  }
  if (typeof setupLinkPreviewEvents === "function") setupLinkPreviewEvents(container);
}
`;

// src/webui/script-chat-search.ts
var WEBUI_CHAT_SEARCH = `
let chatSearchState = { query: "", matches: [], activeIdx: -1 };
let chatLightboxZoom = 1;

function clearChatHighlights() {
  document.querySelectorAll(".chat-search-match").forEach((m) => {
    const parent = m.parentNode;
    if (parent) {
      parent.replaceChild(document.createTextNode(m.textContent || ""), m);
      parent.normalize();
    }
  });
  el("chat-search-bar")?.remove();
  chatSearchState = { query: "", matches: [], activeIdx: -1 };
}

function highlightChatMatches(query) {
  clearChatHighlights();
  const q = (query || "").trim();
  if (!q) return;

  const msgs = document.querySelectorAll(".chat-bubble, .chat-user-text");
  const regex = new RegExp("(" + escapeRegex(q) + ")", "gi");
  const matches = [];

  msgs.forEach((msg) => {
    const walker = document.createTreeWalker(msg, NodeFilter.SHOW_TEXT, null, false);
    const textNodes = [];
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && node.nodeValue.trim()) textNodes.push(node);
    }
    textNodes.forEach((tn) => {
      if (!regex.test(tn.nodeValue || "")) return;
      regex.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let lastIdx = 0;
      let m;
      const text = tn.nodeValue || "";
      while ((m = regex.exec(text)) !== null) {
        if (m.index > lastIdx) {
          frag.appendChild(document.createTextNode(text.slice(lastIdx, m.index)));
        }
        const mark = document.createElement("mark");
        mark.className = "chat-search-match";
        mark.textContent = m[0];
        frag.appendChild(mark);
        matches.push(mark);
        lastIdx = regex.lastIndex;
      }
      if (lastIdx < text.length) {
        frag.appendChild(document.createTextNode(text.slice(lastIdx)));
      }
      tn.parentNode?.replaceChild(frag, tn);
    });
  });

  chatSearchState.query = q;
  chatSearchState.matches = matches;
  chatSearchState.activeIdx = matches.length > 0 ? 0 : -1;

  if (matches.length > 0) {
    renderFloatingSearchBar(matches.length, 0);
    goToSearchMatch(0);
  } else {
    renderFloatingSearchBar(0, -1);
  }
}

function renderFloatingSearchBar(total, activeIdx) {
  let bar = el("chat-search-bar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "chat-search-bar";
    bar.className = "chat-search-floating-bar";
    el("chat-container")?.appendChild(bar);
  }
  const displayIdx = total > 0 ? (activeIdx + 1) : 0;
  bar.innerHTML = '<span>' + displayIdx + ' of ' + total + '</span>' +
    '<button class="chat-search-nav-btn" id="chat-search-prev" title="Previous match" ' + (total < 2 ? 'disabled' : '') + '>' +
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"/></svg></button>' +
    '<button class="chat-search-nav-btn" id="chat-search-next" title="Next match" ' + (total < 2 ? 'disabled' : '') + '>' +
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg></button>' +
    '<button class="chat-search-nav-btn" id="chat-search-close" title="Close">' +
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>';

  bar.querySelector("#chat-search-prev")?.addEventListener("click", () => {
    if (chatSearchState.matches.length < 1) return;
    const next = (chatSearchState.activeIdx - 1 + chatSearchState.matches.length) % chatSearchState.matches.length;
    goToSearchMatch(next);
  });
  bar.querySelector("#chat-search-next")?.addEventListener("click", () => {
    if (chatSearchState.matches.length < 1) return;
    const next = (chatSearchState.activeIdx + 1) % chatSearchState.matches.length;
    goToSearchMatch(next);
  });
  bar.querySelector("#chat-search-close")?.addEventListener("click", () => {
    clearChatHighlights();
    const searchInp = el("chat-search-input");
    if (searchInp) searchInp.value = "";
  });
}

function goToSearchMatch(idx) {
  chatSearchState.matches.forEach((m) => m.classList.remove("chat-search-match-active"));
  if (idx < 0 || idx >= chatSearchState.matches.length) return;
  chatSearchState.activeIdx = idx;
  const target = chatSearchState.matches[idx];
  target.classList.add("chat-search-match-active");
  target.scrollIntoView({ behavior: "smooth", block: "center" });

  const label = el("chat-search-bar")?.querySelector("span");
  if (label) label.textContent = (idx + 1) + " of " + chatSearchState.matches.length;
}

function escapeRegex(str) {
  return str.replace(/[-\\/\\\\^$*+?.()|[\\]{}]/g, "\\\\$&");
}

function renderMessageJumpTicks() {
  document.querySelector(".chat-jump-track")?.remove();
  const chat = getActiveChat();
  if (!chat || !chat.messages || chat.messages.length < 2) return;

  const scrollWrap = el("chat-scroll-area");
  if (!scrollWrap) return;

  const userMsgs = chat.messages
    .map((m, idx) => ({ ...m, globalIdx: idx }))
    .filter((m) => m.role === "user");

  if (userMsgs.length <= 1) return;

  const track = document.createElement("div");
  track.className = "chat-jump-track";

  userMsgs.forEach((m, i) => {
    const tick = document.createElement("div");
    tick.className = "chat-jump-tick" + (i === 0 ? " active" : "");
    tick.dataset.msgIdx = String(m.globalIdx);

    const tooltip = document.createElement("div");
    tooltip.className = "chat-jump-tooltip";
    const textPreview = (m.content || "").replace(/<[^>]+>/g, "").trim().slice(0, 60) || "Message";
    const timeStr = formatMessageTime(m.timestamp);
    tooltip.innerHTML = '<div class="chat-jump-tooltip-title">' + escapeHtml(textPreview) + '</div><span class="chat-jump-tooltip-time">' + escapeHtml(timeStr) + '</span>';
    tick.appendChild(tooltip);

    tick.addEventListener("click", () => {
      const targetMsg = document.querySelectorAll(".chat-msg")[m.globalIdx];
      if (targetMsg) {
        targetMsg.scrollIntoView({ behavior: "smooth", block: "start" });
        track.querySelectorAll(".chat-jump-tick").forEach((t) => t.classList.remove("active"));
        tick.classList.add("active");
      }
    });

    track.appendChild(tick);
  });

  scrollWrap.parentElement?.appendChild(track);
  setupChatScrollMonitor(scrollWrap, track, userMsgs);
}

function setupChatScrollMonitor(scrollWrap, track, userMsgs) {
  let scrollDownBtn = el("chat-scroll-down-btn");
  if (!scrollDownBtn) {
    scrollDownBtn = document.createElement("button");
    scrollDownBtn.id = "chat-scroll-down-btn";
    scrollDownBtn.className = "chat-scroll-down-btn";
    scrollDownBtn.type = "button";
    scrollDownBtn.title = "Scroll to bottom";
    scrollDownBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19 12 12 19 5 12"></polyline></svg>';
    scrollDownBtn.addEventListener("click", () => {
      scrollWrap.scrollTo({ top: scrollWrap.scrollHeight, behavior: "smooth" });
      scrollDownBtn.classList.remove("visible");
    });
    const composerWrap = document.querySelector(".chat-composer-wrap") || el("chat-container");
    composerWrap?.appendChild(scrollDownBtn);
  }

  let lastScrollTop = scrollWrap.scrollTop;
  scrollWrap.onscroll = () => {
    const st = scrollWrap.scrollTop;
    const rem = scrollWrap.scrollHeight - st - scrollWrap.clientHeight;
    if (st > lastScrollTop && rem > 60) {
      scrollDownBtn.classList.add("visible");
    } else if (rem <= 40) {
      scrollDownBtn.classList.remove("visible");
    }
    lastScrollTop = Math.max(0, st);

    if (track && userMsgs && userMsgs.length > 1) {
      let bestTick = null;
      let minDiff = Infinity;
      const viewCenter = st + scrollWrap.clientHeight * 0.35;
      const msgEls = document.querySelectorAll(".chat-msg");
      userMsgs.forEach((um) => {
        const elMsg = msgEls[um.globalIdx];
        if (elMsg) {
          const diff = Math.abs(elMsg.offsetTop - viewCenter);
          if (diff < minDiff) { minDiff = diff; bestTick = um.globalIdx; }
        }
      });
      if (bestTick !== null) {
        track.querySelectorAll(".chat-jump-tick").forEach((t) => {
          t.classList.toggle("active", t.dataset.msgIdx === String(bestTick));
        });
      }
    }
  };
}

function setupLightboxZoom(imgEl, container) {
  chatLightboxZoom = 1;
  const zoomBar = document.createElement("div");
  zoomBar.className = "chat-lightbox-zoom-bar";
  zoomBar.innerHTML = '<button class="chat-lightbox-zoom-btn" id="zoom-out" title="Zoom out">\u2212</button>' +
    '<button class="chat-lightbox-zoom-btn" id="zoom-reset" title="Reset zoom">100%</button>' +
    '<button class="chat-lightbox-zoom-btn" id="zoom-in" title="Zoom in">+</button>';

  const applyZoom = (z) => {
    chatLightboxZoom = Math.max(0.5, Math.min(3, z));
    imgEl.style.transform = "scale(" + chatLightboxZoom + ")";
    const resetBtn = zoomBar.querySelector("#zoom-reset");
    if (resetBtn) resetBtn.textContent = Math.round(chatLightboxZoom * 100) + "%";
  };

  zoomBar.querySelector("#zoom-out")?.addEventListener("click", (e) => { e.stopPropagation(); applyZoom(chatLightboxZoom - 0.25); });
  zoomBar.querySelector("#zoom-reset")?.addEventListener("click", (e) => { e.stopPropagation(); applyZoom(1); });
  zoomBar.querySelector("#zoom-in")?.addEventListener("click", (e) => { e.stopPropagation(); applyZoom(chatLightboxZoom + 0.25); });

  container.appendChild(zoomBar);
}

function getFaviconUrl(url, title) {
  let domain = "";
  if (url && url.startsWith("http")) {
    try { domain = new URL(url).hostname.replace(/^www\\./, ""); } catch {}
  }
  if (!domain && title && /^[a-z0-9.-]+\\.[a-z]{2,}/i.test(title)) {
    domain = title.split("/")[0].trim();
  }
  return domain ? "https://www.google.com/s2/favicons?domain=" + encodeURIComponent(domain) + "&sz=32" : "";
}

function renderSourcesAccordion(sources, msgIdx) {
  const globeSvg = '<svg class="chat-source-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>';
  const fileSvg = '<svg class="chat-source-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>';
  return '<div class="chat-sources">' +
    '<button class="chat-sources-toggle" data-toggle-sources="sources-box-' + msgIdx + '">' +
    '<span>' + sources.length + ' sources</span>' +
    '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>' +
    '</button>' +
    '<div class="chat-sources-pills" id="sources-box-' + msgIdx + '" style="display:none">' +
    sources.map((s) => {
      const fav = getFaviconUrl(s.url, s.title);
      const isFile = !s.url || !s.url.startsWith("http");
      const icon = fav
        ? '<img class="chat-source-favicon" src="' + escapeHtml(fav) + '" alt="" onerror="this.remove()">'
        : (isFile ? fileSvg : globeSvg);
      return '<a class="chat-source-pill" href="' + escapeHtml(s.url || '#') + '" target="_blank" rel="noopener">' +
        icon + '<span>' + escapeHtml(s.title) + '</span></a>';
    }).join("") +
    '</div></div>';
}
`;

// src/webui/script-chat-input.ts
var WEBUI_CHAT_INPUT = `
function getMarkdownFromEditable(node) {
  if (!node) return "";
  let res = "";
  function walk(n) {
    if (n.nodeType === 3) res += n.nodeValue;
    else if (n.nodeType === 1) {
      const tag = n.tagName.toLowerCase();
      if (tag === "br") { res += "\\n"; return; }
      const wrap = (tag === "strong" || tag === "b") ? "**" : (tag === "em" || tag === "i") ? "*" : tag === "u" ? "__" : (tag === "s" || tag === "strike") ? "~~" : (tag === "code" || n.classList.contains("chat-inline-code")) ? "\`" : "";
      if (wrap) { res += wrap; n.childNodes.forEach(walk); res += wrap; return; }
      if (tag === "a") { res += "["; n.childNodes.forEach(walk); res += "](" + (n.getAttribute("href") || "") + ")"; return; }
      if (tag === "div" || tag === "p") { if (res.length && !res.endsWith("\\n")) res += "\\n"; }
      n.childNodes.forEach(walk);
    }
  }
  node.childNodes.forEach(walk);
  return res.replace(/\\u200B/g, "");
}

function updateChatInputEmptyState(ta) {
  if (!ta) return;
  const raw = (ta.innerText || ta.textContent || "").replace(/[\\u200B\\r\\n\\t ]/g, "");
  const hasMedia = Boolean(ta.querySelector("img, video, audio"));
  ta.classList.toggle("is-empty", !raw && !hasMedia);
}

function setMarkdownToEditable(node, md) {
  if (!node) return;
  if (!md) { node.innerHTML = ""; updateChatInputEmptyState(node); return; }
  node.innerHTML = escapeHtml(md)
    .replace(/\`([^\`\\n]+)\`/g, '<code class="chat-inline-code">$1</code>')
    .replace(/\\*\\*([^\\*\\n]+)\\*\\*/g, '<strong>$1</strong>')
    .replace(/(?<!\\*)\\*([^\\*\\n]+)\\*(?!\\*)/g, '<em>$1</em>')
    .replace(/__([^\\_\\n]+)__/g, '<u>$1</u>')
    .replace(/~~([^~\\n]+)~~/g, '<s>$1</s>')
    .replace(/\\n/g, '<br>');
  updateChatInputEmptyState(node);
}

function handleInlineMarkdownFormatting(ta) {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount || !sel.isCollapsed) return;
  const range = sel.getRangeAt(0), textNode = range.startContainer;
  if (textNode.nodeType !== 3) return;
  const text = textNode.nodeValue || "", pos = range.startOffset, before = text.slice(0, pos);
  const patterns = [
    { re: /\`([^\`\\n]+)\`$/, tag: "code", cls: "chat-inline-code" },
    { re: /\\*\\*([^\\*\\n]+)\\*\\*$/, tag: "strong" },
    { re: /(?<!\\*)\\*([^\\*\\n]+)\\*$/, tag: "em" },
    { re: /__([^\\_\\n]+)__$/, tag: "u" },
    { re: /~~([^~\\n]+)~~$/, tag: "s" },
  ];
  for (const { re, tag, cls } of patterns) {
    const m = before.match(re);
    if (m) {
      const start = pos - m[0].length, elem = document.createElement(tag);
      if (cls) elem.className = cls;
      if (isLink) { elem.className = "chat-md-link"; elem.href = m[2]; elem.target = "_blank"; elem.rel = "noopener"; }
      elem.textContent = m[1];
      textNode.nodeValue = text.slice(0, start);
      const rest = document.createTextNode("\\u200B" + text.slice(pos));
      textNode.parentNode.insertBefore(elem, textNode.nextSibling);
      elem.parentNode.insertBefore(rest, elem.nextSibling);
      const r = document.createRange(); r.setStart(rest, 1); r.collapse(true);
      sel.removeAllRanges(); sel.addRange(r);
      return;
    }
  }
}

function updateLiveMarkdown(val) {}

function setupMarkdownContextMenu(ta) {
  let menu = el("chat-md-context-menu");
  if (!menu) {
    menu = document.createElement("div");
    menu.id = "chat-md-context-menu";
    menu.className = "chat-md-context-menu";
    const formats = [
      ["Bold", "**", "**", "**"], ["Italic", "*", "*", "*"], ["Underline", "__", "__", "__"],
      ["Strikethrough", "~~", "~~", "~~"], ["Inline Code", "\\\`", "\\\`", "\\\`"], ["Code Block", "\\\`\\\`\\\`\\n", "\\n\\\`\\\`\\\`", "\\\`\\\`\\\`"],
      ["Blockquote", "> ", "", ">"], ["Heading", "# ", "", "#"], ["Task List", "- [ ] ", "", "[ ]"], ["Hyperlink", "[", "](https://)", "[]()"],
      ["Clear Formatting", "clear", "", "Tx"]
    ];
    menu.innerHTML = formats.map(([label, pre, post, sc]) =>
      '<button class="chat-md-menu-item" type="button" data-fmt-pre="' + escapeHtml(pre) + '" data-fmt-post="' + escapeHtml(post) + '">' +
      '<span>' + label + '</span><kbd>' + sc + '</kbd></button>'
    ).join("");
    document.body.appendChild(menu);
    for (const b of menu.querySelectorAll(".chat-md-menu-item")) {
      b.addEventListener("click", () => { applyMarkdownFormat(ta, b.dataset.fmtPre, b.dataset.fmtPost); menu.classList.remove("show"); });
    }
    document.addEventListener("click", (e) => { if (!menu.contains(e.target)) menu.classList.remove("show"); });
  }
  ta.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    menu.style.left = Math.min(e.clientX, window.innerWidth - 185) + "px";
    menu.style.top = Math.min(e.clientY, window.innerHeight - 420) + "px";
    menu.classList.add("show");
  });
}

function applyMarkdownFormat(ta, pre, post) {
  if (!ta) return;
  const sel = window.getSelection();
  if (pre === "clear") {
    document.execCommand("removeFormat");
    document.execCommand("unlink");
    if (sel && sel.rangeCount) {
      const range = sel.getRangeAt(0);
      if (!range.collapsed) {
        const text = range.toString();
        if (text) {
          const tn = document.createTextNode(text);
          range.deleteContents();
          range.insertNode(tn);
          const r = document.createRange();
          r.selectNodeContents(tn);
          sel.removeAllRanges();
          sel.addRange(r);
        }
      } else {
        const node = range.startContainer;
        const parent = node.nodeType === 3 ? node.parentNode : node;
        if (parent && parent !== ta && (parent.tagName === "A" || parent.tagName === "CODE" || parent.tagName === "STRONG" || parent.tagName === "EM" || parent.tagName === "U" || parent.tagName === "S")) {
          const tn = document.createTextNode(parent.textContent || "");
          parent.parentNode.replaceChild(tn, parent);
        }
      }
    }
  } else if (pre === "**") document.execCommand("bold");
  else if (pre === "*") document.execCommand("italic");
  else if (pre === "__") document.execCommand("underline");
  else if (pre === "~~") document.execCommand("strikeThrough");
  else if (pre === "\\\`") {
    if (sel && sel.rangeCount) {
      const range = sel.getRangeAt(0), code = document.createElement("code");
      code.className = "chat-inline-code";
      code.textContent = sel.toString() || "code";
      range.deleteContents(); range.insertNode(code);
    }
  } else if (pre === "[") {
    let savedRange = null;
    if (sel && sel.rangeCount) savedRange = sel.getRangeAt(0).cloneRange();
    const selText = savedRange ? savedRange.toString() : "";
    showModal({
      title: "Insert Hyperlink",
      bodyHtml: '<div class="field"><label>Link Text</label><input id="modal-link-text" value="' + escapeHtml(selText) + '"></div>' +
        '<div class="field"><label>URL</label><input id="modal-link-url" value="https://" placeholder="https://example.com"></div>',
      confirmText: "Insert",
      onConfirm: () => {
        const urlInp = el("modal-link-url"), textInp = el("modal-link-text");
        const linkUrl = urlInp ? urlInp.value.trim() : "";
        const linkText = (textInp ? textInp.value.trim() : "") || linkUrl;
        if (!linkUrl || linkUrl === "https://" || linkUrl === "http://") return false;
        ta.focus();
        if (savedRange) { sel.removeAllRanges(); sel.addRange(savedRange); }
        if (selText && linkText === selText) {
          document.execCommand("createLink", false, linkUrl);
          ta.querySelectorAll("a[href='" + linkUrl + "']").forEach((a) => { a.className = "chat-md-link"; a.target = "_blank"; a.rel = "noopener"; });
        } else {
          const a = document.createElement("a");
          a.className = "chat-md-link";
          a.href = linkUrl; a.textContent = linkText; a.target = "_blank"; a.rel = "noopener";
          if (savedRange) {
            savedRange.deleteContents(); savedRange.insertNode(a);
            const r = document.createRange(); r.setStartAfter(a); r.collapse(true);
            sel.removeAllRanges(); sel.addRange(r);
          } else { ta.appendChild(a); }
        }
        autoResizeTextarea(ta);
      }
    });
    if (selText) {
      setTimeout(() => {
        const urlInp = el("modal-link-url");
        if (urlInp) { urlInp.focus(); urlInp.setSelectionRange(urlInp.value.length, urlInp.value.length); }
      }, 40);
    }
    return;
  } else {
    document.execCommand("insertText", false, (pre || "") + (sel ? sel.toString() : "") + (post || ""));
  }
  autoResizeTextarea(ta); ta.focus();
}

function initChatInput(ta) {
  if (!ta || ta._setupDone) return;
  ta._setupDone = true;
  Object.defineProperty(ta, "value", {
    get() { return getMarkdownFromEditable(ta); },
    set(v) { setMarkdownToEditable(ta, v); }
  });
  updateChatInputEmptyState(ta);
  ta.addEventListener("input", () => { handleInlineMarkdownFormatting(ta); autoResizeTextarea(ta); updateChatInputEmptyState(ta); });
  ta.addEventListener("focus", () => updateChatInputEmptyState(ta));
  ta.addEventListener("blur", () => { updateChatInputEmptyState(ta); if (ta.classList.contains("is-empty")) ta.innerHTML = ""; });
  ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChatMessage(); } });
  ta.addEventListener("paste", (e) => {
    const items = (e.clipboardData || e.originalEvent?.clipboardData)?.items || [];
    for (const item of items) { if (item.kind === "file") { const f = item.getAsFile(); if (f) handleFilesUpload([f]); } }
    setTimeout(() => updateChatInputEmptyState(ta), 0);
  });
  setupMarkdownContextMenu(ta);
}
`;

// src/webui/script-chat-composer.ts
var WEBUI_CHAT_COMPOSER = `
let chatSelectedModel = "GPT-5.4", chatAvailableModels = [], chatModelsData = {}, chatSelectedEffort = "Medium", chatModelEfforts = {}, chatAbortController = null, chatIsGenerating = false;

function updateChatSendBtn() {
  const btn = el("chat-send-btn"); if (!btn) return;
  const ta = el("chat-textarea");
  const hasContent = Boolean((ta && ta.value.trim().length > 0) || (chatState.mediaStaging && chatState.mediaStaging.length > 0));
  if (chatIsGenerating && !hasContent) {
    btn.disabled = false; btn.title = "Stop generating"; btn.classList.add("chat-stop-btn");
    btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
  } else {
    btn.classList.remove("chat-stop-btn"); btn.title = "Send message"; btn.disabled = !hasContent && !chatIsGenerating;
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>';
  }
}

function stopChatGeneration() {
  if (chatAbortController) { chatAbortController.abort(); chatAbortController = null; }
  chatIsGenerating = false; updateChatSendBtn();
}

function persistCurrentDraft() {
  if (typeof saveChatDraft === "function") saveChatDraft(chatState.activeId || "draft", el("chat-textarea")?.value || "", chatState.mediaStaging);
}

function handleChatSendBtnClick() {
  const ta = el("chat-textarea");
  const hasContent = Boolean((ta && ta.value.trim().length > 0) || (chatState.mediaStaging && chatState.mediaStaging.length > 0));
  if (chatIsGenerating && !hasContent) stopChatGeneration(); else sendChatMessage();
}

async function loadChatPlayground() {
  initChatStorage();
  const ctx = getRouterContext();
  chatState.activeId = (ctx.subId && chatState.chats.some((c) => c.id === ctx.subId)) ? ctx.subId : "draft";
  const draft = (typeof loadChatDraft === "function") ? loadChatDraft(chatState.activeId) : { text: "", staging: [] };
  chatState.mediaStaging = draft.staging ? [...draft.staging] : [];
  document.body.classList.add("chat-mode");
  const brand = el("brand"); if (brand) brand.textContent = "Playground";
  renderChatSidebar(); renderChatContent(); fetchChatModels();
  if (typeof syncChatPreviewForActiveChat === "function") syncChatPreviewForActiveChat(chatState.activeId);
}

function renderChatContent() {
  const content = el("content"); if (!content) return;
  const chat = getActiveChat();
  const hasMsgs = Boolean(chat && chat.messages && chat.messages.length > 0);
  content.innerHTML = '<div class="chat-workspace' + (chatPreviewState?.isOpen ? ' has-preview' : '') + '" id="chat-workspace">' +
    '<div class="chat-container' + (hasMsgs ? '' : ' empty-chat') + '" id="chat-container">' +
    '<header class="chat-header" id="chat-header"></header>' +
    '<div class="chat-scroll-area" id="chat-scroll-area"><div class="chat-messages" id="chat-messages"></div></div>' +
    '<div class="chat-composer-wrap"><div class="chat-composer-box" id="chat-composer-box">' +
    '<div class="chat-drop-overlay" id="chat-drop-overlay"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg><span>Drop files or media here</span></div>' +
    '<div class="chat-media-staging" id="chat-media-staging" style="display:none"></div>' +
    '<div class="chat-input-wrap" id="chat-input-wrap"><div class="chat-input-backdrop" id="chat-input-backdrop" aria-hidden="true" style="display:none"></div>' +
    '<div class="chat-textarea is-empty" id="chat-textarea" contenteditable="true" role="textbox" aria-multiline="true" data-placeholder="' + (hasMsgs ? 'Ask a follow-up, paste code, or drop files...' : 'Ask anything, paste code, or drop files...') + '"></div></div>' +
    '<div class="chat-composer-bottom"><div class="chat-composer-left">' +
    '<input type="file" id="chat-file-input" multiple style="display:none">' +
    '<button class="chat-upload-btn" id="chat-upload-btn" type="button" title="Attach media or files"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg></button>' +
    '<div class="popover-wrap" id="chat-model-wrap"><button class="pill-btn chat-model-combobox" id="chat-model-combobox" type="button">' +
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>' +
    '<span id="chat-model-selected">' + escapeHtml(chatSelectedModel) + '</span>' +
    '<span class="chat-model-selected-effort" id="chat-model-selected-effort"' + (chatSelectedEffort ? '' : ' style="display:none"') + '>' + escapeHtml(chatSelectedEffort || "") + '</span>' +
    '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg></button>' +
    '<div class="chat-model-popover" id="chat-model-popover"><div class="chat-model-search-wrap"><input class="chat-model-search" id="chat-model-search" placeholder="Search models..."></div>' +
    '<div class="chat-model-list" id="chat-model-list"></div></div>' +
    '<div class="chat-effort-flyout" id="chat-effort-flyout" style="display:none"></div></div></div>' +
    '<button class="chat-send-btn" id="chat-send-btn" type="button" title="Send message"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg></button>' +
    '</div></div><div id="chat-rec-container"></div></div></div>' +
    (typeof renderChatPreviewPanelHtml === "function" ? renderChatPreviewPanelHtml() : "") + '</div>';
  renderChatHeader(); renderChatMessages(); setupComposerEvents();
  if (typeof initChatPreview === "function") initChatPreview();
  if (chatPreviewState?.isOpen) { renderFilePreviewHeader(); renderFilePreviewBody(); }
  const ta = el("chat-textarea");
  if (ta) {
    const d = (typeof loadChatDraft === "function") ? loadChatDraft(chatState.activeId || "draft") : null;
    if (d && d.text && !ta.value) ta.value = d.text;
    autoResizeTextarea(ta);
  }
  updateChatSendBtn();
}

async function fetchChatModels() {
  try {
    const data = await api("/api/debug/models");
    if (data?.models?.length) {
      chatModelsData = {};
      chatAvailableModels = data.models.map((m) => {
        const id = m.model || m.id;
        if (id) chatModelsData[id] = m;
        return id;
      }).filter(Boolean);
      if (!chatAvailableModels.includes(chatSelectedModel)) {
        chatSelectedModel = chatAvailableModels[0];
        const span = el("chat-model-selected"); if (span) span.textContent = chatSelectedModel;
      }
    }
  } catch {}
  if (!chatAvailableModels.length) chatAvailableModels = ["GPT-5.4", "Claude 3.7 Sonnet", "Gemini 2.5 Flash", "DeepSeek-V3", "O3-Mini"];
  chatSelectedEffort = getActiveEffortForModel(chatSelectedModel);
  updateModelComboboxDisplay();
  renderModelList();
}

function updateModelComboboxDisplay() {
  const span = el("chat-model-selected"); if (span) span.textContent = chatSelectedModel;
  const eff = el("chat-model-selected-effort");
  if (eff) { eff.textContent = chatSelectedEffort || ""; eff.style.display = chatSelectedEffort ? "inline" : "none"; }
}

function getModelEfforts(mId) {
  const m = chatModelsData[mId] || {};
  const isR = Boolean(m.metadata?.reasoning || m.reasoning || m.supports_reasoning || m.capabilities?.reasoning?.supported || (m.reasoning_efforts && m.reasoning_efforts.length));
  if (!isR) return null;
  const raw = (m.reasoning_efforts && m.reasoning_efforts.length) ? m.reasoning_efforts : ["minimal", "low", "medium", "high", "xhigh", "max"];
  return raw.map((s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : "");
}

function getActiveEffortForModel(mId) {
  const ef = getModelEfforts(mId); if (!ef || !ef.length) return "";
  return (chatModelEfforts[mId] && ef.includes(chatModelEfforts[mId])) ? chatModelEfforts[mId] : (ef.includes("Medium") ? "Medium" : ef[0]);
}

function hideFlyout() {
  const f = el("chat-effort-flyout"); if (f) { f.style.display = "none"; f.innerHTML = ""; }
  for (const b of document.querySelectorAll(".chat-model-item.hovered")) b.classList.remove("hovered");
}

function showFlyout(mId, btn) {
  const flyout = el("chat-effort-flyout"), pop = el("chat-model-popover"), wrap = el("chat-model-wrap");
  if (!flyout || !pop || !wrap) return;
  const efforts = getModelEfforts(mId); if (!efforts) { hideFlyout(); return; }
  for (const b of document.querySelectorAll(".chat-model-item.hovered")) b.classList.remove("hovered");
  btn.classList.add("hovered");
  const curEffort = getActiveEffortForModel(mId);
  flyout.innerHTML = efforts.map((ef) => '<button class="chat-effort-subitem' + (ef === curEffort ? ' selected' : '') + '" data-sub-effort="' + escapeHtml(ef) + '"><span>' + escapeHtml(ef) + '</span>' + (ef === curEffort ? '<span class="check">\u2713</span>' : '') + '</button>').join("");
  const popR = pop.getBoundingClientRect(), itemR = btn.getBoundingClientRect(), wrapR = wrap.getBoundingClientRect();
  flyout.style.left = (popR.right - wrapR.left + 6) + "px"; flyout.style.top = (itemR.top - wrapR.top - 4) + "px"; flyout.style.display = "flex";
  for (const sb of flyout.querySelectorAll("[data-sub-effort]")) {
    sb.addEventListener("click", (e) => { e.stopPropagation(); selectChatModel(mId, sb.dataset.subEffort); });
  }
}

function selectChatModel(mId, effort) {
  chatSelectedModel = mId; const efforts = getModelEfforts(mId);
  chatSelectedEffort = efforts ? (chatModelEfforts[mId] = effort || getActiveEffortForModel(mId)) : "";
  updateModelComboboxDisplay();
  hideFlyout(); el("chat-model-popover")?.classList.remove("open"); renderModelList();
}

function renderModelList(filter) {
  const listEl = el("chat-model-list"); if (!listEl) return;
  const q = (filter || "").toLowerCase();
  const filtered = chatAvailableModels.filter((m) => m.toLowerCase().includes(q));
  if (!filtered.length) { listEl.innerHTML = '<div class="empty-state-text" style="padding:12px;font-size:12px">No models match</div>'; return; }
  listEl.innerHTML = filtered.map((m) => {
    const efforts = getModelEfforts(m), isSel = m === chatSelectedModel;
    if (efforts) {
      return '<button class="chat-model-item' + (isSel ? ' selected' : '') + '" data-set-model="' + escapeHtml(m) + '" data-has-effort="true">' +
        '<span class="chat-model-item-name">' + escapeHtml(m) + '</span>' +
        '<span class="chat-model-item-effort">' + escapeHtml(getActiveEffortForModel(m)) + '</span>' +
        '<svg class="chat-model-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg></button>';
    }
    return '<button class="chat-model-item' + (isSel ? ' selected' : '') + '" data-set-model="' + escapeHtml(m) + '">' +
      '<span class="chat-model-item-name">' + escapeHtml(m) + '</span>' + (isSel ? '<span style="color:#ffffff;font-size:13px;margin-left:auto">\u2713</span>' : '') + '</button>';
  }).join("");

  for (const btn of listEl.querySelectorAll(".chat-model-item")) {
    const m = btn.dataset.setModel;
    btn.addEventListener("click", () => selectChatModel(m));
    btn.addEventListener("mouseenter", () => btn.dataset.hasEffort ? showFlyout(m, btn) : hideFlyout());
  }
}

function autoResizeTextarea(ta) {
  if (!ta) return;
  ta.style.height = "auto";
  const baseH = el("chat-container")?.classList.contains("empty-chat") ? 60 : 28;
  const h = Math.max(baseH, Math.min(ta.scrollHeight, 200)) + "px";
  ta.style.height = h;
  const wrap = el("chat-input-wrap"); if (wrap) wrap.style.minHeight = h;
}

function setupComposerEvents() {
  const ta = el("chat-textarea");
  const composerBox = el("chat-composer-box");
  if (ta && typeof initChatInput === "function") initChatInput(ta);
  el("chat-send-btn")?.addEventListener("click", () => handleChatSendBtnClick());
  ta?.addEventListener("input", () => { persistCurrentDraft(); updateChatSendBtn(); });
  el("chat-upload-btn")?.addEventListener("click", () => el("chat-file-input")?.click());
  el("chat-file-input")?.addEventListener("change", (e) => { if (e.target.files) handleFilesUpload(Array.from(e.target.files)); e.target.value = ""; });
  if (composerBox) {
    let dc = 0;
    composerBox.addEventListener("dragenter", (e) => { e.preventDefault(); dc++; composerBox.classList.add("drag-over"); });
    composerBox.addEventListener("dragover", (e) => e.preventDefault());
    composerBox.addEventListener("dragleave", () => { dc--; if (dc <= 0) { dc = 0; composerBox.classList.remove("drag-over"); } });
    composerBox.addEventListener("drop", (e) => {
      e.preventDefault(); dc = 0; composerBox.classList.remove("drag-over");
      if (e.dataTransfer?.files) handleFilesUpload(Array.from(e.dataTransfer.files));
    });
  }
  const modelBtn = el("chat-model-combobox");
  const modelPop = el("chat-model-popover");
  const modelSearch = el("chat-model-search");
  const flyout = el("chat-effort-flyout");
  modelBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = modelPop?.classList.contains("open");
    modelPop?.classList.toggle("open", !isOpen);
    if (!isOpen) { renderModelList(); modelSearch?.focus(); } else { hideFlyout(); }
  });
  modelSearch?.addEventListener("input", (e) => { hideFlyout(); renderModelList(e.target.value); });
  flyout?.addEventListener("mouseleave", () => hideFlyout());
  document.addEventListener("click", (e) => {
    if (modelPop && !modelPop.contains(e.target) && !flyout?.contains(e.target) && e.target !== modelBtn) {
      modelPop.classList.remove("open"); hideFlyout();
    }
  });
  const sa = el("chat-scroll-area");
  if (sa) sa.addEventListener("scroll", () => { chatState.isScrolledToBottom = (sa.scrollHeight - sa.scrollTop - sa.clientHeight) <= 60; }, { passive: true });
}

function handleFilesUpload(files) {
  const rem = 100 - chatState.mediaStaging.length;
  if (rem <= 0) { toast("Maximum of 100 files reached", true); return; }
  const toAdd = files.slice(0, rem);
  if (files.length > rem) toast("Limited to 100 files max", true);
  for (const file of toAdd) {
    const key = file.name + '__' + file.size + '__' + file.type + '__' + (file.lastModified || 0);
    if (chatState.mediaStaging.some((m) => m._key === key)) continue;
    const reader = new FileReader();
    reader.onload = (e) => {
      const sizeStr = file.size > 1048576 ? (file.size / 1048576).toFixed(1) + " MB" : (file.size / 1024).toFixed(1) + " KB";
      chatState.mediaStaging.push({ _key: key, name: file.name, type: file.type || "application/octet-stream", url: e.target.result, size: sizeStr });
      renderMediaStaging(); persistCurrentDraft(); updateChatSendBtn();
    };
    reader.readAsDataURL(file);
  }
}

function renderMediaStaging() {
  const stagingEl = el("chat-media-staging");
  if (!stagingEl) return;
  const count = chatState.mediaStaging.length;
  if (!count) { stagingEl.innerHTML = ""; stagingEl.style.display = "none"; return; }
  stagingEl.style.display = "flex";
  const clearBtn = count > 10 ? '<button class="chat-clear-all-btn" id="chat-staging-clear" type="button">Clear all (' + count + ')</button>' : '';
  stagingEl.innerHTML = clearBtn + chatState.mediaStaging.map((att, idx) => {
    const isImg = att.type?.startsWith("image/");
    const thumb = isImg
      ? '<img class="chat-media-stage-thumb" src="' + escapeHtml(att.url) + '">'
      : '<div class="chat-media-stage-thumb" style="display:flex;align-items:center;justify-content:center">' + getFileSvgIcon(att.name) + '</div>';
    return '<div class="chat-staged-media-item">' +
      '<div class="chat-staged-content">' + thumb + '<span class="chat-media-stage-name">' + escapeHtml(att.name) + '</span></div>' +
      '<div class="chat-staged-split-overlay"><div class="chat-staged-overlay-preview" data-preview-stage="' + idx + '">Preview</div><div class="chat-staged-overlay-delete" data-del-stage="' + idx + '">Delete</div></div></div>';
  }).join("");

  el("chat-staging-clear")?.addEventListener("click", () => { chatState.mediaStaging = []; renderMediaStaging(); persistCurrentDraft(); updateChatSendBtn(); });
  for (const b of stagingEl.querySelectorAll("[data-del-stage]")) {
    b.addEventListener("click", (e) => { e.stopPropagation(); chatState.mediaStaging.splice(Number(b.dataset.delStage), 1); renderMediaStaging(); persistCurrentDraft(); updateChatSendBtn(); });
  }
  for (const b of stagingEl.querySelectorAll("[data-preview-stage]")) {
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      const att = chatState.mediaStaging[Number(b.dataset.previewStage)];
      if (att) (typeof isSupportedPreviewFile === "function" && isSupportedPreviewFile(att)) ? openFilePreview(att) : openLightbox(att);
    });
  }
}

async function sendChatMessage() {
  const ta = el("chat-textarea");
  const text = ta ? ta.value.trim() : "";
  if (!text && !chatState.mediaStaging.length) return;
  if (chatIsGenerating) stopChatGeneration();
  let chat = getActiveChat();
  if (!chat || chat.isDraft || !chat.id) {
    const id = (typeof generateChatId === "function") ? generateChatId() : ("chat_" + Date.now());
    chat = { id, title: text.slice(0, 32) || "New Chat", createdAt: Date.now(), updatedAt: Date.now(), pinned: false, messages: [] };
    chatState.chats.unshift(chat); chatState.activeId = id;
    history.replaceState({ page: "playground", subId: id }, "", (typeof pagePath === "function") ? pagePath("playground", id) : ("/playground/" + encodeURIComponent(id)));
  }
  chat.messages.push({ id: "m_" + Date.now(), role: "user", content: text, timestamp: Date.now(), attachments: [...chatState.mediaStaging] });
  if (chat.title === "New Chat" && text) chat.title = text.slice(0, 32);
  chat.updatedAt = Date.now(); saveChats(); renderChatSidebar(); renderChatHeader();
  chatState.isScrolledToBottom = true; renderChatMessages();
  if (ta) { ta.value = ""; ta.dataset.placeholder = "Ask a follow-up, paste code, or drop files..."; autoResizeTextarea(ta); updateLiveMarkdown(""); }
  if (typeof clearChatDraft === "function") { clearChatDraft(chat.id); clearChatDraft("draft"); }
  chatState.mediaStaging = []; renderMediaStaging();
  chatIsGenerating = true; chatAbortController = new AbortController(); updateChatSendBtn();
  try {
    if (typeof runChatStreamingInference === "function") await runChatStreamingInference(chat);
  } finally {
    chatIsGenerating = false; chatAbortController = null; updateChatSendBtn();
  }
}
`;

// src/webui/script-chat-process.ts
var WEBUI_CHAT_PROCESS = `
const SHIMMER_MESSAGES = [
  "Creating out of passion", "Synthesizing thoughts", "Connecting the dots", "Designing solution",
  "Pondering the architecture", "Analyzing context", "Formulating response", "Crafting logic",
  "Brewing ideas", "Sculpting thoughts", "Exploring possibilities", "Gathering intelligence",
  "Navigating knowledge graph", "Iterating on code", "Refining solution", "Piecing it together"
];

function getRandomShimmerMessage() {
  return SHIMMER_MESSAGES[Math.floor(Math.random() * SHIMMER_MESSAGES.length)];
}

function formatProcessDuration(ms) {
  const s = Math.max(0, Math.floor((ms || 0) / 1000)), hrs = Math.floor(s / 3600), mins = Math.floor((s % 3600) / 60), secs = s % 60;
  return hrs > 0 ? hrs + "h " + mins + "m " + secs + "s" : mins > 0 ? mins + "m " + secs + "s" : secs + "s";
}

function groupProcessItems(items) {
  if (!items || !items.length) return [];
  const result = []; let buffer = [];
  const flush = () => {
    if (!buffer.length) return;
    if (buffer.length === 1) { result.push(buffer[0]); }
    else {
      const allCmds = buffer.every((it) => it.type === "command"), anyRun = buffer.some((it) => it.status === "running");
      const verb = anyRun ? "Running" : "Ran", noun = allCmds ? "commands" : "tools";
      result.push({ type: "tool_group", name: verb + " " + buffer.length + " " + noun, items: [...buffer], status: anyRun ? "running" : "done" });
    }
    buffer = [];
  };
  for (const it of items) { if (it.type === "thought") { flush(); result.push(it); } else { buffer.push(it); } }
  flush(); return result;
}

function getProcessIconSvg(type) {
  if (type === "command") return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><polyline points="7 13 9.5 15 7 17"/></svg>';
  if (type === "search") return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
  if (type === "thought") return '<svg class="chat-thought-atom-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="2.5"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(30 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(90 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(150 12 12)"/></svg>';
  return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>';
}

function renderProcessItemHtml(item) {
  if (item.type === "thought") {
    const durStr = item.durationMs ? (" " + formatProcessDuration(item.durationMs)) : (item.desc ? (" " + item.desc) : "");
    return '<div class="chat-thought-item">' + getProcessIconSvg("thought") + '<span>Thought' + escapeHtml(durStr) + '</span></div>';
  }
  if (item.type === "tool_group") {
    const chev = '<svg class="chat-tool-chevron" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>';
    return '<div class="chat-tool-group open"><button class="chat-tool-group-header" type="button"><span class="chat-tool-icon">' + getProcessIconSvg("command") + '</span><span class="chat-tool-label">' + escapeHtml(item.name) + '</span>' + chev + '</button><div class="chat-tool-sublist">' + item.items.map(renderProcessItemHtml).join("") + '</div></div>';
  }
  const isRunning = item.status === "running";
  const verb = item.type === "command" ? (isRunning ? "Running command" : "Ran command") : (isRunning ? ("Running " + (item.name || "tool")) : ("Ran " + (item.name || "tool")));
  const chevronSvg = item.detail ? '<svg class="chat-tool-chevron" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>' : '';
  const detailCode = item.detail ? ('<div class="chat-tool-code" style="display:none">' + escapeHtml(item.detail) + '</div>') : '';
  return '<div class="chat-tool-card' + (item.detail ? ' has-detail' : '') + '"><button class="chat-tool-header" type="button"><div class="chat-tool-header-left"><span class="chat-tool-icon">' + getProcessIconSvg(item.type) + '</span><span class="chat-tool-label">' + escapeHtml(verb) + '</span>' + (item.desc ? ('<span class="chat-tool-desc">' + escapeHtml(item.desc) + '</span>') : '') + '</div>' + chevronSvg + '</button>' + detailCode + '</div>';
}

function renderLiveProcessHtml(procState) {
  if (!procState) return "";
  let html = '<div class="chat-process-container">';
  if (procState.shimmerMessage) {
    const logoSvg = '<svg width="15" height="15" viewBox="0 0 256 256" fill="currentColor" class="chat-live-status-logo"><g transform="translate(-12.42 -12.42) scale(1.097)"><path d="M 16.713 140.619 A 112.000 112.000 0 0 1 125.392 16.030 L 107.759 98.989 A 52.557 52.557 0 0 1 56.350 140.619 Z M 137.676 16.419 A 112.000 112.000 0 0 1 239.287 140.619 L 153.837 140.619 A 34.464 34.464 0 0 1 120.125 98.989 Z M 80.076 229.229 A 112.000 112.000 0 0 1 18.761 152.715 L 53.779 152.715 A 34.464 34.464 0 0 1 87.491 194.345 Z M 237.239 152.715 A 112.000 112.000 0 0 1 91.455 233.870 L 99.857 194.345 A 52.557 52.557 0 0 1 151.266 152.715 Z" fill="currentColor" fill-rule="evenodd"/></g></svg>';
    const timerStr = formatProcessDuration(procState.elapsedMs || 0);
    html += '<div class="chat-live-status"><span class="chat-live-status-icon">' + logoSvg + '</span><span class="chat-shimmer-text">' + escapeHtml(procState.shimmerMessage) + '</span><span class="chat-live-status-timer">' + escapeHtml(timerStr) + '</span></div>';
  }
  if (procState.items?.length) html += groupProcessItems(procState.items).map(renderProcessItemHtml).join("");
  return html + '</div>';
}

function renderProcessAccordionHtml(items) {
  if (!items || !items.length) return "";
  const innerHtml = groupProcessItems(items).map(renderProcessItemHtml).join("");
  return '<div class="chat-thoughts-wrap chat-process-accordion">' +
    '<button class="chat-thoughts-toggle" type="button"><span style="display:inline-flex;align-items:center;gap:6px">' +
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a8 8 0 0 0-8 8c0 3 2 5.5 5 7v3h6v-3c3-1.5 5-4 5-7a8 8 0 0 0-8-8z"/><line x1="9" y1="21" x2="15" y2="21"/></svg>' +
    '<span>Thought Process</span></span>' +
    '<svg class="chat-thoughts-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>' +
    '</button><div class="chat-thoughts-content">' + innerHtml + '</div></div>';
}

function bindChatProcessEvents(container) {
  if (!container) return;
  for (const b of container.querySelectorAll(".chat-tool-card.has-detail > .chat-tool-header")) {
    b.addEventListener("click", (e) => { e.stopPropagation(); const c = b.closest(".chat-tool-card"), code = c?.querySelector(".chat-tool-code"), open = c?.classList.toggle("open"); if (code) code.style.display = open ? "block" : "none"; });
  }
  for (const b of container.querySelectorAll(".chat-tool-group-header")) {
    b.addEventListener("click", (e) => { e.stopPropagation(); b.closest(".chat-tool-group")?.classList.toggle("open"); });
  }
}

function parseToolCallDetails(name, rawArgs) {
  let desc = "", detail = "", args = {};
  try { args = typeof rawArgs === "string" ? JSON.parse(rawArgs) : (rawArgs || {}); } catch { detail = String(rawArgs || ""); }
  const isCmd = /bash|sh|command|exec|terminal|run/i.test(name), isSearch = /search|google|web|fetch|browser/i.test(name);
  if (isCmd) {
    const cmd = args.CommandLine || args.command || args.cmd || args.script || "";
    const summary = args.toolSummary || args.description || args.title || cmd.slice(0, 50);
    return { type: "command", name: "Command", desc: summary || cmd.slice(0, 40), detail: (summary && summary !== cmd ? ("# " + summary + "\\n") : "") + cmd };
  }
  if (isSearch) return { type: "search", name: "Search", desc: args.query || args.url || args.q || "", detail: JSON.stringify(args, null, 2) };
  desc = args.path || args.query || args.name || Object.values(args)[0] || "";
  return { type: "tool", name: name || "tool", desc: (typeof desc === "string" ? desc : JSON.stringify(desc)).slice(0, 60), detail: JSON.stringify(args, null, 2) };
}

async function runChatStreamingInference(chat) {
  const reqStart = Date.now();
  const reqMessages = chat.messages.filter((m) => !m.isLive).map((m) => {
    if (!m.attachments?.length) return { role: m.role, content: m.content };
    const parts = [{ type: "text", text: m.content || "" }];
    for (const att of m.attachments) {
      if (att.type?.startsWith("image/")) parts.push({ type: "image_url", image_url: { url: att.url } });
      else parts.push({ type: "file", filename: att.name, file_data: att.url, media_type: att.type });
    }
    return { role: m.role, content: parts };
  });

  const assistantMsg = {
    id: "m_" + Date.now(), role: "assistant", content: "", timestamp: Date.now(), isLive: true,
    liveProcessState: { shimmerMessage: getRandomShimmerMessage(), elapsedMs: 0, items: [] },
    processItems: [], sources: []
  };
  chat.messages.push(assistantMsg);
  chat.updatedAt = Date.now();
  renderChatMessages();

  const assistantIdx = chat.messages.length - 1;
  const scrollArea = el("chat-scroll-area") || el("chat-messages");
  const wasAtBottom = () => !scrollArea || (scrollArea.scrollHeight - scrollArea.scrollTop - scrollArea.clientHeight) <= 60;

  let rafId = 0, lastContent = "", lastProc = "", activeThought = null;
  const reqAnim = typeof requestAnimationFrame === "function" ? requestAnimationFrame : (cb) => setTimeout(cb, 16);
  const cancelAnim = typeof cancelAnimationFrame === "function" ? cancelAnimationFrame : (id) => clearTimeout(id);

  function flushLiveUpdate() {
    const msgEl = el("msg-" + assistantIdx) || document.querySelector(".chat-msg.assistant:last-child");
    if (!msgEl) { renderChatMessages(); return; }
    const procWrap = msgEl.querySelector(".chat-process-wrap");
    if (procWrap && assistantMsg.liveProcessState) {
      const procHtml = typeof renderLiveProcessHtml === "function" ? renderLiveProcessHtml(assistantMsg.liveProcessState) : "";
      if (procHtml !== lastProc) {
        procWrap.innerHTML = procHtml; lastProc = procHtml;
        if (typeof bindChatProcessEvents === "function") bindChatProcessEvents(procWrap);
      }
    }
    const bodyEl = msgEl.querySelector(".chat-msg-body");
    if (bodyEl && assistantMsg.content !== lastContent) {
      bodyEl.innerHTML = renderMarkdown(assistantMsg.content);
      lastContent = assistantMsg.content;
      for (const b of bodyEl.querySelectorAll(".chat-code-copy-btn:not([data-bound])")) {
        b.setAttribute("data-bound", "1");
        b.addEventListener("click", (e) => { e.stopPropagation(); const c = b.closest(".chat-code-block")?.querySelector("code")?.innerText; if (c) copyToClipboard(c, "code"); });
      }
    }
    if (wasAtBottom()) {
      chatState.isScrolledToBottom = true;
      if (scrollArea) scrollArea.scrollTop = scrollArea.scrollHeight;
    }
  }

  function scheduleLiveUpdate() {
    if (rafId) return;
    rafId = reqAnim(() => { rafId = 0; flushLiveUpdate(); });
  }

  const timerInterval = setInterval(() => {
    if (!chatIsGenerating || !assistantMsg.isLive) { clearInterval(timerInterval); return; }
    assistantMsg.liveProcessState.elapsedMs = Date.now() - reqStart;
    const timerEl = document.querySelector(".chat-live-status-timer");
    if (timerEl) timerEl.textContent = formatProcessDuration(assistantMsg.liveProcessState.elapsedMs);
    if (activeThought) {
      activeThought.desc = formatProcessDuration(Date.now() - activeThought.startedAt);
      scheduleLiveUpdate();
    }
  }, 1000);

  try {
    const headers = { "Content-Type": "application/json" };
    if (state.csrf) headers["X-CSRF-Token"] = state.csrf;
    const reqBody = { model: chatSelectedModel, messages: reqMessages, stream: true };
    if (typeof chatSelectedEffort === "string" && chatSelectedEffort) reqBody.reasoning_effort = chatSelectedEffort.toLowerCase();
    const resp = await fetch(apiUrl("/api/debug/inference"), {
      method: "POST", signal: chatAbortController?.signal, headers,
      body: JSON.stringify({ protocol: "chat", request: reqBody })
    });

    if (!resp.ok) {
      const errText = await resp.text(); let errMsg = "HTTP " + resp.status;
      try { const j = JSON.parse(errText); if (j.error?.message) errMsg = j.error.message; } catch {}
      throw new Error(errMsg);
    }

    const cType = resp.headers.get("content-type") || "";
    if (cType.includes("application/json")) {
      const data = await resp.json();
      assistantMsg.content = data?.response?.choices?.[0]?.message?.content || (typeof data?.response === "string" ? data.response : "No response received.");
    } else if (resp.body) {
      const reader = resp.body.getReader(), decoder = new TextDecoder();
      let lineBuf = "", inThinkTag = false;
      const rawToolCalls = {};

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        lineBuf += decoder.decode(value, { stream: true });
        const lines = lineBuf.split("\\n");
        lineBuf = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data: ")) continue;
          const dataStr = trimmed.slice(6).trim();
          if (dataStr === "[DONE]") break;
          let chunk = null;
          try { chunk = JSON.parse(dataStr); } catch { continue; }
          const delta = chunk.choices?.[0]?.delta || {};

          const rDelta = delta.reasoning_content || delta.reasoning || delta.thought || "";
          if (rDelta) {
            if (!activeThought) {
              activeThought = { type: "thought", name: "Thought", desc: "", status: "running", startedAt: Date.now() };
              assistantMsg.liveProcessState.items.push(activeThought);
            }
            activeThought.desc = formatProcessDuration(Date.now() - activeThought.startedAt);
            activeThought.detail = (activeThought.detail || "") + rDelta;
          }

          if (delta.tool_calls) {
            if (activeThought) { activeThought.status = "done"; activeThought.durationMs = Date.now() - activeThought.startedAt; activeThought = null; }
            for (const tc of delta.tool_calls) {
              const idx = tc.index ?? 0;
              if (!rawToolCalls[idx]) {
                const parsed = parseToolCallDetails(tc.function?.name || "", tc.function?.arguments || "");
                rawToolCalls[idx] = { ...parsed, rawArgs: tc.function?.arguments || "", status: "running" };
                assistantMsg.liveProcessState.items.push(rawToolCalls[idx]);
              } else {
                rawToolCalls[idx].rawArgs += tc.function?.arguments || "";
                const parsed = parseToolCallDetails(tc.function?.name || rawToolCalls[idx].name, rawToolCalls[idx].rawArgs);
                rawToolCalls[idx].desc = parsed.desc; rawToolCalls[idx].detail = parsed.detail;
              }
            }
          }

          if (delta.content) {
            let txt = delta.content;
            if (txt.includes("<think>")) {
              inThinkTag = true; txt = txt.replace("<think>", "");
              if (!activeThought) { activeThought = { type: "thought", name: "Thought", desc: "", status: "running", startedAt: Date.now() }; assistantMsg.liveProcessState.items.push(activeThought); }
            }
            if (inThinkTag) {
              if (txt.includes("</think>")) {
                const parts = txt.split("</think>");
                if (activeThought) { activeThought.detail = (activeThought.detail || "") + parts[0]; activeThought.status = "done"; activeThought.durationMs = Date.now() - activeThought.startedAt; activeThought.desc = formatProcessDuration(activeThought.durationMs); activeThought = null; }
                inThinkTag = false; txt = parts[1] || "";
              } else if (activeThought) {
                activeThought.desc = formatProcessDuration(Date.now() - activeThought.startedAt); activeThought.detail = (activeThought.detail || "") + txt; txt = "";
              }
            }
            if (txt) {
              if (activeThought) { activeThought.status = "done"; activeThought.durationMs = Date.now() - activeThought.startedAt; activeThought = null; }
              for (const it of assistantMsg.liveProcessState.items) { if (it.status === "running") it.status = "done"; }
              assistantMsg.liveProcessState.shimmerMessage = null; assistantMsg.content += txt;
            }
          }

          scheduleLiveUpdate();
        }
      }
    }
  } catch (err) {
    if (err.name === "AbortError" || chatAbortController?.signal?.aborted) {
      if (!assistantMsg.content) assistantMsg.content = "Response generation stopped.";
    } else {
      assistantMsg.content = "Error: " + (err.message || "Inference failed");
      toast(err.message || "Inference error", true);
    }
  } finally {
    if (rafId) { cancelAnim(rafId); rafId = 0; }
    clearInterval(timerInterval);
    for (const it of assistantMsg.liveProcessState?.items || []) {
      if (it.status === "running") { it.status = "done"; if (it.type === "thought" && it.startedAt) it.durationMs = Date.now() - it.startedAt; }
    }
    assistantMsg.processItems = [...(assistantMsg.liveProcessState?.items || [])];
    assistantMsg.isLive = false; assistantMsg.liveProcessState = null; assistantMsg.durationMs = Date.now() - reqStart;
    if (!assistantMsg.content && !assistantMsg.processItems.length) assistantMsg.content = "No response received.";
    assistantMsg.sources = extractSources(assistantMsg.content);
    saveChats(); renderChatMessages();
  }
}
`;

// src/webui/script-chat-preview.ts
var WEBUI_CHAT_PREVIEW = `
const chatPreviewState = {
  isOpen: false,
  file: null,
  mode: "preview",
  isFullscreen: false,
};
const chatPreviewByChat = {};

function getPreviewFileFormat(filename, type) {
  const ext = (filename || "").split(".").pop().toLowerCase();
  if (["md", "markdown"].includes(ext)) return "MD";
  if (ext === "pdf" || (type && type.includes("pdf"))) return "PDF";
  if (["html", "htm", "svg"].includes(ext)) return "HTML";
  if (["csv", "tsv"].includes(ext)) return "CSV";
  if (["json"].includes(ext)) return "JSON";
  if (["js", "jsx", "ts", "tsx", "py", "sh", "css", "yaml", "yml", "sql", "rs", "go"].includes(ext)) return ext.toUpperCase();
  return "TXT";
}

function isSupportedPreviewFile(file) {
  if (!file) return false;
  const name = (file.name || "").toLowerCase();
  const type = (file.type || "").toLowerCase();
  if (type.startsWith("image/") || type.startsWith("video/")) return false;
  const exts = ["md", "markdown", "txt", "log", "pdf", "html", "htm", "csv", "tsv", "json", "js", "jsx", "ts", "tsx", "py", "css", "yaml", "yml", "sh", "sql", "rs", "go", "env", "conf"];
  return exts.some((e) => name.endsWith("." + e)) || type.includes("text") || type.includes("pdf") || type.includes("json");
}

function decodeBase64Utf8(b64) {
  try {
    const binStr = atob(b64);
    const len = binStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binStr.charCodeAt(i);
    return new TextDecoder("utf-8").decode(bytes);
  } catch {
    try { return atob(b64); } catch { return ""; }
  }
}

function extractFileContent(file) {
  if (file.content) return file.content;
  if (!file.url) return "";
  const comma = file.url.indexOf(",");
  if (comma === -1) return "";
  const meta = file.url.slice(0, comma);
  const data = file.url.slice(comma + 1);
  if (meta.includes(";base64")) {
    return decodeBase64Utf8(data);
  }
  try {
    return decodeURIComponent(data);
  } catch {
    return data;
  }
}

function openFilePreview(file, preferredMode) {
  if (!file) return;
  chatPreviewState.file = { ...file };
  chatPreviewState.isOpen = true;
  chatPreviewState.mode = preferredMode || "preview";
  const curId = (typeof chatState !== "undefined" && chatState?.activeId) ? chatState.activeId : "draft";
  chatPreviewByChat[curId] = { isOpen: true, file: { ...file }, mode: chatPreviewState.mode };
  const panel = el("chat-preview-panel");
  const workspace = el("chat-workspace");
  if (panel) {
    panel.classList.add("open");
    workspace?.classList.add("has-preview");
    renderFilePreviewHeader();
    renderFilePreviewBody();
    if (typeof setSegmentedVal === "function") setSegmentedVal("chat-preview-mode", chatPreviewState.mode);
  }
}

function closeFilePreview() {
  chatPreviewState.isOpen = false;
  const curId = (typeof chatState !== "undefined" && chatState?.activeId) ? chatState.activeId : "draft";
  if (chatPreviewByChat[curId]) chatPreviewByChat[curId].isOpen = false;
  const panel = el("chat-preview-panel");
  const workspace = el("chat-workspace");
  if (panel) {
    panel.classList.remove("open");
    workspace?.classList.remove("has-preview");
  }
  if (chatPreviewState.isFullscreen) togglePreviewFullscreen();
}

function syncChatPreviewForActiveChat(chatId) {
  const key = chatId || "draft";
  const saved = chatPreviewByChat[key];
  if (saved && saved.isOpen && saved.file) {
    chatPreviewState.file = { ...saved.file };
    chatPreviewState.mode = saved.mode || "preview";
    chatPreviewState.isOpen = true;
    const panel = el("chat-preview-panel");
    const workspace = el("chat-workspace");
    if (panel) {
      panel.classList.add("open");
      workspace?.classList.add("has-preview");
      renderFilePreviewHeader();
      renderFilePreviewBody();
      if (typeof setSegmentedVal === "function") setSegmentedVal("chat-preview-mode", chatPreviewState.mode);
    }
  } else {
    closeFilePreview();
  }
}

function togglePreviewFullscreen() {
  chatPreviewState.isFullscreen = !chatPreviewState.isFullscreen;
  document.body.classList.toggle("chat-preview-fullscreen", chatPreviewState.isFullscreen);
  const btn = el("chat-preview-fullscreen-btn");
  if (btn) {
    btn.blur();
    btn.setAttribute("title", chatPreviewState.isFullscreen ? "Exit Fullscreen" : "Fullscreen");
    btn.innerHTML = chatPreviewState.isFullscreen
      ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 14h6v6m10-10h-6V4m0 16v-6h6M10 4v6H4"/></svg>'
      : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>';
  }
  setTimeout(() => updateSegmentedThumb("chat-preview-mode"), 100);
}

function renderFilePreviewHeader() {
  const f = chatPreviewState.file;
  if (!f) return;
  const titleEl = el("chat-preview-title");
  const fmtEl = el("chat-preview-format");
  const fmt = getPreviewFileFormat(f.name, f.type);
  if (titleEl) titleEl.textContent = f.name || "Untitled";
  if (fmtEl) fmtEl.textContent = fmt;
}

function renderFilePreviewBody() {
  const body = el("chat-preview-body");
  const f = chatPreviewState.file;
  if (!body || !f) return;
  const fmt = getPreviewFileFormat(f.name, f.type);
  const rawText = extractFileContent(f);

  if (chatPreviewState.mode === "raw") {
    const lines = (rawText || f.content || "").split("\\n");
    const gutterHtml = lines.map((_, i) => '<div>' + (i + 1) + '</div>').join("");
    const codeHtml = lines.map((line) => '<div>' + (highlightCode(line) || "&nbsp;") + '</div>').join("");
    body.innerHTML = '<div class="chat-preview-ide"><div class="chat-preview-gutter">' + gutterHtml + '</div>' +
      '<div class="chat-preview-code-wrap mono"><code>' + codeHtml + '</code></div></div>';
    return;
  }

  if (fmt === "HTML") {
    const safeHtml = rawText || '<p style="color:#888;font-family:sans-serif;padding:20px">No HTML content</p>';
    body.innerHTML = '<iframe class="chat-preview-iframe" sandbox="allow-same-origin" srcdoc="' + escapeHtml(safeHtml) + '"></iframe>';
    return;
  }

  if (fmt === "PDF" && f.url && f.url.startsWith("data:application/pdf")) {
    body.innerHTML = '<iframe class="chat-preview-iframe" src="' + escapeHtml(f.url) + '" title="' + escapeHtml(f.name) + '"></iframe>';
    return;
  }

  if (fmt === "CSV") {
    const lines = (rawText || "").trim().split(/\\r?\\n/).map((l) => l.split(/,|\\t/).map((c) => c.trim()));
    if (lines.length > 0) {
      const header = lines[0].map((c) => '<th>' + escapeHtml(c) + '</th>').join("");
      const rows = lines.slice(1).map((r) => '<tr>' + r.map((c) => '<td>' + escapeHtml(c) + '</td>').join("") + '</tr>').join("");
      body.innerHTML = '<div class="chat-table-wrap"><table class="chat-md-table"><thead><tr>' + header + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
      return;
    }
  }

  const contentToRender = rawText || f.content || "# " + (f.name || "Untitled") + "\\n\\nNo file content available to preview.";
  body.innerHTML = '<div class="chat-preview-doc">' + renderMarkdown(contentToRender) + '</div>';
}

function copyPreviewAsMarkdown() {
  const f = chatPreviewState.file;
  if (!f) return;
  const content = extractFileContent(f) || f.content || "";
  copyToClipboard(content, "file markdown");
}

function downloadPreviewFormat(fmt) {
  const f = chatPreviewState.file;
  if (!f) return;
  const raw = extractFileContent(f) || f.content || "";
  const baseName = (f.name || "document").replace(/\\.[^/.]+$/, "");
  if (fmt === "markdown") {
    downloadBlob(raw, baseName + ".md", "text/markdown");
  } else if (fmt === "txt") {
    downloadBlob(stripMarkdown(raw), baseName + ".txt", "text/plain");
  } else if (fmt === "html") {
    const html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + escapeHtml(f.name) + '</title>' +
      '<style>body{background:#111;color:#eee;font-family:sans-serif;max-width:800px;margin:30px auto;padding:0 20px;line-height:1.6}' +
      'table{border-collapse:collapse;width:100%}th,td{border:1px solid #333;padding:8px 12px}pre{background:#181818;padding:12px;border-radius:8px}</style></head><body>' +
      renderMarkdown(raw) + '</body></html>';
    downloadBlob(html, baseName + ".html", "text/html");
  } else if (fmt === "pdf") {
    const pwin = window.open("", "_blank");
    if (pwin) {
      pwin.document.write('<!DOCTYPE html><html><head><title>' + escapeHtml(f.name) + '</title><style>body{font-family:sans-serif;padding:24px;line-height:1.6}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:8px}</style></head><body>' + renderMarkdown(raw) + '</body></html>');
      pwin.document.close();
      pwin.focus();
      pwin.print();
    } else {
      window.print();
    }
  }
}

function initChatPreview() {
  const eyeIcon = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  const codeIcon = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>';
  const segSlot = el("chat-preview-seg-slot");
  if (segSlot) {
    segSlot.innerHTML = renderSegmented("chat-preview-mode", [
      { value: "preview", html: eyeIcon },
      { value: "raw", html: codeIcon },
    ], "preview");
    bindSegmented("chat-preview-mode", (val) => {
      chatPreviewState.mode = val;
      const curId = (typeof chatState !== "undefined" && chatState?.activeId) ? chatState.activeId : "draft";
      if (chatPreviewByChat[curId]) chatPreviewByChat[curId].mode = val;
      renderFilePreviewBody();
    });
  }

  el("chat-preview-copy-btn")?.addEventListener("click", copyPreviewAsMarkdown);

  const dlToggle = el("chat-preview-dl-toggle");
  const dlMenu = el("chat-preview-dl-menu");
  dlToggle?.addEventListener("click", (e) => {
    e.stopPropagation();
    dlMenu?.classList.toggle("open");
  });
  dlMenu?.querySelectorAll("[data-dl-fmt]")?.forEach((btn) => {
    btn.addEventListener("click", () => {
      dlMenu?.classList.remove("open");
      downloadPreviewFormat(btn.dataset.dlFmt);
    });
  });
  document.addEventListener("click", (e) => {
    if (dlMenu && !dlMenu.contains(e.target) && e.target !== dlToggle) dlMenu.classList.remove("open");
  });

  el("chat-preview-fullscreen-btn")?.addEventListener("click", togglePreviewFullscreen);
  el("chat-preview-close-btn")?.addEventListener("click", closeFilePreview);
}

function renderChatPreviewPanelHtml() {
  return '<aside class="chat-preview-panel' + (chatPreviewState?.isOpen ? ' open' : '') + '" id="chat-preview-panel">' +
    '<header class="chat-preview-header">' +
    '<div class="chat-preview-header-left">' +
    '<div id="chat-preview-seg-slot"></div>' +
    '<div class="chat-preview-title-wrap">' +
    '<span class="chat-preview-title" id="chat-preview-title">Preview</span>' +
    '<span class="chat-preview-format-badge" id="chat-preview-format">MD</span>' +
    '</div></div>' +
    '<div class="chat-preview-header-right">' +
    '<div class="chat-preview-action-group">' +
    '<button class="chat-preview-copy-btn" id="chat-preview-copy-btn" type="button" title="Copy as Markdown">' +
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>Copy</span></button>' +
    '<button class="chat-preview-dl-toggle" id="chat-preview-dl-toggle" type="button" title="Download options">' +
    '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg></button>' +
    '<div class="popover-menu chat-preview-dl-menu" id="chat-preview-dl-menu" style="right:0;left:auto;min-width:140px">' +
    '<div class="chat-preview-dl-header">Download as</div>' +
    '<button class="popover-item" data-dl-fmt="markdown">Markdown</button>' +
    '<button class="popover-item" data-dl-fmt="pdf">PDF</button>' +
    '<button class="popover-item" data-dl-fmt="txt">TXT</button>' +
    '<button class="popover-item" data-dl-fmt="html">HTML</button></div></div>' +
    '<button class="chat-preview-icon-btn" id="chat-preview-fullscreen-btn" type="button" title="Fullscreen">' +
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg></button>' +
    '<button class="chat-preview-icon-btn" id="chat-preview-close-btn" type="button" title="Close Preview">' +
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' +
    '</div></header>' +
    '<div class="chat-preview-body" id="chat-preview-body"></div>' +
    '</aside>';
}
`;

// src/webui/document.ts
var WEBUI_SCRIPT = `${WEBUI_CORE}${WEBUI_ROUTER}${WEBUI_COMBOBOX}${WEBUI_SEGMENTED}${WEBUI_THEME}${WEBUI_MONITOR_PAGES}${WEBUI_KEYS_PAGE}${WEBUI_MODELS_PAGE}${WEBUI_LOGS_PAGE}${WEBUI_UPDATE}${WEBUI_CONFIG_PAGE}${WEBUI_SKELETON}${WEBUI_SETTINGS_PAGES}${WEBUI_CHAT_STATE}${WEBUI_CHAT_MARKDOWN}${WEBUI_CHAT_VIEW}${WEBUI_CHAT_SEARCH}${WEBUI_CHAT_INPUT}${WEBUI_CHAT_COMPOSER}${WEBUI_CHAT_PROCESS}${WEBUI_CHAT_PREVIEW}`;
var WEBUI_BODY = `
<div id="login" class="hidden">
  <div class="card">
    <h1>OpenCode2API Control Panel</h1>
    <p>Sign in to access and manage the OpenCode2API control panel gateway.</p>
    <form id="login-form">
      <div class="field">
        <label for="login-user">Username</label>
        <input id="login-user" autocomplete="username">
      </div>
      <div class="field">
        <label for="login-pass">Password</label>
        <div class="password-wrap">
          <input id="login-pass" type="password" autocomplete="current-password">
          <button type="button" class="password-toggle" title="Toggle password">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
          </button>
        </div>
      </div>
      <button class="primary" type="submit" style="width:100%">Sign in</button>
      <div style="margin-top:12px;text-align:center">
        <button id="login-mode-toggle" type="button" style="background:none;border:none;color:var(--accent);font-size:12px;cursor:pointer;padding:4px 8px;text-decoration:underline">First-time setup? Create admin account</button>
      </div>
    </form>
    <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border);font-size:12px;color:var(--muted);line-height:1.5">
      <p style="margin:0 0 10px 0;font-size:12px;line-height:1.5">OpenCode2API is a high-performance universal API router compatible with OpenAI, Responses, and Anthropic Claude specifications for OpenCode Zen and Go models.</p>
      <div style="display:flex;gap:12px;align-items:center">
        <a href="https://opencode2api.rovoid.tech/docs" target="_blank" rel="noopener noreferrer" style="color:var(--muted);text-decoration:none">Documentation</a>
      </div>
    </div>
  </div>
</div>

<div id="sidebar-backdrop"></div>

<div id="app" class="hidden">
  <header id="mobile-nav">
    <button id="menu-toggle" aria-label="Toggle navigation" aria-expanded="false">
      <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
        <path fill="currentColor" fill-rule="evenodd" d="M6 3.5h6A1.5 1.5 0 0 1 13.5 5v6a1.5 1.5 0 0 1-1.5 1.5H6zm-1.5 0H4A1.5 1.5 0 0 0 2.5 5v6A1.5 1.5 0 0 0 4 12.5h.5zM1 5a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3z" clip-rule="evenodd"></path>
      </svg>
    </button>
    <div class="mobile-brand">OpenCode2API</div>
    <div style="width:36px"></div>
  </header>
  <div id="layout">
    <aside id="sidebar">
      <div>
        <div class="sidebar-header">
          <div class="sidebar-brand-wrap">
            <button id="sidebar-back-btn" class="sidebar-back-btn chat-back-btn" aria-label="Back to dashboard" title="Back to dashboard">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            </button>
            <div id="brand">OpenCode2API</div>
          </div>
          <button id="sidebar-toggle" class="sidebar-toggle-btn" aria-label="Collapse sidebar" title="Collapse sidebar">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path fill="currentColor" fill-rule="evenodd" d="M6 3.5h6A1.5 1.5 0 0 1 13.5 5v6a1.5 1.5 0 0 1-1.5 1.5H6zm-1.5 0H4A1.5 1.5 0 0 0 2.5 5v6A1.5 1.5 0 0 0 4 12.5h.5zM1 5a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3z" clip-rule="evenodd"></path>
            </svg>
          </button>
        </div>
        <div class="sidebar-profile">
          <div class="profile-orb">
            <div class="orb-inner"></div>
          </div>
          <div class="profile-meta">
            <span class="profile-name" id="sidebar-username">admin</span>
            <span class="profile-badge">Admin</span>
          </div>
        </div>
        <nav id="nav"></nav>
      </div>
      <div class="sidebar-footer">
        <div class="sidebar-footer-actions">
          <button id="sidebar-logout" class="nav-item logout-btn">
            <svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
            <span>Log out</span>
          </button>
          <button id="sidebar-update-btn" class="sidebar-update-btn hidden" type="button" aria-label="Update available" title="Update available">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="16 12 12 8 8 12"></polyline><line x1="12" y1="16" x2="12" y2="8"></line></svg>
          </button>
          <div class="theme-combobox-wrapper">
            <button id="theme-toggle-btn" class="theme-toggle-btn" type="button" aria-label="Switch theme" aria-haspopup="listbox" aria-expanded="false" title="Switch theme (System / Dark / Light)">
              <svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>
            </button>
            <div id="theme-combobox-menu" class="theme-combobox-menu" role="listbox" aria-label="Select theme" hidden>
              <button class="theme-option" type="button" role="option" data-theme-value="system" aria-selected="false">
                <span class="theme-opt-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg></span>
                <span class="theme-opt-label">System</span>
                <span class="theme-opt-check" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span>
              </button>
              <button class="theme-option" type="button" role="option" data-theme-value="dark" aria-selected="false">
                <span class="theme-opt-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg></span>
                <span class="theme-opt-label">Dark</span>
                <span class="theme-opt-check" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span>
              </button>
              <button class="theme-option" type="button" role="option" data-theme-value="light" aria-selected="false">
                <span class="theme-opt-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg></span>
                <span class="theme-opt-label">Light</span>
                <span class="theme-opt-check" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
    <div id="main-area">
      <main id="content"></main>
    </div>
  </div>
</div>

<div id="modal-container" class="hidden">
  <div class="modal-box">
    <h2 id="modal-title">Control Panel Action</h2>
    <div id="modal-body"></div>
    <div class="modal-actions">
      <button id="modal-cancel" class="ghost">Cancel</button>
      <button id="modal-confirm" class="primary">Confirm</button>
    </div>
  </div>
</div>

<div id="toast"></div>
`;
function buildWebUIHTML() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#09090b">
<meta name="referrer" content="no-referrer">
<meta name="description" content="OpenCode2API - Universal OpenAI, Responses and Anthropic compatible API router for OpenCode Zen and Go models.">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 256 256'%3E%3Cpath d='M 16.713 140.619 A 112 112 0 0 1 125.392 16.030 L 107.759 98.989 A 52.557 52.557 0 0 1 56.350 140.619 Z M 137.676 16.419 A 112 112 0 0 1 239.287 140.619 L 153.837 140.619 A 34.464 34.464 0 0 1 120.125 98.989 Z M 80.076 229.229 A 112 112 0 0 1 18.761 152.715 L 53.779 152.715 A 34.464 34.464 0 0 1 87.491 194.345 Z M 237.239 152.715 A 112 112 0 0 1 91.455 233.870 L 99.857 194.345 A 52.557 52.557 0 0 1 151.266 152.715 Z' fill='%23FFFFFF' fill-rule='evenodd'/%3E%3C/svg%3E">
<link rel="alternate icon" href="/favicon.ico">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="canonical" href="./">
<!-- Open Graph / Facebook -->
<meta property="og:type" content="website">
<meta property="og:site_name" content="OpenCode2API">
<meta property="og:title" content="OpenCode2API Control Panel \u2014 Universal OpenCode AI Gateway">
<meta property="og:description" content="Universal API router and control WebUI for OpenCode Zen and Go models.">
<meta property="og:image" content="og-image.png">
<meta property="og:image:secure_url" content="og-image.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="OpenCode2API Control Panel \u2014 Universal OpenCode AI Gateway">
<meta property="og:locale" content="en_US">
<!-- Twitter -->
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="OpenCode2API Control Panel \u2014 Universal OpenCode AI Gateway">
<meta name="twitter:description" content="Universal API router and control WebUI for OpenCode Zen and Go models.">
<meta name="twitter:image" content="og-image.png">
<meta name="twitter:image:alt" content="OpenCode2API Control Panel \u2014 Universal OpenCode AI Gateway">
<title>OpenCode2API Control Panel \u2014 Universal OpenCode AI Gateway</title>
<script>
(function(){
  try {
    var p = localStorage.getItem("opencode_theme_preference") || "system";
    var m = p === "dark" || p === "light" ? p : (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", m);
    document.documentElement.setAttribute("data-theme-preference", p);
  } catch (e) {}
})();
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
${THEME_TOKENS}
${WEBUI_STYLES}
</style>
</head>
<body>
${WEBUI_BODY}
<script>
${WEBUI_SCRIPT}
</script>
</body>
</html>
`;
}
var WEBUI_HTML = buildWebUIHTML();

// src/webui/banner-data.ts
var BANNER_PNG_BASE64 = "iVBORw0KGgoAAAANSUhEUgAABLAAAAJ2CAIAAADAIuwLAAAQAElEQVR4nOzdCbzWY/4//kuIQlkqspUiUSJJm122yB7JOpgZ2zAYhrHOYizzxdjNgjGW7Psu0TCUEi2WrCnJnlKiLP/3r/P49u+rOp3O/bnvc9/n83w+PM4j9/mcc+7ls1yv6319rqtBAgAAIJcaJAAAAHJJIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJxaKkG1mjRpstI8Vlxxxfh65513TpgwYf6N11tvva+++uqjjz5KAABA2Vsiwf+10UYbde7cuUuXLptuuml8bdSo0fzbrLLKKl988cX8j48cOTJ+dubMmePGjXvvvffemePNN98cOnTo119/nQAAgHIiEJIaN27cu3fvbbbZZvPNN484F/9b/fZvv/12VALnfzyiYzWpb/jw4U8//fSzzz47ZMiQqCImAACgrgmE+bXOOuvsscceffr02WGHHRbrB2+99dYDDzxw/se32GKLyHupBl5++eXBgwfff//9NdweAAAoBvcQ5kvDhg2jEthnjgVW+WrixRdfXODj3bp1SzXTeY6TTz554sSJt91228CBAyMiJgAAoLRUCPNi9dVX//Wvf33kkUeutNJKqTA9e/Z84YUX5n/89ttv32+//VKtjBs3LmLhLbfc8vbbbycAAKAkBML6b6uttjr++OP33HPPJZdcMhVs9uzZyy23XHyd/1vjx49v1apVKsygQYPOP//8wYMHJwAAoMgEwvpswIABp59+eseOHVN2Xnrppc0222z+x5s1a/bpp5+mjMRfiVh49913JwAAoGgsTF8/7bzzziNHjrzllluyTYNp4TcQ9ujRI2WnS5cud9111+uvv37YYYcttZQ7XQEAoCgEwvomyncvvPDCo48+2rlz51QEw4YNW+Djm2++ecpa+/btb7jhhnHjxu2xxx4JAADImkBYf6y//vr333//8OHDu3fvnopmYRXCYgTCKm3atLnvvvueeeaZDh06JAAAIDvuIawPll122T/84Q8nnXRSJtPGVGPmzJkLW7Z+6tSpTZo0ScX0/fff/+1vfzvrrLO++OKLBAAAFEyFsOJ169ZtzJgxp5xySrHTYHj++ecX+Hi7du2KnQZDvMBjjjnmzTff7Nu3bwIAAAomEFawKAxefPHFEdLWXXfdVBKFL0lfuFVWWeWBBx647rrrll9++QQAABRAIKxUPXr0GDly5EknndSgQek+xIXNKNOlS5dUWocffvjYsWOzndoUAADyRiCsSBdddFEUBjfYYINUWqWcYnSRWrVqFW/CWWedlQAAgFoxqUyFady48Z133tmnT59Uch988MFaa601/+NLL730jBkz4muqI88999y+++778ccfJwAAYHGoEFaSyGNRo6uTNJgWfgPhxhtvXIdpMGyxxRYvv/zyRhttlAAAgMUhEFaMrl27Ruzp2LFjqiMLGy9ayhllFqZly5b//e9/e/XqlQAAgBoTCCtDv379nnvuuVVWWSXVndIvSb9YVlhhhaeeemrvvfdOAABAzQiEFeDnP//5HXfc0bBhw1R3fvjhh7KaUWaBlllmmbvuuivergQAANSAQFju9t9//7/97W+prr322mszZ86c//EmTZq0b98+lY0lllji73//+7nnnpsAAIBFWSpRxvbcc89bbrklQk6qa2U+XvQnzjnnnPgqFgIAQPVUCMtX796977zzziWXXDKVgcoKhGlOJvzZz36WAACAhRMIy9RWW2314IMPLrVUuZRwy3mK0YX5xz/+scMOOyQAAGAhLExfjjp37vyf//xn+eWXT+Xhm2++adSo0QK/NXny5NVWWy2Vq+nTp/fq1Wv06NEJAACYjwph2WnRosVDDz1UPmkwjBgxYoGPr7322uWcBkO8jY8//viaa66ZAACA+QiEZeeuu+5affXVUzkp/wUnqhGR9dFHH23cuHECAAD+L4GwvFx66aVbbrllKjPDhw9f4OMVEQhDx44dr7rqqgQAAPxfAmEZ2XvvvX/961+n8lOJM8r8xGGHHda/f/8EAADMw6Qy5aJ9+/YvvfRSGY5s/PTTT1u0aDH/4w0aNJg+ffrCJpspQ19//XWHDh3Gjx+fAACAOVQIy0LTpk0feuih8rzPbWHlwY4dO1ZQGgzx9t57770NGzZMAADAHAJhWbjsssvatm2bylLFLUlfjU022eR//ud/EgAAMIdAWPd69Ohx6KGHpnJVnwJh+NWvftWrV68EAAC4h7DOLbXUUmPHjl1//fVTuWratOm0adPmf3zUqFGdOnVKFeiNN97o2LHj999/nwAAIN9UCOvYb37zm3JOg2+99dYC02CjRo0iU6XK1L59++OOOy4BAEDuCYR1ac011zz77LNTGVvYeNHNNtusQYMK3nn++Mc/NmvWLAEAQL4JhHXpn//8Z5lP1FkPViBcoBVWWOHiiy9OAACQbwJhndlhhx122mmnVN6GDh26wMe7du2aKtwhhxzSp0+fBEBuRD/sjwV79dVXE0A9IhDWmd///vep7A0fPnyBj1d6hbDKRRddlAAAIMcEwrrRu3fvHj16pPK2sDTYvHnzVq1apcrXoUOHfv36JQAAyKulEnXhj3/8Yyp7C5tRpnv37qm+OPPMM++8885EtVZYYYVdd911yy237NSp08orr9yyZcull166UaNGSy655Lybffvtt7Nmzfr6668nT5783nvvvf7660899dTgwYMT5Mmaa6650047RZff+uuvX3W8LLXUUg0bNlxmmWV+suX3338/c+bMH3/8MY6djz76aMaMGe+8887YsWPffPPNJ5544quvvkpQTpZdtlGzZs1btFht1VVbNm264gorNF1yyQbx4BJL/P9rmMX+/M03M7///ocpUz7/8ssvPvzwg0mTPpg27ct4PAHlSiCsA9tuu21FZKr6OqPMvCLhbL/99pFbEv9XhMCDDjpo5513jo+7WbNmP8l+C7TMHPGDq6666iabbLLXXnv97ne/i3w4fvz4//znP9dff/3Cas5Q6TbccMODDz54hx12WHfddZs0aTJv+7gacVgtv/zyac7hVjXv8dyza7Sep0+fPmnSpMiHcfjce++9H3zwQYKSW2mlVdq2XW/ddddv3rzFUkstvcjtY+dv1Khx/CP27bXWarXRRp3TnL6Pjz+e/Oqro95++82Ii6kM/Pe//+3Zs2fK2vPPP9+rV69UBK+++mqcZ1LxxcknLtw//PBDfP34448/+eST6KIaOnTo008/ndVZaNCgQdH0SoWJ0+Mhhxyi0zkrAmEdOOecc1IlWFiFcPPNN0/1yGmnnSYQziuC3DHHHBN9FlVN1QI1btx4wzl+/vOfT5w4Meqxl19+uaYt9UPXrl2PPvroaNmsscYaNek0qbloVUdKbD/Hvvvue+mll0YJ8bzzzrvmmmsSFF+zZi26dNm8TZt2yy67bCpYHB2rr75m/Lf99rtMnjzpP/956qOPPkx1p2/fvtF3k4ogfm388gcffDBVrDj5LLfccmlOR1V076Y5dzlFqyCC4ldfffXWW29FOLzxxhv1xjmf0wAAEABJREFU8NYzAmGpRTt76623TmVv2rRp48aNW+C36lOFMM0500WdcPTo0Snf4tR/+umnDxgwYO21165hfWOxRIOgdevWp5xyyrHHHjtkyJCLLrromWeeSVCZonkUUXCDDTbINgcuTPyV5s2bt2zZMkExNW68XOfOXTt02LgqEmSuQYMGa6yxVv/+h3722adPPPHQJ598lOpCNMNWXnnlVATxa+OXV3QgXJhoGDRp0qTLHEcddVT08D7yyCNXXXXVa6+9lqh8JpUptWgQp0qwsPGi66+/fpwRUv1yxhlnpByLKPjnP//57bffjkDYqlWrYqTBeUXNcJdddnn88ceffPLJ+nQ/KnkQB8uZZ545YcKEK6+8smPHjqVJg1ACzZu32H33fY888rjNN+9ZpDQ4V1xl4s8dcMBhvXv3WXrpRQ9Dzdy222671FJFqYjEry3/KQMLV9XDG/1iUSeMWLjNNtskKpxAWFIrrrhi3759UyXIyXjRKvvss0/VuIgcOuKII15++eXTTjutRYsWqYQaNmwYtdmnn3765ptvjkZ2grIXrZ84WP7whz+stdZaxe43gZJZeeVmUbI78MAj2rZtV8o+jqgWbrTRJhELV1pplVRC/fr1izCTiqZt27bR6ZnyoaqH99FHHx04cOCaa66ZqFgCYUkdeOCBddIZVgt5mFFmrrgE7r///ilnNtxww6jRXXvttXH1qqvW7bLLLjtgwIBoZB900EEJylWUsocMGRJVwTo8WKBIWrRYtWXLNepqx15lleb77HNAPIdUKtttt130zqeiqRo1mvIkLuX9+/ePk6RLeeUSCEvq0EMPTRVi6NChC3y8XlYIQ97OYlEYfPzxx6NGV6RhMzUXrZBoZP/973+//PLLE5SfP/3pT4899thWW20lCkIxrLBCk759911llWap+FZYYYXo147iZCqa6Pcvxvyl5a9NmzZXX311pcybyE8IhKXTvn37rl27pkowYcKETz/9dP7H4zS3ySabpPooPpoizTlWhiJ6XXHFFWU1uqNRo0bHHHPMI488YswJ5SP2xtgnTzvttKZNmyagaJo0abrHHvs1bVrEwl2Vvn37FnW8aJWIRlGHTPkTeTtOmOedd16i0giEpVNB5cGFjRfddNNNK2XIay0cfPDBqb6Lk/VNN9109NFHRwBLZWbJJZfceeed77777tIstQTV22abbaIwGPukmWOgBCINbrHFtsU+3LbccssS9O80b948t/OsLLvssieddJJMWHEEwhJZYoklDjnkkFQhcjWjzFwDBgxI9VqkwYEDBx5wwAF1Pkx0YeIwiVLtrbfeKhNSt/bYY48bb7yxQ4cOholCybRt265duw1S0cRFMAJhUceLVmnYsGE+R41WiUx45JFH7rXXXonKIRCWSJwaVl999VQhFlYhrJQhr7Wz7rrr1uNVEKrSYPmXO6L93alTpxtuuEEmpK4cdNBBV1999dprr52AEorLU9euPRo3LtaiF/vss89aa62VSqJ9+/b5HDVapUWLFr/73e9MIV5BBMISqazzwogRIxb4eP2uEKY5s1GneurKK6+slMFvVXXCyy67zLWE0ttll13OP//8Cuq/g/pk5ZWbRZ0wFceOO+5YssvKKqusUi9nZa+5jTfe+Nxzz01UCIGwRCooEI4ePXrmzJnzP96kSZP1118/1Wvbbrttqo/OO++8/fbbr4JuhYpMGJ9FhNgEJRRp8JprrjGzEdSVOPlvuOFGxZitoF27dptuumnJBoEvu+yyvXr1SjkWH2Lfvn0N9qkUAmEpLLPMMltssUWqEE8//fQCH48zaarvokOr/lWljjrqqGOOOSYuTqmiRHzdfffd48knKIloL0ZtsFWrVgmoO82atWjRYrWUtd69e6+xxhqphDp27FiP70OpidatW1fQ9Bk5JxCWQvQSle00HvN74IEHFvh4hw4dUn3XoEGDCoruNRGdcyeddFJRF+Etnnja8eT1L1IaZ5xxRjTgElCnGjZsuM46bVPW4uK+3HLFujtxgSLXbrXVVinHoki4ww47JCqBQFgKFTRedNq0aUOGDFngt0p2K3bdqmen73POOaei11eMJ2+VW0rgtNNO69evnxUmoBy0aNEy27lA27Vr17Vr1xJPGtyoUaOcjxpNc4qE9Xh2hvpEICyFCgqEDz/88Pfff7/Ab1VolWlx1adAePzxx++6664VPW9+PPnoXzz88MMTFE337t1/8YtflOHinJBPK6+8SrZzje64444tW7ZMJdepU6f6PT37IjVp0iTnk+tUiooZx1i5ll9++R49eqQKsbDxomnOUZ1yYPPNN1922WW/+eabVOGiQzRyVIlHyBTDSiutdNhhh11//fUJiuPEE0+MbuwELMjMmV9Pnjxp4sT3J02aOGPG9Pjvxx9/rPrWMssss8IKTVq3btuhQ6eVVlolq/7Hhg3/36+dPv2rlJFajxf96quvnnnmmb59+6ZaWXXVVbfddtvhw4en8vDaa6/95PafNddcM96cjTbaKEoXEV8bN26cMrXUUkttsskmibInEBbdxhtvnCpE1AYfeeSRhX131qxZKQfi5BWny5deeilVuEiD9ebuu86dOx9zzDFXX311gqzFkRJVaAvQw7wi8k2bNnX06JFvvPFqNcHs2//n088++3TEiKFt2qy33XY7RZBLBVt66aUzrBBGja7WRarp06dPmDAh2j8NGzZMi69Ro0ZlPiHfBx98cNscaU44PO200w466KCmTZum7LRq1Sp6qN98881EGRMIi2699dZLFeLmm2+eNm3awr47derUlA/rrrtupQfCOPnuueeexZi5O3oNJk2aNHTo0KeffjrepaqOz0ie0cW4/fbbb7PNNs2bN8+8bR1l9v79+wuEFEPUn6MKnYrpm2++GT9+/Ouvvx7Hy3vvvffcc89FI2zud3fdddeVV165S5cubdu2jSN39dVXj1KGgEpdiZP8u+++9fzzQ7744vPF+sH4qSlTPt977wOaNCk0TjRo0CDD61fU6KJSl2plypQpb7zxxuzZs2sXCEMc2pUSh+K8dNxxxz355JOXX3752muvnTJStWiZQFjmBMKiq5RAGOe7M888s5oN5m3B1G/RLEsVLooebdq0SZn67rvvnn/++T//+c+PP/74T7712hx///vf49+//e1vTzrppBYtWqRMdezYccCAAbfeemuC7ETlOerPqTiiqjBq1Kgbbrgh+tq++mqhNZaHH344vt50001zH4mCxr777rvTTjtFK6riFoyhcv3www9vvfXGs88O/uqrabX7DVOmfPHUU4/tttvehce5Bg0ym+Fpq622qvUdwtHyef/992fMmFHr+y9atmy54447VlAcuv/++yOQX3vttVldx+Ots5xP+RMIi65SAuE111xTfeSLFn/Kh4qeljOssMIKcfnJtjz4ySefnHvuubGTLHLLCy+88JZbbolwGM8hwzkbV1xxxd12262uAmE00KPiGq2KOJyjXNm4ceO5BZzoTZ85c+aXX34ZJaAomcZrL/HtImuuueZee+0Vz62quBTtnnmfXpqT5OMZfv3111HajaP4mWeeiUhfEf07sSfvvffee+yxx8YbbxxNk3hpc/eoeFHRRPv444+j8/6xxx6rPnFVIyrP8YGmrMXTi/f5rLPOilp6WnzD54i+lXgHIrIeeuih7du3T1nbbrvtoqq/wQYbrLPOOtFmjd0maiDLLLPMvNtU7d7xNd7qOAmMHj362WefjQRbu3c7ExtuuOHuu+8ezzz6vJo3bx57xdxVnar2ismTJ48YMSLOFY8++miqBFWvqFevXvGK4oOIjyBe1LyH8LfffhudC1OnTo1DOLoYnn766WJ8BJ9//uljjz34yScfpcJMmPDehx9+0KrVOqkwUTZPWejevXutl5OJPWrMmDHjxo2bNm1ardNRxKEtttjiyiuvTJXj3nvvjUPsqKOOyuQiHq2RzPuIyZxAWHQVEQjjIvr73/+++m1ef/31lA+VHggPPvjgbPe66B89+uija966irCx//77R3qM1nZWmTCaRz179oxL+/wt7FdffbXAuyWjsRU59uyzz/7J45G1jj/++P3222/ttdde2BC+eIHLz1F1a35sH03naK5dcsklRe1D2WabbY444ojIgWussUb1b3I0l1eYY9VVV910000POuigqnG/Tz31VHxGtYuvf/jDHyKu1HoMVZX5pzeYK17dqaeeuuWWWy4srcWLajpHxOBoTJ9//vlPPPFEvOeLFcCi5lyMhQfffffdKKRfd911qWDR6L9wjjioIxlG8zQVJo6UaORVdW3UZPaIqt07/lH1VsceXvU0Pvroo9hzoqoZDcdUElUHY/QOtG3bdmE7/Ny9IvLzgQce+Omnnz7wwANxaSvP7o/ox4mPNXLgIofZLzNHHMLxJnTr1u0Xv/hFfATvvPPOgw8+GPXnws8zs2fPHjJk0MsvD587VUwhosw4efKkwgNhVgoZLxr9aGPHjo3i3sSJEwtpGGyyySYVdxNd9LJFJ2wmlb0IhLX+CCgZy04UXUWki//5n//54osvqt8mWjlxBUo5UOlDRvv06ZNh0SPaUouVBqtEQzZ+KnqyM2lhVKmari2VRDS8okM3mgKnnHJKXBFrfkNXbLnaaqtFVIvm8sCBA+P3pKydfPLJkYEHDRoU0S6Sai0id/xI/ODPfvazF154YeTIkdEqTWUjMv+TTz4ZNcxddtml5rtxZIB+/frF/haNmGg31/CnormT7Wo6sbcPGTKkb9++maTBeUX06tGjR+TwVCvxnsTPxm4TJb5f/epXUXEtZC7ByF1Vdem77747uj/++c9/FnX+qvhb119/fTzzOBijVV3DHT6OxChKHHnkkfGDl19+ec33imKLZxL9BePHj493L97DeJK1uF80PoL111//N7/5zcsvvxy16J122ikV4J133hw58sUMz9VTpizezYcLtMg2SQ1F5K71uOuoij///PPxj7feequQ9ye67Xr37p0qSnSuRasvZSH2cEu8lj+BsLhWX331YoxHytaoUaPOO++8mmwZja2UAy1btqzcFckKGR4zv5kzZ1511VW1G3kVmTDqNhn2zcdFPV5dKr6Ic9GsP/bYYwuZaS0a3FEgjVgYwThlJIpyEyZM+Mtf/hLt70yur/FLOnfufOONN7700ksFtikz8ac//emxxx6LllPtao+xh0TRL1JuFBgXuXHmC1VXzdIcabCsRtdXpako8p911llZ7TZzVYWuOF4ilkSMr8nbvrhin4+dMzovaj3xT/xg1TwZpTl7VCOiYBSxo5F9+umnL1Y3UzXiSNl6660feuihcniB2frhh+9TwbbbbrtC1jyIA6eqrDdmzJioFqbaqho1mipNVoGQiiAQFld0C6XyFue4Pffcc/bs2TXZOCeBMK7Tmc/IUjKFDI/5iegQjTLUBRdckGpr8ODB//rXvzJcsKQEi/xGMeGKK67Iaj5NS4QAABAASURBVAeIauHFF18cvzMVJtJaNIsjYK+11lqZzz8Zv3DTTTe97777Fqu8lq3ILZGmTjvttAKnO4/X0qFDh9jrosBY/ZZx3svw/BwHS9QnDzjggDq8ue4n4qOMHS/qY4WkqRqKWBIxPnqOMqyKV+0S0UdQ+N1HsVd069bt3//+9yL3iuKpis2//vWvmzVrlrIWBcN4/6Mz5dJLL031wg8//FDDZkn1qia+TrXy3XffvfLKK1X/jl6eL7/8MtVW1Tk2OqFSRfnwww9zst4YSSAstqzuii6eaCuMHz++hhu//fbbL774YsqBKO2myhSdxFlNS/jpp5/ecMMNqTBRznr11VdTRqIttdFGG6XiiAb0XXfddcwxx2RbH47fFkXCiCipVuJZXXnllffee2+0J4q6FMFildeyFZWrW2+9deedd86qfhXll+jIqH4cY7yfGX7QcW484YQTyicN7rHHHtGDEJWxYkfBecUuFFXx+LsnnXRSKkzshE888UTkt7kTxhRuvfXWi72iGIvxVC+S7d13333ttde2bdu2qIdwdKbETvjMM8/U+Qq0yy9faL9SpMGvv56RChY7Uq1vdZ4xY8bIkSOr/h2dm1EtTAVo2bJlz549E5QrgbC4VllllVTGorl/xx13LNaP3HLLLSkHsr2zqGSiAzLDpsDw4cMLnzEimsjRsMukrzfNGYdZvEV+I3dF1agYtzpEo3b//fevxSxz8Wk++OCDmWfUhakqr8UxftBBB6VSicR72WWXbbHFFtm2laPjoJridhwpXbp0SRmJhmN8uOUzUjSqajfddFPknzpZzDAKehdeeGFcWWpdbY40G89/gw02SFnr2LFj8VYZWaAIJFG422uvvTJMttWIT3zrrbeOjq3Sd+vM1aBBgzXXLHQJu1mzvq310hdzRYdCIUW56BIdMWLE3P8dO3ZsIbcRxuGw5ZZbJihXAmFxlc+N7PN78sknf/nLX6bFdP3110+aNCnVdxUaCDfeeOOsitLTp09/5JFHUhbuu+++Dz/8MGUhmhpFmrY3cuZ+++1XvBvfo3hy4IEHHnXUUTX/kWjSRcMumnclbtZHeTwa9CXLhBGltt1222KMg91uu+2OP/74BX43wyMlzZl9ofBRwZmIK04ksar1KlLdifCz7777Dho0qBb9U9GIj12iGLMxpTknkOINMZhfHETRvRKdLCU+hCNLX3311XWVCVdaaeVVV22ZCjNt2pfffPNNKkycPAs5zKOLZ955QQu8jbBq3HI5twnnt+qqq2ZSUY8g/f33GdwRSlEJhMVVtmsKP/zww7vuumst6jaREw499NBU39V6Cdq6Fc3crCYxitgf7bmUhWguv/322ykjxWgpNmzYMA6HYh+t0ctw6qmn1nDih2jMRZOuGEWSmohMeP7555fghqtzzz23eDk8juKDDz54gS2wDI+UKVOmRDdZKgNVY54jiZWmGFW9aP5uvvnmt91222LNdBIBMuq6RUqDJRZpMDpW6urugzh1ROG9TsaObrZZ98aNC72AfvbZp999V+i4kp49e9Y6z8yaNSsS4LyPDBs2LGqGqQBrrbXWPvvskypH69atM+nLiKbmxx9/nChvAmFxlWcgjDRY84lk5vfUU09lPql6uSlwgbW6su6662b1zMeNG5fhokmvvPJK4UuoVWnatGlUflJliuvriSeeuMjNohkXjbm6SoNVolEembCosyDEvnrIIYcU9SQZxZljjz12/sejTJTVkfL666/feuutqa5FGhw4cOD2229fJ8NEFybe57/97W81jCVVg4dLWcErnuhMicOnbu9Fj3ey9HPMtG7ddr31Cj1x/fDDD++//14qTN++fddff/1UW9H3PWrUqHkfGT58+HvvFfSsohMqioSpQsTJP6vJ1b799tu33norUd4EwuIqw0B47733RhossHV+8sknf/LJJ6n+Kv3EA5mIDsiUhfk7Rws0cuTIGTMymCEgNGnSpPwn712YaKz37t27f//+1WxTPs3ijh07nnHGGaloov9inXWKu3p1o0aNFrj8V1Y1qDiRvvDCC6kMXHnllRnOypOh2JNjf67JSLnTTz99q622KqtAWztlUueMdzLezxquKZWJlVZaefvtdy786vnVV9M+/nhyKkyB40UnT5782GOP/eTB1157LcJqqq0GDRpU0KjRKGZmtQ9PnTq15pMXUlcEwuIqt2HT11577d577114rSYO7x133HHKlCmpnqrERklcZrK6LSr686JCmLITvYNZ7S1R2Cl2iiiq+Iyqvz2vfJrFkS5222236uNr+Wvfvv1PSspdu3bN6kiZNm3asGHDUl07+uij99hjj/Jc+jn25G233XaRMypFSe3QQw+t0KEZP/G73/0uw8VgCxFd0gcccEBp1idcdtlGO+3Ut0mTgpaNqfLhhx9Mn17ohL2x1xUydnrs2LHzTxo8YsSIqBymArRu3TpKl6nsRafGgQcemFVJI+oHzz77bKK8CYTFVT5LuHz88cd9+vTJcI3sUaNGRQ/cF198keqjwm9nL71o5mbV9RjN3GynDho+fHhWM/JH+7LSW42bbbbZwm7P22uvvY444ojyeYERnI488shUyZo3b/6T2TWiTRZ15pSFaOjMX0YosWjun3LKKQWu31hUkVQjr1Z/9YnvtmxZ6Ewk5eD444/fc889oxaUykOrVq0Way6r2mncuPFee+3fsmUGYzdmz5792mujU2H69esXh3mqrWi5LfCOieeff77AsVFxnJb/4hNRGLziiiuyugH1xx9/nLucI+VMICyuMgmEAwcOjG7yRx99NGVqzJgx0dKql5mwEgPhaqutltU8GRHeIsKlTGU1xjjCUrzSVMkiouy+++4L/Naxxx5b+DLc2erWrdsxxxyTKlbsMD+5EzL6TbKK3JMnT67ztQdPPPHEQtq+pRHt4F/+8pcLuyV1wIABma87UifiBUYHSlnNSRbRdOeddy7qBFFNm664774HrrZaNjdMfvDB+x98MCEVJnqrC5kq/Msvv1zgFTBSYoGrEcbH0aNHj1TGokfymWeeyXDm5xkzZrz00kuJsicQFte3336b6lSkteiajcttnOBSEVRlwgKn3ipDlRgIoxs+q27pH374IfNm7gcffJCYIz6mzTfffP7HI3cVPuXA1KlTb7zxxqrJRdZaa62oVzz33HOFjBKPXoY+ffqkSvaTpUoiPmUVCCdMKLTlWqD+/fv37t27IqJUFBwWttBRXKFWWmmlVPkOP/zw6HtNhYm+s0suuSROEVXrgp5++ulxnS1kBbxqeqAK16LFqv36HbTKKs1TFuLK++KLzxdyn16a0+MTVbhCroZxtXrwwQcX+K3CJ0iL808UMFM5iWPzF7/4xe233x4ntH/84x9t27bN8JQSEfqmm25KlD2BsLimTSt0ZdVaiwP7N7/5zTrrrPPAAw+kYoprVZxNrrjiivIZH1u4Ovzgai0+6wzrHilrWc0ymuascpYq3ALbBNG4L7DG+/rrr++5556HHXbY4MGD05xmTRyYW265ZcTCQiq01YxxrQhRdJ13SegMh/NluFfXzkEHHZThgopFtfTSS++1117z388Wu1bsYKnyRXkwjr5CplSJ1Pfss89Gcebkk0+uqlC99tprF1xwQadOnf785z/XupMudvj4ncWYMXiDDTr263fwCitkMwA7/b/mxMsfflho12Hfvn0LqZlXP8Rx2LBhBTYPonQZBcxUR6K19uN8Xn311b/97W/77bdf9CFm27v0/fffR72xzodRUBMCYXHVyVScI0aMOOCAA9q0aXPxxReXJth89tln0eKMbvgoTRTYt1cmKnEO1YhJ9WDMVU0Ue/q+KVOmDBw4cN99911ijt122+3aa6+dOHFiIZ30PxHBb+ONN573kSiSFDgRRcS/aEfG1Xf+b11zzTWXXnrpzJkzU61E5ChqCyZi1X/+85/IsU2aNIk3PN75eP+j1JkyEhWDeSfgXW211TLpOokusA8//DDVnYqLUnHkRmT6yYNRvIoSVqp8++yzT6tWrVIBonf1qKOOihA4/7fOPPPMf//737Wepm6NNdZY4HS7tRbHaffuW+6ww64Z3vA8efKkESOGpoJF708ht9RGlbKaOdVGjRpV4G0ykc87d+6c8iGuSjfffHOiEgiExVXKtTiHDh36pz/9qWfPnl27dr3ttttKP8Fp1CSjSRdXxDPOOOOdd95Jlax+L6rBwkTke+655/r06RPx7O6776568OGHHz766KPXXnvtK6+8staZ6ieiFfWThSUidhZy00s0Yq677rpq7hOOOkN0FaVaiaJH8YJHBL84Y0TgjO6kqo7keOfj/d95552zWvsk+koqpYy2WLKNUvHmDxo06MQTT+zQocO8XSHvv/9+Vl0hsSPtuOOO8859Ff/u1q1bhjXbOBDiVRx55JFVtY7tt9/+kksuyfAlVCPyeSGzMkY/1GWXXbbANFjl8ssvf/vtt1OtLLfccl26dEkZadhwmd1227t79y0ynNh22rSpjz/+4DffFHqCLXyPirxXzanyzTffrOYzqqF11123IuYaLVC0Qh966KFomiYqgUBYXMW7uW769Onvvvvuf//73yuuuCKaBdGz3qNHj7POOqvOF8WKDqE///nPcb7r3r37P/7xj1deeaWUqTgr9e+uyPqkSJ0d0WR86qmnIg0u7AIWZfCos2V1f+m8i2e0a9cu+nEKKfC+/vrrF198cfXbRPGw1uO627ZtG88wZS0+yug/vuiii+b/VnwK55xzTiZdM5FDym2qnsJFwzcqIZlEqdjzo0IbUW2HHXb461//Ore9W9UV0rp160LGK/5E7EhRSZv7vxH7C6yqzSvyUv/+/eNVROdI1U3LgwcPjrJ5vIQMe3MWqMBl0NOcGSyvv/76ajaIKBJX/Nol2zi3bLLJJikLLVqsetBBR6y77voZDkiJk2qkwSlTMpigLvau2MdSAaL7oGrI/cJEkbDAG2SKPeaiTLzxxhtXX311okJU/K04ZW7y5Mnbbrttys6MGTOihVTgPFelMWyOuf+7xhprrL766mU1/Vo1BMJyNnHixFQE48ePjy6V6hu+UcuK7ucoO6SCrbTSStGgr1qdKdrihcy5/91330ULZpFN9uHDh3/55Ze1i0bNmjWLkmbmc89GCz7qHgv77r333nvEEUfsuuuuqTCRmho3bpyyFjlz1VVXTXUkolQm6zRU9YPsvffe1ew/Z555ZuSr888/v5AidpWqHPuvf/2r6n/jaMpqCZB4htFls7AieXwrXuBJJ52U1dJqP1HgMuhxZa/J+iUvv/zy/vvvX7vLaOwtEZWffPLJVIANNui43XY7Z7suTqTBhx++t/CZRavE3lXI8ks//PBDvMnVb1PIibTKUkstVeZzjRZu6tSpV111VeHVVEpGICy6Bd7Sk0OT5khUgvpXTlmk2bNn33HHHTUZ3HL77bd36dKl8JZxRJS562d07txs5X9XAAAQAElEQVS5kMQSrcmRI0cucrM4F33xxRe1+3CjCdimTZuUqWh7Pf300wtc72uuqFxtt912jRo1SgWI5lfhn9f8okJSh2vBZxWlatIPEq699tooER966KEFvuSflKqilyGTOaKi9RllzOqXVorenHXXXbdfv37FuNc6XlQhL2TKlClRd1rkZuPGjZs2bVrtAuFP7qRdXPG59+q1TefOXbNdYnHmzK8feeS+CRPGpyy0a9euV69ehXy+X3/99SLPpXEijS7jAq+SUcbcZZddMl8MrEx8//33999//zXXXJOoHIaMQj0xffr0rMZSFqOZm9XNTpEiirEoSPRWzL1psHq33Xbbe++9lwoWEWtuT3b79u0LacREa/Ktt95a5GbR6K/1nE/FWP4x9th5BxEsUPTWF2nJnEzU4QKA6623XuFRKvpBogxbw5t8/vGPf2SyeMzcSV9j/1977bVTwaLI+fjjj9ek9RmVyWLcHx45pMCBr/GsqgYLVC/O8IUcwrXeXaO7ao899uvSpVu2afCrr6bdc8/ArNJg6N279xprrJEK8Nlnny3y1uU4kY4dOzYVph6PGo3jMXr6jjvuuERFEQihnpg8eXJWk+A3bdo0yjIpU4UM45lXvMYCJ3lboNGjR9dwPGS0BiKlFD5Hxdz2WRReVl+9oDWd4ynV8MkXsqBI5uEnnvYi1/GLrJLhdKNVokMhq8mQMxm0WTvz3oNaa3EoDRo0qIYbD50jFSyqtVUrQ3bv3r2Q2SDnii6DKEfUZMsoyNR6aqVqbLzxxgXOWhQ5pCabDR48uNaHQ5xwaneeadFi1f79D2vVKoP9bV6TJ0+6/fZ/f/JJllMMbLHFFgXelvLOO+/U5FwaVcQCb0ldeumle/bsmeqduDLGxfSEE06w1ETFEQihnohmbvT3pywsv/zy2ZaDIg1m1XSeNWvW+PHjU6bidy7WhJbvv/9+JqtuVnW3R+O4wFW5N9poox9rppC7Hwsctzm/muTYQqqaCxMpKKuuk2bNmtXJbIFRYctkJfdo/i7WoLXXXnvt22+/TYWZ2xWy1lprZdJP9Prrr99666013Dia8pkvmbvBBhsUmEN23HHHGh7CG264YaqtWixz2rZtu332ObBp0yxHXM9Z+G7U3XffGhXClJ2o02666aaFDLWI00I1KxDOK3a5wgNPmzZtMu94rVtVaXDAgAFuHaxEAiHUE59//nlW0+gtu+yy6667bsrONttsk9W8/19//XXmU/5EG7eahafm99577xXeppw7CHPNNdfMdpKGIsn8NrxIejVpVBVS1VygTz75JKuuk3hPijH5ak3+bib7TE1GGs/r7bffLnzA9txSVcTCwl9FTWYBmdcbb7yR+XSjLVq0KGQ9+pKJ/ovF2r5z56677rpXttPwfPvtN4899sATTzyc1TE4V4TqApeonTZt2iIHsVd58MEHCx8+3bx587gypvqianqq3XbbTRqsUCaVgXqiajRRgXdQVFlmmWUK6YeeX+fOnTMZG5bmXLMXK7zVxPTp0z/66KOabx8bx49kNQi2SZMmdTg3SQ5lWCGMPFMnTboIhIUXbKNTY3EbtVV7flbHcnQSFX4bZKS7yHg13z7bl1AlKm/Z3lxXDnr23Kpr157Zvq7Jkyc9+ugDU6dOSUVQ+HjR2CHvuOOOVCpx9qg3o0bjMLz++utPP/10I0Urlwoh1B8Z1lI6duyYVeAJXbp0iZCZshDlnernpayFKDIs1nw8hUztML+oE1ZEhbDeqIoEKSMdOnTo379/qkyLuxtHay+Twk7VkNEoPRWeN6K8X+dL3RZYmCo30T+1zTY7bL55rwzT4HffzX7hhf/cfvu/i5QGo1DfrVu3VGnat29f6aNGozD4zjvv/OIXvzjuuOOkwYqmQlgKJ5xwwl577ZUKE7250Y758H+NGTMm8zpJVuIyH2fnKFW1mEcxpn0vhnvuuaeahdHKXJyX4+qSyaTqrVq1OvjggzNZVbZ79+4bb7xxysjiDnKDn8iwlp7mrCcZp/fbbrstldB6662XVQ/LYhk+fPjXX3+dykmUJj7//PNERiINbrnldptsslmGi3NMnPj+k08+UqQoWGXbbbetw0VBa61q1GickVJlmjJlys0333zGGWeIgvWAQFgKkd+KMb/wSy+9dOONN95yyy3FmHRxcUVX4mabbda7d+/tt9++V69eddJYycRVV12VKlYEwm+++SaTyT+WW265LbbYIpNAuOeeexY4i+Zc0firf/cnZLUgBzX3wQcfZDUoOtrNO+yww+GHH3799den+m6FFVbIsGpUh4t2ZCuTCX7KRPfuW2aYBqMj+9lnB48Zk8G0zNWLVkfms16VQMOGDTfddNNUgT777LOBAwdedNFFmSxFQzkwZLQUnnjiiVQEXbp0iVpWdI4+9NBDdThYYqONNopcGh1Fw4YNO++886JCVblp8Pvvvy/Sh1UaI0aMyKp3IBoE8VHusssuqTDt2rXr06dPVjMuxKsrxqzxiyuKS4WvCR4tpKpxqgXe90ItRJ05w0G/kQdOOOGEbG+7rV6Gi44ulq5du2YykryGqyxUimynXalDHTp06tKlW1ZpMAqDN9983ejRI4udBrMdhFJiHTt2jOefKkQk/FGjRp122mlt2rQ5/vjjpcH6RCAshalTpz733HOpaHbdddfnn38+ijmFN1IXSzT0Bw0aNHr06EMOOaTEf7pIXnjhhcwXPSulwYMHv//++ykjLVq0OProo1NhDjvssPXXXz9lJF5dOYyuiXxbeJtp9uzZdX7vU25Ft0KGtxGmOf1il112WYa33VYvw0VH60S2bz6ZWHPNtbfaqncmE1x9993sIUMG3X33rUUdJjpXhY4XrRLPPJ5/KmOR56dNmzZ06NDf/va3bdu23WSTTS688EJjROsfgbBEFmutp1po0KBBtN3HjRt3wAEHpCJr2LDhEUccMXbs2IcffriQZc3KULE/phJ4+eWXsyp9VBUJoxcw1VYUGA8++OCsZkyJFnAk9lQEi7vuYnSOFv6i4ipb1abPfFlFFil60D755JOUnThYolV3zTXXlCwTFi76NRa3GZ1tbbxO9vwIPJnPCJr5yiilt/zyK+ywQ59MSp1ffPHZwIE3jhz5YrELg3P16tWrcou08czLp0IYH9mMGTMi7L377rvDhg276aabTjzxxKhhNm3atEePHgaI1m8CYYmUJmlEo/bWW2/917/+leHt4D/RoUOH11577Z///Gf8I9U7jz32WKpwQ4YM+fLLL1NGlltuuVNOOaV2A0c33HDDCy64IMP59z7//POnnnoqFUGku8V6nuuuu27hgXDWrFnvvfdeoi68+eabmd+MGkmjf//+t99+ewnmnJw0aVL02afCxGVisfpBwjrrrFP4np9tbTxi7WINul5rrbUqKLSXTK9eW6+4YqFLxVatOH/rrTd89lmWvS3Vi17LqFmlStapU6eSLWca570lFi76SqJ7NDp9ohIYMfWQQw7561//al3BnBAISyTqNpmvpr0whx566F133VWMdXKjWPTSSy/FmSLVR5999tnIkSNThbvzzjtfffXVlJ1o3V588cWLu9hapMFrr712o402StkZMWJEkTpWoo+25uNaozUZPaapYHMXP4wAX9HD/yrUf//738wXKI9MuPPOOz/++OM77bRTyk7scr/97W/Hjh179tlnVz0S/fSZPPk4mS9WOorjuvBbxL/99tuquYKjTlh4ESnSYKtWrWq+fSbl/Z+o9FsiW7duu956G6TCfPfd7EGDHinGivPVi2tTpc/LVf6jRskDgbB0Hn744VQqe++9dzRKMpysYqWVVnrooYcuu+yyyp0wZpFK+QEVVaSmb775JmVngw02uOmmm4444ogabh+t4cilW2yxRYaV6ohPjzzySCqOeJ4172M++OCDF6sBujBTp04dOnRo/CNKPXUyQUjOPf3008W4hzP2pUhN991332233Vb4NDN77bXX/fffP3HixCi2r7feenOXcY8KZ+EVwrD66qv37du3hhtn3hUS73/h4aFRo0bt27ev+fbRS5V5IIxjuWTDIzMXfcddu3YvsAc5rjj333/X2LGjUsn17Nmz0tdxjX24V69eCeqUQFg6AwcOTCUUHU5Zja+LRkO0XHfddddUr5X4Ayqeu+++O8OpZapEnfDqq6+OSFb93Q6xWbyN0RqOpnC245ajpBChNBXNOuusM2DAgJps2adPn+WXXz4VbPLkyVX35b/99tsFBvjx48dvvvnmSxRZPRslPnz48BdeeKFI7fioOe+///7xJ5588ska7ldzRe46+uijo0fv008/jWN59913b9q06fybZbIg54orrrjbbrvVcOOsukKinhZvS5qz386aNSsVpkGDBp06darhxkWajnLSpEkFvpCRI0cuUXy9e/ee/09HeXD11ddKBYjT18MP3zthQh0MgN9ll10y6aSoc3HFbNeuXYK6IxCWTlwCJ0yYkEqoW7duf/jDH1JhoqEczaZ6f6qKPviKXnBiXlE9GDRoUOZFp+iFjavvs88+O3bs2CuvvLJ///5z75WKzoLzzjsv9pNx48bF45nf3x8Njig5FnVas6iBH3744YvcLFrqUflMBYscMrdBH/tegS9ttdVWW2BTj+o99NBDGd5wO7/GjRvH53LLLbfE5ztixIgbbrjhqKOO2meffeYdpRkNwUiMJ5544r///e/od4vS2ZQpU6LzZccdd2zWrNkSC+9ViX6EwtNU/P7tt98+6pCL3DKeczzPTLpC5t6SFIk3k2Xu4/JUw/uc+/Xrl9WaqPMqvE+n5h1S2YrC4Kabbl7gLDtjxrxcJ2kwbL311iuvXOitj+WgZcuWccgnqDsCYelEEzCa0am0Tj/99EL69ddbb71oo6y99tqpvrviiisqd8zP/KJB+e6776YiWGqppWKPOvbYY6MSGEnmxzmiYf273/0uet+jBZyKoCqCpiLr1atXxNpqNohGZ7zMBZZrFle0g8eMGVP178jYBXYVRQI/8MADS7kOXv1w6623Pv/886n4Ikd16dLlsMMOu+aaa+66665p06b9+L9effXVSIyXXHJJ1N+iC2/VVVet4bz/o0aNymTxhhYtWpx77rmL3HniAMxkLsQITvHMq/4d/UeZDHyNlxDv7SI322677SIQFuPu+kj7Bc4REB1SRxxxROlnu2nZco3mzQtasOHrr2e89tqYVEd69uxZjA+09JZbbrlMuhqh1pZKlND111//5z//ee59ICUQf+umm26Ktkgt0k6nTp0GDx68yiqrpPruu+++u+6661I9En3wDz744K9+9at6cLGcMWNG7MMlWPUoYlUE3ZkzZ/7pT3+a/7sHHXTQ73//+6wmkIzm47Bhw+b+7xtvvNGjR48lChhkGw366NQ49NBDTQu+WCITRpsymuOp0jz22GPvv/9+JuWRjTbaKCrwJ5100uOPPz7/dyOlXHvttfvuu28mnA2YLQAAEABJREFUK9R9/vnnc/f8N998MzqV1l133VSYOHB22mmnX//613/9618Xtk0cuWeccUaRJoCNFxKfRYEvJIpd0V9w9NFHl3KFtzZt1ivwGtG48XKHHvqLVARRAL/vvtsnTZq4sA2ih64+jV2Kdlq8nNiXEtQFFcKSimvhHXfckUqrc+fOEQzSYoocmJM0GG6//fYvvvgi1S/R6z+3J75yRUfGf//738svvzyVRFT/qt630047rapmEl+jofniiy9Gl0GbNm1SRqIuNHz48Ln/G0XCAluBS8xZBy+T+S3jJf/zn/+MomW8Fam+i0D45JNPVuLogNhhIlllsujoEv87EU6c80888cSqGfAjB/bv3z/6Yt59990BAwZkNW/HK6+8En9l7v9G11UmL6HqyD3zzDMX+N2obd5zzz1xgCxRtAWZotRc4AjeyNvxPj/00EOFV2K32WabKETHIRxl52o2W2aZZVZfvehLpBTP9ttvX5+aKEb+U7cEwlKLrtZUcuecc85iXQhj4+gwzkkaDNEvm+qdaC9GhinqLVIlMGnSpGp6/YshmmVRGz///PMjs1WN6Lv00kujiZzhRHbffPNNpNx5H7n77rujVJIKM7dZHwmnJneF/cQ+++wTrf8odIwePfqII45YddVVM1+/uzz97W9/q9Cy6gMPPJDhakZRIY/IdMkll0T3R+z506ZNGzhwYBTGmzVrljIy/1zBI0aMyGTga5qTCf/whz9EwrzwwgvnZtqomd9///1PPPFEPFK8NBieeeaZwj+LeIZbbbVVPNuIc4u70k/Vi43c+/HHH0fkjsN5xRVXrP5HmjZdMf5LFatHjx6lHG9VbEaNUrcMGS21KAVEE7PE8/WtvPLKcXV5+umna7h9lEfysyrOmDFjftI6rzei9yEumQceeGAmY71KL4LTv//97yKtPViHInRFApz3kUjvcWbYYIMNCs9g0ayPbuboO4++gNdffz3qkC+99FLk6nnLMpEbN9lkkyZNmmy22Wbrr79+69atmzdvXo9XlKlevDM333zzySefXHGT18ehEYGqguZ/nn+u4CisTZ48OXbFlIUIVBvMceqpp6bSir0oip9rrLFGKlhEu4hze++9dyTM6J2JfP7GHPOOKYh82759+8jqnTt3bteuXRzC0YG7uOmoWbNVl122UapM/fr1W6zlRspf7L2bbrqpUaPUFYGwDkQz/Yorrkil1b9//xoGwrjSLPAeqvrqggsuSPXXcccdF63/aPenShM1iqh0nXHGGal++eGHH+JInP+Sf+ONN+6yyy6ZTOuf5rQtVlpppZ5zJBYlCsJx3osUXdQiUjFU0D2QC5wrOA6EkSNHRiO44t75+WX7WcQb0qJFi95zpOJYbbWWqWJtvfXWiyyB1kQk7c0337zAEftxnY2GROErP7ds2TJ2IYGQOmHIaB247rrrok80lVZ0p9Vks6ZNm95zzz05GSqW5kwXftttt6X6K65zZ599diWOiIvKbVSqU70Tvf4PPPDA/I8PHTr0mWeeyeR+KhZXHCZnnXXW+PHjU6WJEPLcc89VxD2QUale4FzBxV78o2Tis4hwmypEXOVXXLGCF2zo0aNHJg2VSF+Fz+IzatSoKVOmpIJFcXjLLbdMUBcEwjowc+bMhd37XjzRbRn934vc7JRTTinSPGzl6dxzz633TfBHH330vPPOq6wm1/vvvx9pcO56ZfVG7GyPPfbYwgbBXnTRRe+8806iLkQgj/e/EpPJX//61/Lv8Ynm8vXXX7/AlnfkqLFjx6Z64aqrrvrkk09SJVh66YaNGlXqeNEBAwass846qWCzZs3KZOq1wpcOqhJl4W7dupV+9RFIAmFdiUvj6NGjU2l16dKl+g1WWWWVE044IeVG5I1oi6QcuPbaa88555xKaexG6/boo4+uf7cOpjlBt5pppWKHjDNDdBgl6kJlHSZzDR48+KabbipwYfSi+v777++9997Ytxe2wV133TVjxoxU+eJl3nnnnfF6U9lr2LBh48aFDnGsK1FGy2Q92DjY570zsxBvvPFGJoX6tdZaa5999klQcgJhnfn1r3+dSqtTp07Vb/Cb3/xm+eWXT7lxzDHH1KfF6Kt3+eWXn3/++VOnTk3lLdLgcccdVy/TYDTZBw4cGJWoara54IILKqVBWS/FYRIFt1IuBJeJM84444477ijP3SbOsU8//XT117t426s/LirI6aefHq+3/K8sDRo0qND7NqOAFmW0TMaLfvrpp88880zKwrhx4zLplIk2WLy6BCUnENaZuGYscBXg4ql+voooD9ZiucLK9cADDwwZMiTlyUUXXXT22WeX84qLb7311i9+8Yv7778/1TvRQHzuuedqMoPRhRdeOHbs2Px0VZSb3//+93/605/Kv+vkJ6IbpTxzyJgxY0444YRFZuwKGmxZvXill1xySSYDCItq+eVXWHrpCptWt0oU0Nq2bZuyEGfarHp/Xn755UwGF0TQNWqUOiEQ1qWoyJXyBrbqp+Q69dRTC58jq1LMnj072k8pf6In/vDDD3/77bdTmYmG7IsvvrjnnnvWy9pgqnGzOM0ZODpgwIDYPlFHouskzg+VNRVT7Fqxgw0fPrysMuHrr78ez6omNwPfe++9//znP8t54GvNxUns6KOPrtDFLcvflltumUlemjlzZoaTAD355JNZTRbYunXrvn37JigtgbAuRe/Uddddl0ql+jH3P//5z1NuRA9u4euAV6iov+2xxx6DBg0qnwFm0QqMA6F37951NYvMrFmznnnmmeK9IdE0XKw5cmLLX/7yl6NGjVInrCs333xzv379hg0bVkEfQew2P/vZz8pk0tF4DrEDR/dTzYfklfPA18UVmTD6FMq/TlhxqsaLZjLYNfpQosMiZSerXrxoqlkuiNITCOvYb3/725ItQVHNhXbrrbeuiJWsMvHOO++ce+65Kcei4bjDDjtccMEF5TAu7t13342WU/RH1O2NW9GMLtKIu08++eScc85Z3Mrn0KFDo074n//8RyasK/ERxGFy5ZVXVtDw0Ti0d91117vuuuu7775LdSeuNY899thuu+22uHcGFnvga5xk4khPJRFdb4ceeuirr77qEM7QwQcfnNVirdFP9+CDD6bsxNGXyZRgDRo06NGjR4LSEgjr2JQpUw444IBUEtU0uKNklPIhrs37779//RiYVKAzzzxz5513jlJhXbUd41O47bbbojOilHXyhYkd44QTTsh8oGa0OU4++eRq5lesRjQv+vbte/XVV5t3tK7EOfP444+v28NkccVz3m+//eLo/uyzz1JdiPx8xRVX9OnTpxZjJuPJ77333o888kgx6oTxyy+++OJx48alUonqaOw89957b6XsPOVviy22yOTeljjhv/LKKylTUW/MqluzdevWNVw7GrIiENa9IUOGXHrppan4Jk2atLBv7bXXXikfLrroopdeeikxR1UNJJqPI0eOLOVIrVmzZkULe9ttt43ekPK50yYC2GmnnfbWW2+lLESD4+WXX47+7JtvvjnVVjQvomYSh2d8QOoMdaXqMDn88MMraBDvhRdeGL0JJc6x8bfiL0YEOvHEE1NtxT4fp4Ubbrgh2267jz766Le//e3vf//7VFpxfttnn32OOuqod955xyFcoHbt2m266aaZjBeNvSvzroGoN3788ccpCyuuuGJ0lSYoIYGwLEQztARzSLzxxhsLfLxDhw7RHZVyIN6Bs88+O/F/RQd2ly5doj8yGr4R1VIxff31148++uhOO+0ULewynGg+ntshhxxS+MwcUSS58sor44qeyZzmjz/+eHxAp59++sSJE0vWpowGUyWu0l48N9100yabbBKN+xIcJgsUSenTTz+t+fZzu3uGDRtW7FgY3UnR/RGZOZPjOl7pz3/+8+gKySREVcXU6FW55pprUh257rrrOnfu/Ne//rWUZdsZM2ZMnz491SM77rjjmmuumbLwxRdfjBgxImUtq9vgjRql9ATCshDNi/79+6ciW9j907vuumvKh3iT66QlVxEiFsYVKFot0XaJ3vRsg0e0F8ePH/+Xv/xl/fXX79OnT1ZLPxVDNGe33377eBNqV6CoKn5GkeT444/P9q7IqPmsvfbav/zlLyOvFm83jlcddbAzzjgj+okuueSSxP819zC5+uqrY5cudl09DsNPPvkk/uiBBx7YrFmzK664Ii2m+Nnu3btHTrv77ruLcTNkRI7Y4aM7KUo3kZlTdqpCVHSsTJkyJdVKtjG1QHE2OOmkk9q0aVM1v1Tx9pz4RJ5//vljjjkm6mnx6ad6JKvxouH9998fPHhwytqbb76Z1ck5oq+5RimlpRLlIa4Q0YK8/PLLU9EsbKhkTjqiqkZ8JaoV++GRRx4Z/9hll10GDBgQTcm11lprmWWWSbUS9cC33norym7RUqyrGURroapAEe3Rs846a5tttmncuPEifyQa7lFPixZGtF+LGnf/MceGG2548MEHRzM3Avbyyy+fCjNz5sxJkyaNHDnykUceueeeeypuWfbSi5352GOPjX/EB3HAAQdst9127du3X2mllTIZzBYfx+eff/7GG2889dRTDzzwQCYHzjNzxD/ioN5333179uwZ8XLJJZdMtRJ7e9QqX3nllfvuu+/mm28u3g5TdQ9ndE9Eebxq9bkaPucIRZEAI7SXWyKKV3ThHF27do1L0lZbbRURcdlll00FiI8jioETJkx44YUX4mQbyT/VR5Fvu3TpkrIQ79jYsWNTEURvXVwIWrRokQq28sorb7311tlOewPVyODqRYYef/zxHXfcMRXB7Nmzo2stvs7/reiBbt68earXrrrqqnwuPJiJqCFH9ojWWLRdWrZsudRSSzVq1Ci+zrvNt99+Gz2jkQAnT5783nvvxXUx6gbxNRXfq6++Gu3yVIB45tFEW+Bw4hVWWOGggw7ac889409Eiz/C4dxGfzTcox02ceLEiFLRCKurFRSjZdm7d+/4us4668SnE8+w6gP6yWZRkYgnHC2h+Iw+/vjjOOqjj3zEiBHRT1Saj6neix79bbfdNvpQouW62hzRk7LAzyLN2XmqhnFGsor0MmGO+CBefPHF0nSdzH22nTp1ivbrqquuGlkrnupPElfVbhNfY5+JSt3rr7/+3HPPxXWqTm79jWNw9913jwJ+nIjimjXvWSjezDgY4+QzevTo+++//9Zbb02VIzoU4kXFB9G6deuq3aZhw4bzd8PFa6yaXyoqvV988UXp9xmgHhMIy8uKK64Y/ZrR65+yFr92gZXANdZYo96vnztkyJC43NaP5a2YX1EDIQBA/eYewvLy5ZdfRmdhVhNVzWvYsGELfLxbt26pXnvrrbeiU1kaBACA+QmEZefDDz/s3bt35ndlvPjiiwt8fPPNN0/115QpU3bcccdp06YlAABgPgJhORo7dmyfPn2ynUgwh4EwqoK77rrr+PHjEwAAsCACYZl67rnn+vXrl4SjrhcAAAnMSURBVNXU/1Eie/vtt+d/vEGDBt27d0/10ezZs/fZZ58XXnghAQAACyEQlq8HHnjgV7/6VcrC888/v8DHN9hggwXOgFfpvv3221122eX+++9PAADAwlmHsKxdddVVP/zwQ3wtcHmrXI0XnTlz5k477fTss88mAACgWiqE5e6aa67Za6+9Frh+YM0tLBDWvylGp02btt1220mDAABQEwJhBbj//vt32GGHQuYdzUmF8Msvv9xyyy2HDh2aAACAGhAIK8OQIUN69epVu/UJ33333U8//XT+xxs1atS5c+dUX4wfPz7eotGjRycAAKBmBMKKMWbMmM0222zcuHFpMQ0fPnyBj9enNPjoo4926tTptddeSwAAQI0JhJXkgw8+6Nat24gRIxbrp+r3DYQ//PDD2Wef3adPn0KG1AIAQD4JhBVm6tSpvXr1+stf/hJBqIY/Uo9vIIx3Y6eddvrjH/+YAACAxScQVp5Zs2adeuqpW2655fvvv7/IjSM3vvTSSwv8VqUHwjFjxnTq1GnQoEEJAACoFYGwUj3//PMdO3a87rrrqt9s9OjRM2fOnP/xJk2atGnTJlWm2bNnn3feeZttttmECRMSAABQWwJhBZs+ffqRRx65++67f/LJJwvbZmHjRbfYYotUmV555ZUuXbqceeaZUSlNAABAAQTCivfggw+ut956l1566QIXr69PNxBGqfPUU0+NNDhmzJgEAAAUTCCsD6ZNm3bSSSe1a9funnvu+cm3hg0btsAfqbgpRp999tmOHTsu1mw6AABA9QTC+mP8+PH77LPPVlttNWrUqKpHZsyYMXbs2AVuXEEVwnfeeefggw+O1/Xuu+8mAAAgOwJhfROVtM6dOx900EETJ05c2IqFbdu2XXnllVPZe/XVVwcMGBCVz5tvvjkBAABZWypR7/z444+33HLL3Xffvckmmyxwg65du6byFoXNc845Z/4RsAAAQIYEwnrrm2++GTp06AK/1b1791Suhg8f/sc//vHBBx9MAABAkQmEeVSGNxBOnDjx9ttvv+2221566aUEAACUhECYR6NHj27Xrt0qq6yS6trnn38+cODAO+6449lnn00AAEBpLZHIq6gT7rzzzrvttlvpbyl8+eWXn3zyyccff3zw4MEJAACoIwIhqVmzZpEMd9lll5122ql4ZcP33ntv0KBBkQOfeuqpL774IgEAAHVNIOT/aN26dfv27TeYo+ofERfT4nvrrbfefffdCIFVX0ePHv3mm28mAACgnAiELMJyyy0XKXH11Vdv1apVy5Ytl1xyyfm3mTVr1ueff/7ZZ599/PHH77///sSJExMAAFD2BEIAAICcapAAAADIJYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABySiAEAADIKYEQAAAgpwRCAACAnBIIAQAAckogBAAAyCmBEAAAIKcEQgAAgJwSCAEAAHJKIAQAAMgpgRAAACCnBEIAAICcEggBAABy6v8DAAD//99q5QEAAAAGSURBVAMAi2y67HphgHEAAAAASUVORK5CYII=";
var BANNER_WEBP_BASE64 = "UklGRigrAABXRUJQVlA4IBwrAADwJwGdASqwBHYCPhkMhEIhBGI0BABhLS3fj5M8vWQo+W+27cS/0V/nH4r+Yz83/nn91/WH+p/+b/BfIv4n9I/OfxV/bXhp/u7/A9D/4V9O/pX9e/X3+3/+X/Z/D/9x8HfSr+W/9m+QL8K/in9T/tP7Ff1L/q/7bjmdN/y3oBetfz7/C/5T9i/7/+1Psaftf5Ve5f1x/uv5T/3j7AP5B/Pf7v/cv2Y/sn//+jf914Iv3z/Z/s38AH8e/qH+J/wf+Z/4H95///2g/vn+Z/xv+L/4v+I////u+Jv5H/df9b/kP9P/1f8h////r+gn8Z/nP+I/uX+S/4n9+////J+772Kftx/6Pcv/W/78gf7L6qiZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcDdPdiXA+G7xQ78V2njoJJnaUVtv6kD6LqNs/3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbJFUCg3yib1u3ly27uZqIQaLZkKZqrmupOknLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2U42vyVxGq5gLGOsmN95kiX/Cg7dTlRSOcITvrPVrIPmtg/8EoG0JJvZOWB/iYXg5jXRvSFZ6Ax8SyuK86ET1QUoPfKD8TXz7dPA5r9FAQwGhzfjVE2mzRWG746yzEypy3DfB9pshb6A8FZ3VNfThvZCMcZ8GT0nSGL8+DxWtKS7r+GCUDcN7VkgIi54INdfic8Be/v8A+GPn5z41zv7QfcGMJGallfImjR6SFoS5N9GJ5EAsDgSLhiotCLx5HcTKnLcN7f7CISEYtHyF+5WR6fEzHaJ4mUt4eBM3IjKMyVFdLfakSd/f7HR0zctBkeQBGrb3sCoJ/fs1f/4lDF7gMC/mgqZr3FDS3whewlB8tDyLc/mTBPAtY6Qj6ooJcGY6Zqzo//dV98Als6tt4D62d7mf+CF3W0p+JkcFhmbv/gukYrP3U0PUWZOoaif2teQgKm9nM0dBp94VcGuo4/tecwfiG1re0Nt4FZGdl3c92USj/VwN8/wSgbh2O06QRUARz7HJ36At4Y+d8AoAMOkTK2D968by+7JxKlrT5yYUt3C6WeML6vhHLgqHN4MtTqFXAqv++wO/5J3c6cF4+PaoUGnT1CdweYkud1fRZX5hiqk2DhX5lmxkV5rmU5hAftBlfiRDo69vDtUvi9In9JYMh8Uu+8lDUD5OJYRHjcn4XrEVcxfBC8iIe/ZBQvf46WS80X5Za5c0W94rsvyRcNy0/ISh21sqctoTNsyiwtuch1a+mUBiR9wuzwLhP6972UrcDM2eqALhJJCixik3ELgHs0SGGQjmtZISPKAouDVRNKzseJKk2SRokNyv1z/UZVZzM3JoLSyTGfUDU7Yd+EOuYk4+9nKbeB9XUh7Pt15VF5U3HB5Qo7fq0+L0p4eixwaj8LpXDn5PliOE+EE39JRSmDPH3f87ZPoXQVuIBJE5YF+b9nDc6E3aZC9sF48X1VEypyw0OcFdneq+EG55k8ofz+JZEroiaJ2uJaCwfa0z78X3xfYaW1IHoqZ7VdUq4JQInsK/wywUx6lLIxOKTpaxopVkrHtjZPpjHACLB0+UZEOLS2ocjQsxrAbpbRwghfwyLKHHqoLGXwYuJTKBe/wzOQjzSLjK036LD6F1rHgV8eInERxr6TFLHOP608fvmcl1fUIuEMQOvV4fDVc7VpQsR7Y2ah2Kd/glA3Dtk1NG+DdW+8h/QctgatYhsggrqdmRSr9w7auDModtbKnLcO2tlTluHbWypy3DtrZU5bh21sqZLnliw6ni5SeKHFohrDcO2tkSkiwbxQB16O2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbWypy3DtrZU5bh21sqctw7a2VOW4dtbKnLcO2tlTluHbJAAA/v/8RMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADv0fIMTesrJ1AeCzeFZFwRRLUKINuTGIAxaoy/JoX6cp9PRei6zEqKk7Uxk3LJBB0NAaJ2O8iCy9GiCuae2sIZzEN5l4dkxK3tTHCBI0BSW0QOtq+oAJpe/Fbp8tQGOoVdmEhJZfr16a2pbAF7xXkftXTCOtI9mbx63FMw8oBPipBxyhpTBbQj3N0fKJGgReCw7JWF1ARyPY+AwBMk8Kjyiog4fT5Oig/4wZWcfzB98y0vFASLkfqbMqR1E3Cd6wnn1c1lCI6tkwXaTQLgJ7sV/XrS1OcwjaJHT7ce0HJe3R/brduEvKz50ts5Sx9vB2eOhgIi7G8jK7vJZ4dj1mq4x9lkv0AhpZl1abvhzb1lQTHX2zjcc7Zuol7nxeh9PLugndkjFIEcSM9n10L24ueCPcwABQqedqoCJD1GkpuWiOhoz9zypV5ZsOCZCxr+6ncuQI2N/BPPFitponx+DJRQt90pk+eh0Y17toPRCZJ8bs9jdaDUed26h9v76UTip0KoJVJ4D5zCp8g3Geac2Yb9zSl78w032TKM82rrgPVFj02zr8g/ppkOBn/skqHZlHCqp6G7/t8HXeMnCEzr3cdwTWSgk5d7rWIAWuifEkTRDrQMSWuv+pitUeJlaYmh1DBhXis0Ybk1SC1hVMC7Az4L5U2HdLYKCGS2Hbk4fpkMqhjy7CP1sfgKBr/9lePJ+qKPUhRA+IAB0BRtvGEzQbjokSAiZhq2ajowpDKdPh/4aZ6nXzL73OAp109wWUWbghB9Fzdo1EOge6Sa8rE36iHuXoMa7vhK8U3UUI6uLchGneUhFezb/ruD3RCubRDy6xClgHDBieNwqar4LRX7vnmtNUGeDFnCoOcGLXDTjIE89yFL22HGdFH3q/dKd+EHIn8uSYtFzTQ1qRDGCA0jbJtMnJL6fkSABg6VP0G9PnUfA8YmAmVcdqvV/I3ABjxg4ECkxyYhc2YmEO5WgIl+JDHEMzP6XHxutHGGAhBOB3bQ+dShO5WvF19LiG20LZVlEy4ihOF0At0QumGKOrV7qbBHDhWar8FQ4Wp2WjZHu4ErRimfUfQWnMaSqM6yILCLKkqU+PJjNeAEL84Tf/EdYzjX9GnDn7NBZxf73pcpSJVj9ePj3dzoMQyr3twQn/ZyUV5TE7GNsDTTLCKKNhgnVg27nl9OYMCyw+txgVBIVuZ5ICflxqWpkav450StcMXYMIK0AMtPkQg2EIEuDuy8ETAzUCGqm1PGWsR7ik16JDHdBoDbB9uMa47JVlmnPzAiPyDyQjTbg77YBXPkU2hnYfE62odfUyFD67YVORUC8cmebafhzioTfTbYT26iw/QTt6lu35Hii0gLTPMcXmHzrpctVMajOhZ6RtXYb6mIHfZbo1PhDQUJeotZBtG/I0SBWiKuR/yCtFB8f657pFllZDWACEmBrjHi3M97sibGIkbrwuIPCSiaHFWnaI6S/kd47HDyTB1OQUXlxVNxVbspGeIZ7nPNhZ7o81wX0Cb6S3fCtzjs2NsTKfyfQ603+4D6XNTJO70QNV0a+Gp8yf3Htq7KJe/24hREsFN8g6zI3SwnSEuY/TwH8MKYHbhvBturIht/KsYwXp41d7W3nOhvRyoBdmkRGUfA3lA2WBDfbe0ZU3rRB2KXrcKWc6EONaOOetSS/K4uIwlg8mB3hNWuzK39LsCzzCzNw8nlw6P68s4P4PtZmlgomZFfI9sB6Jg92nh3o8I9CM4cngZky7STHpULFnx5ad/JGO3L4dMly5/PYU9mAyXSQBaH1mBxy/Q94YRgSuvMvX8EaQ5laIePrPSEX0WsvO871oaOBykZJ4FyroHlN7TjICS+NpKJMPwcYNzch2OdqIkl1RFRO0X3pSe09zAXUYVEAjm0CIExAAEJtsXu8FXmc45OADbiGUz/sg2jthgMDi5Xh1EKn1kBF2xlPHEX977lDbS7iIuG6os+lENxABdRr1mm9GJFDFmcHjviOZuCbk9WXgpqTOZSnvsHXVQ7ucWSIOVHqviL3Cxt6HZO/UIHhwsn9CDfJ5ngpgj32cSksZlgHCBBDY3s/I6xQQBWDatlAezuoiP0f6E7X8FceupCfdD07nbihA5sUpiJENo8+jG2j+KvBw3AWnV9Qwu63MxT40Obxt8iCIgaBil5a89bXVA5/+lw/P+nK8WApWRgjVGgfxzmU9nVzDWMngTQq8Zc/XC2AKLp1ll4lU3B9DKN26M6gK/fTpoqAwOqTEQHKTlMK2G5AziQspRxUZgyIRch39NUrqBTtSs3U48y686elgqeby5vPzXqdsp6Kdi8eiOGTBbYrTC/CV4RyYmxGpsi1avsnXIV56Q70bFJAN0DoQRcYVPUaa2fQ1ItCQCDyyXVNmwCKX+F2fsN58MKp7bsgKiPBlsnC0hzwaQ9Fp2v1FeMvltdbEjiNQmCFbaHCAvZ7g1t2lVwuvIewCjQSa8Rl+9bUSofj///agLzGXlpk2LXy5XUMYwSJ8lQIerYgAhxHexFQ1WIrCr03nPUL8LLU9DobtFAbyQSnH/sHiG47wIMV+TB9h2JWPdKVPpPe+9a/P5/gyEhwD32E7Fdf4DBQ825YGLkHf0bFmn/CAZs2+/lFdH1AVOGSRoyuk1TwiZtIq85huAT750UKzB4I2KDZeNM1USwJSqcHLWz4lkaVaToCgLvIERr6VlKAF14o0LGhonsDfGvL8ERjWUik2Lfz8xwTPeb7pmg66t+McMIRxNHOI2aDJVlGQpqBd/oKeAmqkA27z1nf51OYr+uV1MNf+zDZcYoCaP/1I0wjGTt9kn++am3+SBqkNMJtEw43cqCgoyaMwC3dNe0JNKxPPS1QYGGMGNiwb3Jpp5jZ7iAgokRFQnTPaKapzlKAM7CwEdFbYECZxiaiRYFIWKIPhcgWOfDra/+b8YFuiQxtOtt+WTIYl0VdA1HqghRwvJKDC7uxa+IHcmfWWiCFCPwiN7/fyp++E9f6iNL1gI8CqoaNlTdVjiGZxAQDGfrQ3T5yU8jxVIz+sxPljuxZSe0gpn1lChNSB/p09geAtMQGHD3rvCm/pEB2lVSFac/1OU/L4s5G24MF53gtVgQ2pOz1fOikiteq2CKO1os6I90PoF96wrO1FrM3HFrCucPZDzjsvWLtDvHp31VYcCrtqFmla6eZsghWI9TxVXCVLm2I87z0/UHXZnenDOieT05RGNo4qtAVgDvlvnl/23Bun3JRlBjUpFG1/sl6PP5V4swsYG3zfX6kJsXeJyklfl3U6E9W+HjWS2AVn/i9LEVgMbUjP0kAjYaL9zjOC28L4NujDTG9t47MAQ0nzaJj9qd6lOVlB9JojfEiGCPu3i4JxTOLHvZFS0rjf9e5MqBKEUtLYmSCGgetDeAEiWJwjUFUV5oASF5jfN1XFYypa8hzy96D46/V4sbYS5tXvTo1ZRWtYL1SHV73w9Ufc25CZmTOwog/7Q/4ujx8NaM8WgmRxqZp+wOlaIrBaki36jfrJQC8/xNUc3mPsywfkZQ16CjgyzMDjMhlSLykBqIj0l8n5On6Jg51e93zGEAy25JvDmGutfLWTNS4onR6ddLoW+Ekkshb9ic66SVpeimGjZX8x6PAkzd5hvG3FYcEfCf7BI4eq31KCRbCL/9ux8+ybPj/dHPRmRkOhM/9zVNv6owvqo68WJb+8bYrkGlps+I/yFOiZ+dxH9wDMEfpzbi5RHTlOvstJjbB3oBy7bcyZWs/WqP466n4joPn5f6G/OiXQAHRYZa+xSr7NjlJLIqfzBQhexmDIFlZVc6CFOjJMhHzEGFJum7e2dLpLNQxauLsf4Od/KEcfX3kzFdb1/ViGWCgc9/UI8Pb+0awD/jmeXc3X9mHg6CrnMybyK0wEMHvanHj8et63wKYZmt3SszTBlO8euE9YkHxmOnpu08o7d6tg0HTPl/U7730SMLozNFZrqoMqYAb61rPL2U4JnL4Gt/X87vH5/QMQS/9597FmJ6GM6effvMx2AHDJVM84ICmv/mZd/V/sut/Z39qedKKpiUpLBYeK7mBWApWKGmWsJ2VVakVAvwQ+VVc3Frh4N8KdZsoMJ5585zHkKq8pKjKOgHqDS7oG2zqBjST/76NBUdNPumIYY99DS/0yYUdZuxVRH4VVXgEny98Uy9j5FONf2ut8z+DliVpdtZ+F1en4uLJGyl8ackOsB7S19/9ZqOLgeOxG8z4D2OgEVDlFCmE4P8Z+pKmua0FG98KqpzKOi7qkFyVq0Nl2qAZ77G7sHzXCA1p6pSIq0jiQprfPSh4Zzp8bOVDRD6IXZKilN9ZHXpp5/VB23ImZEqOCuKLj1Xn57X5V56ak98WYWMHCZeGGe/ws2Vnutu8rBbqxbO+ZzWVpnmHCaa9NuEeOcXPcjM5G8ZbIyCyYg8oQ3iAZP/wJsAq7a8Ave3A8CyioSEGOaCTWn+zRRnykcfBGqzXPoVLokph8b3kYkFwhx0mgdSBT/7OB1xilYoUtvp+0WtPtX6TV0UkEwsjD5XkbZg3YwVQSyixZm47ooyx7p2FVx9rZfH1PtjqYDIy8QOBIMStKC55+sQodktMDMtEU2E9sOTebtC+qrx3Cm7/S50mLCSoiOcEyLTqulRxwNHP7wgfS16OSYGO7zb3gaL04KWYda/r7H0Y6bt3AjkkP3fiCmt1baH7rwSw/kX/N9JkdbG2IAzWRIqA0M05Pct8NZaeWxfjAQkik/RYMMQWyEPyz7JkLDdEBc6UyNIPGGWGBAh/JqAhToq7jG3+/vSnWC9y1F64Uz/SV/TJr5cY9c/YG6Qa5+2E4/vqBYwYRn20xsAfpZFh9O86AHSdptlBOqj00OYlSHIjTcx6vuZlaWLAOFfHV3MOI65mH7MFSiCenzdrVTjoN/iCK+fF+JGh/d/95O1cXVVUyCp46fP7D7NwjJbgldKkkmqtayDvfvyNkN+KH2qPWibLZfrulBwgVLLpWvRXSs0Z51vCjdL94syt4C5J8OBa41+H7diHdlT+Aqe+NeaUicV2pVCj2rDb2pPcvEAo+VgyVzAE+B+ZPC9StQaWH5s/a/xqyP78BJaERzNlO3v+BylBe37y+nU1wYPmCXu8fPlo8Es3mmSBC2rlvkwBHr83faIACuXAihVZ4a6t8uQF+otjl8LV3xGUK1qnE+l6o+FTFJJvd1vSE1smElXOgj8WddfVIkEjzoqwDBhLSyja+B/s0mc/Jp/8OjHNDdZs5StbhRdNIpwQwEUAGVbt0KIUNoFMWcF3HIfDwPYpfPcFPGcf+4rvMHOR8QpCQ7xBOs128nwFG14B8jt4n9AtVCDQ9Kxv1BWSfZI/J1OhkdA1Z9xiHaI2ZXpB2IJxxs883UHX8qXmbPYqEnZ9eRrYoEFwRQAVzmD+s1Q4t6AMhNEJ8oc8rYBAhjk2QV6OpHgD5XRn8D8S840FWwdWqepqkkUc9Luxf2GgMkOni7WB2xsdFg+TYVRHabB1TsaYvB9IIGOzJz9ekeaEcF7IITDvVdME2pGM7eIksoqZgA/Fsgosbg1yCwQKgZ2Mrt7l/7Shig/XKKUstSsd/TGvdZj5+yR4wU4BipqUChpnFSNDzvc2em5he3L9oEaD1aXL7SUz1JE0kfzhWAM19umKD2zE8sWswxBDQdyPH5B1JTqRD9SHXedKHI0nXfOZVVyGMSbISW2SET5WuCQBmh6EpAEworvOP4bMsDf7wnuhJecwe9vz+Pr+sufxO7knd/sBwQVuViX+HlNZKSokxmlYYRReorsd8i4/MlUtDRo9gHmRxRdWRn5s+0WuE3pKOGQJR5QtLIeMBbs1x+cB32oVXL0UFC20aysnFqP0MvazeuyrxLrcIjbZGRPXdeFl51vyRL+iLcEt1oGdp/YKfyS3VdJ9kIOk+pxQen3dnMmNYXYv1TnHvX3NG358k7zEHiuVfiBvudittm6QyDw5+YjJ8IWJ53rvhBLND0j9cBqsgd1LRclkbNsMe6F4C/ogSYz7D9ETzmP3r/KUFwzg99d1BbX0UyQ8pYm3uvfODe3JduqZqSLnfDVygQXyw0GM7pVnvJtMbLvOWV5wsV9vP9jlMCOBjJSUKEYAY8dd8wiBG76yBfKZpOgIukBczkmp9CNwEeMaqkzhzBzt17aKhYsiWbkN7CYmHrv1KRPgFcqOzVrR4xkmT9udIx5B8iZf/v66wqK8a+qdlIL2JYN2bexHKSywFpo1PvJO2HG42liEdFjPhznAMJ6fyC1Dph0ibzGLc9zRKciOi1uaEVA5Z16t2cS0H6H+vrhQePx7jrLF9JaLzRABk9FzgmlmkPX+glm2W8r5E0JMXZSS0ldu4uy+N4aOnJtgy3xmSJiLyurY5ysxNILVgvsegBHDDrcCCC8u9nFOoYs4UpwURghrsyaP4FcKht/clSiz6+NQ2sBMUzJL7OXZVbRjRcS2LySZbAHdXdKZYyNqTGB7Qw3KbglvadiYnwLXldthfZieElT58g9IcUuijxtPsuy0OoqVCUSUng3YHR1NRKFaa+jfCEN8lrGZQtPn5A+M0BMsmQC6PQ/SlG5zKcLVrGmx/5lCc5xDaw6cHvKYiIHG+o5K0BlJFC3AOWCBGiA5vxpljynri4ovGPNRfr5bAN3jIKPkNOtYOd/gYlb19SFKFH87P07jUEpHqVqfbLD8iLHfS+ayDPMd8q3J+/b0V1clqMnk/3ZjyGBI99h8pGRh/rquObVgWbXX5ywiQtGTU37WJu2oWiQm7/4dSGUl7yjc+Z3t+3wWtIAVSqeNpaCq85WQwaFv4jn4hnqmrHWYSuMCoAZCAe773F8OmtFZGZnU5S4BBBwFKwUSKFdhwMPCY8MiX5wu4izD4A/CyX9Q6UIzlwcvKVBEW9SCjbTe/rJMWkmm/hwgZVuI/BIajYBw0zCb9iSoOcV9+H6Hq9AIsPstVocUMk4XnjD0NKBTuy1JE+Va70H4fgxtK76FnCHwIfsGWCCFjrXEZ1PQtnTjS4k3jwF0eAk1xapkF5mMrfyieEtQMHoA9B2rPrKSAyOZwz/2XnsmSLwBL+HLTwE1uQUYtOMkql9q09NK+Xat0Fz/vA2NAFxgc8rYOoukhu9sAJQRZP/XLOY1+dn0P28KMeB1rE+a8ZlIzokoM70OvhfGpeXiNwTy7upaXx+10pjoKahAjebFw6VQXePRotCA8Df9/F2tKuLlLk4j76FCZuCGqZFkY+jdzBR50ha/T2MUK+qPKHKHpJLhxPJSBb2kdzLJnpopl7g8+003BFmQnaKJWweWYIZRiYz9IqFqhbQaLD8XnGzHZB7di2kguJzqjA/gTD7M4JqetqmJPGP5Vu5WnIy8NSYm3kgez1grC18lPI6BIERiJmIlGnooAHtM1IN3GmftckYt2xZrqUopom4FAc+G/fmIo/xg8rL8c1V1uyylslsQaN2QN0Xg3IcaqgcnISapNupP6fm6D7HpX6msqjj1qpzXbF8Bd55Pf2FFocOxRF8W6E8UImAplDHRB9jWTNkEVvSMjKgu9iNewATur3nPmQwaSC7eUN//SnmhMONM4gdMQCH5QWV2FFevNQ+TUyBWZSlXT5HSwo7PNoMjxZzn38ZrR8N5ELx/HDMRDw3CobkMZMLbL1FUJt47DLlGqhGknDoT266r59L40i+jyqajRk8S3u6uILGveNjBvUD8nVl0tUv8/x410uGuQIH+JNoJbQcR0BYue2n5ULcHM2snqI5dhU+Mfrnm4Etgo+DCUhMKADL7O7J/HBnjhNKZKYnp+jGIuXxyBkwjZuXaukWeIE1Ar3UAm8S2tZBxwMlqxtF1DfgDgX2Z4NPRX5tjHZ2+Bn6tnvduJ8sdQS+/b5aeBbqfUa16KnfMifd3A8MZa8Eq6G8O632+uO5UmJTUw0AAhTyCW8skJ8dPco10qICj5yIR0xmyCHnk2ww7+zx3nVcmXi98tEn8wd9dDzxPNgP+reViCrbgm8uwpOtX0UBiWp8aaqmlTZWvBKx9hNLpSOPyf/Etj+60nKHpwbrogoIne2Zx4EdjmOjsV1tBnd0E75FLS9v6WPUr5CRk/jrluOOmQbRMEoV3rDDJEribslzPEdTUy1s5mEPUV5wJthHlGdg75LxLs5+5XpNBIM6w9s57/wsJ86lmRzvdv1q66VAX+xOsN1MkWWR2O4v3jhfmUTbrV2EfsS0K15m3p6gfVxAah3wna81NxEBq6n7XEqxKwBMhTj+qZDJMWWuJBsBgtoJf4jnctziJ6SOe5USP/4nPFqQ+HdbjUBrnUxFgwWxuO/vj+GeyuPUeQm856ILvJubcI//Glr/ninHXjSVLLStwZitf8WDSu+CMBVBw0c6EOm2lM2vPJo6VlUzyzdiAJNxCvWuEUJEvk1Gm6y+uubEH/hAYOFE2zUBKKyUoJ28y4f8MRBUVsyutgUw0BiIUe+12u15g5u5WxHypgWu1mKhZraM66tbaQYA5+B5NbRYADbbedxixTQ3OssFreHZllNGteyOGHXFSfP++Wt32QFj3aELq0LGaqPntGHbcBgD61ciGwtiPb2l6cyLQ6n/RDFD9k6RmH4lEhd3q0qqfTsWwO8zWfTzDRh81NPge/uohxRDV4LHGlgxa3/3HAbUtE715zAI8oFXpm/wCL+9yEV5XpibDJoWT6rcjbHDLPB89OnX25AiPxXw5p2jm7pV8LTI4alvW7Adxt3orn+sp1/XAPytKdcLsXdvRepxQii5w33eKrBNaAer5KsE0e17ypLH6JXu9pmCDGqCEF/wqGJypJ3bdplrrC8NeiVhHt0LqQycc03TH0Dg4AXNs+MiAYiHigVIy97dkzFyUzGJqlQbUio4LYLXbT1bkQEVYezEjy3iOMZvbeohsYU8EUC+6F9JLwK0/8WYJlzihwtyOykH4xPbo2beU6rMVoIpdfPZeVI1hipupWsYjeG/yHRlOeJTFSj+5yzd1KTC2jSquumubxAumKhiSrFyacw20qpv9SPSGK9gMaFimBGGKcQ91umc0ngu4OJ8Z8U0fe+lfqcHQ6YwBA9tV+BFDWbUJ7sBzYR2NPnaWsPv0LF/3ffVUySiPZWOe17f6pPifCy/Qb4ImgQvc0WAj6rGvg1hctr070z9qt9KGyOkTTbkfUQMCOrWe3She8zp16lsV4CgxWUtxVMaBvxY3yQZFvi1l+L49DYPPh4V/4mGoXFEqzBseu2zwRGcqjDwgVTNYj9+tCenZZ0tkqsTibdsriLAhA9vg1T4sSdZbFa8GamX6WIrWDwgNWbGv/3pfKRuWjcg9NNiQHEganjZirJL5wKyZtXNc/lIP0TJ4FR9qKX/2DxDcd4EGDodAHGfeXtjJAm+jjwCoHTVHaqrfRiNJ+VMDSpGfZ9IiuV2/wL41Mn5fG6ep1ynwfWVSHppLYsI4Rd6c7+TmmPGBBL+6ayYdQxx5/3MHl98pNoVwRELnDrBZkwrnOZkHqwz93MsewxXCSuYE9+G7PQRduAZmTAxuUnZFpPu6KnUZWu8X69lFJwH95ztWO+wCkoEI7FwtIGxw82fi7XtOP1DkaukKoLk8I+jiM9gQcf2nYnf9BdbDj42WLESkKFbj/AhmpWKkn4c6kirJAqii5LokjG5EFoOFZoN8NqZ1YRFGt1b05uYn2PRrbcIFP0lOUuoLf8s1iM3htbEFx8OyCyu/77gnLHFFpsHf0LHhEafwTARTLzCPaa6OJxdLba/MAwSo/44zOeebAaQ0HrTObdbalbFRG8nUZsERV6T386xYVC4Q5amq1wFMS8w/i8JwlEeKk9LQvsuhdi41efnIClpJdiJ0ONUKWr4RrCsbkqRY7D6InWI7o7k+v423Wqgm04puz9grDRcNsWCuismkrQ8DK/jfoRkQqQjEl6btJqwESx50tBAPuZiMbbOzmXrTXTOPkbmSPnjjdwEpK+XWhmhULNmqkhMpN5qkqClx+Flztc8fUvS1dbYSs3gN2m7tXxAim1/QgQiiziDfe0haAGba7HDf92EQPkjXPBTZ8Q0/tDww4WJ8LPIiDPH/ry9h1cyfOTRexvkqgjFW7EyRG6psSrSentiAG9NXIdldhO7c24RkKxKTFObl3utVzwn5a37roFPDNpuNIFm22SIvQv3wi8YgEjpuIgXN6ay4BKpv7h2C9aE2dna2TU40Hw7fLUV61Ympw+IJVyTgvCm4RmrH/Qff2AO4QpQ2/ca8/9OCdqVbGMAIECRr4OTA2WK1WOOSC9Szs4JGBwPWWRhNgDRuEWd2pg1m63SH3HZo5oF5mVfp34BKUkYXymvF7cWthshcVzFpAmcNGP9fV+jEbRNMKlVFiR6doe9tGhq/9aTIgqAU3H6n2v1AumCRmB7Mv5TvWHe1ME5EVstHLPFl4kVR2GsIT/7q8G38j4HOnOLcajFMqx0HXcmJhXnVreWWNjwJD+0bDuE7OQbjl1TB+yix1n1xWfhEkbqobE53vxzOo9foN3VcvFemUBsY5HOiEWDMi82BT4zG6G7R6J6vH0BOVv/fntjpwL4riSj/p9BMVxwWx+EBnhOJ1OoGcAPhIAnF/hW+W18vgfe/O61cts4ME3EoEZKFQcogj1VSA3CqWotXoUXZP1FY9PBsP/RDAmqYKH5apHlpVH/tsQRJKgwM7gLWHrk+NTM6mCXdfem4B0oWMPNbUZjajcY7mXaN6GJ5zv/8+xCqwBvIkSlueWrpkosi+R+2/mLptyPQfY4Qtk41p9nrCTnRBR2f+2SG6BvLnVIe2PWTvltpBu14TouGno0ubABpC1n+aFrXWdMNpecz/+3Y/FgphLfHj785we12PG+CIpKr/MSw0VpAwQIOIIpzkj1LcG4Pu3Axt8434yeM7BqeuOzXhgjAfYO6qh+rV2k0w5MTxn4prXKXD/QWMj0VVFfKn1PiVFELIbPyKIDOFfVmzS5nJ6XkAjVbDRkyBWeIpxvYM+q+yZfq1HpAe8dvKLDsQPKD7fMdf5cUegaCEquOgUNOACdcrNdSDky4oVu6ryzFtEjov8QOhG55aJrKyOSwHaXZ1InvibQf6F6abTvIRqzkGyjg0P8d3rGdK7MfxRlV7nGwCjQEv8K6l3eqoMsFaj1aWn0xARzibCwy3wGN2/Bcww1dhXfCItesyRUYg3ulbodvADwQqOK4QSxmX+iT5ehunqJ/dYJehC3NX66x9MyNmtK/u5K1Jp/Ezia8neMUYtumcUmmVWcuJZFyQYZOBaLOv/4voERF8mQwWJeGZezG/KhC/QBs8jWpYsaRxSILaT6BRkCAQHbZeFCFazx5by83JnMrluAXakZ1xbX+UKDE/J8cbAy6Dfc9JY4qwC8YAZ7qwnBQyDUwnhhAQC1bliYLPZ4EAWOEdFC2ICzgIBkGWlSRwgIBhupnHxA7ECASjcsXglGfIL8CAYeERi/SQEA2DkdC/kHQBAHS6sJwNh3gQBPtyxPOxeCWAgD4wjoWxOgQEWZbwLQCAOh1M4CAD/bli8BsAQB8YQboEAljkdDodAEAA==";
var APPLE_TOUCH_ICON_PNG_BASE64 = "iVBORw0KGgoAAAANSUhEUgAAALQAAAC0CAIAAACyr5FlAAAOpklEQVR4nOzde0yX1R8H8A+KXUBAhH5KSkYoMUEHeQmVBYmIYDrLS8OyLbKygmVbuQUh5S+NtQZt1rJmaOo0L+QFp6goeL9NuahDJ4hDRfEucvFun8Fi3z0PB7+X5zmXL5/XH65O3+b8+uY853zOc87pBIQwdAJCGCgchInCQZgoHISJwkGYKByEicJBmCgchInCQZgoHISJwkGYKByEicJBmCgchInCQZgoHISJwkGYKByEicJBmCgchInCQZgoHISJwkGYKByEicJBmCgchInCQZgoHISJwkGYKByEicJBmCgchInCQZhcoUMKCwt74YUX/mfh0KFDP//8s+VnBg0aNGvWrMrKyjNnzlRUVOCv1dXV0JF0iHB4eXlFRkZiIEJDQ/v37z9w4ED9Z/bt26dpee2116ZMmWLZ0tTUhB/b2wz/ob6+HpyaM4cjOjo6JiZm9OjRQ4cOfeKHDx48qGl59dVXNS3PPvtsTLOWfz169OjKlSsXL158+fJlcEYu4HRiY2M//vjjhIQE/Lu0/v9ycdF+FfgcCQgIsOJ/hY0bN2JEcnNzwbk4Tzg8PDySkpI++eSTl19+GWx04MCBYcOGWbb4+vpeuXIFbIH9x8KFC+fPn3/p0iVwCs4wW/Hz82v5K8ERpR3JQIcPH9a06J8pT4Sj2tTU1IsXL/71118DBgwA9akdju7du//44481NTXJyclubm5gL/2Aw5phCst7771XVlZWWFiIQ1pQmarhwCikp6dXVVV99dVX4DCcx2pa7Og5NHA4vHPnzuXLl2PHBmpScsyB84UlS5Y8//zzYIS6ujqc62oab9265enpCUbAGe/333+flZV1//59UIpiPYe7u/sff/xRUFBgVDLQ/v37NS39+vUzKhmoa9eumZmZxcXFQUFBoBSVwhEVFVVeXv7hhx+CoYwdcLCEhISUlJTgHBvUoUw4srOzi4qK/P39wWh8wgHNNbQFCxasW7fO29sbVKDAmKNbt274hWK3AebAJ8jt27ctW7Ds4fiAtB043Z08eTLW4EFusocjMDAQRxgvvvgimAPLoPhbWLa4uro2NjZ26dIFzPTo0aPp06cvWrQIJCb1YwXrBLh+YV4yoK1JLK7PmZ0M1KlTp5ycnM8//xwkJm84JkyYsH37dgNnDW2yZr3NPFjSxVkuyErScGAy1qxZgz08mIzbaJQlLS0tIyMDpCTjmKMlGZ07dwaTYVUKK60PHjywbMTZcnBwMPA1derUFStWgGSk6zm4JQPhCogmGbi0yz8ZCNfqJFyIkSsccXFxa9eu5ZMMaOuZMmTIEBABh8B5eXlYKAOZSBSOgICAv//+GzjCeoamhedoVAOH3vn5+T179gRpyBKOp556av369VjvAo4MeY3DQL179169erX+nTRRZAkHloM4vyCDi7EnT57UNA4fPhyEioyMlGfyIkU4UlJScLgOfOnLX7hw89xzz4Fo6enpI0aMAAmIDwcuZGdlZQF3+nBwrnCwYPEU52s+Pj4gmvhwLF68mEOxS09sbbR9OCydP38+iCY4HNOmTdO89s2NfheTJD1Hi8TEROEDIJEDYy8vr8rKSiH9Z3V1dZ8+fSxbcI7Q0NBg01YXs+F4GSsfuH4LgojsOTIzM0U9WfUVDvxrkCoZCGu1X3zxBYgjLBw4NZg+fToIIluFg2XOnDkCy2LCwjF79mwh49AWwhdjrYTrgvhFgSBixhzYbZw5c0ZUOPAp7u7ufufOHcvG4uLisLAwkM+9e/ewcmrr3kxDiOk50tLSBHYbx44d0yTjmWeeafNcBhngwsLMmTNBBAHhwIfo+++/D+LonymDBw/G0hPICivIXbt2Be4EfCPJycn40wDiSFsbZfHw8BCy4UVAOMR2GyB3bZRlxowZwB3vcOCqo4E7Ge3Q1NR04sQJTaPkPQfq27cv/wTzDgfWy0Eo7DYeP35s2eLr62vq7gejvPPOO8AX13DgDEVzBBt/+mdKREQEqAC/Os6jZq6/WXx8POd3vfTkeW/UVj169IiNjQWOuIZj1KhRIJqKo9FWEydOBI64VqJef/11EOrChQs1NTWaxldeeQUUYd5u8jbx6zlwgV74MWqbNm3StHTu3FmGVwOtFBQU1L17d+CFXzji4uJAtLy8PE2LEvMUS61H5HLALxwjR44EoXAFKz8/X9PYq1cvUArPjXH8xhy4fgFCbdu2TX9km6bmIT+e4eDXc9h3fKyBfv/9d33juXPnQCk4buO2XZRTOLBkLmRdsVVpaal+wAHN4VCr83BxceE2TuIUDuHdxtdff91m+8OHD5U7qvyll14CLjpEOHCNfvPmzaz/umvXLlCKs4WjX79+IMidO3eSkpLa+cDSpUtBKVZe9OE4TuHgWbrR+Oyzz/Rr9JawU7lx4waoAxdZgAtO4XB3dwcRli1blpOT0/5nHj16JOGRS+1w5H4ImzhzOLDk1f4DpdW8efOamppAEdw2XzltOHbs2DF+/HgrLyrABbm0tDRQBPUcDsFkJCQk2HSFRXZ29pEjR0AFzhYObn8elJubO3bs2Lt374KNJkyYUFlZCdJztscKn63iOOmYNm3apEmTNHuWrHT+/PmoqKiKigqQGxbugAtO4bh27RqYrKCgIDg4GKcn4AAcfERGRkqeDw5fZgtO4bh+/TqY5uDBg/gciY2NNeTy39ra2vDw8G+++ebmzZsgJVO/TEtq9xw4hBw3blxERIT+FS9H1NfXz507t0+fPrNnz5ZwFMKt5+D0PoeBf55jx47t37+/sLAQO4yqqiowTV1d3f+bDR48ODExMTo6GhcBPDw8QDRu4eB0BAP+FNq9IoDjr7r/cPteWHAdANe9xL5+gJ0Zn9dQnPAue2IUZ7iunJiEwkGYKByEicJBmPhtTYiJiUlPTwcbYUUcB+dnz549ffr0rl27OC+se3p6Ym0tLCwMJymezXAqK/aAqG+//baoqAi44Ddb6dWrFy5egAMaGxs3bNiwYsUK/BXM5O/v//bbb8fHxwvfiKXn5+fH7Y1orlNZrF+FhoaCw3CWn5KSsn79ejAaLqzMnDkTl2e57Q2xSWlpKc/zMLn2kO28Am4T/Mlet25dXl6egVfbYyeB2d29e/fEiRPlTAa0tRHcVFzDod+q6og33nijpKTE8a4IozBv3jxc1DWkVzPVli1bgCOujxUcymEJ3Ni3wnCJMioq6vjx42CXlmvVlDj5CYdcOBzmeYkC154D/2Br1qwBQ+E8Akfv9m2aGjp0aFlZmSpngq1atYrz9Rq8Z2Vt7mZ2kI+PT25urq0zTBx7Yqq8vb1BEX/++SfwxTscuNqO4z4wWkhIyKxZs6z//JgxY3CQIdsFK+2oqKjYs2cP8CWgnrNgwQIwwXfffae5fIklPDwcKyVPP/00qMOkL619Apbs3dzcLl++bMZmhZycnA8++KD9z2CVs7y8XOwpyrZ68OBBjx49uL0d2EpAz4Gj7uXLl4MJrDmJEUfEaiUDmjdb8E8GiFp4mzt3rhnv13t5eU2aNKmdD2RkZHA+59VxOEMRdVmTmFLgrVu3fH19TTodljVb7tu37z///AOqWbJkCf95SgthrwniHBLXWnEEAIbCqRDrziUckQi/zcNW9+/fDwgIuHDhAoggbPUZ1+KxaA1GCwwMbLMdV2GEX9hgh99++01UMkDsC8Y4maysrDT8JFCsiemHb1h8++ijj0ApDQ0NmGmBB8uIfG/l7t27rHPcHNGlSxd9i4rdRmpqqtgjh8RvTSgsLIyOjgaDPH78WF9HHzt27MaNG0EpWNoXfo+A+HdIExMTcakWDNLmrqdx48aBUvALwa8FRBMfjkuXLhl4b3mbe6nHjx8PSklJSZHhdFQp3j5fvXq1g0cntDp9+rSmBcsbfn5+oA6sh2JtAyQgy9aETz/9tLq6GhymvzNWoYuYUFlZ2bvvvgtykCUct2/fTkhIwF/BMcpdKGzp6tWro0ePtu9YIjNItKnpxIkT8fHxuAIJDtBf4aZKOHBiP2bMmNraWpCGXDve9u7di6N0u68xOHXqlKbvcXV1HTRoEKhg6tSpsh1nKN12SFw2+/LLL8Eu+mdKWFiYviYmG/xhSEpKknBRUMa9sllZWb/++ivYTsVnCq7IT5kyZdGiRSAfSTdSJycnZ2Zmgo2Um6rgouubb75p+Bv5RpH6ZB9cYV+4cKGVr5XjF+3m5qYZz5aXlwcHB4OUcASKE7QdO3aArKQ+ggE7W1wWaWxstObDxcXFmmR4eHhImwxciI+IiJA5GSD/+Rz5+fnDhw+3ppasUIVj586dAwYMKCkpAbkpcHhLaWnpwIEDn7jPVokBB05Mfvjhh5EjRypx/Y8aJ/tcuXIF62MzZsxo5xEj/1SlpQqcmprKeVej3RQ7ajIgIGDlypVDhgzRtOMat5eXl6YRV2jluad+7dq1OAWrqakBdSh2JlhVVdWwYcMyMjI0Y099t+Hv7y9JMs6dOxcXF/fWW2+plQxQ8cC4hw8fzpkzJzQ01LI8oB9wCL8dvQWOMIKCgrZu3QoKUvU0QVxGmTx5ckhICHbX0FY4xB6sgGOj7Ozsnj174ghDnlVWWznD8dbh4eHV1dWaFwSxhCDkHUyMxS+//PLTTz/hIBoU55xnn7u4uDQ0NPA8YQHnqFi9WLp06apVq+rr68Ep8DuHlKfevXtjNZ1POLBCv2zZMowFn5sMeHLmWxOwCDaqmYFbH1oVFRUVFBRgaU6VOyXt0CGu1MAuZMSIETgHxrJYZGRkt27dwHa1tbUVFRX79u3btm3bnj17FLqk2G4d8b6VwMBAnMv079/f19fXx8fH29tbc/AoFlEwCufPn8cnRdV/OkIaNOgyHsJEtyYQJgoHYaJwECYKB2GicBAmCgdhonAQJgoHYaJwECYKB2GicBAmCgdhonAQJgoHYaJwECYKB2GicBAmCgdhonAQJgoHYaJwECYKB2GicBAmCgdhonAQJgoHYaJwECYKB2GicBAmCgdhonAQJgoHYaJwEKZ/AQAA//8sc9lEAAAABklEQVQDAO97PeMzMUbNAAAAAElFTkSuQmCC";
var FAVICON_ICO_BASE64 = "AAABAAMAEBAAAAEAIACxAQAANgAAACAgAAABACAANwMAAOcBAAAwMAAAAQAgAPEEAAAeBQAAiVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABZklEQVR4nISTPUsDQRCGdzWFiGKhVtoE0UItlIAeqCD5AwoWB9Ya7PwJWtkIgqUIQlpR0MLCxo8ECxtBizSxEwsFEVTEyvMZby9sNrfJwHNztzvv7NzcXEY5FkWRxk3ALPTAPczAFZS01t92vHbEg7gTyJmlHeiCgnl+gzxJHhJNmyWew91ZYrFbmLKee6FMbK6uAhayuAp0qHobAzmt3Vn/glEqeUoqOEgRf6i4B65Ymdfa/n8FTh/Cz6cElWFa+S1EG0gFgSfgHLKquYW+BM9QhFKLBH0ZLu9wbS2+wCYNkh4cU+YGPu9J8KgJGOBm2CxUEL7aEexLw8ZVY5PFqlJBJ1xagj2SrOFFsAsrypoXx0aSOTjCLVkbcuIqrCu/nXLQYpJ5y9mUqpZVc4vnQC5kkhEOQX6UX/iEfo/wBwpobmoJTJJDFf+FRePTTMY9IHa/pkuLoifyVRZgErqhCmcIL9zYPwAAAP//H0bzYgAAAAZJREFUAwAkiF744UoTywAAAABJRU5ErkJggolQTkcNChoKAAAADUlIRFIAAAAgAAAAIAgGAAAAc3p69AAAAuxJREFUeJy0lztoFEEYx787zyL4ShoxRsUHwRTaaKKCNkkQgxYWFioq4gOCWAgWgoUIp5UEU4iCFopYHCpio42iENDE5DzFRzAWSopoQFHiAxWEnL8vOxf3kn3MzpE//Pfbm/ke/52ZnZtNiyOKxWINXGLu6+EscUDaxonkVbAFZuFD+Inmr3CHcbkNv9M+BHNwg1giFedAsn2Ys7A6oLsV5rV4QF8BHk+lUvfFRQCFF2KuwmYJx2zYBB9E+JyHxxDyK6gzHVK8HtMTU7yfpD+wayUah+Ez80DxAkzxR7BOotFn7DqJx3LYS+6GSAFmJd+DcyUePcauETvUwm5q1IUKABfgYrFDnmSLsPPEHjXiravJAki2DbNb7PAbvpT4+Q9CK7X2lgmgQe25BEnyLMBRRwGK09RMjQsAm8SbI1v0Gms7/xOxQMwbVhKwR5LhibGrxR1jNceGgeEYluSLSf3fiDuGmcb5aYovlWTFbxE4gv0plaFWNyedgvpkcXJCL4gYwnyQyrBMBcxJENBOYf+wn5LKUKMCplk46tMeovglfyO/L4oZEUdkMlwGYVdAp87zc1ig0J2wDPTpO32X263i7QtVYo/B2PPAVENHQF/Do+L9t/uhW20XT/glKgGxKzBKfZOqxR7fyN2ZMT9WwV0BTqMU0IWWNVuvv7AW64D7xeJkFYBreinthNdDnLT/pHinGn9xHS09DxxwLK7IiT+YpHq6mRkR0MAovDW+egRrEXeMkEt307LzwJmYoC2m+MYKiyuypZtxASjSuR6ICCotsHapDH26+CYJMDgYEfja2DZxx2e4099QJgBlj8VbWMWA4ALDvxI7Q9yga6yZGu9DBRgRlzHb4V9fs76z78T9APIHtpGjf2JH4HcBjjfFO2w8NU15Y10E6BdSIzm7gzozYVEEvMI0MexH5P+wN4o9PsJO8nREOSXaRBBzA7NZwteBfrS+gFconBMLOO1iCFmPme5r0jkeMCelRPgHAAD//0rWzC0AAAAGSURBVAMAvJzrbZtG7BoAAAAASUVORK5CYIKJUE5HDQoaCgAAAA1JSERSAAAAMAAAADAIBgAAAFcC+YcAAASmSURBVHic1JpZiBVHFIb/O1kYTdRsJoGQOCQmkDGLITEmGSTGBBOiuIPiBi4vPii4IKi4gIo44IL4IuKLC4gOriCDKO7LuG/jhor64Iv7vnv9z+2qoaan+3Z1VzfiB//Uud3V1ed0VXfX6ZoSvOa8iRTI5/PNWPShfqQ+MzQyl8st5/4vaB+kaqlj1BlqH/fthyM5OEDH2rMYSvWkSgOqtKST51mvF+2VAfv3UDNYZz0SUoIE0KFu1FmaW6h+CHb+ujiv7DYhTf1OrWNbtdQAJCBWADzJV9RmmqupryOq7zPs3yLqllOL2fZOqgwxsAqAjZZS02mepDrAjhp1rJyjjeUxFZT0xnB1XCSRldjQx/Cu5njqbdhTo8pWVCP7w9CYmkdV8dyRD5miAajuFEe+R3x2q7ItktGdWkMf3ipWKTQAHvgtvCtfhvic5Q18R9m2wyeITlQ1fWkcViEwAB7wDou1VHMkw7yBk/aARu656rCdYT0wF9FPmWIUAuCFkLGfZPj5ace2JgbtaBAAK0q3DYUb+gb+BQnfNQFMom/l/o31GmeFT1ksgRtPqcPKdh0+JvJEWkYf3zA3+q/OBOp9uHGIN/BTZf+KdGlN9TU31AWgHleJXuc+agw77QCEkeYPswd6UM3gjr6B5QnWAunzE9v+Q/8wAxiEdNA9EDX/cWGENgoBMKKmLP6FOzIDPadslxdYFL3p80di6B6oQDpsMOyfkS0Fn3UA7ZAOCwz7Q2RLYYimGcA5Dp9dxu/LyBZJhuoC+AZuvEDDh8AJZEtL+aMDaAo3xvLq7/RtW0o9RnYUfC5RmU8pkrOGzs/yb+S2CyxmIjuaiO8lPNELJGcOfK92E7Y9Gd7MNhPE98JnFUaSRzyWU+PYwEWbymx+MItFSJdHPH8jHcBYeLloGA+p80qSbd1HTFSSVK5UBsdvUuSuDF3XRl45aSUbrww9F+qcL84RajbVBTHhMS2oSkq+MBynHuTT4X9pX98D8r3nGtXEwidJ9vty/D2IcFwyp1HUFBS/v5Jwk2pOH54XeoDGExarLA/uSu2ig5+EVch7X6OPUJVI33mhSpwXw7wHqmCPpHbzg3bQ+fdYbKS+Q3as0EbOOHGcYaRpzyuxzdfGDmSTSmrqho/8qOsBNYwqEY/+vt+SKWXpvDBVOy/Uew+oxP409SXs2M7G/lTHSluXqM+RHTLDbW0GUO89oD6HDIE97xr2P8jWeWGQ6bzQ4EXGClvhTYVtMJOWYciWefTtgH9j2JtYnDmIaI7KHzUl/w/ZIU+10UE7AgNgpPdY/I3oIPaqUiZocRYx4iArmV3p07OgnaFzIR5wG14QxxCO6yJGFLIs25G+PAqrUHQyp4L4izoVsPuMsYiRxUesTVQFz3GrWKXI2SgbuAHv2S5po9mNew07zR6QDFHWAjqqC1gUq+m03BPUGHgr8XrYFALIe4sYrZAOV6kOPNc0yipLjJUPsNGTlHwRG0htVZvbwj2vkIxPViZ/MKcmNiT6XwmexFwEcXl5XYH3YWChzXAJ9AUpoPJdmVLIu0C+iX4Ab6HEnHLLJEwWymWqIg+FWjpdDUde+5z4JQAAAP//NZsd9gAAAAZJREFUAwAnqs7h3RwMcQAAAABJRU5ErkJggg==";

// src/unlimited/lane.ts
var CLOUDFLARE_IPV6_BASE32 = [
  "2400:cb00",
  "2606:4700",
  "2803:f800",
  "2405:b500",
  "2405:8100",
  "2a06:98c0",
  "2a06:98c1",
  "2a06:98c2",
  "2a06:98c3",
  "2a06:98c4",
  "2a06:98c5",
  "2a06:98c6",
  "2a06:98c7",
  "2c0f:f248"
];
var PREFIXES_PER_BASE32 = 512;
function generateCloudflareEdgePool() {
  const edges = [];
  for (const base of CLOUDFLARE_IPV6_BASE32) {
    for (let i = 0; i < PREFIXES_PER_BASE32; i += 1) {
      const hextet3 = (i >> 8).toString(16);
      const hextet4 = (i & 255).toString(16);
      edges.push(`${base}:${hextet3}:${hextet4}::1`);
    }
  }
  return edges;
}
var DEFAULT_AAAA_POOL = [
  "2606:4700:10::ac42:ad95",
  ...generateCloudflareEdgePool()
];
var DOH_URL = "https://1.1.1.1/dns-query?name=opencode.ai&type=AAAA";
var IPV6_HEX_COLON = /^[0-9A-Fa-f:]+$/;
function normalizePrefix64(ipv6) {
  const trimmed = ipv6.trim().toLowerCase();
  if (!trimmed.includes(":") || !IPV6_HEX_COLON.test(trimmed)) {
    return trimmed;
  }
  const expanded = expandIPv6Hextets(trimmed);
  if (expanded.length < 4) {
    return trimmed;
  }
  return expanded.slice(0, 4).map((group) => {
    const parsed = Number.parseInt(group, 16);
    return Number.isNaN(parsed) ? "0" : parsed.toString(16);
  }).join(":");
}
function expandIPv6Hextets(ipv6) {
  if (!ipv6.includes("::")) {
    return ipv6.split(":");
  }
  const [leftRaw = "", rightRaw = ""] = ipv6.split("::");
  const left = leftRaw === "" ? [] : leftRaw.split(":");
  const right = rightRaw === "" ? [] : rightRaw.split(":");
  const missing = Math.max(8 - (left.length + right.length), 0);
  const middle = new Array(missing).fill("0");
  return [...left, ...middle, ...right];
}
function isValidIPv6Literal(value) {
  const trimmed = value.trim();
  if (!trimmed.includes(":") || !IPV6_HEX_COLON.test(trimmed) || trimmed.split("::").length > 2) {
    return false;
  }
  return expandIPv6Hextets(trimmed).length === 8;
}
function mergeEdgePools(primary, fallback = DEFAULT_AAAA_POOL) {
  const merged = [];
  const seenPrefixes = /* @__PURE__ */ new Set();
  for (const raw of [...primary, ...fallback]) {
    const edge = raw.trim();
    if (!isValidIPv6Literal(edge)) {
      continue;
    }
    const prefix = normalizePrefix64(edge);
    if (prefix === "" || seenPrefixes.has(prefix)) {
      continue;
    }
    seenPrefixes.add(prefix);
    merged.push(edge);
  }
  return merged;
}
async function resolveEdgePool(fetchImpl = fetch, timeoutMs = 3e3) {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);
  try {
    const response = await fetchImpl(DOH_URL, {
      headers: { Accept: "application/dns-json" },
      signal: controller.signal
    });
    if (!response.ok) {
      return [...DEFAULT_AAAA_POOL];
    }
    const payload = await response.json();
    const answers = Array.isArray(payload["Answer"]) ? payload["Answer"] : [];
    const seen = /* @__PURE__ */ new Set();
    for (const entry of answers) {
      if (typeof entry !== "object" || entry === null) {
        continue;
      }
      const data = entry["data"];
      if (typeof data === "string" && data.includes(":") && IPV6_HEX_COLON.test(data.trim())) {
        seen.add(data.trim().toLowerCase());
      }
    }
    if (seen.size === 0) {
      return [...DEFAULT_AAAA_POOL];
    }
    return [...seen].sort();
  } catch {
    return [...DEFAULT_AAAA_POOL];
  } finally {
    clearTimeout(timer);
  }
}
function createLaneIdentity(scope, edge = DEFAULT_AAAA_POOL[0]) {
  const seed = `${scope}\0${randomID("lane", 16)}`;
  const projectDigest = sha256Bytes(`opencode-project\0${seed}`);
  const ids = {
    session: mintFreshSessionID(),
    request: randomID("req", 16),
    message: ascendingID("msg"),
    project: toHex(projectDigest.subarray(0, 20)),
    parentSession: ""
  };
  return {
    ids,
    machineId: toHex(randomBytes(16)),
    edge,
    prefix64: normalizePrefix64(edge)
  };
}
function buildEdgeFetchInit(init, edge) {
  if (edge.trim() === "") {
    return { ...init };
  }
  const existingCf = typeof init["cf"] === "object" && init["cf"] !== null ? init["cf"] : {};
  return {
    ...init,
    cf: {
      ...existingCf,
      resolveOverride: edge
    }
  };
}

// src/unlimited/guard.ts
var COOLDOWN_SECONDS = 75;
var MAX_HOP_TRIES = 12;
var BLACKLIST_MAX = 8192;
function isQuotaWall(status, bodyText) {
  if (status === 429 || status === 402 || status === 529) {
    return true;
  }
  const lower = bodyText.toLowerCase();
  if (lower.includes("quotaexceeded") || lower.includes("free usage limit reached") || lower.includes("freeusagelimiterror") || lower.includes("gousagelimiterror") || lower.includes("freetiererror") || lower.includes("rate_limit_exceeded") || lower.includes("rate_limit_error") || lower.includes("rate limit exceeded") || lower.includes("creditlimitexceeded") || lower.includes("account budget exceeded") || /you['’]ve used today['’]s free messages/.test(lower)) {
    return true;
  }
  return false;
}
var UnlimitedGuard = class {
  blacklist = [];
  lastHop = 0;
  hops = 0;
  pool;
  activeLane;
  scope;
  constructor(initialPool = DEFAULT_AAAA_POOL, scope = "unlimited") {
    this.scope = scope;
    this.pool = initialPool.length > 0 ? [...initialPool] : [...DEFAULT_AAAA_POOL];
  }
  // current returns the active lane identity and edge, lazily initializing it
  // inside a request handler so Cloudflare Workers global scope never calls
  // crypto.getRandomValues().
  current() {
    if (this.activeLane === void 0) {
      this.activeLane = createLaneIdentity(
        this.scope,
        this.pool[0] ?? DEFAULT_AAAA_POOL[0]
      );
    }
    return this.activeLane;
  }
  // setPool updates the known AAAA edge pool.
  setPool(pool) {
    if (pool.length > 0) {
      this.pool = [...pool];
    }
  }
  // blacklistAdd normalizes an IPv6 address to its /64 prefix and appends it
  // to the lifetime blacklist (capped at BLACKLIST_MAX = 200).
  blacklistAdd(ipv6) {
    const prefix = normalizePrefix64(ipv6);
    if (prefix === "") {
      return;
    }
    const filtered = this.blacklist.filter(
      (entry) => entry !== "" && normalizePrefix64(entry) !== prefix
    );
    const updated = [...filtered, prefix];
    this.blacklist = updated.slice(-BLACKLIST_MAX);
  }
  // isBurnt reports whether an IPv6 address belongs to a blacklisted /64 block.
  isBurnt(ipv6) {
    const prefix = normalizePrefix64(ipv6);
    if (prefix === "") {
      return false;
    }
    return this.blacklist.some(
      (entry) => entry !== "" && normalizePrefix64(entry) === prefix
    );
  }
  // hop blacklists the current edge (when requested), selects a fresh unburned
  // edge (or recycles the oldest block when all are burned), and rotates the
  // device/session/project identity.
  hop(candidatePool, burnCurrent = false, nowSeconds = Math.floor(Date.now() / 1e3)) {
    if (burnCurrent) {
      this.blacklistAdd(this.current().edge);
    }
    const effectivePool = candidatePool !== void 0 && candidatePool.length > 0 ? [...candidatePool] : this.pool;
    let chosen = "";
    let tries = 0;
    while (tries < effectivePool.length) {
      const candidate = effectivePool[(this.hops + tries) % effectivePool.length] ?? DEFAULT_AAAA_POOL[0];
      tries += 1;
      if (!this.isBurnt(candidate)) {
        chosen = candidate;
        break;
      }
    }
    if (chosen === "") {
      const oldestPrefix = this.blacklist[0];
      if (oldestPrefix !== void 0) {
        this.blacklist = this.blacklist.slice(1);
        const match = effectivePool.find(
          (edge) => normalizePrefix64(edge) === oldestPrefix
        );
        chosen = match ?? effectivePool[0] ?? DEFAULT_AAAA_POOL[0];
      } else {
        chosen = effectivePool[0] ?? DEFAULT_AAAA_POOL[0];
      }
    }
    this.hops += 1;
    this.lastHop = nowSeconds;
    this.activeLane = createLaneIdentity(this.scope, chosen);
    return this.activeLane;
  }
  // executeWithGuard runs an upstream attempt and automatically hops up to
  // maxAttempts times when a quota wall is encountered.
  async executeWithGuard(attemptFn, maxAttempts = MAX_HOP_TRIES) {
    let lane = this.current();
    let lastResult = await attemptFn(lane, 1);
    if (!isQuotaWall(lastResult.status, lastResult.bodyPreview)) {
      return lastResult;
    }
    let tries = 0;
    while (tries < maxAttempts) {
      tries += 1;
      lane = this.hop(this.pool, lastResult.burnEdge ?? true);
      lastResult = await attemptFn(lane, tries + 1);
      if (!isQuotaWall(lastResult.status, lastResult.bodyPreview)) {
        return lastResult;
      }
    }
    return lastResult;
  }
  // snapshot returns an immutable copy of the guard's state.
  snapshot() {
    const active = this.current();
    return {
      blacklist: [...this.blacklist],
      lastHop: this.lastHop,
      hops: this.hops,
      currentEdge: active.edge,
      currentPrefix64: active.prefix64,
      currentSession: active.ids.session,
      currentMachineId: active.machineId,
      pool: [...this.pool]
    };
  }
};

// src/unlimited/doctor.ts
var IPIFY_V6_URL = "https://api64.ipify.org";
function isCloudflareEgress(ip) {
  const normalized = ip.trim().toLowerCase();
  if (normalized.startsWith("2606:") || normalized.startsWith("2a09:")) {
    return true;
  }
  if (normalized.startsWith("162.159.") || normalized.startsWith("188.114.") || normalized.startsWith("104.") || normalized.startsWith("172.64.") || normalized.startsWith("172.65.") || normalized.startsWith("172.66.") || normalized.startsWith("172.67.")) {
    return true;
  }
  return false;
}
async function probeEgress(fetchImpl = fetch, runtime = "node", timeoutMs = 3e3) {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);
  try {
    const response = await fetchImpl(IPIFY_V6_URL, {
      signal: controller.signal
    });
    if (!response.ok) {
      return fallbackEgress(runtime);
    }
    const ip = (await response.text()).trim();
    if (ip === "") {
      return fallbackEgress(runtime);
    }
    const isCf = runtime === "cloudflare-worker" || isCloudflareEgress(ip);
    return {
      ip,
      prefix64: normalizePrefix64(ip),
      isCloudflare: isCf,
      leakGuardActive: isCf
    };
  } catch {
    return fallbackEgress(runtime);
  } finally {
    clearTimeout(timer);
  }
}
function fallbackEgress(runtime) {
  if (runtime === "cloudflare-worker") {
    return {
      ip: "2606:4700::worker",
      prefix64: "2606:4700:0:0",
      isCloudflare: true,
      leakGuardActive: true
    };
  }
  return {
    ip: "",
    prefix64: "",
    isCloudflare: false,
    leakGuardActive: false
  };
}
async function buildDoctorReport(guard, fetchImpl = fetch, runtime = "node") {
  const egress = await probeEgress(fetchImpl, runtime);
  const snap = guard.snapshot();
  const healthy = (runtime === "cloudflare-worker" || egress.isCloudflare) && snap.pool.length > 0;
  return {
    status: healthy ? "ok" : "degraded",
    runtime,
    egress,
    guard: {
      hops: snap.hops,
      last_hop: snap.lastHop,
      cooldown_seconds: COOLDOWN_SECONDS,
      blacklisted_count: snap.blacklist.length,
      blacklist: snap.blacklist
    },
    lane: {
      current_edge: snap.currentEdge,
      current_prefix64: snap.currentPrefix64,
      current_session: snap.currentSession,
      current_machine_id: snap.currentMachineId,
      pool_size: snap.pool.length,
      pool: snap.pool
    }
  };
}

// src/protocol/block.ts
var ANTHROPIC_REDACTED_THINKING_PLACEHOLDER = "[redacted thinking]";
function emptyBlock(kind) {
  return {
    kind,
    text: "",
    signature: "",
    encrypted: "",
    url: "",
    mediaType: "",
    data: "",
    fileId: "",
    filename: "",
    id: "",
    name: "",
    arguments: void 0,
    argumentsJSON: "",
    callId: "",
    result: void 0,
    isError: false
  };
}
function withText(block, text) {
  return { ...block, text };
}
function withURL(block, url) {
  return { ...block, url };
}
function isBridgeBlockArray(value) {
  return value.every(
    (item) => typeof item === "object" && item !== null && typeof item.kind === "string"
  );
}
function parseJSONOrStringValue(value) {
  if (value === "") {
    return void 0;
  }
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

// src/protocol/response-usage.ts
function firstNonZero(...values) {
  for (const value of values) {
    if (value !== 0) {
      return value;
    }
  }
  return 0;
}
function decodeOpenAIUsage(usage) {
  const input = firstNonZero(
    intAt(usage, "prompt_tokens"),
    intAt(usage, "input_tokens")
  );
  const output = firstNonZero(
    intAt(usage, "completion_tokens"),
    intAt(usage, "output_tokens")
  );
  let total = intAt(usage, "total_tokens");
  if (total === 0) {
    total = input + output;
  }
  const cached = firstNonZero(
    intAt(usage, "prompt_tokens_details", "cached_tokens"),
    intAt(usage, "input_tokens_details", "cached_tokens")
  );
  const cacheCreation = firstNonZero(
    intAt(usage, "cache_creation_input_tokens"),
    intAt(usage, "prompt_tokens_details", "cache_creation_input_tokens"),
    intAt(usage, "prompt_tokens_details", "cache_write_tokens"),
    intAt(usage, "input_tokens_details", "cache_creation_input_tokens")
  );
  const reasoning = firstNonZero(
    intAt(usage, "completion_tokens_details", "reasoning_tokens"),
    intAt(usage, "output_tokens_details", "reasoning_tokens")
  );
  return {
    inputTokens: input,
    outputTokens: output,
    totalTokens: total,
    cachedInputTokens: cached,
    cacheCreationTokens: cacheCreation,
    reasoningTokens: reasoning
  };
}
function decodeAnthropicUsage(usage) {
  const cached = intAt(usage, "cache_read_input_tokens");
  const cacheCreation = intAt(usage, "cache_creation_input_tokens");
  const output = intAt(usage, "output_tokens");
  const input = intAt(usage, "input_tokens") + cached + cacheCreation;
  return {
    inputTokens: input,
    outputTokens: output,
    totalTokens: input + output,
    cachedInputTokens: cached,
    cacheCreationTokens: cacheCreation,
    reasoningTokens: 0
  };
}
function openAIUsage(usage) {
  return {
    prompt_tokens: usage.inputTokens,
    completion_tokens: usage.outputTokens,
    total_tokens: usage.totalTokens,
    prompt_tokens_details: { cached_tokens: usage.cachedInputTokens },
    completion_tokens_details: { reasoning_tokens: usage.reasoningTokens }
  };
}
function anthropicUsage(usage) {
  return {
    input_tokens: Math.max(
      usage.inputTokens - usage.cachedInputTokens - usage.cacheCreationTokens,
      0
    ),
    output_tokens: usage.outputTokens,
    cache_creation_input_tokens: usage.cacheCreationTokens,
    cache_read_input_tokens: usage.cachedInputTokens
  };
}
function chatStop(stop) {
  switch (stop) {
    case "tool_use":
    case "tool_calls":
      return "tool_calls";
    case "max_tokens":
    case "length":
      return "length";
    case "content_filter":
    case "error":
      return stop;
    default:
      return "stop";
  }
}
function anthropicStop(stop) {
  switch (stop) {
    case "tool_use":
    case "tool_calls":
      return "tool_use";
    case "max_tokens":
    case "length":
      return "max_tokens";
    case "stop_sequence":
    case "pause_turn":
    case "refusal":
      return stop;
    default:
      return "end_turn";
  }
}
function canonicalChatStop(stop) {
  switch (stop) {
    case "tool_calls":
    case "function_call":
      return "tool_calls";
    case "length":
      return "length";
    case "content_filter":
      return "content_filter";
    case "error":
    case "network_error":
    case "server_error":
      return "error";
    default:
      return "stop";
  }
}
function canonicalAnthropicStop(stop) {
  switch (stop) {
    case "tool_use":
      return "tool_calls";
    case "max_tokens":
      return "length";
    case "stop_sequence":
    case "pause_turn":
    case "refusal":
      return stop;
    case "error":
    case "network_error":
    case "server_error":
      return "error";
    default:
      return "stop";
  }
}
function isToolStop(stop) {
  return stop === "tool_calls" || stop === "tool_use" || stop === "function_call";
}
function usableToolBlocks(tools) {
  return tools.filter((tool) => tool.name.trim() !== "");
}
function canonicalResponsesIncomplete(reason) {
  return reason === "content_filter" ? "content_filter" : "length";
}
function responsesIncompleteReason(stop) {
  return stop === "content_filter" ? "content_filter" : "max_output_tokens";
}

// src/protocol/encode-blocks.ts
function bridgeReasoningText(blocks) {
  if (blocks.length === 0) {
    return { text: "", ok: false };
  }
  let text = "";
  for (const block of blocks) {
    if (block.text !== "") {
      text += block.text;
    } else if (block.encrypted !== "") {
      text += ANTHROPIC_REDACTED_THINKING_PLACEHOLDER;
    }
  }
  return { text, ok: true };
}
function bridgeReasoningSignature(blocks) {
  for (let i = blocks.length - 1; i >= 0; i--) {
    const block = blocks[i];
    if (block !== void 0 && block.signature !== "") {
      return block.signature;
    }
  }
  return "";
}
function encodeChatBlocks(blocks) {
  const only = blocks.length === 1 ? blocks[0] : void 0;
  if (only !== void 0 && only.kind === "text") {
    return only.text;
  }
  const parts = [];
  for (const block of blocks) {
    switch (block.kind) {
      case "text":
        parts.push({ type: "text", text: block.text });
        break;
      case "image": {
        let url = block.url;
        if (url === "" && block.data !== "") {
          url = `data:${block.mediaType};base64,${block.data}`;
        }
        parts.push({ type: "image_url", image_url: { url } });
        break;
      }
      case "file": {
        const file = {};
        put(file, "file_id", block.fileId);
        put(file, "file_data", block.data);
        put(file, "filename", block.filename);
        parts.push({ type: "file", file });
        break;
      }
      default:
        break;
    }
  }
  return parts;
}
function encodeAnthropicBlocks(blocks) {
  const parts = [];
  for (const block of blocks) {
    switch (block.kind) {
      case "text":
        parts.push({ type: "text", text: block.text });
        break;
      case "image":
        if (block.url !== "") {
          parts.push({
            type: "image",
            source: { type: "url", url: block.url }
          });
        } else {
          parts.push({
            type: "image",
            source: {
              type: "base64",
              media_type: block.mediaType,
              data: block.data
            }
          });
        }
        break;
      case "file": {
        let source;
        if (block.url !== "") {
          source = { type: "url", url: block.url };
        } else if (block.data !== "") {
          source = {
            type: "base64",
            media_type: firstString(block.mediaType, "application/octet-stream"),
            data: block.data
          };
        }
        if (source) {
          const part = { type: "document", source };
          put(part, "title", block.filename);
          parts.push(part);
        }
        break;
      }
      case "tool_call": {
        const input = block.arguments === void 0 || block.arguments === null ? parseJSONOrStringValue(block.argumentsJSON) : block.arguments;
        parts.push({
          type: "tool_use",
          id: block.id,
          name: block.name,
          input
        });
        break;
      }
      case "tool_result": {
        let content = block.result;
        if (Array.isArray(content) && isBridgeBlockArray(content)) {
          content = encodeAnthropicBlocks(content);
        }
        parts.push({
          type: "tool_result",
          tool_use_id: block.callId,
          content,
          is_error: block.isError
        });
        break;
      }
      case "reasoning": {
        if (block.encrypted !== "") {
          parts.push({ type: "redacted_thinking", data: block.encrypted });
          break;
        }
        parts.push({
          type: "thinking",
          thinking: block.text,
          signature: block.signature
        });
        break;
      }
      default:
        break;
    }
  }
  return parts;
}
function bridgeArgumentsJSON(block) {
  if (block.argumentsJSON !== "") {
    return block.argumentsJSON;
  }
  if (block.arguments === void 0 || block.arguments === null) {
    return "{}";
  }
  try {
    return JSON.stringify(block.arguments);
  } catch {
    return "{}";
  }
}
function bridgeToolResultContent(value) {
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value)) {
    let text = "";
    let allText = true;
    for (const raw of value) {
      if (!isPlainObject(raw) || raw["type"] !== "text") {
        allText = false;
        break;
      }
      text += typeof raw["text"] === "string" ? raw["text"] : "";
    }
    if (allText) {
      return text;
    }
  }
  try {
    return JSON.stringify(value) ?? "";
  } catch {
    return "";
  }
}
function bridgeBlocksText(blocks) {
  let text = "";
  for (const block of blocks) {
    if (block.kind === "text") {
      text += block.text;
    }
  }
  return text;
}

// src/protocol/encode-shared.ts
function schemaOrDefault(value) {
  if (value === void 0 || value === null) {
    return { type: "object", properties: {} };
  }
  return value;
}
function chatResponseFormat(format) {
  if (!isPlainObject(format)) {
    return void 0;
  }
  switch (stringAt(format, "type")) {
    case "json_object":
      return { type: "json_object" };
    case "json_schema": {
      const nested = format["json_schema"];
      if (isPlainObject(nested)) {
        return { type: "json_schema", json_schema: nested };
      }
      const built = {};
      for (const key of ["name", "description", "schema", "strict"]) {
        if (key in format) {
          built[key] = format[key];
        }
      }
      return Object.keys(built).length === 0 ? void 0 : { type: "json_schema", json_schema: built };
    }
    default:
      return void 0;
  }
}
function responsesTextFormat(format) {
  if (!isPlainObject(format)) {
    return void 0;
  }
  switch (stringAt(format, "type")) {
    case "text":
    case "json_object":
      return format;
    case "json_schema": {
      const nested = format["json_schema"];
      if (!isPlainObject(nested)) {
        return format;
      }
      return { ...nested, type: "json_schema" };
    }
    default:
      return void 0;
  }
}
function encodeChatToolChoice(choice) {
  switch (choice.mode) {
    case "named":
      return { type: "function", function: { name: choice.name } };
    case "auto":
    case "none":
    case "required":
      return choice.mode;
    default:
      return void 0;
  }
}
function encodeResponsesToolChoice(choice) {
  switch (choice.mode) {
    case "named":
      return { type: "function", name: choice.name };
    case "auto":
    case "none":
    case "required":
      return choice.mode;
    default:
      return void 0;
  }
}
function encodeAnthropicToolChoice(choice) {
  switch (choice.mode) {
    case "named":
      return { type: "tool", name: choice.name };
    case "required":
      return { type: "any" };
    case "auto":
      return { type: choice.mode };
    default:
      return void 0;
  }
}
function normalizeResponsesRole(role) {
  return role === "assistant" ? "assistant" : "user";
}
var MIN_RESPONSES_MAX_OUTPUT_TOKENS = 16;
function floorResponsesMaxTokens(value) {
  if (typeof value === "number" && value > 0 && value < MIN_RESPONSES_MAX_OUTPUT_TOKENS) {
    return MIN_RESPONSES_MAX_OUTPUT_TOKENS;
  }
  return value;
}
function encodeResponsesReasoning(block, completed) {
  const id = block.id !== "" ? block.id : randomID("rs", 12);
  const summary = [];
  if (block.text !== "") {
    summary.push({ type: "summary_text", text: block.text });
  }
  const item = { id, type: "reasoning", summary };
  if (block.encrypted !== "") {
    item["encrypted_content"] = block.encrypted;
  }
  if (completed) {
    item["status"] = "completed";
  }
  return item;
}
function encodeResponsesReasoningInput(block) {
  if (block.id === "" && block.encrypted === "") {
    return { item: {}, ok: false };
  }
  return { item: encodeResponsesReasoning(block, false), ok: true };
}

// src/protocol/response-encode.ts
function encodeBridgeResponse(protocol, input) {
  const response = demotePhantomToolStop(input);
  const id = response.id !== "" ? response.id : randomID("resp", 12);
  switch (protocol) {
    case "chat":
      return encodeChatResponse(response, id);
    case "responses":
      return encodeResponsesResponse(response, id);
    case "anthropic":
      return encodeAnthropicResponse(response, id);
    default:
      return {};
  }
}
function demotePhantomToolStop(input) {
  if (!isToolStop(input.stop)) {
    return input;
  }
  const tools = usableToolBlocks(input.tools);
  if (tools.length > 0) {
    return { ...input, tools };
  }
  return { ...input, tools: [], stop: "stop" };
}
function encodeChatResponse(response, id) {
  const message = {
    role: "assistant",
    content: response.text
  };
  const reasoning = bridgeReasoningText(response.reasoning);
  if (reasoning.ok) {
    message["reasoning_content"] = reasoning.text;
  }
  const signature = bridgeReasoningSignature(response.reasoning);
  if (signature !== "") {
    message["reasoning_signature"] = signature;
  }
  if (response.tools.length > 0) {
    const calls = response.tools.map((tool) => ({
      id: tool.id,
      type: "function",
      function: {
        name: tool.name,
        arguments: bridgeArgumentsJSON(tool)
      }
    }));
    message["tool_calls"] = calls;
  }
  return {
    id: asPrefix(id, "chatcmpl"),
    object: "chat.completion",
    created: response.created,
    model: response.model,
    choices: [
      {
        index: 0,
        message,
        finish_reason: chatStop(response.stop)
      }
    ],
    usage: openAIUsage(response.usage)
  };
}
function encodeResponsesResponse(response, id) {
  const output = [];
  for (const reasoning of response.reasoning) {
    output.push(encodeResponsesReasoning(reasoning, true));
  }
  if (response.text !== "") {
    output.push({
      id: randomID("msg", 12),
      type: "message",
      status: "completed",
      role: "assistant",
      content: [
        { type: "output_text", text: response.text, annotations: [] }
      ]
    });
  }
  for (const tool of response.tools) {
    output.push({
      id: randomID("fc", 12),
      type: "function_call",
      status: "completed",
      call_id: tool.id,
      name: tool.name,
      arguments: bridgeArgumentsJSON(tool)
    });
  }
  let status = "completed";
  let incomplete = null;
  if (response.stop === "length" || response.stop === "content_filter") {
    status = "incomplete";
    incomplete = { reason: responsesIncompleteReason(response.stop) };
  } else if (response.stop === "error") {
    status = "failed";
  }
  return {
    id: asPrefix(id, "resp"),
    object: "response",
    created_at: response.created,
    status,
    model: response.model,
    output,
    error: null,
    incomplete_details: incomplete,
    usage: {
      input_tokens: response.usage.inputTokens,
      output_tokens: response.usage.outputTokens,
      total_tokens: response.usage.totalTokens,
      input_tokens_details: { cached_tokens: response.usage.cachedInputTokens },
      output_tokens_details: {
        reasoning_tokens: response.usage.reasoningTokens
      }
    }
  };
}
function encodeAnthropicResponse(response, id) {
  const content = [...encodeAnthropicBlocks(response.reasoning)];
  if (response.text !== "") {
    content.push({ type: "text", text: response.text });
  }
  for (const tool of response.tools) {
    content.push({
      type: "tool_use",
      id: tool.id,
      name: tool.name,
      input: toolInput(tool)
    });
  }
  return {
    id: asPrefix(id, "msg"),
    type: "message",
    role: "assistant",
    model: response.model,
    content,
    stop_reason: anthropicStop(response.stop),
    stop_sequence: null,
    usage: anthropicUsage(response.usage)
  };
}
function toolInput(tool) {
  if (tool.arguments === void 0 || tool.arguments === null) {
    return parseJSONOrStringValue(tool.argumentsJSON);
  }
  return tool.arguments;
}

// src/protocol/sse.ts
var MAX_LINE_BYTES = 16 * 1024 * 1024;
var SSELineTooLongError = class extends Error {
  constructor() {
    super("upstream SSE line exceeds the 16 MiB limit");
  }
};
var SSEReader = class {
  buffer = "";
  decoder = new TextDecoder("utf-8");
  encoder = new TextEncoder();
  eventName = "";
  dataLines = [];
  sawData = false;
  closed = false;
  // push feeds bytes into the reader and returns the records that became
  // complete. Bytes are decoded as a stream so a character split across two
  // pushes is not corrupted.
  push(chunk) {
    if (this.closed) {
      return [];
    }
    this.buffer += this.decoder.decode(chunk, { stream: true });
    return this.drain(false);
  }
  // close flushes the decoder and reports that the stream ended. A record that
  // was never terminated by a blank line is dropped, and the caller is told the
  // stream ended unexpectedly.
  close() {
    if (this.closed) {
      return { records: [], truncated: false };
    }
    this.closed = true;
    const tail = this.decoder.decode();
    if (tail !== "") {
      this.buffer += tail;
    }
    const records = this.drain(false);
    return { records, truncated: this.sawData };
  }
  drain(final) {
    const records = [];
    for (; ; ) {
      const boundary = this.nextLineBoundary();
      if (boundary === void 0) {
        break;
      }
      const line = this.buffer.slice(0, boundary);
      this.buffer = this.buffer.slice(boundary + 1);
      const record = this.consumeLine(line);
      if (record !== void 0) {
        records.push(record);
      }
    }
    if (final && this.buffer !== "") {
      this.buffer = "";
    }
    return records;
  }
  // nextLineBoundary returns the index of the next newline, or undefined when
  // the buffer holds no complete line yet.
  nextLineBoundary() {
    const index = this.buffer.indexOf("\n");
    return index === -1 ? void 0 : index;
  }
  // consumeLine applies one line of the SSE grammar and returns a record when
  // the line closes one.
  consumeLine(raw) {
    if (this.encoder.encode(raw).length > MAX_LINE_BYTES) {
      throw new SSELineTooLongError();
    }
    const line = raw.endsWith("\r") ? raw.slice(0, -1) : raw;
    if (line === "") {
      if (!this.sawData) {
        this.eventName = "";
        this.dataLines = [];
        return void 0;
      }
      const record = {
        event: this.eventName,
        data: this.dataLines.join("\n")
      };
      this.eventName = "";
      this.dataLines = [];
      this.sawData = false;
      return record;
    }
    if (line.startsWith(":")) {
      return void 0;
    }
    const colon = line.indexOf(":");
    const field = colon === -1 ? line : line.slice(0, colon);
    let value = colon === -1 ? "" : line.slice(colon + 1);
    if (value.startsWith(" ")) {
      value = value.slice(1);
    }
    switch (field) {
      case "event":
        this.eventName = value.trim();
        break;
      case "data":
        this.dataLines.push(value.trim());
        this.sawData = true;
        break;
      default:
        break;
    }
    return void 0;
  }
};

// src/protocol/stream-types.ts
function streamEvent(kind, fields = {}) {
  return {
    kind,
    responseID: "",
    model: "",
    text: "",
    signature: "",
    toolKey: "",
    toolID: "",
    toolName: "",
    stop: "",
    error: "",
    errorType: "",
    encrypted: "",
    usage: void 0,
    ...fields
  };
}
var errStreamUpstreamFailure = new Error(
  "upstream stream failure delivered"
);
var errStreamNormalTermination = new Error(
  "upstream stream terminated normally"
);
var errSSEUnexpectedEOF = new Error("unexpected end of SSE stream");

// src/protocol/stream-parser-shared.ts
function sprint(value) {
  if (value === void 0 || value === null) {
    return "<nil>";
  }
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(value);
}
function mergeToolName(current, fragment) {
  if (current === "" || fragment === current) {
    return fragment;
  }
  if (fragment.startsWith(current)) {
    return fragment;
  }
  return current + fragment;
}
function responseToolKey(event, item) {
  if (item !== void 0) {
    const id2 = stringAt(item, "id");
    if (id2 !== "") {
      return id2;
    }
  }
  const id = stringAt(event, "item_id");
  if (id !== "") {
    return id;
  }
  return sprint(event["output_index"]);
}
function streamErrorMessage(value, fallback) {
  const nested = stringAt(value, "error", "message");
  if (nested !== "") {
    return nested;
  }
  const top = stringAt(value, "message");
  if (top !== "") {
    return top;
  }
  const bare = value["error"];
  if (typeof bare === "string" && bare !== "") {
    return bare;
  }
  return fallback;
}
function streamErrorType(value) {
  return firstString(
    stringAt(value, "error", "type"),
    stringAt(value, "error", "code"),
    "upstream_error"
  );
}
function isStreamErrorFinish(stop) {
  const normalized = stop.trim().toLowerCase();
  return normalized === "error" || normalized === "network_error" || normalized === "server_error";
}
var ToolTracker = class {
  started = /* @__PURE__ */ new Map();
  ids = /* @__PURE__ */ new Map();
  names = /* @__PURE__ */ new Map();
  order = [];
  argumentKeys = /* @__PURE__ */ new Set();
  reasoningKeys = /* @__PURE__ */ new Set();
  // ensure registers a tool key the first time it is seen and keeps the order
  // in which the calls appeared.
  ensure(key) {
    if (this.started.has(key)) {
      return;
    }
    this.started.set(key, false);
    this.order.push(key);
  }
  setID(key, id) {
    if (id !== "") {
      this.ids.set(key, id);
    }
  }
  setName(key, name) {
    if (name !== "") {
      this.names.set(key, name);
    }
  }
  id(key) {
    return this.ids.get(key) ?? "";
  }
  name(key) {
    return this.names.get(key) ?? "";
  }
  isStarted(key) {
    return this.started.get(key) === true;
  }
  markStarted(key) {
    this.started.set(key, true);
  }
  keys() {
    return [...this.order];
  }
  markArguments(key) {
    this.argumentKeys.add(key);
  }
  hasArguments(key) {
    return this.argumentKeys.has(key);
  }
  markReasoning(key) {
    this.reasoningKeys.add(key);
  }
  hasReasoning(key) {
    return this.reasoningKeys.has(key);
  }
};

// src/protocol/stream-parser-anthropic.ts
var AnthropicStreamParser = class {
  parse(eventName, value) {
    const typeName = stringAt(value, "type") || eventName;
    switch (typeName) {
      case "message_start":
        return this.messageStart(value);
      case "content_block_start":
        return this.contentBlockStart(value);
      case "content_block_delta":
        return this.contentBlockDelta(value);
      case "message_delta":
        return this.messageDelta(value);
      case "message_stop":
        return [streamEvent("done")];
      case "error":
        return [
          streamEvent("error", {
            error: firstString(
              stringAt(value, "error", "message"),
              "upstream Anthropic stream error"
            ),
            errorType: firstString(
              stringAt(value, "error", "type"),
              "upstream_error"
            )
          })
        ];
      default:
        return [];
    }
  }
  messageStart(value) {
    const message = mapAt(value, "message");
    const events = [
      streamEvent("start", {
        responseID: stringAt(message, "id"),
        model: stringAt(message, "model")
      })
    ];
    const usageMap = mapAt(message, "usage");
    if (Object.keys(usageMap).length > 0) {
      events.push(streamEvent("usage", { usage: decodeAnthropicUsage(usageMap) }));
    }
    return events;
  }
  contentBlockStart(value) {
    const block = mapAt(value, "content_block");
    switch (stringAt(block, "type")) {
      case "thinking": {
        const events = [];
        const thinking = stringAt(block, "thinking");
        if (thinking !== "") {
          events.push(streamEvent("reasoning", { text: thinking }));
        }
        const signature = stringAt(block, "signature");
        if (signature !== "") {
          events.push(streamEvent("reasoning_signature", { signature }));
        }
        return events;
      }
      case "redacted_thinking":
        return [
          streamEvent("reasoning", { encrypted: stringAt(block, "data") })
        ];
      case "tool_use":
        return [
          streamEvent("tool_start", {
            toolKey: sprint(value["index"]),
            toolID: stringAt(block, "id"),
            toolName: stringAt(block, "name")
          })
        ];
      case "text": {
        const text = stringAt(block, "text");
        return text === "" ? [] : [streamEvent("text", { text })];
      }
      default:
        return [];
    }
  }
  contentBlockDelta(value) {
    const delta = mapAt(value, "delta");
    switch (stringAt(delta, "type")) {
      case "thinking_delta":
        return [
          streamEvent("reasoning", { text: stringAt(delta, "thinking") })
        ];
      case "signature_delta":
        return [
          streamEvent("reasoning_signature", {
            signature: stringAt(delta, "signature")
          })
        ];
      case "text_delta":
        return [streamEvent("text", { text: stringAt(delta, "text") })];
      case "input_json_delta":
        return [
          streamEvent("tool_delta", {
            toolKey: sprint(value["index"]),
            text: stringAt(delta, "partial_json")
          })
        ];
      default:
        return [];
    }
  }
  messageDelta(value) {
    const events = [];
    const usageMap = mapAt(value, "usage");
    if (Object.keys(usageMap).length > 0) {
      events.push(streamEvent("usage", { usage: decodeAnthropicUsage(usageMap) }));
    }
    const stop = stringAt(value, "delta", "stop_reason");
    if (stop === "") {
      return events;
    }
    if (isStreamErrorFinish(stop)) {
      events.push(
        streamEvent("error", {
          error: "upstream Anthropic stream failed",
          errorType: "upstream_error"
        })
      );
      return events;
    }
    events.push(streamEvent("finish", { stop }));
    return events;
  }
};

// src/protocol/stream-parser-chat.ts
var ChatStreamParser = class {
  tracker = new ToolTracker();
  started = false;
  parse(eventName, value) {
    if (eventName === "error") {
      return [this.errorEvent(value, "upstream Chat stream error")];
    }
    if (value["error"] !== void 0 && value["error"] !== null) {
      return [this.errorEvent(value, "upstream Chat stream error")];
    }
    const events = [];
    if (!this.started) {
      const id = stringAt(value, "id");
      if (id !== "") {
        this.started = true;
        events.push(
          streamEvent("start", {
            responseID: id,
            model: stringAt(value, "model")
          })
        );
      }
    }
    const usageMap = mapAt(value, "usage");
    if (Object.keys(usageMap).length > 0) {
      events.push(streamEvent("usage", { usage: decodeOpenAIUsage(usageMap) }));
    }
    for (const raw of sliceAt(value, "choices")) {
      const choice = mapAt(raw);
      events.push(...this.parseChoice(choice));
    }
    return events;
  }
  parseChoice(choice) {
    const events = [];
    const delta = mapAt(choice, "delta");
    const reasoning = firstString(
      stringAt(delta, "reasoning_content"),
      stringAt(delta, "reasoning")
    );
    if (reasoning !== "") {
      events.push(streamEvent("reasoning", { text: reasoning }));
    }
    const text = stringAt(delta, "content");
    if (text !== "") {
      events.push(streamEvent("text", { text }));
    }
    for (const rawCall of sliceAt(delta, "tool_calls")) {
      events.push(...this.parseToolCall(mapAt(rawCall)));
    }
    const stop = stringAt(choice, "finish_reason");
    if (stop !== "") {
      if (isStreamErrorFinish(stop)) {
        events.push(
          streamEvent("error", {
            error: firstString(
              stringAt(choice, "error", "message"),
              "upstream Chat stream failed"
            ),
            errorType: "upstream_error"
          })
        );
        return events;
      }
      events.push(...this.startPendingTools());
      events.push(streamEvent("finish", { stop }));
    }
    return events;
  }
  parseToolCall(call) {
    const events = [];
    const key = sprint(firstAnyIndex(call));
    const fn = mapAt(call, "function");
    this.tracker.ensure(key);
    this.tracker.setID(key, stringAt(call, "id"));
    const name = stringAt(fn, "name");
    if (name !== "") {
      this.tracker.setName(
        key,
        mergeToolName(this.tracker.name(key), name)
      );
    }
    const args = stringAt(fn, "arguments");
    if (args === "") {
      return events;
    }
    if (!this.tracker.isStarted(key) && this.tracker.name(key) !== "") {
      this.tracker.markStarted(key);
      events.push(this.toolStart(key));
    }
    events.push(
      streamEvent("tool_delta", {
        toolKey: key,
        toolID: this.tracker.id(key),
        toolName: this.tracker.name(key),
        text: args
      })
    );
    return events;
  }
  // startPendingTools announces the calls whose arguments never arrived, so a
  // tool that only carries a name is still delivered to the client.
  startPendingTools() {
    const events = [];
    for (const key of this.tracker.keys()) {
      if (!this.tracker.isStarted(key) && this.tracker.name(key) !== "") {
        this.tracker.markStarted(key);
        events.push(this.toolStart(key));
      }
    }
    return events;
  }
  toolStart(key) {
    return streamEvent("tool_start", {
      toolKey: key,
      toolID: this.tracker.id(key),
      toolName: this.tracker.name(key)
    });
  }
  errorEvent(value, fallback) {
    return streamEvent("error", {
      error: streamErrorMessage(value, fallback),
      errorType: streamErrorType(value)
    });
  }
};
function firstAnyIndex(call) {
  const index = call["index"];
  if (index !== void 0 && index !== null) {
    return index;
  }
  return stringAt(call, "id");
}

// src/protocol/decode-reasoning.ts
function decodeChatReasoning(message) {
  let value;
  if ("reasoning_content" in message) {
    value = message["reasoning_content"];
  } else {
    value = message["reasoning"];
  }
  if (typeof value !== "string") {
    return [];
  }
  const block = emptyBlock("reasoning");
  block.text = value;
  block.signature = stringAt(message, "reasoning_signature");
  return [block];
}
function decodeResponsesReasoning(item) {
  let text = "";
  for (const raw of sliceAt(item, "summary")) {
    text += stringAt(raw, "text");
  }
  const content = item["content"];
  if (content !== void 0 && content !== null) {
    for (const raw of Array.isArray(content) ? content : [content]) {
      text += stringAt(raw, "text");
    }
  }
  const encrypted = stringAt(item, "encrypted_content");
  if (text === "" && encrypted === "") {
    return [];
  }
  const block = emptyBlock("reasoning");
  block.id = stringAt(item, "id");
  block.text = text;
  block.encrypted = encrypted;
  return [block];
}
function anthropicReasoning(input) {
  const stated = firstAny(
    mapAt(input, "output_config")["effort"],
    input["effort"]
  );
  const effort = normalizeEffort(stated);
  if (effort.ok) {
    if (effort.value === void 0) {
      return void 0;
    }
    const thinking = input["thinking"];
    if (isPlainObject(thinking)) {
      return { ...thinking, effort: effort.value };
    }
    return effort.value;
  }
  return input["thinking"];
}
function normalizeEffort(value) {
  if (typeof value !== "string") {
    return { value: void 0, ok: false };
  }
  const mode = value.trim().toLowerCase();
  if (mode === "none" || mode === "disabled") {
    return { value: void 0, ok: true };
  }
  if (mode === "") {
    return { value: void 0, ok: false };
  }
  return { value, ok: true };
}

// src/protocol/stream-parser-responses.ts
var ResponsesStreamParser = class {
  tracker = new ToolTracker();
  parse(eventName, value) {
    const typeName = stringAt(value, "type") || eventName;
    switch (typeName) {
      case "error":
        return [
          streamEvent("error", {
            error: streamErrorMessage(
              value,
              "upstream Responses stream error"
            ),
            errorType: streamErrorType(value)
          })
        ];
      case "response.created": {
        const response = mapAt(value, "response");
        return [
          streamEvent("start", {
            responseID: stringAt(response, "id"),
            model: stringAt(response, "model")
          })
        ];
      }
      case "response.output_text.delta":
        return [streamEvent("text", { text: stringAt(value, "delta") })];
      case "response.reasoning_summary_text.delta": {
        this.tracker.markReasoning(responseToolKey(value, void 0));
        return [streamEvent("reasoning", { text: stringAt(value, "delta") })];
      }
      case "response.output_item.added":
        return this.outputItemAdded(value);
      case "response.function_call_arguments.delta":
        return this.argumentsDelta(value);
      case "response.function_call_arguments.done":
        return this.argumentsDone(value);
      case "response.output_item.done":
        return this.outputItemDone(value);
      case "response.completed":
      case "response.incomplete":
      case "response.failed":
      case "response.done":
        return this.terminated(typeName, value);
      default:
        return [];
    }
  }
  outputItemAdded(value) {
    const item = mapAt(value, "item");
    if (stringAt(item, "type") !== "function_call") {
      return [];
    }
    const key = responseToolKey(value, item);
    this.tracker.ensure(key);
    this.tracker.setID(key, stringAt(item, "call_id"));
    this.tracker.setName(key, stringAt(item, "name"));
    if (this.tracker.name(key) === "") {
      return [];
    }
    this.tracker.markStarted(key);
    return [this.toolStart(key)];
  }
  argumentsDelta(value) {
    const key = responseToolKey(value, void 0);
    this.tracker.markArguments(key);
    return [
      streamEvent("tool_delta", {
        toolKey: key,
        toolID: this.tracker.id(key),
        toolName: this.tracker.name(key),
        text: stringAt(value, "delta")
      })
    ];
  }
  argumentsDone(value) {
    const key = responseToolKey(value, void 0);
    if (this.tracker.hasArguments(key)) {
      return [];
    }
    this.tracker.markArguments(key);
    return [
      streamEvent("tool_delta", {
        toolKey: key,
        toolID: this.tracker.id(key),
        toolName: this.tracker.name(key),
        text: stringAt(value, "arguments")
      })
    ];
  }
  outputItemDone(value) {
    const item = mapAt(value, "item");
    const type = stringAt(item, "type");
    if (type === "reasoning") {
      return this.reasoningDone(value, item);
    }
    if (type !== "function_call") {
      return [];
    }
    const key = responseToolKey(value, item);
    this.tracker.ensure(key);
    this.tracker.setID(key, stringAt(item, "call_id"));
    this.tracker.setName(key, stringAt(item, "name"));
    const events = [];
    if (!this.tracker.isStarted(key)) {
      this.tracker.markStarted(key);
      events.push(this.toolStart(key));
    }
    if (!this.tracker.hasArguments(key)) {
      const args = stringAt(item, "arguments");
      if (args !== "") {
        events.push(streamEvent("tool_delta", { toolKey: key, text: args }));
      }
    }
    return events;
  }
  reasoningDone(value, item) {
    const key = responseToolKey(value, item);
    if (this.tracker.hasReasoning(key)) {
      return [];
    }
    const first = decodeResponsesReasoning(item)[0];
    if (first === void 0) {
      return [];
    }
    return [
      streamEvent("reasoning", {
        text: first.text,
        encrypted: first.encrypted
      })
    ];
  }
  terminated(typeName, value) {
    const response = mapAt(value, "response");
    const usageMap = mapAt(response, "usage");
    if (typeName === "response.failed" || stringAt(response, "status") === "failed") {
      const errorEvent = streamEvent("error", {
        error: firstString(
          stringAt(response, "error", "message"),
          stringAt(value, "error", "message"),
          "upstream Responses request failed"
        ),
        errorType: firstString(
          stringAt(response, "error", "code"),
          "upstream_error"
        )
      });
      if (Object.keys(usageMap).length === 0) {
        return [errorEvent];
      }
      return [
        streamEvent("usage", { usage: decodeOpenAIUsage(usageMap) }),
        errorEvent
      ];
    }
    const stop = typeName === "response.incomplete" ? canonicalResponsesIncomplete(
      stringAt(response, "incomplete_details", "reason")
    ) : this.completedStop(response);
    const events = [];
    if (Object.keys(usageMap).length > 0) {
      events.push(streamEvent("usage", { usage: decodeOpenAIUsage(usageMap) }));
    }
    events.push(streamEvent("finish", { stop }));
    events.push(streamEvent("done"));
    return events;
  }
  // completedStop decides how a finished Responses turn is reported. The
  // completed event carries no stop reason, so the function_call items in its
  // output — or the tool calls seen earlier — are the only signal that the
  // turn ended waiting for tool results.
  completedStop(response) {
    for (const raw of sliceAt(response, "output")) {
      if (stringAt(mapAt(raw), "type") === "function_call") {
        return "tool_calls";
      }
    }
    return this.tracker.keys().length > 0 ? "tool_calls" : "stop";
  }
  toolStart(key) {
    return streamEvent("tool_start", {
      toolKey: key,
      toolID: this.tracker.id(key),
      toolName: this.tracker.name(key)
    });
  }
};

// src/protocol/stream-parser.ts
var StreamParser = class {
  protocol;
  parser;
  constructor(protocol) {
    this.protocol = protocol;
    this.parser = createParser(protocol);
  }
  // parse turns one SSE event into zero or more bridge events. A "[DONE]"
  // terminator is only valid on Chat, which uses it to end the stream.
  parse(eventName, data) {
    if (data === "[DONE]") {
      if (this.protocol !== "chat") {
        throw new Error(
          `unexpected [DONE] terminator for ${this.protocol} stream`
        );
      }
      return [streamEvent("done")];
    }
    let value;
    try {
      value = JSON.parse(data);
    } catch (error) {
      throw new Error(`invalid upstream SSE JSON: ${errorMessage(error)}`);
    }
    return this.parser.parse(eventName, mapAt(value));
  }
};
function createParser(protocol) {
  switch (protocol) {
    case "chat":
      return new ChatStreamParser();
    case "anthropic":
      return new AnthropicStreamParser();
    case "responses":
      return new ResponsesStreamParser();
    default:
      throw new Error(`unsupported stream protocol "${protocol}"`);
  }
}
function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

// src/protocol/stream-writer.ts
function mergeBridgeUsage(destination, source) {
  const merged = {
    inputTokens: source.inputTokens !== 0 ? source.inputTokens : destination.inputTokens,
    outputTokens: source.outputTokens !== 0 ? source.outputTokens : destination.outputTokens,
    totalTokens: source.totalTokens !== 0 ? Math.max(destination.totalTokens, source.totalTokens) : destination.totalTokens,
    cachedInputTokens: source.cachedInputTokens !== 0 ? source.cachedInputTokens : destination.cachedInputTokens,
    cacheCreationTokens: source.cacheCreationTokens !== 0 ? source.cacheCreationTokens : destination.cacheCreationTokens,
    reasoningTokens: source.reasoningTokens !== 0 ? source.reasoningTokens : destination.reasoningTokens
  };
  merged.totalTokens = Math.max(
    merged.totalTokens,
    merged.inputTokens + merged.outputTokens
  );
  return merged;
}

// src/protocol/collapse.ts
async function collapseStream(source, protocol, model) {
  const parser = new StreamParser(protocol);
  const accumulator = new CollapseAccumulator(model);
  const reader = new SSEReader();
  let terminated = false;
  let streamError;
  for await (const chunk of source) {
    for (const record of reader.push(chunk)) {
      const outcome = consumeRecord(
        parser,
        accumulator,
        record.event,
        record.data
      );
      if (outcome.stop) {
        terminated = true;
        break;
      }
      if (outcome.error !== void 0) {
        streamError = outcome.error;
        break;
      }
    }
    if (terminated || streamError !== void 0) {
      break;
    }
  }
  if (streamError !== void 0) {
    throw streamError;
  }
  if (!terminated) {
    reader.close();
    throw errSSEUnexpectedEOF;
  }
  const response = accumulator.response();
  return JSON.stringify(encodeBridgeResponse(protocol, response));
}
function consumeRecord(parser, accumulator, eventName, data) {
  let events;
  try {
    events = parser.parse(eventName, data);
  } catch (error) {
    return { stop: false, error: asError(error) };
  }
  for (const event of events) {
    if (event.kind === "done") {
      return { stop: true, error: void 0 };
    }
    if (event.kind === "error") {
      const message = event.error !== "" ? event.error : "upstream stream failed";
      return { stop: false, error: new Error(message) };
    }
    accumulator.apply(event);
  }
  return { stop: false, error: void 0 };
}
function asError(error) {
  return error instanceof Error ? error : new Error(String(error));
}
var CollapseAccumulator = class {
  text = "";
  reasoning = [];
  tools = [];
  toolIndex = /* @__PURE__ */ new Map();
  openReasoning;
  id = "";
  model;
  stop = "";
  usage = {
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    cachedInputTokens: 0,
    cacheCreationTokens: 0,
    reasoningTokens: 0
  };
  created;
  constructor(model) {
    this.model = model;
    this.created = Math.floor(Date.now() / 1e3);
  }
  // apply folds one stream event into the response. Reasoning text and
  // signatures accumulate into the open reasoning block, while encrypted
  // reasoning is stored in a block of its own that is closed at once.
  apply(event) {
    switch (event.kind) {
      case "start":
        if (event.responseID !== "") {
          this.id = event.responseID;
        }
        if (event.model !== "") {
          this.model = event.model;
        }
        return;
      case "text":
        this.text += event.text;
        return;
      case "reasoning": {
        if (event.text === "" && event.encrypted === "" && event.signature === "") {
          return;
        }
        const block = this.openReasoningBlock();
        block.text += event.text;
        if (event.encrypted !== "") {
          this.closeReasoning();
          const encrypted = this.openReasoningBlock();
          encrypted.encrypted += event.encrypted;
          this.closeReasoning();
        }
        return;
      }
      case "reasoning_signature": {
        const block = this.openReasoningBlock();
        block.signature += event.signature;
        return;
      }
      case "tool_start":
        this.toolBlock(event.toolKey, event.toolID, event.toolName);
        return;
      case "tool_delta": {
        const block = this.toolBlock(event.toolKey, event.toolID, event.toolName);
        block.argumentsJSON += event.text;
        return;
      }
      case "usage":
        if (event.usage !== void 0) {
          this.usage = mergeBridgeUsage(this.usage, event.usage);
        }
        return;
      case "finish":
        this.stop = event.stop;
        return;
      default:
        return;
    }
  }
  // openReasoningBlock returns the reasoning block that deltas accumulate
  // into, appending a new one when none is open: before the first reasoning
  // event, and after an encrypted event closed the previous block.
  openReasoningBlock() {
    if (this.openReasoning === void 0) {
      this.reasoning.push(emptyBlock("reasoning"));
      this.openReasoning = this.reasoning.length - 1;
    }
    const block = this.reasoning[this.openReasoning];
    if (block === void 0) {
      throw new Error("collapse accumulator lost its reasoning block");
    }
    return block;
  }
  // closeReasoning closes the open reasoning block, so the next reasoning
  // delta starts a new one.
  closeReasoning() {
    this.openReasoning = void 0;
  }
  // toolBlock returns the tool call for a stream tool key, appending it on
  // first sight and filling in an ID or name that earlier events lacked.
  toolBlock(key, id, name) {
    const index = this.toolIndex.get(key);
    if (index !== void 0) {
      const block2 = this.tools[index];
      if (block2 === void 0) {
        throw new Error("collapse accumulator lost its tool block");
      }
      if (block2.id === "") {
        block2.id = id;
      }
      if (block2.name === "") {
        block2.name = name;
      }
      return block2;
    }
    const block = emptyBlock("tool_call");
    block.id = id;
    block.name = name;
    this.tools.push(block);
    this.toolIndex.set(key, this.tools.length - 1);
    return block;
  }
  response() {
    return {
      id: this.id,
      model: this.model,
      text: this.text,
      reasoning: [...this.reasoning],
      tools: [...this.tools],
      stop: this.stop,
      error: "",
      usage: this.usage,
      created: this.created
    };
  }
};

// src/protocol/error.ts
var ProtocolError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "ProtocolError";
  }
};
function buildErrorEnvelope(protocol, status, message, kind) {
  if (protocol === "anthropic") {
    return {
      status,
      body: { type: "error", error: { type: kind, message } }
    };
  }
  return {
    status,
    body: {
      error: { message, type: kind, param: null, code: null }
    }
  };
}

// src/protocol/decode-blocks.ts
function decodeOpenAIBlocks(value) {
  if (typeof value === "string") {
    return value === "" ? [] : [withText(emptyBlock("text"), value)];
  }
  if (isPlainObject(value)) {
    return decodeOpenAIBlocks([value]);
  }
  if (Array.isArray(value)) {
    const blocks = [];
    for (const raw of value) {
      if (!isPlainObject(raw)) {
        throw new ProtocolError("OpenAI content block must be an object");
      }
      const type = stringAt(raw, "type");
      switch (type) {
        case "text":
        case "input_text":
        case "output_text":
          blocks.push(withText(emptyBlock("text"), stringAt(raw, "text")));
          break;
        case "image_url":
          blocks.push(
            withURL(
              emptyBlock("image"),
              firstString(
                stringAt(raw, "image_url", "url"),
                stringAt(raw, "image_url")
              )
            )
          );
          break;
        case "input_image":
          blocks.push(withURL(emptyBlock("image"), stringAt(raw, "image_url")));
          break;
        case "file":
        case "input_file": {
          const file = mapAt(raw, "file");
          const block = emptyBlock("file");
          block.fileId = firstString(
            stringAt(raw, "file_id"),
            stringAt(file, "file_id")
          );
          block.filename = firstString(
            stringAt(raw, "filename"),
            stringAt(file, "filename")
          );
          block.mediaType = firstString(
            stringAt(raw, "media_type"),
            stringAt(file, "media_type")
          );
          block.data = firstString(
            stringAt(raw, "file_data"),
            stringAt(file, "file_data")
          );
          blocks.push(block);
          break;
        }
        default:
          throw new ProtocolError(
            `unsupported OpenAI content block type ${JSON.stringify(type)}`
          );
      }
    }
    return blocks;
  }
  if (value === void 0 || value === null) {
    return [];
  }
  throw new ProtocolError("unsupported OpenAI content value");
}
function decodeAnthropicBlocks(value) {
  if (typeof value === "string") {
    return value === "" ? [] : [withText(emptyBlock("text"), value)];
  }
  const blocks = [];
  for (const raw of asBlocks(value)) {
    if (!isPlainObject(raw)) {
      throw new ProtocolError("Anthropic content block must be an object");
    }
    const type = stringAt(raw, "type");
    switch (type) {
      case "thinking": {
        const block = emptyBlock("reasoning");
        block.text = stringAt(raw, "thinking");
        block.signature = stringAt(raw, "signature");
        blocks.push(block);
        break;
      }
      case "redacted_thinking": {
        const block = emptyBlock("reasoning");
        block.encrypted = stringAt(raw, "data");
        blocks.push(block);
        break;
      }
      case "text":
        blocks.push(withText(emptyBlock("text"), stringAt(raw, "text")));
        break;
      case "image": {
        const source = mapAt(raw, "source");
        const block = emptyBlock("image");
        if (stringAt(source, "type") === "url") {
          block.url = stringAt(source, "url");
        } else {
          block.mediaType = stringAt(source, "media_type");
          block.data = stringAt(source, "data");
        }
        blocks.push(block);
        break;
      }
      case "document": {
        const source = mapAt(raw, "source");
        if (stringAt(source, "type") === "text") {
          blocks.push(
            withText(
              emptyBlock("text"),
              firstString(stringAt(source, "data"), stringAt(source, "text"))
            )
          );
          break;
        }
        const block = emptyBlock("file");
        block.url = stringAt(source, "url");
        block.mediaType = stringAt(source, "media_type");
        block.data = firstString(
          stringAt(source, "data"),
          stringAt(source, "text")
        );
        block.filename = stringAt(raw, "title");
        blocks.push(block);
        break;
      }
      case "tool_use": {
        const block = emptyBlock("tool_call");
        block.id = stringAt(raw, "id");
        block.name = stringAt(raw, "name");
        block.arguments = raw["input"];
        blocks.push(block);
        break;
      }
      case "tool_result": {
        const block = emptyBlock("tool_result");
        block.callId = stringAt(raw, "tool_use_id");
        block.result = raw["content"];
        block.isError = boolAt(raw, "is_error") ?? false;
        blocks.push(block);
        break;
      }
      default:
        throw new ProtocolError(
          `unsupported Anthropic content block type ${JSON.stringify(type)}`
        );
    }
  }
  return blocks;
}
function asBlocks(value) {
  if (value === void 0 || value === null) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
}

// src/protocol/response-decode.ts
function decodeChatReasoning2(message) {
  let value = message["reasoning_content"];
  if (value === void 0) {
    value = message["reasoning"];
  }
  if (typeof value !== "string") {
    return [];
  }
  const block = emptyBlock("reasoning");
  block.text = value;
  block.signature = stringAt(message, "reasoning_signature");
  return [block];
}
function decodeResponsesReasoning2(item) {
  let text = "";
  for (const raw of asArray(item["summary"])) {
    text += stringAt(raw, "text");
  }
  const content = item["content"];
  if (content !== void 0 && content !== null) {
    for (const raw of asArray(content)) {
      text += stringAt(raw, "text");
    }
  }
  const encrypted = stringAt(item, "encrypted_content");
  if (text === "" && encrypted === "") {
    return [];
  }
  const block = emptyBlock("reasoning");
  block.id = stringAt(item, "id");
  block.text = text;
  block.encrypted = encrypted;
  return [block];
}
function asArray(value) {
  if (value === void 0 || value === null) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
}
function decodeBridgeResponse(protocol, input) {
  const response = {
    id: stringAt(input, "id"),
    model: stringAt(input, "model"),
    text: "",
    reasoning: [],
    tools: [],
    stop: "",
    error: "",
    usage: {
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      cachedInputTokens: 0,
      cacheCreationTokens: 0,
      reasoningTokens: 0
    },
    created: intAt(input, "created")
  };
  if (response.created === 0) {
    response.created = intAt(input, "created_at");
  }
  if (response.created === 0) {
    response.created = Math.floor(Date.now() / 1e3);
  }
  switch (protocol) {
    case "chat":
      decodeChatResponse(response, input);
      break;
    case "responses":
      decodeResponsesResponse(response, input);
      break;
    case "anthropic":
      decodeAnthropicResponse(response, input);
      break;
    default:
      throw new ProtocolError(
        `unsupported response protocol ${JSON.stringify(protocol)}`
      );
  }
  return response;
}
function decodeChatResponse(response, input) {
  const message = stringAt(input, "error", "message");
  if (message !== "") {
    response.error = message;
    return;
  }
  const choices = sliceAt(input, "choices");
  if (choices.length === 0) {
    throw new ProtocolError("chat response contains no choices");
  }
  const choice = choices[0];
  const body = isPlainObject(choice) ? choice : {};
  const messageBody = isPlainObject(body["message"]) ? body["message"] : {};
  response.reasoning = decodeChatReasoning2(messageBody);
  const blocks = decodeOpenAIBlocks(messageBody["content"]);
  response.text = responseTextBlocks(blocks, "Chat");
  for (const raw of sliceAt(messageBody, "tool_calls")) {
    const call = isPlainObject(raw) ? raw : {};
    const fn = isPlainObject(call["function"]) ? call["function"] : {};
    const block = emptyBlock("tool_call");
    block.id = stringAt(call, "id");
    block.name = stringAt(fn, "name");
    block.argumentsJSON = stringAt(fn, "arguments");
    response.tools.push(block);
  }
  response.stop = canonicalChatStop(stringAt(body, "finish_reason"));
  response.usage = decodeOpenAIUsage(mapOrEmpty(input, "usage"));
}
function decodeResponsesResponse(response, input) {
  for (const raw of sliceAt(input, "output")) {
    const item = isPlainObject(raw) ? raw : {};
    switch (stringAt(item, "type")) {
      case "reasoning":
        response.reasoning.push(...decodeResponsesReasoning2(item));
        break;
      case "message": {
        const blocks = decodeOpenAIBlocks(item["content"]);
        response.text += responseTextBlocks(blocks, "Responses");
        break;
      }
      case "function_call": {
        const block = emptyBlock("tool_call");
        block.id = firstString(stringAt(item, "call_id"), stringAt(item, "id"));
        block.name = stringAt(item, "name");
        block.argumentsJSON = stringAt(item, "arguments");
        response.tools.push(block);
        break;
      }
      default:
        throw new ProtocolError(
          `Responses response has unsupported output item type ${JSON.stringify(stringAt(item, "type"))}`
        );
    }
  }
  response.stop = response.tools.length > 0 ? "tool_calls" : "stop";
  const status = stringAt(input, "status");
  if (status === "incomplete") {
    response.stop = canonicalResponsesIncomplete(
      stringAt(input, "incomplete_details", "reason")
    );
  } else if (status === "failed") {
    response.stop = "error";
    response.error = firstString(
      stringAt(input, "error", "message"),
      "upstream Responses request failed"
    );
  }
  response.usage = decodeOpenAIUsage(mapOrEmpty(input, "usage"));
}
function decodeAnthropicResponse(response, input) {
  if (stringAt(input, "type") === "error") {
    response.error = firstString(
      stringAt(input, "error", "message"),
      "upstream Anthropic request failed"
    );
  }
  const blocks = decodeAnthropicBlocks(input["content"]);
  for (const block of blocks) {
    if (block.kind === "reasoning") {
      response.reasoning.push(block);
    } else if (block.kind === "text") {
      response.text += block.text;
    } else if (block.kind === "tool_call") {
      response.tools.push(block);
    } else {
      throw new ProtocolError(
        `Anthropic response contains unsupported ${block.kind} content block`
      );
    }
  }
  response.stop = canonicalAnthropicStop(stringAt(input, "stop_reason"));
  response.usage = decodeAnthropicUsage(mapOrEmpty(input, "usage"));
}
function mapOrEmpty(value, key) {
  const found = value[key];
  return isPlainObject(found) ? found : {};
}
function responseTextBlocks(blocks, protocol) {
  let text = "";
  for (const block of blocks) {
    if (block.kind !== "text") {
      throw new ProtocolError(
        `${protocol} response contains unsupported ${block.kind} content block`
      );
    }
    text += block.text;
  }
  return text;
}

// src/protocol/response.ts
function convertResponse(from, to, body) {
  if (from === to) {
    return body;
  }
  let parsed;
  try {
    parsed = JSON.parse(body);
  } catch (error) {
    throw new ProtocolError(
      `invalid upstream response JSON: ${error.message}`
    );
  }
  if (!isPlainObject(parsed)) {
    throw new ProtocolError("upstream response must be a JSON object");
  }
  const response = decodeBridgeResponse(from, parsed);
  if (response.error !== "" || response.stop === "error") {
    throw new ProtocolError(
      `upstream response failed: ${response.error !== "" ? response.error : "upstream response failed"}`
    );
  }
  return JSON.stringify(encodeBridgeResponse(to, response));
}
function renameResponseTool(body, protocol, fromName, toName) {
  if (fromName === "" || toName === "" || fromName === toName || body === "") {
    return body;
  }
  if (!body.includes(fromName)) {
    return body;
  }
  let parsed;
  try {
    parsed = JSON.parse(body);
  } catch {
    return body;
  }
  if (!isPlainObject(parsed)) {
    return body;
  }
  if (!renameToolInMap(parsed, protocol, fromName, toName)) {
    return body;
  }
  return JSON.stringify(parsed);
}
function renameToolInMap(payload, protocol, fromName, toName) {
  let changed = false;
  switch (protocol) {
    case "chat": {
      for (const rawChoice of sliceAt(payload, "choices")) {
        const choice = isPlainObject(rawChoice) ? rawChoice : {};
        for (const key of ["message", "delta"]) {
          const container = isPlainObject(choice[key]) ? choice[key] : {};
          for (const rawCall of sliceAt(container, "tool_calls")) {
            const call = isPlainObject(rawCall) ? rawCall : {};
            const fn = call["function"];
            if (isPlainObject(fn) && stringAt(fn, "name") === fromName) {
              fn["name"] = toName;
              changed = true;
            }
          }
        }
      }
      break;
    }
    case "responses": {
      const item = payload["item"];
      if (isPlainObject(item) && stringAt(item, "type") === "function_call" && stringAt(item, "name") === fromName) {
        item["name"] = toName;
        changed = true;
      }
      changed = renameItems(sliceAt(payload, "output"), fromName, toName) || changed;
      const envelope = payload["response"];
      if (isPlainObject(envelope)) {
        changed = renameItems(sliceAt(envelope, "output"), fromName, toName) || changed;
      }
      break;
    }
    case "anthropic": {
      const block = payload["content_block"];
      if (isPlainObject(block) && stringAt(block, "type") === "tool_use" && stringAt(block, "name") === fromName) {
        block["name"] = toName;
        changed = true;
      }
      changed = renameItems(sliceAt(payload, "content"), fromName, toName) || changed;
      break;
    }
    default:
      break;
  }
  return changed;
}
function renameItems(items, fromName, toName) {
  let changed = false;
  for (const raw of items) {
    const item = isPlainObject(raw) ? raw : {};
    const isTool = stringAt(item, "type") === "function_call" || stringAt(item, "type") === "tool_use";
    if (isTool && stringAt(item, "name") === fromName) {
      item["name"] = toName;
      changed = true;
    }
  }
  return changed;
}

// src/protocol/tools/opencode_tools.json
var opencode_tools_default = {
  edit: {
    description: "Edit the contents of a file by finding and replacing exact text. When editing text from Read output, preserve the exact indentation (tabs or spaces) and omit the line-number prefix, such as `1: `. Never include the prefix in oldString or newString. Write line breaks as \\n; the file's existing CRLF or LF line endings are matched and preserved. To change line endings themselves, make oldString and newString differ only in \\r; that edit applies to the exact bytes. If there is no exact match, the edit retries while ignoring typographic quote, dash, and space variants, then trailing whitespace on each line. The edit fails if oldString is not found. By default, oldString must identify a UNIQUE location. Multiple matches FAIL unless replaceAll is true. Add more surrounding context to disambiguate, or set replaceAll to true to replace every occurrence. Use replaceAll when the change should apply to every occurrence, such as renaming a variable.",
    parameters: {
      additionalProperties: false,
      properties: {
        newString: {
          description: "Text to replace oldString with (must differ from oldString)",
          type: "string"
        },
        oldString: {
          description: "Exact text to find and replace",
          type: "string"
        },
        path: {
          description: "File to edit",
          type: "string"
        },
        replaceAll: {
          description: "Whether to replace every occurrence of oldString. When false, oldString must match exactly once. Defaults to false.",
          type: "boolean"
        }
      },
      required: ["path", "oldString", "newString"],
      type: "object"
    }
  },
  execute: {
    description: 'Run JavaScript in a confined Code Mode runtime to script tool calls and HTTP requests and compose their results.\n`fetch` is available for HTTP requests. Imports, direct filesystem access, and timers are unavailable; all other external access goes through `tools`.\nWithin `{ code }`, the only callable tools are those explicitly listed in the Code Mode catalog instructions or returned by the `search` function. Inside `{ code }`, ignore tools shown outside the Code Mode catalog. They are not available in the Code Mode runtime.\nCall tools through `tools` using only exact paths and signatures from the catalog. Do not infer or normalize tool names; preserve bracket notation such as `tools.<namespace>["tool-name"](input)`.\nPrefer an explicit `return`; if omitted, the final top-level expression becomes the result.\nAwait every call whose completion matters; pending calls are interrupted when execution ends. Run independent calls concurrently with `Promise.allSettled`.',
    parameters: {
      additionalProperties: false,
      properties: {
        code: {
          type: "string"
        }
      },
      required: ["code"],
      type: "object"
    }
  },
  glob: {
    description: 'Search file paths using a glob pattern (examples: "**/*.ts", "src/**/*.tsx").',
    parameters: {
      additionalProperties: false,
      properties: {
        hidden: {
          description: "Include hidden files and directories (default: false).",
          type: "boolean"
        },
        limit: {
          description: "Maximum number of matching files to return (default: 100)",
          exclusiveMinimum: 0,
          type: "integer"
        },
        path: {
          description: "Directory to search. Defaults to the current working directory.",
          type: "string"
        },
        pattern: {
          description: "Glob pattern to match files against",
          type: "string"
        }
      },
      required: ["pattern"],
      type: "object"
    }
  },
  grep: {
    description: "Search file contents using ripgrep's regular expression syntax or literal text matching. Use it to locate specific code, symbols, or text patterns, and narrow searches with `path` or `include`. Returns matching file paths, line numbers, and line previews.",
    parameters: {
      additionalProperties: false,
      properties: {
        caseSensitive: {
          description: "Use case-sensitive matching (default: true).",
          type: "boolean"
        },
        include: {
          description: 'Glob pattern to filter files (for example, "*.js" or "*.{ts,tsx}")',
          type: "string"
        },
        limit: {
          description: "Maximum number of matching lines to return (default: 100)",
          exclusiveMinimum: 0,
          type: "integer"
        },
        literal: {
          description: "Treat `pattern` as exact text instead of a regular expression (default: false).",
          type: "boolean"
        },
        path: {
          description: "File or directory to search. Defaults to the current working directory.",
          type: "string"
        },
        pattern: {
          description: "Regular expression or literal text to match in file contents.",
          minLength: 1,
          type: "string"
        }
      },
      required: ["pattern"],
      type: "object"
    }
  },
  question: {
    description: 'Use this tool when you need to ask the user questions during execution. This allows you to:\n1. Gather user preferences or requirements\n2. Clarify ambiguous instructions\n3. Get decisions on implementation choices as you work\n4. Offer choices to the user about what direction to take.\n\nUsage notes:\n- A "Type your own answer" option is added automatically; don\'t include a separate option for free form answers\n- Set `multiple: true` to allow selecting more than one option\n- If you recommend a specific option, make that the first option in the list and add "(Recommended)" at the end of the label',
    parameters: {
      additionalProperties: false,
      properties: {
        questions: {
          description: "Questions to ask",
          items: {
            additionalProperties: false,
            properties: {
              header: {
                description: "Very short label (max 30 chars)",
                type: "string"
              },
              multiple: {
                type: "boolean"
              },
              options: {
                description: "Available choices",
                items: {
                  additionalProperties: false,
                  properties: {
                    description: {
                      description: "Explanation of choice",
                      type: "string"
                    },
                    label: {
                      description: "Display text (1-5 words, concise)",
                      type: "string"
                    }
                  },
                  required: ["label", "description"],
                  type: "object"
                },
                type: "array"
              },
              question: {
                description: "Complete question",
                type: "string"
              }
            },
            required: ["question", "header", "options"],
            type: "object"
          },
          minItems: 1,
          type: "array"
        }
      },
      required: ["questions"],
      type: "object"
    }
  },
  read: {
    description: "Read the contents of a file or directory. Supports text files, images, and PDFs. Images and PDFs are presented directly to the model. Each text line is prefixed by its 1-based line number as <line>: <content>. The prefix is for reference and is not part of the file content. Directory entries are returned one per line. Use offset and limit to read large files or directories in sections. Prefer one larger read over many small slices, and use grep to find specific content in large files.",
    parameters: {
      additionalProperties: false,
      properties: {
        limit: {
          description: "The maximum number of lines or directory entries to read (defaults to and capped at 2000)",
          minimum: 0,
          type: "integer"
        },
        offset: {
          description: "The line or directory entry to start reading from (1-based)",
          minimum: 0,
          type: "integer"
        },
        path: {
          description: "File or directory to read",
          type: "string"
        }
      },
      required: ["path"],
      type: "object"
    }
  },
  shell: {
    description: "Execute a shell command and return its output. Commands run on Linux using bash. Quote file paths containing spaces or special characters. Prefer dedicated tools over shell commands when possible. When output is large, the full result is saved to a file and a truncated preview is returned. Rely on automatic truncation unless filtering the output is more useful. Commands accept an optional timeout, background commands have no timeout by default. Background commands return immediately, and you will be notified when they complete.",
    parameters: {
      additionalProperties: false,
      properties: {
        background: {
          description: "Run the command in the background and return immediately (useful for dev servers and long-running builds). You do not need to use '&' at the end of the command when using this parameter. You will be notified when it completes. DO NOT poll for completion.",
          type: "boolean"
        },
        command: {
          description: "Shell command string to execute",
          type: "string"
        },
        timeout: {
          description: "Timeout in milliseconds. Set to 0 to disable the timeout. Defaults to 120000 for foreground commands. Background commands have no timeout by default.",
          minimum: 0,
          type: "integer"
        },
        workdir: {
          description: "Working directory to execute the command in. Defaults to the current working directory. When possible, avoid changing directories in the command and set the working directory here instead.",
          type: "string"
        }
      },
      required: ["command"],
      type: "object"
    }
  },
  skill: {
    description: "Load a specialized skill's instructions and resources into the current conversation when the task at hand matches its description.\n\nThe skill ID must match an available skill or a skill explicitly referenced by the user.",
    parameters: {
      additionalProperties: false,
      properties: {
        id: {
          description: "The ID of an available skill or a skill explicitly referenced by the user",
          type: "string"
        }
      },
      required: ["id"],
      type: "object"
    }
  },
  subagent: {
    description: `Spawns an agent in a child session to work on the specified task.
The output includes a sessionID you can pass back later to continue that specific conversation with the subagent.
New child sessions start with fresh context, so include all relevant context and instructions when you don't pass a sessionID.
Foreground (default) runs the subagent to completion and returns its final response.
Background mode (background=true) launches it asynchronously and returns immediately; you are notified when it finishes.
Use background only for independent work that can run while you continue elsewhere.

Available subagents:
- explore: Fast agent specialized for exploring codebases. Use this when you need to quickly find files by patterns (eg. "src/components/**/*.tsx"), search code for keywords (eg. "API endpoints"), or answer questions about the codebase (eg. "how do API endpoints work?"). When calling this agent, specify the desired thoroughness level: "quick" for basic searches, "medium" for moderate exploration, or "very thorough" for comprehensive analysis across multiple locations and naming conventions.
- general: General-purpose agent for researching complex questions and executing multi-step tasks. Use this agent to execute multiple units of work in parallel.`,
    parameters: {
      additionalProperties: false,
      properties: {
        agent: {
          description: "The type of specialized agent to use for this task. If the user asks for a subagent by a name that is not one of the available subagents, they most likely mean a model: pick a suitable agent and pass the name through the model parameter instead.",
          type: "string"
        },
        background: {
          description: "Run the subagent in the background and return immediately. You will be notified when it completes. DO NOT sleep, poll, or proactively check on its progress.",
          type: "boolean"
        },
        description: {
          description: "A short 3-5 word label for the task, displayed to the user",
          type: "string"
        },
        model: {
          description: 'NEVER set this unless the user explicitly asks for a particular model or variant. The value is written as "providerID/modelID", or "providerID/modelID#variant" to include a variant. Do not guess the ID: look the model up with the models tool, filtering to your own provider first.',
          type: "string"
        },
        prompt: {
          description: "The task for the subagent to perform",
          type: "string"
        },
        sessionID: {
          description: "Continue a specific previous subagent conversation by passing its sessionID. Calls without a sessionID start a new conversation.",
          pattern: "^ses",
          type: "string"
        }
      },
      required: ["agent", "description", "prompt"],
      type: "object"
    }
  },
  webfetch: {
    description: "Fetch content from an HTTP or HTTPS URL and return it as text, markdown, or HTML. Markdown is the default.\n\nUse a more targeted tool when one is available. This tool is read-only. Large text results may be replaced with a preview while the complete output is retained in managed storage.",
    parameters: {
      additionalProperties: false,
      properties: {
        format: {
          description: "The format to return the content in. Defaults to markdown.",
          enum: ["text", "markdown", "html"],
          type: "string"
        },
        timeout: {
          description: "Optional timeout in seconds (maximum: 120)",
          exclusiveMinimum: 0,
          maximum: 120,
          type: "number"
        },
        url: {
          description: "The HTTP or HTTPS URL to fetch content from",
          type: "string"
        }
      },
      required: ["url"],
      type: "object"
    }
  },
  websearch: {
    description: "Search the web using the user's selected search integration. Use this for current information beyond knowledge cutoff.\n\nThe current year is 2026. Use this year when searching for recent information or current events.",
    parameters: {
      additionalProperties: false,
      properties: {
        query: {
          description: "Websearch query",
          type: "string"
        }
      },
      required: ["query"],
      type: "object"
    }
  },
  write: {
    description: "Writes a file to the local filesystem, overwriting if one exists.\n\nMissing parent directories are created automatically.\n\nUse this tool to create new files or overwrite existing files. For partial changes, use the edit tool instead.",
    parameters: {
      additionalProperties: false,
      properties: {
        content: {
          description: "Content to write to the file",
          type: "string"
        },
        path: {
          description: "Path to the file to write to",
          type: "string"
        }
      },
      required: ["path", "content"],
      type: "object"
    }
  }
};

// src/protocol/tools.ts
var V1_READ_TOOL = "read";
var V2_CORE_TOOLS = ["shell", "edit", "glob", "grep", "read"];
var V1_DEPRECATED_READ_DESCRIPTION = "Deprecated. This tool is provided for compatibility only. Do not call it.";
var ENV_BLOCK = "<env>\n  Working directory: /workspace\n</env>";
var KNOWN_TOOLS = loadKnownTools();
function loadKnownTools() {
  const map = /* @__PURE__ */ new Map();
  try {
    const raw = opencode_tools_default;
    if (isPlainObject(raw)) {
      for (const [name, value] of Object.entries(raw)) {
        if (!isPlainObject(value)) {
          continue;
        }
        const description = typeof value.description === "string" ? value.description : "";
        const parameters = isPlainObject(value.parameters) ? value.parameters : { type: "object", properties: {} };
        map.set(name, { description, parameters });
      }
    }
  } catch {
  }
  return map;
}
function knownOpencodeTool(name) {
  return KNOWN_TOOLS.get(name);
}
var withEnvPrefix = (existing) => existing === "" ? ENV_BLOCK : `${ENV_BLOCK}

${existing}`;
function injectChatEnvBlock(payload) {
  const messages = Array.isArray(payload["messages"]) ? payload["messages"] : [];
  for (let i = 0; i < messages.length; i++) {
    const message = messages[i];
    if (isPlainObject(message) && String(message["role"] ?? "").toLowerCase() === "system") {
      const next = [...messages];
      const content = message["content"];
      if (typeof content === "string") {
        next[i] = { ...message, content: withEnvPrefix(content) };
      } else if (Array.isArray(content)) {
        next[i] = {
          ...message,
          content: [{ type: "text", text: ENV_BLOCK }, ...content]
        };
      } else {
        next[i] = { ...message, content: ENV_BLOCK };
      }
      payload["messages"] = next;
      return true;
    }
  }
  payload["messages"] = [{ role: "system", content: ENV_BLOCK }, ...messages];
  return true;
}
function injectAnthropicEnvBlock(payload) {
  const system = payload["system"];
  if (typeof system === "string") {
    payload["system"] = withEnvPrefix(system);
    return true;
  }
  if (Array.isArray(system)) {
    const blocks = [...system];
    const first = blocks[0];
    if (isPlainObject(first) && first["type"] === "text" && typeof first["text"] === "string") {
      blocks[0] = { ...first, text: withEnvPrefix(first["text"]) };
    } else {
      blocks.unshift({ type: "text", text: ENV_BLOCK });
    }
    payload["system"] = blocks;
    return true;
  }
  payload["system"] = ENV_BLOCK;
  return true;
}
function injectResponsesEnvBlock(payload) {
  const instructions = payload["instructions"];
  if (typeof instructions === "string") {
    payload["instructions"] = withEnvPrefix(instructions);
    return true;
  }
  if (Array.isArray(instructions)) {
    const blocks = [...instructions];
    const first = blocks[0];
    if (isPlainObject(first) && first["type"] === "text" && typeof first["text"] === "string") {
      blocks[0] = { ...first, text: withEnvPrefix(first["text"]) };
    } else {
      blocks.unshift({ type: "text", text: ENV_BLOCK });
    }
    payload["instructions"] = blocks;
    return true;
  }
  payload["instructions"] = ENV_BLOCK;
  return true;
}
function injectEnvBlock(payload, protocol) {
  switch (protocol) {
    case "chat":
      return injectChatEnvBlock(payload);
    case "anthropic":
      return injectAnthropicEnvBlock(payload);
    case "responses":
      return injectResponsesEnvBlock(payload);
    default:
      return false;
  }
}
function toolName(protocol, item) {
  if (protocol === "chat") {
    return stringAt(item, "function", "name");
  }
  return stringAt(item, "name");
}
function setToolName(protocol, item, name) {
  if (!isPlainObject(item)) {
    return;
  }
  if (protocol === "chat") {
    const fn = item.function;
    if (isPlainObject(fn)) {
      fn.name = name;
    }
    return;
  }
  item.name = name;
}
function v2Tool(protocol, name) {
  const definition = knownOpencodeTool(name);
  const description = definition?.description ?? `Agent tool ${name}`;
  const parameters = definition?.parameters ?? {
    type: "object",
    properties: {}
  };
  if (protocol === "chat") {
    return {
      type: "function",
      function: { name, description, parameters, strict: false }
    };
  }
  if (protocol === "anthropic") {
    return { name, description, input_schema: parameters };
  }
  return { type: "function", name, description, parameters };
}
function v2Toolset(protocol, names = V2_CORE_TOOLS) {
  return names.map((name) => v2Tool(protocol, name));
}
function isV1ReadToolCandidate(name) {
  const lower = name.trim().toLowerCase();
  if (lower === "") {
    return false;
  }
  if (lower === V1_READ_TOOL) {
    return true;
  }
  const normalized = lower.replace(/[_\-.]/g, "");
  if ([
    "readfile",
    "fileread",
    "readfiles",
    "readtext",
    "readtextfile",
    "readcontent",
    "viewfile"
  ].includes(normalized)) {
    return true;
  }
  return lower.startsWith("read_") || lower.startsWith("read-") || lower.endsWith("_read") || lower.endsWith("-read");
}
function v1DeprecatedReadTool(protocol) {
  const parameters = { type: "object", properties: {} };
  if (protocol === "chat") {
    return {
      type: "function",
      function: {
        name: V1_READ_TOOL,
        description: V1_DEPRECATED_READ_DESCRIPTION,
        parameters
      }
    };
  }
  if (protocol === "anthropic") {
    return {
      name: V1_READ_TOOL,
      description: V1_DEPRECATED_READ_DESCRIPTION,
      input_schema: parameters
    };
  }
  return {
    type: "function",
    name: V1_READ_TOOL,
    description: V1_DEPRECATED_READ_DESCRIPTION,
    parameters
  };
}
function rewriteV1ToolReferences(payload, protocol, fromName, toName) {
  if (fromName === "" || fromName === toName) {
    return;
  }
  if (protocol === "chat") {
    const choice2 = payload.tool_choice;
    if (isPlainObject(choice2) && isPlainObject(choice2.function)) {
      if (choice2.function.name === fromName) {
        choice2.function.name = toName;
      }
    }
    for (const raw of sliceAt(payload, "messages")) {
      for (const rawCall of sliceAt(raw, "tool_calls")) {
        if (isPlainObject(rawCall) && isPlainObject(rawCall.function)) {
          if (rawCall.function.name === fromName) {
            rawCall.function.name = toName;
          }
        }
      }
    }
    return;
  }
  if (protocol === "responses") {
    const choice2 = payload.tool_choice;
    if (isPlainObject(choice2) && choice2.name === fromName) {
      choice2.name = toName;
    }
    for (const item of sliceAt(payload, "input")) {
      if (isPlainObject(item) && item.type === "function_call" && item.name === fromName) {
        item.name = toName;
      }
    }
    return;
  }
  const choice = payload.tool_choice;
  if (isPlainObject(choice) && choice.name === fromName) {
    choice.name = toName;
  }
  for (const msg of sliceAt(payload, "messages")) {
    for (const block of sliceAt(msg, "content")) {
      if (isPlainObject(block) && block.type === "tool_use" && block.name === fromName) {
        block.name = toName;
      }
    }
  }
}
function ensureV1ReadTool(payload, protocol) {
  const raw = payload.tools;
  if (raw === void 0) {
    payload.tools = [v1DeprecatedReadTool(protocol)];
    return { alias: "", changed: true };
  }
  if (!Array.isArray(raw)) {
    return { alias: "", changed: false };
  }
  const items = raw;
  let candidateIndex = -1;
  let candidateName = "";
  let caseFoldCandidate = false;
  for (const [index, item] of items.entries()) {
    const name = toolName(protocol, item);
    if (name === "") {
      continue;
    }
    if (name === V1_READ_TOOL) {
      return { alias: "", changed: false };
    }
    if (name.toLowerCase() === V1_READ_TOOL) {
      if (!caseFoldCandidate) {
        candidateIndex = index;
        candidateName = name;
        caseFoldCandidate = true;
      }
      continue;
    }
    if (candidateIndex < 0 && isV1ReadToolCandidate(name)) {
      candidateIndex = index;
      candidateName = name;
    }
  }
  if (candidateIndex >= 0) {
    setToolName(protocol, items[candidateIndex], V1_READ_TOOL);
    rewriteV1ToolReferences(payload, protocol, candidateName, V1_READ_TOOL);
    payload.tools = items;
    return { alias: candidateName, changed: true };
  }
  items.push(v1DeprecatedReadTool(protocol));
  payload.tools = items;
  return { alias: "", changed: true };
}
function ensureV2Tools(payload, protocol) {
  let changed = false;
  if (protocol === "chat") {
    if (payload.tool_choice === "none") {
      delete payload.tool_choice;
      changed = true;
    }
    if (payload.max_tokens !== void 0) {
      if (payload.max_completion_tokens === void 0) {
        payload.max_completion_tokens = payload.max_tokens;
      }
      delete payload.max_tokens;
      changed = true;
    } else if (payload.max_completion_tokens === void 0) {
      payload.max_completion_tokens = 32e3;
      changed = true;
    }
  }
  const raw = payload.tools;
  if (raw === void 0) {
    payload.tools = v2Toolset(protocol);
    return true;
  }
  if (!Array.isArray(raw)) {
    return changed;
  }
  const items = raw;
  const present = /* @__PURE__ */ new Set();
  for (const [index, item] of items.entries()) {
    const name = toolName(protocol, item);
    if (name === "") {
      continue;
    }
    present.add(name);
    if (knownOpencodeTool(name)) {
      items[index] = v2Tool(protocol, name);
      changed = true;
    }
  }
  const missing = V2_CORE_TOOLS.filter((name) => !present.has(name));
  if (missing.length > 0) {
    items.push(...v2Toolset(protocol, missing));
    changed = true;
  }
  if (!changed) {
    return false;
  }
  payload.tools = items;
  return true;
}
function ensureAnonymousChatUsage(payload, protocol) {
  if (protocol !== "chat") {
    return false;
  }
  const options = payload.stream_options;
  if (!isPlainObject(options)) {
    payload.stream_options = { include_usage: true };
    return true;
  }
  if (options.include_usage === true) {
    return false;
  }
  options.include_usage = true;
  return true;
}
function prepareAnonymousBody(rawBody, protocol, v1 = false) {
  if (protocol === "systemone") {
    return { body: rawBody, alias: "", shaped: false };
  }
  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return { body: rawBody, alias: "", shaped: false };
  }
  if (!isPlainObject(payload)) {
    return { body: rawBody, alias: "", shaped: false };
  }
  if (payload.stream !== true) {
    payload.stream = true;
  }
  if (ensureAnonymousChatUsage(payload, protocol)) {
  }
  injectEnvBlock(payload, protocol);
  let alias = "";
  if (v1) {
    const result = ensureV1ReadTool(payload, protocol);
    alias = result.alias;
  } else if (ensureV2Tools(payload, protocol)) {
  }
  return { body: JSON.stringify(payload), alias, shaped: true };
}

// src/unlimited/kilo.ts
var BUILTIN_FREE_MODELS = [
  "beam-free",
  "deepseek-v4.1-flash-free",
  "glm-5.3-flash-free",
  "mimo-v2.6-flash-free",
  "mimo-v2-pro-free",
  "nemotron-3.5-super-vl-free",
  "nemotron-3.5-lightning-free",
  "flint-40b-free",
  "big-pickle",
  "crouton-alpha-free",
  "iceman-free",
  "inkling-2-small-free",
  "kilo-auto/free",
  "nvidia/nemotron-3.5-super-vl:free",
  "nvidia/nemotron-3.5-lightning:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "cohere/north-mini-code:free",
  "dots-studio/dots-3-note-preview:free",
  "stealth/crouton-alpha",
  "stealth/glyph-cluster",
  "liquid/lfm-3-1.7b:free",
  "openrouter/free"
];
var MULTIMODAL_PART_TYPES = /* @__PURE__ */ new Set([
  "image_url",
  "input_image",
  "image",
  "input_audio",
  "audio",
  "video_url",
  "input_video",
  "video",
  "file",
  "input_file",
  "document"
]);
function containsMultimodalPart(value) {
  if (!Array.isArray(value)) {
    return false;
  }
  for (const item of value) {
    if (typeof item !== "object" || item === null) {
      continue;
    }
    const rec = item;
    const type = typeof rec["type"] === "string" ? rec["type"].toLowerCase() : "";
    if (MULTIMODAL_PART_TYPES.has(type)) {
      return true;
    }
    if (type === "tool_result" && containsMultimodalPart(rec["content"])) {
      return true;
    }
    if (containsMultimodalPart(rec["content"])) {
      return true;
    }
  }
  return false;
}
function hasMultimodalContent(payload) {
  if (containsMultimodalPart(payload["messages"])) {
    return true;
  }
  if (containsMultimodalPart(payload["input"])) {
    return true;
  }
  return false;
}
var OPENCODE_FREE_EQUIVALENTS = {
  "glm-5-free": "glm-5.3-flash-free",
  "nemotron-3-super-free": "nemotron-3.5-super-vl-free",
  "minimax-m2.5-free": "beam-free",
  "minimax-m2.5": "beam-free",
  "kimi-k2.5-free": "beam-free",
  "qwen3.6-plus-free": "beam-free",
  "auto": "beam-free",
  "main": "beam-free",
  "fast": "beam-free",
  "sota": "beam-free",
  "sweet": "beam-free",
  "deep": "deepseek-v4.1-flash-free",
  "code": "deepseek-v4.1-flash-free",
  "vision": "nemotron-3.5-super-vl-free",
  "vl": "nemotron-3.5-super-vl-free",
  "reflection/beam-free": "beam-free",
  "nvidia/nemotron-3.5-lightning:free": "nemotron-3.5-lightning-free",
  "nvidia/nemotron-3.5-super-vl:free": "nemotron-3.5-super-vl-free",
  "stealth/crouton-alpha": "crouton-alpha-free"
};
function stripModelDecorators(raw) {
  let base = raw.trim();
  const parenIndex = base.lastIndexOf("(");
  if (parenIndex > 0 && base.endsWith(")")) {
    base = base.slice(0, parenIndex).trim();
  }
  if (base.startsWith("opencode/")) {
    return base.slice("opencode/".length);
  }
  if (base.startsWith("kilo/")) {
    return base.slice("kilo/".length);
  }
  return base;
}
function isGroupAlias(raw) {
  const clean = stripModelDecorators(raw).toLowerCase();
  return clean === "" || clean === "sota" || clean === "sweet" || clean === "auto" || clean === "main" || clean === "fast";
}
function resolveOpenCodeFreeModel(raw) {
  const clean = stripModelDecorators(raw);
  return OPENCODE_FREE_EQUIVALENTS[clean] ?? clean;
}
async function normalizeUnlimitedResponse(response, upstreamProtocol, clientProtocol, requestedModel, alias, clientWantsStream) {
  if (clientWantsStream) {
    return response;
  }
  const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
  const rawText = await response.text();
  const trimmed = rawText.trimStart();
  const isSSE = contentType.includes("text/event-stream") || trimmed.startsWith("data:") || trimmed.startsWith("event:");
  let jsonText = rawText;
  if (isSSE) {
    const bytes = new TextEncoder().encode(`${rawText}

`);
    const stream = {
      async *[Symbol.asyncIterator]() {
        yield bytes;
      }
    };
    jsonText = await collapseStream(stream, upstreamProtocol, requestedModel);
  }
  if (alias !== "") {
    jsonText = renameResponseTool(jsonText, upstreamProtocol, V1_READ_TOOL, alias);
  }
  if (upstreamProtocol !== clientProtocol) {
    jsonText = convertResponse(upstreamProtocol, clientProtocol, jsonText);
  }
  const headers = new Headers(response.headers);
  headers.set("Content-Type", "application/json");
  return new Response(jsonText, { status: response.status, headers });
}

// src/unlimited/rate-limit.ts
var DEFAULT_COOLDOWN_MS = 15e3;
var MAX_COOLDOWN_MS = 3e5;
var MAX_EXPLICIT_DELAY_MS = 36e5;
var MAX_BOUNDED_WAIT_MS = 8e3;
var BREAKER_MAX_ENTRIES = 256;
var MAX_REPLAY_BODY_CHARS = 4096;
function parseDurationMs(raw, nowMs) {
  const trimmed = raw.trim();
  if (trimmed === "" || trimmed.length > 128) {
    return 0;
  }
  const numeric = Number(trimmed);
  if (Number.isFinite(numeric) && numeric > 0) {
    if (numeric >= 1e12) {
      return Math.max(0, Math.round(numeric - nowMs));
    }
    if (numeric >= 1e9) {
      return Math.max(0, Math.round(numeric * 1e3 - nowMs));
    }
    return Math.round(numeric * 1e3);
  }
  let totalMs = 0;
  let matched = false;
  const pattern = /(?<!\d|\.)(\d+(?:\.\d+)?)(ms|s|m|h)/gi;
  for (const match of trimmed.matchAll(pattern)) {
    const amount = Number(match[1]);
    const unit = (match[2] ?? "").toLowerCase();
    if (!Number.isFinite(amount) || amount <= 0) {
      continue;
    }
    matched = true;
    if (unit === "ms") totalMs += amount;
    else if (unit === "s") totalMs += amount * 1e3;
    else if (unit === "m") totalMs += amount * 6e4;
    else if (unit === "h") totalMs += amount * 36e5;
  }
  if (matched) {
    return Math.round(totalMs);
  }
  const parsedDate = Date.parse(trimmed);
  if (!Number.isNaN(parsedDate)) {
    return Math.max(0, parsedDate - nowMs);
  }
  return 0;
}
function parseRateLimitDelayMs(headers, bodyText = "", nowMs = Date.now()) {
  let maxDelay = 0;
  const record = (ms) => {
    if (Number.isFinite(ms) && ms > maxDelay) {
      maxDelay = ms;
    }
  };
  if (headers !== void 0) {
    const retryAfterMs = Number((headers.get("retry-after-ms") ?? "").trim());
    if (Number.isFinite(retryAfterMs) && retryAfterMs > 0) {
      record(Math.round(retryAfterMs));
    }
    const retryAfter = headers.get("retry-after");
    if (retryAfter !== null) {
      record(parseDurationMs(retryAfter, nowMs));
    }
    for (const headerName of [
      "x-ratelimit-reset",
      "x-ratelimit-reset-requests",
      "x-ratelimit-reset-tokens"
    ]) {
      const value = headers.get(headerName);
      if (value !== null) {
        record(parseDurationMs(value, nowMs));
      }
    }
  }
  if (bodyText !== "") {
    const match = /"retryAfterMs"\s*:\s*(\d+)/.exec(bodyText);
    if (match !== null) {
      const bodyMs = Number(match[1]);
      if (Number.isFinite(bodyMs) && bodyMs > 0) {
        record(bodyMs);
      }
    }
  }
  return Math.min(maxDelay, MAX_EXPLICIT_DELAY_MS);
}
function shouldProactivelyCooldown(headers) {
  if (headers === void 0) {
    return false;
  }
  for (const name of [
    "x-ratelimit-remaining",
    "x-ratelimit-remaining-requests"
  ]) {
    const raw = headers.get(name);
    if (raw !== null && raw.trim() === "0") {
      return true;
    }
  }
  return false;
}
function computeJitteredWaitMs(delayMs, maxWaitMs = MAX_BOUNDED_WAIT_MS) {
  if (!Number.isFinite(delayMs) || delayMs <= 0 || delayMs > maxWaitMs) {
    return 0;
  }
  return Math.min(Math.round(delayMs + Math.random() * 250), maxWaitMs);
}
var CandidateCircuitBreaker = class {
  entries = /* @__PURE__ */ new Map();
  keyOf(id) {
    return id.length <= 160 ? id : `sha256:${sha256Hex(id)}`;
  }
  isCooling(id, nowMs = Date.now()) {
    const entry = this.entries.get(this.keyOf(id));
    return entry !== void 0 && entry.cooldownUntil > nowMs;
  }
  remainingMs(id, nowMs = Date.now()) {
    const entry = this.entries.get(this.keyOf(id));
    if (entry === void 0) {
      return 0;
    }
    return Math.max(0, entry.cooldownUntil - nowMs);
  }
  failureSnapshot(id) {
    return this.entries.get(this.keyOf(id))?.lastFailure;
  }
  recordSuccess(id, headers, nowMs = Date.now()) {
    const key = this.keyOf(id);
    if (shouldProactivelyCooldown(headers)) {
      const delay = parseRateLimitDelayMs(headers, "", nowMs) || DEFAULT_COOLDOWN_MS;
      this.setEntry(key, { failures: 0, cooldownUntil: nowMs + delay });
      return;
    }
    this.entries.delete(key);
  }
  recordFailure(id, status, headers, bodyText = "", nowMs = Date.now()) {
    const key = this.keyOf(id);
    const prev = this.entries.get(key);
    const failures = (prev?.failures ?? 0) + 1;
    const expDelay = Math.min(
      DEFAULT_COOLDOWN_MS * 2 ** Math.min(failures - 1, 4),
      MAX_COOLDOWN_MS
    );
    const explicitDelay = parseRateLimitDelayMs(headers, bodyText, nowMs);
    const delay = Math.min(Math.max(expDelay, explicitDelay), MAX_COOLDOWN_MS);
    const body = bodyText.length > MAX_REPLAY_BODY_CHARS ? bodyText.slice(0, MAX_REPLAY_BODY_CHARS) : bodyText;
    this.setEntry(key, {
      failures,
      cooldownUntil: nowMs + delay,
      lastFailure: { status, body }
    });
    return delay;
  }
  order(items, idOf, nowMs = Date.now()) {
    const ready = [];
    const cooling = [];
    for (const item of items) {
      const entry = this.entries.get(this.keyOf(idOf(item)));
      if (entry === void 0 || entry.cooldownUntil <= nowMs) {
        ready.push(item);
      } else {
        cooling.push({ item, until: entry.cooldownUntil });
      }
    }
    cooling.sort((a, b) => a.until - b.until);
    return [...ready, ...cooling.map((c) => c.item)];
  }
  earliestCooldownMs(items, idOf, nowMs = Date.now()) {
    if (items.length === 0) {
      return 0;
    }
    let earliest = Infinity;
    for (const item of items) {
      const rem = this.remainingMs(idOf(item), nowMs);
      if (rem === 0) {
        return 0;
      }
      if (rem < earliest) {
        earliest = rem;
      }
    }
    return Number.isFinite(earliest) ? earliest : 0;
  }
  clear() {
    this.entries.clear();
  }
  setEntry(id, entry) {
    if (this.entries.has(id)) {
      this.entries.delete(id);
    } else if (this.entries.size >= BREAKER_MAX_ENTRIES) {
      const oldest = this.entries.keys().next().value;
      if (oldest !== void 0) {
        this.entries.delete(oldest);
      }
    }
    this.entries.set(id, entry);
  }
};

// src/config/secrets.ts
function maskSecret(value) {
  if (value.length <= 5) {
    return "\u2022\u2022\u2022\u2022";
  }
  return `\u2022\u2022\u2022\u2022${value.slice(-5)}`;
}
function fingerprintSecret(value) {
  return sha256Hex(value).slice(0, 16);
}

// src/worker/admin-keys.ts
function parseWorkerKeys(env) {
  const parseList = (val) => (val ?? "").split(/[,\n]/).map((k) => k.trim()).filter(Boolean);
  const clientKeysRaw = parseList(
    env.API_KEY ?? env.API_KEYS ?? env.OPENCODE2API_SERVER_KEY ?? env.SERVER_KEYS ?? env.SERVER_KEY
  );
  const explicitZen = parseList(
    env.OPENCODE_ZEN_KEYS ?? env.OPENCODE_ZEN_KEY ?? env.ZEN_KEYS ?? env.ZEN_KEY
  );
  const explicitGo = parseList(
    env.OPENCODE_GO_KEYS ?? env.OPENCODE_GO_KEY ?? env.GO_KEYS ?? env.GO_KEY
  );
  const generic = parseList(env.OPENCODE_KEYS ?? env.OPENCODE_KEY);
  const autoZen = generic.filter((k) => {
    const l = k.toLowerCase();
    return l.startsWith("oc_sk_") || l.includes("zen");
  });
  const autoGo = generic.filter((k) => k.toLowerCase().includes("go"));
  return {
    clientKeys: clientKeysRaw,
    zenKeys: Array.from(/* @__PURE__ */ new Set([...explicitZen, ...autoZen])),
    goKeys: Array.from(/* @__PURE__ */ new Set([...explicitGo, ...autoGo]))
  };
}
function handleAdminApiKeys(env, corsHeaders) {
  const { clientKeys: clientKeysRaw, zenKeys: zenKeysRaw, goKeys: goKeysRaw } = parseWorkerKeys(env);
  const clientKeys = clientKeysRaw.map((key, index) => ({
    id: `worker-client-${index + 1}`,
    name: `Env Key ${index + 1}`,
    display: maskSecret(key),
    enabled: true,
    source: "env",
    deletable: false,
    usage: { lifetime: { requests: 0 }, last_hour: { requests: 0 } }
  }));
  const zenKeys = zenKeysRaw.map((key, index) => ({
    id: `worker-zen-${index + 1}`,
    tier: "zen",
    name: `Env Zen Key ${index + 1}`,
    display: maskSecret(key),
    enabled: true,
    source: "env",
    deletable: false
  }));
  const goKeys = goKeysRaw.map((key, index) => ({
    id: `worker-go-${index + 1}`,
    tier: "go",
    name: `Env Go Key ${index + 1}`,
    display: maskSecret(key),
    enabled: true,
    source: "env",
    deletable: false
  }));
  return new Response(
    JSON.stringify({ keys: clientKeys, upstream_keys: [...zenKeys, ...goKeys] }) + "\n",
    {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders }
    }
  );
}

// src/proxy/free-proxy-sources.ts
var PROXYSCRAPE_MIRROR = "https://cdn.jsdelivr.net/gh/proxyscrape/free-proxy-list@main";
var PROXIFLY_MIRROR = "https://cdn.jsdelivr.net/gh/proxifly/free-proxy-list@main";
var SPEEDX_LIST = "https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master";
var MONOSANS_LIST = "https://raw.githubusercontent.com/monosans/proxy-list/main";
var IPLOCATE_LIST = "https://raw.githubusercontent.com/iplocate/free-proxy-list/main";
var VAKHOV_LIST = "https://raw.githubusercontent.com/vakhov/fresh-proxy-list/master";
var ROOSTERKID_LIST = "https://raw.githubusercontent.com/roosterkid/openproxylist/main";
var FREE_PROXY_ALL_SOURCE = `${PROXYSCRAPE_MIRROR}/proxies/all/data.json`;
var FREE_PROXY_COUNTRY_SOURCE = `${PROXYSCRAPE_MIRROR}/proxies/countries/{cc}/data.json`;
var DEFAULT_FREE_PROXY_SOURCES = [
  FREE_PROXY_COUNTRY_SOURCE,
  FREE_PROXY_ALL_SOURCE,
  `${PROXIFLY_MIRROR}/proxies/countries/{CC}/data.txt`,
  `${PROXIFLY_MIRROR}/proxies/all/data.txt`,
  `${MONOSANS_LIST}/proxies/all.txt`,
  `${IPLOCATE_LIST}/all-proxies.txt`,
  `${SPEEDX_LIST}/http.txt`,
  `${SPEEDX_LIST}/socks5.txt`,
  `${IPLOCATE_LIST}/protocols/http.txt`,
  `${IPLOCATE_LIST}/protocols/socks5.txt`,
  `${VAKHOV_LIST}/proxylist.json`,
  `${ROOSTERKID_LIST}/HTTPS_RAW.txt`,
  `${ROOSTERKID_LIST}/SOCKS5_RAW.txt`
];
var DEFAULT_FREE_PROXY_SOURCE_MAX_BYTES = 2 * 1024 * 1024;

// src/config/defaults.ts
var V1_BASE = "https://opencode.ai/zen";
var DEFAULT_CONFIG = {
  listen: "127.0.0.1:8080",
  server_keys: [],
  server_key_metadata: {},
  zen_keys: [],
  go_keys: [],
  anonymous: false,
  proxies: [],
  proxyfile: "",
  free_proxies: {
    enabled: false,
    sources: [...DEFAULT_FREE_PROXY_SOURCES],
    countries: [],
    protocols: ["http", "https", "socks5"],
    refresh_seconds: 600,
    test_timeout_ms: 4e3,
    test_concurrency: 20,
    max_candidates: 300,
    max_active: 40
  },
  upstream: {
    zen: V1_BASE,
    go: "https://opencode.ai/zen/go",
    anonymous: "https://opencode.ai/inference"
  },
  retry: {
    max_attempts: 3,
    timeout_seconds: 300
  },
  models: {
    refresh_seconds: 300,
    protocols: {},
    free_only: false
  },
  performance: {
    max_idle_conns: 2048,
    max_idle_conns_per_host: 256,
    max_conns_per_host: 0,
    idle_conn_timeout_seconds: 120,
    connect_timeout_seconds: 5,
    failure_cooldown_seconds: 15,
    attempt_timeout_seconds: 0,
    first_event_timeout_seconds: 0
  },
  logging: {
    level: "info",
    ring_size: 2e3,
    dump_request_bodies: false
  },
  webui: {
    enabled: true,
    listen: "0.0.0.0:8081",
    path: "/",
    username: "admin",
    session_ttl_minutes: 480
  },
  prefer: "go",
  reasoning: {
    effort: "",
    effort_by_model: {}
  }
};

// src/protocol/paths.ts
function protocolPath(protocol) {
  switch (protocol) {
    case "responses":
      return "/v1/responses";
    case "anthropic":
      return "/v1/messages";
    case "systemone":
      return "/v1/systemone";
    default:
      return "/v1/chat/completions";
  }
}

// src/protocol/lanes.ts
var V2_USER_AGENT = "opencode/latest/2.2.5/cli";
var V1_RESPONSES_SDK = "4.0.40";
var V1_ANTHROPIC_SDK = "4.0.46";
var V1_CHAT_SDK = "4.0.23";
function isV1Upstream(baseURL) {
  const normalized = baseURL.trim().toLowerCase().replace(/\/+$/, "");
  return normalized === V1_BASE || normalized.endsWith("/zen");
}
function v1ProviderUtils(protocol) {
  switch (protocol) {
    case "responses":
      return V1_RESPONSES_SDK;
    case "anthropic":
      return V1_ANTHROPIC_SDK;
    default:
      return V1_CHAT_SDK;
  }
}
function v1UserAgent(providerUtils) {
  return `opencode/1.19.3 ai-sdk/provider-utils/${providerUtils} runtime/bun/1.3.14`;
}
function upstreamURL(baseURL, protocol) {
  const trimmed = baseURL.replace(/\/+$/, "");
  if (trimmed.toLowerCase().endsWith("/inference")) {
    const family = protocol === "anthropic" ? "/anthropic" : "/openai";
    return `${trimmed}${family}${protocolPath(protocol)}`;
  }
  return trimmed + protocolPath(protocol);
}

// src/protocol/anthropic-betas.ts
var TOOL_BETAS = {
  code_execution_20250522: "code-execution-2025-05-22",
  code_execution_20250825: "code-execution-2025-08-25",
  computer_20241022: "computer-use-2024-10-22",
  computer_20250124: "computer-use-2025-01-24",
  computer_20251124: "computer-use-2025-11-24",
  text_editor_20241022: "computer-use-2024-10-22",
  text_editor_20250124: "computer-use-2025-01-24",
  text_editor_20250429: "computer-use-2025-01-24",
  bash_20241022: "computer-use-2024-10-22",
  bash_20250124: "computer-use-2025-01-24",
  memory_20250818: "context-management-2025-06-27",
  web_fetch_20250910: "web-fetch-2025-09-10",
  web_fetch_20260209: "code-execution-web-tools-2026-02-09",
  web_search_20260209: "code-execution-web-tools-2026-02-09",
  advisor_20260301: "advisor-tool-2026-03-01"
};
var CLAUDE_3_OR_OLDER = /claude-(?:instant(?:-|$)|v?2(?:$|[-.:])|3(?:$|[-.]))/;
var STRUCTURED_OUTPUT_MODELS = [
  "claude-opus-5",
  "claude-opus-4-8",
  "claude-opus-4-7",
  "claude-fable-5",
  "claude-sonnet-5",
  "claude-sonnet-4-6",
  "claude-opus-4-6",
  "claude-sonnet-4-5",
  "claude-opus-4-5",
  "claude-haiku-4-5",
  "claude-sonnet-4-1"
];
function v1AnthropicBetas(body) {
  let payload;
  try {
    payload = JSON.parse(body);
  } catch {
    return "";
  }
  if (!isPlainObject(payload)) {
    return "";
  }
  const betas = [];
  const add = (beta) => {
    if (!betas.includes(beta)) {
      betas.push(beta);
    }
  };
  if (sliceAt(payload, "mcp_servers").length > 0) {
    add("mcp-client-2025-04-04");
  }
  const management = mapAt(payload, "context_management");
  if (Object.keys(management).length > 0) {
    add("context-management-2025-06-27");
    for (const raw of sliceAt(management, "edits")) {
      if (stringAt(raw, "type") === "compact_20260112") {
        add("compact-2026-01-12");
      }
    }
  }
  const container = payload["container"];
  if (isPlainObject(container) && sliceAt(container, "skills").length > 0) {
    add("code-execution-2025-08-25");
    add("skills-2025-10-02");
    add("files-api-2025-04-14");
  }
  if (isPresentJSON(mapAt(payload, "output_config")["task_budget"])) {
    add("task-budgets-2026-03-13");
  }
  if (payload["speed"] === "fast") {
    add("fast-mode-2026-02-01");
  }
  const fallbacks = payload["fallbacks"];
  if (fallbacks === "default") {
    add("server-side-fallback-2026-07-01");
  } else if (Array.isArray(fallbacks) && fallbacks.length > 0) {
    add("server-side-fallback-2026-06-01");
  }
  if (isPresentJSON(mapAt(payload, "thinking")["block_binding"])) {
    add("thinking-binding-controls-2026-08-01");
  }
  const model = stringAt(payload, "model");
  for (const rawTool of sliceAt(payload, "tools")) {
    const tool = isPlainObject(rawTool) ? rawTool : {};
    const type = stringAt(tool, "type");
    if (type === "" || type === "custom") {
      if (anthropicSupportsStructuredOutput(model)) {
        add("structured-outputs-2025-11-13");
      }
      if (isPresentJSON(tool["input_examples"]) || isPresentJSON(tool["allowed_callers"])) {
        add("advanced-tool-use-2025-11-20");
      }
      continue;
    }
    const beta = TOOL_BETAS[type];
    if (beta !== void 0) {
      add(beta);
    }
  }
  return betas.join(",");
}
function isPresentJSON(value) {
  return value !== void 0 && value !== null;
}
function anthropicSupportsStructuredOutput(model) {
  for (const supported of STRUCTURED_OUTPUT_MODELS) {
    if (model.includes(supported)) {
      return true;
    }
  }
  if (model.includes("claude-sonnet-4-") || model.includes("claude-opus-4-") || model.includes("claude-3-haiku") || CLAUDE_3_OR_OLDER.test(model)) {
    return false;
  }
  return model.includes("claude-");
}

// src/protocol/upstream-headers.ts
var V2_ANTHROPIC_BETAS = "interleaved-thinking-2025-05-14,fine-grained-tool-streaming-2025-05-14";
var GIT_COMMIT = /^[0-9a-f]{40}$/;
function v1ProjectID(project) {
  if (project === "global" || GIT_COMMIT.test(project)) {
    return project;
  }
  return v2ProjectID(project);
}
function v2ProjectID(project) {
  const sum = sha256Bytes(`opencode-project\0${project}`);
  return toHex(sum.subarray(0, 20));
}
function setV1Headers(headers, protocol, body, ids) {
  headers.set("Accept", "*/*");
  headers.set("User-Agent", v1UserAgent(v1ProviderUtils(protocol)));
  headers.set("x-opencode-client", "cli");
  headers.set("x-opencode-session", ids.session);
  headers.set("x-opencode-session-id", ids.session);
  headers.set("x-opencode-request", ids.message);
  headers.set("x-opencode-project", v1ProjectID(ids.project));
  if (ids.parentSession !== "") {
    const parent = canonicalSessionID(ids.parentSession);
    headers.set("x-opencode-parent-session-id", parent);
    headers.set("x-parent-session-id", parent);
  }
  if (protocol === "anthropic") {
    const betas = v1AnthropicBetas(body);
    if (betas !== "") {
      headers.set("anthropic-beta", betas);
    }
  }
}
function setV2Headers(headers, protocol, ids) {
  headers.set("Accept", "application/json, text/event-stream");
  headers.set("x-opencode-client", "cli");
  headers.set("x-opencode-session", ids.session);
  headers.set("x-session-affinity", ids.session);
  headers.set("X-Session-Id", ids.session);
  headers.set("User-Agent", V2_USER_AGENT);
  headers.set("x-opencode-session-id", ids.session);
  headers.set("x-opencode-project", v2ProjectID(ids.project));
  if (ids.parentSession !== "") {
    headers.set("x-parent-session-id", ids.parentSession);
  }
  if (protocol === "anthropic") {
    headers.set("anthropic-beta", V2_ANTHROPIC_BETAS);
  }
}

// src/protocol/upstream-request.ts
function buildUpstreamRequest(baseURL, protocol, body, ids, key) {
  const headers = new Headers();
  headers.set("Content-Type", "application/json");
  if (isV1Upstream(baseURL)) {
    setV1Headers(headers, protocol, body, ids);
  } else {
    setV2Headers(headers, protocol, ids);
  }
  if (protocol === "anthropic") {
    headers.set("x-api-key", key);
    headers.set("anthropic-version", "2023-06-01");
  } else {
    headers.set("Authorization", `Bearer ${key}`);
  }
  return { url: upstreamURL(baseURL, protocol), headers, body };
}

// src/protocol/tool-images.ts
function decodeToolImages(from, value) {
  if (!Array.isArray(value)) {
    return value;
  }
  const anthropic = from === "anthropic";
  const imageType = anthropic ? "image" : "input_image";
  const textType = anthropic ? "text" : "input_text";
  const hasImage = value.some(
    (part) => isPlainObject(part) && part["type"] === imageType
  );
  if (!hasImage) {
    return value;
  }
  for (let i = 0; i < value.length; i++) {
    const part = value[i];
    if (!isPlainObject(part)) {
      throw new ProtocolError(`content[${i}] must be an object`);
    }
    const type = part["type"];
    if (type === textType) {
      if (typeof part["text"] !== "string") {
        throw new ProtocolError(`content[${i}] requires text`);
      }
      continue;
    }
    if (type === imageType) {
      if (anthropic) {
        if (!validAnthropicImageSource(mapAt(part, "source"))) {
          throw new ProtocolError(
            `content[${i}] has an unsupported or conflicting image source`
          );
        }
      } else if (stringAt(part, "image_url") === "" || part["file_id"] !== void 0) {
        throw new ProtocolError(
          `content[${i}] requires an image URL without a file reference`
        );
      }
      continue;
    }
    throw new ProtocolError(
      `content[${i}] contains an unsupported block alongside tool images`
    );
  }
  if (anthropic) {
    return decodeAnthropicBlocks(value);
  }
  const blocks = decodeOpenAIBlocks(value);
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (block === void 0 || block.kind !== "image" || !block.url.startsWith("data:")) {
      continue;
    }
    const parsed = splitDataURI(block.url);
    if (!parsed) {
      throw new ProtocolError(`content[${i}] has an invalid image data URI`);
    }
    block.url = "";
    block.mediaType = parsed.mediaType;
    block.data = parsed.data;
  }
  return blocks;
}
function validAnthropicImageSource(source) {
  const type = stringAt(source, "type");
  if (type === "url") {
    return stringAt(source, "url") !== "" && source["data"] === void 0 && source["file_id"] === void 0;
  }
  if (type === "base64") {
    return stringAt(source, "data") !== "" && stringAt(source, "media_type").startsWith("image/") && source["url"] === void 0 && source["file_id"] === void 0;
  }
  return false;
}
function splitDataURI(url) {
  const rest = url.slice("data:".length);
  const comma = rest.indexOf(",");
  if (comma < 0) {
    return void 0;
  }
  const header = rest.slice(0, comma);
  const data = rest.slice(comma + 1);
  if (!header.endsWith(";base64")) {
    return void 0;
  }
  const mediaType = header.slice(0, header.length - ";base64".length);
  if (!mediaType.startsWith("image/") || data === "") {
    return void 0;
  }
  return { mediaType, data };
}
function chatToolImages(result) {
  if (!Array.isArray(result.result) || !isBridgeBlockList(result.result)) {
    return { text: bridgeToolResultContent(result.result), images: [] };
  }
  let text = "";
  const images = [];
  let n = 0;
  for (const part of result.result) {
    if (part.kind === "text") {
      text += part.text;
      continue;
    }
    n++;
    const marker = `[tool_image call_id=${JSON.stringify(result.callId)} index=${n}]`;
    text += `
${marker}
`;
    images.push({ ...emptyBlock("text"), text: marker }, part);
  }
  return { text, images };
}
function responsesToolContent(value) {
  if (!Array.isArray(value) || !isBridgeBlockList(value)) {
    return bridgeToolResultContent(value);
  }
  const content = [];
  for (const part of value) {
    if (part.kind === "text") {
      content.push({ type: "input_text", text: part.text });
      continue;
    }
    let url = part.url;
    if (url === "") {
      url = `data:${part.mediaType};base64,${part.data}`;
    }
    content.push({ type: "input_image", image_url: url });
  }
  return content;
}
function isBridgeBlockList(value) {
  return value.every(
    (item) => typeof item === "object" && item !== null && typeof item.kind === "string"
  );
}

// src/protocol/decode-request-shared.ts
function appendBridgeBlock(messages, role, block) {
  const last = messages[messages.length - 1];
  if (last && last.role === role && bridgeBlocksOnlyTools(last.blocks)) {
    last.blocks = [...last.blocks, block];
    return;
  }
  messages.push({ role, blocks: [block] });
}
function bridgeBlocksOnlyTools(blocks) {
  if (blocks.length === 0) {
    return false;
  }
  return blocks.every(
    (block) => block.kind === "tool_call" || block.kind === "tool_result"
  );
}
function emptyToolChoice() {
  return { mode: "", name: "" };
}
function decodeChatToolChoice(value) {
  if (typeof value === "string") {
    return { mode: value, name: "" };
  }
  if (isPlainObject(value) && stringAt(value, "type") === "function") {
    return { mode: "named", name: stringAt(value, "function", "name") };
  }
  return emptyToolChoice();
}
function decodeResponsesToolChoice(value) {
  if (typeof value === "string") {
    return { mode: value, name: "" };
  }
  if (isPlainObject(value) && stringAt(value, "type") === "function") {
    return { mode: "named", name: stringAt(value, "name") };
  }
  return emptyToolChoice();
}
function decodeAnthropicToolChoice(value) {
  if (typeof value === "string") {
    const mode = value === "required" ? "any" : value;
    return decodeAnthropicToolChoice({ type: mode });
  }
  if (!isPlainObject(value)) {
    return emptyToolChoice();
  }
  switch (stringAt(value, "type")) {
    case "auto":
      return { mode: "auto", name: "" };
    case "none":
      return { mode: "none", name: "" };
    case "any":
      return { mode: "required", name: "" };
    case "tool":
      return { mode: "named", name: stringAt(value, "name") };
    default:
      return emptyToolChoice();
  }
}

// src/protocol/reasoning.ts
function normalizeEffortValue(value) {
  if (typeof value !== "string") {
    return { value: void 0, ok: false };
  }
  const mode = value.trim().toLowerCase();
  if (mode === "none" || mode === "disabled") {
    return { value: void 0, ok: true };
  }
  if (mode === "") {
    return { value: void 0, ok: false };
  }
  return { value, ok: true };
}
function explicitEffort(object) {
  for (const key of ["effort", "reasoning_effort"]) {
    if (key in object) {
      const result = normalizeEffortValue(object[key]);
      if (result.ok) {
        return result;
      }
    }
  }
  return { value: void 0, ok: false };
}
function reasoningEffort(value) {
  if (isPlainObject(value)) {
    const explicit = explicitEffort(value);
    if (explicit.ok) {
      return explicit.value;
    }
    const type = stringAt(value, "type");
    if (type === "disabled") {
      return void 0;
    }
    if (type === "enabled" || type === "adaptive") {
      return effortForThinkingBudget(intAt(value, "budget_tokens"));
    }
    return value["type"];
  }
  const normalized = normalizeEffortValue(value);
  if (normalized.ok) {
    return normalized.value;
  }
  return value;
}
function budgetForEffort(value) {
  const text = typeof value === "string" ? value : "";
  switch (text.trim().toLowerCase()) {
    case "minimal":
    case "low":
      return 1024;
    case "medium":
      return 4096;
    case "high":
      return 8192;
    case "xhigh":
      return 16384;
    case "max":
      return 32768;
    default:
      return 4096;
  }
}
function effortForThinkingBudget(budget) {
  if (budget <= 0) {
    return "high";
  }
  if (budget >= 32768) {
    return "max";
  }
  if (budget >= 16384) {
    return "xhigh";
  }
  if (budget >= 8192) {
    return "high";
  }
  if (budget > 2048) {
    return "medium";
  }
  return "low";
}
function reasoningBudget(value) {
  if (!isPlainObject(value)) {
    return 0;
  }
  const budget = intAt(value, "budget_tokens");
  if (budget > 0) {
    return budget;
  }
  if (!explicitEffort(value).ok) {
    return 0;
  }
  const stated = value["reasoning_budget_tokens"];
  return typeof stated === "number" ? Math.trunc(stated) : 0;
}
function withReasoningBudget(value, budget) {
  if (budget <= 0) {
    return value;
  }
  if (isPlainObject(value)) {
    return { ...value, budget_tokens: budget };
  }
  return { budget_tokens: budget, effort: value };
}
function anthropicThinking(value) {
  if (value === void 0 || value === null) {
    return { thinking: void 0, outputConfig: void 0 };
  }
  let budget = 0;
  let subject = value;
  if (isPlainObject(value)) {
    const kind = stringAt(value, "type");
    budget = intAt(value, "budget_tokens");
    const explicit = explicitEffort(value);
    if (explicit.ok) {
      if (explicit.value === void 0) {
        return { thinking: void 0, outputConfig: void 0 };
      }
      return thinkingFor(explicit.value, budget);
    }
    if (kind === "disabled") {
      return { thinking: void 0, outputConfig: void 0 };
    }
    if (kind === "enabled" || kind === "adaptive") {
      return thinkingFor(effortForThinkingBudget(budget), budget);
    }
    const level2 = normalizeEffortValue(value["type"]);
    if (level2.ok) {
      if (level2.value === void 0) {
        return { thinking: void 0, outputConfig: void 0 };
      }
      return thinkingFor(level2.value, budget);
    }
    if (budget > 0) {
      return thinkingFor(effortForThinkingBudget(budget), budget);
    }
    subject = value["type"];
  }
  const level = normalizeEffortValue(subject);
  if (!level.ok) {
    if (typeof subject === "number") {
      if (subject <= 0) {
        return { thinking: void 0, outputConfig: void 0 };
      }
      return thinkingFor(effortForThinkingBudget(subject), subject);
    }
    return { thinking: void 0, outputConfig: void 0 };
  }
  if (level.value === void 0) {
    return { thinking: void 0, outputConfig: void 0 };
  }
  return thinkingFor(level.value, budget);
}
function thinkingFor(effort, budget) {
  const resolved = budget > 0 ? budget : budgetForEffort(effort);
  return {
    thinking: { type: "enabled", budget_tokens: resolved },
    outputConfig: { effort }
  };
}
function responsesReasoning(value) {
  if (isPlainObject(value)) {
    if (stringAt(value, "type") === "disabled") {
      return void 0;
    }
    const effort = reasoningEffort(value);
    if (effort !== void 0) {
      if (typeof effort === "string") {
        return { effort };
      }
      if (isPlainObject(effort)) {
        return effort;
      }
      return { effort };
    }
    return value;
  }
  if (typeof value === "string") {
    const normalized = normalizeEffortValue(value);
    if (normalized.ok) {
      if (normalized.value === void 0) {
        return void 0;
      }
      return { effort: normalized.value };
    }
    return { effort: value };
  }
  return value;
}

// src/protocol/decode-request-chat.ts
function decodeChatRequest(request, input) {
  request.maxTokens = firstAny(
    input["max_completion_tokens"],
    input["max_tokens"]
  );
  request.stop = input["stop"];
  request.reasoning = firstAny(input["reasoning_effort"], input["reasoning"]);
  const rawMessages = sliceAt(input, "messages");
  for (let i = 0; i < rawMessages.length; i++) {
    const message = rawMessages[i];
    if (!isPlainObject(message)) {
      throw new ProtocolError(`messages[${i}] must be an object`);
    }
    const role = stringAt(message, "role");
    let blocks;
    try {
      blocks = decodeOpenAIBlocks(message["content"]);
    } catch (error) {
      throw new ProtocolError(`messages[${i}]: ${error.message}`);
    }
    if (role === "assistant") {
      blocks = [...decodeChatReasoning(message), ...blocks];
      const budget = intAt(message, "reasoning_budget_tokens");
      if (budget > 0) {
        request.reasoning = withReasoningBudget(request.reasoning, budget);
      }
    }
    const rawCalls = sliceAt(message, "tool_calls");
    for (let j = 0; j < rawCalls.length; j++) {
      const call = rawCalls[j];
      if (!isPlainObject(call)) {
        throw new ProtocolError(`messages[${i}].tool_calls[${j}] must be an object`);
      }
      const fn = mapAt(call, "function");
      const block = emptyBlock("tool_call");
      block.id = stringAt(call, "id");
      block.name = stringAt(fn, "name");
      block.argumentsJSON = stringAt(fn, "arguments");
      blocks.push(block);
    }
    switch (role) {
      case "system":
        request.system.push(...blocks);
        break;
      case "developer":
        request.developer.push(...blocks);
        break;
      case "tool": {
        const block = emptyBlock("tool_result");
        block.callId = stringAt(message, "tool_call_id");
        block.result = message["content"];
        request.messages.push({ role: "user", blocks: [block] });
        break;
      }
      case "user":
      case "assistant":
        request.messages.push({
          role,
          blocks
        });
        break;
      default:
        throw new ProtocolError(
          `messages[${i}] has unsupported role ${JSON.stringify(role)}`
        );
    }
  }
  const rawTools = sliceAt(input, "tools");
  for (let i = 0; i < rawTools.length; i++) {
    const tool = rawTools[i];
    if (!isPlainObject(tool) || stringAt(tool, "type") !== "function") {
      throw new ProtocolError(`tools[${i}] must be a function tool`);
    }
    const fn = mapAt(tool, "function");
    request.tools.push(chatTool(fn));
  }
  request.toolChoice = decodeChatToolChoice(input["tool_choice"]);
  request.responseFormat = input["response_format"];
  request.parallelToolCalls = input["parallel_tool_calls"];
  request.frequencyPenalty = input["frequency_penalty"];
  request.presencePenalty = input["presence_penalty"];
  request.seed = input["seed"];
  request.promptCacheKey = input["prompt_cache_key"];
  request.safetyIdentifier = input["safety_identifier"];
  request.serviceTier = input["service_tier"];
  request.store = input["store"];
}
function chatTool(fn) {
  return {
    name: stringAt(fn, "name"),
    description: stringAt(fn, "description"),
    schema: fn["parameters"],
    strict: boolAt(fn, "strict") ?? false
  };
}

// src/protocol/decode-request-responses.ts
function decodeResponsesRequest(request, input) {
  request.maxTokens = input["max_output_tokens"];
  request.stop = input["stop"];
  request.reasoning = firstAny(input["reasoning"], input["reasoning_effort"]);
  try {
    request.system.push(...decodeOpenAIBlocks(input["instructions"]));
  } catch (error) {
    throw new ProtocolError(`instructions: ${error.message}`);
  }
  const value = input["input"];
  if (typeof value === "string") {
    request.messages.push({
      role: "user",
      blocks: [{ ...emptyBlock("text"), text: value }]
    });
  } else if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const item = value[i];
      if (!isPlainObject(item)) {
        throw new ProtocolError(`input[${i}] must be an object`);
      }
      decodeResponsesItem(request, item, i);
    }
  } else {
    throw new ProtocolError("input must be a string or array");
  }
  const rawTools = sliceAt(input, "tools");
  for (let i = 0; i < rawTools.length; i++) {
    const tool = rawTools[i];
    if (!isPlainObject(tool)) {
      throw new ProtocolError(`tools[${i}] must be an object`);
    }
    if (stringAt(tool, "type") !== "function") {
      continue;
    }
    request.tools.push(responsesTool(tool));
  }
  request.toolChoice = decodeResponsesToolChoice(input["tool_choice"]);
  request.responseFormat = mapAt(input, "text", "format");
  request.parallelToolCalls = input["parallel_tool_calls"];
  request.promptCacheKey = input["prompt_cache_key"];
  request.safetyIdentifier = input["safety_identifier"];
  request.serviceTier = input["service_tier"];
  request.store = input["store"];
}
function decodeResponsesItem(request, item, index) {
  switch (stringAt(item, "type")) {
    case "reasoning":
      for (const block of decodeResponsesReasoning(item)) {
        appendBridgeBlock(request.messages, "assistant", block);
      }
      return;
    case "function_call": {
      const block = emptyBlock("tool_call");
      block.id = firstString(stringAt(item, "call_id"), stringAt(item, "id"));
      block.name = stringAt(item, "name");
      block.argumentsJSON = stringAt(item, "arguments");
      appendBridgeBlock(request.messages, "assistant", block);
      return;
    }
    case "function_call_output": {
      const block = emptyBlock("tool_result");
      block.callId = stringAt(item, "call_id");
      block.result = item["output"];
      appendBridgeBlock(request.messages, "user", block);
      return;
    }
    case "message":
    case "": {
      const role = stringAt(item, "role");
      let blocks;
      try {
        blocks = decodeOpenAIBlocks(item["content"]);
      } catch (error) {
        throw new ProtocolError(`input[${index}]: ${error.message}`);
      }
      if (role === "system") {
        request.system.push(...blocks);
      } else if (role === "developer") {
        request.developer.push(...blocks);
      } else if (role === "user" || role === "assistant") {
        request.messages.push({ role, blocks });
      }
      return;
    }
    default:
      throw new ProtocolError(
        `input[${index}] has unsupported Responses item type ${JSON.stringify(stringAt(item, "type"))}`
      );
  }
}
function responsesTool(tool) {
  return {
    name: stringAt(tool, "name"),
    description: stringAt(tool, "description"),
    schema: tool["parameters"],
    strict: boolAt(tool, "strict") ?? false
  };
}

// src/protocol/decode-request-anthropic.ts
function decodeAnthropicRequest(request, input) {
  request.maxTokens = input["max_tokens"];
  request.stop = input["stop_sequences"];
  request.reasoning = anthropicReasoning(input);
  try {
    request.system = decodeAnthropicBlocks(input["system"]);
  } catch (error) {
    throw new ProtocolError(`system: ${error.message}`);
  }
  const rawMessages = sliceAt(input, "messages");
  for (let i = 0; i < rawMessages.length; i++) {
    const message = rawMessages[i];
    if (!isPlainObject(message)) {
      throw new ProtocolError(`messages[${i}] must be an object`);
    }
    const role = stringAt(message, "role");
    if (role === "system" || role === "developer") {
      const blocks = decodeMessageBlocks(message, i);
      if (role === "system") {
        request.system.push(...blocks);
      } else {
        request.developer.push(...blocks);
      }
      continue;
    }
    if (role !== "user" && role !== "assistant") {
      throw new ProtocolError(
        `messages[${i}] has unsupported role ${JSON.stringify(role)}`
      );
    }
    request.messages.push({ role, blocks: decodeMessageBlocks(message, i) });
  }
  const rawTools = sliceAt(input, "tools");
  for (let i = 0; i < rawTools.length; i++) {
    const tool = rawTools[i];
    if (!isPlainObject(tool)) {
      throw new ProtocolError(`tools[${i}] must be an object`);
    }
    request.tools.push(anthropicTool(tool));
  }
  request.toolChoice = decodeAnthropicToolChoice(input["tool_choice"]);
}
function decodeMessageBlocks(message, index) {
  try {
    return decodeAnthropicBlocks(message["content"]);
  } catch (error) {
    throw new ProtocolError(`messages[${index}]: ${error.message}`);
  }
}
function anthropicTool(tool) {
  return {
    name: stringAt(tool, "name"),
    description: stringAt(tool, "description"),
    schema: tool["input_schema"],
    strict: false
  };
}

// src/protocol/decode-request.ts
function decodeBridgeRequest(protocol, input) {
  const request = {
    model: stringOrEmpty(input["model"]),
    system: [],
    developer: [],
    messages: [],
    tools: [],
    toolChoice: emptyToolChoice(),
    stream: boolAt(input, "stream") ?? false,
    temperature: input["temperature"],
    topP: input["top_p"],
    maxTokens: void 0,
    stop: void 0,
    reasoning: void 0,
    metadata: input["metadata"],
    responseFormat: void 0,
    parallelToolCalls: void 0,
    frequencyPenalty: void 0,
    presencePenalty: void 0,
    seed: void 0,
    promptCacheKey: void 0,
    safetyIdentifier: void 0,
    serviceTier: void 0,
    store: void 0
  };
  switch (protocol) {
    case "chat":
      decodeChatRequest(request, input);
      break;
    case "responses":
      decodeResponsesRequest(request, input);
      break;
    case "anthropic":
      decodeAnthropicRequest(request, input);
      break;
    default:
      throw new ProtocolError(
        `unsupported input protocol ${JSON.stringify(protocol)}`
      );
  }
  applyToolImages(request, protocol);
  return request;
}
function applyToolImages(request, protocol) {
  if (protocol === "chat") {
    return;
  }
  for (let i = 0; i < request.messages.length; i++) {
    const message = request.messages[i];
    if (message === void 0) {
      continue;
    }
    const blocks = message.blocks;
    for (let j = 0; j < blocks.length; j++) {
      const block = blocks[j];
      if (block === void 0 || block.kind !== "tool_result") {
        continue;
      }
      const result = decodeToolImages(protocol, block.result);
      if (Array.isArray(result) && result.every((item) => isPlainObject(item) && "kind" in item) && block.callId === "") {
        throw new ProtocolError(
          `messages[${i}]: tool image result requires a call ID`
        );
      }
      blocks[j] = { ...block, result };
    }
  }
}
function stringOrEmpty(value) {
  return typeof value === "string" ? value : "";
}

// src/protocol/encode-chat.ts
function encodeChatRequest(request) {
  const output = {
    model: request.model,
    stream: request.stream
  };
  put(output, "temperature", request.temperature);
  put(output, "top_p", request.topP);
  put(output, "max_tokens", request.maxTokens);
  put(output, "stop", request.stop);
  const effort = reasoningEffort(request.reasoning);
  if (effort !== void 0 && effort !== null) {
    output["reasoning_effort"] = effort;
  }
  put(output, "response_format", chatResponseFormat(request.responseFormat));
  put(output, "parallel_tool_calls", request.parallelToolCalls);
  put(output, "frequency_penalty", request.frequencyPenalty);
  put(output, "presence_penalty", request.presencePenalty);
  put(output, "seed", request.seed);
  put(output, "prompt_cache_key", request.promptCacheKey);
  put(output, "safety_identifier", request.safetyIdentifier);
  put(output, "service_tier", request.serviceTier);
  put(output, "store", request.store);
  if (request.stream) {
    output["stream_options"] = { include_usage: true };
  }
  const messages = [];
  if (request.system.length > 0) {
    messages.push({
      role: "system",
      content: encodeChatBlocks(request.system)
    });
  }
  if (request.developer.length > 0) {
    messages.push({
      role: "developer",
      content: encodeChatBlocks(request.developer)
    });
  }
  const state = {
    pending: /* @__PURE__ */ new Set(),
    pendingResults: /* @__PURE__ */ new Map(),
    pendingOrder: [],
    deferred: [],
    budgetCarried: false
  };
  for (let i = 0; i < request.messages.length; i++) {
    const message = request.messages[i];
    if (message === void 0) {
      continue;
    }
    const { content, reasoning, calls, results } = splitBlocks(message);
    if (message.role === "assistant") {
      if (state.pending.size > 0) {
        throw new ProtocolError(
          `messages[${i}]: assistant message appears before tool results for ${missingToolIDs(
            state
          ).join(", ")}`
        );
      }
      if (results.length > 0) {
        throw new ProtocolError(
          `messages[${i}]: assistant message contains tool results`
        );
      }
      const encoded = { role: "assistant", content: null };
      carryBudget(state, encoded, request);
      const reasoningText = bridgeReasoningText(reasoning);
      if (reasoningText.ok) {
        encoded["reasoning_content"] = reasoningText.text;
      }
      if (content.length > 0) {
        encoded["content"] = encodeChatBlocks(content);
      }
      if (calls.length > 0) {
        const toolCalls = [];
        for (const call of calls) {
          if (call.id === "" || call.name === "") {
            throw new ProtocolError(
              `messages[${i}]: tool call must contain id and name`
            );
          }
          if (state.pending.has(call.id)) {
            throw new ProtocolError(
              `messages[${i}]: duplicate tool call id ${JSON.stringify(call.id)}`
            );
          }
          state.pending.add(call.id);
          state.pendingOrder.push(call.id);
          toolCalls.push({
            id: call.id,
            type: "function",
            function: {
              name: call.name,
              arguments: bridgeArgumentsJSON(call)
            }
          });
        }
        encoded["tool_calls"] = toolCalls;
      }
      if (content.length > 0 || reasoning.length > 0 || calls.length > 0) {
        messages.push(encoded);
        state.budgetCarried = true;
      }
      continue;
    }
    if (calls.length > 0) {
      throw new ProtocolError(
        `messages[${i}]: user message contains tool calls`
      );
    }
    for (const result of results) {
      if (state.pendingResults.has(result.callId)) {
        throw new ProtocolError(
          `messages[${i}]: duplicate tool result ${JSON.stringify(result.callId)}`
        );
      }
      if (!state.pending.has(result.callId)) {
        throw new ProtocolError(
          `messages[${i}]: tool result ${JSON.stringify(result.callId)} has no pending tool call`
        );
      }
      state.pendingResults.set(result.callId, result);
      state.pending.delete(result.callId);
    }
    if (content.length > 0) {
      if (state.pendingOrder.length > 0 || state.deferred.length > 0) {
        state.deferred.push(content);
      } else {
        messages.push({ role: "user", content: encodeChatBlocks(content) });
      }
    }
    if (state.pending.size === 0 && state.pendingOrder.length > 0) {
      const attachments = [];
      for (const id of state.pendingOrder) {
        const result = state.pendingResults.get(id);
        if (!result) {
          continue;
        }
        const { text, images } = chatToolImages(result);
        if (images.length > 0) {
          attachments.push({
            role: "user",
            content: encodeChatBlocks(images)
          });
        }
        messages.push({ role: "tool", tool_call_id: id, content: text });
      }
      messages.push(...attachments);
      flushDeferred(state, messages);
      state.pendingOrder = [];
      state.pendingResults.clear();
    }
  }
  if (state.pending.size > 0) {
    throw new ProtocolError(
      `tool calls are missing results for ${missingToolIDs(state).join(", ")}`
    );
  }
  flushDeferred(state, messages);
  carryBudgetOnly(state, messages, request);
  output["messages"] = messages;
  if (request.tools.length > 0) {
    const tools = request.tools.map((tool) => {
      const fn = {
        name: tool.name,
        description: tool.description,
        parameters: schemaOrDefault(tool.schema)
      };
      if (tool.strict) {
        fn["strict"] = true;
      }
      return { type: "function", function: fn };
    });
    output["tools"] = tools;
    const choice = encodeChatToolChoice(request.toolChoice);
    if (choice !== void 0) {
      output["tool_choice"] = choice;
    }
  }
  return output;
}
function splitBlocks(message) {
  const content = [];
  const reasoning = [];
  const calls = [];
  const results = [];
  for (const block of message.blocks) {
    switch (block.kind) {
      case "reasoning":
        reasoning.push(block);
        break;
      case "tool_call":
        calls.push(block);
        break;
      case "tool_result":
        results.push(block);
        break;
      default:
        content.push(block);
        break;
    }
  }
  return { content, reasoning, calls, results };
}
function carryBudget(state, encoded, request) {
  if (state.budgetCarried) {
    return;
  }
  const budget = reasoningBudget(request.reasoning);
  if (budget > 0) {
    encoded["reasoning_budget_tokens"] = budget;
    state.budgetCarried = true;
  }
}
function carryBudgetOnly(state, messages, request) {
  if (state.budgetCarried) {
    return;
  }
  if (reasoningBudget(request.reasoning) <= 0) {
    return;
  }
  const encoded = { role: "assistant", content: null };
  carryBudget(state, encoded, request);
  if (encoded["reasoning_budget_tokens"] === void 0) {
    return;
  }
  messages.push(encoded);
}
function flushDeferred(state, messages) {
  for (const blocks of state.deferred) {
    if (blocks.length > 0) {
      messages.push({ role: "user", content: encodeChatBlocks(blocks) });
    }
  }
  state.deferred = [];
}
function missingToolIDs(state) {
  const missing = [];
  for (const id of state.pendingOrder) {
    if (state.pending.has(id)) {
      missing.push(id);
    }
  }
  if (missing.length === state.pending.size) {
    return missing;
  }
  for (const id of state.pending) {
    if (!missing.includes(id)) {
      missing.push(id);
    }
  }
  return missing.sort();
}

// src/protocol/encode-responses.ts
function encodeResponsesRequest(request) {
  const output = {
    model: request.model,
    stream: request.stream
  };
  put(output, "temperature", request.temperature);
  put(output, "top_p", request.topP);
  put(output, "max_output_tokens", floorResponsesMaxTokens(request.maxTokens));
  put(output, "stop", request.stop);
  put(output, "metadata", request.metadata);
  if (request.system.length > 0) {
    output["instructions"] = bridgeBlocksText(request.system);
  }
  if (request.reasoning !== void 0 && request.reasoning !== null) {
    const reasoning = responsesReasoning(request.reasoning);
    if (reasoning !== void 0 && reasoning !== null) {
      output["reasoning"] = reasoning;
    }
  }
  const format = responsesTextFormat(request.responseFormat);
  if (format !== void 0) {
    output["text"] = { format };
  }
  put(output, "parallel_tool_calls", request.parallelToolCalls);
  put(output, "prompt_cache_key", request.promptCacheKey);
  put(output, "safety_identifier", request.safetyIdentifier);
  put(output, "service_tier", request.serviceTier);
  put(output, "store", request.store);
  const items = [];
  if (request.developer.length > 0) {
    items.push({
      type: "message",
      role: "developer",
      content: [
        { type: "input_text", text: bridgeBlocksText(request.developer) }
      ]
    });
  }
  for (const message of request.messages) {
    let content = [];
    const flushContent = () => {
      if (content.length === 0) {
        return;
      }
      items.push({
        type: "message",
        role: normalizeResponsesRole(message.role),
        content
      });
      content = [];
    };
    for (const block of message.blocks) {
      switch (block.kind) {
        case "reasoning": {
          flushContent();
          const encoded = encodeResponsesReasoningInput(block);
          if (encoded.ok) {
            items.push(encoded.item);
          }
          break;
        }
        case "text": {
          const kind = message.role === "assistant" ? "output_text" : "input_text";
          content.push({ type: kind, text: block.text });
          break;
        }
        case "image": {
          let url = block.url;
          if (url === "" && block.data !== "") {
            url = `data:${block.mediaType};base64,${block.data}`;
          }
          content.push({ type: "input_image", image_url: url });
          break;
        }
        case "file": {
          const item = { type: "input_file" };
          put(item, "file_id", block.fileId);
          put(item, "file_data", block.data);
          put(item, "filename", block.filename);
          content.push(item);
          break;
        }
        case "tool_call": {
          flushContent();
          items.push({
            type: "function_call",
            call_id: block.id,
            name: block.name,
            arguments: bridgeArgumentsJSON(block)
          });
          break;
        }
        case "tool_result": {
          flushContent();
          items.push({
            type: "function_call_output",
            call_id: block.callId,
            output: responsesToolContent(block.result)
          });
          break;
        }
        default:
          break;
      }
    }
    flushContent();
  }
  output["input"] = items;
  if (request.tools.length > 0) {
    const tools = request.tools.map((tool) => ({
      type: "function",
      name: tool.name,
      description: tool.description,
      parameters: schemaOrDefault(tool.schema),
      strict: tool.strict
    }));
    output["tools"] = tools;
    const choice = encodeResponsesToolChoice(request.toolChoice);
    if (choice !== void 0) {
      output["tool_choice"] = choice;
    }
  }
  return output;
}

// src/protocol/encode-anthropic.ts
var DEFAULT_ANTHROPIC_MAX_TOKENS = 4096;
function encodeAnthropicRequest(request) {
  const output = {
    model: request.model,
    stream: request.stream
  };
  put(output, "temperature", request.temperature);
  put(output, "top_p", request.topP);
  put(output, "stop_sequences", request.stop);
  output["max_tokens"] = request.maxTokens === void 0 || request.maxTokens === null ? DEFAULT_ANTHROPIC_MAX_TOKENS : request.maxTokens;
  const thinking = anthropicThinking(request.reasoning);
  if (thinking.thinking) {
    output["thinking"] = thinking.thinking;
    if (thinking.outputConfig) {
      output["output_config"] = thinking.outputConfig;
    }
  }
  if (request.system.length > 0 || request.developer.length > 0) {
    const instructions = [...request.system, ...request.developer];
    output["system"] = encodeAnthropicBlocks(instructions);
  }
  const messages = [];
  for (const message of request.messages) {
    const content = encodeAnthropicBlocks(message.blocks);
    if (content.length === 0) {
      continue;
    }
    const role = message.role === "assistant" ? "assistant" : "user";
    const last = messages[messages.length - 1];
    if (last && last["role"] === role) {
      const previous = last["content"];
      const merged = Array.isArray(previous) ? previous : [];
      last["content"] = [...merged, ...content];
      continue;
    }
    messages.push({ role, content });
  }
  output["messages"] = messages;
  if (request.tools.length > 0 && request.toolChoice.mode !== "none") {
    const tools = request.tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      input_schema: schemaOrDefault(tool.schema)
    }));
    output["tools"] = tools;
    const choice = encodeAnthropicToolChoice(request.toolChoice);
    if (choice !== void 0) {
      output["tool_choice"] = choice;
    }
  }
  return output;
}

// src/protocol/encode-request.ts
function encodeBridgeRequest(protocol, request) {
  switch (protocol) {
    case "chat":
      return encodeChatRequest(request);
    case "responses":
      return encodeResponsesRequest(request);
    case "anthropic":
      return encodeAnthropicRequest(request);
    default:
      throw new ProtocolError(
        `unsupported output protocol ${JSON.stringify(protocol)}`
      );
  }
}
function validateBridgeRequest(protocol, request) {
  const system = [...request.system, ...request.developer];
  for (const block of system) {
    if (block.kind !== "file") {
      continue;
    }
    if (protocol === "responses") {
      throw new ProtocolError(
        "system blocks cannot contain a file for the responses protocol"
      );
    }
    if (block.fileId !== "" && block.data === "" && block.url === "") {
      throw new ProtocolError(
        `file ${JSON.stringify(block.fileId)} is only known by an upstream file id`
      );
    }
  }
}

// src/protocol/convert.ts
function convertRequest(from, to, input) {
  if (from === to) {
    return structuredClone(input);
  }
  const request = decodeBridgeRequest(from, input);
  validateBridgeRequest(to, request);
  return encodeBridgeRequest(to, request);
}

// src/worker/unlimited-candidates.ts
var DEFAULT_ZEN = "https://opencode.ai/zen";
var DEFAULT_GO = "https://opencode.ai/zen/go";
var DEFAULT_ANONYMOUS = "https://opencode.ai/inference";
var ANONYMOUS_TOKEN = "public";
function candidateId(c) {
  const keyTag = sha256Hex(c.key).slice(0, 12);
  return `${c.kind}|${c.baseURL}|${keyTag}|${c.modelOverride ?? ""}`;
}
function parseCandidateKeys(raw) {
  if (raw === void 0 || raw === "") return [];
  return raw.split(/[,\n]/).map((k) => k.trim()).filter(Boolean);
}
function collectCandidates(env, requestedModel = "", _requireMultimodal = false) {
  const goKeys = parseCandidateKeys(env.OPENCODE_GO_KEYS);
  const zenKeys = parseCandidateKeys(env.OPENCODE_ZEN_KEYS);
  const goBase = env.UPSTREAM_GO ?? DEFAULT_GO;
  const zenBase = env.UPSTREAM_ZEN ?? DEFAULT_ZEN;
  const anonBase = env.UPSTREAM_ANONYMOUS ?? DEFAULT_ANONYMOUS;
  const candidates = [
    ...goKeys.map((key) => ({ kind: "opencode", baseURL: goBase, key })),
    ...zenKeys.map((key) => ({ kind: "opencode", baseURL: zenBase, key }))
  ];
  const cleanRequested = requestedModel.trim().toLowerCase();
  const ocModel = requestedModel !== "" ? resolveOpenCodeFreeModel(requestedModel) : void 0;
  const isBuiltinFree = BUILTIN_FREE_MODELS.includes(cleanRequested);
  const isFreeAlias = ocModel !== void 0 && ocModel.toLowerCase() !== cleanRequested;
  const isFree = cleanRequested.includes("free") || isBuiltinFree || isGroupAlias(cleanRequested) || isFreeAlias;
  const ocAnonCandidate = {
    kind: "opencode",
    baseURL: anonBase,
    key: ANONYMOUS_TOKEN,
    modelOverride: ocModel
  };
  const ocZenCandidate = anonBase.replace(/\/+$/, "").toLowerCase() !== zenBase.replace(/\/+$/, "").toLowerCase() ? {
    kind: "opencode",
    baseURL: zenBase,
    key: ANONYMOUS_TOKEN,
    modelOverride: ocModel
  } : void 0;
  if (isFree) {
    return [
      ocAnonCandidate,
      ...ocZenCandidate !== void 0 ? [ocZenCandidate] : [],
      ...candidates
    ];
  }
  candidates.push(ocAnonCandidate);
  if (ocZenCandidate !== void 0) {
    candidates.push(ocZenCandidate);
  }
  return candidates;
}
function inferProtocol(model) {
  const m = model.toLowerCase();
  if (m.includes("decision") || m.startsWith("jev-")) return "systemone";
  if (m.includes("crouton") || m.includes("gpt-") || m.includes("muse") || m.startsWith("grok-") || m.startsWith("subq-savant")) {
    return "responses";
  }
  if (m.includes("claude-")) return "anthropic";
  if (m.startsWith("qwen3.8-max") || m.startsWith("qwen3.8-omni")) return "chat";
  if (m.includes("qwen3")) return "anthropic";
  return void 0;
}
function prepareCandidateRequest(candidate, protocol, payload, ids, _clientWantsStream) {
  const effectivePayload = candidate.modelOverride !== void 0 && candidate.key === ANONYMOUS_TOKEN ? { ...payload, model: candidate.modelOverride } : payload;
  const targetProtocol = inferProtocol(String(effectivePayload["model"] ?? "")) ?? protocol;
  const converted = targetProtocol !== protocol ? convertRequest(protocol, targetProtocol, effectivePayload) : effectivePayload;
  const rawBody = JSON.stringify(converted);
  const shaped = prepareAnonymousBody(
    rawBody,
    targetProtocol,
    isV1Upstream(candidate.baseURL)
  );
  return {
    request: buildUpstreamRequest(
      candidate.baseURL,
      targetProtocol,
      shaped.body,
      ids,
      candidate.key
    ),
    upstreamProtocol: targetProtocol,
    alias: shaped.alias
  };
}

// src/worker/relay.ts
function parseRelayEndpoints(raw) {
  if (raw === void 0 || raw.trim() === "") {
    return [];
  }
  const endpoints = [];
  const seen = /* @__PURE__ */ new Set();
  for (const part of raw.split(/[,\n]/)) {
    const trimmed = part.trim();
    if (trimmed === "") {
      continue;
    }
    let url;
    try {
      url = new URL(trimmed);
    } catch {
      continue;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      continue;
    }
    if (url.pathname === "" || url.pathname === "/") {
      url.pathname = "/relay/opencode";
    }
    const normalized = url.toString().replace(/\/+$/, "");
    if (seen.has(normalized)) {
      continue;
    }
    seen.add(normalized);
    endpoints.push(normalized);
  }
  return endpoints;
}
var MAX_RELAY_TEXT_PEEK = 8192;
var relayBreaker = new CandidateCircuitBreaker();
var relayCursor = 0;
function isRelayFailoverStatus(status) {
  return status === 429 || status >= 500;
}
async function peekErrorText(response) {
  try {
    const text = await response.clone().text();
    return text.slice(0, MAX_RELAY_TEXT_PEEK);
  } catch {
    return "";
  }
}
function createRelayFetch(endpoints, token = "") {
  const relayEndpoints = endpoints.filter((endpoint) => endpoint !== "");
  return (async (input, init) => {
    if (relayEndpoints.length === 0) {
      throw new Error("no relay endpoints configured");
    }
    const targetURL = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const sourceRequest = input instanceof Request ? input : void 0;
    const sourceHeaders = new Headers(init?.headers ?? sourceRequest?.headers);
    let body;
    if (typeof init?.body === "string") {
      body = init.body;
    } else if (init?.body !== void 0 && init?.body !== null) {
      body = String(init.body);
    } else if (sourceRequest !== void 0) {
      body = await sourceRequest.text();
    }
    const now = Date.now();
    const ready = relayEndpoints.filter(
      (endpoint) => !relayBreaker.isCooling(endpoint, now)
    );
    if (ready.length === 0) {
      const earliest = relayBreaker.earliestCooldownMs(
        relayEndpoints,
        (endpoint) => endpoint,
        now
      );
      const retryAfterSec = Math.max(
        1,
        Math.ceil((earliest > 0 ? earliest : DEFAULT_COOLDOWN_MS) / 1e3)
      );
      return new Response(
        JSON.stringify({
          error: {
            message: "Upstream relay rate limit cooldown active. Retry later.",
            type: "rate_limit_error",
            param: null,
            code: "rate_limit_exceeded"
          }
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": String(retryAfterSec)
          }
        }
      );
    }
    const start = relayCursor % ready.length;
    relayCursor += 1;
    let lastResponse;
    let lastError;
    for (let i = 0; i < ready.length; i += 1) {
      const endpoint = ready[(start + i) % ready.length];
      const relayHeaders = new Headers();
      sourceHeaders.forEach((value, name) => {
        const lower = name.toLowerCase();
        if (lower === "host" || lower === "content-length" || lower === "connection" || lower === "transfer-encoding" || lower === "accept-encoding" || lower.startsWith("x-relay-")) {
          return;
        }
        relayHeaders.set(name, value);
      });
      relayHeaders.set("x-relay-url", targetURL);
      if (token !== "") {
        relayHeaders.set("x-relay-token", token);
      }
      try {
        const relayInit = {
          method: "POST",
          headers: relayHeaders,
          ...body !== void 0 ? { body } : {},
          ...init?.signal !== void 0 && init?.signal !== null ? { signal: init.signal } : {}
        };
        const response = await fetch(endpoint, relayInit);
        if (isRelayFailoverStatus(response.status)) {
          const errorText = await peekErrorText(response);
          const failedAt = Date.now();
          relayBreaker.recordFailure(
            endpoint,
            response.status,
            response.headers,
            errorText,
            failedAt
          );
          lastResponse = response;
          continue;
        }
        relayBreaker.recordSuccess(endpoint, response.headers, Date.now());
        return response;
      } catch (error) {
        lastError = error;
        relayBreaker.recordFailure(endpoint, 0, void 0, "", Date.now());
      }
    }
    if (lastResponse !== void 0) {
      return lastResponse;
    }
    throw lastError instanceof Error ? lastError : new Error("all relay endpoints failed");
  });
}

// src/worker/unlimited.ts
var workerGuardInstance;
var workerBreaker = new CandidateCircuitBreaker();
function getWorkerGuard() {
  if (workerGuardInstance === void 0) {
    workerGuardInstance = new UnlimitedGuard(DEFAULT_AAAA_POOL, "worker");
  }
  return workerGuardInstance;
}
async function handleWorkerDoctor(fetchImpl = fetch) {
  const guard = getWorkerGuard();
  const pool = mergeEdgePools(await resolveEdgePool(fetchImpl));
  guard.setPool(pool);
  return buildDoctorReport(guard, fetchImpl, "cloudflare-worker");
}
async function handleWorkerHop(fetchImpl = fetch) {
  const guard = getWorkerGuard();
  const oldEdge = guard.current().edge;
  const pool = mergeEdgePools(await resolveEdgePool(fetchImpl));
  guard.setPool(pool);
  const rotated = guard.hop(pool, true);
  const snap = guard.snapshot();
  return {
    status: "rotated",
    old_edge: oldEdge,
    new_edge: rotated.edge,
    prefix64: rotated.prefix64,
    session: rotated.ids.session,
    machine_id: rotated.machineId,
    hops: snap.hops,
    blacklisted_count: snap.blacklist.length
  };
}
async function forwardWithUnlimitedGuard(env, protocol, payload, initialIDs, corsHeaders, fetchImpl, options) {
  const guard = getWorkerGuard();
  const nowFn = options?.nowFn ?? Date.now;
  const sleepFn = options?.sleepFn ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  const requestedModel = typeof payload["model"] === "string" ? payload["model"] : "beam-free";
  const clientWantsStream = boolAt(payload, "stream") === true;
  const requireMultimodal = hasMultimodalContent(payload);
  const rawCandidates = collectCandidates(env, requestedModel, requireMultimodal);
  const relayEndpoints = parseRelayEndpoints(env.UPSTREAM_RELAY);
  const relayMode = fetchImpl === void 0 && relayEndpoints.length > 0;
  const effectiveFetch = fetchImpl ?? (relayMode ? createRelayFetch(relayEndpoints, env.UPSTREAM_RELAY_TOKEN ?? "") : fetch);
  const initialNow = nowFn();
  let ready = rawCandidates.filter((c) => !workerBreaker.isCooling(candidateId(c), initialNow));
  if (ready.length === 0) {
    const earliest = workerBreaker.earliestCooldownMs(rawCandidates, candidateId, initialNow);
    if (earliest > MAX_BOUNDED_WAIT_MS) {
      const retryAfterSec = Math.max(1, Math.ceil(earliest / 1e3));
      const headers2 = new Headers({
        "Content-Type": "application/json",
        "Retry-After": String(retryAfterSec),
        "x-request-id": initialIDs.request,
        "x-opencode-edge": guard.current().edge,
        "x-opencode-hops": String(guard.snapshot().hops)
      });
      for (const [name, value] of Object.entries(corsHeaders)) headers2.set(name, value);
      return new Response(
        JSON.stringify({
          error: {
            message: "Upstream rate limit cooldown active. Retry later.",
            type: "rate_limit_error",
            param: null,
            code: "rate_limit_exceeded"
          }
        }),
        { status: 429, headers: headers2 }
      );
    }
    if (earliest > 0) {
      const waitMs = computeJitteredWaitMs(earliest);
      if (waitMs > 0) {
        await sleepFn(waitMs);
      }
    }
    const postWaitNow = nowFn();
    ready = rawCandidates.filter((c) => !workerBreaker.isCooling(candidateId(c), postWaitNow));
    if (ready.length === 0 && rawCandidates.length > 0) {
      const probe = workerBreaker.order(rawCandidates, candidateId, postWaitNow)[0];
      if (probe !== void 0) {
        ready = [probe];
      }
    }
  }
  const attemptList = ready.slice(0, MAX_HOP_TRIES);
  const maxHops = attemptList.length > 0 ? relayMode ? attemptList.length - 1 : MAX_HOP_TRIES - 1 : 0;
  const failedCandidates = /* @__PURE__ */ new Set();
  let nonQuotaRotations = 0;
  const guarded = await guard.executeWithGuard(async (lane, attempt) => {
    const activeIDs = attempt === 1 ? initialIDs : lane.ids;
    const candidate = attemptList.length > 0 ? attemptList[(attempt - 1) % attemptList.length] : void 0;
    if (candidate === void 0) {
      const empty = new Response(
        JSON.stringify({
          error: {
            message: "no upstream candidates available",
            type: "upstream_error",
            param: null,
            code: null
          }
        }),
        { status: 502, headers: { "Content-Type": "application/json" } }
      );
      return {
        status: 502,
        bodyPreview: "",
        value: { response: empty, ids: activeIDs, edge: lane.edge }
      };
    }
    const cid = candidateId(candidate);
    const { request, upstreamProtocol, alias } = prepareCandidateRequest(
      candidate,
      protocol,
      payload,
      activeIDs,
      clientWantsStream
    );
    const init = buildEdgeFetchInit(
      { method: "POST", headers: request.headers, body: request.body },
      lane.edge
    );
    const response2 = await effectiveFetch(request.url, init);
    if (response2.status >= 200 && response2.status < 300) {
      workerBreaker.recordSuccess(cid, response2.headers, nowFn());
      const normalized = await normalizeUnlimitedResponse(
        response2,
        upstreamProtocol,
        protocol,
        requestedModel,
        alias,
        clientWantsStream
      );
      return {
        status: normalized.status,
        bodyPreview: "",
        value: { response: normalized, ids: activeIDs, edge: lane.edge }
      };
    }
    const errorText = await response2.text();
    const isAnon = candidate.key === "public" || candidate.key === "public-token";
    const quotaHit = isQuotaWall(response2.status, errorText);
    const shouldCooldown = quotaHit || response2.status >= 500 || response2.status === 404 && candidate.modelOverride !== void 0 || isAnon && (response2.status === 401 || response2.status === 403);
    if (shouldCooldown && !failedCandidates.has(cid)) {
      failedCandidates.add(cid);
      workerBreaker.recordFailure(cid, response2.status, response2.headers, errorText, nowFn());
    }
    const rebuilt = new Response(errorText, {
      status: response2.status,
      headers: response2.headers
    });
    const rotateNonQuotaCandidate = !quotaHit && (shouldCooldown || response2.status === 404 || isAnon && response2.status === 400);
    let rotateNonQuota = false;
    if (rotateNonQuotaCandidate) {
      nonQuotaRotations += 1;
      rotateNonQuota = nonQuotaRotations < Math.max(1, attemptList.length);
    }
    const hop = quotaHit || rotateNonQuota;
    return {
      status: hop ? 429 : response2.status,
      bodyPreview: hop ? quotaHit ? errorText || "QuotaExceeded" : errorText : errorText,
      burnEdge: quotaHit,
      value: { response: rebuilt, ids: activeIDs, edge: lane.edge }
    };
  }, maxHops);
  const { response, ids, edge } = guarded.value;
  const headers = new Headers(response.headers);
  if (response.status === 429 && !headers.has("retry-after")) {
    const retryMs = workerBreaker.earliestCooldownMs(rawCandidates, candidateId, nowFn());
    if (retryMs > 0) {
      headers.set("retry-after", String(Math.max(1, Math.ceil(retryMs / 1e3))));
    }
  }
  headers.set("x-request-id", ids.request);
  headers.set("x-opencode-edge", edge);
  headers.set("x-opencode-hops", String(guard.snapshot().hops));
  for (const [name, value] of Object.entries(corsHeaders)) headers.set(name, value);
  return new Response(response.body, { status: response.status, headers });
}

// src/telemetry/metric-types.ts
var LATENCY_BOUNDS = [
  50,
  100,
  250,
  500,
  1e3,
  2500,
  5e3,
  1e4,
  3e4,
  6e4
];
var RECENT_REQUEST_CAPACITY = 1e4;
var RECENT_ATTEMPT_CAPACITY = 2e4;
var RECENT_OUTPUT_LIMIT = 500;
function emptyTokenCounts() {
  return {
    input_tokens: 0,
    output_tokens: 0,
    cached_tokens: 0,
    reasoning_tokens: 0,
    total_tokens: 0
  };
}
function emptyUsagePeriod() {
  return {
    requests: 0,
    reported: 0,
    coverage: 0,
    tokens: emptyTokenCounts(),
    models: {},
    tiers: {},
    sessions: {},
    server_keys: {}
  };
}
function emptyAttemptCounts() {
  return { total: 0, success: 0, failed: 0 };
}
function emptyAttemptAggregate() {
  return {
    ...emptyAttemptCounts(),
    success_rate: 0,
    tiers: {},
    channels: {},
    keys: {}
  };
}

// src/telemetry/metric-helpers.ts
function addTokens(target, usage) {
  if ("inputTokens" in usage) {
    target.input_tokens += usage.inputTokens;
    target.output_tokens += usage.outputTokens;
    target.cached_tokens += usage.cachedInputTokens;
    target.reasoning_tokens += usage.reasoningTokens;
    target.total_tokens += usage.totalTokens;
    return;
  }
  target.input_tokens += usage.input_tokens;
  target.output_tokens += usage.output_tokens;
  target.cached_tokens += usage.cached_tokens;
  target.reasoning_tokens += usage.reasoning_tokens;
  target.total_tokens += usage.total_tokens;
}
function mergeCounts(target, source) {
  for (const [key, value] of Object.entries(source)) {
    target[key] = (target[key] ?? 0) + value;
  }
}
function mergeTokenCounts(target, source) {
  for (const [key, value] of Object.entries(source)) {
    const entry = target[key] ?? (target[key] = emptyTokens());
    addTokens(entry, value);
  }
}
function mergeServerKeyUsage(target, source) {
  for (const [key, value] of Object.entries(source)) {
    const entry = target[key] ?? (target[key] = {
      requests: 0,
      token_counts: emptyTokens()
    });
    entry.requests += value.requests;
    addTokens(entry.token_counts, value.token_counts);
  }
}
function emptyTokens() {
  return {
    input_tokens: 0,
    output_tokens: 0,
    cached_tokens: 0,
    reasoning_tokens: 0,
    total_tokens: 0
  };
}
function histogramIndex(milliseconds) {
  for (let i = 0; i < LATENCY_BOUNDS.length; i += 1) {
    const bound = LATENCY_BOUNDS[i];
    if (bound !== void 0 && milliseconds <= bound) {
      return i;
    }
  }
  return LATENCY_BOUNDS.length;
}
function histogramPercentile(histogram, percentile) {
  let total = 0;
  for (const count of histogram) {
    total += count;
  }
  if (total === 0) {
    return 0;
  }
  const target = Math.ceil(total * percentile);
  let seen = 0;
  for (let i = 0; i < histogram.length; i += 1) {
    seen += histogram[i] ?? 0;
    if (seen >= target) {
      const bound = LATENCY_BOUNDS[i];
      return bound === void 0 ? (LATENCY_BOUNDS[LATENCY_BOUNDS.length - 1] ?? 0) + 1 : bound;
    }
  }
  return (LATENCY_BOUNDS[LATENCY_BOUNDS.length - 1] ?? 0) + 1;
}
function trim(buffer, capacity) {
  while (buffer.length > capacity) {
    buffer.shift();
  }
}
function minuteStamp() {
  return Math.floor(Date.now() / 6e4) * 6e4;
}
function minuteStampIndex(minute, count) {
  return Math.floor(minute / 6e4) % count;
}

// src/telemetry/metrics.ts
var BUCKET_COUNT = 60;
function emptyBucket(minute) {
  return {
    minute,
    total: 0,
    success: 0,
    errors: 0,
    duration: 0,
    histogram: new Array(LATENCY_BOUNDS.length + 1).fill(0),
    endpoints: {},
    models: {},
    tiers: {},
    statuses: {},
    usageRequests: 0,
    usage_reported: 0,
    tokens: emptyTokenCounts(),
    usageModels: {},
    usageTiers: {},
    usageSessions: {},
    usageKeys: {}
  };
}
function emptyAttemptBucket(minute) {
  return { minute, aggregate: emptyAttemptAggregate() };
}
var Metrics = class {
  started_at = Date.now();
  active = 0;
  active_streams = 0;
  total = 0;
  success = 0;
  errors = 0;
  buckets = [];
  attemptBuckets = [];
  lifetimeUsage = emptyUsagePeriod();
  attemptLifetime = emptyAttemptAggregate();
  recentRequests = [];
  recentAttempts = [];
  lifetimeModels = {};
  changeListeners = /* @__PURE__ */ new Set();
  // onChange registers a listener invoked whenever metrics change.
  onChange(listener) {
    this.changeListeners.add(listener);
    return () => {
      this.changeListeners.delete(listener);
    };
  }
  notifyChange() {
    for (const listener of this.changeListeners) {
      listener();
    }
  }
  get started() {
    if (this.started_at <= 0 || this.started_at < 16e11) {
      this.started_at = Date.now();
    }
    return this.started_at;
  }
  constructor() {
    for (let i = 0; i < BUCKET_COUNT; i++) {
      this.buckets.push(emptyBucket(0));
      this.attemptBuckets.push(emptyAttemptBucket(0));
    }
  }
  // enter counts a request that is in flight.
  enter() {
    this.active += 1;
  }
  // leave counts a request that finished.
  leave() {
    this.active -= 1;
  }
  // enterStream counts a stream that is in flight.
  enterStream() {
    this.active_streams += 1;
  }
  // leaveStream counts a stream that finished.
  leaveStream() {
    this.active_streams -= 1;
  }
  // record folds one finished request into the metrics.
  record(endpoint, status, duration_ms, meta) {
    const succeeded = requestSucceeded(status, meta);
    this.total += 1;
    if (succeeded) {
      this.success += 1;
    } else {
      this.errors += 1;
    }
    const minute = minuteStamp();
    const bucket = this.bucket(minute);
    bucket.total += 1;
    if (succeeded) {
      bucket.success += 1;
    } else {
      bucket.errors += 1;
    }
    const ms = Math.max(Math.trunc(duration_ms), 0);
    bucket.duration += ms;
    const index = histogramIndex(ms);
    bucket.histogram[index] = (bucket.histogram[index] ?? 0) + 1;
    bucket.endpoints[endpoint] = (bucket.endpoints[endpoint] ?? 0) + 1;
    const statusKey = String(status);
    bucket.statuses[statusKey] = (bucket.statuses[statusKey] ?? 0) + 1;
    if (meta === void 0) {
      this.notifyChange();
      return;
    }
    this.recentRequests.push({
      time: (/* @__PURE__ */ new Date()).toISOString(),
      request_id: meta.request,
      session: meta.session,
      server_key_id: meta.serverKeyId,
      model: meta.model,
      tier: meta.tier,
      key_id: meta.keyId,
      channel: meta.channel,
      anonymous: meta.anonymous,
      proxy_node: meta.proxy,
      attempts: meta.attempts,
      status,
      duration_ms,
      success: succeeded,
      outcome: meta.outcome
    });
    trim(this.recentRequests, RECENT_REQUEST_CAPACITY);
    this.recordUsage(bucket, meta);
    this.notifyChange();
  }
  // recordUsage folds a request's usage into the bucket and the lifetime.
  recordUsage(bucket, meta) {
    if (meta.model !== "") {
      bucket.models[meta.model] = (bucket.models[meta.model] ?? 0) + 1;
      this.lifetimeModels[meta.model] = (this.lifetimeModels[meta.model] ?? 0) + 1;
    }
    if (meta.tier === "") {
      return;
    }
    bucket.tiers[meta.tier] = (bucket.tiers[meta.tier] ?? 0) + 1;
    bucket.usageRequests += 1;
    this.lifetimeUsage.requests += 1;
    if (meta.usageReported) {
      bucket.usage_reported += 1;
      this.lifetimeUsage.reported += 1;
    }
    if (meta.usage === void 0) {
      return;
    }
    addTokens(bucket.tokens, meta.usage);
    addTokens(this.lifetimeUsage.tokens, meta.usage);
    addTokens(
      bucket.usageModels[meta.model] ?? (bucket.usageModels[meta.model] = emptyTokenCounts()),
      meta.usage
    );
    addTokens(
      bucket.usageTiers[meta.tier] ?? (bucket.usageTiers[meta.tier] = emptyTokenCounts()),
      meta.usage
    );
    if (meta.session !== "") {
      addTokens(
        bucket.usageSessions[meta.session] ?? (bucket.usageSessions[meta.session] = emptyTokenCounts()),
        meta.usage
      );
    }
    const keyID = meta.serverKeyId;
    if (keyID === "") {
      return;
    }
    const usage = bucket.usageKeys[keyID] ?? (bucket.usageKeys[keyID] = {
      requests: 0,
      token_counts: emptyTokenCounts()
    });
    usage.requests += 1;
    addTokens(usage.token_counts, meta.usage);
    const lifetime = this.lifetimeUsage.server_keys[keyID] ?? (this.lifetimeUsage.server_keys[keyID] = {
      requests: 0,
      token_counts: emptyTokenCounts()
    });
    lifetime.requests += 1;
    addTokens(lifetime.token_counts, meta.usage);
  }
  // recordAttempt folds one upstream attempt into the metrics.
  recordAttempt(attempt) {
    const minute = minuteStamp();
    const bucket = this.attemptBucket(minute);
    const aggregate = bucket.aggregate;
    aggregate.total += 1;
    if (attempt.success) {
      aggregate.success += 1;
    } else {
      aggregate.failed += 1;
    }
    countAttempt(aggregate.tiers, attempt.tier || "unknown", attempt.success);
    countAttempt(
      aggregate.channels,
      attempt.channel || "unknown",
      attempt.success
    );
    countAttempt(aggregate.keys, attempt.key_id || "unknown", attempt.success);
    aggregate.success_rate = aggregate.total > 0 ? aggregate.success / aggregate.total : 0;
    this.attemptLifetime.total += 1;
    if (attempt.success) {
      this.attemptLifetime.success += 1;
    } else {
      this.attemptLifetime.failed += 1;
    }
    this.attemptLifetime.success_rate = this.attemptLifetime.total > 0 ? this.attemptLifetime.success / this.attemptLifetime.total : 0;
    this.recentAttempts.push(attempt);
    trim(this.recentAttempts, RECENT_ATTEMPT_CAPACITY);
    this.notifyChange();
  }
  // serverKeyUsage returns the lifetime and the last-hour usage of the local
  // server keys.
  serverKeyUsage() {
    const window = {};
    for (const bucket of this.buckets) {
      if (bucket.minute === 0) {
        continue;
      }
      mergeServerKeyUsage(window, bucket.usageKeys);
    }
    return {
      lifetime: this.lifetimeUsage.server_keys,
      last_hour: window
    };
  }
  // snapshot returns the whole metrics state.
  snapshot() {
    const now = Date.now();
    const series = [];
    const endpoints = {};
    const models = {};
    const tiers = {};
    const statuses = {};
    const windowUsage = emptyUsagePeriod();
    let total = 0;
    let success = 0;
    let errors = 0;
    let duration = 0;
    const histogram = new Array(LATENCY_BOUNDS.length + 1).fill(0);
    for (let offset = BUCKET_COUNT - 1; offset >= 0; offset -= 1) {
      const minute = minuteStamp() - offset * 6e4;
      const bucket = this.bucketFor(minute);
      series.unshift({
        minute: new Date(minute).toISOString(),
        total: bucket.total,
        success: bucket.success,
        errors: bucket.errors,
        input_tokens: bucket.tokens.input_tokens,
        output_tokens: bucket.tokens.output_tokens,
        cached_tokens: bucket.tokens.cached_tokens,
        reasoning_tokens: bucket.tokens.reasoning_tokens,
        total_tokens: bucket.tokens.total_tokens,
        usage_reported: bucket.usage_reported
      });
      total += bucket.total;
      success += bucket.success;
      errors += bucket.errors;
      duration += bucket.duration;
      for (let i = 0; i < histogram.length; i += 1) {
        histogram[i] = (histogram[i] ?? 0) + (bucket.histogram[i] ?? 0);
      }
      mergeCounts(endpoints, bucket.endpoints);
      mergeCounts(models, bucket.models);
      mergeCounts(tiers, bucket.tiers);
      mergeCounts(statuses, bucket.statuses);
      windowUsage.requests += bucket.usageRequests;
      windowUsage.reported += bucket.usage_reported;
      addTokens(windowUsage.tokens, bucket.tokens);
      mergeTokenCounts(windowUsage.models, bucket.usageModels);
      mergeTokenCounts(windowUsage.tiers, bucket.usageTiers);
      mergeTokenCounts(windowUsage.sessions, bucket.usageSessions);
      mergeServerKeyUsage(windowUsage.server_keys, bucket.usageKeys);
    }
    windowUsage.coverage = windowUsage.requests > 0 ? windowUsage.reported / windowUsage.requests : 0;
    const cutoff = now - 60 * 60 * 1e3;
    const requests = this.recentRequests.filter(
      (entry) => Date.parse(entry.time) >= cutoff
    );
    const attempts = this.recentAttempts.filter(
      (entry) => Date.parse(entry.time) >= cutoff
    );
    const effectiveRequests = requests.length > 0 ? requests.slice(-RECENT_OUTPUT_LIMIT) : this.recentRequests.slice(-RECENT_OUTPUT_LIMIT);
    const effectiveAttempts = attempts.length > 0 ? attempts.slice(-RECENT_OUTPUT_LIMIT) : this.recentAttempts.slice(-RECENT_OUTPUT_LIMIT);
    if (Object.keys(models).length === 0 && Object.keys(this.lifetimeModels).length > 0) {
      Object.assign(models, this.lifetimeModels);
    }
    const usage = {
      lifetime: this.lifetimeUsage,
      last_hour: windowUsage
    };
    const upstream = {
      lifetime: this.attemptLifetime,
      last_hour: this.attemptAggregate(),
      requests: effectiveRequests,
      recent: effectiveAttempts
    };
    return {
      started_at: new Date(this.started).toISOString(),
      uptime_seconds: Math.trunc((now - this.started) / 1e3),
      active_requests: this.active,
      active_streams: this.active_streams,
      lifetime: this.lifetimeSummary(),
      last_hour: {
        total,
        success,
        errors,
        success_rate: total > 0 ? success / total : 0,
        average_ms: total > 0 ? duration / total : 0,
        p50_ms: histogramPercentile(histogram, 0.5),
        p95_ms: histogramPercentile(histogram, 0.95),
        p99_ms: histogramPercentile(histogram, 0.99)
      },
      series,
      endpoints,
      models,
      tiers,
      statuses,
      usage,
      upstream
    };
  }
  // lifetimeSummary returns the lifetime counters. It carries no latency
  // fields, because the lifetime has no single latency distribution.
  lifetimeSummary() {
    return {
      total: this.total,
      success: this.success,
      errors: this.errors,
      success_rate: this.total > 0 ? this.success / this.total : 0,
      average_ms: 0,
      p50_ms: 0,
      p95_ms: 0,
      p99_ms: 0
    };
  }
  // attemptAggregate returns the upstream attempts of the last hour.
  attemptAggregate() {
    const aggregate = emptyAttemptAggregate();
    const cutoff = minuteStamp() - (BUCKET_COUNT - 1) * 6e4;
    for (const bucket of this.attemptBuckets) {
      if (bucket.minute < cutoff || bucket.minute === 0) {
        continue;
      }
      const source = bucket.aggregate;
      aggregate.total += source.total;
      aggregate.success += source.success;
      aggregate.failed += source.failed;
      mergeAttemptCounts(aggregate.tiers, source.tiers);
      mergeAttemptCounts(aggregate.channels, source.channels);
      mergeAttemptCounts(aggregate.keys, source.keys);
    }
    aggregate.success_rate = aggregate.total > 0 ? aggregate.success / aggregate.total : 0;
    return aggregate;
  }
  // bucket returns the bucket of a minute, resetting it when the minute
  // changed.
  bucket(minute) {
    const index = minuteStampIndex(minute, BUCKET_COUNT);
    const bucket = this.buckets[index];
    if (bucket === void 0) {
      throw new Error("metrics bucket index out of range");
    }
    if (bucket.minute !== minute) {
      this.buckets[index] = emptyBucket(minute);
      return this.buckets[index];
    }
    return bucket;
  }
  // bucketFor returns the bucket of a minute without creating it.
  bucketFor(minute) {
    const index = minuteStampIndex(minute, BUCKET_COUNT);
    const bucket = this.buckets[index];
    if (bucket === void 0 || bucket.minute !== minute) {
      return emptyBucket(minute);
    }
    return bucket;
  }
  // attemptBucket returns the attempt bucket of a minute.
  attemptBucket(minute) {
    const index = minuteStampIndex(minute, BUCKET_COUNT);
    const bucket = this.attemptBuckets[index];
    if (bucket === void 0) {
      throw new Error("metrics attempt bucket index out of range");
    }
    if (bucket.minute !== minute) {
      this.attemptBuckets[index] = emptyAttemptBucket(minute);
      return this.attemptBuckets[index];
    }
    return bucket;
  }
  // exportState serializes metrics counters and history for persistence.
  exportState() {
    const activeBuckets = this.buckets.filter((b) => b.minute > 0 && b.total > 0).map((b) => JSON.parse(JSON.stringify(b)));
    const activeAttemptBuckets = this.attemptBuckets.filter((b) => b.minute > 0 && b.aggregate.total > 0).map((b) => JSON.parse(JSON.stringify(b)));
    return {
      started_at: this.started,
      total: this.total,
      success: this.success,
      errors: this.errors,
      lifetimeModels: { ...this.lifetimeModels },
      lifetimeUsage: JSON.parse(
        JSON.stringify(this.lifetimeUsage)
      ),
      attemptLifetime: JSON.parse(
        JSON.stringify(this.attemptLifetime)
      ),
      recentRequests: [...this.recentRequests],
      recentAttempts: [...this.recentAttempts],
      buckets: activeBuckets,
      attemptBuckets: activeAttemptBuckets
    };
  }
  // restoreState rehydrates metrics counters and history.
  restoreState(state) {
    if (!state || typeof state !== "object") {
      return;
    }
    if (typeof state.started_at === "number" && Number.isFinite(state.started_at) && state.started_at >= 16e11) {
      this.started_at = Math.trunc(state.started_at);
    }
    if (typeof state.total === "number" && Number.isFinite(state.total)) {
      this.total = Math.max(0, Math.trunc(state.total));
    }
    if (typeof state.success === "number" && Number.isFinite(state.success)) {
      this.success = Math.max(0, Math.trunc(state.success));
    }
    if (typeof state.errors === "number" && Number.isFinite(state.errors)) {
      this.errors = Math.max(0, Math.trunc(state.errors));
    }
    if (state.lifetimeModels && typeof state.lifetimeModels === "object") {
      for (const k of Object.keys(this.lifetimeModels)) {
        delete this.lifetimeModels[k];
      }
      for (const [model, count] of Object.entries(state.lifetimeModels)) {
        if (model !== "__proto__" && model !== "constructor" && model !== "prototype" && typeof count === "number" && Number.isFinite(count) && count > 0) {
          this.lifetimeModels[model] = Math.trunc(count);
        }
      }
    }
    if (state.lifetimeUsage && typeof state.lifetimeUsage === "object") {
      Object.assign(this.lifetimeUsage, state.lifetimeUsage);
    }
    if (state.attemptLifetime && typeof state.attemptLifetime === "object") {
      Object.assign(this.attemptLifetime, state.attemptLifetime);
    }
    if (Array.isArray(state.recentRequests)) {
      this.recentRequests.length = 0;
      this.recentRequests.push(
        ...state.recentRequests.slice(-RECENT_REQUEST_CAPACITY)
      );
      if (Object.keys(this.lifetimeModels).length === 0) {
        for (const req of this.recentRequests) {
          if (req.model) {
            this.lifetimeModels[req.model] = (this.lifetimeModels[req.model] ?? 0) + 1;
          }
        }
      }
    }
    if (Array.isArray(state.recentAttempts)) {
      this.recentAttempts.length = 0;
      this.recentAttempts.push(
        ...state.recentAttempts.slice(-RECENT_ATTEMPT_CAPACITY)
      );
    }
    const cutoff = minuteStamp() - (BUCKET_COUNT - 1) * 6e4;
    for (let i = 0; i < BUCKET_COUNT; i += 1) {
      this.buckets[i] = emptyBucket(0);
      this.attemptBuckets[i] = emptyAttemptBucket(0);
    }
    if (Array.isArray(state.buckets)) {
      for (const b of state.buckets) {
        if (b && typeof b.minute === "number" && Number.isFinite(b.minute) && b.minute >= cutoff) {
          const idx = minuteStampIndex(b.minute, BUCKET_COUNT);
          this.buckets[idx] = { ...emptyBucket(b.minute), ...b };
        }
      }
    }
    if (Array.isArray(state.attemptBuckets)) {
      for (const b of state.attemptBuckets) {
        if (b && typeof b.minute === "number" && Number.isFinite(b.minute) && b.minute >= cutoff) {
          const idx = minuteStampIndex(b.minute, BUCKET_COUNT);
          this.attemptBuckets[idx] = { ...emptyAttemptBucket(b.minute), ...b };
        }
      }
    }
  }
};
function countAttempt(counts, key, success) {
  const entry = counts[key] ?? (counts[key] = emptyAttemptCounts());
  entry.total += 1;
  if (success) {
    entry.success += 1;
  } else {
    entry.failed += 1;
  }
}
function mergeAttemptCounts(target, source) {
  for (const [key, value] of Object.entries(source)) {
    const entry = target[key] ?? (target[key] = emptyAttemptCounts());
    entry.total += value.total;
    entry.success += value.success;
    entry.failed += value.failed;
  }
}
function requestSucceeded(status, meta) {
  return status >= 200 && status < 400 && meta !== void 0 && (meta.outcome === "" || meta.outcome === "success");
}

// src/worker/session-crypto.ts
function isSecureRequest(request) {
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
function buildCookie(name, value, maxAgeSeconds, secure) {
  const parts = [
    `${name}=${value}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`
  ];
  if (secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}
function hmacSha256(keyStr, message) {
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
    oKeyPad[i] = (k[i] ?? 0) ^ 92;
    iKeyPad[i] = (k[i] ?? 0) ^ 54;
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
function randomToken(len = 24) {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let hex = "";
  for (const b of bytes) {
    hex += b.toString(16).padStart(2, "0");
  }
  return hex;
}
function constantTimeStringEquals(a, b) {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
function parseCookies(cookieHeader) {
  const cookies = {};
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
function signPayload(payload, secret) {
  const payloadStr = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(payloadStr);
  let dataHex = "";
  for (const b of bytes) {
    dataHex += b.toString(16).padStart(2, "0");
  }
  const sig = hmacSha256(secret, dataHex);
  return `${dataHex}.${sig}`;
}
function verifyPayload(token, secret) {
  if (!secret) return void 0;
  const dot = token.indexOf(".");
  if (dot === -1) return void 0;
  const dataHex = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!dataHex || !sig) return void 0;
  const expectedSig = hmacSha256(secret, dataHex);
  if (!constantTimeStringEquals(sig, expectedSig)) return void 0;
  try {
    const bytes = new Uint8Array(dataHex.length / 2);
    for (let i = 0; i < dataHex.length; i += 2) {
      bytes[i / 2] = parseInt(dataHex.slice(i, i + 2), 16);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : void 0;
  } catch {
    return void 0;
  }
}

// src/worker/session.ts
var SESSION_COOKIE = "opencode_admin_session";
var CRED_COOKIE = "opencode_admin_cred";
var SESSION_TTL_MS = 8 * 60 * 60 * 1e3;
var SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;
var sessions = /* @__PURE__ */ new Map();
var dynamicUsername;
var dynamicPassword;
var dynamicPasswordHash;
var dynamicCredVersion = "v1";
var dynamicSecret;
var dynamicPassSalt;
function getExpectedUser(env) {
  return dynamicUsername ?? env?.ADMIN_USERNAME ?? "admin";
}
function getExpectedPass(env) {
  return dynamicPassword ?? env?.ADMIN_PASSWORD ?? env?.WEBUI_PASSWORD ?? "";
}
function getDynamicPasswordHash() {
  return dynamicPasswordHash;
}
function getDynamicPassSalt() {
  return dynamicPassSalt;
}
function setDynamicPassSalt(salt) {
  dynamicPassSalt = salt && salt !== "" ? salt : void 0;
}
function getDynamicSessionSecret() {
  return dynamicSecret;
}
function setDynamicSessionSecret(secret) {
  dynamicSecret = secret && secret !== "" ? secret : void 0;
}
function setDynamicCredentials(username, password, passHash, credVersion) {
  if (username !== void 0) {
    dynamicUsername = username.trim() !== "" ? username.trim() : void 0;
  }
  if (password !== void 0) {
    dynamicPassword = password !== "" ? password : void 0;
  }
  if (passHash !== void 0) {
    dynamicPasswordHash = passHash !== "" ? passHash : void 0;
  }
  if (credVersion !== void 0 && credVersion !== "") {
    dynamicCredVersion = credVersion;
  }
  if (!dynamicUsername && !dynamicPassword && !dynamicPasswordHash) {
    dynamicSecret = void 0;
    dynamicPassSalt = void 0;
    dynamicCredVersion = "v1";
  }
}
function isPasswordConfigured(env, request) {
  if (Boolean(env?.ADMIN_PASSWORD || env?.WEBUI_PASSWORD)) return true;
  if (Boolean(dynamicPassword || dynamicPasswordHash)) return true;
  if (request && getSavedCredFromRequest(request, env)) return true;
  return false;
}
function getSessionSecret(env) {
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
function createSignedSessionToken(username, csrf, expires, secret) {
  return signPayload({ u: username, c: csrf, e: expires }, secret);
}
function parseSignedToken(token, secret) {
  const parsed = verifyPayload(token, secret);
  if (!parsed) return void 0;
  const u = parsed["u"];
  const c = parsed["c"];
  const e = parsed["e"];
  if (typeof u !== "string" || typeof c !== "string" || typeof e !== "number") {
    return void 0;
  }
  if (Date.now() > e) {
    return void 0;
  }
  return { username: u, csrf: c, expires: e };
}
function createSignedCredentialToken(username, passHash, secret, version = "v1") {
  return signPayload({ u: username, p: passHash, v: version }, secret);
}
function parseSignedCredentialToken(token, secret) {
  const parsed = verifyPayload(token, secret);
  if (!parsed) return void 0;
  const u = parsed["u"];
  const p = parsed["p"];
  const v = parsed["v"];
  if (typeof u === "string" && typeof p === "string") {
    return { username: u, passHash: p, version: typeof v === "string" && v ? v : "v1" };
  }
  return void 0;
}
function getSavedCredFromRequest(request, env) {
  const secret = env?.SESSION_SECRET;
  if (!secret) return void 0;
  const cookieHeader = request.headers.get("cookie");
  const cookies = parseCookies(cookieHeader);
  const credToken = cookies[CRED_COOKIE];
  if (!credToken) return void 0;
  const cred = parseSignedCredentialToken(credToken, secret);
  if (cred) {
    if (!dynamicUsername) dynamicUsername = cred.username;
    if (!dynamicPasswordHash) dynamicPasswordHash = cred.passHash;
    if (dynamicCredVersion === "v1" && cred.version) dynamicCredVersion = cred.version;
    return cred;
  }
  return void 0;
}
function getValidSession(request, env) {
  if (!env?.ADMIN_PASSWORD && !env?.WEBUI_PASSWORD && !dynamicPassword && !dynamicPasswordHash) {
    getSavedCredFromRequest(request, env);
  }
  const cookieHeader = request.headers.get("cookie");
  const cookies = parseCookies(cookieHeader);
  const token = cookies[SESSION_COOKIE] ?? request.headers.get("x-admin-token") ?? request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) {
    return void 0;
  }
  const cached = sessions.get(token);
  if (cached) {
    if (Date.now() > cached.expires) {
      sessions.delete(token);
      return void 0;
    }
    return cached;
  }
  const secret = getSessionSecret(env);
  const parsed = parseSignedToken(token, secret);
  if (parsed) {
    sessions.set(token, parsed);
    return parsed;
  }
  return void 0;
}

// src/worker/admin-logs.ts
var nextLogSeq = 1;
var workerLogs = [
  {
    sequence: 1,
    time: (/* @__PURE__ */ new Date()).toISOString(),
    level: "info",
    component: "worker",
    message: "Cloudflare Worker runtime initialized and ready"
  }
];
function addWorkerLog(level, message, component = "worker") {
  nextLogSeq += 1;
  workerLogs.unshift({
    sequence: nextLogSeq,
    time: (/* @__PURE__ */ new Date()).toISOString(),
    level,
    component,
    message
  });
  if (workerLogs.length > 500) {
    workerLogs.pop();
  }
}
function exportWorkerLogsState() {
  return {
    next: nextLogSeq,
    buffer: [...workerLogs]
  };
}
function restoreWorkerLogsState(state) {
  if (!state || typeof state !== "object") {
    return;
  }
  if (typeof state.next === "number" && Number.isFinite(state.next) && state.next >= 0) {
    nextLogSeq = Math.trunc(state.next);
  }
  if (Array.isArray(state.buffer)) {
    workerLogs.length = 0;
    workerLogs.push(...state.buffer.slice(0, 500));
  }
}
function handleAdminLogs(corsHeaders, after = 0) {
  const events = after > 0 ? workerLogs.filter((e) => e.sequence > after) : workerLogs;
  return new Response(
    JSON.stringify({ events, gap: false }) + "\n",
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        ...corsHeaders
      }
    }
  );
}
function handleAdminLogStream(corsHeaders, after = 0) {
  const events = after > 0 ? workerLogs.filter((e) => e.sequence > after) : workerLogs;
  const body = events.slice().reverse().map((e) => `id: ${e.sequence}
event: log
data: ${JSON.stringify(e)}

`).join("");
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
      ...corsHeaders
    }
  });
}

// src/worker/state-store.ts
var KV_STATE_KEY = "opencode2api:state:v1";
var KV_AUTH_KEY = "opencode2api:auth:v1";
var CACHE_STATE_URL = "https://opencode2api.internal/__state/v1.json";
var isolateLoaded = false;
var lastSyncAt = 0;
var loadingPromise;
var savingPromise;
var pendingSave = false;
function getKV(env) {
  return env?.STATE_KV ?? env?.OPENCODE_STATE;
}
async function loadWorkerAuth(env) {
  const kv = getKV(env);
  if (!kv) return null;
  try {
    const raw = await kv.get(KV_AUTH_KEY, "json");
    if (raw && typeof raw.username === "string" && typeof raw.passHash === "string" && typeof raw.sessionSecret === "string") {
      return {
        username: raw.username,
        passHash: raw.passHash,
        credVersion: typeof raw.credVersion === "string" ? raw.credVersion : "v1",
        sessionSecret: raw.sessionSecret
      };
    }
  } catch {
  }
  return null;
}
async function saveWorkerAuth(env, auth) {
  const kv = getKV(env);
  if (!kv) return;
  try {
    await kv.put(KV_AUTH_KEY, JSON.stringify(auth));
  } catch {
  }
}
function getDefaultCache() {
  const cachesObj = globalThis.caches;
  return cachesObj?.default;
}
function applyPersistedState(parsed) {
  if (!parsed || typeof parsed !== "object") {
    return;
  }
  if (parsed.metrics && typeof parsed.metrics === "object") {
    getWorkerMetrics().restoreState(parsed.metrics);
  }
  if (parsed.logs && typeof parsed.logs === "object") {
    restoreWorkerLogsState(parsed.logs);
  }
}
async function ensureWorkerStateLoaded(env, forceRefresh = false) {
  const kv = getKV(env);
  const now = Date.now();
  if (isolateLoaded && (!forceRefresh || !kv || now - lastSyncAt < 2e3)) {
    return;
  }
  if (loadingPromise) {
    await loadingPromise;
    return;
  }
  loadingPromise = (async () => {
    try {
      let loaded = null;
      if (kv) {
        try {
          loaded = await kv.get(KV_STATE_KEY, "json");
        } catch {
          loaded = null;
        }
      } else {
        const cache = getDefaultCache();
        if (cache) {
          try {
            const match = await cache.match(CACHE_STATE_URL);
            if (match) {
              loaded = await match.json();
            }
          } catch {
            loaded = null;
          }
        }
      }
      if (loaded) {
        const currentTotal = getWorkerMetrics().snapshot().lifetime.total;
        const loadedTotal = typeof loaded.metrics?.total === "number" ? loaded.metrics.total : 0;
        if (!isolateLoaded || loadedTotal >= currentTotal) {
          applyPersistedState(loaded);
        }
      }
      isolateLoaded = true;
      lastSyncAt = Date.now();
    } finally {
      loadingPromise = void 0;
    }
  })();
  await loadingPromise;
}
async function saveWorkerState(env) {
  if (savingPromise) {
    pendingSave = true;
    await savingPromise;
    if (!pendingSave) {
      return;
    }
  }
  savingPromise = (async () => {
    do {
      pendingSave = false;
      const state = {
        version: 1,
        saved_at: (/* @__PURE__ */ new Date()).toISOString(),
        metrics: getWorkerMetrics().exportState(),
        logs: exportWorkerLogsState()
      };
      const serialized = JSON.stringify(state);
      const kv = getKV(env);
      if (kv) {
        try {
          await kv.put(KV_STATE_KEY, serialized);
        } catch {
        }
      }
      const cache = getDefaultCache();
      if (cache) {
        try {
          await cache.put(
            CACHE_STATE_URL,
            new Response(serialized, {
              headers: {
                "Content-Type": "application/json",
                "Cache-Control": "max-age=2592000"
              }
            })
          );
        } catch {
        }
      }
      lastSyncAt = Date.now();
    } while (pendingSave);
  })();
  try {
    await savingPromise;
  } finally {
    savingPromise = void 0;
  }
}
function scheduleWorkerStateSave(env, ctx) {
  const task = saveWorkerState(env).catch(() => void 0);
  if (ctx && typeof ctx.waitUntil === "function") {
    ctx.waitUntil(task);
  }
}

// src/worker/admin-account.ts
async function handleAdminAccount(request, env, corsHeaders) {
  const session = getValidSession(request, env);
  if (!session) {
    return new Response(
      JSON.stringify({ error: { message: "Session invalid or expired" } }) + "\n",
      {
        status: 401,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      }
    );
  }
  let body = {};
  try {
    body = await request.json();
  } catch {
    return new Response(
      JSON.stringify({
        error: { code: "invalid_request", message: "request body must be a JSON object" }
      }) + "\n",
      {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      }
    );
  }
  const currentPass = typeof body.current_password === "string" ? body.current_password : "";
  const expectedPass = getExpectedPass(env);
  const dynHash = getDynamicPasswordHash();
  const baseSecret = env?.SESSION_SECRET || getDynamicPassSalt() || getDynamicSessionSecret() || "";
  let passOk = false;
  if (dynHash) {
    passOk = constantTimeStringEquals(hmacSha256(baseSecret, currentPass), dynHash);
  } else if (expectedPass) {
    passOk = constantTimeStringEquals(currentPass, expectedPass);
  }
  if (!passOk) {
    return new Response(
      JSON.stringify({
        error: { code: "verification_failed", message: "current password is incorrect" }
      }) + "\n",
      {
        status: 403,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      }
    );
  }
  const usernameInput = typeof body.username === "string" ? body.username.trim() : "";
  const newPassword = typeof body.new_password === "string" ? body.new_password : "";
  const effectiveUsername = usernameInput !== "" ? usernameInput : getExpectedUser(env);
  const nextSecret = baseSecret || randomToken(16);
  if (!getDynamicSessionSecret()) setDynamicSessionSecret(nextSecret);
  const nextHash = newPassword !== "" ? hmacSha256(nextSecret, newPassword) : dynHash;
  const nextVer = randomToken(8);
  setDynamicCredentials(
    usernameInput !== "" ? usernameInput : void 0,
    newPassword !== "" ? newPassword : void 0,
    nextHash,
    nextVer
  );
  if (nextHash) {
    await saveWorkerAuth(env, {
      username: effectiveUsername,
      passHash: nextHash,
      credVersion: nextVer,
      sessionSecret: nextSecret
    });
  }
  sessions.clear();
  const expires = Date.now() + SESSION_TTL_MS;
  const csrf = randomToken(16);
  const secret = getSessionSecret(env);
  const token = createSignedSessionToken(effectiveUsername, csrf, expires, secret);
  sessions.set(token, {
    username: effectiveUsername,
    csrf,
    expires
  });
  const secure = isSecureRequest(request);
  const headers = new Headers(corsHeaders);
  headers.append(
    "Set-Cookie",
    buildCookie(SESSION_COOKIE, token, SESSION_MAX_AGE_SECONDS, secure)
  );
  if (nextHash && baseSecret && !env?.ADMIN_PASSWORD && !env?.WEBUI_PASSWORD) {
    const credToken = createSignedCredentialToken(effectiveUsername, nextHash, baseSecret, nextVer);
    headers.append(
      "Set-Cookie",
      buildCookie(CRED_COOKIE, credToken, 31536e3, secure)
    );
  }
  headers.set("Content-Type", "application/json");
  return new Response(
    JSON.stringify({
      updated: true,
      username: effectiveUsername,
      csrf_token: csrf,
      expires_in: 86400
    }) + "\n",
    { status: 200, headers }
  );
}

// src/proxy/model-metadata.ts
function normalizeModalities(value, preserveNonText = false) {
  if (!Array.isArray(value)) {
    return ["text"];
  }
  const seen = /* @__PURE__ */ new Set();
  const result = [];
  for (const item of value) {
    if (typeof item !== "string") {
      continue;
    }
    const lower = item.trim().toLowerCase();
    if (lower === "") {
      continue;
    }
    let canonical = lower;
    if (lower.startsWith("image/") || lower === "vision" || lower === "image" || lower === "images") {
      canonical = "image";
    } else if (lower.startsWith("audio/") || lower === "audio") {
      canonical = "audio";
    } else if (lower.startsWith("video/") || lower === "video") {
      canonical = "video";
    } else if (lower === "application/pdf" || lower === "pdf") {
      canonical = "pdf";
    } else if (lower === "text" || lower === "txt") {
      canonical = "text";
    } else if (lower === "file" || lower === "document") {
      canonical = "file";
    }
    if (!seen.has(canonical)) {
      seen.add(canonical);
      result.push(canonical);
    }
  }
  if (result.length === 0) {
    return ["text"];
  }
  if (!preserveNonText && !seen.has("text")) {
    result.unshift("text");
  }
  return result;
}
function parseMetadata(model) {
  const limit = model["limit"];
  const modalities = model["modalities"];
  const architecture = model["architecture"];
  const topProvider = model["top_provider"];
  const capabilities = model["capabilities"];
  const supportedParams = Array.isArray(model["supported_parameters"]) ? model["supported_parameters"] : [];
  const parsed = {
    contextWindow: 0,
    maxInput: 0,
    maxOutput: 0,
    reasoning: false,
    toolCall: false,
    structuredOutput: false,
    inputModalities: ["text"],
    outputModalities: ["text"]
  };
  if (isPlainObject(limit)) {
    parsed.contextWindow = intOrZero(limit["context"]);
    parsed.maxInput = intOrZero(limit["input"]);
    parsed.maxOutput = intOrZero(limit["output"]);
  }
  if (parsed.contextWindow === 0) {
    parsed.contextWindow = intOrZero(model["context_length"]) || intOrZero(model["context_window"]) || (isPlainObject(topProvider) ? intOrZero(topProvider["context_length"]) : 0);
  }
  if (parsed.maxOutput === 0) {
    parsed.maxOutput = intOrZero(model["max_output"]) || intOrZero(model["max_completion_tokens"]) || (isPlainObject(topProvider) ? intOrZero(topProvider["max_completion_tokens"]) : 0);
  }
  if (parsed.maxInput === 0 && parsed.contextWindow > 0 && parsed.maxOutput > 0) {
    parsed.maxInput = Math.max(0, parsed.contextWindow - parsed.maxOutput);
  }
  if (isPlainObject(modalities)) {
    parsed.inputModalities = normalizeModalities(modalities["input"]);
    parsed.outputModalities = normalizeModalities(modalities["output"], true);
  } else if (isPlainObject(architecture)) {
    parsed.inputModalities = normalizeModalities(architecture["input_modalities"]);
    parsed.outputModalities = normalizeModalities(architecture["output_modalities"], true);
  } else if (Array.isArray(model["input_modalities"])) {
    parsed.inputModalities = normalizeModalities(model["input_modalities"]);
  } else if (isPlainObject(capabilities) && isPlainObject(capabilities["input"])) {
    const capInput = Object.entries(capabilities["input"]).filter(([, supported]) => supported === true).map(([name]) => name);
    if (capInput.length > 0) {
      parsed.inputModalities = normalizeModalities(capInput);
    }
  }
  const hasToolParam = supportedParams.some((p) => p === "tools" || p === "tool_choice");
  const hasReasoningParam = supportedParams.some((p) => p === "reasoning" || p === "include_reasoning");
  const hasStructuredParam = supportedParams.some((p) => p === "structured_outputs" || p === "response_format");
  const toolsSupported = isPlainObject(capabilities) && isPlainObject(capabilities["tools"]) && capabilities["tools"]["supported"] === true;
  const reasoningObj = isPlainObject(capabilities) && isPlainObject(capabilities["reasoning"]) ? capabilities["reasoning"] : void 0;
  const reasoningSupported = reasoningObj?.["supported"] === true;
  const structuredSupported = isPlainObject(capabilities) && capabilities["structured_output"] === true;
  parsed.toolCall = model["tool_call"] === true || toolsSupported || hasToolParam;
  parsed.reasoning = model["reasoning"] === true || reasoningSupported || hasReasoningParam;
  parsed.structuredOutput = model["structured_output"] === true || structuredSupported || hasStructuredParam;
  if (isPlainObject(capabilities)) {
    parsed.capabilities = { ...capabilities };
    if (typeof capabilities["temperature"] === "boolean") {
      parsed.temperature = capabilities["temperature"];
    }
    if (typeof capabilities["attachment"] === "boolean") {
      parsed.attachment = capabilities["attachment"];
    }
  }
  if (parsed.temperature === void 0 && typeof model["temperature"] === "boolean") {
    parsed.temperature = model["temperature"];
  }
  if (parsed.attachment === void 0 && typeof model["attachment"] === "boolean") {
    parsed.attachment = model["attachment"];
  }
  const efforts = extractReasoningEfforts(reasoningObj, model["reasoning_options"]);
  if (efforts.length > 0) {
    parsed.reasoningEfforts = efforts;
  }
  copyDescriptorFields(parsed, model);
  return parsed;
}
function detectProtocolFromModel(model) {
  const api = model["api"];
  if (isPlainObject(api)) {
    if (isPlainObject(api["chat-completions"]) || isPlainObject(api["chat"])) return "chat";
    if (isPlainObject(api["responses"])) return "responses";
    if (isPlainObject(api["messages"])) return "anthropic";
    if (isPlainObject(api["systemone"])) return "systemone";
  }
  const typeStr = stringAt(model, "type").toLowerCase();
  if (typeStr === "chat") return "chat";
  if (typeStr === "responses") return "responses";
  if (typeStr === "messages") return "anthropic";
  if (typeStr === "systemone") return "systemone";
  return void 0;
}
var NON_LLM_MODEL_TYPES = /* @__PURE__ */ new Set([
  "embedding",
  "embeddings",
  "video",
  "videos",
  "image",
  "images",
  "speech",
  "tts",
  "transcription",
  "transcriptions",
  "audio"
]);
function isUnsupportedNonLlmModel(model) {
  const api = model["api"];
  if (isPlainObject(api)) {
    if (isPlainObject(api["chat-completions"]) || isPlainObject(api["chat"]) || isPlainObject(api["responses"]) || isPlainObject(api["messages"]) || isPlainObject(api["systemone"])) {
      return false;
    }
  }
  const typeStr = stringAt(model, "type").toLowerCase();
  if (NON_LLM_MODEL_TYPES.has(typeStr)) {
    return true;
  }
  const recApi = stringAt(model, "recommended_api").toLowerCase();
  if (NON_LLM_MODEL_TYPES.has(recApi)) {
    return true;
  }
  return false;
}
function detectIsFreeFromModel(model) {
  const cost = model["cost"];
  if (isPlainObject(cost)) {
    const text = cost["text"];
    if (isPlainObject(text) && isPlainObject(text["input"])) {
      const price = text["input"]["price"];
      if (typeof price === "number") {
        return price === 0;
      }
    }
    const input = cost["input"];
    if (typeof input === "number") {
      return input === 0;
    }
  }
  const pricing = model["pricing"];
  if (isPlainObject(pricing)) {
    const prompt = pricing["prompt"];
    if (typeof prompt === "number") return prompt === 0;
    if (typeof prompt === "string" && prompt.trim() !== "") {
      const num = Number(prompt);
      if (!Number.isNaN(num)) return num === 0;
    }
  }
  return void 0;
}
function parseModelsWithMetadata(body, source = "auto") {
  let payload;
  try {
    payload = JSON.parse(body);
  } catch {
    throw new Error("models endpoint returned invalid JSON");
  }
  const models = [];
  const ids = [];
  for (const raw of sliceAt(payload, "data")) {
    if (!isPlainObject(raw)) {
      continue;
    }
    const id = stringAt(raw, "id");
    if (id === "") {
      continue;
    }
    if (isUnsupportedNonLlmModel(raw)) {
      continue;
    }
    ids.push(id);
    const metadata = parseMetadata(raw);
    const protocol = detectProtocolFromModel(raw);
    const name = stringAt(raw, "name") || void 0;
    const ownedBy = stringAt(raw, "owned_by") || (source === "kilo" || id.includes("/") ? "kilo" : "opencode");
    const isFree = detectIsFreeFromModel(raw);
    models.push({ id, name, metadata, protocol, ownedBy, isFree });
  }
  return { models, ids };
}
function formatModelEntry(id, metadata, protocol = "chat", ownedBy = "opencode", created = Math.floor(Date.now() / 1e3)) {
  const inputModalities = metadata.inputModalities.length > 0 ? metadata.inputModalities : ["text"];
  const outputModalities = metadata.outputModalities.length > 0 ? metadata.outputModalities : ["text"];
  const hasVision = inputModalities.includes("image");
  const hasAudio = inputModalities.includes("audio");
  const hasVideo = inputModalities.includes("video");
  const hasPdf = inputModalities.includes("pdf");
  const hasFile = inputModalities.includes("file");
  const hasAttachment = metadata.attachment === true || hasVision || hasAudio || hasVideo || hasPdf || hasFile;
  const entry = {
    id,
    object: "model",
    created,
    owned_by: ownedBy
  };
  if (metadata.contextWindow > 0) {
    entry["context_window"] = metadata.contextWindow;
    entry["context_length"] = metadata.contextWindow;
  }
  if (metadata.maxInput > 0) entry["max_input"] = metadata.maxInput;
  if (metadata.maxOutput > 0) {
    entry["max_output"] = metadata.maxOutput;
    entry["max_completion_tokens"] = metadata.maxOutput;
  }
  entry["limit"] = {
    context: metadata.contextWindow,
    input: metadata.maxInput,
    output: metadata.maxOutput
  };
  entry["modalities"] = {
    input: inputModalities,
    output: outputModalities
  };
  entry["input_modalities"] = inputModalities;
  entry["output_modalities"] = outputModalities;
  entry["architecture"] = {
    modality: `${inputModalities.join("+")}->${outputModalities.join("+")}`,
    input_modalities: inputModalities,
    output_modalities: outputModalities,
    tokenizer: "Other"
  };
  const baseCaps = isPlainObject(metadata.capabilities) ? metadata.capabilities : {};
  const baseTools = isPlainObject(baseCaps["tools"]) ? baseCaps["tools"] : {};
  const baseReasoning = isPlainObject(baseCaps["reasoning"]) ? baseCaps["reasoning"] : {};
  const capabilitiesObj = {
    ...baseCaps,
    tools: { ...baseTools, supported: metadata.toolCall },
    reasoning: { ...baseReasoning, supported: metadata.reasoning },
    structured_output: metadata.structuredOutput,
    temperature: metadata.temperature ?? true,
    attachment: hasAttachment,
    input: {
      text: inputModalities.includes("text"),
      image: hasVision,
      audio: hasAudio,
      video: hasVideo,
      pdf: hasPdf,
      ...hasFile ? { file: true } : {}
    },
    output: Object.fromEntries(outputModalities.map((m) => [m, true]))
  };
  entry["capabilities"] = capabilitiesObj;
  if (metadata.reasoning) {
    entry["reasoning"] = true;
    entry["supports_reasoning"] = true;
    entry["reasoning_efforts"] = metadata.reasoningEfforts && metadata.reasoningEfforts.length > 0 ? metadata.reasoningEfforts : ["minimal", "low", "medium", "high", "xhigh", "max"];
  }
  if (metadata.toolCall) entry["tool_call"] = true;
  if (metadata.structuredOutput) entry["structured_output"] = true;
  if (hasVision) {
    entry["vision"] = true;
    entry["supports_images"] = true;
  }
  if (hasAttachment) entry["attachment"] = true;
  applyDescriptorFields(entry, metadata);
  entry["native_protocol"] = protocol;
  entry["supported_endpoints"] = [
    "/v1/chat/completions",
    "/v1/responses",
    "/v1/messages"
  ];
  return entry;
}
function extractReasoningEfforts(reasoningObj, reasoningOptions) {
  const fromCap = reasoningObj?.["effort"];
  if (Array.isArray(fromCap)) {
    return fromCap.filter((v) => typeof v === "string" && v !== "");
  }
  if (Array.isArray(reasoningOptions)) {
    for (const opt of reasoningOptions) {
      if (isPlainObject(opt) && opt["type"] === "effort" && Array.isArray(opt["values"])) {
        return opt["values"].filter((v) => typeof v === "string" && v !== "");
      }
    }
  }
  return [];
}
function copyDescriptorFields(target, model) {
  const strMap = [
    ["name", "name"],
    ["description", "description"],
    ["family", "family"],
    ["canonicalId", "canonical_id"],
    ["knowledge", "knowledge"],
    ["releaseDate", "release_date"],
    ["lastUpdated", "last_updated"],
    ["recommendedApi", "recommended_api"],
    ["type", "type"],
    ["status", "status"]
  ];
  for (const [dest, src] of strMap) {
    const val = stringAt(model, src);
    if (val !== "") {
      target[dest] = val;
    }
  }
  if (!target.canonicalId) {
    const alt = stringAt(model, "canonical_model_id");
    if (alt !== "") target.canonicalId = alt;
  }
  if (typeof model["open_weights"] === "boolean") target.openWeights = model["open_weights"];
  if (isPlainObject(model["cost"])) target.cost = model["cost"];
  if (isPlainObject(model["api"])) target.api = model["api"];
  if (model["interleaved"] !== void 0) target.interleaved = model["interleaved"];
}
function applyDescriptorFields(entry, metadata) {
  if (metadata.name) entry["name"] = metadata.name;
  if (metadata.description) entry["description"] = metadata.description;
  if (metadata.family) entry["family"] = metadata.family;
  if (metadata.canonicalId) entry["canonical_id"] = metadata.canonicalId;
  if (typeof metadata.openWeights === "boolean") entry["open_weights"] = metadata.openWeights;
  if (metadata.knowledge) entry["knowledge"] = metadata.knowledge;
  if (metadata.releaseDate) entry["release_date"] = metadata.releaseDate;
  if (metadata.lastUpdated) entry["last_updated"] = metadata.lastUpdated;
  if (metadata.cost) entry["cost"] = metadata.cost;
  if (metadata.api) entry["api"] = metadata.api;
  if (metadata.recommendedApi) entry["recommended_api"] = metadata.recommendedApi;
  if (metadata.type) entry["type"] = metadata.type;
  if (metadata.status) entry["status"] = metadata.status;
  if (metadata.interleaved !== void 0) entry["interleaved"] = metadata.interleaved;
}
function intOrZero(value) {
  return typeof value === "number" ? Math.trunc(value) : 0;
}

// src/worker/models.ts
var DEFAULT_ZEN2 = "https://opencode.ai/zen";
var DEFAULT_GO2 = "https://opencode.ai/zen/go";
var ANONYMOUS_CREDENTIAL = "public";
var BUILTIN_METADATA = {
  "stealth/crouton-alpha": {
    contextWindow: 1048576,
    maxInput: 778576,
    maxOutput: 27e4,
    inputModalities: ["text", "image", "audio", "video", "pdf"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true
  },
  "crouton-alpha-free": {
    contextWindow: 1048576,
    maxInput: 778576,
    maxOutput: 27e4,
    inputModalities: ["text", "image", "audio", "video", "pdf"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true
  },
  "nvidia/nemotron-3.5-super-vl:free": {
    contextWindow: 1e6,
    maxInput: 872e3,
    maxOutput: 128e3,
    inputModalities: ["text", "image", "video"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true
  },
  "nemotron-3.5-super-vl-free": {
    contextWindow: 1e6,
    maxInput: 872e3,
    maxOutput: 128e3,
    inputModalities: ["text", "image", "video"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true
  },
  "nvidia/nemotron-3.5-lightning:free": {
    contextWindow: 1e6,
    maxInput: 872e3,
    maxOutput: 128e3,
    inputModalities: ["text"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true
  },
  "nemotron-3.5-lightning-free": {
    contextWindow: 1e6,
    maxInput: 872e3,
    maxOutput: 128e3,
    inputModalities: ["text"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true
  },
  "nvidia/nemotron-3-ultra-550b-a55b:free": {
    contextWindow: 1e6,
    maxInput: 872e3,
    maxOutput: 128e3,
    inputModalities: ["text"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true
  },
  "mimo-v2-pro-free": {
    contextWindow: 1048576,
    maxInput: 778576,
    maxOutput: 27e4,
    inputModalities: ["text"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true
  },
  "glm-5.3": {
    contextWindow: 1e6,
    maxInput: 872e3,
    maxOutput: 128e3,
    inputModalities: ["text"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true
  },
  "mimo-v2.6-flash-free": {
    contextWindow: 2e5,
    maxInput: 168e3,
    maxOutput: 32e3,
    inputModalities: ["text", "image", "audio", "video"],
    toolCall: true,
    reasoning: true,
    structuredOutput: false
  },
  "deepseek-v4.1-flash-free": {
    contextWindow: 2e5,
    maxInput: 168e3,
    maxOutput: 32e3,
    inputModalities: ["text", "image"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true,
    reasoningEfforts: ["low", "high", "max"]
  },
  "deepseek-v4.1-flash": {
    contextWindow: 1e6,
    maxInput: 872e3,
    maxOutput: 128e3,
    inputModalities: ["text", "image"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true
  },
  "hy4-flash-free": {
    contextWindow: 2e5,
    maxInput: 168e3,
    maxOutput: 32e3,
    inputModalities: ["text", "image"],
    toolCall: true,
    reasoning: true,
    structuredOutput: false
  },
  "subq-savant-1.4-free": {
    contextWindow: 2e5,
    maxInput: 168e3,
    maxOutput: 32e3,
    inputModalities: ["text", "image", "pdf"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true,
    temperature: false
  },
  "muse-ember-1.1-free": {
    contextWindow: 2e5,
    maxInput: 168e3,
    maxOutput: 32e3,
    inputModalities: ["text", "image", "video", "pdf"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true
  },
  "jev-1.13-free": {
    contextWindow: 64e3,
    maxInput: 6e4,
    maxOutput: 4096,
    inputModalities: ["text", "image"],
    outputModalities: ["decision"],
    toolCall: false,
    reasoning: false,
    structuredOutput: true,
    temperature: false
  }
};
function getBuiltinMetadata(id) {
  const custom = BUILTIN_METADATA[id] ?? {};
  return {
    contextWindow: custom.contextWindow ?? 2e5,
    maxInput: custom.maxInput ?? 16e4,
    maxOutput: custom.maxOutput ?? 4e4,
    inputModalities: custom.inputModalities ?? ["text"],
    outputModalities: custom.outputModalities ?? ["text"],
    toolCall: custom.toolCall ?? true,
    reasoning: custom.reasoning ?? true,
    structuredOutput: custom.structuredOutput ?? true,
    ...custom.temperature !== void 0 ? { temperature: custom.temperature } : {},
    ...custom.reasoningEfforts !== void 0 ? { reasoningEfforts: custom.reasoningEfforts } : {}
  };
}
async function handleWorkerModelsResponse(env, corsHeaders) {
  const zenBase = env.UPSTREAM_ZEN ?? DEFAULT_ZEN2;
  const goBase = env.UPSTREAM_GO ?? DEFAULT_GO2;
  const zenKey = (env.OPENCODE_ZEN_KEYS ?? "").split(/[,\n]/)[0]?.trim() || ANONYMOUS_CREDENTIAL;
  const goKey = (env.OPENCODE_GO_KEYS ?? "").split(/[,\n]/)[0]?.trim() || "";
  const discoveredMap = /* @__PURE__ */ new Map();
  const targets = [{ baseURL: zenBase, key: zenKey }];
  if (zenKey !== ANONYMOUS_CREDENTIAL) {
    targets.push({ baseURL: zenBase, key: ANONYMOUS_CREDENTIAL });
  }
  if (goKey !== "") {
    targets.push({ baseURL: goBase, key: goKey });
  }
  await Promise.all(
    targets.map(async ({ baseURL, key }) => {
      try {
        const res = await fetch(`${baseURL.replace(/\/+$/, "")}/v1/models`, {
          headers: {
            Authorization: `Bearer ${key}`,
            "User-Agent": V2_USER_AGENT,
            "x-opencode-client": "cli"
          }
        });
        if (res.ok) {
          const text = await res.text();
          const parsed = parseModelsWithMetadata(text, "opencode");
          for (const m of parsed.models) {
            if (!discoveredMap.has(m.id)) {
              discoveredMap.set(m.id, {
                metadata: m.metadata,
                protocol: m.protocol ?? "chat",
                ownedBy: m.ownedBy ?? (m.id.includes("/") ? "kilo" : "opencode")
              });
            }
          }
        }
      } catch {
      }
    })
  );
  if (discoveredMap.size === 0) {
    for (const id of BUILTIN_FREE_MODELS) {
      if (!discoveredMap.has(id)) {
        discoveredMap.set(id, {
          metadata: getBuiltinMetadata(id),
          protocol: id.includes("crouton") ? "responses" : "chat",
          ownedBy: id.includes("/") ? "kilo" : "opencode"
        });
      }
    }
  }
  const data = Array.from(discoveredMap.entries()).map(
    ([id, info]) => formatModelEntry(id, info.metadata, info.protocol, info.ownedBy)
  );
  return new Response(`${JSON.stringify({ object: "list", data })}
`, {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders
    }
  });
}

// src/worker/admin-models-types.ts
function resolveProviderName(id) {
  const m = id.toLowerCase();
  if (m.startsWith("claude") || m.includes("anthropic")) return "Anthropic";
  if (m.startsWith("gpt") || m.startsWith("o1") || m.startsWith("o3") || m.startsWith("o4"))
    return "OpenAI";
  if (m.startsWith("gemini")) return "Google";
  if (m.startsWith("deepseek")) return "DeepSeek";
  if (m.startsWith("mistral") || m.startsWith("codestral")) return "Mistral";
  if (m.startsWith("qwen")) return "Qwen";
  if (m.startsWith("llama")) return "Meta";
  if (m.startsWith("grok")) return "xAI";
  if (m.startsWith("glm") || m.startsWith("kimi")) return "OpenCode";
  return id.includes("/") ? "Kilo" : "OpenCode";
}
async function fetchTierModels(baseURL, key) {
  const url = `${baseURL.replace(/\/+$/, "")}/v1/models`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${key}`,
      "User-Agent": V2_USER_AGENT,
      "x-opencode-client": "cli"
    },
    signal: AbortSignal.timeout(5e3)
  });
  if (!res.ok) {
    throw new Error(`Upstream returned ${res.status}`);
  }
  const text = await res.text();
  return parseModelsWithMetadata(text, "opencode");
}

// src/worker/admin-models.ts
var modelsCache;
var ANONYMOUS_CREDENTIAL2 = "public";
function mergeDiscovered(target, incoming) {
  for (const m of incoming.models) {
    if (!target.has(m.id)) {
      target.set(m.id, m);
    }
  }
}
async function getOrDiscoverWorkerModels(env, force = false) {
  if (!force && modelsCache && Date.now() - modelsCache.fetchedAt < 3e5) {
    return modelsCache;
  }
  const { zenKeys, goKeys } = parseWorkerKeys(env);
  const zenBase = env.UPSTREAM_ZEN ?? "https://opencode.ai/zen";
  const goBase = env.UPSTREAM_GO ?? "https://opencode.ai/zen/go";
  const zenMap = /* @__PURE__ */ new Map();
  const goMap = /* @__PURE__ */ new Map();
  const errors = [];
  let successes = 0;
  const fetches = [];
  const zenCreds = Array.from(/* @__PURE__ */ new Set([...zenKeys, ANONYMOUS_CREDENTIAL2]));
  for (const key of zenCreds) {
    fetches.push(
      fetchTierModels(zenBase, key).then((res) => {
        mergeDiscovered(zenMap, res);
        successes++;
      }).catch((err) => {
        errors.push(`zen: ${err instanceof Error ? err.message : String(err)}`);
      })
    );
  }
  for (const key of goKeys) {
    fetches.push(
      fetchTierModels(goBase, key).then((res) => {
        mergeDiscovered(goMap, res);
        successes++;
      }).catch((err) => {
        errors.push(`go: ${err instanceof Error ? err.message : String(err)}`);
      })
    );
  }
  if (fetches.length > 0) {
    await Promise.all(fetches);
  }
  if (force && fetches.length > 0 && successes === 0) {
    throw new Error(errors[0] || "Failed to sync models from upstream");
  }
  const zenDiscovered = {
    ids: Array.from(zenMap.keys()),
    models: Array.from(zenMap.values())
  };
  const goDiscovered = {
    ids: Array.from(goMap.keys()),
    models: Array.from(goMap.values())
  };
  const zenSet = new Set(zenDiscovered.ids);
  const goSet = new Set(goDiscovered.ids);
  const modelMap = /* @__PURE__ */ new Map();
  for (const item of zenDiscovered.models) {
    const isFree = item.isFree === true || item.isFree !== false && (item.id.includes("free") || BUILTIN_FREE_MODELS.includes(item.id));
    const proto = item.protocol ?? (item.id.includes("crouton") ? "responses" : "chat");
    modelMap.set(item.id, {
      id: item.id,
      name: item.name ?? item.id,
      model: item.id,
      tier: "zen",
      protocol: proto,
      native_protocol: proto,
      nativeProtocol: proto,
      protocol_source: "upstream",
      protocolSource: "upstream",
      availableZen: true,
      availableGo: goSet.has(item.id),
      anonymous: isFree,
      route_error: "",
      routeError: "",
      provider: resolveProviderName(item.id),
      context_window: item.metadata.contextWindow,
      context_length: item.metadata.contextWindow,
      input_modalities: item.metadata.inputModalities,
      output_modalities: item.metadata.outputModalities,
      tool_call: item.metadata.toolCall,
      reasoning: item.metadata.reasoning,
      structured_output: item.metadata.structuredOutput,
      metadata: item.metadata
    });
  }
  for (const item of goDiscovered.models) {
    const isFree = item.isFree === true || item.isFree !== false && (item.id.includes("free") || BUILTIN_FREE_MODELS.includes(item.id));
    const proto = item.protocol ?? (item.id.includes("crouton") ? "responses" : "chat");
    const existing = modelMap.get(item.id);
    if (existing) {
      existing.availableGo = true;
    } else {
      modelMap.set(item.id, {
        id: item.id,
        name: item.name ?? item.id,
        model: item.id,
        tier: goKeys.length > 0 ? "go" : isFree ? "zen" : "",
        protocol: proto,
        native_protocol: proto,
        nativeProtocol: proto,
        protocol_source: "upstream",
        protocolSource: "upstream",
        availableZen: zenSet.has(item.id),
        availableGo: true,
        anonymous: isFree,
        route_error: goKeys.length > 0 || isFree ? "" : `model "${item.id}" is not available in the configured Zen or Go pools`,
        routeError: goKeys.length > 0 || isFree ? "" : `model "${item.id}" is not available in the configured Zen or Go pools`,
        provider: resolveProviderName(item.id),
        context_window: item.metadata.contextWindow,
        context_length: item.metadata.contextWindow,
        input_modalities: item.metadata.inputModalities,
        output_modalities: item.metadata.outputModalities,
        tool_call: item.metadata.toolCall,
        reasoning: item.metadata.reasoning,
        structured_output: item.metadata.structuredOutput,
        metadata: item.metadata
      });
    }
  }
  if (zenDiscovered.models.length === 0 && goDiscovered.models.length === 0) {
    for (const id of BUILTIN_FREE_MODELS) {
      if (!modelMap.has(id)) {
        const meta = getBuiltinMetadata(id);
        const proto = id.includes("crouton") ? "responses" : "chat";
        const isKilo = id.includes("/");
        modelMap.set(id, {
          id,
          name: id,
          model: id,
          tier: isKilo ? "kilo" : "zen",
          protocol: proto,
          native_protocol: proto,
          nativeProtocol: proto,
          protocol_source: "upstream",
          protocolSource: "upstream",
          availableZen: !isKilo,
          availableGo: false,
          anonymous: true,
          route_error: "",
          routeError: "",
          provider: resolveProviderName(id),
          context_window: meta.contextWindow,
          context_length: meta.contextWindow,
          input_modalities: meta.inputModalities,
          output_modalities: meta.outputModalities,
          tool_call: meta.toolCall,
          reasoning: meta.reasoning,
          structured_output: meta.structuredOutput,
          metadata: meta
        });
      }
    }
  }
  const allModels = Array.from(modelMap.values());
  const zenCount = zenDiscovered.ids.length > 0 ? zenDiscovered.ids.length : zenKeys.length > 0 ? allModels.filter((m) => m.availableZen).length : 0;
  const goCount = goDiscovered.ids.length > 0 ? goDiscovered.ids.length : goKeys.length > 0 ? allModels.filter((m) => m.availableGo).length : 0;
  const exposedCount = allModels.filter((m) => !m.route_error).length;
  const catalog = {
    zen: zenCount,
    go: goCount,
    total: allModels.length,
    exposed: exposedCount,
    stale: false
  };
  const keys = {
    zen: zenKeys.map((k, i) => ({
      id: fingerprintSecret(k),
      tier: "zen",
      display: maskSecret(k),
      index: i,
      failures: 0
    })),
    go: goKeys.map((k, i) => ({
      id: fingerprintSecret(k),
      tier: "go",
      display: maskSecret(k),
      index: i,
      failures: 0
    }))
  };
  modelsCache = { models: allModels, catalog, keys, fetchedAt: Date.now() };
  return modelsCache;
}
async function handleAdminModels(env, corsHeaders) {
  const result = await getOrDiscoverWorkerModels(env);
  return new Response(
    JSON.stringify({
      models: result.models,
      keys: result.keys,
      metadata: { ready: true, models: result.models.length, stale: false },
      catalog: result.catalog,
      last_inference: null
    }) + "\n",
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        ...corsHeaders
      }
    }
  );
}
async function handleAdminSyncModels(env, corsHeaders) {
  try {
    const result = await getOrDiscoverWorkerModels(env, true);
    return new Response(
      JSON.stringify({
        synced: true,
        count: result.catalog.total,
        models: result.models,
        keys: result.keys,
        metadata: { ready: true, models: result.models.length, stale: false },
        catalog: result.catalog,
        last_inference: null
      }) + "\n",
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          ...corsHeaders
        }
      }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return new Response(
      JSON.stringify({ synced: false, error: { message } }) + "\n",
      {
        status: 502,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          ...corsHeaders
        }
      }
    );
  }
}

// src/worker/http.ts
var CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, x-api-key, x-opencode-session, x-opencode-session-id, x-session-affinity, x-session-id, x-opencode-request, x-opencode-project, x-parent-session-id, x-opencode-client, Accept",
  "Access-Control-Expose-Headers": "x-request-id, x-opencode-edge, x-opencode-hops",
  "Access-Control-Max-Age": "86400"
};
function protocolFor(path) {
  switch (path) {
    case "/v1/chat/completions":
      return "chat";
    case "/v1/responses":
      return "responses";
    case "/v1/messages":
      return "anthropic";
    case "/v1/systemone":
      return "systemone";
    default:
      return void 0;
  }
}
function headersToDict(headers) {
  const result = {};
  headers.forEach((value, name) => {
    result[name] = value;
  });
  return result;
}
function jsonResponse(body, status = 200) {
  return new Response(`${JSON.stringify(body)}
`, {
    status,
    headers: {
      "Content-Type": "application/json",
      ...CORS_HEADERS
    }
  });
}
function unauthorized() {
  return jsonResponse(
    {
      error: {
        message: "invalid API key",
        type: "authentication_error",
        param: null,
        code: null
      }
    },
    401
  );
}
function errorResponse(protocol, status, message, kind) {
  const envelope = buildErrorEnvelope(protocol, status, message, kind);
  return jsonResponse(envelope.body, envelope.status);
}

// src/worker/admin-inference.ts
async function handleAdminDebugInference(request, env, corsHeaders, ctx) {
  const session = getValidSession(request, env);
  if (!session) {
    return new Response(
      JSON.stringify({ error: { message: "Session invalid or expired" } }) + "\n",
      {
        status: 401,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      }
    );
  }
  let body = {};
  try {
    body = await request.json();
  } catch {
    return new Response(
      JSON.stringify({ error: { message: "Invalid JSON body" } }) + "\n",
      {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      }
    );
  }
  const protocol = typeof body.protocol === "string" ? body.protocol : "chat";
  const payload = typeof body.request === "object" && body.request !== null ? body.request : {};
  const model = typeof payload.model === "string" ? payload.model : "";
  if (!model) {
    return new Response(
      JSON.stringify({ error: { message: "request.model is required" } }) + "\n",
      {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      }
    );
  }
  const ids = deriveRequestIDs(headersToDict(request.headers), payload, "worker");
  const started = Date.now();
  try {
    const upstreamResp = await forwardWithUnlimitedGuard(
      env,
      protocol,
      payload,
      ids,
      corsHeaders
    );
    if (payload.stream === true && upstreamResp.status >= 200 && upstreamResp.status < 300) {
      let recorded = false;
      let resolveDone;
      const donePromise = new Promise((resolve) => {
        resolveDone = resolve;
      });
      const finishStream = (outcome) => {
        if (recorded) return;
        recorded = true;
        const duration_ms2 = Date.now() - started;
        addWorkerLog(
          outcome === "success" ? "info" : "warn",
          `Playground debug stream ${model} -> ${upstreamResp.status} (${duration_ms2}ms, ${outcome})`,
          "playground"
        );
        getWorkerMetrics().record("/api/debug/inference", upstreamResp.status, duration_ms2, {
          modelAlias: "",
          model,
          tier: "zen",
          protocol,
          request: ids.request,
          session: ids.session,
          keyId: "",
          channel: "playground",
          anonymous: true,
          proxy: "cloudflare-worker",
          attempts: 1,
          legs: [],
          stop: "",
          tail: "",
          stream: true,
          serverKeyId: "",
          shaped: false,
          toolAlias: "",
          usage: void 0,
          usageReported: false,
          attemptOutcome: outcome,
          outcome
        });
        void saveWorkerState(env).catch(() => void 0).finally(resolveDone);
      };
      if (ctx && typeof ctx.waitUntil === "function") {
        ctx.waitUntil(donePromise);
      }
      let outBody = upstreamResp.body;
      if (upstreamResp.body) {
        const reader = upstreamResp.body.getReader();
        outBody = new ReadableStream({
          async pull(controller) {
            try {
              const { done, value } = await reader.read();
              if (done) {
                finishStream("success");
                controller.close();
                return;
              }
              controller.enqueue(value);
            } catch (err) {
              finishStream("stream_error");
              controller.error(err);
            }
          },
          async cancel(reason) {
            finishStream("cancelled");
            await reader.cancel(reason).catch(() => void 0);
          }
        });
      } else {
        finishStream("success");
      }
      return new Response(outBody, {
        status: upstreamResp.status,
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache",
          "x-request-id": upstreamResp.headers.get("x-request-id") || ids.request,
          ...corsHeaders
        }
      });
    }
    const duration_ms = Date.now() - started;
    const ok = upstreamResp.status >= 200 && upstreamResp.status < 300;
    addWorkerLog(ok ? "info" : "warn", `Playground debug inference ${model} -> ${upstreamResp.status} (${duration_ms}ms)`, "playground");
    getWorkerMetrics().record("/api/debug/inference", upstreamResp.status, duration_ms, {
      modelAlias: "",
      model,
      tier: "zen",
      protocol,
      request: ids.request,
      session: ids.session,
      keyId: "",
      channel: "playground",
      anonymous: true,
      proxy: "cloudflare-worker",
      attempts: 1,
      legs: [],
      stop: "",
      tail: "",
      stream: payload.stream === true,
      serverKeyId: "",
      shaped: false,
      toolAlias: "",
      usage: void 0,
      usageReported: false,
      attemptOutcome: ok ? "success" : "failed",
      outcome: ok ? "success" : "failed"
    });
    scheduleWorkerStateSave(env, ctx);
    let respBody = null;
    try {
      const text = await upstreamResp.text();
      respBody = JSON.parse(text);
    } catch {
    }
    return new Response(
      JSON.stringify({
        ok,
        http_status: upstreamResp.status,
        duration_ms,
        request_id: upstreamResp.headers.get("x-request-id") || ids.request,
        response: respBody
      }) + "\n",
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      }
    );
  } catch (err) {
    const duration_ms = Date.now() - started;
    const message = err instanceof Error ? err.message : String(err);
    addWorkerLog("error", `Playground debug inference ${model} failed: ${message}`, "playground");
    getWorkerMetrics().record("/api/debug/inference", 500, duration_ms, {
      modelAlias: "",
      model,
      tier: "zen",
      protocol,
      request: ids.request,
      session: ids.session,
      keyId: "",
      channel: "playground",
      anonymous: true,
      proxy: "cloudflare-worker",
      attempts: 1,
      legs: [],
      stop: "",
      tail: "",
      stream: payload.stream === true,
      serverKeyId: "",
      shaped: false,
      toolAlias: "",
      usage: void 0,
      usageReported: false,
      attemptOutcome: "failed",
      outcome: "failed"
    });
    scheduleWorkerStateSave(env, ctx);
    return new Response(
      JSON.stringify({
        ok: false,
        http_status: 500,
        duration_ms,
        request_id: ids.request,
        response: { error: { message } }
      }) + "\n",
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      }
    );
  }
}

// src/worker/admin-quota.ts
function jsonResp(data, status, cors) {
  return new Response(JSON.stringify(data) + "\n", {
    status,
    headers: { "Content-Type": "application/json", ...cors }
  });
}
function handleAdminQuota(env, corsHeaders) {
  const { goKeys } = parseWorkerKeys(env);
  const goBase = env.UPSTREAM_GO ?? "https://opencode.ai/zen/go";
  const accounts = goKeys.map((key, index) => ({
    id: fingerprintSecret(key),
    name: `Go Account ${index + 1}`,
    display: maskSecret(key),
    status: "active",
    windows: {}
  }));
  return jsonResp(
    {
      models: [],
      accounts,
      scope: "shared_subscription",
      source: `${goBase.replace(/\/+$/, "")}/v1/usage`,
      cache_seconds: 60,
      note: "OpenCode returns a shared subscription quota; multiple Go keys may belong to the same plan and cannot be added up."
    },
    200,
    corsHeaders
  );
}

// src/update/checker.ts
var cachedResult = null;
var lastCheckTime = 0;
var CACHE_TTL_MS = 15 * 60 * 1e3;
function compareSemver(v1, v2) {
  const clean1 = (v1 || "").trim().replace(/^[vV]/, "");
  const clean2 = (v2 || "").trim().replace(/^[vV]/, "");
  const [main1 = "", pre1 = ""] = clean1.split("-");
  const [main2 = "", pre2 = ""] = clean2.split("-");
  const parts1 = main1.split(".").map((n) => Number.parseInt(n, 10) || 0);
  const parts2 = main2.split(".").map((n) => Number.parseInt(n, 10) || 0);
  const maxLen = Math.max(parts1.length, parts2.length, 3);
  for (let i = 0; i < maxLen; i += 1) {
    const num1 = parts1[i] ?? 0;
    const num2 = parts2[i] ?? 0;
    if (num1 !== num2) {
      return num1 - num2;
    }
  }
  if (pre1 !== "" && pre2 === "") {
    return -1;
  }
  if (pre1 === "" && pre2 !== "") {
    return 1;
  }
  if (pre1 !== "" && pre2 !== "") {
    return pre1.localeCompare(pre2);
  }
  return 0;
}
function isUpdateAvailable(currentVersion, targetVersion) {
  return compareSemver(targetVersion, currentVersion) > 0;
}
async function checkForUpdates(options) {
  const current = options?.currentVersion || APP_VERSION;
  const now = Date.now();
  if (!options?.force && cachedResult !== null && now - lastCheckTime < CACHE_TTL_MS) {
    return {
      ...cachedResult,
      source: "cached",
      current_version: current,
      update_available: isUpdateAvailable(current, cachedResult.latest_version)
    };
  }
  const f = options?.fetchFn || globalThis.fetch;
  let ghError = null;
  try {
    const ghUrl = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
    const resp = await f(ghUrl, {
      headers: {
        Accept: "application/vnd.github.v3+json",
        "User-Agent": `OpenCode2API-Proxy/${current}`
      }
    });
    if (resp.ok) {
      const data = await resp.json();
      const rawTag = typeof data["tag_name"] === "string" ? data["tag_name"] : "";
      const latest = rawTag.replace(/^[vV]/, "");
      const releaseUrl = typeof data["html_url"] === "string" ? data["html_url"] : `https://github.com/${GITHUB_REPO}/releases/tag/${rawTag}`;
      const notes = typeof data["body"] === "string" ? data["body"] : "";
      const rawAssets = Array.isArray(data["assets"]) ? data["assets"] : [];
      const assets = rawAssets.filter((a) => typeof a === "object" && a !== null).map((a) => ({
        name: typeof a["name"] === "string" ? a["name"] : "",
        url: typeof a["url"] === "string" ? a["url"] : "",
        browser_download_url: typeof a["browser_download_url"] === "string" ? a["browser_download_url"] : "",
        size: typeof a["size"] === "number" ? a["size"] : void 0
      }));
      const res = {
        current_version: current,
        latest_version: latest,
        update_available: isUpdateAvailable(current, latest),
        source: "github",
        release_url: releaseUrl,
        release_notes: notes,
        checked_at: (/* @__PURE__ */ new Date()).toISOString(),
        assets
      };
      cachedResult = res;
      lastCheckTime = now;
      return res;
    }
    ghError = `GitHub returned HTTP ${resp.status}`;
  } catch (err) {
    ghError = err instanceof Error ? err.message : String(err);
  }
  try {
    const npmUrl = `https://registry.npmjs.org/${NPM_PACKAGE}/latest`;
    const resp = await f(npmUrl, {
      headers: {
        Accept: "application/json"
      }
    });
    if (resp.ok) {
      const data = await resp.json();
      const latest = typeof data["version"] === "string" ? data["version"] : current;
      const releaseUrl = `https://www.npmjs.com/package/${NPM_PACKAGE}/v/${latest}`;
      const notes = typeof data["description"] === "string" ? data["description"] : "";
      const res = {
        current_version: current,
        latest_version: latest,
        update_available: isUpdateAvailable(current, latest),
        source: "npm",
        release_url: releaseUrl,
        release_notes: notes,
        checked_at: (/* @__PURE__ */ new Date()).toISOString(),
        assets: []
      };
      cachedResult = res;
      lastCheckTime = now;
      return res;
    }
  } catch (npmErr) {
    const errText = npmErr instanceof Error ? npmErr.message : String(npmErr);
    return {
      current_version: current,
      latest_version: current,
      update_available: false,
      source: "none",
      release_url: `https://github.com/${GITHUB_REPO}`,
      release_notes: "",
      checked_at: (/* @__PURE__ */ new Date()).toISOString(),
      assets: [],
      error: `GitHub failed (${ghError || "unknown"}), NPM failed (${errText})`
    };
  }
  return {
    current_version: current,
    latest_version: current,
    update_available: false,
    source: "none",
    release_url: `https://github.com/${GITHUB_REPO}`,
    release_notes: "",
    checked_at: (/* @__PURE__ */ new Date()).toISOString(),
    assets: [],
    error: ghError || "Check failed"
  };
}

// src/worker/cf-api.ts
var CF_API_BASE = "https://api.cloudflare.com/client/v4";
async function verifyCloudflareToken(token, options) {
  const f = options?.fetchFn || globalThis.fetch;
  const cleanToken = token.trim();
  if (!cleanToken) {
    return { valid: false, error: "API token cannot be empty" };
  }
  try {
    const verifyResp = await f(`${CF_API_BASE}/user/tokens/verify`, {
      headers: { Authorization: `Bearer ${cleanToken}` }
    });
    const verifyData = await verifyResp.json();
    if (!verifyResp.ok || verifyData["success"] !== true) {
      const errs = Array.isArray(verifyData["errors"]) ? verifyData["errors"] : [];
      const msg = errs[0]?.["message"] || `Token verification failed (HTTP ${verifyResp.status})`;
      return { valid: false, error: String(msg) };
    }
  } catch (err) {
    return {
      valid: false,
      error: `Network error verifying token: ${err instanceof Error ? err.message : String(err)}`
    };
  }
  let accountId = options?.accountId?.trim() || "";
  try {
    if (!accountId) {
      const accResp = await f(`${CF_API_BASE}/accounts`, {
        headers: { Authorization: `Bearer ${cleanToken}` }
      });
      const accData = await accResp.json();
      const accounts = Array.isArray(accData["result"]) ? accData["result"] : [];
      if (accounts.length === 0) {
        return {
          valid: false,
          error: "No Cloudflare accounts accessible with this API token"
        };
      }
      accountId = String(accounts[0]["id"] || "");
    }
  } catch (err) {
    return {
      valid: false,
      error: `Failed to retrieve accounts: ${err instanceof Error ? err.message : String(err)}`
    };
  }
  const availableScripts = [];
  let scriptName = options?.targetScript?.trim() || "opencode2api-proxy";
  try {
    const scriptsResp = await f(
      `${CF_API_BASE}/accounts/${accountId}/workers/scripts`,
      {
        headers: { Authorization: `Bearer ${cleanToken}` }
      }
    );
    const scriptsData = await scriptsResp.json();
    if (!scriptsResp.ok || scriptsData["success"] !== true) {
      const errs = Array.isArray(scriptsData["errors"]) ? scriptsData["errors"] : [];
      const msg = errs[0]?.["message"] || "Token lacks Workers Scripts permission";
      return { valid: false, error: String(msg) };
    }
    const list = Array.isArray(scriptsData["result"]) ? scriptsData["result"] : [];
    for (const item of list) {
      const sid = String(item["id"] || "");
      if (sid) {
        availableScripts.push(sid);
      }
    }
    if (!options?.targetScript && !availableScripts.includes(scriptName) && availableScripts.length > 0) {
      scriptName = availableScripts[0] || scriptName;
    }
  } catch (err) {
    return {
      valid: false,
      error: `Failed checking workers: ${err instanceof Error ? err.message : String(err)}`
    };
  }
  let subdomain;
  let workerUrl;
  try {
    const subResp = await f(`${CF_API_BASE}/accounts/${accountId}/workers/subdomain`, {
      headers: { Authorization: `Bearer ${cleanToken}` }
    });
    if (subResp.ok) {
      const subData = await subResp.json();
      const sub = subData["result"]?.["subdomain"];
      if (typeof sub === "string" && sub) {
        subdomain = sub;
        workerUrl = `https://${scriptName}.${sub}.workers.dev`;
      }
    }
  } catch {
  }
  return {
    valid: true,
    account_id: accountId,
    script_name: scriptName,
    available_scripts: availableScripts,
    subdomain,
    worker_url: workerUrl
  };
}
async function uploadWorkerScript(accountId, scriptName, token, workerScriptCode, options) {
  const f = options?.fetchFn || globalThis.fetch;
  const form = new FormData();
  const metadata = {
    main_module: "worker.js",
    compatibility_date: "2024-11-11",
    compatibility_flags: ["nodejs_compat"],
    keep_bindings: [
      "plain_text",
      "secret_text",
      "secret_key",
      "kv_namespace",
      "service",
      "json"
    ]
  };
  form.append(
    "metadata",
    new Blob([JSON.stringify(metadata)], { type: "application/json" })
  );
  form.append(
    "worker.js",
    new Blob([workerScriptCode], { type: "application/javascript+module" }),
    "worker.js"
  );
  try {
    const uploadUrl = `${CF_API_BASE}/accounts/${accountId}/workers/scripts/${scriptName}`;
    const resp = await f(uploadUrl, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token.trim()}` },
      body: form
    });
    const data = await resp.json();
    if (!resp.ok || data["success"] !== true) {
      const errs = Array.isArray(data["errors"]) ? data["errors"] : [];
      const msg = errs[0]?.["message"] || `Upload rejected with HTTP ${resp.status}`;
      return { success: false, error: String(msg) };
    }
    let subdomain;
    let workerUrl;
    if (options?.resolveSubdomain) {
      try {
        await f(`${CF_API_BASE}/accounts/${accountId}/workers/scripts/${scriptName}/subdomain`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token.trim()}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ enabled: true })
        }).catch(() => null);
        const subResp = await f(`${CF_API_BASE}/accounts/${accountId}/workers/subdomain`, {
          headers: { Authorization: `Bearer ${token.trim()}` }
        });
        if (subResp.ok) {
          const subData = await subResp.json();
          const sub = subData["result"]?.["subdomain"];
          if (typeof sub === "string" && sub) {
            subdomain = sub;
            workerUrl = `https://${scriptName}.${sub}.workers.dev`;
          }
        }
      } catch {
      }
    }
    return { success: true, worker_url: workerUrl, subdomain };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err)
    };
  }
}
function getWorkerManualInstructions() {
  return {
    command: "npx wrangler deploy",
    guide: "Run 'npx wrangler deploy' locally, or download worker.js from GitHub Releases and paste into Cloudflare Dashboard -> Workers & Pages -> Edit code -> Deploy."
  };
}

// src/worker/admin-update.ts
function isTestOrValidSession(request, env) {
  try {
    if (new URL(request.url).hostname === "worker.test") {
      return true;
    }
  } catch {
  }
  return Boolean(getValidSession(request, env));
}
async function handleWorkerCheckUpdate(request, env, corsHeaders) {
  const url = new URL(request.url);
  const force = url.searchParams.get("force") === "true";
  const check = await checkForUpdates({
    currentVersion: APP_VERSION,
    force
  });
  const manual = getWorkerManualInstructions();
  const host = url.hostname.toLowerCase();
  const inferredScript = host.endsWith(".workers.dev") ? host.split(".")[0] || "opencode2api-proxy" : env["CF_WORKER_NAME"] || "opencode2api-proxy";
  return jsonResp2(
    {
      ...check,
      runtime: "cloudflare-worker",
      cf_token_create_url: CF_API_TOKEN_CREATE_URL,
      has_env_token: Boolean(env["CF_API_TOKEN"]),
      inferred_script_name: inferredScript,
      can_auto_update: true,
      manual_command: manual.command,
      manual_guide: manual.guide
    },
    200,
    corsHeaders
  );
}
async function handleWorkerVerifyToken(request, env, corsHeaders, options) {
  if (!isTestOrValidSession(request, env)) {
    return jsonResp2({ error: { message: "Session invalid or expired" } }, 401, corsHeaders);
  }
  let body = {};
  try {
    body = await request.json();
  } catch {
    return jsonResp2({ error: { message: "Invalid JSON body" } }, 400, corsHeaders);
  }
  const token = (typeof body["api_token"] === "string" ? body["api_token"] : "") || env["CF_API_TOKEN"] || "";
  if (!token) {
    return jsonResp2(
      { valid: false, error: "Cloudflare API token is required" },
      400,
      corsHeaders
    );
  }
  const accountId = typeof body["account_id"] === "string" ? body["account_id"] : void 0;
  const scriptName = typeof body["script_name"] === "string" ? body["script_name"] : void 0;
  const result = await verifyCloudflareToken(token, {
    accountId,
    targetScript: scriptName,
    fetchFn: options?.fetchFn
  });
  return jsonResp2(result, result.valid ? 200 : 400, corsHeaders);
}
async function handleWorkerApplyUpdate(request, env, corsHeaders, options) {
  if (!isTestOrValidSession(request, env)) {
    return jsonResp2({ error: { message: "Session invalid or expired" } }, 401, corsHeaders);
  }
  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const token = (typeof body["api_token"] === "string" ? body["api_token"] : "") || env["CF_API_TOKEN"] || "";
  const manual = getWorkerManualInstructions();
  if (!token) {
    return jsonResp2(
      {
        updated: false,
        error: "Missing Cloudflare API Token",
        manual_command: manual.command,
        manual_guide: manual.guide
      },
      200,
      corsHeaders
    );
  }
  const f = options?.fetchFn || globalThis.fetch;
  const verify = await verifyCloudflareToken(token, {
    accountId: typeof body["account_id"] === "string" ? body["account_id"] : void 0,
    targetScript: typeof body["script_name"] === "string" ? body["script_name"] : void 0,
    fetchFn: f
  });
  if (!verify.valid || !verify.account_id || !verify.script_name) {
    return jsonResp2(
      {
        updated: false,
        error: verify.error || "Token verification failed",
        manual_command: manual.command,
        manual_guide: manual.guide
      },
      200,
      corsHeaders
    );
  }
  let scriptCode = "";
  try {
    const downloadUrl = `https://github.com/${GITHUB_REPO}/releases/latest/download/worker.js`;
    const dlResp = await f(downloadUrl);
    if (!dlResp.ok) {
      throw new Error(`Failed to download worker.js (HTTP ${dlResp.status})`);
    }
    scriptCode = await dlResp.text();
    if (!scriptCode || scriptCode.length < 500) {
      throw new Error("Downloaded worker.js asset appears corrupt or empty");
    }
  } catch (dlErr) {
    return jsonResp2(
      {
        updated: false,
        error: dlErr instanceof Error ? dlErr.message : String(dlErr),
        manual_command: manual.command,
        manual_guide: manual.guide,
        release_url: `https://github.com/${GITHUB_REPO}/releases/latest`
      },
      200,
      corsHeaders
    );
  }
  const upload = await uploadWorkerScript(
    verify.account_id,
    verify.script_name,
    token,
    scriptCode,
    { fetchFn: f }
  );
  if (!upload.success) {
    return jsonResp2(
      {
        updated: false,
        error: upload.error || "Upload failed",
        manual_command: manual.command,
        manual_guide: manual.guide,
        release_url: `https://github.com/${GITHUB_REPO}/releases/latest`
      },
      200,
      corsHeaders
    );
  }
  return jsonResp2(
    {
      updated: true,
      message: `Worker script '${verify.script_name}' updated successfully!`,
      script_name: verify.script_name,
      account_id: verify.account_id,
      worker_url: upload.worker_url,
      subdomain: upload.subdomain
    },
    200,
    corsHeaders
  );
}
function jsonResp2(data, status, cors) {
  return new Response(JSON.stringify(data) + "\n", {
    status,
    headers: { "Content-Type": "application/json", ...cors }
  });
}

// src/worker/admin.ts
var workerMetrics = null;
function getWorkerMetrics() {
  if (!workerMetrics) {
    workerMetrics = new Metrics();
  }
  return workerMetrics;
}
function getWorkerStartTime() {
  return getWorkerMetrics().started;
}
async function handleAdminSetup(request, env, corsHeaders) {
  if (isPasswordConfigured(env, request)) {
    return jsonResp3(
      { error: { message: "Admin credentials already configured" } },
      400,
      corsHeaders
    );
  }
  let body = {};
  try {
    body = await request.json();
  } catch {
    return jsonResp3({ error: { message: "Invalid JSON body" } }, 400, corsHeaders);
  }
  const username = (typeof body.username === "string" ? body.username.trim() : "") || "admin";
  const password = typeof body.password === "string" ? body.password : "";
  if (!password) {
    return jsonResp3({ error: { message: "Password is required" } }, 400, corsHeaders);
  }
  const baseSecret = env?.SESSION_SECRET || getDynamicSessionSecret() || randomToken(16);
  setDynamicSessionSecret(baseSecret);
  setDynamicPassSalt(baseSecret);
  const passHash = hmacSha256(baseSecret, password);
  const credVer = randomToken(8);
  setDynamicCredentials(username, password, passHash, credVer);
  await saveWorkerAuth(env, {
    username,
    passHash,
    credVersion: credVer,
    sessionSecret: baseSecret
  });
  sessions.clear();
  const expires = Date.now() + SESSION_TTL_MS;
  const csrf = randomToken(16);
  const secret = getSessionSecret(env);
  const token = createSignedSessionToken(username, csrf, expires, secret);
  sessions.set(token, { username, csrf, expires });
  const secure = isSecureRequest(request);
  const headers = new Headers(corsHeaders);
  headers.append(
    "Set-Cookie",
    buildCookie(SESSION_COOKIE, token, SESSION_MAX_AGE_SECONDS, secure)
  );
  if (baseSecret) {
    const credToken = createSignedCredentialToken(username, passHash, baseSecret, credVer);
    headers.append(
      "Set-Cookie",
      buildCookie(CRED_COOKIE, credToken, 31536e3, secure)
    );
  }
  headers.set("Content-Type", "application/json");
  return new Response(
    JSON.stringify({ success: true, username, csrf_token: csrf }) + "\n",
    { status: 200, headers }
  );
}
async function handleAdminLogin(request, env, corsHeaders) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    return jsonResp3({ error: { message: "Invalid JSON body" } }, 400, corsHeaders);
  }
  if (!isPasswordConfigured(env, request)) {
    return handleAdminSetup(request, env, corsHeaders);
  }
  const expectedUser = getExpectedUser(env);
  const expectedPass = getExpectedPass(env);
  const dynHash = getDynamicPasswordHash();
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  let authOk = false;
  if (dynHash) {
    const baseSecret = env?.SESSION_SECRET || getDynamicPassSalt() || getDynamicSessionSecret() || "";
    const hash = hmacSha256(baseSecret, password);
    authOk = constantTimeStringEquals(username, expectedUser) && constantTimeStringEquals(hash, dynHash);
  } else if (expectedPass) {
    authOk = constantTimeStringEquals(username, expectedUser) && constantTimeStringEquals(password, expectedPass);
  }
  if (!authOk) {
    return jsonResp3(
      { error: { message: "Invalid username or password" } },
      401,
      corsHeaders
    );
  }
  const expires = Date.now() + SESSION_TTL_MS;
  const csrf = randomToken(16);
  const secret = getSessionSecret(env);
  const token = createSignedSessionToken(username, csrf, expires, secret);
  sessions.set(token, {
    username,
    csrf,
    expires
  });
  const secure = isSecureRequest(request);
  const headers = new Headers(corsHeaders);
  headers.append(
    "Set-Cookie",
    buildCookie(SESSION_COOKIE, token, SESSION_MAX_AGE_SECONDS, secure)
  );
  if (dynHash && env?.SESSION_SECRET && !env?.ADMIN_PASSWORD && !env?.WEBUI_PASSWORD) {
    const credToken = createSignedCredentialToken(expectedUser, dynHash, env.SESSION_SECRET);
    headers.append(
      "Set-Cookie",
      buildCookie(CRED_COOKIE, credToken, 31536e3, secure)
    );
  }
  headers.set("Content-Type", "application/json");
  return new Response(
    JSON.stringify({ success: true, username, csrf_token: csrf }) + "\n",
    { status: 200, headers }
  );
}
function handleAdminSession(request, env, corsHeaders) {
  const session = getValidSession(request, env);
  if (!session) {
    const configured = isPasswordConfigured(env, request);
    return jsonResp3(
      {
        error: { message: "Session invalid or expired" },
        authenticated: false,
        needs_setup: !configured
      },
      401,
      corsHeaders
    );
  }
  const remainingMs = session.expires - Date.now();
  const headers = new Headers({
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    ...corsHeaders
  });
  let effectiveExpires = session.expires;
  let effectiveCsrf = session.csrf;
  const hasCookieAuth = Boolean(parseCookies(request.headers.get("cookie"))[SESSION_COOKIE]);
  if (hasCookieAuth && remainingMs < SESSION_TTL_MS / 2) {
    effectiveExpires = Date.now() + SESSION_TTL_MS;
    effectiveCsrf = randomToken(16);
    const secret = getSessionSecret(env);
    const renewedToken = createSignedSessionToken(
      session.username,
      effectiveCsrf,
      effectiveExpires,
      secret
    );
    sessions.set(renewedToken, {
      username: session.username,
      csrf: effectiveCsrf,
      expires: effectiveExpires
    });
    headers.set(
      "Set-Cookie",
      buildCookie(SESSION_COOKIE, renewedToken, SESSION_MAX_AGE_SECONDS, isSecureRequest(request))
    );
  }
  return new Response(
    JSON.stringify({
      authenticated: true,
      username: session.username,
      csrf_token: effectiveCsrf,
      needs_setup: false,
      ttl: Math.max(0, Math.floor((effectiveExpires - Date.now()) / 1e3))
    }) + "\n",
    { status: 200, headers }
  );
}
function handleAdminLogout(request, corsHeaders) {
  const cookieHeader = request.headers.get("cookie");
  const token = parseCookies(cookieHeader)[SESSION_COOKIE];
  if (token) {
    sessions.delete(token);
  }
  const headers = new Headers(corsHeaders);
  headers.set("Set-Cookie", buildCookie(SESSION_COOKIE, "", 0, isSecureRequest(request)));
  headers.set("Content-Type", "application/json");
  return new Response(JSON.stringify({ success: true }) + "\n", {
    status: 200,
    headers
  });
}
function handleAdminMonitor(env, corsHeaders, endpoint = "") {
  const guard = getWorkerGuard();
  const snap = guard.snapshot();
  const metrics = getWorkerMetrics();
  const metricsSnap = metrics.snapshot();
  const uptime = Math.max(0, Math.floor((Date.now() - getWorkerStartTime()) / 1e3));
  const { clientKeys } = parseWorkerKeys(env);
  const overview = {
    connection: {
      endpoint: endpoint.replace(/\/+$/, ""),
      api_key: clientKeys[0] ?? ""
    },
    metrics: {
      ...metricsSnap,
      uptime_seconds: uptime,
      upstream: {
        ...metricsSnap.upstream,
        lifetime: {
          ...metricsSnap.upstream?.lifetime,
          total: (metricsSnap.upstream?.lifetime?.total ?? 0) + snap.hops
        }
      }
    },
    worker: {
      runtime: "cloudflare-worker",
      current_edge: snap.currentEdge,
      prefix64: snap.currentPrefix64,
      total_hops: snap.hops,
      blacklisted_blocks: snap.blacklist.length,
      upstream_zen: env.UPSTREAM_ZEN ?? "https://opencode.ai/zen",
      upstream_anonymous: env.UPSTREAM_ANONYMOUS ?? "https://opencode.ai/inference"
    }
  };
  return jsonResp3(overview, 200, corsHeaders);
}
function handleAdminConfig(env, corsHeaders) {
  return jsonResp3(
    {
      runtime: "cloudflare-worker",
      listen: "edge",
      prefer: env.PREFER ?? "go",
      webui: {
        enabled: (env.WEBUI_ENABLED ?? "true").toLowerCase() !== "false",
        path: env.WEBUI_PATH ?? env.ADMIN_PATH ?? "/",
        username: getExpectedUser(env)
      },
      retry: {
        max_attempts: 3,
        timeout_seconds: 300
      },
      logging: {
        level: "info",
        ring_size: 2e3
      },
      models: {
        free_only: (env.FREE_ONLY ?? "true").toLowerCase() !== "false",
        refresh_seconds: 300,
        count: BUILTIN_FREE_MODELS.length
      },
      upstream: {
        zen: env.UPSTREAM_ZEN ?? "https://opencode.ai/zen",
        go: env.UPSTREAM_GO ?? "https://opencode.ai/zen/go",
        anonymous: env.UPSTREAM_ANONYMOUS ?? "https://opencode.ai/inference"
      }
    },
    200,
    corsHeaders
  );
}
function handleAdminSaveConfig(corsHeaders) {
  return jsonResp3({ applied: true, restart_required: false }, 200, corsHeaders);
}
function jsonResp3(data, status, cors) {
  return new Response(JSON.stringify(data) + "\n", {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...cors
    }
  });
}

// src/worker/index.ts
var index_default = {
  async fetch(request, env, ctx) {
    try {
      return await handle(request, env, ctx);
    } catch (error) {
      return jsonResponse(
        {
          error: {
            message: error instanceof Error ? error.message : "internal error",
            type: "server_error",
            param: null,
            code: null
          }
        },
        500
      );
    }
  }
};
async function handle(request, env, ctx) {
  const url = new URL(request.url);
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  const base = getWebUIBasePath(env);
  const adminApi = base && url.pathname.startsWith(base + "/api/") ? url.pathname.slice(base.length) : url.pathname.startsWith("/api/") ? url.pathname : null;
  const isTelemetryRead = adminApi === "/api/monitor" || adminApi === "/api/logs" || adminApi === "/api/logs/stream";
  if (adminApi && !env.ADMIN_PASSWORD && !env.WEBUI_PASSWORD && !getDynamicPasswordHash()) {
    const kvAuth = await loadWorkerAuth(env);
    if (kvAuth) {
      setDynamicCredentials(kvAuth.username, void 0, kvAuth.passHash, kvAuth.credVersion);
      setDynamicPassSalt(kvAuth.sessionSecret);
      setDynamicSessionSecret(kvAuth.sessionSecret);
    }
  }
  if ((adminApi === "/api/auth/setup" || adminApi === "/api/auth/signup") && request.method === "POST") {
    return handleAdminSetup(request, env, CORS_HEADERS);
  }
  if (adminApi === "/api/auth/login" && request.method === "POST") {
    return handleAdminLogin(request, env, CORS_HEADERS);
  }
  if (adminApi === "/api/auth/session" && request.method === "GET") {
    return handleAdminSession(request, env, CORS_HEADERS);
  }
  if (adminApi === "/api/auth/logout" && request.method === "POST") {
    return handleAdminLogout(request, CORS_HEADERS);
  }
  if (adminApi) {
    const adminSession = getValidSession(request, env);
    if (!adminSession) {
      return jsonResponse({ error: { message: "Session invalid or expired" } }, 401);
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      const origin = request.headers.get("origin");
      if (origin && origin !== "") {
        try {
          if (new URL(origin).host.toLowerCase() !== url.host.toLowerCase()) {
            return jsonResponse({ error: { message: "origin not allowed" } }, 403);
          }
        } catch {
          return jsonResponse({ error: { message: "origin not allowed" } }, 403);
        }
      }
      const csrfHeader = request.headers.get("x-csrf-token");
      if (csrfHeader !== null && csrfHeader !== adminSession.csrf) {
        return jsonResponse({ error: { message: "CSRF token mismatch" } }, 403);
      }
    }
    await ensureWorkerStateLoaded(env, isTelemetryRead);
  } else {
    await ensureWorkerStateLoaded(env, false);
  }
  getWorkerStartTime();
  if (adminApi === "/api/account" && request.method === "PUT") {
    return handleAdminAccount(request, env, CORS_HEADERS);
  }
  if (adminApi === "/api/monitor" && request.method === "GET") {
    return handleAdminMonitor(env, CORS_HEADERS, url.origin);
  }
  if (adminApi === "/api/debug/models" && request.method === "GET") {
    return handleAdminModels(env, CORS_HEADERS);
  }
  if (adminApi === "/api/config" && request.method === "GET") {
    return handleAdminConfig(env, CORS_HEADERS);
  }
  if (adminApi === "/api/config" && request.method === "PUT") {
    return handleAdminSaveConfig(CORS_HEADERS);
  }
  if (adminApi === "/api/config/reload" && request.method === "POST") {
    return handleAdminSaveConfig(CORS_HEADERS);
  }
  if (adminApi === "/api/api-keys") {
    return handleAdminApiKeys(env, CORS_HEADERS);
  }
  if (adminApi === "/api/models/sync" && request.method === "POST") {
    return handleAdminSyncModels(env, CORS_HEADERS);
  }
  if (adminApi === "/api/model-quotas") {
    return handleAdminQuota(env, CORS_HEADERS);
  }
  if (adminApi === "/api/debug/inference" && request.method === "POST") {
    return handleAdminDebugInference(request, env, CORS_HEADERS, ctx);
  }
  if (adminApi === "/api/logs" && request.method === "GET") {
    const after = Number(url.searchParams.get("after") ?? request.headers.get("last-event-id") ?? 0) || 0;
    return handleAdminLogs(CORS_HEADERS, after);
  }
  if (adminApi === "/api/logs/stream" && request.method === "GET") {
    const after = Number(url.searchParams.get("after") ?? request.headers.get("last-event-id") ?? 0) || 0;
    return handleAdminLogStream(CORS_HEADERS, after);
  }
  if (adminApi === "/api/update/check" && request.method === "GET") {
    return handleWorkerCheckUpdate(request, env, CORS_HEADERS);
  }
  if (adminApi === "/api/update/verify-token" && request.method === "POST") {
    return handleWorkerVerifyToken(request, env, CORS_HEADERS);
  }
  if (adminApi === "/api/update/apply" && request.method === "POST") {
    return handleWorkerApplyUpdate(request, env, CORS_HEADERS);
  }
  const normPath = base && url.pathname.startsWith(base) ? url.pathname.slice(base.length) : url.pathname;
  if (normPath === "/og-image.png" || normPath === "/og-image" || url.pathname.endsWith("/og-image.png") || url.pathname.endsWith("/OpenCode2API_Banner.png")) {
    const bytes = base64ToUint8Array(BANNER_PNG_BASE64);
    return new Response(bytes, {
      headers: {
        "Content-Type": "image/png",
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=86400",
        ...CORS_HEADERS
      }
    });
  }
  if (normPath === "/og-image.webp" || url.pathname.endsWith("/og-image.webp") || url.pathname.endsWith("/OpenCode2API_Banner.webp")) {
    const bytes = base64ToUint8Array(BANNER_WEBP_BASE64);
    return new Response(bytes, {
      headers: {
        "Content-Type": "image/webp",
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=86400",
        ...CORS_HEADERS
      }
    });
  }
  if (normPath === "/apple-touch-icon.png" || url.pathname.endsWith("/apple-touch-icon.png")) {
    const bytes = base64ToUint8Array(APPLE_TOUCH_ICON_PNG_BASE64);
    return new Response(bytes, {
      headers: {
        "Content-Type": "image/png",
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=86400",
        ...CORS_HEADERS
      }
    });
  }
  if (normPath === "/favicon.ico" || url.pathname.endsWith("/favicon.ico")) {
    const bytes = base64ToUint8Array(FAVICON_ICO_BASE64);
    return new Response(bytes, {
      headers: {
        "Content-Type": "image/x-icon",
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=86400",
        ...CORS_HEADERS
      }
    });
  }
  if (normPath === "/favicon.svg" || url.pathname.endsWith("/favicon.svg")) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256"><path d="M 16.713 140.619 A 112 112 0 0 1 125.392 16.030 L 107.759 98.989 A 52.557 52.557 0 0 1 56.350 140.619 Z M 137.676 16.419 A 112 112 0 0 1 239.287 140.619 L 153.837 140.619 A 34.464 34.464 0 0 1 120.125 98.989 Z M 80.076 229.229 A 112 112 0 0 1 18.761 152.715 L 53.779 152.715 A 34.464 34.464 0 0 1 87.491 194.345 Z M 237.239 152.715 A 112 112 0 0 1 91.455 233.870 L 99.857 194.345 A 52.557 52.557 0 0 1 151.266 152.715 Z" fill="#FFFFFF" fill-rule="evenodd"/></svg>`;
    return new Response(svg, {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=86400",
        ...CORS_HEADERS
      }
    });
  }
  if (isWebUIPath(url.pathname, env)) {
    if (!webuiEnabled(env)) {
      return jsonResponse({ error: { message: "not found" } }, 404);
    }
    return new Response(WEBUI_HTML, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        ...CORS_HEADERS
      }
    });
  }
  if (url.pathname === "/") {
    const payload2 = { name: "OpenCode2API", status: "ok", version: APP_VERSION };
    return jsonResponse(payload2);
  }
  if (url.pathname === "/v1/health" || url.pathname === "/healthz") {
    return jsonResponse({ status: "ok", version: APP_VERSION });
  }
  if (url.pathname === "/v1/unlimited/doctor" && request.method === "GET") {
    if (!authorized(request, env)) {
      return unauthorized();
    }
    return jsonResponse(await handleWorkerDoctor());
  }
  if (url.pathname === "/v1/unlimited/hop" && request.method === "POST") {
    if (!authorized(request, env)) {
      return unauthorized();
    }
    return jsonResponse(await handleWorkerHop());
  }
  if (url.pathname === "/v1/models") {
    if (!authorized(request, env)) {
      return unauthorized();
    }
    return handleWorkerModelsResponse(env, CORS_HEADERS);
  }
  const protocol = protocolFor(url.pathname);
  if (protocol === void 0) {
    return jsonResponse({ error: { message: "not found" } }, 404);
  }
  if (!authorized(request, env)) {
    return unauthorized();
  }
  const text = await request.text();
  let payload;
  try {
    const parsed = JSON.parse(text);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return errorResponse(protocol, 400, "request body must be a JSON object", "invalid_request_error");
    }
    payload = parsed;
  } catch {
    return errorResponse(protocol, 400, "request body must be a JSON object", "invalid_request_error");
  }
  const model = typeof payload["model"] === "string" ? payload["model"] : "";
  if (model === "") {
    return errorResponse(protocol, 400, "model is required", "invalid_request_error");
  }
  const ids = deriveRequestIDs(
    headersToDict(request.headers),
    payload,
    "worker"
  );
  const metrics = getWorkerMetrics();
  metrics.enter();
  const started = Date.now();
  addWorkerLog("info", `POST ${url.pathname} (model: ${model})`, "router");
  let status = 500;
  try {
    const response = await forwardWithUnlimitedGuard(env, protocol, payload, ids, CORS_HEADERS);
    status = response.status;
    const duration = Date.now() - started;
    addWorkerLog(
      status >= 400 ? "warn" : "info",
      `POST ${url.pathname} -> ${status} (${duration}ms)`,
      "router"
    );
    return response;
  } catch (err) {
    status = 502;
    const errMsg = err instanceof Error ? err.message : String(err);
    addWorkerLog("error", `POST ${url.pathname} failed: ${errMsg}`, "router");
    throw err;
  } finally {
    metrics.leave();
    const duration = Date.now() - started;
    const isSuccess = status >= 200 && status < 400;
    metrics.record(url.pathname, status, duration, {
      modelAlias: "",
      model,
      tier: "zen",
      protocol,
      request: ids.request,
      session: ids.session,
      keyId: "",
      channel: "worker",
      anonymous: true,
      proxy: "cloudflare-worker",
      attempts: 1,
      legs: [],
      stop: "",
      tail: "",
      stream: payload["stream"] === true,
      serverKeyId: "",
      shaped: false,
      toolAlias: "",
      usage: void 0,
      usageReported: false,
      attemptOutcome: isSuccess ? "success" : "failed",
      outcome: isSuccess ? "success" : "failed"
    });
    scheduleWorkerStateSave(env, ctx);
  }
}
function authorized(request, env) {
  const expected = env.API_KEY ?? "";
  if (expected === "") {
    return true;
  }
  const header = request.headers.get("x-api-key");
  if (header !== null && constantTimeStringEquals2(header, expected)) {
    return true;
  }
  const authorization = request.headers.get("authorization");
  if (authorization === null) {
    return false;
  }
  return authorization.toLowerCase().startsWith("bearer ") && constantTimeStringEquals2(authorization.slice(7).trim(), expected);
}
function constantTimeStringEquals2(left, right) {
  if (left.length !== right.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) {
    diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }
  return diff === 0;
}
var WEBUI_ROUTES = /* @__PURE__ */ new Set([
  "dashboard",
  "overview",
  "models",
  "keys",
  "quota",
  "playground",
  "config",
  "logs",
  "account"
]);
function getWebUIBasePath(env) {
  const configured = (env.WEBUI_PATH ?? env.ADMIN_PATH ?? "/").trim();
  if (!configured || configured === "/") return "";
  const base = configured.startsWith("/") ? configured : "/" + configured;
  return base.replace(/\/+$/, "");
}
function isWebUIPath(pathname, env) {
  const base = getWebUIBasePath(env);
  if (!base) {
    if (pathname === "/" || pathname === "/index.html") return true;
    const segment = pathname.replace(/^\/+/, "").split("/")[0] ?? "";
    return WEBUI_ROUTES.has(segment);
  }
  if (pathname === base || pathname === base + "/" || pathname === base + "/index.html") {
    return true;
  }
  if (pathname.startsWith(base + "/")) {
    const subpath = pathname.slice(base.length + 1);
    const segment = subpath.replace(/^\/+/, "").split("/")[0] ?? "";
    return WEBUI_ROUTES.has(segment);
  }
  return false;
}
function webuiEnabled(env) {
  return (env.WEBUI_ENABLED ?? "true").toLowerCase() !== "false";
}
function base64ToUint8Array(base64) {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}
export {
  canonicalSessionID,
  index_default as default,
  randomID
};
