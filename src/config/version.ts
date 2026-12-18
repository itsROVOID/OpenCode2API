// Application version and repository identifiers.
export const APP_VERSION = "1.2.2";
export const GITHUB_REPO = "itsROVOID/OpenCode2API";
export const NPM_PACKAGE = "opencode2api-proxy";

// Cloudflare API token creation URL with workers_scripts (edit) and account_settings (read) pre-selected.
export const CF_API_TOKEN_CREATE_URL =
  "https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=%5B%7B%22key%22%3A%22workers_scripts%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22account_settings%22%2C%22type%22%3A%22read%22%7D%5D&name=OpenCode2API-Updater&accountId=*";
