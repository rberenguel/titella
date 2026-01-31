const getEl = (id) => document.getElementById(id);
const scriptArea = getEl('script');
const recordBtn = getEl('btn-record');

// 1. On Open: Sync UI with Storage
chrome.storage.local.get(['script', 'recording'], (data) => {
  scriptArea.value = data.script || '';
  updateRecordButton(data.recording);
});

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
    recordBtn.innerHTML = '■ Stop';
    recordBtn.classList.add('recording');
  } else {
    recordBtn.innerHTML = '● Record';
    recordBtn.classList.remove('recording');
  }
}

// 3. Toggle Recording
recordBtn.addEventListener('click', async () => {
  // Get current state
  const data = await chrome.storage.local.get('recording');
  const newState = !data.recording;

  // Save state (Background & Content script will react)
  await chrome.storage.local.set({ recording: newState });
  
  // Inject content script if starting
  if (newState) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
  }
});

// 4. Run / Clear / Save (Standard)
getEl('btn-run').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
  chrome.tabs.sendMessage(tab.id, { action: 'run', script: scriptArea.value });
});

getEl('btn-clear').addEventListener('click', () => {
  chrome.storage.local.set({ script: '' });
});

// Load/Save (Same as before)
getEl('btn-load').addEventListener('click', () => getEl('file-input').click());
getEl('file-input').addEventListener('change', (e) => {
  const f = e.target.files[0];
  if(!f) return;
  const r = new FileReader();
  r.onload = (ev) => scriptArea.value = ev.target.result;
  r.readAsText(f);
});
getEl('btn-save').addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([scriptArea.value], {type:'text/plain'}));
  a.download = 'scenario.titella';
  a.click();
});