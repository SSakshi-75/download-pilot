// content/download-handler.js
import { api } from '../utils/api.js';
import { ROUTES } from '../utils/constants.js';
import { ProgressCard } from './progress-card.js';

export const DownloadHandler = {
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
