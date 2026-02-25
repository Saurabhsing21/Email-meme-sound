# Email Meme Sounds (Chrome Extension)

Chrome extension that classifies Gmail emails into categories (rejection, selection, interview, money_credited, promotion, warning, other) and plays a mapped sound.

## What is implemented

- Manifest V3 extension scaffold.
- Action popup for quick start:
  - Enable/disable extension.
  - Select LLM provider.
  - Set API key, model, and endpoint override.
- Gmail list watcher for unread incoming threads.
- Hybrid classifier:
  - Rule-based keyword scoring.
  - Optional LLM fallback endpoint.
- Offscreen audio playback engine.
- Options page for:
  - Category toggles.
  - Sound mapping.
  - Confidence thresholds.
  - LLM endpoint/API key.
  - Cooldown/volume controls.
  - Manual test classification + sound testing.
  - Recent detection history.
- Built-in mapping support for `assets/sounds/faaah.mp3` as the default rejection sound.

## Load the extension

1. Open Chrome and go to `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked**.
4. Select this folder: `/Users/apple/Desktop/Faaah`.

## Configure

1. Open extension **Options**.
2. Keep rule-only mode for local classification, or enable LLM fallback and set endpoint.
3. Adjust thresholds and category sounds.
4. Open Gmail in a tab and wait for unread incoming rows.

## Quick start from popup

1. Click the extension icon.
2. Turn on **LLM Enabled**.
3. Select provider (`OpenAI`, `OpenRouter`, `Groq`, `Anthropic`, `Google Gemini`, or `Custom Endpoint`).
4. Enter API key and click **Save & Start**.

## Optional custom sounds

1. Put your audio files into `assets/sounds/`.
2. Current bundled file sounds in this project:
   - `assets/sounds/faaah.mp3`
   - `assets/sounds/alert.mp3`
   - `assets/sounds/sucess.mp3`
3. In options, choose one of the `file:assets/sounds/...` entries.

## Notes

- Current Gmail detector targets list rows (`tr.zA`) and only processes newly seen unread rows.
- Current setup requests broad host permissions for flexible LLM endpoint testing; tighten this for production release.
- Keep API keys out of production extension builds. Prefer a backend proxy/token broker.
