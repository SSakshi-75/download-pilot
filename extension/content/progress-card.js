// content/progress-card.js
import { api } from '../utils/api.js';
import { ROUTES } from '../utils/constants.js';

export const ProgressCard = {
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
