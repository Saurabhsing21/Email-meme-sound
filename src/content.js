(function initGmailWatcher() {
  const seenMessageKeys = new Map();
  const SCAN_DEBOUNCE_MS = 500;
  const ROUTE_POLL_MS = 1000;
  const MESSAGE_DEDUPE_MS = 45000;
  let debounceTimer = null;
  let initialScanDone = false;
  let lastRoute = location.href;

  bootstrap();

  function bootstrap() {
    collectExistingThreadIds();
    maybeProcessOpenThread(true);
    observeDomChanges();
    observeRouteChanges();
    initialScanDone = true;
  }

  function observeDomChanges() {
    const observer = new MutationObserver((mutations) => {
      if (!mutations || mutations.length === 0) {
        return;
      }

      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }

      debounceTimer = setTimeout(() => {
        for (const mutation of mutations) {
          for (const node of mutation.addedNodes) {
            if (!(node instanceof HTMLElement)) {
              continue;
            }

            const rows = extractRows(node);
            for (const row of rows) {
              maybeProcessRow(row, false);
            }
          }
        }
        maybeProcessOpenThread(false);
      }, SCAN_DEBOUNCE_MS);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  function collectExistingThreadIds() {
    const rows = document.querySelectorAll("tr.zA[data-legacy-thread-id]");
    rows.forEach((row) => maybeProcessRow(row, true));
  }

  function observeRouteChanges() {
    setInterval(() => {
      if (location.href !== lastRoute) {
        lastRoute = location.href;
      }
      maybeProcessOpenThread(false);
    }, ROUTE_POLL_MS);
  }

  function extractRows(node) {
    const rows = [];
    if (node.matches && node.matches("tr.zA[data-legacy-thread-id]")) {
      rows.push(node);
    }
    if (node.querySelectorAll) {
      node
        .querySelectorAll("tr.zA[data-legacy-thread-id]")
        .forEach((item) => rows.push(item));
    }
    return rows;
  }

  function buildMessageKey(threadId, subject, snippet) {
    const subjectText = (subject || "").trim().toLowerCase();
    const snippetText = (snippet || "").trim().toLowerCase();
    return `thread:${threadId}:${subjectText}:${snippetText}`;
  }

  function trimSeenSetIfNeeded() {
    const now = Date.now();
    for (const [key, ts] of seenMessageKeys.entries()) {
      if (now - ts > 5 * 60 * 1000) {
        seenMessageKeys.delete(key);
      }
    }

    if (seenMessageKeys.size <= 6000) {
      return;
    }
    const firstBatch = Array.from(seenMessageKeys.entries())
      .sort((a, b) => a[1] - b[1])
      .slice(0, 2000);
    firstBatch.forEach(([key]) => seenMessageKeys.delete(key));
  }

  function wasSeenRecently(messageKey, dedupeMs) {
    const ts = seenMessageKeys.get(messageKey);
    if (!ts) {
      return false;
    }
    return Date.now() - ts < dedupeMs;
  }

  function rememberMessageKey(messageKey) {
    seenMessageKeys.set(messageKey, Date.now());
    trimSeenSetIfNeeded();
  }

  function maybeProcessRow(row, markOnly) {
    const threadId = row.getAttribute("data-legacy-thread-id");
    if (!threadId) {
      return;
    }

    const payload = {
      sender: getText(row, ".yX.xY .yW span") || getText(row, ".yW span"),
      subject: getText(row, ".bog"),
      snippet: getText(row, ".y2"),
      source: "gmail_list",
      capturedAt: Date.now()
    };

    const messageKey = buildMessageKey(threadId, payload.subject, payload.snippet);
    if (wasSeenRecently(messageKey, MESSAGE_DEDUPE_MS)) {
      return;
    }
    rememberMessageKey(messageKey);

    if (markOnly || !initialScanDone) {
      return;
    }

    // "zE" is the class for unread row in Gmail list view.
    if (!row.classList.contains("zE")) {
      return;
    }

    payload.id = messageKey;
    if (!payload.subject && !payload.snippet) {
      return;
    }

    chrome.runtime.sendMessage({ type: "EMAIL_CANDIDATE", payload }, () => {
      const err = chrome.runtime.lastError;
      if (err) {
        // Ignore runtime wake-up errors and keep observer active.
      }
    });
  }

  function maybeProcessOpenThread(markOnly) {
    const subject =
      getText(document, "h2.hP") ||
      getText(document, "h2[data-thread-perm-id]") ||
      getText(document, "[role='main'] h2");
    const snippet = extractBestThreadSnippet();
    if (!subject && !snippet) {
      return;
    }

    const sender = getLatestSender();
    const threadId = getThreadIdFromUrl() || "open-thread";
    const messageKey = buildMessageKey(threadId, subject, snippet);
    if (markOnly || !initialScanDone) {
      return;
    }

    if (wasSeenRecently(messageKey, MESSAGE_DEDUPE_MS)) {
      return;
    }
    rememberMessageKey(messageKey);

    const payload = {
      id: messageKey,
      sender,
      subject,
      snippet,
      source: "gmail_thread_open",
      capturedAt: Date.now()
    };

    chrome.runtime.sendMessage({ type: "EMAIL_CANDIDATE", payload }, () => {
      const err = chrome.runtime.lastError;
      if (err) {
        // Ignore runtime wake-up errors and keep observer active.
      }
    });
  }

  function getThreadIdFromUrl() {
    const hash = location.hash || "";
    const match = hash.match(/#(?:inbox|all|label\/[^/]+)\/([^/?]+)/);
    return match ? match[1] : "";
  }

  function getLatestSender() {
    const senderNodes = document.querySelectorAll(".adn .gD, .adn span[email], [role='main'] .gD[email]");
    const latest = senderNodes.length ? senderNodes[senderNodes.length - 1] : null;
    if (!latest) {
      return "";
    }
    return (
      latest.getAttribute?.("email") ||
      latest.getAttribute?.("name") ||
      normalizeText(latest.textContent || "")
    );
  }

  function extractBestThreadSnippet() {
    const candidates = Array.from(
      document.querySelectorAll(".adn .a3s.aiL, .adn .a3s, .ii.gt .a3s, [role='main'] .a3s, [role='main'] .ii.gt")
    )
      .map((node) => normalizeText(node.textContent || ""))
      .filter((text) => text.length > 0)
      .sort((a, b) => b.length - a.length);

    if (!candidates.length) {
      return "";
    }
    return candidates[0].slice(0, 700);
  }

  function getText(root, selector) {
    const element = root.querySelector(selector);
    if (!element || !element.textContent) {
      return "";
    }
    return element.textContent.trim();
  }

  function normalizeText(text) {
    return String(text || "").replace(/\s+/g, " ").trim();
  }
})();
