import { WEBSITE_SCRIPT_CORE } from "./script-core.js";
import { WEBSITE_SCRIPT_ROUTER } from "./script-router.js";
import { WEBSITE_SCRIPT_DOT_GRID } from "./script-dot-grid.js";
import { WEBSITE_SCRIPT_LANDING } from "./script-landing.js";
import { WEBSITE_SCRIPT_DOWNLOAD } from "./script-download.js";
import { WEBSITE_SCRIPT_DEPLOY_RESULT } from "./script-deploy-result.js";
import { WEBSITE_SCRIPT_DEPLOY } from "./script-deploy.js";
import { WEBSITE_SCRIPT_DOCS } from "./script-docs.js";
import { WEBSITE_SCRIPT_TARGET_CURSOR } from "./script-target-cursor.js";

// The complete website client script bundle.
export const WEBSITE_SCRIPT = `
${WEBSITE_SCRIPT_CORE}
${WEBSITE_SCRIPT_ROUTER}
${WEBSITE_SCRIPT_DOT_GRID}
${WEBSITE_SCRIPT_LANDING}
${WEBSITE_SCRIPT_DOWNLOAD}
${WEBSITE_SCRIPT_DEPLOY_RESULT}
${WEBSITE_SCRIPT_DEPLOY}
${WEBSITE_SCRIPT_DOCS}
${WEBSITE_SCRIPT_TARGET_CURSOR}

document.addEventListener("DOMContentLoaded", () => {
  initThemeSwitcher();
  initRouter();
  initDotGrid();
  initLandingView();
  initDownloadView();
  initDeployView();
  initDocsView();
});
`;
