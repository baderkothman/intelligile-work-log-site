import { execFileSync, spawn } from 'node:child_process';
import { cp, mkdir, mkdtemp, readdir, readFile, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packager } from '@electron/packager';

const require = createRequire(import.meta.url);
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const appName = 'Intelligile Work Log';
const output = join(root, 'out', 'desktop');
const distDir = '.next-desktop';
const [platform = process.platform, requestedArch] = process.argv.slice(2);
const architectures = requestedArch ? [requestedArch] : platform === 'win32' ? ['x64', 'arm64'] : [process.arch];
const windowsIcon = join(root, 'app', 'favicon.ico');

if (!['darwin', 'win32'].includes(platform) || architectures.some(arch => !['x64', 'arm64'].includes(arch))) {
  throw new Error('Usage: node desktop/build.mjs [darwin|win32] [x64|arm64]');
}
if (platform === 'darwin' && process.platform !== 'darwin') {
  throw new Error('Build the macOS desktop app on a Mac.');
}

const nsisOption = process.platform === 'win32' ? '/' : '-';
function findMakensis() {
  const paths = ['makensis'];
  if (process.platform === 'win32') {
    for (const directory of [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.ProgramW6432]) {
      if (directory) paths.push(join(directory, 'NSIS', 'makensis.exe'));
    }
  }
  for (const candidate of new Set(paths)) {
    try {
      const version = execFileSync(candidate, [`${nsisOption}VERSION`], { encoding: 'utf8' });
      if (/v?3\./i.test(version)) return candidate;
    } catch {
      // Check the next standard location.
    }
  }
  throw new Error('NSIS 3 is required. Install it in the default location or add makensis to PATH.');
}
const makensis = platform === 'win32' ? findMakensis() : undefined;

async function buildMacIcon(staging) {
  const iconset = join(staging, 'WorkLog.iconset');
  await mkdir(iconset);
  const source = join(root, 'app', 'icon.png');
  for (const size of [16, 32, 128, 256, 512]) {
    for (const scale of [1, 2]) {
      const pixels = String(size * scale);
      const file = join(iconset, `icon_${size}x${size}${scale === 2 ? '@2x' : ''}.png`);
      execFileSync('/usr/bin/sips', ['-z', pixels, pixels, source, '--out', file]);
    }
  }
  const icon = join(staging, 'WorkLog.icns');
  execFileSync('/usr/bin/iconutil', ['-c', 'icns', iconset, '-o', icon]);
  return icon;
}

function keepSiteFile(source) {
  const name = basename(source);
  const parent = basename(dirname(source));
  // The desktop serves bundled images directly, so the build host's optimizer binaries are unused.
  return !(parent === 'node_modules' && name === 'sharp') && !(parent === '@img' && name.startsWith('sharp-'));
}

async function buildSite(site) {
  const nextTypesFile = join(root, 'next-env.d.ts');
  const webTypes = await readFile(nextTypesFile, 'utf8');
  try {
    execFileSync(process.execPath, [require.resolve('next/dist/bin/next'), 'build'], {
      cwd: root,
      env: { ...process.env, INTELLIGILE_DESKTOP_BUILD: '1' },
      stdio: 'inherit'
    });
  } finally {
    // Next.js points this generated file at the most recent build. Restore the web build's references.
    if ((await readFile(nextTypesFile, 'utf8')).includes(`"./${distDir}/types/`)) {
      await writeFile(nextTypesFile, webTypes);
    }
  }

  await cp(join(root, distDir, 'standalone'), site, { recursive: true, dereference: true, filter: keepSiteFile });
  await cp(join(root, distDir, 'static'), join(site, distDir, 'static'), { recursive: true });
  await cp(join(root, 'public'), join(site, 'public'), { recursive: true });

  if (platform !== process.platform || architectures.some(arch => arch !== process.arch)) {
    const files = await readdir(site, { recursive: true });
    const nativeDependency = files.find(file => /\.(?:node|dll|dylib|so(?:\.\d+)*)$/i.test(file));
    if (nativeDependency) throw new Error(`Build on the target platform and architecture to bundle ${nativeDependency}.`);
  }
}

async function makeMacInstaller(bundleDir, arch, staging) {
  const appBundle = join(bundleDir, `${appName}.app`);
  execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', appBundle], { stdio: 'inherit' });
  const volume = join(staging, 'volume');
  await mkdir(volume);
  execFileSync('/usr/bin/ditto', [appBundle, join(volume, `${appName}.app`)]);
  await symlink('/Applications', join(volume, 'Applications'));
  const installer = join(output, `Intelligile-Work-Log-macOS-${arch}.dmg`);
  execFileSync('/usr/bin/hdiutil', ['create', '-ov', '-format', 'UDZO', '-volname', appName, '-srcfolder', volume, installer], { stdio: 'inherit' });
  console.log(`\nApp: ${appBundle}\nInstaller: ${installer}`);
}

function run(command, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, stdio: 'inherit' });
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} failed (${signal ?? `exit code ${code}`}).`));
    });
  });
}

async function makeWindowsInstaller(bundleDir, arch, version) {
  const name = `Intelligile-Work-Log-Windows-${arch}`;
  const installerName = `${name}-Setup.exe`;
  const portableName = `${name}-Portable.zip`;
  const staging = await mkdtemp(join(output, '.windows-build-'));
  try {
    const installer = join(staging, installerName);
    const portable = join(staging, portableName);
    const defines = {
      APP_DIRECTORY: bundleDir,
      APP_ICON: windowsIcon,
      APP_VERSION: version,
      FILE_VERSION: `${version.split(/[+-]/, 1)[0]}.0`,
      TARGET_ARCH: arch,
      INSTALLER_PATH: installer
    };
    await run(makensis, [
      `${nsisOption}V3`,
      `${nsisOption}WX`,
      ...Object.entries(defines).map(([key, value]) => `${nsisOption}D${key}=${value}`),
      join(root, 'desktop', 'windows.nsi')
    ]);
    if (process.platform === 'linux') await run('zip', ['-qr', portable, '.'], bundleDir);
    else await run('tar', ['-a', '-cf', portable, '-C', bundleDir, '.']);
    await rename(installer, join(output, installerName));
    await rename(portable, join(output, portableName));
    console.log(`\nInstaller: ${join(output, installerName)}\nPortable app: ${join(output, portableName)}`);
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

const staging = await mkdtemp(join(tmpdir(), 'intelligile-desktop-'));
try {
  const appSource = join(staging, 'app');
  const site = join(staging, 'work-log-site');
  await buildSite(site);
  await mkdir(appSource);
  await cp(join(root, 'desktop', 'main.cjs'), join(appSource, 'main.cjs'));

  const { name, version } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
  await writeFile(join(appSource, 'package.json'), JSON.stringify({ name, version, productName: appName, main: 'main.cjs' }));

  const platformOptions = platform === 'darwin' ? {
    icon: await buildMacIcon(staging),
    osxSign: {
      identity: '-',
      identityValidation: false,
      continueOnError: false,
      // The ad-hoc signatures have no Team ID for macOS to match across the bundled frameworks.
      optionsForFile: () => ({ entitlements: join(root, 'desktop', 'entitlements.plist') })
    }
  } : { icon: windowsIcon, win32metadata: { CompanyName: 'Intelligile' } };

  const results = await Promise.allSettled(architectures.map(async arch => {
    const [bundleDir] = await packager({
      dir: appSource,
      out: output,
      name: appName,
      appBundleId: 'com.intelligile.worklog',
      electronVersion: require('electron/package.json').version,
      platform,
      arch,
      asar: true,
      extraResource: [site],
      overwrite: true,
      ...platformOptions
    });
    if (platform === 'darwin') await makeMacInstaller(bundleDir, arch, staging);
    else await makeWindowsInstaller(bundleDir, arch, version);
  }));
  const failures = results.flatMap(result => result.status === 'rejected' ? [result.reason] : []);
  if (failures.length) throw new AggregateError(failures, 'Desktop packaging failed.');
} finally {
  await rm(staging, { recursive: true, force: true });
}
