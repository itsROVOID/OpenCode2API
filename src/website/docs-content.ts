import { DOCS_METADATA, type DocSectionMeta } from "./docs-data.js";
import { DOC_OVERVIEW, DOC_QUICKSTART, DOC_DEPLOYMENTS } from "./docs-content-part1.js";
import { DOC_API_REFERENCE, DOC_MODELS } from "./docs-content-part2.js";
import { DOC_WEBUI, DOC_CLIENTS, DOC_CONFIGURATION } from "./docs-content-part3.js";

export { DOCS_METADATA, type DocSectionMeta };

// Content map linking doc IDs to their HTML markup.
export const DOCS_MAP = new Map<string, string>([
  ["overview", DOC_OVERVIEW],
  ["quickstart", DOC_QUICKSTART],
  ["deployments", DOC_DEPLOYMENTS],
  ["api-reference", DOC_API_REFERENCE],
  ["models", DOC_MODELS],
  ["webui", DOC_WEBUI],
  ["clients", DOC_CLIENTS],
  ["configuration", DOC_CONFIGURATION],
]);

export interface DocSectionGroup {
  category: string;
  items: DocSectionMeta[];
}

// DOCS_SECTIONS grouped by category for sidebar navigation.
export const DOCS_SECTIONS: DocSectionGroup[] = [
  {
    category: "Getting Started",
    items: DOCS_METADATA.filter((m) => m.category === "Getting Started"),
  },
  {
    category: "Deployment",
    items: DOCS_METADATA.filter((m) => m.category === "Deployment"),
  },
  {
    category: "API & Protocols",
    items: DOCS_METADATA.filter((m) => m.category === "API & Protocols"),
  },
  {
    category: "Features",
    items: DOCS_METADATA.filter((m) => m.category === "Features"),
  },
  {
    category: "Integrations",
    items: DOCS_METADATA.filter((m) => m.category === "Integrations"),
  },
  {
    category: "Configuration",
    items: DOCS_METADATA.filter((m) => m.category === "Configuration"),
  },
];
