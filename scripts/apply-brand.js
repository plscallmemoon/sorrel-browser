// Usage: node scripts/apply-brand.js <path-to-brand-folder>
// A brand folder contains brand.json and logo.png (square, 512px recommended).
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const dir = path.resolve(process.argv[2] || path.join(root, 'brands', 'sorrel'));
const brand = JSON.parse(fs.readFileSync(path.join(dir, 'brand.json'), 'utf8'));
const logo = path.join(dir, 'logo.png');
for (const dest of ['ui/logo.png', 'pages/logo.png', 'build/icon.png']) fs.copyFileSync(logo, path.join(root, dest));
fs.writeFileSync(path.join(root, 'brand.json'), JSON.stringify(brand, null, 2) + '\n');
const pkgPath = path.join(root, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
pkg.productName = brand.name;
pkg.build.productName = brand.name;
pkg.build.appId = 'org.' + brand.id + '.browser';
pkg.build.win.artifactName = brand.name + '.exe';
pkg.build.portable = { unpackDirName: brand.name };
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
// .ico for the Windows exe
const { execFileSync } = require('child_process');
try {
  execFileSync('python3', ['-c', `from PIL import Image; Image.open(r'${logo}').convert('RGBA').resize((256,256)).save(r'${path.join(root, 'build', 'icon.ico')}', sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])`]);
} catch {
  console.warn('Could not create build/icon.ico automatically (needs Python + Pillow). Create it manually from logo.png.');
}
console.log('Applied brand:', brand.name);
