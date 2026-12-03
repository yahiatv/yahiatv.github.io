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

  const BRIDGE_MANIFEST_URL =
    'https://yahia-tv-miaw-bridge.dili-express-notifications-dispatcher.workers.dev/manifest.json';
  const BRIDGE_MANIFEST_URLS = [
    BRIDGE_MANIFEST_URL,
    'https://raw.githubusercontent.com/Anisghd-lab/Yahia-TV-Releases/main/config/bridge-manifest.json',
    'https://cdn.jsdelivr.net/gh/Anisghd-lab/Yahia-TV-Releases@main/config/bridge-manifest.json',
  ];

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
    france24: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/France24.png/512px-France24.png',
    tv5monde: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/TV5Monde_2021.svg/512px-TV5Monde_2021.svg.png',
    euronews: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/Euronews._2016_alternative_logo.svg/512px-Euronews._2016_alternative_logo.svg.png',
  };

  // Exact StreamingPlatform entries from StreamingPlatform.kt
  const STREAMING_PLATFORMS = [
    {
      id: 'all',
      name: 'Tous les contenus',
      logoUrl: null,
      primaryColor: '#FF2442',
      darkAtmosphere: '#4D0914',
      query: '',
    },
    {
      id: 'netflix',
      name: 'Netflix',
      logoUrl: 'https://image.tmdb.org/t/p/w500/wwemzKWzjKYJFfCeiB57q3r4Bcm.png',
      primaryColor: '#E50914',
      darkAtmosphere: '#5A0810',
      query: 'thriller',
    },
    {
      id: 'prime-video',
      name: 'Prime Video',
      logoUrl: 'https://image.tmdb.org/t/p/w500/w7HfLNm9CWwRmAMU58udl2L7We7.png',
      primaryColor: '#00A8E1',
      darkAtmosphere: '#003859',
      query: 'action',
    },
    {
      id: 'disney-plus',
      name: 'Disney+',
      logoUrl: 'https://image.tmdb.org/t/p/w500/1edZOYAfoyZyZ3rklNSiUpXX30Q.png',
      primaryColor: '#113CCF',
      darkAtmosphere: '#0B2475',
      query: 'animation',
    },
    {
      id: 'apple-tv',
      name: 'Apple TV+',
      logoUrl: 'https://image.tmdb.org/t/p/w500/bngHRFi794mnMq34gfVcm9nDxN1.png',
      primaryColor: '#D1D5DB',
      darkAtmosphere: '#2A3447',
      query: 'sci-fi',
    },
    {
      id: 'max',
      name: 'HBO Max',
      logoUrl: 'https://image.tmdb.org/t/p/w500/tuomPhY2UtuPTqqFnKMVHvSb724.png',
      primaryColor: '#7A24FF',
      darkAtmosphere: '#1D1473',
      query: 'drama',
    },
    {
      id: 'canal-plus',
      name: 'Canal+',
      logoUrl: 'https://image.tmdb.org/t/p/w500/9aotxauvc9685tq9pTcRJszuT06.png',
      primaryColor: '#E2B857',
      darkAtmosphere: '#543C08',
      query: 'cinema',
    },
    {
      id: 'paramount-plus',
      name: 'Paramount+',
      logoUrl: 'https://image.tmdb.org/t/p/w500/fi83B1oztoS47xxcemFdPMhIzK.png',
      primaryColor: '#0064FF',
      darkAtmosphere: '#023685',
      query: 'adventure',
    },
    {
      id: 'crunchyroll',
      name: 'Crunchyroll',
      logoUrl: 'https://image.tmdb.org/t/p/w500/qqyXcZlJQKlRmAD1TCKV7mGLQlt.png',
      primaryColor: '#F47521',
      darkAtmosphere: '#692900',
      query: 'anime',
    },
    {
      id: 'tf1-plus',
      name: 'TF1+',
      logoUrl: 'https://image.tmdb.org/t/p/w500/fqsd09CrijoGu6qfoNIdgUQmVGO.png',
      primaryColor: '#004F9F',
      darkAtmosphere: '#032D6E',
      query: 'comedy',
    },
    {
      id: 'france-tv',
      name: 'france.tv',
      logoUrl: 'https://image.tmdb.org/t/p/w500/b1cFa5FcHHnpejKiPybXSPcqKjT.png',
      primaryColor: '#FF2B34',
      darkAtmosphere: '#5C0812',
      query: 'documentary',
    },
  ];

  const LIVE_CATEGORIES = [
    'Toutes',
    'France',
    'Info',
    'Sport',
    'Cinéma & Séries',
    'Divertissement',
    'Jeunesse',
    'Documentaires',
    'Musique',
    'Arabe',
  ];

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
    if (
      cleanExisting.startsWith('https://') &&
      !/default/i.test(cleanExisting) &&
      !cleanExisting.split('?')[0].toLowerCase().endsWith('.svg')
    ) {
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

  function classifyChannelCategory(groupTitle, label, isFrench, isArabic) {
    const g = `${groupTitle || ''} ${label || ''}`.toLowerCase();
    if (/sport|foot|bein|equipe|rmc sport|euro/.test(g)) return 'Sport';
    if (/news|info|bfm|cnews|lci|franceinfo|france 24|euronews|al jazeera|alarabiya/.test(g)) return 'Info';
    if (/kid|jeunesse|gulli|cartoon|disney|nickelodeon|boing|spacetoon|tiji/.test(g)) return 'Jeunesse';
    if (/movie|film|cinema|serie|action|classic|paramount/.test(g)) return 'Cinéma & Séries';
    if (/doc|science|histoire|planete|arte|nasa|national/.test(g)) return 'Documentaires';
    if (/music|musique|mtv|nrj|trace|cstar|m6 music|mezzo/.test(g)) return 'Musique';
    if (isArabic && !isFrench) return 'Arabe';
    if (isFrench) return 'France';
    return 'Divertissement';
  }

  function parseM3uPlaylist(text, options = {}) {
    const lines = String(text || '').split(/\r?\n/);
    const entries = [];
    let current = null;
    const defaultFrench = Boolean(options.defaultFrench);
    const defaultArabic = Boolean(options.defaultArabic);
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
        const geoBlocked = /\[geo-blocked\]/i.test(rawTitle);
        const not247 = /\[not 24\/7\]/i.test(rawTitle);
        const resMatch = rawTitle.match(/\((\d{3,4})p\)/i);
        const height = resMatch ? Number(resMatch[1]) : 720;

        current = {
          tvgId,
          tvgLogo,
          groupTitle,
          title,
          geoBlocked,
          not247,
          height,
          isFrench:
            defaultFrench ||
            /france|francophone|\.fr$/i.test(`${groupTitle} ${tvgId}`) ||
            /^(tf1|france [2-5]|m6|arte|bfm|cnews|c8|w9|tmc|tfx|gulli|lci)/i.test(title),
          isArabic: defaultArabic || /arab|alger|maroc|moroc|tunis|egypt/i.test(`${groupTitle} ${tvgId}`),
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
        entries.push({
          ...current,
          url: line,
          providerName,
          category: classifyChannelCategory(
            current.groupTitle,
            current.title,
            current.isFrench,
            current.isArabic
          ),
        });
        current = null;
      }
    }
    return entries;
  }

  function mergeChannels(entriesList) {
    const byKey = new Map();
    const seenUrls = new Set();

    for (const entry of entriesList) {
      if (!entry || !entry.url || seenUrls.has(entry.url)) continue;
      seenUrls.add(entry.url);

      const key = normalizeSlug(entry.title);
      if (!key) continue;

      if (!byKey.has(key)) {
        const logo = resolveChannelLogo(entry.title, entry.tvgLogo, entry.tvgId);
        byKey.set(key, {
          id: `ch_${key}`,
          slug: key,
          label: entry.title,
          logo,
          category: entry.category,
          isFrench: entry.isFrench,
          isArabic: entry.isArabic,
          score: (entry.isFrench ? 100 : 0) + (entry.geoBlocked ? -30 : 20) + (entry.not247 ? -20 : 10) + entry.height / 100,
          streams: [
            {
              url: entry.url,
              label: `${entry.providerName}${entry.height ? ` · ${entry.height}p` : ''}`,
              providerName: entry.providerName,
              height: entry.height,
            },
          ],
        });
      } else {
        const cur = byKey.get(key);
        if (!cur.logo) {
          cur.logo = resolveChannelLogo(entry.title, entry.tvgLogo, entry.tvgId);
        }
        cur.streams.push({
          url: entry.url,
          label: `${entry.providerName}${entry.height ? ` · ${entry.height}p` : ''}`,
          providerName: entry.providerName,
          height: entry.height,
        });
      }
    }

    return Array.from(byKey.values())
      .sort((a, b) => b.score - a.score || a.label.localeCompare(b.label, 'fr'))
      .map((ch, idx) => ({ ...ch, number: idx + 1 }));
  }

  async function fetchSafe(url, responseType, fetchImpl = globalThis.fetch, timeoutMs = 10000) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const res = await fetchImpl(url, controller ? { signal: controller.signal } : undefined);
      if (!res || !res.ok) throw new Error(`HTTP ${res ? res.status : 'ERR'}`);
      return responseType === 'json' ? await res.json() : await res.text();
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function fetchJsonSafe(url, fetchImpl = globalThis.fetch, timeoutMs = 10000) {
    return fetchSafe(url, 'json', fetchImpl, timeoutMs);
  }

  function fetchTextSafe(url, fetchImpl = globalThis.fetch, timeoutMs = 10000) {
    return fetchSafe(url, 'text', fetchImpl, timeoutMs);
  }

  async function fetchBridgeHealth(fetchImpl = globalThis.fetch) {
    let lastError = 'offline';
    for (const url of BRIDGE_MANIFEST_URLS) {
      try {
        const manifest = await fetchJsonSafe(url, fetchImpl, 8000);
        return {
          ok: true,
          sourceUrl: url,
          updatedAt: manifest.updatedAt || null,
          vodBase: manifest.vod && manifest.vod.primaryBaseUrl,
          liveBase: manifest.liveTv && manifest.liveTv.siteBaseUrl,
          channelCount: manifest.probeHealth && manifest.probeHealth.channelCount,
        };
      } catch (err) {
        lastError = err && err.message ? err.message : 'offline';
      }
    }
    return { ok: false, error: lastError };
  }

  async function fetchLiveChannels(fetchImpl = globalThis.fetch, options = {}) {
    const httpsOnly = options.httpsOnly !== false;
    const results = await Promise.allSettled([
      fetchTextSafe(PLAYLIST_URLS.iptvFra, fetchImpl, 9000).then((t) =>
        parseM3uPlaylist(t, { defaultFrench: true, providerName: 'IPTV-org FR', httpsOnly })
      ),
      fetchTextSafe(PLAYLIST_URLS.freeTv, fetchImpl, 9000).then((t) =>
        parseM3uPlaylist(t, { providerName: 'Free-TV HD', httpsOnly })
      ),
      fetchTextSafe(PLAYLIST_URLS.iptvAra, fetchImpl, 9000).then((t) =>
        parseM3uPlaylist(t, { defaultArabic: true, providerName: 'IPTV-org AR', httpsOnly })
      ),
    ]);

    const combined = [];
    for (const r of results) {
      if (r.status === 'fulfilled' && Array.isArray(r.value)) {
        combined.push(...r.value);
      }
    }
    return mergeChannels(combined).slice(0, 220);
  }

  async function fetchArchiveMovies(query = 'mediatype:movies AND collection:feature_films AND format:MPEG4', rows = 24, fetchImpl = globalThis.fetch) {
    const searchUrl =
      'https://archive.org/advancedsearch.php?q=' +
      encodeURIComponent(query) +
      '&fl[]=identifier,title,downloads,year,description&sort[]=downloads+desc&rows=' +
      rows +
      '&output=json';
    const data = await fetchJsonSafe(searchUrl, fetchImpl, 10000);
    const docs = (data && data.response && data.response.docs) || [];
    return docs
      .filter((d) => d && d.identifier)
      .map((d) => {
        const id = d.identifier;
        const poster = `https://archive.org/services/img/${encodeURIComponent(id)}`;
        return {
          id: `archive-${id}`,
          rawId: id,
          source: 'archive',
          kind: 'movie',
          title: d.title || id,
          year: d.year ? String(d.year).slice(0, 4) : '',
          overview: Array.isArray(d.description) ? d.description.join(' ') : d.description || 'Film complet en streaming direct MP4.',
          poster,
          backdrop: poster,
          subtitleBadge: [d.year ? String(d.year).slice(0, 4) : null, 'Archive MP4', 'HD'].filter(Boolean).join(' · '),
        };
      });
  }

  async function fetchArchiveDetailAndStreams(identifier, fetchImpl = globalThis.fetch) {
    const cleanId = String(identifier || '').replace(/^archive-/, '');
    const meta = await fetchJsonSafe(`https://archive.org/metadata/${encodeURIComponent(cleanId)}`, fetchImpl, 10000);
    const md = (meta && meta.metadata) || {};
    const files = Array.isArray(meta && meta.files) ? meta.files : [];
    const server = (meta && (meta.d1 || meta.server)) ? (meta.d1 || meta.server) : 'archive.org';
    const dir = meta && meta.dir ? meta.dir : `/download/${cleanId}`;

    const mp4Files = files
      .filter((f) => f && f.name && /\.(mp4|m3u8)$/i.test(f.name) && !/\.ia\.mp4$/i.test(f.name))
      .sort((a, b) => Number(b.size || 0) - Number(a.size || 0));
    const fallbackMp4s = mp4Files.length
      ? mp4Files
      : files.filter((f) => f && f.name && /\.mp4$/i.test(f.name));

    const streams = fallbackMp4s.slice(0, 4).map((f, idx) => {
      const encodedFile = f.name.split('/').map(encodeURIComponent).join('/');
      const directUrl = idx === 0 || !server
        ? `https://archive.org/download/${encodeURIComponent(cleanId)}/${encodedFile}`
        : `https://${server}${dir}/${encodedFile}`;
      const sizeMb = f.size ? `${Math.round(Number(f.size) / (1024 * 1024))} Mo` : '';
      return {
        url: directUrl,
        label: `Direct MP4${f.height ? ` ${f.height}p` : ` #${idx + 1}`}${sizeMb ? ` (${sizeMb})` : ''}`,
        type: f.name.toLowerCase().endsWith('.m3u8') ? 'hls' : 'mp4',
      };
    });

    const title = Array.isArray(md.title) ? md.title[0] : md.title || cleanId;
    const overviewRaw = Array.isArray(md.description) ? md.description[0] : md.description || '';
    const overview = String(overviewRaw).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const year = Array.isArray(md.year) ? md.year[0] : md.year || '';
    const poster = `https://archive.org/services/img/${encodeURIComponent(cleanId)}`;

    return {
      id: `archive-${cleanId}`,
      source: 'archive',
      kind: 'movie',
      title,
      year: year ? String(year).slice(0, 4) : '',
      overview: overview || 'Film complet disponible en lecture directe sur navigateur Smart TV.',
      poster,
      backdrop: poster,
      genres: ['Cinéma', 'VOD Direct'],
      streams,
      serverHint: server + dir,
    };
  }

  async function fetchNasaDocs(query = 'earth', fetchImpl = globalThis.fetch) {
    const url = `https://images-api.nasa.gov/search?q=${encodeURIComponent(query)}&media_type=video`;
    const data = await fetchJsonSafe(url, fetchImpl, 10000);
    const items = (data && data.collection && data.collection.items) || [];
    return items
      .slice(0, 20)
      .map((entry) => {
        const d = (entry.data && entry.data[0]) || {};
        const links = Array.isArray(entry.links) ? entry.links : [];
        const preview = links.find((l) => l && l.rel === 'preview');
        const nasaId = d.nasa_id;
        if (!nasaId) return null;
        return {
          id: `nasa-${nasaId}`,
          rawId: nasaId,
          source: 'nasa',
          kind: 'doc',
          title: d.title || nasaId,
          year: d.date_created ? String(d.date_created).slice(0, 4) : '',
          overview: d.description || 'Documentaire spatial NASA en haute définition.',
          poster: (preview && preview.href) || '',
          backdrop: (preview && preview.href) || '',
          subtitleBadge: [d.date_created ? String(d.date_created).slice(0, 4) : null, 'NASA 4K'].filter(Boolean).join(' · '),
        };
      })
      .filter(Boolean);
  }

  async function fetchNasaDetailAndStreams(nasaId, fetchImpl = globalThis.fetch) {
    const cleanId = String(nasaId || '').replace(/^nasa-/, '');
    const [searchData, assetData] = await Promise.all([
      fetchJsonSafe(`https://images-api.nasa.gov/search?nasa_id=${encodeURIComponent(cleanId)}`, fetchImpl, 9000),
      fetchJsonSafe(`https://images-api.nasa.gov/asset/${encodeURIComponent(cleanId)}`, fetchImpl, 9000),
    ]);
    const item = searchData && searchData.collection && searchData.collection.items && searchData.collection.items[0];
    const d = (item && item.data && item.data[0]) || {};
    const preview = (item && item.links && item.links.find((l) => l && l.rel === 'preview')) || null;
    const assetItems = (assetData && assetData.collection && assetData.collection.items) || [];
    const mp4Links = assetItems
      .map((a) => a && a.href)
      .filter((href) => typeof href === 'string' && /\.mp4$/i.test(href))
      .map((href) => href.replace(/^http:\/\//, 'https://'));

    const ordered = [
      ...mp4Links.filter((u) => /~orig\.mp4$/i.test(u)).map((url) => ({ url, label: 'Original HD/4K MP4', type: 'mp4' })),
      ...mp4Links.filter((u) => /~large\.mp4$/i.test(u)).map((url) => ({ url, label: 'Large 1080p MP4', type: 'mp4' })),
      ...mp4Links.filter((u) => /~medium\.mp4$/i.test(u)).map((url) => ({ url, label: 'Medium 720p MP4', type: 'mp4' })),
      ...mp4Links.filter((u) => !/~(orig|large|medium)\.mp4$/i.test(u)).map((url, i) => ({ url, label: `MP4 #${i + 1}`, type: 'mp4' })),
    ];

    return {
      id: `nasa-${cleanId}`,
      source: 'nasa',
      kind: 'doc',
      title: d.title || cleanId,
      year: d.date_created ? String(d.date_created).slice(0, 4) : '',
      overview: d.description || 'Documentaire vidéo NASA.',
      poster: (preview && preview.href) || '',
      backdrop: (preview && preview.href) || '',
      genres: ['Documentaire', 'Science & Espace'],
      streams: ordered.slice(0, 4),
    };
  }

  async function fetchTvMazeShows(query = '', fetchImpl = globalThis.fetch) {
    if (query) {
      const arr = await fetchJsonSafe(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`, fetchImpl, 9000);
      return (Array.isArray(arr) ? arr : [])
        .map((row) => row && row.show)
        .filter((s) => s && s.id)
        .map(mapTvMazeShow);
    }
    const shows = await fetchJsonSafe('https://api.tvmaze.com/shows?page=0', fetchImpl, 9000);
    return (Array.isArray(shows) ? shows : []).slice(0, 24).map(mapTvMazeShow);
  }

  function mapTvMazeShow(s) {
    const rating = s.rating && s.rating.average ? `${s.rating.average}/10` : null;
    const year = s.premiered ? String(s.premiered).slice(0, 4) : '';
    const summary = String(s.summary || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const imgMed = s.image && (s.image.medium || s.image.original) ? (s.image.medium || s.image.original).replace(/^http:\/\//, 'https://') : '';
    const imgBig = s.image && (s.image.original || s.image.medium) ? (s.image.original || s.image.medium).replace(/^http:\/\//, 'https://') : imgMed;
    return {
      id: `tvmaze-${s.id}`,
      rawId: s.id,
      source: 'tvmaze',
      kind: 'series',
      title: s.name || `Série #${s.id}`,
      year,
      overview: summary || 'Série référencée sur TVMaze.',
      poster: imgMed,
      backdrop: imgBig,
      genres: Array.isArray(s.genres) ? s.genres : [],
      rating,
      subtitleBadge: [year, rating ? `★ ${rating}` : null, s.genres && s.genres[0]].filter(Boolean).join(' · '),
    };
  }

  async function fetchTvMazeDetail(showId, fetchImpl = globalThis.fetch) {
    const cleanId = String(showId || '').replace(/^tvmaze-/, '');
    const [show, episodes] = await Promise.all([
      fetchJsonSafe(`https://api.tvmaze.com/shows/${encodeURIComponent(cleanId)}`, fetchImpl, 9000),
      fetchJsonSafe(`https://api.tvmaze.com/shows/${encodeURIComponent(cleanId)}/episodes`, fetchImpl, 9000),
    ]);
    const mapped = mapTvMazeShow(show);
    const epList = (Array.isArray(episodes) ? episodes : []).slice(0, 36).map((ep) => ({
      season: ep.season || 1,
      number: ep.number || 1,
      name: ep.name || `Épisode ${ep.number || 1}`,
      summary: String(ep.summary || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
      runtime: ep.runtime || 45,
      airdate: ep.airdate || '',
    }));

    // Attempt matching Archive.org public streams by title when available (no fake URLs)
    let matchedStreams = [];
    try {
      const arcMatches = await fetchArchiveMovies(`title:(${mapped.title}) AND mediatype:movies`, 3, fetchImpl);
      if (arcMatches.length > 0) {
        const arcDetail = await fetchArchiveDetailAndStreams(arcMatches[0].rawId, fetchImpl);
        matchedStreams = arcDetail.streams || [];
      }
    } catch (_) {}

    return {
      ...mapped,
      episodes: epList,
      streams: matchedStreams,
    };
  }

  return {
    APP_ID,
    VENDOR,
    APP_VERSION,
    BRIDGE_MANIFEST_URL,
    PLAYLIST_URLS,
    STREAMING_PLATFORMS,
    LIVE_CATEGORIES,
    normalizeSlug,
    resolveChannelLogo,
    classifyChannelCategory,
    parseM3uPlaylist,
    mergeChannels,
    fetchBridgeHealth,
    fetchLiveChannels,
    fetchArchiveMovies,
    fetchArchiveDetailAndStreams,
    fetchNasaDocs,
    fetchNasaDetailAndStreams,
    fetchTvMazeShows,
    fetchTvMazeDetail,
  };
});
