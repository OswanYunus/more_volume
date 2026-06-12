(() => {
  const DEFAULT_GAIN = 1;
  const MAX_GAIN = 6;
  const mediaNodes = new WeakMap();

  let audioContext;
  let currentGain = DEFAULT_GAIN;
  let observer;

  const clampGain = (value) => {
    const number = Number(value);
    if (!Number.isFinite(number)) return DEFAULT_GAIN;
    return Math.min(MAX_GAIN, Math.max(0, number));
  };

  const isBoosting = () => Math.abs(currentGain - DEFAULT_GAIN) > 0.001;

  const storageKey = () => `gain:${location.hostname || location.origin}`;

  const getAudioContext = () => {
    if (!audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      audioContext = new AudioContextClass();
    }

    return audioContext;
  };

  const resumeAudio = () => {
    if (audioContext?.state === "suspended") {
      audioContext.resume().catch(() => {});
    }
  };

  const connectMediaElement = (element) => {
    if (mediaNodes.has(element)) {
      mediaNodes.get(element).gain.gain.value = currentGain;
      return;
    }

    const context = getAudioContext();
    if (!context) return;

    try {
      const source = context.createMediaElementSource(element);
      const gain = context.createGain();

      gain.gain.value = currentGain;
      source.connect(gain);
      gain.connect(context.destination);
      mediaNodes.set(element, { source, gain });

      element.addEventListener("play", resumeAudio, { passive: true });
      element.addEventListener("playing", resumeAudio, { passive: true });
    } catch (error) {
      // Some protected or already-connected media elements cannot be attached.
    }
  };

  const scanForMedia = () => {
    document.querySelectorAll("video, audio").forEach((element) => {
      if (mediaNodes.has(element)) {
        mediaNodes.get(element).gain.gain.value = currentGain;
      } else if (isBoosting()) {
        connectMediaElement(element);
      }
    });
  };

  const setGain = (gain) => {
    currentGain = clampGain(gain);
    scanForMedia();
    resumeAudio();
  };

  const saveGain = (gain) => {
    chrome.storage.local.set({ [storageKey()]: clampGain(gain) });
  };

  const loadGain = () => {
    chrome.storage.local.get({ [storageKey()]: DEFAULT_GAIN }, (items) => {
      setGain(items[storageKey()]);
    });
  };

  const startObserver = () => {
    if (observer || !document.body) return;

    observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches("video, audio") || node.querySelector("video, audio")) {
            scanForMedia();
            return;
          }
        }
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
  };

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || message.type !== "MORE_VOLUME") return false;

    if (message.action === "GET_STATE") {
      scanForMedia();
      sendResponse({
        gain: currentGain,
        mediaCount: document.querySelectorAll("video, audio").length,
        host: location.hostname
      });
      return false;
    }

    if (message.action === "SET_GAIN") {
      setGain(message.gain);
      saveGain(currentGain);
      sendResponse({
        gain: currentGain,
        mediaCount: document.querySelectorAll("video, audio").length,
        host: location.hostname
      });
      return false;
    }

    if (message.action === "RESET_GAIN") {
      setGain(DEFAULT_GAIN);
      saveGain(DEFAULT_GAIN);
      sendResponse({
        gain: currentGain,
        mediaCount: document.querySelectorAll("video, audio").length,
        host: location.hostname
      });
      return false;
    }

    return false;
  });

  ["click", "keydown", "pointerdown", "touchstart"].forEach((eventName) => {
    window.addEventListener(eventName, resumeAudio, { passive: true, capture: true });
  });

  loadGain();
  scanForMedia();

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startObserver, { once: true });
  } else {
    startObserver();
  }
})();
