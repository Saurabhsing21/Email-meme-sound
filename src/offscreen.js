const TONE_PATTERNS = {
  sad_trombone: [
    { freq: 392, duration: 0.2, type: "sawtooth" },
    { freq: 370, duration: 0.2, type: "sawtooth" },
    { freq: 330, duration: 0.22, type: "sawtooth" },
    { freq: 262, duration: 0.35, type: "sawtooth" }
  ],
  success_fanfare: [
    { freq: 523, duration: 0.12, type: "triangle" },
    { freq: 659, duration: 0.12, type: "triangle" },
    { freq: 784, duration: 0.15, type: "triangle" },
    { rest: 0.05 },
    { freq: 1046, duration: 0.3, type: "triangle" }
  ],
  drum_roll: [
    { freq: 180, duration: 0.06, type: "square" },
    { freq: 196, duration: 0.06, type: "square" },
    { freq: 220, duration: 0.06, type: "square" },
    { freq: 247, duration: 0.06, type: "square" },
    { freq: 262, duration: 0.12, type: "square" }
  ],
  cash_register: [
    { freq: 740, duration: 0.12, type: "sine" },
    { rest: 0.04 },
    { freq: 932, duration: 0.22, type: "sine" }
  ],
  alert_buzzer: [
    { freq: 220, duration: 0.09, type: "square" },
    { rest: 0.05 },
    { freq: 200, duration: 0.1, type: "square" },
    { rest: 0.06 },
    { freq: 180, duration: 0.13, type: "square" }
  ],
  neutral_ping: [
    { freq: 660, duration: 0.08, type: "sine" },
    { freq: 784, duration: 0.09, type: "sine" }
  ]
};

let audioContext = null;
let activeNodes = [];
let currentAudio = null;

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || message.type !== "PLAY_SOUND") {
    return;
  }

  playSound(message.soundToken, message.volume)
    .then(() => sendResponse({ ok: true }))
    .catch((error) => sendResponse({ ok: false, error: error.message }));

  return true;
});

async function playSound(soundToken, volume = 0.7) {
  stopCurrentPlayback();
  const safeVolume = clamp(Number(volume), 0, 1);

  if (!soundToken || typeof soundToken !== "string") {
    return;
  }

  if (soundToken.startsWith("tone:")) {
    const toneId = soundToken.replace("tone:", "");
    const pattern = TONE_PATTERNS[toneId] || TONE_PATTERNS.neutral_ping;
    await playTonePattern(pattern, safeVolume);
    return;
  }

  if (soundToken.startsWith("file:")) {
    const filePath = soundToken.replace("file:", "");
    await playAudioFile(filePath, safeVolume);
    return;
  }

  await playTonePattern(TONE_PATTERNS.neutral_ping, safeVolume);
}

function stopCurrentPlayback() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }

  for (const node of activeNodes) {
    try {
      node.stop();
    } catch (_error) {
      // Ignore if already stopped.
    }
    try {
      node.disconnect();
    } catch (_error) {
      // Ignore if already disconnected.
    }
  }
  activeNodes = [];
}

async function playTonePattern(pattern, volume) {
  const ctx = getAudioContext();
  await ctx.resume();

  const masterGain = ctx.createGain();
  masterGain.gain.value = volume;
  masterGain.connect(ctx.destination);

  const startTime = ctx.currentTime + 0.01;
  let cursor = startTime;

  for (const step of pattern) {
    if (step.rest) {
      cursor += step.rest;
      continue;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const duration = step.duration || 0.1;

    osc.frequency.value = step.freq || 440;
    osc.type = step.type || "sine";

    gain.gain.setValueAtTime(0.0001, cursor);
    gain.gain.exponentialRampToValueAtTime(0.6, cursor + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, cursor + duration);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.start(cursor);
    osc.stop(cursor + duration + 0.01);
    activeNodes.push(osc, gain);

    cursor += duration;
  }

  const totalMs = Math.ceil((cursor - startTime + 0.03) * 1000);
  await delay(totalMs);
  try {
    masterGain.disconnect();
  } catch (_error) {
    // Ignore.
  }
}

async function playAudioFile(relativePath, volume) {
  currentAudio = new Audio(chrome.runtime.getURL(relativePath));
  currentAudio.volume = volume;
  await currentAudio.play();
}

function getAudioContext() {
  if (!audioContext) {
    audioContext = new AudioContext();
  }
  return audioContext;
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
