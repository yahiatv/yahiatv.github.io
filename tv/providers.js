(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.YahiaTvProviders = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const APP_ID = 'com.ghdinteractivestudio.yahiatv';
  const VENDOR = 'GHD INTERACTIVE STUDIO';
  const APP_VERSION = '1.6.23';

  const DEFAULT_WEBOS_API_BASE =
    'https://yahia-tv-webos-api.dili-express-notifications-dispatcher.workers.dev';
  const BRIDGE_MANIFEST_URL =
    'https://raw.githubusercontent.com/Anisghd-lab/Yahia-TV-Releases/main/config/bridge-manifest.json';

  const PLAYLIST_URLS = {
    iptvFra: 'https://iptv-org.github.io/iptv/languages/fra.m3u',
    iptvAra: 'https://iptv-org.github.io/iptv/languages/ara.m3u',
    freeTv: 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8',
  };

  // Exact logo resolution map ported from ChannelLogoResolver.kt
  const CHANNEL_LOGOS = {
    tf1: 'https://i.imgur.com/QxHt9NC.png',
    france2: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/53/France_2_2018.svg/500px-France_2_2018.svg.png',
    france3: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/dd/France_3_2018.svg/500px-France_3_2018.svg.png',
    france4: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3b/France_4_2018.svg/500px-France_4_2018.svg.png',
    france5: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/50/France_5_2018.svg/500px-France_5_2018.svg.png',
    m6: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/M6_logo_2020.svg/512px-M6_logo_2020.svg.png',
    arte: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/66/Arte_logo_2017.svg/512px-Arte_logo_2017.svg.png',
    c8: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/Logo_C8_2016.svg/500px-Logo_C8_2016.svg.png',
    w9: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/W9_logo_2018.svg/512px-W9_logo_2018.svg.png',
    tmc: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/TMC_logo_2016.svg/512px-TMC_logo_2016.svg.png',
    tfx: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/TFX_logo_2018.svg/512px-TFX_logo_2018.svg.png',
    lcp: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/LCP_logo_2019.svg/512px-LCP_logo_2019.svg.png',
    bfmtv: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/77/BFMTV_logo_2017.svg/512px-BFMTV_logo_2017.svg.png',
    cnews: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/28/CNEWS_logo_2017.svg/512px-CNEWS_logo_2017.svg.png',
    cstar: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/CSTAR_logo.svg/512px-CSTAR_logo.svg.png',
    gulli: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/98/Gulli_logo_2023.svg/512px-Gulli_logo_2023.svg.png',
    lequipe: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/32/L%27%C3%89quipe_logo.svg/512px-L%27%C3%89quipe_logo.svg.png',
    '6ter': 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/6ter_logo_2018.svg/512px-6ter_logo_2018.svg.png',
    rmcstory: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/RMC_Story_logo_2018.svg/500px-RMC_Story_logo_2018.svg.png',
    rmcdecouverte: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/eb/Logo_RMC_D%C3%A9couverte_2017.svg/500px-Logo_RMC_D%C3%A9couverte_2017.svg.png',
    cherie25: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b3/Ch%C3%A9rie_25_logo_2015.svg/512px-Ch%C3%A9rie_25_logo_2015.svg.png',
    lci: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/LCI_logo_2016.svg/512px-LCI_logo_2016.svg.png',
    franceinfo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/be/Franceinfo_logo_2016.svg/512px-Franceinfo_logo_2016.svg.png',
    canalplus: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Canal%2B_logo_2013.svg/512px-Canal%2B_logo_2013.svg.png',
    beinsports1: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/BeIN_Sports_logo_2017.svg/512px-BeIN_Sports_logo_2017.svg.png',
  };

  // Exact StreamingPlatform entries from StreamingPlatform.kt (order & logos)
  const STREAMING_PLATFORMS = [
    { id: 'all', name: 'Tous les films', logoUrl: null, primaryColor: '#FF2442', darkAtmosphere: '#4D0914' },
    { id: 'netflix', name: 'Netflix', logoUrl: 'https://image.tmdb.org/t/p/w500/wwemzKWzjKYJFfCeiB57q3r4Bcm.png', primaryColor: '#E50914', darkAtmosphere: '#5A0810' },
    { id: 'prime-video', name: 'Prime Video', logoUrl: 'https://image.tmdb.org/t/p/w500/w7HfLNm9CWwRmAMU58udl2L7We7.png', primaryColor: '#00A8E1', darkAtmosphere: '#003859' },
    { id: 'disney-plus', name: 'Disney+', logoUrl: 'https://image.tmdb.org/t/p/w500/1edZOYAfoyZyZ3rklNSiUpXX30Q.png', primaryColor: '#113CCF', darkAtmosphere: '#0B2475' },
    { id: 'apple-tv', name: 'Apple TV+', logoUrl: 'https://image.tmdb.org/t/p/w500/bngHRFi794mnMq34gfVcm9nDxN1.png', primaryColor: '#D1D5DB', darkAtmosphere: '#2A3447' },
    { id: 'max', name: 'HBO Max', logoUrl: 'https://image.tmdb.org/t/p/w500/tuomPhY2UtuPTqqFnKMVHvSb724.png', primaryColor: '#7A24FF', darkAtmosphere: '#1D1473' },
    { id: 'canal-plus', name: 'Canal+', logoUrl: 'https://image.tmdb.org/t/p/w500/9aotxauvc9685tq9pTcRJszuT06.png', primaryColor: '#E2B857', darkAtmosphere: '#543C08' },
    { id: 'paramount-plus', name: 'Paramount+', logoUrl: 'https://image.tmdb.org/t/p/w500/fi83B1oztoS47xxcemFdPMhIzK.png', primaryColor: '#0064FF', darkAtmosphere: '#023685' },
    { id: 'crunchyroll', name: 'Crunchyroll', logoUrl: 'https://image.tmdb.org/t/p/w500/qqyXcZlJQKlRmAD1TCKV7mGLQlt.png', primaryColor: '#F47521', darkAtmosphere: '#692900' },
    { id: 'adn', name: 'ADN', logoUrl: 'https://image.tmdb.org/t/p/w500/lqW5wpRdZQrAPiHv1nZo3j8t4BW.png', primaryColor: '#00B2FE', darkAtmosphere: '#02466E' },
    { id: 'tf1-plus', name: 'TF1+', logoUrl: 'https://image.tmdb.org/t/p/w500/fqsd09CrijoGu6qfoNIdgUQmVGO.png', primaryColor: '#004F9F', darkAtmosphere: '#032D6E' },
    { id: 'france-tv', name: 'france.tv', logoUrl: 'https://image.tmdb.org/t/p/w500/b1cFa5FcHHnpejKiPybXSPcqKjT.png', primaryColor: '#FF2B34', darkAtmosphere: '#5C0812' },
  ];

  // Exact LiveCategoryFilter tabs from LiveTvScreen.kt
  const LIVE_CATEGORIES = [
    'Toutes',
    'France',
    'Sport',
    'Cinéma & Séries',
    'Populaires',
    'Info',
    'Divertissement',
    'Jeunesse',
    'Documentaires',
    'Musique',
  ];

  function getApiBase() {
    try {
      const custom = typeof localStorage !== 'undefined' && localStorage.getItem('yahia_webos_proxy_v1');
      if (custom && custom.startsWith('https://')) return custom.replace(/\/$/, '');
    } catch (_) {}
    return DEFAULT_WEBOS_API_BASE;
  }

  function normalizeSlug(raw) {
    return String(raw || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '')
      .trim();
  }

  function resolveChannelLogo(label, existingLogo, tvgId) {
    const cleanExisting = (existingLogo || '').trim();
    if (cleanExisting.startsWith('https://') && !/default/i.test(cleanExisting)) {
      return cleanExisting;
    }
    const labelKey = normalizeSlug(label).replace('+', 'plus');
    const idKey = normalizeSlug((tvgId || '').split('.')[0]);
    if (CHANNEL_LOGOS[idKey]) return CHANNEL_LOGOS[idKey];
    if (CHANNEL_LOGOS[labelKey]) return CHANNEL_LOGOS[labelKey];
    for (const [k, url] of Object.entries(CHANNEL_LOGOS)) {
      if (labelKey.includes(k) || (idKey && idKey.includes(k))) return url;
    }
    return cleanExisting.startsWith('https://') ? cleanExisting : null;
  }

  function classifyLiveChannel(channel, popularSet) {
    const label = `${channel.label || ''} ${channel.category || ''}`.toLowerCase();
    if (/sport|foot|bein|equipe|rmc sport|euro|golf|auto|moto|dazn/.test(label)) return 'Sport';
    if (/info|news|bfm|cnews|lci|franceinfo|france 24|euronews|cnn|bbc/.test(label)) return 'Info';
    if (/cine|film|serie|action|tcm|polar|ocs|paramount|warn|syfy|13eme|canal\+ cinema/.test(label)) return 'Cinéma & Séries';
    if (/jeunesse|kid|gulli|cartoon|disney|nickelodeon|boing|tiji|piwi|boomerang|teletoon/.test(label)) return 'Jeunesse';
    if (/doc|planete|ushuaia|histoire|national|discovery|animaux|science|arte|chasse/.test(label)) return 'Documentaires';
    if (/musi|mtv|trace|cstar|nrj|mezzo|rfm|mcm|melody/.test(label)) return 'Musique';
    if (channel.france || /^(tf1|tf 1|france|m6|w9|tmc|tfx|c8|lcp|6ter|rmc|cherie|rtl9|ab1)/.test(label)) return 'France';
    if (popularSet && popularSet.has(channel.id)) return 'Populaires';
    return 'Divertissement';
  }

  function parseM3uPlaylist(text, options = {}) {
    const lines = String(text || '').split(/\r?\n/);
    const entries = [];
    let current = null;
    const defaultFrench = Boolean(options.defaultFrench);
    const providerName = options.providerName || 'IPTV';
    const httpsOnly = options.httpsOnly !== false;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      if (line.startsWith('#EXTINF:')) {
        const tvgId = (line.match(/tvg-id="([^"]*)"/i) || [])[1] || '';
        const tvgLogo = (line.match(/tvg-logo="([^"]*)"/i) || [])[1] || '';
        const groupTitle = (line.match(/group-title="([^"]*)"/i) || [])[1] || '';
        const commaIdx = line.lastIndexOf(',');
        const rawTitle = commaIdx !== -1 ? line.slice(commaIdx + 1).trim() : '';
        const title = rawTitle.replace(/\s*(\(\d{3,4}p\)|\[[^\]]+\])/g, '').trim() || rawTitle || 'Chaîne TV';
        current = {
          tvgId,
          tvgLogo,
          groupTitle,
          title,
          isFrench: defaultFrench || /france|\.fr$/i.test(`${groupTitle} ${tvgId}`),
        };
      } else if (line.startsWith('http://') || line.startsWith('https://')) {
        if (!current) continue;
        if (httpsOnly && !line.startsWith('https://')) {
          current = null;
          continue;
        }
        const grpLower = current.groupTitle.toLowerCase();
        if (grpLower.includes('xxx') || grpLower.includes('adult')) {
          current = null;
          continue;
        }
        entries.push({ ...current, url: line, providerName });
        current = null;
      }
    }
    return entries;
  }

  async function fetchSafe(url, responseType, fetchImpl = globalThis.fetch, timeoutMs = 25000) {
    let lastErr;
    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
      try {
        const res = await fetchImpl(url, controller ? { signal: controller.signal } : undefined);
        if (!res || !res.ok) throw new Error(`HTTP ${res ? res.status : 'ERR'}`);
        return responseType === 'json' ? await res.json() : await res.text();
      } catch (err) {
        lastErr = err;
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
    throw lastErr;
  }

  function fetchJsonSafe(url, fetchImpl = globalThis.fetch, timeoutMs = 25000) {
    return fetchSafe(url, 'json', fetchImpl, timeoutMs);
  }

  async function fetchBridgeHealth(fetchImpl = globalThis.fetch) {
    try {
      const data = await fetchJsonSafe(`${getApiBase()}/health`, fetchImpl, 8000);
      return {
        ok: Boolean(data && data.ok),
        vodBase: data?.bridge?.vod?.primaryBaseUrl,
        liveBase: data?.bridge?.liveTv?.siteBaseUrl,
        channelCount: data?.bridge?.probeHealth?.channelCount || 954,
      };
    } catch (_) {
      try {
        const manifest = await fetchJsonSafe(BRIDGE_MANIFEST_URL, fetchImpl, 6000);
        return {
          ok: true,
          vodBase: manifest?.vod?.primaryBaseUrl,
          liveBase: manifest?.liveTv?.siteBaseUrl,
          channelCount: manifest?.probeHealth?.channelCount || 954,
        };
      } catch (err) {
        return { ok: false, error: err?.message || 'offline' };
      }
    }
  }

  async function fetchHomeFeed(fetchImpl = globalThis.fetch) {
    return fetchJsonSafe(`${getApiBase()}/api/home`, fetchImpl, 20000);
  }

  async function fetchCatalogRails(section, fetchImpl = globalThis.fetch) {
    const data = await fetchJsonSafe(`${getApiBase()}/api/catalog?section=${encodeURIComponent(section)}`, fetchImpl, 20000);
    return Array.isArray(data.rails) ? data.rails : [];
  }

  async function fetchPlatformMovies(platformSlug, fetchImpl = globalThis.fetch) {
    if (!platformSlug || platformSlug === 'all') {
      const rails = await fetchCatalogRails('movies', fetchImpl);
      return rails.flatMap((r) => r.items || []);
    }
    const data = await fetchJsonSafe(`${getApiBase()}/api/platform?slug=${encodeURIComponent(platformSlug)}`, fetchImpl, 20000);
    return Array.isArray(data.items) ? data.items : [];
  }

  async function searchCatalog(query, fetchImpl = globalThis.fetch) {
    const data = await fetchJsonSafe(`${getApiBase()}/api/search?q=${encodeURIComponent(query)}`, fetchImpl, 18000);
    return Array.isArray(data.items) ? data.items : [];
  }

  async function fetchMediaDetail(detailsHref, season = 0, fetchImpl = globalThis.fetch) {
    const qs = season > 0 ? `&season=${season}` : '';
    return fetchJsonSafe(`${getApiBase()}/api/detail?href=${encodeURIComponent(detailsHref)}${qs}`, fetchImpl, 20000);
  }

  async function fetchWatchSources(watchHref, fetchImpl = globalThis.fetch) {
    return fetchJsonSafe(`${getApiBase()}/api/watch?href=${encodeURIComponent(watchHref)}`, fetchImpl, 20000);
  }

  async function fetchLiveChannels(fetchImpl = globalThis.fetch) {
    const data = await fetchJsonSafe(`${getApiBase()}/api/live`, fetchImpl, 20000);
    const popularSet = new Set(Array.isArray(data.popularIds) ? data.popularIds : []);
    const guide = data.guide || {};
    const channels = (Array.isArray(data.channels) ? data.channels : []).map((ch, idx) => {
      const normCat = classifyLiveChannel(ch, popularSet);
      const programs = guide[ch.id] || [];
      return {
        id: ch.id,
        number: ch.number || idx + 1,
        label: ch.label,
        logo: resolveChannelLogo(ch.label, ch.logo, ch.id),
        rawCategory: ch.category,
        category: normCat,
        isFrance: Boolean(ch.france),
        isPopular: popularSet.has(ch.id),
        sources: ch.sources || [],
        epgTitle: programs[0]?.title || '',
        streams: (ch.sources || []).map((slug, sIdx) => ({
          slug,
          url: `${getApiBase()}/api/live/play?slug=${encodeURIComponent(slug)}&format=m3u8`,
          label: `Serveur ${sIdx + 1} (${slug})`,
          type: 'hls',
        })),
      };
    });
    return { channels, guide, popularIds: Array.from(popularSet) };
  }

  async function fetchNasaDocs(query = 'earth', fetchImpl = globalThis.fetch) {
    const url = `https://images-api.nasa.gov/search?q=${encodeURIComponent(query)}&media_type=video`;
    const data = await fetchJsonSafe(url, fetchImpl, 10000);
    const items = (data?.collection?.items || []).slice(0, 18).map((entry) => {
      const d = (entry.data && entry.data[0]) || {};
      const preview = (entry.links || []).find((l) => l && l.rel === 'preview');
      if (!d.nasa_id) return null;
      return {
        id: `nasa-${d.nasa_id}`,
        rawId: d.nasa_id,
        source: 'nasa',
        kind: 'doc',
        title: d.title || d.nasa_id,
        year: d.date_created ? String(d.date_created).slice(0, 4) : '',
        overview: d.description || 'Documentaire NASA 4K',
        poster: preview?.href || '',
        backdrop: preview?.href || '',
        subtitleBadge: [d.date_created ? String(d.date_created).slice(0, 4) : null, 'NASA 4K'].filter(Boolean).join(' · '),
      };
    });
    return items.filter(Boolean);
  }

  async function fetchNasaDetailAndStreams(nasaId, fetchImpl = globalThis.fetch) {
    const cleanId = String(nasaId || '').replace(/^nasa-/, '');
    const [searchData, assetData] = await Promise.all([
      fetchJsonSafe(`https://images-api.nasa.gov/search?nasa_id=${encodeURIComponent(cleanId)}`, fetchImpl, 9000),
      fetchJsonSafe(`https://images-api.nasa.gov/asset/${encodeURIComponent(cleanId)}`, fetchImpl, 9000),
    ]);
    const item = searchData?.collection?.items?.[0];
    const d = item?.data?.[0] || {};
    const preview = (item?.links || []).find((l) => l && l.rel === 'preview');
    const mp4Links = (assetData?.collection?.items || [])
      .map((a) => a?.href)
      .filter((h) => typeof h === 'string' && /\.mp4$/i.test(h))
      .map((h) => h.replace(/^http:\/\//, 'https://'));

    const streams = [
      ...mp4Links.filter((u) => /~orig\.mp4$/i.test(u)).map((url) => ({ url, label: 'NASA 4K Original MP4', type: 'mp4' })),
      ...mp4Links.filter((u) => /~large\.mp4$/i.test(u)).map((url) => ({ url, label: 'NASA 1080p MP4', type: 'mp4' })),
      ...mp4Links.filter((u) => /~medium\.mp4$/i.test(u)).map((url) => ({ url, label: 'NASA 720p MP4', type: 'mp4' })),
    ];

    return {
      id: `nasa-${cleanId}`,
      source: 'nasa',
      kind: 'doc',
      title: d.title || cleanId,
      year: d.date_created ? String(d.date_created).slice(0, 4) : '',
      overview: d.description || 'Documentaire NASA.',
      poster: preview?.href || '',
      backdrop: preview?.href || '',
      genres: ['Documentaire', 'Science & Espace'],
      streams: streams.length ? streams : mp4Links.slice(0, 2).map((url, i) => ({ url, label: `MP4 #${i + 1}`, type: 'mp4' })),
    };
  }

  return {
    APP_ID,
    VENDOR,
    APP_VERSION,
    DEFAULT_WEBOS_API_BASE,
    BRIDGE_MANIFEST_URL,
    PLAYLIST_URLS,
    STREAMING_PLATFORMS,
    LIVE_CATEGORIES,
    getApiBase,
    normalizeSlug,
    resolveChannelLogo,
    classifyLiveChannel,
    parseM3uPlaylist,
    fetchBridgeHealth,
    fetchHomeFeed,
    fetchCatalogRails,
    fetchPlatformMovies,
    searchCatalog,
    fetchMediaDetail,
    fetchWatchSources,
    fetchLiveChannels,
    fetchNasaDocs,
    fetchNasaDetailAndStreams,
  };
});
