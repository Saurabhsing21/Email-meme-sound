const CATEGORIES = [
  "rejection",
  "selection",
  "interview",
  "money_credited",
  "promotion",
  "warning",
  "other"
];

const SOUND_OPTIONS = [
  { value: "file:assets/sounds/faaah.mp3", label: "Faaah Meme Sound" },
  { value: "file:assets/sounds/money.mp3", label: "Money Meme Sound" },
  { value: "file:assets/sounds/alert.mp3", label: "Alert Custom Sound" },
  { value: "file:assets/sounds/sucess.mp3", label: "Success Custom Sound" },
  { value: "tone:sad_trombone", label: "Sad Trombone" },
  { value: "tone:success_fanfare", label: "Success Fanfare" },
  { value: "tone:drum_roll", label: "Drum Roll" },
  { value: "tone:cash_register", label: "Cash Register" },
  { value: "tone:alert_buzzer", label: "Alert Buzzer" },
  { value: "tone:neutral_ping", label: "Neutral Ping" }
];

const DEFAULT_SETTINGS = {
  enabled: true,
  cooldownSeconds: 20,
  sameEmailCooldownSeconds: 120,
  volume: 0.7,
  confidenceThreshold: 0.8,
  lowConfidenceThreshold: 0.55,
  playLowConfidence: false,
  llmEnabled: false,
  llmProvider: "custom",
  llmModel: "gpt-4o-mini",
  llmEndpoint: "",
  llmApiKey: "",
  categories: {
    rejection: true,
    selection: true,
    interview: true,
    money_credited: true,
    promotion: true,
    warning: true,
    other: false
  },
  soundMap: {
    rejection: "file:assets/sounds/faaah.mp3",
    selection: "file:assets/sounds/sucess.mp3",
    interview: "tone:drum_roll",
    money_credited: "file:assets/sounds/money.mp3",
    promotion: "file:assets/sounds/money.mp3",
    warning: "file:assets/sounds/alert.mp3",
    other: "tone:neutral_ping"
  }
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
  volume: document.getElementById("volume"),
  volumeValue: document.getElementById("volumeValue"),
  cooldownSeconds: document.getElementById("cooldownSeconds"),
  sameEmailCooldownSeconds: document.getElementById("sameEmailCooldownSeconds"),
  confidenceThreshold: document.getElementById("confidenceThreshold"),
  lowConfidenceThreshold: document.getElementById("lowConfidenceThreshold"),
  playLowConfidence: document.getElementById("playLowConfidence"),
  llmEnabled: document.getElementById("llmEnabled"),
  llmProvider: document.getElementById("llmProvider"),
  llmModel: document.getElementById("llmModel"),
  llmEndpoint: document.getElementById("llmEndpoint"),
  llmApiKey: document.getElementById("llmApiKey"),
  categoryList: document.getElementById("categoryList"),
  saveSettings: document.getElementById("saveSettings"),
  status: document.getElementById("status"),
  refreshHistory: document.getElementById("refreshHistory"),
  history: document.getElementById("history"),
  runClassificationTest: document.getElementById("runClassificationTest"),
  testSubject: document.getElementById("testSubject"),
  testSnippet: document.getElementById("testSnippet"),
  classificationOutput: document.getElementById("classificationOutput")
};

let categoryRows = [];

bootstrap();

async function bootstrap() {
  createCategoryRows();
  await loadSettings();
  await loadHistory();
  bindEvents();
}

function bindEvents() {
  els.saveSettings.addEventListener("click", saveSettings);
  els.refreshHistory.addEventListener("click", loadHistory);
  els.volume.addEventListener("input", () => {
    els.volumeValue.textContent = Number(els.volume.value).toFixed(2);
  });
  els.llmProvider.addEventListener("change", applyProviderDefaults);
  els.runClassificationTest.addEventListener("click", runClassificationTest);
}

function createCategoryRows() {
  const fragment = document.createDocumentFragment();
  for (const category of CATEGORIES) {
    const row = document.createElement("div");
    row.className = "category-item";
    row.dataset.category = category;

    const label = document.createElement("div");
    label.className = "category-label";
    label.textContent = formatCategoryLabel(category);

    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.title = `Enable ${category}`;

    const select = document.createElement("select");
    for (const soundOption of SOUND_OPTIONS) {
      const option = document.createElement("option");
      option.value = soundOption.value;
      option.textContent = soundOption.label;
      select.appendChild(option);
    }

    const testBtn = document.createElement("button");
    testBtn.type = "button";
    testBtn.textContent = "Test";
    testBtn.className = "secondary";
    testBtn.addEventListener("click", async () => {
      await chrome.runtime.sendMessage({
        type: "TEST_SOUND",
        category
      });
    });

    row.appendChild(label);
    row.appendChild(toggle);
    row.appendChild(select);
    row.appendChild(testBtn);
    fragment.appendChild(row);
    categoryRows.push({ category, toggle, select });
  }
  els.categoryList.appendChild(fragment);
}

async function loadSettings() {
  const stored = await chrome.storage.sync.get("settings");
  const settings = mergeSettings(DEFAULT_SETTINGS, stored.settings || {});

  els.enabled.checked = settings.enabled;
  els.volume.value = settings.volume;
  els.volumeValue.textContent = Number(settings.volume).toFixed(2);
  els.cooldownSeconds.value = settings.cooldownSeconds;
  els.sameEmailCooldownSeconds.value = settings.sameEmailCooldownSeconds;
  els.confidenceThreshold.value = settings.confidenceThreshold;
  els.lowConfidenceThreshold.value = settings.lowConfidenceThreshold;
  els.playLowConfidence.checked = settings.playLowConfidence;
  els.llmEnabled.checked = settings.llmEnabled;
  els.llmProvider.value = settings.llmProvider || "custom";
  els.llmModel.value = settings.llmModel || "";
  els.llmEndpoint.value = settings.llmEndpoint || "";
  els.llmApiKey.value = settings.llmApiKey || "";

  for (const row of categoryRows) {
    row.toggle.checked = Boolean(settings.categories[row.category]);
    row.select.value = settings.soundMap[row.category] || DEFAULT_SETTINGS.soundMap[row.category];
  }
}

async function saveSettings() {
  const settings = mergeSettings(DEFAULT_SETTINGS, {
    enabled: els.enabled.checked,
    volume: clamp(Number(els.volume.value), 0, 1),
    cooldownSeconds: Math.max(0, Number(els.cooldownSeconds.value || 0)),
    sameEmailCooldownSeconds: Math.max(0, Number(els.sameEmailCooldownSeconds.value || 0)),
    confidenceThreshold: clamp(Number(els.confidenceThreshold.value), 0, 1),
    lowConfidenceThreshold: clamp(Number(els.lowConfidenceThreshold.value), 0, 1),
    playLowConfidence: els.playLowConfidence.checked,
    llmEnabled: els.llmEnabled.checked,
    llmProvider: els.llmProvider.value,
    llmModel: els.llmModel.value.trim(),
    llmEndpoint: els.llmEndpoint.value.trim(),
    llmApiKey: els.llmApiKey.value.trim(),
    categories: getCategoryToggleMap(),
    soundMap: getCategorySoundMap()
  });

  await chrome.storage.sync.set({ settings });
  setStatus("Settings saved.");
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

async function runClassificationTest() {
  const subject = els.testSubject.value.trim();
  const snippet = els.testSnippet.value.trim();
  const result = await chrome.runtime.sendMessage({
    type: "TEST_CLASSIFICATION",
    payload: { subject, snippet }
  });

  if (!result || !result.ok) {
    els.classificationOutput.textContent = `Error: ${result?.error || "unknown"}`;
    return;
  }
  els.classificationOutput.textContent = JSON.stringify(result.result, null, 2);
}

async function loadHistory() {
  const stored = await chrome.storage.local.get("history");
  const history = Array.isArray(stored.history) ? stored.history : [];

  if (history.length === 0) {
    els.history.innerHTML = '<div class="history-item">No detections yet.</div>';
    return;
  }

  const top = history.slice(0, 25);
  const html = top
    .map((item) => {
      const date = new Date(item.timestamp).toLocaleString();
      const subject = escapeHtml(item.subject || "(no subject)");
      const snippet = escapeHtml((item.snippet || "").slice(0, 160));
      return `
        <article class="history-item">
          <strong>${subject}</strong>
          <div>${snippet}</div>
          <div class="history-meta">${date} | ${item.category} | confidence ${Number(item.confidence).toFixed(2)} | source ${item.source} | played ${item.played}${item.blockedReason ? ` | blocked ${item.blockedReason}` : ""}</div>
        </article>
      `;
    })
    .join("");

  els.history.innerHTML = html;
}

function getCategoryToggleMap() {
  const map = {};
  for (const row of categoryRows) {
    map[row.category] = row.toggle.checked;
  }
  return map;
}

function getCategorySoundMap() {
  const map = {};
  for (const row of categoryRows) {
    map[row.category] = row.select.value;
  }
  return map;
}

function setStatus(message) {
  els.status.textContent = message;
  setTimeout(() => {
    if (els.status.textContent === message) {
      els.status.textContent = "";
    }
  }, 2200);
}

function mergeSettings(base, override) {
  return {
    ...base,
    ...override,
    categories: {
      ...base.categories,
      ...(override.categories || {})
    },
    soundMap: {
      ...base.soundMap,
      ...(override.soundMap || {})
    }
  };
}

function clamp(value, min, max) {
  if (Number.isNaN(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatCategoryLabel(category) {
  return category
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
