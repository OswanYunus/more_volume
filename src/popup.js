const gainInput = document.querySelector("#gain");
const gainOutput = document.querySelector("#gainOutput");
const hostLabel = document.querySelector("#host");
const statusLabel = document.querySelector("#status");
const normalButton = document.querySelector("#normal");
const boostButton = document.querySelector("#boost");
const resetButton = document.querySelector("#reset");

const formatGain = (gain) => `${Math.round(Number(gain) * 100)}%`;

const setStatus = (text) => {
  statusLabel.textContent = text;
};

const updateUi = (state) => {
  const gain = Number(state?.gain ?? 1);
  gainInput.value = String(gain);
  gainOutput.value = formatGain(gain);
  hostLabel.textContent = state?.host || "Current tab";

  const count = Number(state?.mediaCount ?? 0);
  setStatus(count === 1 ? "1 media element found" : `${count} media elements found`);
};

const queryActiveTab = async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
};

const sendToTab = async (action, payload = {}) => {
  const tab = await queryActiveTab();
  if (!tab?.id) throw new Error("No active tab");

  return chrome.tabs.sendMessage(tab.id, {
    type: "MORE_VOLUME",
    action,
    ...payload
  });
};

const setGain = async (gain) => {
  gainOutput.value = formatGain(gain);
  try {
    updateUi(await sendToTab("SET_GAIN", { gain }));
  } catch (error) {
    setStatus("Refresh this page, then try again.");
  }
};

gainInput.addEventListener("input", () => {
  gainOutput.value = formatGain(gainInput.value);
});

gainInput.addEventListener("change", () => {
  setGain(gainInput.value);
});

normalButton.addEventListener("click", () => {
  setGain(1);
});

boostButton.addEventListener("click", () => {
  setGain(2.5);
});

resetButton.addEventListener("click", async () => {
  try {
    updateUi(await sendToTab("RESET_GAIN"));
  } catch (error) {
    setStatus("Refresh this page, then try again.");
  }
});

sendToTab("GET_STATE")
  .then(updateUi)
  .catch(() => {
    setStatus("Open a normal webpage with video or audio.");
  });
