const fs = require('fs');
const path = require('path');

const files = [
  'utils/constants.js',
  'utils/storage.js',
  'utils/api.js',
  'content/progress-card.js',
  'content/video-scanner.js',
  'content/download-handler.js',
  'content/quality-menu.js',
  'content/overlay-manager.js',
  'content/observer.js',
  'content/youtube-detector.js'
];

let bundle = '// Bundled Content Script to avoid ES Module CSP issues on YouTube\n\n';

for (const file of files) {
  const content = fs.readFileSync(path.join(__dirname, file), 'utf-8');
  // Strip import statements
  const noImports = content.replace(/^import\s+.*?;\s*$/gm, '');
  // Replace export const / export class with just const / class
  const noExports = noImports.replace(/^export\s+(const|let|var|class|function)/gm, '$1');
  
  bundle += `// --- ${file} ---\n${noExports}\n\n`;
}

// Wrap in IIFE to avoid global leaks
bundle = `(() => {\n${bundle}\n})();`;

fs.writeFileSync(path.join(__dirname, 'content/bundle.js'), bundle);
console.log('Bundle created successfully!');
