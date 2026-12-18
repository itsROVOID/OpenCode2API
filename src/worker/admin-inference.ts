import { getValidSession } from "./session.js";
import { forwardWithUnlimitedGuard } from "./unlimited.js";
import { getWorkerMetrics } from "./admin.js";
import { addWorkerLog } from "./admin-logs.js";
import { saveWorkerState, scheduleWorkerStateSave, type WorkerExecutionContext, type WorkerStateEnv } from "./state-store.js";
import { deriveRequestIDs } from "../protocol/request-identity.js";
import { headersToDict } from "./http.js";
import type { Protocol } from "../types/config.js";
import type { WorkerEnv } from "./index.js";

// handleAdminDebugInference tests a model in-process through the unlimited guard.
export async function handleAdminDebugInference(
  request: Request,
  env: WorkerEnv,
  corsHeaders: Record<string, string>,
  ctx?: WorkerExecutionContext,
): Promise<Response> {
  const session = getValidSession(request, env as never);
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
      JSON.stringify({ error: { message: "Invalid JSON body" } }) + "\n",
      {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    );
  }

  const protocol = (typeof body.protocol === "string" ? body.protocol : "chat") as Protocol;
  const payload = (
    typeof body.request === "object" && body.request !== null ? body.request : {}
  ) as Record<string, unknown>;
  const model = typeof payload.model === "string" ? payload.model : "";
  if (!model) {
    return new Response(
      JSON.stringify({ error: { message: "request.model is required" } }) + "\n",
      {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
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
      corsHeaders,
    );
    if (payload.stream === true && upstreamResp.status >= 200 && upstreamResp.status < 300) {
      let recorded = false;
      let resolveDone!: () => void;
      const donePromise = new Promise<void>((resolve) => {
        resolveDone = resolve;
      });
      const finishStream = (outcome: string): void => {
        if (recorded) return;
        recorded = true;
        const duration_ms = Date.now() - started;
        addWorkerLog(
          outcome === "success" ? "info" : "warn",
          `Playground debug stream ${model} -> ${upstreamResp.status} (${duration_ms}ms, ${outcome})`,
          "playground",
        );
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
          stream: true,
          serverKeyId: "",
          shaped: false,
          toolAlias: "",
          usage: undefined,
          usageReported: false,
          attemptOutcome: outcome,
          outcome,
        });
        void saveWorkerState(env as WorkerStateEnv)
          .catch(() => undefined)
          .finally(resolveDone);
      };
      if (ctx && typeof ctx.waitUntil === "function") {
        ctx.waitUntil(donePromise);
      }
      let outBody: ReadableStream<Uint8Array> | null = upstreamResp.body;
      if (upstreamResp.body) {
        const reader = upstreamResp.body.getReader();
        outBody = new ReadableStream<Uint8Array>({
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
            await reader.cancel(reason).catch(() => undefined);
          },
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
          ...corsHeaders,
        },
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
      usage: undefined,
      usageReported: false,
      attemptOutcome: ok ? "success" : "failed",
      outcome: ok ? "success" : "failed",
    });
    scheduleWorkerStateSave(env as WorkerStateEnv, ctx);
    let respBody: unknown = null;
    try {
      const text = await upstreamResp.text();
      respBody = JSON.parse(text);
    } catch {}

    return new Response(
      JSON.stringify({
        ok,
        http_status: upstreamResp.status,
        duration_ms,
        request_id: upstreamResp.headers.get("x-request-id") || ids.request,
        response: respBody,
      }) + "\n",
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    );
  } catch (err: unknown) {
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
      usage: undefined,
      usageReported: false,
      attemptOutcome: "failed",
      outcome: "failed",
    });
    scheduleWorkerStateSave(env as WorkerStateEnv, ctx);
    return new Response(
      JSON.stringify({
        ok: false,
        http_status: 500,
        duration_ms,
        request_id: ids.request,
        response: { error: { message } },
      }) + "\n",
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    );
  }
}
