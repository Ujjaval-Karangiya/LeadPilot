const DEFAULT_URL = 'http://localhost:5173';

document.addEventListener('DOMContentLoaded', () => {
  const appUrlInput = document.getElementById('appUrl');
  const openAppBtn = document.getElementById('openApp');
  const openSidePanelBtn = document.getElementById('openSidePanel');
  const saveQuickNoteBtn = document.getElementById('saveQuickNote');
  const statusEl = document.getElementById('status');

  chrome.storage.local.get(['leadpilotAppUrl'], (res) => {
    appUrlInput.value = res.leadpilotAppUrl || DEFAULT_URL;
  });

  appUrlInput.addEventListener('change', () => {
    chrome.storage.local.set({ leadpilotAppUrl: appUrlInput.value.trim() || DEFAULT_URL });
  });

  openAppBtn.addEventListener('click', () => {
    const url = appUrlInput.value.trim() || DEFAULT_URL;
    chrome.tabs.create({ url });
  });

  openSidePanelBtn.addEventListener('click', async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab && chrome.sidePanel) {
        await chrome.sidePanel.open({ windowId: tab.windowId });
      }
    } catch {
      statusEl.textContent = 'Side panel is supported in Chrome 114+.';
    }
  });

  saveQuickNoteBtn.addEventListener('click', () => {
    const name = document.getElementById('leadName').value.trim();
    const url = document.getElementById('leadUrl').value.trim();
    const notes = document.getElementById('leadNotes').value.trim();
    if (!name) {
      statusEl.textContent = 'Please enter a candidate name.';
      return;
    }

    chrome.storage.local.get(['quickNotes'], (res) => {
      const list = Array.isArray(res.quickNotes) ? res.quickNotes : [];
      list.unshift({ name, url, notes, createdAt: new Date().toISOString() });
      chrome.storage.local.set({ quickNotes: list.slice(0, 20) }, () => {
        statusEl.textContent = `Saved reminder for ${name}.`;
        document.getElementById('leadName').value = '';
        document.getElementById('leadUrl').value = '';
        document.getElementById('leadNotes').value = '';
      });
    });
  });
});
