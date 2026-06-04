/**
 * start.js - Entry point for cloud deployments (Render, Railway, etc.)
 * Runs setup first, then starts the main server.
 */

import { execFileSync } from 'child_process';
import { existsSync, chmodSync, mkdirSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import https from 'https';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const binDir = path.join(__dirname, 'bin');
const ytDlpPath = path.join(binDir, 'yt-dlp');

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const makeRequest = (targetUrl) => {
      https.get(targetUrl, (response) => {
        if (response.statusCode === 302 || response.statusCode === 301) {
          makeRequest(response.headers.location);
          return;
        }
        const file = fs.createWriteStream(dest);
        response.pipe(file);
        file.on('finish', () => file.close(resolve));
        file.on('error', reject);
      }).on('error', (err) => {
        fs.unlink(dest, () => {});
        reject(err);
      });
    };
    makeRequest(url);
  });
}

async function setup() {
  if (process.platform === 'win32') {
    console.log('[setup] Windows detected, skipping yt-dlp Linux setup.');
    return;
  }

  if (!existsSync(binDir)) {
    mkdirSync(binDir, { recursive: true });
  }

  let needsDownload = !existsSync(ytDlpPath);

  if (!needsDownload) {
    try {
      execFileSync(ytDlpPath, ['--version'], { stdio: 'pipe' });
      console.log('[setup] yt-dlp is already installed and working.');
      return;
    } catch (e) {
      console.log('[setup] yt-dlp not executable, re-downloading...');
      needsDownload = true;
    }
  }

  if (needsDownload) {
    console.log('[setup] Downloading yt-dlp for Linux...');
    const ytDlpUrl = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp';
    try {
      await downloadFile(ytDlpUrl, ytDlpPath);
      chmodSync(ytDlpPath, '755');
      console.log('[setup] yt-dlp downloaded successfully.');
    } catch (err) {
      console.error('[setup] Failed to download yt-dlp:', err.message);
    }
  }
}

async function main() {
  await setup();
  // Dynamically import and start the main server
  await import('./index.js');
}

main();
