// background/background.js

import { storage } from '../utils/storage.js';
import { DEFAULT_SETTINGS, STORAGE_KEYS } from '../utils/constants.js';

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    // Initialize default settings
    await storage.setSync(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    console.log('Smart Video Downloader installed and settings initialized.');
  }
});

// Handle API requests from content scripts to bypass CORS
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'API_REQUEST') {
    const { endpoint, options } = request;
    const url = `http://127.0.0.1:5000/api${endpoint}`;
    
    fetch(url, options)
      .then(async (response) => {
        let data;
        try { data = await response.json(); } catch(e) { data = null; }
        sendResponse({ ok: response.ok, status: response.status, data });
      })
      .catch((error) => {
        sendResponse({ error: error.message });
      });
      
    return true; // Keep the messaging channel open for async sendResponse
  }
});
