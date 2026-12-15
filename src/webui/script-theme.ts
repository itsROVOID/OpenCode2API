// Theme Switcher Controller Script (System / Dark / Light)
export const WEBUI_THEME = `
const THEME_STORAGE_KEY = "opencode_theme_preference";

const THEME_ICONS = {
  system: '<svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>',
  dark: '<svg viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>',
  light: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>'
};

function getSystemTheme() {
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function resolveThemeMode(preference) {
  if (preference === "dark") return "dark";
  if (preference === "light") return "light";
  return getSystemTheme();
}

function applyThemeMode(preference) {
  const pref = preference === "dark" || preference === "light" ? preference : "system";
  try {
    localStorage.setItem(THEME_STORAGE_KEY, pref);
  } catch (err) {}

  const resolved = resolveThemeMode(pref);
  document.documentElement.setAttribute("data-theme", resolved);
  document.documentElement.setAttribute("data-theme-preference", pref);

  const toggleBtn = document.getElementById("theme-toggle-btn");
  if (toggleBtn) {
    toggleBtn.innerHTML = THEME_ICONS[pref] || THEME_ICONS.system;
    toggleBtn.setAttribute("aria-label", "Theme: " + pref + " (" + resolved + ")");
    toggleBtn.title = "Theme: " + (pref.charAt(0).toUpperCase() + pref.slice(1));
  }

  const options = document.querySelectorAll("#theme-combobox-menu .theme-option");
  options.forEach((opt) => {
    const val = opt.getAttribute("data-theme-value");
    const isSelected = val === pref;
    opt.classList.toggle("selected", isSelected);
    opt.setAttribute("aria-selected", isSelected ? "true" : "false");
  });

  // Re-render monitor charts if active to refresh series strokes
  if (typeof renderMonitorCharts === "function" && document.getElementById("monitor-view") && !document.getElementById("monitor-view").hidden) {
    renderMonitorCharts();
  }
}

function setupThemeSwitcher() {
  const toggleBtn = document.getElementById("theme-toggle-btn");
  const menu = document.getElementById("theme-combobox-menu");
  if (!toggleBtn || !menu) return;

  function closeMenu() {
    menu.hidden = true;
    toggleBtn.setAttribute("aria-expanded", "false");
  }

  function openMenu() {
    menu.hidden = false;
    toggleBtn.setAttribute("aria-expanded", "true");
    const selected = menu.querySelector(".theme-option.selected") || menu.querySelector(".theme-option");
    if (selected) selected.focus();
  }

  toggleBtn.onclick = function (e) {
    e.stopPropagation();
    if (menu.hidden) {
      openMenu();
    } else {
      closeMenu();
    }
  };

  const options = menu.querySelectorAll(".theme-option");
  options.forEach((opt, idx) => {
    opt.onclick = function (e) {
      e.stopPropagation();
      const val = opt.getAttribute("data-theme-value");
      applyThemeMode(val);
      closeMenu();
      toggleBtn.focus();
    };

    opt.onkeydown = function (e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        const next = options[(idx + 1) % options.length];
        if (next) next.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prev = options[(idx - 1 + options.length) % options.length];
        if (prev) prev.focus();
      } else if (e.key === "Escape") {
        e.preventDefault();
        closeMenu();
        toggleBtn.focus();
      }
    };
  });

  document.addEventListener("click", function (e) {
    if (!menu.hidden && !menu.contains(e.target) && e.target !== toggleBtn) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !menu.hidden) {
      closeMenu();
      toggleBtn.focus();
    }
  });

  // React to OS-level system dark/light mode switches dynamically
  if (window.matchMedia) {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = function () {
      let pref = "system";
      try {
        pref = localStorage.getItem(THEME_STORAGE_KEY) || "system";
      } catch (err) {}
      if (pref === "system") {
        applyThemeMode("system");
      }
    };
    if (media.addEventListener) {
      media.addEventListener("change", handler);
    } else if (media.addListener) {
      media.addListener(handler);
    }
  }

  // Initial synchronization with persisted preference
  let initialPref = "system";
  try {
    initialPref = localStorage.getItem(THEME_STORAGE_KEY) || "system";
  } catch (err) {}
  applyThemeMode(initialPref);
}
`;
