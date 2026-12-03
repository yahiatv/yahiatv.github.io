import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import https from 'node:https';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';

const execFileAsync = promisify(execFile);

const require = createRequire(import.meta.url);
const ROOT_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const releasesModule = require(path.join(ROOT_DIR, 'releases.js'));

function httpsGetBuffer(url, maxRedirects = 6) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        family: 4,
        headers: {
          'User-Agent': 'YahiaTV-Website-Verifier/1.0',
          Accept: 'application/vnd.github+json, application/octet-stream, */*'
        }
      },
      (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location &&
          maxRedirects > 0
        ) {
          res.resume();
          const nextUrl = new URL(res.headers.location, url).toString();
          resolve(httpsGetBuffer(nextUrl, maxRedirects - 1));
          return;
        }
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            statusCode: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks),
            finalUrl: url
          });
        });
      }
    );
    req.on('error', reject);
  });
}

function downloadAndHash(url, maxRedirects = 6) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        family: 4,
        headers: {
          'User-Agent': 'YahiaTV-Website-Verifier/1.0',
          Accept: 'application/octet-stream, */*'
        }
      },
      (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location &&
          maxRedirects > 0
        ) {
          res.resume();
          const nextUrl = new URL(res.headers.location, url).toString();
          resolve(downloadAndHash(nextUrl, maxRedirects - 1));
          return;
        }
        const hash = crypto.createHash('sha256');
        let bytes = 0;
        let firstFour = null;
        res.on('data', (chunk) => {
          if (firstFour === null) {
            firstFour = Buffer.from(chunk.subarray(0, 4));
          } else if (firstFour.length < 4) {
            firstFour = Buffer.concat([firstFour, chunk]).subarray(0, 4);
          }
          bytes += chunk.length;
          hash.update(chunk);
        });
        res.on('end', () => {
          resolve({
            statusCode: res.statusCode ?? 0,
            contentType: res.headers['content-type'] || '',
            contentLength: Number(res.headers['content-length'] || 0),
            bytes,
            magicHex: firstFour ? firstFour.toString('hex') : '',
            sha256: hash.digest('hex'),
            finalUrl: url
          });
        });
      }
    );
    req.on('error', reject);
  });
}

test('releases.js targets Anisghd-lab/Yahia-TV-Releases and selects distinct TV/Mobile APKs', () => {
  assert.equal(releasesModule.RELEASES_REPO, 'Anisghd-lab/Yahia-TV-Releases');
  assert.ok(releasesModule.LATEST_API_URL.includes('Anisghd-lab/Yahia-TV-Releases'));
  assert.ok(releasesModule.RELEASES_LIST_URL.includes('Anisghd-lab/Yahia-TV-Releases'));

  assert.equal(releasesModule.extractCleanVersion('v1.6.23'), '1.6.23');
  assert.equal(releasesModule.extractCleanVersion('1.6.23-mobile'), '1.6.23');
  assert.ok(releasesModule.compareVersions('1.6.24', '1.6.23') > 0);
  assert.equal(releasesModule.compareVersions('1.6.23', '1.6.23'), 0);

  const sampleAssets = [
    {
      name: 'yahia-tv-mobile-v1.6.23.apk',
      size: 27_000_000,
      browser_download_url: 'https://example.invalid/yahia-tv-mobile-v1.6.23.apk'
    },
    {
      name: 'yahia-tv-tv-v1.6.23.apk',
      size: 27_500_000,
      browser_download_url: 'https://example.invalid/yahia-tv-tv-v1.6.23.apk'
    },
    {
      name: 'SHA256SUMS.txt',
      size: 200,
      browser_download_url: 'https://example.invalid/SHA256SUMS.txt'
    }
  ];

  const tvAsset = releasesModule.findMatchingAsset(sampleAssets, 'tv', '1.6.23');
  const mobileAsset = releasesModule.findMatchingAsset(sampleAssets, 'mobile', '1.6.23');
  assert.equal(tvAsset?.name, 'yahia-tv-tv-v1.6.23.apk');
  assert.equal(mobileAsset?.name, 'yahia-tv-mobile-v1.6.23.apk');
  assert.notEqual(tvAsset?.url, mobileAsset?.url);
});

test('releases.js falls back cleanly to DEFAULT_RELEASE when fetch fails', async () => {
  const failingFetch = async () => {
    throw new Error('offline');
  };
  const resolved = await releasesModule.fetchLatestRelease(failingFetch);
  assert.deepEqual(resolved, releasesModule.DEFAULT_RELEASE);
  assert.ok(resolved.tvAsset.url.includes('Anisghd-lab/Yahia-TV-Releases/releases/download/'));
  assert.ok(resolved.mobileAsset.url.includes('Anisghd-lab/Yahia-TV-Releases/releases/download/'));
});

test('HTML pages have zero broken local links, zero Stitch remote artifacts, and valid release DOM bindings', () => {
  const htmlFiles = ['index.html', 'download.html', '404.html'];
  const fileContents = new Map();
  const idsByFile = new Map();

  for (const file of htmlFiles) {
    const fullPath = path.join(ROOT_DIR, file);
    assert.ok(fs.existsSync(fullPath), `${file} must exist`);
    const html = fs.readFileSync(fullPath, 'utf8');
    fileContents.set(file, html);

    assert.equal(html.includes('lh3.googleusercontent.com'), false, `${file} must not keep lh3 URLs`);
    assert.equal(html.includes('chrome-extension://'), false, `${file} must not keep chrome-extension tags`);

    const ids = new Set();
    for (const match of html.matchAll(/\bid="([^"]+)"/g)) {
      ids.add(match[1]);
    }
    idsByFile.set(file, ids);
  }

  // Validate relative href and src links across all pages
  for (const [file, html] of fileContents.entries()) {
    const attrs = [...html.matchAll(/\b(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
    for (const target of attrs) {
      if (
        target.startsWith('http://') ||
        target.startsWith('https://') ||
        target.startsWith('mailto:') ||
        target.startsWith('tel:') ||
        target.startsWith('data:')
      ) {
        continue;
      }

      if (target.startsWith('#')) {
        const anchor = target.slice(1);
        assert.ok(
          idsByFile.get(file).has(anchor),
          `${file} internal anchor #${anchor} must match an element id in ${file}`
        );
        continue;
      }

      const [relPath, hash] = target.split('#');
      assert.ok(!relPath.startsWith('/'), `${file} should use relative GitHub Pages-safe paths, got ${target}`);
      const targetFull = path.join(ROOT_DIR, relPath);
      assert.ok(fs.existsSync(targetFull), `${file} link ${target} -> ${targetFull} must exist`);

      if (hash && idsByFile.has(relPath)) {
        assert.ok(
          idsByFile.get(relPath).has(hash),
          `${file} link ${target} anchor #${hash} must exist in ${relPath}`
        );
      }
    }
  }

  // Required release hydration IDs
  for (const reqId of [
    'download-tv-btn',
    'download-mobile-btn',
    'tv-apk-meta',
    'mobile-apk-meta',
    'live-version-badge',
    'sha256-link',
    'all-releases-link',
    'download-feedback',
    'download-feedback-text'
  ]) {
    assert.ok(idsByFile.get('download.html').has(reqId), `download.html missing #${reqId}`);
  }

  for (const reqId of ['live-version-badge', 'all-releases-link', 'downloader-ticker-bar']) {
    assert.ok(idsByFile.get('index.html').has(reqId), `index.html missing #${reqId}`);
  }
  assert.ok(idsByFile.get('download.html').has('downloader-ticker-bar'), 'download.html missing #downloader-ticker-bar');

  for (const page of ['index.html', 'download.html']) {
    const html = fileContents.get(page);
    const navCloseIdx = html.indexOf('</nav>');
    const tickerIdx = html.indexOf('id="downloader-ticker-bar"');
    assert.ok(navCloseIdx !== -1 && tickerIdx > navCloseIdx, `${page} must place #downloader-ticker-bar below </nav>`);
    assert.ok(html.includes('9622344'), `${page} must include Downloader code 9622344`);
    assert.ok(html.includes('http://aftv.news/9622344'), `${page} must include Downloader link http://aftv.news/9622344`);
    assert.ok(html.includes('#C7F36B'), `${page} must use icon green accent #C7F36B on ticker bar`);
    assert.ok(html.includes('downloader-marquee-track'), `${page} must configure horizontal marquee scrolling`);
  }
});

test('Static HTTP server serves index, download, releases.js, 404, and all image assets with HTTP 200', async () => {
  const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg'
  };

  const server = http.createServer((req, res) => {
    const reqPath = (req.url || '/').split('?')[0];
    const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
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
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const routes = [
      '/',
      '/index.html',
      '/download.html',
      '/releases.js',
      '/404.html',
      '/assets/logo-rounded.png',
      '/assets/screen-accueil.jpg',
      '/assets/screen-livetv.jpg',
      '/assets/screen-detail.jpg',
      '/assets/screen-catalogue.jpg',
      '/assets/screen-plateformes.jpg'
    ];
    for (const route of routes) {
      const res = await fetch(`${baseUrl}${route}`);
      assert.equal(res.status, 200, `${route} returned HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      assert.ok(buf.length > 0, `${route} body should not be empty`);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Live GitHub Releases API resolves valid TV & Mobile APKs matching SHA256SUMS.txt', async () => {
  const apiRes = await httpsGetBuffer(releasesModule.LATEST_API_URL);
  assert.equal(apiRes.statusCode, 200, `GitHub API returned ${apiRes.statusCode}`);
  const releaseJson = JSON.parse(apiRes.body.toString('utf8'));
  const parsed = releasesModule.parseReleasePayload(releaseJson);

  assert.ok(parsed, 'parseReleasePayload should parse live release');
  assert.ok(parsed.tvAsset?.url, 'Live release must expose TV APK URL');
  assert.ok(parsed.mobileAsset?.url, 'Live release must expose Mobile APK URL');
  assert.ok(parsed.checksumAsset?.url, 'Live release must expose SHA256SUMS.txt URL');
  assert.notEqual(parsed.tvAsset.url, parsed.mobileAsset.url);

  const sumsRes = await httpsGetBuffer(parsed.checksumAsset.url);
  assert.equal(sumsRes.statusCode, 200, `SHA256SUMS.txt returned ${sumsRes.statusCode}`);
  const sumsText = sumsRes.body.toString('utf8');
  const expectedHashes = new Map();
  for (const line of sumsText.split(/\r?\n/)) {
    const m = line.trim().match(/^([a-fA-F0-9]{64})\s+\*?(.+)$/);
    if (m) {
      expectedHashes.set(path.basename(m[2].trim()), m[1].toLowerCase());
    }
  }

  for (const [label, asset] of [
    ['TV APK', parsed.tvAsset],
    ['Mobile APK', parsed.mobileAsset]
  ]) {
    const dl = await downloadAndHash(asset.url);
    assert.equal(dl.statusCode, 200, `${label} final download HTTP ${dl.statusCode}`);
    assert.equal(dl.magicHex, '504b0304', `${label} must start with ZIP/APK magic bytes PK\\x03\\x04`);
    assert.ok(dl.bytes > 5_000_000, `${label} size (${dl.bytes}) unexpectedly small`);
    if (asset.sizeBytes > 0) {
      assert.equal(dl.bytes, asset.sizeBytes, `${label} byte size must match GitHub API asset size`);
    }
    const expectedSha = expectedHashes.get(asset.name);
    assert.ok(expectedSha, `SHA256SUMS.txt must contain checksum for ${asset.name}`);
    assert.equal(dl.sha256, expectedSha, `${label} SHA-256 mismatch`);
  }
});

test('Headless Chromium renders index.html and download.html with hydrated release links', async () => {
  const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg'
  };
  const server = http.createServer((req, res) => {
    const reqPath = (req.url || '/').split('?')[0];
    const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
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
    const { stdout: dlDom } = await execFileAsync('/usr/local/bin/chromium', [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3500',
      '--dump-dom',
      `${baseUrl}/download.html`
    ], { maxBuffer: 5 * 1024 * 1024 });

    assert.match(dlDom, /id="download-tv-btn"[^>]*href="https:\/\/github\.com\/Anisghd-lab\/Yahia-TV-Releases\/releases\/download\/v[^"]+\/yahia-tv-tv-v[^"]+\.apk"/);
    assert.match(dlDom, /id="download-mobile-btn"[^>]*href="https:\/\/github\.com\/Anisghd-lab\/Yahia-TV-Releases\/releases\/download\/v[^"]+\/yahia-tv-mobile-v[^"]+\.apk"/);
    assert.match(dlDom, /id="sha256-link"[^>]*href="https:\/\/github\.com\/Anisghd-lab\/Yahia-TV-Releases\/releases\/download\/v[^"]+\/SHA256SUMS\.txt"/);
    assert.match(dlDom, /Dernière version v\d+\.\d+\.\d+/);

    const { stdout: indexDom } = await execFileAsync('/usr/local/bin/chromium', [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3500',
      '--dump-dom',
      `${baseUrl}/index.html`
    ], { maxBuffer: 5 * 1024 * 1024 });

    assert.match(indexDom, /Dernière version v\d+\.\d+\.\d+/);
    assert.match(indexDom, /href="download\.html"/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
