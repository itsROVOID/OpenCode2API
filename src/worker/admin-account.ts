import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  SESSION_MAX_AGE_SECONDS,
  sessions,
  randomToken,
  constantTimeStringEquals,
  getValidSession,
  getExpectedPass,
  getExpectedUser,
  setDynamicCredentials,
  createSignedSessionToken,
  getSessionSecret,
} from "./session.js";

// handleAdminAccount updates worker admin credentials and issues a fresh session.
export async function handleAdminAccount(
  request: Request,
  env: Record<string, string | undefined>,
  corsHeaders: Record<string, string>,
): Promise<Response> {
  const session = getValidSession(request);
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
  if (!constantTimeStringEquals(currentPass, expectedPass)) {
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

  setDynamicCredentials(
    usernameInput !== "" ? usernameInput : undefined,
    newPassword !== "" ? newPassword : undefined,
  );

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

  const headers = new Headers(corsHeaders);
  headers.set(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  );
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
