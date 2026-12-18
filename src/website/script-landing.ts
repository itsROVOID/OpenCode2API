// Landing page controller: GitHub stars fetch, dynamic platform detection, split download menu, and quickstart copy.
export const WEBSITE_SCRIPT_LANDING = `
function detectUserPlatform() {
  const ua = (navigator.userAgent || "").toLowerCase();
  const platform = (navigator.platform || "").toLowerCase();
  if (ua.includes("android") || ua.includes("iphone") || ua.includes("ipad")) return { os: "Windows", key: "win" };
  if (platform.includes("mac") || ua.includes("macintosh") || ua.includes("mac os")) return { os: "macOS", key: "mac" };
  if (platform.includes("linux") || ua.includes("linux")) return { os: "Linux", key: "linux" };
  return { os: "Windows", key: "win" };
}

async function fetchGitHubStars() {
  const starsEl = el("github-stars-count");
  if (!starsEl) return;
  try {
    const cached = sessionStorage.getItem("opencode_gh_stars");
    if (cached) { starsEl.textContent = cached; return; }
    const resp = await fetch("https://api.github.com/repos/itsROVOID/OpenCode2API");
    if (resp.ok) {
      const data = await resp.json();
      const count = Number(data.stargazers_count) || 0;
      const formatted = count >= 1000 ? (count / 1000).toFixed(1) + "k" : String(count);
      starsEl.textContent = formatted;
      sessionStorage.setItem("opencode_gh_stars", formatted);
    } else {
      starsEl.textContent = "★";
    }
  } catch (err) {
    starsEl.textContent = "★";
  }
}

function initLandingView() {
  let detected = detectUserPlatform();
  const labelEl = el("hero-download-label");
  if (labelEl) labelEl.textContent = "Download for " + detected.os;

  const heroDlBtn = el("btn-hero-download");
  if (heroDlBtn) {
    heroDlBtn.addEventListener("click", () => {
      const navLink = document.querySelector('[data-navigate="/download"]');
      if (navLink) navLink.click();
      else window.history.pushState(null, "", withBasePath("/download"));
    });
  }

  const toggleBtn = el("btn-hero-download-toggle");
  const menuEl = el("hero-platform-menu");
  if (toggleBtn && menuEl) {
    menuEl.removeAttribute("hidden");

    const openMenu = () => {
      menuEl.classList.add("is-open");
      toggleBtn.setAttribute("aria-expanded", "true");
    };

    const closeMenu = () => {
      menuEl.classList.remove("is-open");
      toggleBtn.setAttribute("aria-expanded", "false");
    };

    toggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (menuEl.classList.contains("is-open")) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    document.addEventListener("click", (e) => {
      if (!toggleBtn.contains(e.target) && !menuEl.contains(e.target)) {
        closeMenu();
      }
    });

    menuEl.querySelectorAll(".platform-menu-item").forEach((item) => {
      item.addEventListener("click", () => {
        const plat = item.getAttribute("data-platform");
        if (plat === "mac") detected = { os: "macOS", key: "mac" };
        else if (plat === "linux") detected = { os: "Linux", key: "linux" };
        else detected = { os: "Windows", key: "win" };
        if (labelEl) labelEl.textContent = "Download for " + detected.os;
        closeMenu();
        const navLink = document.querySelector('[data-navigate="/download"]');
        if (navLink) navLink.click();
        else window.history.pushState(null, "", withBasePath("/download"));
      });
    });
  }

  const heroDeployBtn = el("btn-hero-deploy");
  if (heroDeployBtn) {
    heroDeployBtn.addEventListener("click", () => {
      const navLink = document.querySelector('[data-navigate="/deploy"]');
      if (navLink) navLink.click();
      else window.history.pushState(null, "", withBasePath("/deploy"));
    });
  }

  const copyQuickstart = el("btn-copy-quickstart");
  if (copyQuickstart) {
    copyQuickstart.addEventListener("click", async () => {
      await copyToClipboard("npm install -g opencode2api-proxy", "Command");
      copyQuickstart.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>';
      setTimeout(() => {
        copyQuickstart.innerHTML = '<svg class="copy-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
      }, 1500);
    });
  }

  fetchGitHubStars();
}
`;
