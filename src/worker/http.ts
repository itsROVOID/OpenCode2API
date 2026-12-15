import type { Protocol } from "../types/config.js";
import { buildErrorEnvelope } from "../protocol/error.js";

// The CORS headers the Worker answers with.
export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, x-api-key, x-opencode-session, x-opencode-session-id, x-session-affinity, x-session-id, x-opencode-request, x-opencode-project, x-parent-session-id, x-opencode-client, Accept",
  "Access-Control-Expose-Headers":
    "x-request-id, x-opencode-edge, x-opencode-hops",
  "Access-Control-Max-Age": "86400",
};

// protocolFor returns the protocol a path serves.
export function protocolFor(path: string): Protocol | undefined {
  switch (path) {
    case "/v1/chat/completions":
      return "chat";
    case "/v1/responses":
      return "responses";
    case "/v1/messages":
      return "anthropic";
    case "/v1/systemone":
      return "systemone";
    default:
      return undefined;
  }
}

// headersToDict converts a header map into the plain object the identity
// helpers read.
export function headersToDict(headers: Headers): Record<string, string> {
  const result: Record<string, string> = {};
  headers.forEach((value, name) => {
    result[name] = value;
  });
  return result;
}

// jsonResponse answers with a JSON document.
export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(`${JSON.stringify(body)}\n`, {
    status,
    headers: {
      "Content-Type": "application/json",
      ...CORS_HEADERS,
    },
  });
}

// unauthorized answers with the authentication error.
export function unauthorized(): Response {
  return jsonResponse(
    {
      error: {
        message: "invalid API key",
        type: "authentication_error",
        param: null,
        code: null,
      },
    },
    401,
  );
}

// errorResponse answers with a protocol's error envelope.
export function errorResponse(
  protocol: Protocol,
  status: number,
  message: string,
  kind: string,
): Response {
  const envelope = buildErrorEnvelope(protocol, status, message, kind as never);
  return jsonResponse(envelope.body, envelope.status);
}
