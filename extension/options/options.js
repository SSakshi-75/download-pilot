// options/options.js
import { storage } from '../utils/storage.js';
import { STORAGE_KEYS, DEFAULT_SETTINGS } from '../utils/constants.js';

document.addEventListener('DOMContentLoaded', restoreOptions);
document.getElementById('save-btn').addEventListener('click', saveOptions);

async function restoreOptions() {
  const settings = await storage.getSync(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  
  document.getElementById('enable-extension').checked = settings.enabled;
  document.getElementById('auto-detect').checked = settings.autoDetect;
  document.getElementById('notifications').checked = settings.notifications;
  document.getElementById('default-quality').value = settings.defaultQuality;
}

async function saveOptions() {
  const settings = {
    enabled: document.getElementById('enable-extension').checked,
    autoDetect: document.getElementById('auto-detect').checked,
    notifications: document.getElementById('notifications').checked,
    defaultQuality: document.getElementById('default-quality').value,
    darkMode: true, // Assuming dark mode always on for now based on css
    autoStart: false
  };

  await storage.setSync(STORAGE_KEYS.SETTINGS, settings);

  const status = document.getElementById('status-msg');
  status.textContent = 'Settings saved.';
  setTimeout(() => {
    status.textContent = '';
  }, 2000);
}
