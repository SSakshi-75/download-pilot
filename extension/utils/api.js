// utils/api.js
import { API_BASE_URL } from './constants.js';

export const api = {
  async fetchWithAuth(endpoint, options = {}) {
    const defaultOptions = {
      credentials: 'include', // Send cookies to the backend
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    };

    const finalOptions = { ...defaultOptions, ...options };

    if (finalOptions.body && typeof finalOptions.body === 'object') {
      finalOptions.body = JSON.stringify(finalOptions.body);
    }

    // Check if we are in a content script (window is defined and protocol is https)
    const isContentScript = typeof window !== 'undefined' && window.location.protocol.startsWith('http');

    if (isContentScript) {
      // Proxy through background script to bypass CORS
      return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({
          type: 'API_REQUEST',
          endpoint,
          options: finalOptions
        }, (response) => {
          if (chrome.runtime.lastError) {
            return reject(new Error(chrome.runtime.lastError.message));
          }
          if (!response || response.error) {
            return reject(new Error(response?.error || 'Unknown proxy error'));
          }
          if (!response.ok) {
            return reject(new Error(response.data?.message || `API request failed with status ${response.status}`));
          }
          resolve({ data: response.data });
        });
      });
    } else {
      // We are in background, popup, or options page, so we can fetch directly
      const url = `${API_BASE_URL}${endpoint}`;
      try {
        const response = await fetch(url, finalOptions);
        
        let data;
        try {
          data = await response.json();
        } catch (err) {
          data = null;
        }

        if (!response.ok) {
          throw new Error(data?.message || `API request failed with status ${response.status}`);
        }

        return { data };
      } catch (error) {
        console.error('API Error:', error);
        throw error;
      }
    }
  },

  async post(endpoint, body, options = {}) {
    return this.fetchWithAuth(endpoint, { method: 'POST', body, ...options });
  },

  async get(endpoint, options = {}) {
    return this.fetchWithAuth(endpoint, { method: 'GET', ...options });
  },
  
  async delete(endpoint, options = {}) {
    return this.fetchWithAuth(endpoint, { method: 'DELETE', ...options });
  }
};
