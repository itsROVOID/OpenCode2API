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

const ANONYMOUS_CREDENTIAL = "public";

function mergeDiscovered(
  target: Map<string, DiscoveredModelsResult["models"][number]>,
  incoming: DiscoveredModelsResult,
): void {
  for (const m of incoming.models) {
    if (!target.has(m.id)) {
      target.set(m.id, m);
    }
  }
}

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

  const zenMap = new Map<string, DiscoveredModelsResult["models"][number]>();
  const goMap = new Map<string, DiscoveredModelsResult["models"][number]>();
  const errors: string[] = [];
  let successes = 0;

  const fetches: Promise<void>[] = [];
  const zenCreds = Array.from(new Set([...zenKeys, ANONYMOUS_CREDENTIAL]));
  for (const key of zenCreds) {
    fetches.push(
      fetchTierModels(zenBase, key)
        .then((res) => {
          mergeDiscovered(zenMap, res);
          successes++;
        })
        .catch((err) => {
          errors.push(`zen: ${err instanceof Error ? err.message : String(err)}`);
        }),
    );
  }
  for (const key of goKeys) {
    fetches.push(
      fetchTierModels(goBase, key)
        .then((res) => {
          mergeDiscovered(goMap, res);
          successes++;
        })
        .catch((err) => {
          errors.push(`go: ${err instanceof Error ? err.message : String(err)}`);
        }),
    );
  }

  if (fetches.length > 0) {
    await Promise.all(fetches);
  }
  if (force && fetches.length > 0 && successes === 0) {
    throw new Error(errors[0] || "Failed to sync models from upstream");
  }

  const zenDiscovered: DiscoveredModelsResult = {
    ids: Array.from(zenMap.keys()),
    models: Array.from(zenMap.values()),
  };
  const goDiscovered: DiscoveredModelsResult = {
    ids: Array.from(goMap.keys()),
    models: Array.from(goMap.values()),
  };

  const zenSet = new Set(zenDiscovered.ids);
  const goSet = new Set(goDiscovered.ids);
  const modelMap = new Map<string, DiscoveredModelEntry>();

  for (const item of zenDiscovered.models) {
    const isFree =
      item.isFree === true ||
      (item.isFree !== false &&
        (item.id.includes("free") ||
          (BUILTIN_FREE_MODELS as readonly string[]).includes(item.id)));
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
      metadata: item.metadata,
    });
  }

  for (const item of goDiscovered.models) {
    const isFree =
      item.isFree === true ||
      (item.isFree !== false &&
        (item.id.includes("free") ||
          (BUILTIN_FREE_MODELS as readonly string[]).includes(item.id)));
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
          metadata: meta,
        });
      }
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
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        ...corsHeaders,
      },
    },
  );
}

export async function handleAdminSyncModels(
  env: Record<string, string | undefined>,
  corsHeaders: Record<string, string>,
): Promise<Response> {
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
        last_inference: null,
      }) + "\n",
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          ...corsHeaders,
        },
      },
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
          ...corsHeaders,
        },
      },
    );
  }
}
