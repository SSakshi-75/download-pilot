import Download from '../models/download.js';
import { processQueue } from '../services/queueManager.js';
import axios from 'axios';

export const captureLink = async (req, res) => {
  try {
    const { url } = req.body;

    // Validate URL strictly for the extension API
    if (!url) {
      return res.status(400).json({ message: 'URL is required' });
    }

    try {
      new URL(url); // Throws if URL is totally invalid
    } catch (e) {
      return res.status(400).json({ message: 'Invalid URL format provided by extension' });
    }

    const userId = req.user._id;
    const filename = url.split('/').pop() || 'extension_download';

    // Attempt to detect size via HEAD request
    let detectedFileSize = 0;
    let resumable = true;
    try {
      const headResponse = await axios.head(url);
      detectedFileSize = parseInt(headResponse.headers['content-length'], 10) || 0;
      const acceptRanges = headResponse.headers['accept-ranges'];
      if (acceptRanges && acceptRanges !== 'bytes') {
        resumable = false;
      }
    } catch (err) {
      console.error('Extension API: Failed to fetch file size via HEAD request', err.message);
    }

    const newDownload = new Download({
      userId,
      url,
      filename,
      fileSize: detectedFileSize,
      resumable,
      status: 'waiting',
      progress: 0,
      downloadedSize: 0,
    });

    await newDownload.save();

    // Trigger queue processing
    processQueue();

    res.status(201).json({
      message: 'Link successfully captured from browser extension and added to queue',
      download: newDownload,
    });
  } catch (error) {
    console.error('Error in extension capture link:', error);
    res.status(500).json({ message: 'Server error capturing link from extension' });
  }
};
