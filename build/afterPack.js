// Sets the app icon and version info on the Windows exe without wine (pure JS via resedit)
const fs = require('fs');
const path = require('path');
exports.default = async function (ctx) {
  if (ctx.electronPlatformName !== 'win32') return;
  const ResEdit = await import('resedit');
  const R = ResEdit.default || ResEdit;
  const exe = path.join(ctx.appOutDir, `${ctx.packager.appInfo.productFilename}.exe`);
  const data = fs.readFileSync(exe);
  const res = R.NtExecutableResource.from(R.NtExecutable.from(data, { ignoreCert: true }));
  const exeObj = R.NtExecutable.from(data, { ignoreCert: true });
  const rs = R.NtExecutableResource.from(exeObj);
  const ico = R.Data.IconFile.from(fs.readFileSync(path.join(__dirname, 'icon.ico')));
  const groups = R.Resource.IconGroupEntry.fromEntries(rs.entries);
  const gid = groups.length ? groups[0].id : 1;
  const lang = groups.length ? groups[0].lang : 1033;
  R.Resource.IconGroupEntry.replaceIconsForResource(rs.entries, gid, lang, ico.icons.map(i => i.data));
  const vi = R.Resource.VersionInfo.fromEntries(rs.entries)[0] || R.Resource.VersionInfo.createEmpty();
  vi.setFileVersion(1, 0, 0, 0, 1033); vi.setProductVersion(1, 0, 0, 0, 1033);
  const name = ctx.packager.appInfo.productName;
  vi.setStringValues({ lang: 1033, codepage: 1200 }, {
    FileDescription: name + ' Browser', ProductName: name, CompanyName: name + ' contributors',
    OriginalFilename: name + '.exe', InternalName: name, LegalCopyright: 'MIT License'
  });
  vi.outputToResourceEntries(rs.entries);
  rs.outputResource(exeObj);
  fs.writeFileSync(exe, Buffer.from(exeObj.generate()));
  console.log('  • icon + version info set on', path.basename(exe));
};
