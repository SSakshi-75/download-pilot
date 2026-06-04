// content/video-scanner.js

export const VideoScanner = {
  findVideoElement() {
    // Look for the main video element on the page
    // For YouTube, it's typically a <video> tag inside .html5-video-player
    const videos = document.querySelectorAll('video');
    for (let video of videos) {
      // Basic check: it should be playing or capable of playing
      // We prioritize the primary player on watch page or shorts
      if (video.offsetWidth > 100 && video.offsetHeight > 100) {
        return video;
      }
    }
    return null;
  },

  getVideoMetadata() {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      let videoId = urlParams.get('v');

      // Check shorts URL
      if (window.location.pathname.startsWith('/shorts/')) {
        videoId = window.location.pathname.split('/shorts/')[1];
      }

      const titleEl = document.querySelector('h1.ytd-watch-metadata, h2.title');
      const title = titleEl ? titleEl.innerText.trim() : document.title.replace('- YouTube', '').trim();

      const channelEl = document.querySelector('ytd-channel-name yt-formatted-string, .ytd-channel-name');
      const channelName = channelEl ? channelEl.innerText.trim() : '';

      return {
        videoId,
        title,
        channelName,
        url: window.location.href
      };
    } catch (error) {
      console.error('Error extracting video metadata', error);
      return {
        videoId: null,
        title: document.title,
        channelName: '',
        url: window.location.href
      };
    }
  }
};
