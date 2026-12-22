#!/usr/bin/env bash
set -euo pipefail

MODE="both"
PREFIX="/opt/opencode2api"
CONFIG_DIR="/etc/opencode2api"
STATE_DIR="/var/lib/opencode2api"
SERVICE_USER="opencode2api"
HOST="0.0.0.0"
PORT="8080"
RELAY_PORT="8090"
TOKEN=""
SKIP_BUILD="false"

usage() {
  cat <<'EOF'
OpenCode2API Linux installer (systemd)

Usage:
  sudo ./deploy/linux/install.sh [options]

Options:
  --mode <proxy|relay|both>  Service to install (default: both)
  --prefix <dir>             Install directory (default: /opt/opencode2api)
  --config-dir <dir>         Environment files directory (default: /etc/opencode2api)
  --state-dir <dir>          Writable state directory (default: /var/lib/opencode2api)
  --user <name>              Service user (default: opencode2api)
  --host <ip>                Listen host (default: 0.0.0.0)
  --port <number>            Proxy/both port (default: 8080)
  --relay-port <number>      Standalone relay port (default: 8090)
  --token <secret>           Relay auth token (default: generated)
  --skip-build               Reuse an existing dist/cli.js
  -h, --help                 Show this help

Modes:
  proxy  Run the API daemon only        -> systemctl status opencode2api-proxy
  relay  Run the TLS relay only         -> systemctl status opencode2api-relay
  both   Run Proxy + Relay on one port  -> systemctl status opencode2api-both
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --mode) MODE="${2:?}"; shift 2 ;;
    --mode=*) MODE="${1#*=}"; shift ;;
    --prefix) PREFIX="${2:?}"; shift 2 ;;
    --prefix=*) PREFIX="${1#*=}"; shift ;;
    --config-dir) CONFIG_DIR="${2:?}"; shift 2 ;;
    --config-dir=*) CONFIG_DIR="${1#*=}"; shift ;;
    --state-dir) STATE_DIR="${2:?}"; shift 2 ;;
    --state-dir=*) STATE_DIR="${1#*=}"; shift ;;
    --user) SERVICE_USER="${2:?}"; shift 2 ;;
    --user=*) SERVICE_USER="${1#*=}"; shift ;;
    --host) HOST="${2:?}"; shift 2 ;;
    --host=*) HOST="${1#*=}"; shift ;;
    --port) PORT="${2:?}"; shift 2 ;;
    --port=*) PORT="${1#*=}"; shift ;;
    --relay-port) RELAY_PORT="${2:?}"; shift 2 ;;
    --relay-port=*) RELAY_PORT="${1#*=}"; shift ;;
    --token) TOKEN="${2:?}"; shift 2 ;;
    --token=*) TOKEN="${1#*=}"; shift ;;
    --skip-build) SKIP_BUILD="true"; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage; exit 1 ;;
  esac
done

case "$MODE" in
  proxy|relay|both) ;;
  *) echo "Invalid --mode: $MODE (expected proxy, relay or both)" >&2; exit 1 ;;
esac

if [[ "${EUID}" -ne 0 ]]; then
  echo "This installer writes to ${PREFIX}, ${CONFIG_DIR} and systemd; run it with sudo." >&2
  exit 1
fi

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Node.js (20+, 26 recommended) and npm are required on PATH." >&2
  exit 1
fi

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if (( NODE_MAJOR < 20 )); then
  echo "Node.js 20 or newer is required (found $(node --version))." >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"

if [[ "$SKIP_BUILD" != "true" ]]; then
  echo "[install] Building CLI bundle..."
  (cd "$REPO_DIR" && npm ci && npm run build)
fi

if [[ ! -f "${REPO_DIR}/dist/cli.js" ]]; then
  echo "Missing ${REPO_DIR}/dist/cli.js; run without --skip-build or run 'npm run build' first." >&2
  exit 1
fi

gen_secret() {
  if command -v openssl >/dev/null 2>&1; then
    openssl rand -hex 24
  else
    node -e 'process.stdout.write(require("node:crypto").randomBytes(24).toString("hex"))'
  fi
}

if [[ -z "$TOKEN" ]]; then
  TOKEN="$(gen_secret)"
fi
API_KEY="$(gen_secret)"

install -d -m 0755 "$PREFIX"
install -m 0755 "${REPO_DIR}/dist/cli.js" "${PREFIX}/opencode2api-proxy.js"

if ! id -u "$SERVICE_USER" >/dev/null 2>&1; then
  useradd --system --home-dir "$STATE_DIR" --shell /usr/sbin/nologin "$SERVICE_USER"
fi

install -d -m 0750 -o root -g "$SERVICE_USER" "$CONFIG_DIR"
install -d -m 0750 -o "$SERVICE_USER" -g "$SERVICE_USER" "$STATE_DIR"

write_env_if_missing() {
  local file="$1"
  local content="$2"
  if [[ -f "$file" ]]; then
    echo "[install] Keeping existing ${file}"
    return
  fi
  (
    umask 027
    printf '%s\n' "$content" > "$file"
  )
  chown root:"$SERVICE_USER" "$file"
  chmod 0640 "$file"
  echo "[install] Wrote ${file}"
}

case "$MODE" in
  proxy)
    UNIT="opencode2api-proxy.service"
    ENV_FILE="${CONFIG_DIR}/proxy.env"
    write_env_if_missing "$ENV_FILE" "HOST=${HOST}
PORT=${PORT}
ANONYMOUS=true
API_KEY=${API_KEY}
OPENCODE_ZEN_KEYS=
OPENCODE_GO_KEYS=
WEBUI_ENABLED=false"
    ;;
  relay)
    UNIT="opencode2api-relay.service"
    ENV_FILE="${CONFIG_DIR}/relay.env"
    write_env_if_missing "$ENV_FILE" "HOST=${HOST}
PORT=${RELAY_PORT}
RELAY_AUTH_TOKEN=${TOKEN}
RELAY_MAX_CONCURRENCY=64
RELAY_MAX_QUEUE=512
RELAY_MAX_SOCKETS=64"
    ;;
  both)
    UNIT="opencode2api-both.service"
    ENV_FILE="${CONFIG_DIR}/all.env"
    write_env_if_missing "$ENV_FILE" "HOST=${HOST}
PORT=${PORT}
ANONYMOUS=true
API_KEY=${API_KEY}
OPENCODE_ZEN_KEYS=
OPENCODE_GO_KEYS=
WEBUI_ENABLED=false
ENABLE_RELAY=true
RELAY_AUTH_TOKEN=${TOKEN}
RELAY_MAX_CONCURRENCY=64
RELAY_MAX_QUEUE=512
RELAY_MAX_SOCKETS=64"
    ;;
esac

UNIT_CONTENT="$(cat "${SCRIPT_DIR}/${UNIT}")"
UNIT_CONTENT="${UNIT_CONTENT//\/opt\/opencode2api/${PREFIX}}"
UNIT_CONTENT="${UNIT_CONTENT//\/etc\/opencode2api/${CONFIG_DIR}}"
UNIT_CONTENT="${UNIT_CONTENT//\/var\/lib\/opencode2api/${STATE_DIR}}"
UNIT_CONTENT="${UNIT_CONTENT//User=opencode2api/User=${SERVICE_USER}}"
UNIT_CONTENT="${UNIT_CONTENT//Group=opencode2api/Group=${SERVICE_USER}}"
printf '%s\n' "$UNIT_CONTENT" > "/etc/systemd/system/${UNIT}"
chmod 0644 "/etc/systemd/system/${UNIT}"

if command -v systemctl >/dev/null 2>&1 && [[ -d /run/systemd/system ]]; then
  systemctl daemon-reload
  systemctl enable --now "$UNIT"
  echo "[install] Enabled and started ${UNIT}"
else
  echo "[install] systemd not active; unit installed at /etc/systemd/system/${UNIT}"
fi

echo
echo "OpenCode2API ${MODE} installed."
echo "  Unit:      ${UNIT}"
echo "  Env file:  ${ENV_FILE}  (edit API_KEY / OPENCODE_ZEN_KEYS / RELAY_AUTH_TOKEN there)"
echo "  Binary:    ${PREFIX}/opencode2api-proxy.js"
echo "  State dir: ${STATE_DIR}"
case "$MODE" in
  proxy)
    echo "  API:       http://${HOST}:${PORT}/v1"
    echo "  Health:    curl http://127.0.0.1:${PORT}/healthz"
    ;;
  relay)
    echo "  Relay URL: http://${HOST}:${RELAY_PORT}/relay/opencode"
    echo "  Health:    curl http://127.0.0.1:${RELAY_PORT}/relay/health"
    echo "  Token:     stored in ${ENV_FILE} as RELAY_AUTH_TOKEN"
    ;;
  both)
    echo "  API:       http://${HOST}:${PORT}/v1"
    echo "  Relay URL: http://${HOST}:${PORT}/relay/opencode"
    echo "  Health:    curl http://127.0.0.1:${PORT}/healthz"
    echo "  Token:     stored in ${ENV_FILE} as RELAY_AUTH_TOKEN"
    ;;
esac
echo "  Logs:      journalctl -u ${UNIT} -f"
echo "  Restart:   systemctl restart ${UNIT}"
