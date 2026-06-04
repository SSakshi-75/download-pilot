// popup/popup.js
import { api } from '../utils/api.js';
import { ROUTES } from '../utils/constants.js';

document.addEventListener('DOMContentLoaded', () => {
  setupTabs();
  loadQueue();

  document.getElementById('options-btn').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });
});

function setupTabs() {
  const tabBtns = document.querySelectorAll('.tab-btn');
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      
      btn.classList.add('active');
      const tabId = btn.getAttribute('data-tab');
      document.getElementById(tabId).classList.add('active');

      if (tabId === 'queue') loadQueue();
      if (tabId === 'history') loadHistory();
    });
  });
}

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

async function loadQueue() {
  const container = document.getElementById('queue-list');
  try {
    const res = await api.get(ROUTES.ACTIVE);
    const downloads = res.data?.downloads || [];
    
    if (downloads.length === 0) {
      container.innerHTML = '<p class="empty-msg">No active downloads.</p>';
      return;
    }

    container.innerHTML = downloads.map(d => `
      <div class="download-card">
        <div class="download-title" title="${d.filename || d.url}">${d.filename || 'Fetching info...'}</div>
        <div class="download-meta">
          <span>${d.status.toUpperCase()}</span>
          <span>${d.progress || 0}% • ${formatBytes(d.speed)}/s</span>
        </div>
        <div class="download-progress-bar">
          <div class="download-progress-fill" style="width: ${d.progress || 0}%"></div>
        </div>
        <div class="download-actions">
          ${d.status === 'downloading' ? `<button class="btn-small action-pause" data-id="${d._id}">Pause</button>` : ''}
          ${d.status === 'paused' ? `<button class="btn-small action-resume" data-id="${d._id}">Resume</button>` : ''}
          <button class="btn-small btn-danger action-cancel" data-id="${d._id}">Cancel</button>
        </div>
      </div>
    `).join('');

    attachQueueListeners();
  } catch (error) {
    container.innerHTML = '<p class="empty-msg" style="color:#ef4444">Failed to connect to backend.</p>';
  }
}

async function loadHistory() {
  const container = document.getElementById('history-list');
  try {
    const res = await api.get(ROUTES.HISTORY);
    const downloads = res.data?.downloads || [];
    
    if (downloads.length === 0) {
      container.innerHTML = '<p class="empty-msg">No download history.</p>';
      return;
    }

    container.innerHTML = downloads.map(d => `
      <div class="download-card">
        <div class="download-title" title="${d.filename || d.url}">${d.filename || 'Unknown'}</div>
        <div class="download-meta">
          <span>${d.status.toUpperCase()}</span>
          <span>${formatBytes(d.fileSize)}</span>
        </div>
        <div class="download-actions">
          <button class="btn-small btn-danger action-delete" data-id="${d._id}">Delete Record</button>
        </div>
      </div>
    `).join('');

    attachHistoryListeners();
  } catch (error) {
    container.innerHTML = '<p class="empty-msg" style="color:#ef4444">Failed to load history.</p>';
  }
}

function attachQueueListeners() {
  document.querySelectorAll('.action-pause').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      await api.post(`${ROUTES.PAUSE}/${e.target.dataset.id}`);
      loadQueue();
    });
  });
  document.querySelectorAll('.action-resume').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      await api.post(`${ROUTES.RESUME}/${e.target.dataset.id}`);
      loadQueue();
    });
  });
  document.querySelectorAll('.action-cancel').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      await api.post(`${ROUTES.CANCEL}/${e.target.dataset.id}`);
      loadQueue();
    });
  });
}

function attachHistoryListeners() {
  document.querySelectorAll('.action-delete').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      await api.delete(`${ROUTES.DOWNLOAD}/${e.target.dataset.id}`);
      loadHistory();
    });
  });
}
