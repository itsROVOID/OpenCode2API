// Documentation structure metadata: categories, sections, and search tags.
export interface DocSectionMeta {
  id: string;
  category: string;
  title: string;
  badge?: string;
  keywords: string[];
}

export const DOCS_METADATA: DocSectionMeta[] = [
  {
    id: "overview",
    category: "Getting Started",
    title: "Overview & Architecture",
    badge: "Core",
    keywords: ["what is", "architecture", "protocols", "zen", "go", "openai", "claude"],
  },
  {
    id: "quickstart",
    category: "Getting Started",
    title: "Quick Start Guide",
    badge: "5 Min",
    keywords: ["install", "npm", "npx", "start", "run", "curl", "keys"],
  },
  {
    id: "deployments",
    category: "Deployment",
    title: "Deployment Methods",
    keywords: ["daemon", "binary", "release", "cloudflare", "worker", "serverless", "zip"],
  },
  {
    id: "api-reference",
    category: "API & Protocols",
    title: "Universal API Reference",
    badge: "v1",
    keywords: ["v1", "chat completions", "messages", "responses", "models", "streaming", "sse"],
  },
  {
    id: "models",
    category: "API & Protocols",
    title: "Model Catalog & Routing",
    keywords: ["aliases", "deepseek", "qwen", "glm", "grok", "kimi", "unlimited", "kilo"],
  },
  {
    id: "webui",
    category: "Features",
    title: "Control WebUI & AI Chat",
    keywords: ["dashboard", "panel", "chat", "preview", "themes", "updater", "monitoring"],
  },
  {
    id: "clients",
    category: "Integrations",
    title: "Client Integrations",
    badge: "Recipes",
    keywords: [
      "cursor",
      "claude code",
      "cline",
      "roo code",
      "openwebui",
      "librechat",
      "sillytavern",
      "continue",
      "windsurf",
      "docker",
      "coolify",
      "dokploy",
      "zeabur",
      "python",
      "openai sdk",
      "anthropic sdk",
      "recipes",
      "how to use opencode in cursor",
    ],
  },
  {
    id: "configuration",
    category: "Configuration",
    title: "Configuration Reference",
    keywords: ["config.json", "environment", "env", "keys", "security", "secrets"],
  },
];
