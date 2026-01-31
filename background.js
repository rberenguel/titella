// Initialize storage on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({
    recording: false,
    script: "",
    cursorStyle: {
      shape: "arrow",
      color: "red",
      size: "medium",
    },
    keystrokeVisualization: {
      enabled: false,
      mode: "all",
    },
    hideCursorGlobal: false,
  });
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === "record:step") {
    // 1. Get current script
    chrome.storage.local.get(["script"], (result) => {
      let currentScript = result.script || "";

      // 2. Append new line
      if (currentScript && !currentScript.endsWith("\n")) currentScript += "\n";
      currentScript += msg.line;

      // 3. Save back to storage
      chrome.storage.local.set({ script: currentScript });
    });
  }
});
