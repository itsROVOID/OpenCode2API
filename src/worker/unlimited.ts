import type { Protocol } from "../types/config.js";
import type { RequestIDs } from "../protocol/identity.js";
import { boolAt } from "../protocol/json-util.js";
import {
  CandidateCircuitBreaker,
  DEFAULT_AAAA_POOL,
  MAX_BOUNDED_WAIT_MS,
  MAX_HOP_TRIES,
  UnlimitedGuard,
  buildDoctorReport,
  buildEdgeFetchInit,
  computeJitteredWaitMs,
  hasMultimodalContent,
  isQuotaWall,
  normalizeUnlimitedResponse,
  resolveEdgePool,
  type DoctorReport,
} from "../unlimited/index.js";
import type {
  UpstreamCandidate,
  WorkerCandidateEnv,
} from "./unlimited-candidates.js";
import {
  candidateId,
  collectCandidates,
  prepareCandidateRequest,
} from "./unlimited-candidates.js";

export type WorkerUnlimitedEnv = WorkerCandidateEnv;
export type { UpstreamCandidate };
export { collectCandidates };

export interface HopResponse {
  readonly status: "rotated";
  readonly old_edge: string;
  readonly new_edge: string;
  readonly prefix64: string;
  readonly session: string;
  readonly machine_id: string;
  readonly hops: number;
  readonly blacklisted_count: number;
}

let workerGuardInstance: UnlimitedGuard | undefined;
const workerBreaker = new CandidateCircuitBreaker();

export function getWorkerGuard(): UnlimitedGuard {
  if (workerGuardInstance === undefined) {
    workerGuardInstance = new UnlimitedGuard(DEFAULT_AAAA_POOL, "worker");
  }
  return workerGuardInstance;
}

export function getWorkerCircuitBreaker(): CandidateCircuitBreaker {
  return workerBreaker;
}

export function resetWorkerCircuitBreaker(): void {
  workerBreaker.clear();
}

export async function handleWorkerDoctor(
  fetchImpl: typeof fetch = fetch,
): Promise<DoctorReport> {
  const guard = getWorkerGuard();
  const pool = await resolveEdgePool(fetchImpl);
  guard.setPool(pool);
  return buildDoctorReport(guard, fetchImpl, "cloudflare-worker");
}

export async function handleWorkerHop(
  fetchImpl: typeof fetch = fetch,
): Promise<HopResponse> {
  const guard = getWorkerGuard();
  const oldEdge = guard.current().edge;
  const pool = await resolveEdgePool(fetchImpl);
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
    blacklisted_count: snap.blacklist.length,
  };
}

export interface ForwardUnlimitedOptions {
  sleepFn?: (ms: number) => Promise<void>;
  nowFn?: () => number;
}

// forwardWithUnlimitedGuard sends the completion request through the
// self-healing guard, rotating across candidates on quota wall, 404, or 5xx.
export async function forwardWithUnlimitedGuard(
  env: WorkerUnlimitedEnv,
  protocol: Protocol,
  payload: Record<string, unknown>,
  initialIDs: RequestIDs,
  corsHeaders: Record<string, string>,
  fetchImpl: typeof fetch = fetch,
  options?: ForwardUnlimitedOptions,
): Promise<Response> {
  const guard = getWorkerGuard();
  const nowFn = options?.nowFn ?? Date.now;
  const sleepFn =
    options?.sleepFn ??
    ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const requestedModel =
    typeof payload["model"] === "string" ? payload["model"] : "beam-free";
  const clientWantsStream = boolAt(payload, "stream") === true;
  const requireMultimodal = hasMultimodalContent(payload);
  const rawCandidates = collectCandidates(env, requestedModel, requireMultimodal);

  const initialNow = nowFn();
  let ready = rawCandidates.filter((c) => !workerBreaker.isCooling(candidateId(c), initialNow));
  if (ready.length === 0) {
    const earliest = workerBreaker.earliestCooldownMs(rawCandidates, candidateId, initialNow);
    if (earliest > MAX_BOUNDED_WAIT_MS) {
      const retryAfterSec = Math.max(1, Math.ceil(earliest / 1000));
      const headers = new Headers({
        "Content-Type": "application/json",
        "Retry-After": String(retryAfterSec),
        "x-request-id": initialIDs.request,
        "x-opencode-edge": guard.current().edge,
        "x-opencode-hops": String(guard.snapshot().hops),
      });
      for (const [name, value] of Object.entries(corsHeaders)) headers.set(name, value);
      return new Response(
        JSON.stringify({
          error: {
            message: "Upstream rate limit cooldown active. Retry later.",
            type: "rate_limit_error",
            param: null,
            code: "rate_limit_exceeded",
          },
        }),
        { status: 429, headers },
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
      if (probe !== undefined) {
        ready = [probe];
      }
    }
  }

  const attemptList = ready.slice(0, MAX_HOP_TRIES);
  const maxHops = Math.max(0, attemptList.length - 1);

  const guarded = await guard.executeWithGuard(async (lane, attempt) => {
    const activeIDs = attempt === 1 ? initialIDs : lane.ids;
    const candidate = attemptList[attempt - 1];
    if (candidate === undefined) {
      const empty = new Response(
        JSON.stringify({
          error: {
            message: "no upstream candidates available",
            type: "upstream_error",
            param: null,
            code: null,
          },
        }),
        { status: 502, headers: { "Content-Type": "application/json" } },
      );
      return {
        status: 502,
        bodyPreview: "",
        value: { response: empty, ids: activeIDs, edge: lane.edge },
      };
    }
    const cid = candidateId(candidate);

    const { request, upstreamProtocol, alias } = prepareCandidateRequest(
      candidate,
      protocol,
      payload,
      activeIDs,
      clientWantsStream,
    );
    const init =
      candidate.kind === "opencode"
        ? buildEdgeFetchInit(
            { method: "POST", headers: request.headers, body: request.body },
            lane.edge,
          )
        : { method: "POST", headers: request.headers, body: request.body };

    const response = await fetchImpl(request.url, init);
    if (response.status >= 200 && response.status < 300) {
      workerBreaker.recordSuccess(cid, response.headers, nowFn());
      const normalized = await normalizeUnlimitedResponse(
        response,
        upstreamProtocol,
        protocol,
        requestedModel,
        alias,
        clientWantsStream,
      );
      return {
        status: normalized.status,
        bodyPreview: "",
        value: { response: normalized, ids: activeIDs, edge: lane.edge },
      };
    }
    const errorText = await response.text();
    const isAnon =
      candidate.key === "public" ||
      candidate.key === "public-token";
    const quotaHit = isQuotaWall(response.status, errorText);
    const shouldCooldown =
      quotaHit ||
      response.status >= 500 ||
      (response.status === 404 && candidate.modelOverride !== undefined) ||
      ((isAnon || candidate.kind === "kilo") &&
        (response.status === 401 || response.status === 403));
    const shouldRotate =
      shouldCooldown ||
      response.status === 404 ||
      ((isAnon || candidate.kind === "kilo") && response.status === 400);
    if (shouldCooldown) {
      workerBreaker.recordFailure(cid, response.status, response.headers, errorText, nowFn());
    }
    const rebuilt = new Response(errorText, {
      status: response.status,
      headers: response.headers,
    });
    return {
      status: shouldRotate ? 429 : response.status,
      bodyPreview: shouldRotate ? errorText || "QuotaExceeded" : errorText,
      burnEdge: candidate.kind === "opencode",
      value: { response: rebuilt, ids: activeIDs, edge: lane.edge },
    };
  }, maxHops);

  const { response, ids, edge } = guarded.value;
  const headers = new Headers(response.headers);
  if (response.status === 429 && !headers.has("retry-after")) {
    const retryMs = workerBreaker.earliestCooldownMs(rawCandidates, candidateId, nowFn());
    if (retryMs > 0) {
      headers.set("retry-after", String(Math.max(1, Math.ceil(retryMs / 1000))));
    }
  }
  headers.set("x-request-id", ids.request);
  headers.set("x-opencode-edge", edge);
  headers.set("x-opencode-hops", String(guard.snapshot().hops));
  for (const [name, value] of Object.entries(corsHeaders)) headers.set(name, value);
  return new Response(response.body, { status: response.status, headers });
}
