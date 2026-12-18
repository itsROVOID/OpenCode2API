import {
  SESSION_COOKIE,
  CRED_COOKIE,
  SESSION_TTL_MS,
  SESSION_MAX_AGE_SECONDS,
  sessions,
  randomToken,
  constantTimeStringEquals,
  getValidSession,
  getExpectedPass,
  getExpectedUser,
  getDynamicPasswordHash,
  getDynamicPassSalt,
  getDynamicSessionSecret,
  setDynamicCredentials,
  setDynamicSessionSecret,
  createSignedSessionToken,
  createSignedCredentialToken,
  hmacSha256,
  getSessionSecret,
  isSecureRequest,
  buildCookie,
} from "./session.js";

import { saveWorkerAuth, type WorkerStateEnv } from "./state-store.js";

// handleAdminAccount updates worker admin credentials and issues a fresh session.
export async function handleAdminAccount(
  request: Request,
  env: Record<string, string | undefined>,
  corsHeaders: Record<string, string>,
): Promise<Response> {
  const session = getValidSession(request, env);
  if (!session) {
    return new Response(
      JSON.stringify({ error: { message: "Session invalid or expired" } }) + "\n",
      {
        status: 401,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    );
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return new Response(
      JSON.stringify({
        error: { code: "invalid_request", message: "request body must be a JSON object" },
      }) + "\n",
      {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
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
        error: { code: "verification_failed", message: "current password is incorrect" },
      }) + "\n",
      {
        status: 403,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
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
    usernameInput !== "" ? usernameInput : undefined,
    newPassword !== "" ? newPassword : undefined,
    nextHash,
    nextVer,
  );
  if (nextHash) {
    await saveWorkerAuth(env as WorkerStateEnv, {
      username: effectiveUsername,
      passHash: nextHash,
      credVersion: nextVer,
      sessionSecret: nextSecret,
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
    expires,
  });

  const secure = isSecureRequest(request);
  const headers = new Headers(corsHeaders);
  headers.append(
    "Set-Cookie",
    buildCookie(SESSION_COOKIE, token, SESSION_MAX_AGE_SECONDS, secure),
  );
  if (nextHash && baseSecret && !env?.ADMIN_PASSWORD && !env?.WEBUI_PASSWORD) {
    const credToken = createSignedCredentialToken(effectiveUsername, nextHash, baseSecret, nextVer);
    headers.append(
      "Set-Cookie",
      buildCookie(CRED_COOKIE, credToken, 31536000, secure),
    );
  }
  headers.set("Content-Type", "application/json");

  return new Response(
    JSON.stringify({
      updated: true,
      username: effectiveUsername,
      csrf_token: csrf,
      expires_in: 86400,
    }) + "\n",
    { status: 200, headers },
  );
}
