// content/loader.js
// This file is injected into the page as a normal script.
// It dynamically imports the ES module entry point so we can use ES6 modules in the content script.

(async () => {
  const src = chrome.runtime.getURL('content/youtube-detector.js');
  await import(src);
})();
