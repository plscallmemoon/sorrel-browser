// Builds a per user Windows installer with NSIS directly (no wine needed, works on Linux, macOS and Windows).
// Run "npx electron-builder --win dir --x64" (or "npm run dist") first so dist/win-unpacked exists.
// The installer registers the app with Windows so it can be chosen as default browser.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const brand = JSON.parse(fs.readFileSync(path.join(root, 'brand.json'), 'utf8'));
const name = brand.name, exe = name + '.exe', version = pkg.version;
const unpacked = path.join(root, 'dist', 'win-unpacked');
if (!fs.existsSync(path.join(unpacked, exe))) { console.error('dist/win-unpacked/' + exe + ' not found. Build it first.'); process.exit(1); }

function findMakensis() {
  if (process.env.MAKENSIS) return process.env.MAKENSIS;
  const cache = process.platform === 'win32' ? path.join(process.env.LOCALAPPDATA || '', 'electron-builder', 'Cache') : path.join(require('os').homedir(), process.platform === 'darwin' ? 'Library/Caches/electron-builder' : '.cache/electron-builder');
  const walk = (d, depth = 0) => { if (depth > 4 || !fs.existsSync(d)) return null; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { const r = walk(p, depth + 1); if (r) return r; } else if (e.name === (process.platform === 'win32' ? 'makensis.exe' : 'makensis') && p.includes(process.platform === 'win32' ? 'Bin' : process.platform === 'darwin' ? 'mac' : 'linux')) return p; } return null; };
  return walk(cache) || 'makensis';
}
const makensis = findMakensis();
const nsisDir = makensis.includes('electron-builder') ? path.resolve(path.dirname(makensis), process.platform === 'win32' ? '..' : '..') : null;
const custom = fs.readFileSync(path.join(root, 'build', 'installer.nsh'), 'utf8');
const P = (p) => p.replace(/\\/g, '/');
const script = `Unicode true
!define PRODUCT_NAME "${name}"
!define APP_EXECUTABLE_FILENAME "${exe}"
!define VERSION "${version}"
Name "\${PRODUCT_NAME}"
OutFile "${P(path.join(root, 'dist', name + '-Setup.exe'))}"
InstallDir "$LOCALAPPDATA\\Programs\\\${PRODUCT_NAME}"
RequestExecutionLevel user
SetCompressor /SOLID lzma
BrandingText "\${PRODUCT_NAME} \${VERSION}"
VIProductVersion "${version}.0"
VIAddVersionKey "ProductName" "\${PRODUCT_NAME}"
VIAddVersionKey "FileVersion" "\${VERSION}"
VIAddVersionKey "FileDescription" "\${PRODUCT_NAME} Setup"
VIAddVersionKey "LegalCopyright" "MIT License"
!include MUI2.nsh
!define MUI_ICON "${P(path.join(root, 'build', 'icon.ico'))}"
!define MUI_UNICON "${P(path.join(root, 'build', 'icon.ico'))}"
!define MUI_ABORTWARNING
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\\\${APP_EXECUTABLE_FILENAME}"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "German"
!insertmacro MUI_LANGUAGE "Spanish"
!insertmacro MUI_LANGUAGE "French"
!insertmacro MUI_LANGUAGE "SimpChinese"
!insertmacro MUI_LANGUAGE "Japanese"
${custom}
Function .onInit
  ; close a running copy so files can be replaced on update
  nsExec::Exec 'taskkill /IM "\${APP_EXECUTABLE_FILENAME}" /F'
FunctionEnd
Section "Install"
  SetOutPath "$INSTDIR"
  File /r "${P(unpacked)}/*.*"
  WriteUninstaller "$INSTDIR\\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\\\${PRODUCT_NAME}.lnk" "$INSTDIR\\\${APP_EXECUTABLE_FILENAME}"
  CreateShortcut "$DESKTOP\\\${PRODUCT_NAME}.lnk" "$INSTDIR\\\${APP_EXECUTABLE_FILENAME}"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\\${PRODUCT_NAME}" "DisplayName" "\${PRODUCT_NAME}"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\\${PRODUCT_NAME}" "DisplayVersion" "\${VERSION}"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\\${PRODUCT_NAME}" "Publisher" "\${PRODUCT_NAME} contributors"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\\${PRODUCT_NAME}" "DisplayIcon" "$INSTDIR\\\${APP_EXECUTABLE_FILENAME}"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\\${PRODUCT_NAME}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\\${PRODUCT_NAME}" "UninstallString" '"$INSTDIR\\Uninstall.exe"'
  WriteRegDWORD HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\\${PRODUCT_NAME}" "NoModify" 1
  WriteRegDWORD HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\\${PRODUCT_NAME}" "NoRepair" 1
  !insertmacro customInstall
SectionEnd
Section "Uninstall"
  nsExec::Exec 'taskkill /IM "\${APP_EXECUTABLE_FILENAME}" /F'
  !insertmacro customUnInstall
  Delete "$SMPROGRAMS\\\${PRODUCT_NAME}.lnk"
  Delete "$DESKTOP\\\${PRODUCT_NAME}.lnk"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\\${PRODUCT_NAME}"
SectionEnd
`;
const nsi = path.join(root, 'dist', 'installer.nsi');
fs.writeFileSync(nsi, script);
const env = Object.assign({}, process.env, nsisDir ? { NSISDIR: nsisDir } : {});
execFileSync(makensis, ['-V2', nsi], { stdio: 'inherit', env });
console.log('Built dist/' + name + '-Setup.exe');
