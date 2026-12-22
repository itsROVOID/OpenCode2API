import type { IncomingMessage, ServerResponse } from "node:http";
import { createPlatformApp } from "./app.js";

const app = createPlatformApp();

// Vercel Node.js function entrypoint: every route is rewritten to /api/index
// by vercel.json and served as either the proxy API or the mounted relay.
export default function handler(
  request: IncomingMessage,
  response: ServerResponse,
): void {
  app.handler(request, response);
}
