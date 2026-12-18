// Download page controller: release asset links, platform highlighting, and archive download handlers.
export const WEBSITE_SCRIPT_DOWNLOAD = `
const FALLBACK_VERSION = "1.2.0";
const REPO_SLUG = "itsROVOID/OpenCode2API";

async function fetchLatestRelease() {
  const tagEl = el("download-release-tag");
  const fallbackUrl = "https://github.com/" + REPO_SLUG + "/releases/latest";

  try {
    const cached = sessionStorage.getItem("opencode_latest_release");
    let releaseData = cached ? JSON.parse(cached) : null;

    if (!releaseData) {
      const resp = await fetch("https://api.github.com/repos/" + REPO_SLUG + "/releases/latest");
      if (resp.ok) {
        releaseData = await resp.json();
        sessionStorage.setItem("opencode_latest_release", JSON.stringify(releaseData));
      }
    }

    if (releaseData) {
      siteState.release = releaseData;
      const tag = releaseData.tag_name || ("v" + FALLBACK_VERSION);
      if (tagEl) tagEl.textContent = tag;
      updateAssetLinks(releaseData);
      return;
    }
  } catch (err) {}

  if (tagEl) tagEl.textContent = "v" + FALLBACK_VERSION;
  updateAssetLinks(null);
}

function updateAssetLinks(release) {
  const version = release?.tag_name?.replace(/^v/, "") || FALLBACK_VERSION;
  const baseUrl = "https://github.com/" + REPO_SLUG + "/releases/download/v" + version + "/";

  const targets = [
    { id: "dl-win-x64", file: "opencode2api-proxy-v" + version + "-win-x64.zip" },
    { id: "dl-win-arm64", file: "opencode2api-proxy-v" + version + "-win-arm64.zip" },
    { id: "dl-linux-x64", file: "opencode2api-proxy-v" + version + "-linux-x64.zip" },
    { id: "dl-linux-arm64", file: "opencode2api-proxy-v" + version + "-linux-arm64.zip" },
    { id: "dl-mac-arm64", file: "opencode2api-proxy-v" + version + "-macos-arm64.zip" },
    { id: "dl-mac-x64", file: "opencode2api-proxy-v" + version + "-macos-x64.zip" },
  ];

  targets.forEach((t) => {
    const btn = el(t.id);
    if (btn) {
      btn.href = baseUrl + t.file;
      btn.target = "_blank";
      btn.rel = "noopener noreferrer";
    }
  });

  const workerDl = el("dl-worker-script");
  if (workerDl) {
    workerDl.href = "https://github.com/" + REPO_SLUG + "/releases/latest/download/worker.js";
    workerDl.target = "_blank";
    workerDl.rel = "noopener noreferrer";
  }
}

function initDownloadView() {
  const detected = detectUserPlatform();
  const cardMap = {
    win: "platform-card-win",
    mac: "platform-card-mac",
    linux: "platform-card-linux",
  };

  const cardId = cardMap[detected.key];
  if (cardId) {
    const cardEl = el(cardId);
    if (cardEl) {
      cardEl.classList.add("detected");
      const pill = document.createElement("div");
      pill.className = "detected-pill";
      pill.textContent = "Your OS";
      cardEl.appendChild(pill);
    }
  }

  const copyNpmBtn = el("btn-copy-npm-install");
  if (copyNpmBtn) {
    copyNpmBtn.addEventListener("click", () => {
      copyToClipboard("npm install -g opencode2api-proxy", "Command");
      const orig = copyNpmBtn.innerHTML;
      copyNpmBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>';
      setTimeout(() => { copyNpmBtn.innerHTML = orig; }, 1500);
    });
  }

  const copyNpxBtn = el("btn-copy-npx-run");
  if (copyNpxBtn) {
    copyNpxBtn.addEventListener("click", () => {
      copyToClipboard("npx opencode2api-proxy start", "Command");
      const orig = copyNpxBtn.innerHTML;
      copyNpxBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>';
      setTimeout(() => { copyNpxBtn.innerHTML = orig; }, 1500);
    });
  }

  const copyWorkerBtn = el("btn-copy-worker-script");
  if (copyWorkerBtn) {
    copyWorkerBtn.addEventListener("click", async () => {
      const orig = copyWorkerBtn.innerHTML;
      const setCheckmark = () => {
        copyWorkerBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>';
        setTimeout(() => { copyWorkerBtn.innerHTML = orig; }, 1500);
      };
      try {
        const resp = await fetch("https://raw.githubusercontent.com/" + REPO_SLUG + "/main/worker.js");
        if (resp.ok) {
          const code = await resp.text();
          await copyToClipboard(code, "worker.js");
          setCheckmark();
          return;
        }
      } catch (err) {}
      copyToClipboard("https://github.com/" + REPO_SLUG + "/releases/latest/download/worker.js", "Worker link");
      setCheckmark();
    });
  }

  fetchLatestRelease();
}
`;
