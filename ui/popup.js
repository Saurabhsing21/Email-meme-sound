const DEFAULT_SETTINGS = {
  enabled: true,
  llmEnabled: false,
  llmProvider: "custom",
  llmModel: "gpt-4o-mini",
  llmEndpoint: "",
  llmApiKey: ""
};

const PROVIDER_DEFAULTS = {
  custom: { model: "gpt-4o-mini", endpoint: "" },
  openai: { model: "gpt-4o-mini", endpoint: "https://api.openai.com/v1/chat/completions" },
  openrouter: { model: "openai/gpt-4o-mini", endpoint: "https://openrouter.ai/api/v1/chat/completions" },
  groq: { model: "llama-3.1-8b-instant", endpoint: "https://api.groq.com/openai/v1/chat/completions" },
  anthropic: { model: "claude-3-5-haiku-latest", endpoint: "https://api.anthropic.com/v1/messages" },
  gemini: { model: "gemini-1.5-flash", endpoint: "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent" }
};

const els = {
  enabled: document.getElementById("enabled"),
  llmEnabled: document.getElementById("llmEnabled"),
  llmProvider: document.getElementById("llmProvider"),
  llmModel: document.getElementById("llmModel"),
  llmEndpoint: document.getElementById("llmEndpoint"),
  llmApiKey: document.getElementById("llmApiKey"),
  saveStart: document.getElementById("saveStart"),
  openOptions: document.getElementById("openOptions"),
  status: document.getElementById("status")
};

bootstrap();

async function bootstrap() {
  const settings = await loadSettings();
  fillForm(settings);
  bindEvents();
}

function bindEvents() {
  els.llmProvider.addEventListener("change", applyProviderDefaults);
  els.saveStart.addEventListener("click", saveAndStart);
  els.openOptions.addEventListener("click", () => chrome.runtime.openOptionsPage());
}

async function loadSettings() {
  const stored = await chrome.storage.sync.get("settings");
  return mergeSettings(DEFAULT_SETTINGS, stored.settings || {});
}

function fillForm(settings) {
  els.enabled.checked = settings.enabled;
  els.llmEnabled.checked = settings.llmEnabled;
  els.llmProvider.value = settings.llmProvider || "custom";
  els.llmModel.value = settings.llmModel || "";
  els.llmEndpoint.value = settings.llmEndpoint || "";
  els.llmApiKey.value = settings.llmApiKey || "";
}

function applyProviderDefaults() {
  const provider = els.llmProvider.value;
  const defaults = PROVIDER_DEFAULTS[provider] || PROVIDER_DEFAULTS.custom;
  if (!els.llmModel.value.trim()) {
    els.llmModel.value = defaults.model;
  }
  if (!els.llmEndpoint.value.trim()) {
    els.llmEndpoint.value = defaults.endpoint;
  }
}

async function saveAndStart() {
  const existing = await loadSettings();
  const provider = els.llmProvider.value;
  const defaults = PROVIDER_DEFAULTS[provider] || PROVIDER_DEFAULTS.custom;
  const llmModel = els.llmModel.value.trim() || defaults.model;
  const llmEndpoint = els.llmEndpoint.value.trim() || defaults.endpoint;

  const settings = mergeSettings(existing, {
    enabled: els.enabled.checked,
    llmEnabled: els.llmEnabled.checked,
    llmProvider: provider,
    llmModel,
    llmEndpoint,
    llmApiKey: els.llmApiKey.value.trim()
  });

  await chrome.storage.sync.set({ settings });
  setStatus("Saved. Classifier is ready.");
}

function mergeSettings(base, override) {
  return {
    ...base,
    ...override
  };
}

function setStatus(message) {
  els.status.textContent = message;
  setTimeout(() => {
    if (els.status.textContent === message) {
      els.status.textContent = "";
    }
  }, 2400);
}
