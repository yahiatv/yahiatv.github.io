import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import https from 'node:https';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';

const execFileAsync = promisify(execFile);
const require = createRequire(import.meta.url);
const ROOT_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const TV_DIR = path.join(ROOT_DIR, 'tv');
const providers = require(path.join(TV_DIR, 'providers.js'));

function ipv4Fetch(url, options = {}) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        family: 4,
        signal: options.signal,
        headers: { 'User-Agent': 'YahiaTV-WebOS-Verifier/1.0' },
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          const next = new URL(res.headers.location, url).toString();
          resolve(ipv4Fetch(next, options));
          return;
        }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const textBody = Buffer.concat(chunks).toString('utf8');
          resolve({
            ok: res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode,
            text: async () => textBody,
            json: async () => JSON.parse(textBody),
          });
        });
      }
    );
    req.on('error', reject);
  });
}

test('webOS appinfo.json and manifest.webmanifest match official Yahia TV package & 1920x1080 target', () => {
  const appInfo = JSON.parse(fs.readFileSync(path.join(TV_DIR, 'appinfo.json'), 'utf8'));
  assert.equal(appInfo.id, 'com.ghdinteractivestudio.yahiatv');
  assert.equal(appInfo.vendor, 'GHD INTERACTIVE STUDIO');
  assert.equal(appInfo.title, 'Yahia TV');
  assert.equal(appInfo.resolution, '1920x1080');
  assert.equal(appInfo.main, 'index.html');
  assert.ok(fs.existsSync(path.join(TV_DIR, appInfo.icon)), 'icon.png must exist');
  assert.ok(fs.existsSync(path.join(TV_DIR, appInfo.largeIcon)), 'largeIcon.png must exist');

  const manifest = JSON.parse(fs.readFileSync(path.join(TV_DIR, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.id, 'com.ghdinteractivestudio.yahiatv');
  assert.equal(manifest.name, 'Yahia TV');
  assert.equal(manifest.display, 'standalone');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
});

test('providers.js parses M3U playlists, resolves official ChannelLogos, and filters HTTPS safely', () => {
  const sampleM3u = `#EXTM3U
#EXTINF:-1 tvg-id="TF1.fr" tvg-logo="" group-title="France",TF1 (1080p)
https://cdn.example.com/tf1/index.m3u8
#EXTINF:-1 tvg-id="Insecure.fr" group-title="France",Insecure HTTP
http://insecure.example.com/stream.m3u8
#EXTINF:-1 tvg-id="France2.fr" group-title="France",France 2 (720p)
https://cdn.example.com/f2/index.m3u8
#EXTINF:-1 tvg-id="Adult" group-title="XXX",Hidden Adult
https://cdn.example.com/adult.m3u8
`;
  const parsed = providers.parseM3uPlaylist(sampleM3u, {
    defaultFrench: true,
    providerName: 'IPTV-org FR',
    httpsOnly: true,
  });
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].title, 'TF1');
  assert.equal(parsed[1].title, 'France 2');

  const merged = providers.mergeChannels(parsed);
  assert.equal(merged.length, 2);
  assert.ok(merged[0].logo && merged[0].logo.startsWith('https://'));
  assert.equal(merged[0].number, 1);
});

test('Live CORS feeds return real channels, films, docs, and series for LG webOS Browser', async () => {
  const [bridge, channels, movies, docs, series] = await Promise.all([
    providers.fetchBridgeHealth(ipv4Fetch),
    providers.fetchLiveChannels(ipv4Fetch),
    providers.fetchArchiveMovies('mediatype:movies AND collection:feature_films AND format:MPEG4', 6, ipv4Fetch),
    providers.fetchNasaDocs('earth', ipv4Fetch),
    providers.fetchTvMazeShows('', ipv4Fetch),
  ]);

  assert.equal(bridge.ok, true, 'Cloudflare bridge manifest must respond OK');
  assert.ok(channels.length > 20, `Expected >20 HTTPS live channels, got ${channels.length}`);
  assert.ok(movies.length > 0, 'Expected Archive.org movies');
  assert.ok(docs.length > 0, 'Expected NASA docs');
  assert.ok(series.length > 0, 'Expected TVMaze series');

  const firstMovieDetail = await providers.fetchArchiveDetailAndStreams(movies[0].rawId, ipv4Fetch);
  assert.ok(firstMovieDetail.streams.length > 0, 'Expected direct MP4 stream for Archive movie');
  assert.ok(firstMovieDetail.streams[0].url.startsWith('https://'));
});

test('Headless Chromium renders tv/index.html at 1920x1080 and verifies navigation + webOS icon modal', async () => {
  const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.webmanifest': 'application/manifest+json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
  };

  const server = http.createServer((req, res) => {
    const reqPath = (req.url || '/').split('?')[0];
    let rel = reqPath.replace(/^\/+/, '');
    if (!rel || rel === 'tv' || rel === 'tv/') rel = 'tv/index.html';
    const full = path.join(ROOT_DIR, rel);
    if (!full.startsWith(ROOT_DIR) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(full);
    res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
    fs.createReadStream(full).pipe(res);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const { stdout: tvDom } = await execFileAsync('/usr/local/bin/chromium', [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--window-size=1920,1080',
      '--virtual-time-budget=6500',
      '--dump-dom',
      `${baseUrl}/tv/index.html`,
    ], { maxBuffer: 8 * 1024 * 1024 });

    assert.match(tvDom, /data-app-id="com\.ghdinteractivestudio\.yahiatv"/);
    assert.match(tvDom, /data-vendor="GHD INTERACTIVE STUDIO"/);
    assert.match(tvDom, /Chaînes Live TV Direct/);
    assert.match(tvDom, /Cinéma · Films Complets/);
    assert.match(tvDom, /open-webos-pin-btn/);
    assert.match(tvDom, /data-channel-id="ch_/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
