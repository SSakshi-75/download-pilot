// utils/constants.js

export const API_BASE_URL = 'http://127.0.0.1:5000/api';

export const ROUTES = {
  DOWNLOAD: '/download',
  PAUSE: '/download/pause',
  RESUME: '/download/resume',
  CANCEL: '/download/cancel',
  HISTORY: '/download?type=history',
  ACTIVE: '/download?type=active'
};

export const QUALITIES = [
  { label: '1440p', value: '1440p' },
  { label: '1080p', value: '1080p' },
  { label: '720p', value: '720p' },
  { label: '480p', value: '480p' },
  { label: '360p', value: '360p' },
  { label: '240p', value: '240p' },
  { label: '144p', value: '144p' },
  { label: 'Audio Only', value: 'audio' }
];

export const STORAGE_KEYS = {
  SETTINGS: 'svd_settings',
  QUEUE: 'svd_queue'
};

export const DEFAULT_SETTINGS = {
  enabled: true,
  autoDetect: true,
  autoStart: false,
  defaultQuality: 'best',
  darkMode: true,
  notifications: true
};
