const fs = require('fs');
const path = require('path');

const TEXT_EXTENSIONS = new Set([
  'md', 'markdown', 'rst', 'adoc', 'txt', 'text',
  'html', 'htm', 'css', 'scss', 'sass', 'less', 'xml', 'xhtml',
  'js', 'jsx', 'ts', 'tsx', 'vue', 'svelte',
]);

const BINARY_EXTENSIONS = new Set([
  'png', 'jpg', 'jpeg', 'gif', 'bmp', 'ico', 'webp', 'svg', 'tiff', 'tif',
  'zip', '7z', 'rar', 'tar', 'gz', 'bz2', 'xz', 'lzma',
]);

const docsPath = path.join(__dirname, 'DOCS');
const chromeExtPath = path.join(docsPath, 'chrome-ext');

console.log('Checking chrome-ext directory...');
console.log('Path:', chromeExtPath);
console.log('Exists:', fs.existsSync(chromeExtPath));

if (fs.existsSync(chromeExtPath)) {
  const apiHtmlPath = path.join(chromeExtPath, 'api.html');
  console.log('\nChecking api.html:');
  console.log('Path:', apiHtmlPath);
  console.log('Exists:', fs.existsSync(apiHtmlPath));
  
  if (fs.existsSync(apiHtmlPath)) {
    const stats = fs.statSync(apiHtmlPath);
    console.log('Size:', stats.size);
    console.log('Is file:', stats.isFile());
    
    const ext = path.extname('api.html').toLowerCase().replace(/^\./, '');
    console.log('Extension:', ext);
    console.log('In TEXT_EXTENSIONS:', TEXT_EXTENSIONS.has(ext));
    console.log('In BINARY_EXTENSIONS:', BINARY_EXTENSIONS.has(ext));
    
    try {
      const content = fs.readFileSync(apiHtmlPath, 'utf-8');
      console.log('Content length:', content.length);
      console.log('First 100 chars:', content.substring(0, 100));
    } catch (err) {
      console.log('Error reading:', err.message);
    }
  }
}

console.log('\n\nCounting files in chrome-ext:');
let htmlCount = 0;
let pngCount = 0;
let otherCount = 0;

const walkDir = (dir) => {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    
    if (entry.isDirectory()) {
      walkDir(fullPath);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase().replace(/^\./, '');
      if (ext === 'html') htmlCount++;
      else if (ext === 'png') pngCount++;
      else otherCount++;
    }
  }
};

try {
  walkDir(chromeExtPath);
  console.log('HTML files:', htmlCount);
  console.log('PNG files:', pngCount);
  console.log('Other files:', otherCount);
  console.log('Total:', htmlCount + pngCount + otherCount);
} catch (err) {
  console.log('Error walking directory:', err.message);
}