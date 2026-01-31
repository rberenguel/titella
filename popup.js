const getEl = (id) => document.getElementById(id);
const scriptArea = getEl("script");
const recordBtn = getEl("btn-record");

// 1. On Open: Sync UI with Storage
chrome.storage.local.get(
  [
    "script",
    "recording",
    "cursorStyle",
    "keystrokeVisualization",
    "hideCursorGlobal",
  ],
  (data) => {
    scriptArea.value = data.script || "";
    updateRecordButton(data.recording);

    // Load settings into UI
    if (data.cursorStyle) {
      getEl("cursor-shape").value = data.cursorStyle.shape || "arrow";
      getEl("cursor-color").value = data.cursorStyle.color || "red";
      getEl("cursor-size").value = data.cursorStyle.size || "medium";
    }
    if (data.keystrokeVisualization) {
      getEl("keystroke-enabled").checked =
        data.keystrokeVisualization.enabled || false;
      getEl("keystroke-mode").value = data.keystrokeVisualization.mode || "all";
      getEl("keystroke-mode").disabled = !data.keystrokeVisualization.enabled;
    }
    getEl("hide-cursor-global").checked = data.hideCursorGlobal || false;
  },
);

// 2. Listen for Storage Changes (Live Update)
chrome.storage.onChanged.addListener((changes) => {
  if (changes.script) {
    scriptArea.value = changes.script.newValue;
    scriptArea.scrollTop = scriptArea.scrollHeight;
  }
  if (changes.recording) {
    updateRecordButton(changes.recording.newValue);
  }
});

function updateRecordButton(isRecording) {
  if (isRecording) {
    recordBtn.innerHTML = '<i class="ph-light ph-stop"></i> Stop';
    recordBtn.classList.add("recording");
  } else {
    recordBtn.innerHTML = '<i class="ph-light ph-record"></i> Record';
    recordBtn.classList.remove("recording");
  }
}

// 3. Toggle Recording
recordBtn.addEventListener("click", async () => {
  // Get current state
  const data = await chrome.storage.local.get("recording");
  const newState = !data.recording;

  // Save state (Background & Content script will react)
  await chrome.storage.local.set({ recording: newState });

  // Inject content script if starting
  if (newState) {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"],
    });
  }
});

// 4. Run / Clear / Save (Standard)
getEl("btn-run").addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ["content.js"],
  });
  chrome.tabs.sendMessage(tab.id, { action: "run", script: scriptArea.value });
});

getEl("btn-clear").addEventListener("click", () => {
  chrome.storage.local.set({ script: "" });
});

// Load/Save (Same as before)
getEl("btn-load").addEventListener("click", () => getEl("file-input").click());
getEl("file-input").addEventListener("change", (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = (ev) => (scriptArea.value = ev.target.result);
  r.readAsText(f);
});
getEl("btn-save").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([scriptArea.value], { type: "text/plain" }),
  );
  a.download = "scenario.titella";
  a.click();
});

// Settings handlers
getEl("cursor-shape").addEventListener("change", (e) => {
  chrome.storage.local.get("cursorStyle", (data) => {
    const cursorStyle = data.cursorStyle || {};
    cursorStyle.shape = e.target.value;
    chrome.storage.local.set({ cursorStyle });
  });
});

getEl("cursor-color").addEventListener("change", (e) => {
  chrome.storage.local.get("cursorStyle", (data) => {
    const cursorStyle = data.cursorStyle || {};
    cursorStyle.color = e.target.value;
    chrome.storage.local.set({ cursorStyle });
  });
});

getEl("cursor-size").addEventListener("change", (e) => {
  chrome.storage.local.get("cursorStyle", (data) => {
    const cursorStyle = data.cursorStyle || {};
    cursorStyle.size = e.target.value;
    chrome.storage.local.set({ cursorStyle });
  });
});

getEl("hide-cursor-global").addEventListener("change", (e) => {
  chrome.storage.local.set({ hideCursorGlobal: e.target.checked });
});

getEl("keystroke-enabled").addEventListener("change", (e) => {
  chrome.storage.local.get("keystrokeVisualization", (data) => {
    const keystrokeVisualization = data.keystrokeVisualization || {};
    keystrokeVisualization.enabled = e.target.checked;
    chrome.storage.local.set({ keystrokeVisualization });
    getEl("keystroke-mode").disabled = !e.target.checked;
  });
});

getEl("keystroke-mode").addEventListener("change", (e) => {
  chrome.storage.local.get("keystrokeVisualization", (data) => {
    const keystrokeVisualization = data.keystrokeVisualization || {};
    keystrokeVisualization.mode = e.target.value;
    chrome.storage.local.set({ keystrokeVisualization });
  });
});
