import { maskSecret } from "../config/secrets.js";

export function parseWorkerKeys(env: Record<string, string | undefined>): {
  clientKeys: string[];
  zenKeys: string[];
  goKeys: string[];
} {
  const parseList = (val: string | undefined): string[] =>
    (val ?? "").split(/[,\n]/).map((k) => k.trim()).filter(Boolean);

  const clientKeysRaw = parseList(
    env.API_KEY ?? env.API_KEYS ?? env.OPENCODE2API_SERVER_KEY ?? env.SERVER_KEYS ?? env.SERVER_KEY,
  );
  const explicitZen = parseList(
    env.OPENCODE_ZEN_KEYS ?? env.OPENCODE_ZEN_KEY ?? env.ZEN_KEYS ?? env.ZEN_KEY,
  );
  const explicitGo = parseList(
    env.OPENCODE_GO_KEYS ?? env.OPENCODE_GO_KEY ?? env.GO_KEYS ?? env.GO_KEY,
  );
  const generic = parseList(env.OPENCODE_KEYS ?? env.OPENCODE_KEY);
  const autoZen = generic.filter((k) => {
    const l = k.toLowerCase();
    return l.startsWith("oc_sk_") || l.includes("zen");
  });
  const autoGo = generic.filter((k) => k.toLowerCase().includes("go"));

  return {
    clientKeys: clientKeysRaw,
    zenKeys: Array.from(new Set([...explicitZen, ...autoZen])),
    goKeys: Array.from(new Set([...explicitGo, ...autoGo])),
  };
}

export function handleAdminApiKeys(
  env: Record<string, string | undefined>,
  corsHeaders: Record<string, string>,
): Response {
  const { clientKeys: clientKeysRaw, zenKeys: zenKeysRaw, goKeys: goKeysRaw } =
    parseWorkerKeys(env);

  const clientKeys = clientKeysRaw.map((key, index) => ({
    id: `worker-client-${index + 1}`,
    name: `Env Key ${index + 1}`,
    display: maskSecret(key),
    enabled: true,
    source: "env",
    deletable: false,
    usage: { lifetime: { requests: 0 }, last_hour: { requests: 0 } },
  }));

  const zenKeys = zenKeysRaw.map((key, index) => ({
    id: `worker-zen-${index + 1}`,
    tier: "zen",
    name: `Env Zen Key ${index + 1}`,
    display: maskSecret(key),
    enabled: true,
    source: "env",
    deletable: false,
  }));

  const goKeys = goKeysRaw.map((key, index) => ({
    id: `worker-go-${index + 1}`,
    tier: "go",
    name: `Env Go Key ${index + 1}`,
    display: maskSecret(key),
    enabled: true,
    source: "env",
    deletable: false,
  }));

  return new Response(
    JSON.stringify({ keys: clientKeys, upstream_keys: [...zenKeys, ...goKeys] }) + "\n",
    {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    },
  );
}
