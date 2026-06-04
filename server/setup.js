#!/usr/bin/env node
/**
 * setup.js - Runs before server start on cloud deployments (e.g. Render)
 * Downloads yt-dlp binary if not present or not executable on Linux.
 */

import { execSync } from 'child_process';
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
    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      if (response.statusCode === 302 || response.statusCode === 301) {
        // Follow redirect
        https.get(response.headers.location, (res2) => {
          res2.pipe(file);
          file.on('finish', () => file.close(resolve));
          file.on('error', reject);
        }).on('error', reject);
      } else {
        response.pipe(file);
        file.on('finish', () => file.close(resolve));
        file.on('error', reject);
      }
    }).on('error', (err) => {
      fs.unlink(dest, () => {});
      reject(err);
    });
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

  // Check if yt-dlp exists and is executable
  let needsDownload = !existsSync(ytDlpPath);
  
  if (!needsDownload) {
    try {
      execSync(`${ytDlpPath} --version`, { stdio: 'ignore' });
      console.log('[setup] yt-dlp is already installed and working.');
      return;
    } catch (e) {
      console.log('[setup] yt-dlp exists but not executable, re-downloading...');
      needsDownload = true;
    }
  }

  if (needsDownload) {
    console.log('[setup] Downloading yt-dlp for Linux...');
    const ytDlpUrl = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp';
    try {
      await downloadFile(ytDlpUrl, ytDlpPath);
      chmodSync(ytDlpPath, '755');
      console.log('[setup] yt-dlp downloaded and made executable.');
      
      // Update to nightly for better YouTube support
      try {
        execSync(`${ytDlpPath} --update-to nightly`, { stdio: 'inherit' });
      } catch (e) {
        console.log('[setup] Could not update to nightly, using stable version.');
      }
    } catch (err) {
      console.error('[setup] Failed to download yt-dlp:', err.message);
      process.exit(1);
    }
  }
}

setup();
