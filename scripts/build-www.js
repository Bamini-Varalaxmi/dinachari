// Copies the website into www/, the folder the Android app is built from.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'www');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
const files = fs.readdirSync(root).filter(f => /\.(html|css|js|svg|webmanifest)$/.test(f));
for (const f of files) fs.copyFileSync(path.join(root, f), path.join(out, f));
console.log('Copied to www/:', files.join(', '));
