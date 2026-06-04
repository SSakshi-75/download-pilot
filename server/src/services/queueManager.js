import Download from '../models/download.js';
import { downloadFileStream } from '../utils/downloadService.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import os from 'os';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const activeDownloads = new Map();
const MAX_CONCURRENT_DOWNLOADS = 3;

export const processQueue = async () => {
  if (activeDownloads.size >= MAX_CONCURRENT_DOWNLOADS) {
    return;
  }

  const availableSlots = MAX_CONCURRENT_DOWNLOADS - activeDownloads.size;
  
  // Find waiting or pending downloads, oldest first
  const pendingDownloads = await Download.find({ status: { $in: ['waiting', 'pending'] } })
    .sort({ createdAt: 1 })
    .limit(availableSlots);

  for (const download of pendingDownloads) {
    // Atomically mark as starting to prevent race conditions
    const updateFields = { status: 'downloading' };
    if (!download.startedAt) {
      updateFields.startedAt = new Date();
    }

    const updated = await Download.findOneAndUpdate(
      { _id: download._id, status: { $in: ['waiting', 'pending'] } },
      updateFields 
    );
    
    if (updated) {
      processDownload(updated._id, updated.url, updated.quality, updated.downloadedSize, updated.internalFilename);
    }
  }
};

const processDownload = async (downloadId, url, quality = 'best', startByte = 0, existingInternalFilename = null) => {
  let lastUpdateTime = 0;
  let lastDownloadedBytes = startByte;
  
  const abortController = new AbortController();
  activeDownloads.set(downloadId.toString(), abortController);

  const onProgress = (downloadedBytes, totalBytes) => {
    const now = Date.now();
    if (now - lastUpdateTime > 1000) {
      const timeElapsed = (now - lastUpdateTime) / 1000;
      const bytesDownloadedSinceLastUpdate = downloadedBytes - lastDownloadedBytes;
      const speed = timeElapsed > 0 ? Math.round(bytesDownloadedSinceLastUpdate / timeElapsed) : 0;
      const remainingBytes = totalBytes - downloadedBytes;
      const timeRemaining = speed > 0 ? Math.round(remainingBytes / speed) : 0;

      lastUpdateTime = now;
      lastDownloadedBytes = downloadedBytes;
      const progress = totalBytes > 0 ? Math.round((downloadedBytes / totalBytes) * 100) : 0;
      
      Download.findByIdAndUpdate(downloadId, {
        progress,
        downloadedSize: downloadedBytes,
        fileSize: totalBytes,
        speed,
        timeRemaining,
      }).catch(err => console.error('Error updating progress:', err));
    }
  };

  try {
    const { filename: savedFilename } = await downloadFileStream(url, onProgress, {
      abortController,
      startByte,
      filename: existingInternalFilename,
      quality,
    });

    activeDownloads.delete(downloadId.toString());

    await Download.findByIdAndUpdate(downloadId, { 
      status: 'completed',
      progress: 100,
      completedAt: new Date(),
      internalFilename: savedFilename 
    });
  } catch (error) {
    activeDownloads.delete(downloadId.toString());
    
    if (error.name === 'CanceledError' || error.message?.includes('canceled')) {
      return; 
    }

    console.error(`Download failed for ID ${downloadId}:`, error.message);
    try { fs.writeFileSync('error.log', `Download failed for ID ${downloadId}:\n${error.stack || error.message}\n`); } catch(e) {}
    
    await Download.findByIdAndUpdate(downloadId, { 
      status: 'failed',
      errorMessage: error.message || 'Unknown error'
    });
  } finally {
    processQueue();
  }
};

export const pauseQueueItem = async (id) => {
  const abortController = activeDownloads.get(id);
  if (abortController) {
    abortController.abort();
    activeDownloads.delete(id);
  }
  
  const download = await Download.findById(id);
  if (!download) return false;

  if (download.status === 'downloading' || download.status === 'waiting' || download.status === 'pending') {
    await Download.findByIdAndUpdate(id, { status: 'paused' });
    processQueue();
    return true;
  }
  return false;
};

export const resumeQueueItem = async (id) => {
  const download = await Download.findById(id);
  if (!download || download.status !== 'paused') return false;

  await Download.findByIdAndUpdate(id, { status: 'waiting' });
  processQueue();
  return true;
};

export const cancelQueueItem = async (id) => {
  const abortController = activeDownloads.get(id);
  if (abortController) {
    abortController.abort();
    activeDownloads.delete(id);
  }
  
  const download = await Download.findByIdAndUpdate(id, { status: 'cancelled' });
  
  if (download && download.internalFilename) {
    const filePath = path.join(os.homedir(), 'Videos', 'TubeDL', download.internalFilename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
  
  processQueue();
  return true;
};
