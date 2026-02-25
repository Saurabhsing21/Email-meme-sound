# 📧 Email Meme Sounds (Chrome Extension) 🔊

**Turn your boring inbox into a chaotic soundboard!**  
Stop reading emails with your eyes—start hearing them with your *soul*. This Chrome extension uses a mix of keyword magic and LLM "Big Brain" energy to classify your incoming Gmail messages and blast the perfect meme sound.

---

## 🚀 The TL;DR
You get a rejection email? **"FAAAAH!"**  
You get paid? **"MONEY!"** (Cha-ching!)  
You get a promotion? **"SUCCESS!"**  
You get an interview invite? **"ALERT!"**  

It's essentially a laugh track for your professional life.

---

## ✨ Features that'll make you go "Wait, really?"

- 🧠 **Hybrid Brain**: Uses rule-based keyword scoring for the basics and LLM fallback for when things get complicated.
- 📬 **Gmail Stalker**: Watches your inbox like a hawk (the good kind) and reacts only to new, unread threads.
- 🎛️ **Full Soundboard Control**:
  - Map specific sounds to categories like `rejection`, `money_credited`, `interview`, etc.
  - Test sounds manually (for when you just want to hear the *faaah*).
  - Adjust volume and cooldown so you don't annoy your neighbors *too* much.
- 🤖 **AI Ready**: Supports OpenAI, Anthropic, Gemini, Groq, OpenRouter, or your own custom endpoint.

---

## 🛠️ How to Summon (Installation)

1. **Clone/Download** this repository.
2. Open Chrome and navigate to `chrome://extensions`.
3. Toggle on **Developer mode** (top right corner—feel like a hacker).
4. Click **Load unpacked** and select the `/Faaah` folder.
5. Profit. (Or at least, hear the sounds of profit).

---

## ⚙️ Configuration (The "Big Brain" Stuff)

1. **Popup Power**: Click the extension icon to toggle it on/off and set up your API keys quickly.
2. **Options Page**: Go to the extension options for the deep dives:
   - Toggle categories you care about.
   - Set confidence thresholds (don't play sounds for "maybe" rejections).
   - View your recent detection history to see what the AI thinks of your life.

---

## 🎵 The Current Remix (Included Sounds)

We've bundled some essentials in `assets/sounds/`:
- `faaah.mp3`: The ultimate rejection anthem.
- `money.mp3`: The sound of a heavy bag dropping.
- `sucess.mp3`: For when you're winning at life.
- `alert.mp3`: Because some things require immediate panic.

*Want more? Drop your own MP3s into `assets/sounds/` and map them in the options!*

---

## 🕯️ Technical Boredom (Notes)

- **Privacy**: We only look at the sender, subject, and snippet of unread emails. Your dark secrets (probably) stay yours.
- **Permissions**: We ask for broad permissions to let you test custom API endpoints. Use responsibly!
- **Gmail Version**: Designed for the standard Gmail web interface. If you're using a version from 2004, it might not work.

---

### Made with ❤️ (and probably too much caffeine)
*Happy emailing!* 💌💨
