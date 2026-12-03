(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.YahiaReleases = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const RELEASES_REPO = 'Anisghd-lab/Yahia-TV-Releases';
  const LATEST_API_URL = `https://api.github.com/repos/${RELEASES_REPO}/releases/latest`;
  const RELEASES_LIST_URL = `https://api.github.com/repos/${RELEASES_REPO}/releases?per_page=30`;
  const LATEST_WEB_URL = `https://github.com/${RELEASES_REPO}/releases/latest`;
  const RELEASES_WEB_URL = `https://github.com/${RELEASES_REPO}/releases`;

  const FALLBACK_VERSION = '1.6.23';
  const FALLBACK_TAG = `v${FALLBACK_VERSION}`;

  const DEFAULT_RELEASE = {
    tagName: FALLBACK_TAG,
    version: FALLBACK_VERSION,
    htmlUrl: `https://github.com/${RELEASES_REPO}/releases/tag/${FALLBACK_TAG}`,
    publishedAt: null,
    tvAsset: {
      name: `yahia-tv-tv-${FALLBACK_TAG}.apk`,
      url: `https://github.com/${RELEASES_REPO}/releases/download/${FALLBACK_TAG}/yahia-tv-tv-${FALLBACK_TAG}.apk`,
      sizeBytes: 0,
    },
    mobileAsset: {
      name: `yahia-tv-mobile-${FALLBACK_TAG}.apk`,
      url: `https://github.com/${RELEASES_REPO}/releases/download/${FALLBACK_TAG}/yahia-tv-mobile-${FALLBACK_TAG}.apk`,
      sizeBytes: 0,
    },
    checksumAsset: {
      name: 'SHA256SUMS.txt',
      url: `https://github.com/${RELEASES_REPO}/releases/download/${FALLBACK_TAG}/SHA256SUMS.txt`,
      sizeBytes: 0,
    },
    source: 'fallback',
  };

  function extractCleanVersion(raw) {
    if (!raw) return '';
    const match = String(raw).trim().match(/(\d+(?:\.\d+){1,3})/);
    return match ? match[1] : '';
  }

  function versionFromAssetName(name) {
    if (!name) return '';
    const match = String(name).trim().match(/(?:^|[-_])v?(\d+(?:\.\d+){1,3})(?=[-_.]|$)/);
    return match ? match[1] : '';
  }

  function compareVersions(a, b) {
    const pa = extractCleanVersion(a).split('.').filter(Boolean).map((n) => parseInt(n, 10) || 0);
    const pb = extractCleanVersion(b).split('.').filter(Boolean).map((n) => parseInt(n, 10) || 0);
    const maxLen = Math.max(pa.length, pb.length);
    for (let i = 0; i < maxLen; i += 1) {
      const va = pa[i] || 0;
      const vb = pb[i] || 0;
      if (va !== vb) return va - vb;
    }
    return 0;
  }

  function formatSizeMb(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return '';
    return `${(n / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
  }

  /**
   * Mirrors UpdateChecker.findMatchingAsset() in app Android code:
   * checks "-mobile" / "mobile" BEFORE "-tv" because "yahia-tv-mobile-..." contains "-tv".
   */
  function findMatchingAsset(assets, deviceTarget, targetVersion) {
    if (!Array.isArray(assets) || assets.length === 0) return null;
    const normalizedTarget = String(deviceTarget || '').toLowerCase();
    const apkAssets = assets.filter((a) => {
      const name = String(a && a.name ? a.name : '').toLowerCase();
      const url = String(a && (a.browser_download_url || a.url) ? (a.browser_download_url || a.url) : '');
      return name.endsWith('.apk') && url.length > 0;
    });
    if (apkAssets.length === 0) return null;

    const variantMatches = apkAssets.filter((a) => {
      const name = String(a.name).toLowerCase();
      if (normalizedTarget === 'mobile') {
        return name.includes('-mobile') || name.includes('mobile');
      }
      return (name.includes('-tv') || name.includes('android-tv') || name.includes('_tv')) &&
        !name.includes('mobile');
    });
    if (variantMatches.length === 0) return null;

    if (targetVersion) {
      const exact = variantMatches.find((a) => {
        const av = versionFromAssetName(a.name);
        return av && compareVersions(av, targetVersion) === 0;
      });
      if (exact) return normalizeAsset(exact);
    }

    variantMatches.sort((a, b) => compareVersions(versionFromAssetName(b.name), versionFromAssetName(a.name)));
    return normalizeAsset(variantMatches[0]);
  }

  function normalizeAsset(raw) {
    if (!raw) return null;
    return {
      name: String(raw.name || ''),
      url: String(raw.browser_download_url || raw.url || ''),
      sizeBytes: Number(raw.size || raw.sizeBytes || 0) || 0,
    };
  }

  function parseReleasePayload(rel) {
    if (!rel || typeof rel !== 'object') return null;
    if (rel.draft || rel.prerelease) return null;
    const tagName = String(rel.tag_name || '').trim();
    const version = extractCleanVersion(tagName);
    if (!version) return null;
    const assets = Array.isArray(rel.assets) ? rel.assets : [];
    const tvAsset = findMatchingAsset(assets, 'tv', version);
    const mobileAsset = findMatchingAsset(assets, 'mobile', version);
    if (!tvAsset && !mobileAsset) return null;

    const checksumRaw = assets.find((a) => String(a && a.name || '').toLowerCase() === 'sha256sums.txt');
    return {
      tagName,
      version,
      htmlUrl: String(rel.html_url || `https://github.com/${RELEASES_REPO}/releases/tag/${tagName}`),
      publishedAt: rel.published_at || null,
      tvAsset: tvAsset || DEFAULT_RELEASE.tvAsset,
      mobileAsset: mobileAsset || DEFAULT_RELEASE.mobileAsset,
      checksumAsset: normalizeAsset(checksumRaw) || {
        name: 'SHA256SUMS.txt',
        url: `https://github.com/${RELEASES_REPO}/releases/download/${tagName}/SHA256SUMS.txt`,
        sizeBytes: 0,
      },
      source: 'github-api',
    };
  }

  async function fetchLatestRelease(fetchImpl) {
    const doFetch = fetchImpl || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    if (!doFetch) return DEFAULT_RELEASE;

    try {
      const latestRes = await doFetch(LATEST_API_URL, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (latestRes && latestRes.ok) {
        const json = await latestRes.json();
        const parsed = parseReleasePayload(json);
        if (parsed) return parsed;
      }
    } catch (_) {
      // Fallback below
    }

    try {
      const listRes = await doFetch(RELEASES_LIST_URL, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (listRes && listRes.ok) {
        const list = await listRes.json();
        if (Array.isArray(list)) {
          const parsedCandidates = list
            .map(parseReleasePayload)
            .filter(Boolean)
            .sort((a, b) => compareVersions(b.version, a.version));
          if (parsedCandidates.length > 0) return parsedCandidates[0];
        }
      }
    } catch (_) {
      // Return static verified fallback connected to Yahia-TV-Releases
    }

    return DEFAULT_RELEASE;
  }

  async function hydrateReleaseLinks() {
    if (typeof document === 'undefined') return null;
    const tvBtn = document.getElementById('download-tv-btn');
    const mobileBtn = document.getElementById('download-mobile-btn');
    const tvMeta = document.getElementById('tv-apk-meta');
    const mobileMeta = document.getElementById('mobile-apk-meta');
    const versionBadge = document.getElementById('live-version-badge');
    const checksumLink = document.getElementById('sha256-link');
    const allReleasesLink = document.getElementById('all-releases-link');

    const release = await fetchLatestRelease();
    if (!release) return null;

    if (tvBtn && release.tvAsset && release.tvAsset.url) {
      tvBtn.href = release.tvAsset.url;
      tvBtn.setAttribute('download', release.tvAsset.name || '');
    }
    if (mobileBtn && release.mobileAsset && release.mobileAsset.url) {
      mobileBtn.href = release.mobileAsset.url;
      mobileBtn.setAttribute('download', release.mobileAsset.name || '');
    }
    if (tvMeta) {
      const sizeTxt = formatSizeMb(release.tvAsset.sizeBytes);
      tvMeta.textContent = sizeTxt
        ? `${release.tagName} • ${release.tvAsset.name} (${sizeTxt})`
        : `${release.tagName} • ${release.tvAsset.name}`;
    }
    if (mobileMeta) {
      const sizeTxt = formatSizeMb(release.mobileAsset.sizeBytes);
      mobileMeta.textContent = sizeTxt
        ? `${release.tagName} • ${release.mobileAsset.name} (${sizeTxt})`
        : `${release.tagName} • ${release.mobileAsset.name}`;
    }
    if (versionBadge) {
      versionBadge.textContent = `Dernière version ${release.tagName} • APK Officiel`;
    }
    if (checksumLink && release.checksumAsset && release.checksumAsset.url) {
      checksumLink.href = release.checksumAsset.url;
    }
    if (allReleasesLink) {
      allReleasesLink.href = release.htmlUrl || RELEASES_WEB_URL;
    }
    return release;
  }

  function initDownloaderCopyHandlers() {
    if (typeof document === 'undefined') return;
    const buttons = document.querySelectorAll('[data-copy-downloader]');
    buttons.forEach((btn) => {
      if (btn.dataset.copyBound === 'true') return;
      btn.dataset.copyBound = 'true';
      btn.addEventListener('click', async () => {
        const code = btn.getAttribute('data-copy-downloader') || '9622344';
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(code);
          }
        } catch (_) {
          // Clipboard permission may be restricted on some TV browsers
        }
        const label = btn.querySelector('.copy-feedback-label');
        if (label) {
          const original = label.dataset.originalText || label.textContent;
          label.dataset.originalText = original;
          label.textContent = `Copié : ${code}`;
          setTimeout(() => {
            label.textContent = original;
          }, 1800);
        }
      });
    });
  }

  return {
    RELEASES_REPO,
    LATEST_API_URL,
    RELEASES_LIST_URL,
    LATEST_WEB_URL,
    RELEASES_WEB_URL,
    DEFAULT_RELEASE,
    extractCleanVersion,
    versionFromAssetName,
    compareVersions,
    formatSizeMb,
    findMatchingAsset,
    parseReleasePayload,
    fetchLatestRelease,
    hydrateReleaseLinks,
    initDownloaderCopyHandlers,
  };
});
