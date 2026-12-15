import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { WEBSITE_HTML } from "../src/website/index.js";
import { WEBUI_HTML } from "../src/webui/document.js";
import { verifyCloudflareToken, uploadWorkerScript } from "../src/worker/cf-api.js";

const MIME_MAP: Record<string, string> = {
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
  ".json": "application/json",
};

function readJsonBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (chunk) => { body += chunk; });
    req.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"));
      } catch {
        resolve({});
      }
    });
  });
}

// Lightweight dual-preview server for visually comparing New Website and existing Web Panel.
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  
  if (url.pathname.startsWith("/panel")) {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(WEBUI_HTML);
    return;
  }

  if (url.pathname === "/worker.js" || url.pathname === "/api/worker.js") {
    try {
      const data = await readFile(path.join(process.cwd(), "worker", "worker.js"));
      res.writeHead(200, { "Content-Type": "application/javascript; charset=utf-8" });
      res.end(data);
      return;
    } catch {
      // Fall through
    }
  }

  if (url.pathname === "/api/update/verify-token" && req.method === "POST") {
    const body = await readJsonBody(req);
    const token = typeof body["api_token"] === "string" ? body["api_token"] : "";
    const result = await verifyCloudflareToken(token);
    res.writeHead(result.valid ? 200 : 400, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(result));
    return;
  }

  if (url.pathname === "/api/update/apply" && req.method === "POST") {
    const body = await readJsonBody(req);
    const token = typeof body["api_token"] === "string" ? body["api_token"] : "";
    const scriptName = typeof body["script_name"] === "string" && body["script_name"] ? body["script_name"] : "opencode2api-proxy";
    const accountId = typeof body["account_id"] === "string" ? body["account_id"] : undefined;
    
    const verify = await verifyCloudflareToken(token, { accountId, targetScript: scriptName });
    if (!verify.valid || !verify.account_id) {
      res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ updated: false, success: false, error: verify.error || "Token verification failed" }));
      return;
    }

    try {
      const workerCode = await readFile(path.join(process.cwd(), "worker", "worker.js"), "utf8");
      const targetScript = verify.script_name || scriptName;
      const upload = await uploadWorkerScript(verify.account_id, targetScript, token, workerCode);
      if (upload.success) {
        const sub = upload.subdomain || verify.subdomain;
        const workerUrl = upload.worker_url || (sub ? `https://${targetScript}.${sub}.workers.dev` : "");
        const cfDashUrl = `https://dash.cloudflare.com/${verify.account_id}/workers-and-pages`;
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({
          updated: true,
          success: true,
          message: `Successfully deployed to Cloudflare Workers as ${targetScript}!`,
          account_id: verify.account_id,
          script_name: targetScript,
          subdomain: sub,
          worker_url: workerUrl,
          dashboard_url: workerUrl ? `${workerUrl}/dashboard` : "",
          api_url: workerUrl ? `${workerUrl}/v1` : "",
          cf_dashboard_url: cfDashUrl,
        }));
      } else {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ updated: false, success: false, error: upload.error || "Upload failed" }));
      }
    } catch (err) {
      res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ updated: false, success: false, error: err instanceof Error ? err.message : String(err) }));
    }
    return;
  }

  const ext = path.extname(url.pathname).toLowerCase();
  if (ext && MIME_MAP[ext]) {
    try {
      const filename = path.basename(url.pathname);
      const filePath = path.join(process.cwd(), "website", filename);
      const data = await readFile(filePath);
      res.writeHead(200, { "Content-Type": MIME_MAP[ext], "Cache-Control": "public, max-age=3600" });
      res.end(data);
      return;
    } catch {
      // Fall through to SPA
    }
  }

  // Any other path (/, /download, /deploy, /docs, /docs/*) serves the Website SPA
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(WEBSITE_HTML);
});

const PORT = 8085;
const HOST = "127.0.0.1";

server.listen(PORT, HOST, () => {
  console.log(`[Preview Server] Running at http://${HOST}:${PORT}/`);
  console.log(`[Preview Server] Landing:     http://${HOST}:${PORT}/`);
  console.log(`[Preview Server] Download:    http://${HOST}:${PORT}/download`);
  console.log(`[Preview Server] Deploy:      http://${HOST}:${PORT}/deploy`);
  console.log(`[Preview Server] Docs:        http://${HOST}:${PORT}/docs`);
  console.log(`[Preview Server] Web Panel:   http://${HOST}:${PORT}/panel`);
});
