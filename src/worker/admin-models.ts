import { BUILTIN_FREE_MODELS } from "../unlimited/index.js";
import { getBuiltinMetadata } from "./models.js";
import { fingerprintSecret, maskSecret } from "../config/secrets.js";
import { parseWorkerKeys } from "./admin-keys.js";
import {
  type DiscoveredModelEntry,
  type CatalogStats,
  resolveProviderName,
  fetchTierModels,
} from "./admin-models-types.js";
import type { DiscoveredModelsResult } from "../proxy/model-metadata.js";

export { type DiscoveredModelEntry, type CatalogStats };

let modelsCache:
  | {
      models: DiscoveredModelEntry[];
      catalog: CatalogStats;
      keys: { zen: unknown[]; go: unknown[] };
      fetchedAt: number;
    }
  | undefined;

export async function getOrDiscoverWorkerModels(
  env: Record<string, string | undefined>,
  force = false,
): Promise<{
  models: DiscoveredModelEntry[];
  catalog: CatalogStats;
  keys: { zen: unknown[]; go: unknown[] };
}> {
  if (!force && modelsCache && Date.now() - modelsCache.fetchedAt < 300_000) {
    return modelsCache;
  }

  const { zenKeys, goKeys } = parseWorkerKeys(env);
  const zenBase = env.UPSTREAM_ZEN ?? "https://opencode.ai/zen";
  const goBase = env.UPSTREAM_GO ?? "https://opencode.ai/zen/go";

  let zenDiscovered: DiscoveredModelsResult = {
    ids: [],
    models: [],
  };
  let goDiscovered: DiscoveredModelsResult = {
    ids: [],
    models: [],
  };

  const fetches: Promise<void>[] = [];
  if (zenKeys.length > 0) {
    fetches.push(
      fetchTierModels(zenBase, zenKeys[0]!)
        .then((res) => {
          zenDiscovered = res;
        })
        .catch(() => {}),
    );
  }
  if (goKeys.length > 0) {
    fetches.push(
      fetchTierModels(goBase, goKeys[0]!)
        .then((res) => {
          goDiscovered = res;
        })
        .catch(() => {}),
    );
  }

  if (fetches.length > 0) {
    await Promise.all(fetches);
  }

  const zenSet = new Set(zenDiscovered.ids);
  const goSet = new Set(goDiscovered.ids);
  const modelMap = new Map<string, DiscoveredModelEntry>();

  for (const item of zenDiscovered.models) {
    const isFree =
      item.id.includes("free") ||
      (BUILTIN_FREE_MODELS as readonly string[]).includes(item.id);
    const proto = item.protocol ?? (item.id.includes("crouton") ? "responses" : "chat");
    modelMap.set(item.id, {
      id: item.id,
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
      metadata: item.metadata,
    });
  }

  for (const item of goDiscovered.models) {
    const isFree =
      item.id.includes("free") ||
      (BUILTIN_FREE_MODELS as readonly string[]).includes(item.id);
    const proto = item.protocol ?? (item.id.includes("crouton") ? "responses" : "chat");
    const existing = modelMap.get(item.id);
    if (existing) {
      existing.availableGo = true;
    } else {
      modelMap.set(item.id, {
        id: item.id,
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
        route_error:
          goKeys.length > 0 || isFree
            ? ""
            : `model "${item.id}" is not available in the configured Zen or Go pools`,
        routeError:
          goKeys.length > 0 || isFree
            ? ""
            : `model "${item.id}" is not available in the configured Zen or Go pools`,
        provider: resolveProviderName(item.id),
        context_window: item.metadata.contextWindow,
        context_length: item.metadata.contextWindow,
        input_modalities: item.metadata.inputModalities,
        output_modalities: item.metadata.outputModalities,
        tool_call: item.metadata.toolCall,
        reasoning: item.metadata.reasoning,
        structured_output: item.metadata.structuredOutput,
        metadata: item.metadata,
      });
    }
  }

  for (const id of BUILTIN_FREE_MODELS) {
    if (!modelMap.has(id)) {
      const meta = getBuiltinMetadata(id);
      const proto = id.includes("crouton") ? "responses" : "chat";
      const isKilo = id.includes("/");
      modelMap.set(id, {
        id,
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
        metadata: meta,
      });
    }
  }

  const allModels = Array.from(modelMap.values());
  const zenCount =
    zenDiscovered.ids.length > 0
      ? zenDiscovered.ids.length
      : zenKeys.length > 0
      ? allModels.filter((m) => m.availableZen).length
      : 0;
  const goCount =
    goDiscovered.ids.length > 0
      ? goDiscovered.ids.length
      : goKeys.length > 0
      ? allModels.filter((m) => m.availableGo).length
      : 0;
  const exposedCount = allModels.filter((m) => !m.route_error).length;

  const catalog: CatalogStats = {
    zen: zenCount,
    go: goCount,
    total: allModels.length,
    exposed: exposedCount,
    stale: false,
  };

  const keys = {
    zen: zenKeys.map((k, i) => ({
      id: fingerprintSecret(k),
      tier: "zen",
      display: maskSecret(k),
      index: i,
      failures: 0,
    })),
    go: goKeys.map((k, i) => ({
      id: fingerprintSecret(k),
      tier: "go",
      display: maskSecret(k),
      index: i,
      failures: 0,
    })),
  };

  modelsCache = { models: allModels, catalog, keys, fetchedAt: Date.now() };
  return modelsCache;
}

export async function handleAdminModels(
  env: Record<string, string | undefined>,
  corsHeaders: Record<string, string>,
): Promise<Response> {
  const result = await getOrDiscoverWorkerModels(env);
  return new Response(
    JSON.stringify({
      models: result.models,
      keys: result.keys,
      metadata: { ready: true, models: result.models.length, stale: false },
      catalog: result.catalog,
      last_inference: null,
    }) + "\n",
    {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    },
  );
}

export async function handleAdminSyncModels(
  env: Record<string, string | undefined>,
  corsHeaders: Record<string, string>,
): Promise<Response> {
  const result = await getOrDiscoverWorkerModels(env, true);
  return new Response(
    JSON.stringify({ synced: true, count: result.catalog.total }) + "\n",
    {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    },
  );
}
