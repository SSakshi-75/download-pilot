// content/overlay-manager.js
import { QualityMenu } from './quality-menu.js';
import { VideoScanner } from './video-scanner.js';

export const OverlayManager = {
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
