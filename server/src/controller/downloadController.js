import Download from '../models/download.js';
import { processQueue, pauseQueueItem, resumeQueueItem, cancelQueueItem } from '../services/queueManager.js';
import axios from 'axios';
import { spawnSync, exec } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import os from 'os';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ytDlpPath = path.join(__dirname, '../../bin/yt-dlp.exe');

export const createDownload = async (req, res) => {
  try {
    const { url, quality = 'best' } = req.body;

    if (!url) {
      return res.status(400).json({ message: 'URL is required' });
    }

    let normalizedUrl = url.trim();
    if (!/^https?:\/\//i.test(normalizedUrl)) {
      normalizedUrl = 'https://' + normalizedUrl;
    }

    try {
      const urlObj = new URL(normalizedUrl);
      
      // If it's a pure playlist link (no video attached)
      if (urlObj.pathname === '/playlist' && urlObj.searchParams.has('list')) {
         return res.status(400).json({ message: 'Playlists are not supported. Please provide a single video URL.' });
      }

      // Strip any playlist context from video links to force single-video download
      if (urlObj.searchParams.has('list')) {
        urlObj.searchParams.delete('list');
        urlObj.searchParams.delete('index');
        normalizedUrl = urlObj.toString();
      }
    } catch (e) {
      // ignore invalid URLs for now, let play.validate handle it
    }

    const userId = req.user._id;

    let filename = 'downloaded_video.mp4';
    let detectedFileSize = 0;
    let durationStr = '';
    let resumable = true; // Enabled yt-dlp native resume support

    try {
      const yt = spawnSync(ytDlpPath, ['--dump-json', normalizedUrl], { encoding: 'utf-8' });
      
      if (yt.status !== 0) {
        return res.status(400).json({ message: 'Failed to fetch video info. Ensure URL is correct and public.' });
      }

      // Sometimes yt-dlp returns multiple JSON objects if it's a playlist. Just take the first valid one or parse the whole output.
      const lines = yt.stdout.trim().split('\n');
      const info = JSON.parse(lines[0]);

      if (info._type === 'playlist' || info.playlist_index !== null) {
        // If it's still treated as a playlist somehow
        if (info._type === 'playlist') {
           return res.status(400).json({ message: 'Playlists are not currently supported. Please provide a single video URL.' });
        }
      }

      const safeTitle = info.title ? info.title.replace(/[\\/:*?"<>|]/g, '') : 'downloaded_video';
      filename = `${safeTitle}.mp4`;
      
      if (info.duration_string) {
        durationStr = info.duration_string;
      } else if (info.duration) {
        const h = Math.floor(info.duration / 3600);
        const m = Math.floor((info.duration % 3600) / 60);
        const s = Math.floor(info.duration % 60);
        durationStr = h > 0 ? `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}` : `${m}:${s.toString().padStart(2, '0')}`;
      }
    } catch (err) {
      console.error('Error fetching YouTube info:', err.message);
      return res.status(400).json({ message: 'Failed to fetch video info. Ensure URL is correct and public.' });
    }

    const newDownload = new Download({
      userId,
      url: normalizedUrl,
      filename,
      fileSize: detectedFileSize,
      resumable,
      status: 'waiting',
      progress: 0,
      downloadedSize: 0,
      quality,
      duration: durationStr,
    });

    await newDownload.save();

    // Trigger queue processing instead of direct download
    processQueue();

    res.status(201).json({
      message: 'Download added to waiting queue',
      download: newDownload,
    });
  } catch (error) {
    console.error('Error creating download record:', error);
    res.status(500).json({ message: 'Server error while creating download record' });
  }
};

export const pauseDownload = async (req, res) => {
  try {
    const { id } = req.params;
    const success = await pauseQueueItem(id);
    
    if (success) {
      return res.status(200).json({ message: 'Download paused' });
    }

    res.status(400).json({ message: 'Download cannot be paused or not found' });
  } catch (error) {
    console.error('Error pausing download:', error);
    res.status(500).json({ message: 'Server error pausing download' });
  }
};

export const resumeDownload = async (req, res) => {
  try {
    const { id } = req.params;
    const success = await resumeQueueItem(id);
    
    if (success) {
      return res.status(200).json({ message: 'Download resumed and added to waiting queue' });
    }

    res.status(400).json({ message: 'Download cannot be resumed' });
  } catch (error) {
    console.error('Error resuming download:', error);
    res.status(500).json({ message: 'Server error resuming download' });
  }
};

export const cancelDownload = async (req, res) => {
  try {
    const { id } = req.params;
    const success = await cancelQueueItem(id);
    
    if (success) {
      return res.status(200).json({ message: 'Download cancelled' });
    }
    
    res.status(400).json({ message: 'Download not found' });
  } catch (error) {
    console.error('Error cancelling download:', error);
    res.status(500).json({ message: 'Server error cancelling download' });
  }
};

export const getDownloads = async (req, res) => {
  try {
    const userId = req.user._id;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const type = req.query.type;
    const skip = (page - 1) * limit;

    let query = { userId };
    
    // Only hide history items if this is a request from the History page
    if (type === 'history') {
      query.hiddenFromHistory = { $ne: true };
      query.status = { $in: ['completed', 'failed', 'cancelled'] };
    } else if (type === 'active') {
      query.status = { $in: ['downloading', 'paused', 'waiting'] };
    }

    const totalDownloads = await Download.countDocuments(query);
    const downloads = await Download.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      message: 'Downloads retrieved successfully',
      downloads,
      currentPage: page,
      totalPages: Math.ceil(totalDownloads / limit),
      totalDownloads
    });
  } catch (error) {
    console.error('Error fetching downloads:', error);
    res.status(500).json({ message: 'Server error while fetching downloads' });
  }
};

export const clearHistory = async (req, res) => {
  try {
    const userId = req.user._id;
    // Instead of deleting, we just hide them from history
    await Download.updateMany({ 
      userId, 
      status: { $in: ['completed', 'failed', 'cancelled'] } 
    }, {
      $set: { hiddenFromHistory: true }
    });
    res.status(200).json({ message: 'Download history cleared successfully' });
  } catch (error) {
    console.error('Error clearing history:', error);
    res.status(500).json({ message: 'Server error while clearing history' });
  }
};

export const deleteDownload = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const download = await Download.findOne({ _id: id, userId });
    
    if (!download) {
      return res.status(404).json({ message: 'Download not found' });
    }

    // Delete the file from disk if it exists
    if (download.internalFilename) {
      const filePath = path.join(os.homedir(), 'Videos', 'TubeDL', download.internalFilename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    // Delete from database
    await Download.findByIdAndDelete(id);

    res.status(200).json({ message: 'Download deleted successfully' });
  } catch (error) {
    console.error('Error deleting download:', error);
    res.status(500).json({ message: 'Server error deleting download' });
  }
};

export const openDownloadFolder = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const download = await Download.findOne({ _id: id, userId });
    
    if (!download) {
      return res.status(404).json({ message: 'Download not found' });
    }

    if (!download.internalFilename) {
      return res.status(400).json({ message: 'File not available on disk yet' });
    }

    const baseDir = path.join(os.homedir(), 'Videos', 'TubeDL');
    let filePath = path.join(baseDir, download.internalFilename);
    
    if (!fs.existsSync(filePath)) {
      // If exact file not found, try to find any file with the same base name (UUID)
      // because yt-dlp might have saved it as .mkv or .webm instead of .mp4
      const baseName = download.internalFilename.replace(/\.(mp4|mp3)$/, '');
      try {
        const files = fs.readdirSync(baseDir);
        const matchedFile = files.find(f => f.startsWith(baseName) && !f.endsWith('.part'));
        if (matchedFile) {
          filePath = path.join(baseDir, matchedFile);
        } else {
          return res.status(404).json({ message: 'File no longer exists on disk' });
        }
      } catch (err) {
        return res.status(404).json({ message: 'File no longer exists on disk' });
      }
    }

    // Open the video file directly
    if (os.platform() === 'win32') {
      exec(`explorer "${filePath}"`, (err) => {
        if (err) console.error('Explorer error:', err);
      });
    } else if (os.platform() === 'darwin') {
      exec(`open "${filePath}"`, (err) => {
        if (err) console.error('Mac open error:', err);
      });
    } else {
      exec(`xdg-open "${filePath}"`, (err) => {
        if (err) console.error('Linux open error:', err);
      });
    }

    res.status(200).json({ message: 'Folder opened successfully' });
  } catch (error) {
    console.error('Error opening folder:', error);
    res.status(500).json({ message: 'Server error opening folder' });
  }
};
