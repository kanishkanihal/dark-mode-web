"use strict";

const toggle = document.querySelector("#toggle");
const statusText = document.querySelector("#status");
let activeTabId = null;
let busy = false;

function isInjectableUrl(url = "") {
  return /^https?:\/\//i.test(url);
}

async function controllerAction(action) {
  await chrome.scripting.executeScript({
    target: { tabId: activeTabId },
    files: ["lib/color-utils.js", "content-script.js"],
  });

  const [result] = await chrome.scripting.executeScript({
    target: { tabId: activeTabId },
    func: (requestedAction) =>
      globalThis.__tabDarkModeController[requestedAction](),
    args: [action],
  });
  return result.result;
}

function render(state) {
  toggle.checked = state.enabled;
  toggle.disabled = busy || state.nativeDark;
  statusText.textContent = state.nativeDark
    ? "This page is already dark"
    : state.enabled
      ? "On until this page reloads"
      : "Off for this tab";
}

async function initialize() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    activeTabId = tab?.id;

    if (!activeTabId || !isInjectableUrl(tab.url)) {
      statusText.textContent = "Unavailable on this browser page";
      return;
    }

    render(await controllerAction("inspect"));
  } catch {
    statusText.textContent = "This page cannot be changed";
  }
}

toggle.addEventListener("change", async () => {
  busy = true;
  toggle.disabled = true;
  statusText.textContent = toggle.checked ? "Applying…" : "Restoring…";

  try {
    const state = await controllerAction(toggle.checked ? "enable" : "disable");
    busy = false;
    render(state);
  } catch {
    busy = false;
    toggle.checked = !toggle.checked;
    toggle.disabled = false;
    statusText.textContent = "Could not update this page";
  }
});

initialize();
