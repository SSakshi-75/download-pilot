import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import os from 'os';
import ffmpeg from 'ffmpeg-static';

// Setup __dirname for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const downloadFileStream = async (url, onProgress, options = {}) => {
  try {
    const uploadsDir = path.join(os.homedir(), 'Videos', 'TubeDL');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    let uniqueFilename = options.filename || `${crypto.randomUUID()}.mp4`;
    const filePath = path.join(uploadsDir, uniqueFilename);

    const ytDlpExecutable = os.platform() === 'win32' ? 'yt-dlp.exe' : 'yt-dlp';
    const ytDlpPath = path.join(__dirname, '../../bin', ytDlpExecutable);

    return new Promise((resolve, reject) => {
      if (options.quality === 'audio') {
        uniqueFilename = uniqueFilename.replace(/\.mp4$/, '.mp3');
      }
      const updatedFilePath = path.join(uploadsDir, uniqueFilename);
      const ffmpegPath = ffmpeg;
      
      const args = ['--newline', '-N', '8', '--force-ipv4', '--no-playlist', '-o', updatedFilePath, '--ffmpeg-location', ffmpegPath, '--merge-output-format', 'mp4'];

      if (options.quality === '1440p' || options.quality === '1440p_premium') {
        args.push('-f', 'bestvideo[ext=mp4][height<=1440]+bestaudio[ext=m4a]/best[height<=1440]');
      } else if (options.quality === '1080p_premium') {
        args.push('-f', 'bestvideo[ext=mp4][height<=1080][fps>30]+bestaudio[ext=m4a]/bestvideo[ext=mp4][height<=1080]+bestaudio[ext=m4a]/best');
      } else if (options.quality === '1080p') {
        args.push('-f', 'bestvideo[ext=mp4][height<=1080]+bestaudio[ext=m4a]/best[height<=1080]');
      } else if (options.quality === '720p') {
        args.push('-f', 'bestvideo[ext=mp4][height<=720]+bestaudio[ext=m4a]/best[height<=720]');
      } else if (options.quality === '480p') {
        args.push('-f', 'bestvideo[ext=mp4][height<=480]+bestaudio[ext=m4a]/best[height<=480]');
      } else if (options.quality === '360p') {
        args.push('-f', 'bestvideo[ext=mp4][height<=360]+bestaudio[ext=m4a]/best[height<=360]');
      } else if (options.quality === '240p') {
        args.push('-f', 'bestvideo[ext=mp4][height<=240]+bestaudio[ext=m4a]/best[height<=240]');
      } else if (options.quality === '144p') {
        args.push('-f', 'bestvideo[ext=mp4][height<=144]+bestaudio[ext=m4a]/best[height<=144]');
      } else if (options.quality === 'audio') {
        args.push('-f', 'bestaudio/best', '--extract-audio', '--audio-format', 'mp3');
      } else {
        // Default / auto
        args.push('-f', 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best');
      }

      args.push(url);

      const ytDlpProcess = spawn(ytDlpPath, args);

      let totalBytes = 0;

      if (options.abortController) {
        options.abortController.signal.addEventListener('abort', () => {
          ytDlpProcess.kill();
          reject({ name: 'CanceledError', message: 'Download was canceled' });
        });
      }

      ytDlpProcess.stdout.on('data', (data) => {
        const output = data.toString();
        
        // Try to parse total size
        if (totalBytes === 0) {
          const sizeMatch = output.match(/of\s+~?\s*([\d\.]+)(KiB|MiB|GiB|B)/);
          if (sizeMatch) {
            const size = parseFloat(sizeMatch[1]);
            const unit = sizeMatch[2];
            if (unit === 'KiB') totalBytes = size * 1024;
            else if (unit === 'MiB') totalBytes = size * 1024 * 1024;
            else if (unit === 'GiB') totalBytes = size * 1024 * 1024 * 1024;
            else totalBytes = size;
          }
        }

        // Parse progress percentage
        if (onProgress) {
          const percentMatch = output.match(/\[download\]\s+([\d\.]+)\%/);
          if (percentMatch) {
            const percent = parseFloat(percentMatch[1]);
            const downloadedBytes = totalBytes > 0 ? (percent / 100) * totalBytes : percent;
            const reportedTotal = totalBytes > 0 ? totalBytes : 100;
            onProgress(downloadedBytes, reportedTotal);
          }
        }
      });

      ytDlpProcess.stderr.on('data', (data) => {
        console.error(`yt-dlp error: ${data}`);
      });

      ytDlpProcess.on('close', (code) => {
        if (code === 0) {
          resolve({ filePath: updatedFilePath, filename: uniqueFilename });
        } else if (code !== null) {
          fs.unlink(updatedFilePath, () => {});
          reject(new Error(`yt-dlp process exited with code ${code}`));
        }
      });
      
      ytDlpProcess.on('error', (err) => {
        fs.unlink(updatedFilePath, () => {});
        reject(err);
      });
    });
  } catch (error) {
    if (error.name === 'CanceledError') {
      console.log('Download request cancelled');
    } else {
      console.error('Error downloading video stream:', error.message);
    }
    throw error;
  }
};
