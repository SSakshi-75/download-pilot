(() => {
// Bundled Content Script to avoid ES Module CSP issues on YouTube

// --- utils/constants.js ---
// utils/constants.js

const API_BASE_URL = 'http://127.0.0.1:5000/api';

const ROUTES = {
  DOWNLOAD: '/download',
  PAUSE: '/download/pause',
  RESUME: '/download/resume',
  CANCEL: '/download/cancel',
  HISTORY: '/download?type=history',
  ACTIVE: '/download?type=active'
};

const QUALITIES = [
  { label: '1440p', value: '1440p' },
  { label: '1080p', value: '1080p' },
  { label: '720p', value: '720p' },
  { label: '480p', value: '480p' },
  { label: '360p', value: '360p' },
  { label: '240p', value: '240p' },
  { label: '144p', value: '144p' },
  { label: 'Audio Only', value: 'audio' }
];

const STORAGE_KEYS = {
  SETTINGS: 'svd_settings',
  QUEUE: 'svd_queue'
};

const DEFAULT_SETTINGS = {
  enabled: true,
  autoDetect: true,
  autoStart: false,
  defaultQuality: 'best',
  darkMode: true,
  notifications: true
};


// --- utils/storage.js ---
// utils/storage.js

const storage = {
  async get(key, defaultValue = null) {
    return new Promise((resolve) => {
      chrome.storage.local.get([key], (result) => {
        resolve(result[key] !== undefined ? result[key] : defaultValue);
      });
    });
  },

  async set(key, value) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [key]: value }, () => {
        resolve();
      });
    });
  },

  async getSync(key, defaultValue = null) {
    return new Promise((resolve) => {
      chrome.storage.sync.get([key], (result) => {
        resolve(result[key] !== undefined ? result[key] : defaultValue);
      });
    });
  },

  async setSync(key, value) {
    return new Promise((resolve) => {
      chrome.storage.sync.set({ [key]: value }, () => {
        resolve();
      });
    });
  }
};


// --- utils/api.js ---
// utils/api.js

const api = {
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


// --- content/progress-card.js ---
// content/progress-card.js


const ProgressCard = {
  cardId: 'svd-progress-card',
  pollInterval: null,
  activeDownloads: new Set(),

  show(downloadData) {
    let card = document.getElementById(this.cardId);
    if (!card) {
      card = document.createElement('div');
      card.id = this.cardId;
      card.className = 'svd-progress-card';
      document.body.appendChild(card);
    }

    this.activeDownloads.add(downloadData._id);

    this.render(card, downloadData);
    this.startPolling();
  },

  formatBytes(bytes) {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  },

  render(card, data) {
    const progress = data.progress || 0;
    const speed = this.formatBytes(data.speed) + '/s';
    const status = (data.status || 'starting').toUpperCase();
    
    // In a real app we might handle multiple downloads, but for this IDM style, 
    // we'll show the most recent active one in the floating card.
    card.innerHTML = `
      <div class="svd-progress-header">
        <span class="svd-progress-title" title="${data.filename}">${data.filename || 'Downloading Video...'}</span>
        <button class="svd-progress-close" id="svd-progress-close-btn">&times;</button>
      </div>
      <div class="svd-progress-stats">
        <span>${status}</span>
        <span>${progress.toFixed(1)}% • ${speed}</span>
      </div>
      <div class="svd-progress-bar-container">
        <div class="svd-progress-bar-fill" style="width: ${progress}%"></div>
      </div>
    `;

    document.getElementById('svd-progress-close-btn').addEventListener('click', () => {
      this.hide();
    });
  },

  startPolling() {
    if (this.pollInterval) return;

    this.pollInterval = setInterval(async () => {
      if (this.activeDownloads.size === 0) {
        this.hide();
        return;
      }

      try {
        const res = await api.get(ROUTES.ACTIVE);
        const downloads = res.data?.downloads || [];
        
        // Find the download we are tracking
        const activeDownloadIds = Array.from(this.activeDownloads);
        const activeItem = downloads.find(d => activeDownloadIds.includes(d._id));

        if (activeItem) {
          const card = document.getElementById(this.cardId);
          if (card) {
            this.render(card, activeItem);
          }
          if (activeItem.status === 'completed' || activeItem.status === 'failed') {
            this.activeDownloads.delete(activeItem._id);
            if (this.activeDownloads.size === 0) {
              setTimeout(() => this.hide(), 3000); // Hide after 3s when done
            }
          }
        } else {
          // It's no longer in the active list (maybe completed/deleted)
          this.hide();
        }
      } catch (err) {
        console.error('Error polling progress:', err);
      }
    }, 1000); // poll every 1 second
  },

  hide() {
    const card = document.getElementById(this.cardId);
    if (card) {
      card.style.animation = 'svdFadeOutDown 0.3s forwards';
      setTimeout(() => card.remove(), 300);
    }
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    this.activeDownloads.clear();
  }
};


// --- content/video-scanner.js ---
// content/video-scanner.js

const VideoScanner = {
  findVideoElement() {
    // Look for the main video element on the page
    // For YouTube, it's typically a <video> tag inside .html5-video-player
    const videos = document.querySelectorAll('video');
    for (let video of videos) {
      // Basic check: it should be playing or capable of playing
      // We prioritize the primary player on watch page or shorts
      if (video.offsetWidth > 100 && video.offsetHeight > 100) {
        return video;
      }
    }
    return null;
  },

  getVideoMetadata() {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      let videoId = urlParams.get('v');

      // Check shorts URL
      if (window.location.pathname.startsWith('/shorts/')) {
        videoId = window.location.pathname.split('/shorts/')[1];
      }

      const titleEl = document.querySelector('h1.ytd-watch-metadata, h2.title');
      const title = titleEl ? titleEl.innerText.trim() : document.title.replace('- YouTube', '').trim();

      const channelEl = document.querySelector('ytd-channel-name yt-formatted-string, .ytd-channel-name');
      const channelName = channelEl ? channelEl.innerText.trim() : '';

      return {
        videoId,
        title,
        channelName,
        url: window.location.href
      };
    } catch (error) {
      console.error('Error extracting video metadata', error);
      return {
        videoId: null,
        title: document.title,
        channelName: '',
        url: window.location.href
      };
    }
  }
};


// --- content/download-handler.js ---
// content/download-handler.js



const DownloadHandler = {
  async startDownload(metadata, quality) {
    try {
      const payload = {
        url: metadata.url,
        quality: quality
      };
      
      const response = await api.post(ROUTES.DOWNLOAD, payload);
      
      this.showToast('Download started successfully!');
      
      if (response.data && response.data.download) {
        ProgressCard.show(response.data.download);
      }
      
      return response.data;
    } catch (error) {
      console.error('Download failed', error);
      this.showToast(error.message || 'Failed to start download', true);
      throw error;
    }
  },

  showToast(message, isError = false) {
    const toast = document.createElement('div');
    toast.className = `svd-toast ${isError ? 'svd-toast-error' : 'svd-toast-success'}`;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.classList.add('svd-toast-hide');
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }
};


// --- content/quality-menu.js ---
// content/quality-menu.js



const QualityMenu = {
  createMenu(buttonElement, explicitUrl = null) {
    // Check if menu already exists
    let existingMenu = document.getElementById('svd-quality-menu');
    if (existingMenu) {
      existingMenu.remove();
      return null;
    }

    const menu = document.createElement('div');
    menu.id = 'svd-quality-menu';
    menu.className = 'svd-dropdown-menu';

    QUALITIES.forEach(q => {
      const item = document.createElement('div');
      item.className = 'svd-dropdown-item';
      item.textContent = q.label;
      item.dataset.quality = q.value;
      
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleQualitySelection(q.value, explicitUrl);
        menu.remove();
      });
      
      menu.appendChild(item);
    });

    // Position menu below the button
    const rect = buttonElement.getBoundingClientRect();
    menu.style.top = `${rect.bottom + 5}px`;
    menu.style.right = `${window.innerWidth - rect.right}px`;

    document.body.appendChild(menu);

    // Close menu when clicking outside
    const outsideClickListener = (e) => {
      if (!menu.contains(e.target) && e.target !== buttonElement) {
        menu.remove();
        document.removeEventListener('click', outsideClickListener);
      }
    };
    
    // Add listener after a small delay to avoid immediate trigger
    setTimeout(() => {
      document.addEventListener('click', outsideClickListener);
    }, 10);

    return menu;
  },

  handleQualitySelection(quality, explicitUrl = null) {
    let metadata = { url: explicitUrl };
    
    // Fallback to active video if no explicit url was given
    if (!metadata.url) {
      metadata = VideoScanner.getVideoMetadata();
      if (!metadata.videoId && !metadata.url) {
        DownloadHandler.showToast('Could not detect video URL', true);
        return;
      }
    }
    
    DownloadHandler.startDownload(metadata, quality);
  }
};


// --- content/overlay-manager.js ---
// content/overlay-manager.js


const OverlayManager = {
  overlayId: 'svd-download-overlay',

  injectOverlay() {
    const videoElement = VideoScanner.findVideoElement();
    
    if (!videoElement) return;

    // Check if it already exists in the correct container
    // We want to attach it to the video's parent container to move with it
    const container = videoElement.parentElement;
    if (!container) return;
    
    if (container.querySelector(`#${this.overlayId}`)) {
      return; // Already exists
    }

    // Ensure the container is positioned so our absolute positioning works
    const computedStyle = window.getComputedStyle(container);
    if (computedStyle.position === 'static') {
      container.style.position = 'relative';
    }

    const overlay = document.createElement('div');
    overlay.id = this.overlayId;
    overlay.className = 'svd-overlay-button';
    
    // IDM Style Button HTML
    overlay.innerHTML = `
      <span class="svd-overlay-text">Download this video</span>
      <span class="svd-overlay-icon">▼</span>
    `;

    overlay.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      QualityMenu.createMenu(overlay);
    });

    container.appendChild(overlay);
  },

  removeOverlay() {
    const existing = document.getElementById(this.overlayId);
    if (existing) {
      existing.remove();
    }
    const existingMenu = document.getElementById('svd-quality-menu');
    if (existingMenu) {
      existingMenu.remove();
    }
  },

  injectThumbnailButtons() {
    // Select both standard thumbnails and shorts thumbnails
    const thumbnails = document.querySelectorAll('ytd-thumbnail, ytd-rich-grid-media, .ytp-videowall-still');
    
    thumbnails.forEach(thumbnail => {
      // Avoid injecting multiple times
      if (thumbnail.dataset.svdInjected === 'true') return;

      // Ensure it's a valid link container
      const anchor = thumbnail.querySelector('a#thumbnail') || thumbnail.querySelector('a.ytp-videowall-still-info-content') || (thumbnail.tagName === 'A' ? thumbnail : null);
      if (!anchor || !anchor.href) return;

      // Extract video URL (handle /watch, /shorts, etc)
      const href = anchor.href;
      if (!href.includes('/watch') && !href.includes('/shorts')) return;

      // Create button
      const btn = document.createElement('div');
      btn.className = 'svd-thumbnail-btn';
      btn.title = 'Download this video';
      btn.innerHTML = `
        <svg viewBox="0 0 24 24">
          <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/>
        </svg>
      `;

      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation(); // Don't trigger the thumbnail click (navigation)
        
        // Use QualityMenu or trigger direct download
        // For thumbnails, we can show the quality menu attached to the thumbnail button
        QualityMenu.createMenu(btn, href); 
      });

      // Append to a relative parent
      const container = thumbnail.tagName === 'YTD-RICH-GRID-MEDIA' ? thumbnail.querySelector('#thumbnail') : thumbnail;
      if (container) {
        if (window.getComputedStyle(container).position === 'static') {
            container.style.position = 'relative';
        }
        container.appendChild(btn);
        thumbnail.dataset.svdInjected = 'true';
      }
    });
  }
};


// --- content/observer.js ---
// content/observer.js

const DOMObserver = {
  observer: null,
  debounceTimer: null,

  start() {
    if (this.observer) return;

    // Use a polling interval to catch the video element when it becomes visible
    this.pollInterval = setInterval(() => {
      OverlayManager.injectThumbnailButtons(); // Always inject on thumbnails

      const isWatchPage = window.location.pathname.startsWith('/watch');
      const isShortsPage = window.location.pathname.startsWith('/shorts');
      if (isWatchPage || isShortsPage) {
        OverlayManager.injectOverlay();
      }
    }, 1500);

    this.observer = new MutationObserver((mutations) => {
      // Debounce the injection to prevent performance issues
      if (this.debounceTimer) {
        clearTimeout(this.debounceTimer);
      }
      
      this.debounceTimer = setTimeout(() => {
        OverlayManager.injectThumbnailButtons(); // Always inject on thumbnails

        const isWatchPage = window.location.pathname.startsWith('/watch');
        const isShortsPage = window.location.pathname.startsWith('/shorts');
        
        if (isWatchPage || isShortsPage) {
          OverlayManager.injectOverlay();
        } else {
          OverlayManager.removeOverlay();
        }
      }, 500); // 500ms debounce
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class'] // Watch for visibility/size changes
    });
  },

  stop() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
    }
  }
};


// --- content/youtube-detector.js ---
// content/youtube-detector.js


class YouTubeDetector {
  constructor() {
    this.init();
  }

  init() {
    // Start observing DOM changes for overlay injection
    DOMObserver.start();

    // Listen to YouTube's custom SPA navigation events
    document.addEventListener('yt-navigate-start', () => {
      OverlayManager.removeOverlay();
    });

    document.addEventListener('yt-navigate-finish', () => {
      // Small delay to let the video element render
      setTimeout(() => {
        const isWatchPage = window.location.pathname.startsWith('/watch');
        const isShortsPage = window.location.pathname.startsWith('/shorts');
        if (isWatchPage || isShortsPage) {
          OverlayManager.injectOverlay();
        }
      }, 1000);
    });

    // Also handle standard popstate just in case
    window.addEventListener('popstate', () => {
      OverlayManager.removeOverlay();
      setTimeout(() => {
        DOMObserver.start(); // re-trigger observer
      }, 1000);
    });
  }
}

// Initialize the detector
new YouTubeDetector();



})();