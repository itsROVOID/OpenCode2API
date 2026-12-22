import type { Protocol } from "../types/config.js";
import type { RequestIDs } from "../protocol/identity.js";
import { isV1Upstream } from "../protocol/lanes.js";
import { prepareAnonymousBody } from "../protocol/tools.js";
import { buildUpstreamRequest } from "../protocol/upstream-request.js";
import { convertRequest } from "../protocol/convert.js";
import { sha256Hex } from "../protocol/sha256.js";
import {
  BUILTIN_FREE_MODELS,
  isGroupAlias,
  resolveOpenCodeFreeModel,
} from "../unlimited/kilo.js";

const DEFAULT_ZEN = "https://opencode.ai/zen";
const DEFAULT_GO = "https://opencode.ai/zen/go";
const DEFAULT_ANONYMOUS = "https://opencode.ai/inference";
const ANONYMOUS_TOKEN = "public";

export interface UpstreamCandidate {
  readonly kind: "opencode";
  readonly baseURL: string;
  readonly key: string;
  readonly modelOverride?: string | undefined;
}

export interface WorkerCandidateEnv {
  OPENCODE_GO_KEYS?: string;
  OPENCODE_ZEN_KEYS?: string;
  UPSTREAM_GO?: string;
  UPSTREAM_ZEN?: string;
  UPSTREAM_ANONYMOUS?: string;
  // Legacy Kilo gate is no longer part of the proxy chain: UPSTREAM_KILO /
  // KILO_API_KEYS are accepted but ignored (no kilo fallback).
  /** @deprecated Kilo gateway gate, accepted but ignored. */
  UPSTREAM_KILO?: string;
  /** @deprecated Kilo API keys, accepted but ignored. */
  KILO_API_KEYS?: string;
}

export function candidateId(c: UpstreamCandidate): string {
  const keyTag = sha256Hex(c.key).slice(0, 12);
  return `${c.kind}|${c.baseURL}|${keyTag}|${c.modelOverride ?? ""}`;
}

export function parseCandidateKeys(raw: string | undefined): string[] {
  if (raw === undefined || raw === "") return [];
  return raw
    .split(/[,\n]/)
    .map((k) => k.trim())
    .filter(Boolean);
}

export function collectCandidates(
  env: WorkerCandidateEnv,
  requestedModel = "",
  _requireMultimodal = false,
): UpstreamCandidate[] {
  const goKeys = parseCandidateKeys(env.OPENCODE_GO_KEYS);
  const zenKeys = parseCandidateKeys(env.OPENCODE_ZEN_KEYS);
  const goBase = env.UPSTREAM_GO ?? DEFAULT_GO;
  const zenBase = env.UPSTREAM_ZEN ?? DEFAULT_ZEN;
  const anonBase = env.UPSTREAM_ANONYMOUS ?? DEFAULT_ANONYMOUS;

  const candidates: UpstreamCandidate[] = [
    ...goKeys.map((key) => ({ kind: "opencode" as const, baseURL: goBase, key })),
    ...zenKeys.map((key) => ({ kind: "opencode" as const, baseURL: zenBase, key })),
  ];

  const cleanRequested = requestedModel.trim().toLowerCase();
  const ocModel = requestedModel !== "" ? resolveOpenCodeFreeModel(requestedModel) : undefined;
  const isBuiltinFree = (BUILTIN_FREE_MODELS as readonly string[]).includes(cleanRequested);
  const isFreeAlias = ocModel !== undefined && ocModel.toLowerCase() !== cleanRequested;
  const isFree =
    cleanRequested.includes("free") ||
    isBuiltinFree ||
    isGroupAlias(cleanRequested) ||
    isFreeAlias;

  const ocAnonCandidate: UpstreamCandidate = {
    kind: "opencode",
    baseURL: anonBase,
    key: ANONYMOUS_TOKEN,
    modelOverride: ocModel,
  };
  const ocZenCandidate: UpstreamCandidate | undefined =
    anonBase.replace(/\/+$/, "").toLowerCase() !== zenBase.replace(/\/+$/, "").toLowerCase()
      ? {
          kind: "opencode",
          baseURL: zenBase,
          key: ANONYMOUS_TOKEN,
          modelOverride: ocModel,
        }
      : undefined;

  if (isFree) {
    return [
      ocAnonCandidate,
      ...(ocZenCandidate !== undefined ? [ocZenCandidate] : []),
      ...candidates,
    ];
  }

  candidates.push(ocAnonCandidate);
  if (ocZenCandidate !== undefined) {
    candidates.push(ocZenCandidate);
  }
  return candidates;
}

export function inferProtocol(model: string): Protocol | undefined {
  const m = model.toLowerCase();
  if (m.includes("decision") || m.startsWith("jev-")) return "systemone";
  if (
    m.includes("crouton") ||
    m.includes("gpt-") ||
    m.includes("muse") ||
    m.startsWith("grok-") ||
    m.startsWith("subq-savant")
  ) {
    return "responses";
  }
  if (m.includes("claude-")) return "anthropic";
  if (m.startsWith("qwen3.8-max") || m.startsWith("qwen3.8-omni")) return "chat";
  if (m.includes("qwen3")) return "anthropic";
  return undefined;
}

export function prepareCandidateRequest(
  candidate: UpstreamCandidate,
  protocol: Protocol,
  payload: Record<string, unknown>,
  ids: RequestIDs,
  _clientWantsStream: boolean,
): {
  request: ReturnType<typeof buildUpstreamRequest>;
  upstreamProtocol: Protocol;
  alias: string;
} {
  const effectivePayload =
    candidate.modelOverride !== undefined && candidate.key === ANONYMOUS_TOKEN
      ? { ...payload, model: candidate.modelOverride }
      : payload;
  const targetProtocol =
    inferProtocol(String(effectivePayload["model"] ?? "")) ?? protocol;
  const converted =
    targetProtocol !== protocol
      ? convertRequest(protocol, targetProtocol, effectivePayload)
      : effectivePayload;
  const rawBody = JSON.stringify(converted);
  const shaped = prepareAnonymousBody(
    rawBody,
    targetProtocol,
    isV1Upstream(candidate.baseURL),
  );
  return {
    request: buildUpstreamRequest(
      candidate.baseURL,
      targetProtocol,
      shaped.body,
      ids,
      candidate.key,
    ),
    upstreamProtocol: targetProtocol,
    alias: shaped.alias,
  };
}
