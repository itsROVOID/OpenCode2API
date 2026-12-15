import type { Protocol } from "../types/config.js";
import type { RequestIDs } from "../protocol/identity.js";
import { boolAt } from "../protocol/json-util.js";
import {
  DEFAULT_AAAA_POOL,
  UnlimitedGuard,
  buildDoctorReport,
  buildEdgeFetchInit,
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

export function getWorkerGuard(): UnlimitedGuard {
  if (workerGuardInstance === undefined) {
    workerGuardInstance = new UnlimitedGuard(DEFAULT_AAAA_POOL, "worker");
  }
  return workerGuardInstance;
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

// forwardWithUnlimitedGuard sends the completion request through the
// self-healing guard, rotating across candidates on quota wall or 404.
export async function forwardWithUnlimitedGuard(
  env: WorkerUnlimitedEnv,
  protocol: Protocol,
  payload: Record<string, unknown>,
  initialIDs: RequestIDs,
  corsHeaders: Record<string, string>,
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  const guard = getWorkerGuard();
  const requestedModel =
    typeof payload["model"] === "string" ? payload["model"] : "beam-free";
  const clientWantsStream = boolAt(payload, "stream") === true;
  const candidates = collectCandidates(env, requestedModel);

  const guarded = await guard.executeWithGuard(async (lane, attempt) => {
    const activeIDs = attempt === 1 ? initialIDs : lane.ids;
    const candidate = candidates[(attempt - 1) % candidates.length] ?? {
      kind: "opencode" as const,
      baseURL: "https://opencode.ai/inference",
      key: "public",
    };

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
    const shouldRotate =
      isQuotaWall(response.status, errorText) ||
      response.status === 404 ||
      (isAnon &&
        (response.status === 400 ||
          response.status === 401 ||
          response.status === 403));
    const rebuilt = new Response(errorText, {
      status: response.status,
      headers: response.headers,
    });
    return {
      status: shouldRotate ? 429 : response.status,
      bodyPreview: shouldRotate ? errorText || "QuotaExceeded" : errorText,
      value: { response: rebuilt, ids: activeIDs, edge: lane.edge },
    };
  });

  const { response, ids, edge } = guarded.value;
  const headers = new Headers(response.headers);
  headers.set("x-request-id", ids.request);
  headers.set("x-opencode-edge", edge);
  headers.set("x-opencode-hops", String(guard.snapshot().hops));
  for (const [name, value] of Object.entries(corsHeaders)) headers.set(name, value);
  return new Response(response.body, { status: response.status, headers });
}
