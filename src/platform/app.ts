import type { IncomingMessage, ServerResponse } from "node:http";
import { configFromEnv } from "../config/platform.js";
import { Gateway } from "../server/gateway.js";
import { RequestDispatcher } from "../server/dispatcher.js";
import { registerRoutes } from "../server/routes.js";
import { createRelayHandler } from "../relay/server.js";
import { relayConfigFromEnv } from "../relay/server.js";

export interface PlatformApp {
  handler: (request: IncomingMessage, response: ServerResponse) => void;
  close(): void;
}

function writeServerError(response: ServerResponse, message: string): void {
  const body = `${JSON.stringify({ error: { message, type: "server_error" } })}\n`;
  response.writeHead(500, {
    "Content-Type": "application/json",
    "Content-Length": String(Buffer.byteLength(body)),
  });
  response.end(body);
}

// createPlatformApp builds a stateless request handler for serverless
// platforms (Vercel) that serves both the proxy API and the TLS relay from one
// entrypoint. Configuration comes entirely from environment variables.
export function createPlatformApp(
  env: Record<string, string | undefined> = process.env,
): PlatformApp {
  let state:
    | {
        gateway: Gateway;
        dispatcher: RequestDispatcher;
        relay: ReturnType<typeof createRelayHandler>;
      }
    | undefined;

  const initialize = () => {
    if (state === undefined) {
      const config = configFromEnv(env);
      const gateway = new Gateway(config);
      void gateway.startBackgroundTasks();
      const dispatcher = new RequestDispatcher(() => gateway.serverKeys());
      registerRoutes(dispatcher, gateway);
      const relay = createRelayHandler(relayConfigFromEnv(env));
      state = { gateway, dispatcher, relay };
    }
    return state;
  };

  const handler = (request: IncomingMessage, response: ServerResponse): void => {
    let current: { gateway: Gateway; dispatcher: RequestDispatcher; relay: ReturnType<typeof createRelayHandler> };
    try {
      current = initialize();
    } catch (error) {
      writeServerError(
        response,
        error instanceof Error ? error.message : "configuration error",
      );
      return;
    }
    const path = (request.url ?? "").split("?")[0] ?? "";
    if (path.startsWith("/relay/")) {
      current.relay(request, response);
      return;
    }
    void current.dispatcher.dispatch(request, response).catch((error: unknown) => {
      if (!response.headersSent) {
        writeServerError(response, error instanceof Error ? error.message : "internal error");
      } else if (!response.destroyed) {
        response.end();
      }
    });
  };

  return {
    handler,
    close() {
      state?.gateway.stopBackgroundTasks();
      state?.relay.close();
      state = undefined;
    },
  };
}
