// content/youtube-detector.js
import { DOMObserver } from './observer.js';
import { OverlayManager } from './overlay-manager.js';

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
