import { WEBSITE_STYLES_BASE } from "./styles-base.js";
import { WEBSITE_STYLES_GRID } from "./styles-grid.js";
import { WEBSITE_STYLES_NAV } from "./styles-nav.js";
import { WEBSITE_STYLES_NAV_MOBILE } from "./styles-nav-mobile.js";
import { WEBSITE_STYLES_LANDING } from "./styles-landing.js";
import { WEBSITE_STYLES_FEATURES } from "./styles-features.js";
import { WEBSITE_STYLES_DOWNLOAD } from "./styles-download.js";
import { WEBSITE_STYLES_DEPLOY } from "./styles-deploy.js";
import { WEBSITE_STYLES_DOCS } from "./styles-docs.js";
import { WEBSITE_STYLES_CURSOR } from "./styles-cursor.js";

// The complete website stylesheet, combining base, visible grid, navigation, landing, features, download, deploy, docs, and cursor styling.
export const WEBSITE_STYLES = `${WEBSITE_STYLES_BASE}
${WEBSITE_STYLES_GRID}
${WEBSITE_STYLES_NAV}
${WEBSITE_STYLES_NAV_MOBILE}
${WEBSITE_STYLES_LANDING}
${WEBSITE_STYLES_FEATURES}
${WEBSITE_STYLES_DOWNLOAD}
${WEBSITE_STYLES_DEPLOY}
${WEBSITE_STYLES_DOCS}
${WEBSITE_STYLES_CURSOR}`;
