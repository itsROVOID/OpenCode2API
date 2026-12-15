import { fingerprintSecret, maskSecret } from "../config/secrets.js";
import { parseWorkerKeys } from "./admin-keys.js";

function jsonResp(data: unknown, status: number, cors: Record<string, string>): Response {
  return new Response(JSON.stringify(data) + "\n", {
    status,
    headers: { "Content-Type": "application/json", ...cors },
  });
}

export function handleAdminQuota(
  env: Record<string, string | undefined>,
  corsHeaders: Record<string, string>,
): Response {
  const { goKeys } = parseWorkerKeys(env);
  const goBase = env.UPSTREAM_GO ?? "https://opencode.ai/zen/go";
  const accounts = goKeys.map((key, index) => ({
    id: fingerprintSecret(key),
    name: `Go Account ${index + 1}`,
    key,
    display: maskSecret(key),
    status: "active",
    windows: {},
  }));

  return jsonResp(
    {
      models: [],
      accounts,
      scope: "shared_subscription",
      source: `${goBase.replace(/\/+$/, "")}/v1/usage`,
      cache_seconds: 60,
      note:
        "OpenCode returns a shared subscription quota; multiple Go keys may belong to the same plan and cannot be added up.",
    },
    200,
    corsHeaders,
  );
}
