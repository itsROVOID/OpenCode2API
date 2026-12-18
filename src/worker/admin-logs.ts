export interface WorkerLogEntry {
  sequence: number;
  time: string;
  level: string;
  component?: string;
  message: string;
}

let nextLogSeq = 1;

const workerLogs: WorkerLogEntry[] = [
  {
    sequence: 1,
    time: new Date().toISOString(),
    level: "info",
    component: "worker",
    message: "Cloudflare Worker runtime initialized and ready",
  },
];

export function addWorkerLog(level: string, message: string, component = "worker"): void {
  nextLogSeq += 1;
  workerLogs.unshift({
    sequence: nextLogSeq,
    time: new Date().toISOString(),
    level,
    component,
    message,
  });
  if (workerLogs.length > 500) {
    workerLogs.pop();
  }
}

export function exportWorkerLogsState(): { next: number; buffer: WorkerLogEntry[] } {
  return {
    next: nextLogSeq,
    buffer: [...workerLogs],
  };
}

export function restoreWorkerLogsState(state: {
  next?: number;
  buffer?: WorkerLogEntry[];
}): void {
  if (!state || typeof state !== "object") {
    return;
  }
  if (typeof state.next === "number" && Number.isFinite(state.next) && state.next >= 0) {
    nextLogSeq = Math.trunc(state.next);
  }
  if (Array.isArray(state.buffer)) {
    workerLogs.length = 0;
    workerLogs.push(...state.buffer.slice(0, 500));
  }
}

export function handleAdminLogs(corsHeaders: Record<string, string>, after = 0): Response {
  const events = after > 0 ? workerLogs.filter((e) => e.sequence > after) : workerLogs;
  return new Response(
    JSON.stringify({ events, gap: false }) + "\n",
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

export function handleAdminLogStream(corsHeaders: Record<string, string>, after = 0): Response {
  const events = after > 0 ? workerLogs.filter((e) => e.sequence > after) : workerLogs;
  const body = events
    .slice()
    .reverse()
    .map((e) => `id: ${e.sequence}\nevent: log\ndata: ${JSON.stringify(e)}\n\n`)
    .join("");
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
      ...corsHeaders,
    },
  });
}
