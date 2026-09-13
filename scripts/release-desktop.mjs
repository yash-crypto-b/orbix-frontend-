// One-command desktop release: build → package → publish to the download URL.
//
// Prevents the "downloaded the desktop again but it's still old" failure mode,
// which happened because electron-builder outputs to .freebuff/orbix-release/
// while the backend serves Server/public/downloads/orbix-inventory-setup.exe.
// Two locations, no sync step — until now: this script IS the sync step.
//
// Usage:  npm run desktop:release
//         node scripts/release-desktop.mjs --skip-build   (package only)
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const clientDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(clientDir, '..');
const releaseDir = path.join(repoRoot, '.freebuff', 'orbix-release');
const downloadTarget = path.join(repoRoot, 'Server', 'public', 'downloads', 'orbix-inventory-setup.exe');

const { version } = JSON.parse(readFileSync(path.join(clientDir, 'package.json'), 'utf8'));
const skipBuild = process.argv.includes('--skip-build');

function run(label, command, args, cwd) {
  console.log(`\n==> ${label}`);
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.status !== 0) {
    console.error(`\n✗ ${label} failed (exit ${result.status ?? 'signal'}). Aborting — the served installer was NOT touched.`);
    process.exit(result.status ?? 1);
  }
}

if (!skipBuild) {
  run('Building frontend (vite build)', 'npm', ['run', 'build'], clientDir);
}

run('Packaging desktop installer (electron-builder)', 'npm', ['run', 'desktop:build'], clientDir);

const builtInstaller = path.join(releaseDir, `Orbix-Inventory-${version}-x64.exe`);
if (!existsSync(builtInstaller)) {
  console.error(`\n✗ Expected installer not found: ${builtInstaller}`);
  console.error('  Check electron-builder output above for the actual artifact name.');
  process.exit(1);
}

// electron-updater discovers releases via latest.yml; without it published
// installers exist but installed clients can never detect them.
const builtLatestYml = path.join(releaseDir, 'latest.yml');
if (!existsSync(builtLatestYml)) {
  console.error(`\n✗ Expected update manifest not found: ${builtLatestYml}`);
  console.error('  Auto-updates require latest.yml next to the installer.');
  process.exit(1);
}

copyFileSync(builtInstaller, downloadTarget);
// latest.yml references the versioned artifact name, so publish the installer
// under that name too — electron-updater downloads from this exact URL.
const versionedTarget = path.join(path.dirname(downloadTarget), path.basename(builtInstaller));
copyFileSync(builtInstaller, versionedTarget);
const latestYmlTarget = path.join(path.dirname(downloadTarget), 'latest.yml');
copyFileSync(builtLatestYml, latestYmlTarget);

const built = statSync(builtInstaller);
const published = statSync(downloadTarget);
if (built.size !== published.size) {
  console.error('\n✗ Copy verification failed (size mismatch). The download URL may serve a broken file!');
  process.exit(1);
}

console.log(`\n✓ Released Orbix Inventory v${version}`);
console.log(`  Installer : ${builtInstaller}`);
console.log(`  Published : ${downloadTarget} (${(published.size / 1024 / 1024).toFixed(1)} MB)`);
console.log(`  Versioned : ${versionedTarget} (referenced by latest.yml)`);
console.log(`  Manifest  : ${latestYmlTarget} (drives auto-update detection)`);
console.log('\n  Users get the new build from the in-app download link or /downloads/orbix-inventory-setup.exe.');
console.log('  No server restart needed — the file is streamed from disk per request.');
