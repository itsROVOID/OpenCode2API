import { WEBUI_STYLES_BASE } from "./styles-base.js";
import { WEBUI_STYLES_COMPONENTS } from "./styles-components.js";
import { WEBUI_STYLES_CONNECTION } from "./styles-connection.js";
import { WEBUI_STYLES_TOOLBAR } from "./styles-toolbar.js";
import { WEBUI_STYLES_TABLE } from "./styles-table.js";
import { WEBUI_STYLES_VIEWS } from "./styles-views.js";
import { WEBUI_STYLES_CHARTS } from "./styles-charts.js";
import { SEGMENTED_STYLES } from "./styles-segmented.js";
import { WEBUI_STYLES_CHAT } from "./styles-chat.js";
import { WEBUI_STYLES_CHAT_MD } from "./styles-chat-md.js";
import { WEBUI_STYLES_CHAT_NAV } from "./styles-chat-nav.js";
import { WEBUI_STYLES_CHAT_PREVIEW } from "./styles-chat-preview.js";
import { WEBUI_STYLES_CHAT_TOOLS } from "./styles-chat-tools.js";
import { WEBUI_STYLES_THEME_LIGHT } from "./styles-theme-light.js";
import { WEBUI_STYLES_UPDATE } from "./styles-update.js";
import { WEBUI_STYLES_SKELETON } from "./styles-skeleton.js";

// The WebUI stylesheet, assembled from modular base, component, connection, toolbar, table, view, segmented, theme-light, update, and skeleton stylesheets.
export const WEBUI_STYLES = `${WEBUI_STYLES_BASE}\n${WEBUI_STYLES_COMPONENTS}\n${WEBUI_STYLES_CONNECTION}\n${WEBUI_STYLES_TOOLBAR}\n${WEBUI_STYLES_TABLE}\n${WEBUI_STYLES_VIEWS}\n${WEBUI_STYLES_CHARTS}\n${SEGMENTED_STYLES}\n${WEBUI_STYLES_CHAT}\n${WEBUI_STYLES_CHAT_MD}\n${WEBUI_STYLES_CHAT_NAV}\n${WEBUI_STYLES_CHAT_PREVIEW}\n${WEBUI_STYLES_CHAT_TOOLS}\n${WEBUI_STYLES_THEME_LIGHT}\n${WEBUI_STYLES_UPDATE}\n${WEBUI_STYLES_SKELETON}`;
