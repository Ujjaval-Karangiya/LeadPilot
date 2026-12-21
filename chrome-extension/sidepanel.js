document.addEventListener('DOMContentLoaded', () => {
  const listEl = document.getElementById('list');
  chrome.storage.local.get(['quickNotes'], (res) => {
    const notes = Array.isArray(res.quickNotes) ? res.quickNotes : [];
    if (notes.length === 0) {
      listEl.innerHTML = '<div class="item">No quick reminders saved yet.</div>';
      return;
    }
    listEl.innerHTML = notes
      .map(
        (n) =>
          `<div class="item"><strong>${n.name}</strong><br/><small>${n.notes || 'No notes'}</small></div>`
      )
      .join('');
  });
});
