// Model testing routines: inference diagnostics, individual and batch testing, provider resolution and copy helper.
export const WEBUI_MODELS_TEST = `
const FLASK_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2v7.31L4.62 19.3A2 2 0 0 0 6.38 22h11.24a2 2 0 0 0 1.76-2.7L14 9.31V2"></path><path d="M8.5 2h7"></path><path d="M7 16h10"></path></svg>';

function modelProvider(entry) {
  if (entry.anonymous) return "Anonymous";
  const m = (entry.model || "").toLowerCase();
  if (m.startsWith("claude") || m.includes("anthropic")) return "Anthropic";
  if (m.startsWith("gpt") || m.startsWith("o1") || m.startsWith("o3") || m.startsWith("o4") || m.startsWith("chatgpt")) return "OpenAI";
  if (m.startsWith("gemini")) return "Google";
  if (m.startsWith("deepseek")) return "DeepSeek";
  if (m.startsWith("mistral") || m.startsWith("codestral") || m.startsWith("mixtral")) return "Mistral";
  if (m.startsWith("qwen")) return "Qwen";
  if (m.startsWith("llama")) return "Meta";
  if (m.startsWith("grok")) return "xAI";
  return entry.provider || "OpenCode";
}

function copyModel(name) {
  copyToClipboard(name, 'model "' + name + '"');
}

async function testModel(model, protocol, btn) {
  if (btn) btn.innerHTML = "...";
  const start = Date.now();
  try {
    const res = await api("/api/debug/inference", {
      method: "POST",
      body: JSON.stringify({
        protocol: protocol || "chat",
        request: { model, messages: [{ role: "user", content: "hi" }], input: "hi" },
      }),
    });
    const ms = Date.now() - start;
    if (!res || res.ok === false) {
      const err = (res && res.response && res.response.error && res.response.error.message) || ("HTTP " + (res && res.http_status));
      modelsState.testResults[model] = { ok: false, ms, err };
      toast(model + ": failed (" + err + ")", true);
    } else {
      modelsState.testResults[model] = { ok: true, ms };
      toast(model + ": OK (" + ms + "ms)");
    }
  } catch (err) {
    const ms = Date.now() - start;
    modelsState.testResults[model] = { ok: false, ms, err: err.message };
    toast(model + ": failed (" + err.message + ")", true);
  }
  if (btn) btn.innerHTML = FLASK_ICON;
  renderModelsContent();
}

async function testAllModels() {
  if (modelsState.testing) return;
  const filtered = getFilteredModels();
  if (!filtered.length) { toast("No models to test", true); return; }
  modelsState.testing = true;
  const btn = el("btn-test-all");
  if (btn) {
    btn.classList.add("testing");
    btn.innerHTML = '<span class="bulk-test-label">Testing 0/' + filtered.length + '</span>' +
      '<span class="bulk-test-track"><span class="bulk-test-progress-fill" style="width:0%"></span></span>';
  }
  let passed = 0, failed = 0;
  for (let i = 0; i < filtered.length; i++) {
    const item = filtered[i];
    const pctVal = Math.round(((i + 1) / filtered.length) * 100);
    if (btn) {
      const fill = btn.querySelector(".bulk-test-progress-fill");
      const lbl = btn.querySelector(".bulk-test-label");
      if (fill) fill.style.width = pctVal + "%";
      if (lbl) lbl.textContent = "Testing " + (i + 1) + "/" + filtered.length;
    }
    const start = Date.now();
    try {
      const res = await api("/api/debug/inference", {
        method: "POST",
        body: JSON.stringify({
          protocol: item.native_protocol || item.nativeProtocol || "chat",
          request: { model: item.model, messages: [{ role: "user", content: "hi" }], input: "hi" },
        }),
      });
      const ms = Date.now() - start;
      if (!res || res.ok === false) {
        const err = (res && res.response && res.response.error && res.response.error.message) || ("HTTP " + (res && res.http_status));
        modelsState.testResults[item.model] = { ok: false, ms, err };
        failed++;
      } else {
        modelsState.testResults[item.model] = { ok: true, ms };
        passed++;
      }
    } catch (err) {
      modelsState.testResults[item.model] = { ok: false, ms: Date.now() - start, err: err.message };
      failed++;
    }
  }
  modelsState.testing = false;
  if (btn) {
    const fill = btn.querySelector(".bulk-test-progress-fill");
    const lbl = btn.querySelector(".bulk-test-label");
    if (fill) fill.style.width = "100%";
    if (lbl) lbl.textContent = "Done (" + passed + "/" + filtered.length + ")";
    setTimeout(() => {
      btn.classList.remove("testing");
      btn.innerHTML = FLASK_ICON + '<span>Test</span>';
      btn.title = "Test filtered models";
    }, 1200);
  }
  toast("Tested " + filtered.length + " models: " + passed + " passed, " + failed + " failed");
  renderModelsContent();
}
`;
