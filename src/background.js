const CATEGORY_LIST = [
  "rejection",
  "selection",
  "interview",
  "money_credited",
  "promotion",
  "warning",
  "other"
];

const DEFAULT_SOUND_MAP = {
  rejection: "file:assets/sounds/faaah.mp3",
  selection: "file:assets/sounds/sucess.mp3",
  interview: "tone:drum_roll",
  money_credited: "file:assets/sounds/money.mp3",
  promotion: "file:assets/sounds/money.mp3",
  warning: "file:assets/sounds/alert.mp3",
  other: "tone:neutral_ping"
};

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
  soundMap: DEFAULT_SOUND_MAP
};

const RULES = {
  rejection: [
    { pattern: /\bunfortunately\b/i, weight: 1.0, label: "unfortunately" },
    { pattern: /\bnot selected\b/i, weight: 1.2, label: "not selected" },
    { pattern: /\bnot (moving|proceeding) forward\b/i, weight: 1.2, label: "not moving forward" },
    { pattern: /\bregret to inform\b/i, weight: 1.2, label: "regret to inform" },
    { pattern: /\bsorry[, ]+you are not selected\b/i, weight: 1.3, label: "sorry not selected" },
    { pattern: /\bposition has been filled\b/i, weight: 1.0, label: "position filled" },
    { pattern: /\bwe have decided to pursue other candidates\b/i, weight: 1.3, label: "other candidates" },
    { pattern: /\brejected?\b/i, weight: 1.1, label: "rejected" }
  ],
  selection: [
    { pattern: /\bcongratulations\b/i, weight: 1.0, label: "congratulations" },
    { pattern: /\bpleased to offer\b/i, weight: 1.3, label: "pleased to offer" },
    { pattern: /\boffer letter\b/i, weight: 1.2, label: "offer letter" },
    { pattern: /\bwelcome aboard\b/i, weight: 1.2, label: "welcome aboard" },
    { pattern: /\bselected for\b/i, weight: 1.0, label: "selected" },
    { pattern: /\bwe are excited to (have|offer)\b/i, weight: 1.1, label: "excited to offer" }
  ],
  interview: [
    { pattern: /\binterview\b/i, weight: 1.0, label: "interview" },
    { pattern: /\b(schedule|book) (a )?(call|meeting)\b/i, weight: 1.1, label: "schedule call" },
    { pattern: /\bnext round\b/i, weight: 1.1, label: "next round" },
    { pattern: /\bassessment\b/i, weight: 0.8, label: "assessment" },
    { pattern: /\btechnical round\b/i, weight: 1.0, label: "technical round" }
  ],
  money_credited: [
    { pattern: /\bamount credited\b/i, weight: 1.3, label: "amount credited" },
    { pattern: /\b(credit|credited) to your account\b/i, weight: 1.3, label: "credited to account" },
    { pattern: /\bpayment received\b/i, weight: 1.2, label: "payment received" },
    { pattern: /\bsalary credited\b/i, weight: 1.4, label: "salary credited" },
    { pattern: /\brefund (processed|credited)\b/i, weight: 1.2, label: "refund credited" },
    { pattern: /\bdeposit successful\b/i, weight: 1.1, label: "deposit successful" },
    { pattern: /\bupi credit\b/i, weight: 1.2, label: "upi credit" }
  ],
  promotion: [
    { pattern: /\bpromot(?:ed|ion)\b/i, weight: 1.2, label: "promotion" },
    { pattern: /\bsalary (increase|revision|raise)\b/i, weight: 1.1, label: "salary increase" },
    { pattern: /\bnew role\b/i, weight: 0.9, label: "new role" },
    { pattern: /\bcompensation update\b/i, weight: 1.1, label: "compensation update" },
    { pattern: /\bbonus\b/i, weight: 0.8, label: "bonus" }
  ],
  warning: [
    { pattern: /\bwarning\b/i, weight: 1.2, label: "warning" },
    { pattern: /\bpolicy violation\b/i, weight: 1.2, label: "policy violation" },
    { pattern: /\bfinal notice\b/i, weight: 1.1, label: "final notice" },
    { pattern: /\bnon-compliance\b/i, weight: 1.0, label: "non-compliance" },
    { pattern: /\bdisciplinary\b/i, weight: 1.1, label: "disciplinary" }
  ]
};

const OFFSCREEN_URL = "ui/offscreen.html";
const CACHE_MAX = 500;
const HISTORY_MAX = 200;
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const PROVIDER_DEFAULTS = {
  custom: { model: "gpt-4o-mini", endpoint: "" },
  openai: { model: "gpt-4o-mini", endpoint: "https://api.openai.com/v1/chat/completions" },
  openrouter: { model: "openai/gpt-4o-mini", endpoint: "https://openrouter.ai/api/v1/chat/completions" },
  groq: { model: "llama-3.1-8b-instant", endpoint: "https://api.groq.com/openai/v1/chat/completions" },
  anthropic: { model: "claude-3-5-haiku-latest", endpoint: "https://api.anthropic.com/v1/messages" },
  gemini: { model: "gemini-1.5-flash", endpoint: "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent" }
};
const recentIds = new Map();

chrome.runtime.onInstalled.addListener(async () => {
  await ensureSettings();
});

chrome.runtime.onStartup.addListener(async () => {
  await ensureSettings();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || !message.type) {
    return;
  }

  if (message.type === "EMAIL_CANDIDATE") {
    handleEmailCandidate(message.payload)
      .then((result) => sendResponse({ ok: true, result }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === "TEST_SOUND") {
    testSound(message.category)
      .then((result) => sendResponse({ ok: true, result }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === "TEST_CLASSIFICATION") {
    testClassification(message.payload)
      .then((result) => sendResponse({ ok: true, result }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
});

async function handleEmailCandidate(payload) {
  if (!payload || (!payload.subject && !payload.snippet)) {
    return { skipped: true, reason: "empty_payload" };
  }

  const settings = await ensureSettings();
  if (!settings.enabled) {
    return { skipped: true, reason: "disabled" };
  }

  const id = payload.id || hashText(`${payload.subject}|${payload.snippet}|${payload.sender || ""}`);
  if (isRecentId(id, settings.sameEmailCooldownSeconds)) {
    return { skipped: true, reason: "deduped" };
  }

  rememberId(id);
  const classification = await classifyPayload(payload, settings);
  const categoryEnabled = Boolean(settings.categories[classification.category]);
  const canPlayByConfidence =
    classification.confidence >= settings.confidenceThreshold ||
    (settings.playLowConfidence && classification.confidence >= settings.lowConfidenceThreshold);

  const cooldownActive = await isCooldownActive(settings.cooldownSeconds);
  const shouldPlay = categoryEnabled && canPlayByConfidence && !cooldownActive;
  const blockedReason = resolveBlockedReason({
    categoryEnabled,
    canPlayByConfidence,
    cooldownActive
  });

  let played = false;
  if (shouldPlay) {
    const soundToken = settings.soundMap[classification.category] || DEFAULT_SOUND_MAP[classification.category];
    played = await playSound(soundToken, settings.volume);
    if (played) {
      await chrome.storage.local.set({ lastSoundAt: Date.now() });
    }
  }

  await appendHistory({
    id,
    timestamp: Date.now(),
    sender: payload.sender || "",
    subject: payload.subject || "",
    snippet: payload.snippet || "",
    category: classification.category,
    confidence: classification.confidence,
    reason: classification.reason || "",
    source: classification.source,
    blockedReason,
    played
  });

  return {
    skipped: false,
    classification,
    played,
    cooldownActive,
    blockedReason
  };
}

async function testSound(category) {
  const settings = await ensureSettings();
  const targetCategory = CATEGORY_LIST.includes(category) ? category : "other";
  const soundToken = settings.soundMap[targetCategory] || DEFAULT_SOUND_MAP[targetCategory];
  const played = await playSound(soundToken, settings.volume);
  return { category: targetCategory, soundToken, played };
}

async function testClassification(payload) {
  const settings = await ensureSettings();
  const classification = await classifyPayload(
    {
      id: "manual_test",
      subject: payload?.subject || "",
      snippet: payload?.snippet || "",
      sender: payload?.sender || ""
    },
    settings,
    { skipCache: true }
  );
  return classification;
}

async function classifyPayload(payload, settings, options = {}) {
  const textHash = hashText(`${payload.subject || ""}\n${payload.snippet || ""}`);
  if (!options.skipCache) {
    const cached = await getCachedClassification(textHash);
    if (cached) {
      return { ...cached, cached: true };
    }
  }

  const rulesResult = classifyWithRules(payload);
  let finalResult = rulesResult;

  const llmConfigured = settings.llmEnabled && hasLlmConfig(settings);
  if (llmConfigured) {
    const llmResult = await classifyWithLlm(payload, settings).catch(() => null);
    if (llmResult) {
      finalResult = llmResult;
    }
  }

  await setCachedClassification(textHash, finalResult);
  return finalResult;
}

function classifyWithRules(payload) {
  const text = `${payload.subject || ""}\n${payload.snippet || ""}`.toLowerCase();
  const scores = {};
  const matches = {};

  for (const category of CATEGORY_LIST) {
    scores[category] = 0;
    matches[category] = [];
  }

  for (const [category, rules] of Object.entries(RULES)) {
    for (const rule of rules) {
      if (rule.pattern.test(text)) {
        scores[category] += rule.weight;
        matches[category].push(rule.label);
      }
    }
  }

  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [bestCategory, bestScore] = sorted[0];
  const secondScore = sorted[1] ? sorted[1][1] : 0;

  if (bestScore <= 0) {
    return {
      category: "other",
      confidence: 0.4,
      reason: "No matching rule keywords.",
      source: "rules"
    };
  }

  const margin = Math.max(0, bestScore - secondScore);
  let confidence = 0.55 + Math.min(0.3, bestScore * 0.08) + Math.min(0.2, margin * 0.15);
  confidence = clamp(confidence, 0, 0.98);

  return {
    category: bestCategory,
    confidence,
    reason: matches[bestCategory].length
      ? `Matched: ${matches[bestCategory].slice(0, 3).join(", ")}`
      : "Rule-based classification.",
    source: "rules"
  };
}

async function classifyWithLlm(payload, settings) {
  const provider = normalizeProvider(settings.llmProvider);
  const model = resolveProviderModel(provider, settings.llmModel);
  const endpoint = resolveProviderEndpoint(provider, settings.llmEndpoint, model);
  if (!endpoint) {
    throw new Error("LLM endpoint is not configured.");
  }

  const systemPrompt = [
    "You classify job-related emails into one category.",
    `Allowed categories: ${CATEGORY_LIST.join(", ")}.`,
    "Return strict JSON only: {\"category\":\"...\",\"confidence\":0.0,\"reason\":\"...\"}.",
    "Confidence must be between 0 and 1."
  ].join(" ");
  const userPayload = {
    sender: payload.sender || "",
    subject: payload.subject || "",
    snippet: payload.snippet || ""
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const request = buildProviderRequest(provider, endpoint, model, settings.llmApiKey, systemPrompt, userPayload);
    const response = await fetch(request.url, {
      method: "POST",
      headers: request.headers,
      body: JSON.stringify(request.body),
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`LLM request failed with status ${response.status}`);
    }

    const data = await response.json();
    const parsed = extractProviderClassification(provider, data);
    return normalizeClassification(parsed);
  } finally {
    clearTimeout(timeout);
  }
}

function buildProviderRequest(provider, endpoint, model, apiKey, systemPrompt, userPayload) {
  if (provider === "openai" || provider === "openrouter" || provider === "groq") {
    return {
      url: endpoint,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey || ""}`
      },
      body: {
        model,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: JSON.stringify(userPayload) }
        ]
      }
    };
  }

  if (provider === "anthropic") {
    return {
      url: endpoint,
      headers: {
        "Content-Type": "application/json",
        "anthropic-version": "2023-06-01",
        "x-api-key": apiKey || ""
      },
      body: {
        model,
        max_tokens: 300,
        temperature: 0,
        messages: [
          {
            role: "user",
            content: `${systemPrompt}\n\nInput JSON:\n${JSON.stringify(userPayload)}`
          }
        ]
      }
    };
  }

  if (provider === "gemini") {
    return {
      url: injectGeminiApiKey(endpoint, apiKey),
      headers: {
        "Content-Type": "application/json"
      },
      body: {
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json"
        },
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `${systemPrompt}\n\nInput JSON:\n${JSON.stringify(userPayload)}`
              }
            ]
          }
        ]
      }
    };
  }

  return {
    url: endpoint,
    headers: buildCustomHeaders(apiKey),
    body: {
      task: "email_category_classification",
      categories: CATEGORY_LIST,
      input: userPayload,
      requirements: [
        "Return JSON with keys: category, confidence, reason.",
        "category must be one of the provided categories.",
        "confidence must be a number between 0 and 1."
      ]
    }
  };
}

function extractProviderClassification(provider, data) {
  if (provider === "openai" || provider === "openrouter" || provider === "groq") {
    const content = data?.choices?.[0]?.message?.content;
    return parseClassificationPayload(content);
  }

  if (provider === "anthropic") {
    const content = Array.isArray(data?.content)
      ? data.content
        .map((item) => (item && item.type === "text" ? item.text : ""))
        .join("\n")
        .trim()
      : "";
    return parseClassificationPayload(content);
  }

  if (provider === "gemini") {
    const parts = data?.candidates?.[0]?.content?.parts;
    const text = Array.isArray(parts)
      ? parts
        .map((part) => (typeof part?.text === "string" ? part.text : ""))
        .join("\n")
        .trim()
      : "";
    return parseClassificationPayload(text);
  }

  if (typeof data?.category === "string") {
    return data;
  }
  if (typeof data?.output === "string") {
    return parseClassificationPayload(data.output);
  }
  return parseClassificationPayload(JSON.stringify(data || {}));
}

function parseClassificationPayload(content) {
  if (content && typeof content === "object") {
    return content;
  }
  const text = String(content || "").trim();
  if (!text) {
    throw new Error("LLM returned empty content.");
  }

  const json = safeJsonParse(text);
  if (json) {
    return json;
  }

  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start >= 0 && end > start) {
    const nested = safeJsonParse(text.slice(start, end + 1));
    if (nested) {
      return nested;
    }
  }

  throw new Error("Unable to parse LLM JSON output.");
}

function normalizeClassification(data) {
  const category = typeof data?.category === "string" ? data.category.toLowerCase().trim() : "other";
  if (!CATEGORY_LIST.includes(category)) {
    throw new Error("LLM returned unsupported category.");
  }

  const confidence = clamp(Number(data?.confidence || 0), 0, 1);
  const reason = typeof data?.reason === "string" ? data.reason.slice(0, 200) : "LLM classification";

  return {
    category,
    confidence: confidence || 0.5,
    reason,
    source: "llm"
  };
}

function buildCustomHeaders(apiKey) {
  const headers = {
    "Content-Type": "application/json"
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  return headers;
}

function hasLlmConfig(settings) {
  const provider = normalizeProvider(settings.llmProvider);
  const model = resolveProviderModel(provider, settings.llmModel);
  const endpoint = resolveProviderEndpoint(provider, settings.llmEndpoint, model);
  return Boolean(endpoint);
}

function normalizeProvider(provider) {
  const value = String(provider || "custom").toLowerCase().trim();
  if (Object.prototype.hasOwnProperty.call(PROVIDER_DEFAULTS, value)) {
    return value;
  }
  return "custom";
}

function resolveProviderModel(provider, model) {
  if (model && String(model).trim()) {
    return String(model).trim();
  }
  return PROVIDER_DEFAULTS[provider]?.model || PROVIDER_DEFAULTS.custom.model;
}

function resolveProviderEndpoint(provider, endpoint, model) {
  const raw = endpoint && String(endpoint).trim() ? String(endpoint).trim() : PROVIDER_DEFAULTS[provider]?.endpoint || "";
  if (!raw) {
    return "";
  }
  if (provider === "gemini") {
    return raw.replace("{model}", encodeURIComponent(model));
  }
  return raw;
}

function injectGeminiApiKey(endpoint, apiKey) {
  if (!apiKey) {
    return endpoint;
  }
  const separator = endpoint.includes("?") ? "&" : "?";
  if (endpoint.includes("key=")) {
    return endpoint;
  }
  return `${endpoint}${separator}key=${encodeURIComponent(apiKey)}`;
}

function safeJsonParse(text) {
  try {
    return JSON.parse(text);
  } catch (_error) {
    return null;
  }
}

async function playSound(soundToken, volume) {
  try {
    await ensureOffscreenDocument();
    const response = await chrome.runtime.sendMessage({
      type: "PLAY_SOUND",
      soundToken,
      volume: clamp(Number(volume), 0, 1)
    });
    return Boolean(response && response.ok);
  } catch (_error) {
    return false;
  }
}

async function ensureOffscreenDocument() {
  const offscreenUrl = chrome.runtime.getURL(OFFSCREEN_URL);
  if (chrome.runtime.getContexts) {
    const contexts = await chrome.runtime.getContexts({
      contextTypes: ["OFFSCREEN_DOCUMENT"],
      documentUrls: [offscreenUrl]
    });
    if (contexts && contexts.length > 0) {
      return;
    }
  }

  try {
    await chrome.offscreen.createDocument({
      url: OFFSCREEN_URL,
      reasons: ["AUDIO_PLAYBACK"],
      justification: "Play category sounds for classified emails."
    });
  } catch (error) {
    if (!String(error?.message || "").includes("Only a single offscreen document")) {
      throw error;
    }
  }
}

function isRecentId(id, windowSeconds = 600) {
  if (!windowSeconds || windowSeconds <= 0) {
    return false;
  }
  const now = Date.now();
  const ts = recentIds.get(id);
  if (!ts) {
    return false;
  }
  return now - ts < windowSeconds * 1000;
}

function rememberId(id) {
  const now = Date.now();
  recentIds.set(id, now);
  if (recentIds.size > 2000) {
    const entries = [...recentIds.entries()].sort((a, b) => a[1] - b[1]);
    for (let i = 0; i < 500; i += 1) {
      recentIds.delete(entries[i][0]);
    }
  }
}

async function isCooldownActive(cooldownSeconds) {
  if (!cooldownSeconds || cooldownSeconds <= 0) {
    return false;
  }
  const { lastSoundAt } = await chrome.storage.local.get("lastSoundAt");
  if (!lastSoundAt) {
    return false;
  }
  return Date.now() - lastSoundAt < cooldownSeconds * 1000;
}

async function ensureSettings() {
  const stored = await chrome.storage.sync.get("settings");
  const merged = mergeSettings(DEFAULT_SETTINGS, stored.settings || {});
  if (!stored.settings || JSON.stringify(stored.settings) !== JSON.stringify(merged)) {
    await chrome.storage.sync.set({ settings: merged });
  }
  return merged;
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

async function getCachedClassification(textHash) {
  const { classificationCache } = await chrome.storage.local.get("classificationCache");
  if (!classificationCache || !classificationCache[textHash]) {
    return null;
  }
  const cached = classificationCache[textHash];
  if (Date.now() - cached.cachedAt > CACHE_TTL_MS) {
    return null;
  }
  return {
    category: cached.category,
    confidence: cached.confidence,
    reason: cached.reason,
    source: cached.source
  };
}

async function setCachedClassification(textHash, result) {
  const stored = await chrome.storage.local.get("classificationCache");
  const cache = stored.classificationCache || {};
  cache[textHash] = {
    category: result.category,
    confidence: result.confidence,
    reason: result.reason,
    source: result.source,
    cachedAt: Date.now()
  };

  const keys = Object.keys(cache);
  if (keys.length > CACHE_MAX) {
    keys
      .sort((a, b) => cache[a].cachedAt - cache[b].cachedAt)
      .slice(0, keys.length - CACHE_MAX)
      .forEach((key) => delete cache[key]);
  }

  await chrome.storage.local.set({ classificationCache: cache });
}

async function appendHistory(entry) {
  const stored = await chrome.storage.local.get("history");
  const history = Array.isArray(stored.history) ? stored.history : [];
  history.unshift(entry);
  if (history.length > HISTORY_MAX) {
    history.length = HISTORY_MAX;
  }
  await chrome.storage.local.set({ history });
}

function resolveBlockedReason(state) {
  if (state.cooldownActive) {
    return "cooldown_active";
  }
  if (!state.categoryEnabled) {
    return "category_disabled";
  }
  if (!state.canPlayByConfidence) {
    return "below_confidence_threshold";
  }
  return "";
}

function hashText(text) {
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 33) ^ text.charCodeAt(i);
  }
  return (hash >>> 0).toString(16);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
