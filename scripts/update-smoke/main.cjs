// Smoke test: run with `npx electron scripts/update-smoke`
// Verifies electron-updater can discover, download, and verify the update
// published by the release script from the live backend feed.
//
// Self-contained: before each run it regenerates dev-app-update.yml from the
// feed's latest.yml, so the test always exercises the actual published
// manifest (real version, sha512, and size) instead of a stale fixture.
const { app, net } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { autoUpdater } = require('electron-updater');

const FEED_URL = (process.env.SMOKE_FEED_URL || 'http://localhost:5000') + '/downloads/';

const events = [];

const log = (name, detail = '') => {
  events.push({ event: name, detail });
  console.log(`[smoke] ${name} ${detail}`);
};

// Minimal latest.yml reader: only the fields electron-updater itself uses.
const parseLatestYml = (yaml) => ({
  version: yaml.match(/^version:\s*(\S+)/m)?.[1],
  sha512: yaml.match(/sha512:\s*(\S+)/)?.[1],
  size: Number(yaml.match(/size:\s*(\d+)/)?.[1] || 0),
  path: yaml.match(/^path:\s*(\S+)/m)?.[1],
});

const fetchText = async (url) => {
  const response = await net.fetch(url);
  if (!response.ok) {
    throw new Error(`${url} responded ${response.status}`);
  }
  return response.text();
};

// electron-updater in dev mode reads dev-app-update.yml instead of the feed,
// so we mirror the published manifest into it with absolute download URLs.
const writeDevAppUpdateConfig = async (appDir) => {
  const latest = parseLatestYml(await fetchText(`${FEED_URL}latest.yml`));
  if (!latest.version || !latest.sha512 || !latest.path) {
    throw new Error('Could not parse latest.yml from the feed');
  }

  const downloadUrl = /^https?:\/\//.test(latest.path)
    ? latest.path
    : `${FEED_URL}${latest.path}`;

  const config = [
    `version: ${latest.version}`,
    'files:',
    `  - url: ${downloadUrl}`,
    `    sha512: ${latest.sha512}`,
    `    size: ${latest.size}`,
    `path: ${downloadUrl}`,
    `sha512: ${latest.sha512}`,
    `releaseDate: '${new Date().toISOString()}'`,
    '',
  ].join('\n');

  fs.writeFileSync(path.join(appDir, 'dev-app-update.yml'), config);
  return latest;
};

autoUpdater.forceDevUpdateConfig = true;
autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = true;
autoUpdater.logger = console;

autoUpdater.on('checking-for-update', () => log('checking-for-update'));
autoUpdater.on('update-available', (info) => log('update-available', `${info.version}`));
autoUpdater.on('update-not-available', (info) => log('update-not-available', `${info?.version}`));
autoUpdater.on('download-progress', (p) => {
  if (Math.round(p.percent) % 25 === 0) log('download-progress', `${Math.round(p.percent)}%`);
});
autoUpdater.on('update-downloaded', (info) => {
  log('update-downloaded', `${info.version}`);
  log('result', JSON.stringify({ ok: true, version: info.version, events }));
  app.exit(0);
});
autoUpdater.on('error', (error) => {
  log('error', error?.message || String(error));
  log('result', JSON.stringify({ ok: false, events }));
  app.exit(1);
});

app.whenReady().then(async () => {
  try {
    const appDir = app.getAppPath();
    const latest = await writeDevAppUpdateConfig(appDir);

    const runningVersion = app.getVersion();
    if (latest.version === runningVersion) {
      log('result', JSON.stringify({
        ok: false,
        error: `Feed version (${latest.version}) equals the running version — publish a newer build first.`,
        events,
      }));
      app.exit(1);
      return;
    }

    log('setup', `feed=${latest.version} running=${runningVersion} url=${FEED_URL}`);
    autoUpdater.setFeedURL({ provider: 'generic', url: FEED_URL });
    await autoUpdater.checkForUpdates();
  } catch (error) {
    log('error', error?.message || String(error));
    log('result', JSON.stringify({ ok: false, events }));
    app.exit(1);
  }
});

app.on('window-all-closed', () => {});
