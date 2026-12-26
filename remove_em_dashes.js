const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    if (isDirectory) {
      walkDir(dirPath, callback);
    } else {
      if (dirPath.endsWith('.tsx') || dirPath.endsWith('.ts') || dirPath.endsWith('.html')) {
        callback(dirPath);
      }
    }
  });
}

walkDir('./web/src/app', function(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  if (content.includes('—')) {
    let newContent = content.replace(/—/g, '-');
    fs.writeFileSync(filePath, newContent, 'utf8');
    console.log(`Updated: ${filePath}`);
  }
});
