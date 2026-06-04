// content/observer.js
import { OverlayManager } from './overlay-manager.js';

export const DOMObserver = {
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
