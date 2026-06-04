// content/quality-menu.js
import { QUALITIES } from '../utils/constants.js';
import { DownloadHandler } from './download-handler.js';
import { VideoScanner } from './video-scanner.js';

export const QualityMenu = {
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
