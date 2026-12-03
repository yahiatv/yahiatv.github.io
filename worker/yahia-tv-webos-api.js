/**
 * Yahia TV — Dedicated Edge API & HLS Stream Bridge for LG webOS Web App
 * Reads active endpoint discovery from Yahia TV's Cloudflare Bridge manifest,
 * parses Next.js RSC catalogs, VOD players, 954 Live TV channels, EPG guide,
 * and rewrites HLS manifests/segments with CORS headers for Smart TV browsers.
 */

const BRIDGE_MANIFEST_URL =
  'https://raw.githubusercontent.com/Anisghd-lab/Yahia-TV-Releases/main/config/bridge-manifest.json';
const FALLBACK_VOD = ['https://miaw.tv', 'https://miaw.ltd'];
const FALLBACK_LIVE = ['https://miaw.ltd', 'https://miaw.tv'];
const FALLBACK_PLAYER = 'https://northlive.lol';
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36';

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

export default {
  async fetch(request, _env, ctx) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    try {
      if (path === '/' || path === '/health') {
        const bridge = await loadBridgeConfig();
        return jsonRes({ ok: true, service: 'yahia-tv-webos-api', bridge }, 200, 60);
      }

      if (path === '/api/stream') {
        return handleStreamProxy(request, url);
      }

      if (path === '/api/live/play') {
        const slug = url.searchParams.get('slug') || '';
        if (!slug) return jsonRes({ error: 'Missing slug' }, 400, 0);
        const bridge = await loadBridgeConfig();
        const asM3u8 = url.searchParams.get('format') === 'm3u8';
        const resolved = await resolveLivePlay(slug, bridge, url.origin, asM3u8);
        if (asM3u8 && resolved.ok && resolved.m3u8Body) {
          return new Response(resolved.m3u8Body, {
            status: 200,
            headers: corsHeaders({
              'content-type': 'application/vnd.apple.mpegurl',
              'cache-control': 'no-store',
            }),
          });
        }
        return jsonRes(resolved, resolved.ok ? 200 : 502, 0);
      }

      const cache = caches.default;
      const cacheKey = new Request(url.toString(), { method: 'GET' });
      const forceRefresh = url.searchParams.get('refresh') === '1';
      if (!forceRefresh) {
        const hit = await cache.match(cacheKey);
        if (hit) return hit;
      }

      const bridge = await loadBridgeConfig();
      let resp;

      if (path === '/api/home') {
        const data = await loadHomeFeed(bridge);
        resp = jsonRes(data, 200, 900);
      } else if (path === '/api/catalog') {
        const section = url.searchParams.get('section') || 'movies';
        const data = await loadCatalog(section, bridge);
        resp = jsonRes(data, 200, 900);
      } else if (path === '/api/platform') {
        const slug = url.searchParams.get('slug') || 'netflix';
        const data = await loadPlatform(slug, bridge);
        resp = jsonRes(data, 200, 900);
      } else if (path === '/api/search') {
        const q = (url.searchParams.get('q') || '').trim();
        const data = q.length >= 2 ? await loadSearch(q, bridge) : { items: [] };
        resp = jsonRes(data, 200, 300);
      } else if (path === '/api/detail') {
        const href = url.searchParams.get('href') || '';
        const season = Number(url.searchParams.get('season') || 0);
        if (!href) return jsonRes({ error: 'Missing href' }, 400, 0);
        const data = await loadDetail(href, season, bridge);
        resp = jsonRes(data, 200, 1200);
      } else if (path === '/api/watch') {
        const href = url.searchParams.get('href') || '';
        if (!href) return jsonRes({ error: 'Missing href' }, 400, 0);
        const data = await loadWatchSources(href, bridge, url.origin);
        resp = jsonRes(data, 200, 120);
      } else if (path === '/api/live') {
        const data = await loadLiveTv(bridge);
        resp = jsonRes(data, 200, 900);
      } else {
        return jsonRes({ error: 'Not found' }, 404, 0);
      }

      if (resp.status === 200 && !forceRefresh) {
        ctx.waitUntil(cache.put(cacheKey, resp.clone()));
      }
      return resp;
    } catch (err) {
      return jsonRes(
        { ok: false, error: err && err.message ? err.message : String(err) },
        502,
        0
      );
    }
  },
};

function corsHeaders(extra = {}) {
  return {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET, HEAD, OPTIONS',
    'access-control-allow-headers': 'Origin, Range, Content-Type, Accept',
    'access-control-expose-headers': 'Content-Length, Content-Range, Content-Type',
    ...extra,
  };
}

function jsonRes(payload, status = 200, maxAgeSec = 60) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: corsHeaders({
      'content-type': 'application/json; charset=utf-8',
      'cache-control': maxAgeSec > 0 ? `public, max-age=${maxAgeSec}, stale-while-revalidate=3600` : 'no-store',
    }),
  });
}

async function fetchWithTimeout(url, init = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

async function loadBridgeConfig() {
  const cache = caches.default;
  const cacheReq = new Request(BRIDGE_MANIFEST_URL, { method: 'GET' });
  try {
    const cached = await cache.match(cacheReq);
    if (cached) return await cached.json();
    const res = await fetchWithTimeout(BRIDGE_MANIFEST_URL, { headers: { 'user-agent': UA } }, 4000);
    if (res.ok) {
      const data = await res.json();
      await cache.put(
        cacheReq,
        new Response(JSON.stringify(data), {
          headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=300' },
        })
      );
      return data;
    }
  } catch (_) {}
  return {
    vod: { primaryBaseUrl: FALLBACK_VOD[0], fallbackBaseUrls: FALLBACK_VOD.slice(1) },
    liveTv: {
      siteBaseUrl: FALLBACK_LIVE[0],
      fallbackSiteUrls: FALLBACK_LIVE.slice(1),
      catalogPath: '/tv',
      guidePath: '/api/tv/guide',
      framePath: '/api/tv/frame',
      playerBaseUrl: FALLBACK_PLAYER,
      playUrlRoute: 'play_url',
      streamAuthRoute: 'stream_auth',
      proxyHeaders: { sendOriginOnGet: false, sendSecFetchSameOrigin: true },
    },
  };
}

async function fetchVodWithFallback(path, bridge, validator) {
  const bases = [
    bridge?.vod?.primaryBaseUrl,
    ...(bridge?.vod?.fallbackBaseUrls || []),
    ...FALLBACK_VOD,
  ]
    .map((b) => String(b || '').replace(/\/$/, ''))
    .filter((b, i, a) => b.startsWith('https://') && a.indexOf(b) === i);

  const normalized = path.startsWith('/') ? path : `/${path}`;
  let lastErr = null;
  for (const base of bases) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetchWithTimeout(`${base}${normalized}`, {
          headers: {
            'user-agent': UA,
            accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
            'accept-language': 'fr-FR,fr;q=0.9,en-US;q=0.6',
          },
        }, 8000);
        if (!res.ok) {
          lastErr = new Error(`HTTP ${res.status} on ${base}${normalized}`);
          break;
        }
        const text = await res.text();
        if (!validator || validator(text)) {
          return { base, text };
        }
      } catch (e) {
        lastErr = e;
      }
    }
  }
  throw lastErr || new Error(`Ressource VOD indisponible pour ${normalized}`);
}

/* -------------------- RSC & HTML Parsing (ported from YahiaRscParser.kt) -------------------- */

function extractRscStream(html) {
  const prefix = 'self.__next_f.push([1,';
  let cursor = 0;
  let out = '';
  while (cursor < html.length) {
    const idx = html.indexOf(prefix, cursor);
    if (idx === -1) break;
    const qStart = idx + prefix.length;
    if (html[qStart] !== '"') {
      cursor = qStart + 1;
      continue;
    }
    const qEnd = findJsonStringEnd(html, qStart);
    if (qEnd === -1) break;
    const literal = html.slice(qStart, qEnd + 1);
    try {
      out += JSON.parse(literal);
    } catch (_) {
      out += html
        .slice(qStart + 1, qEnd)
        .replace(/\\"/g, '"')
        .replace(/\\\\/g, '\\')
        .replace(/\\n/g, '\n')
        .replace(/\\u0026/g, '&');
    }
    cursor = qEnd + 1;
  }
  return out;
}

function findJsonStringEnd(src, openQuoteIdx) {
  let escaped = false;
  for (let i = openQuoteIdx + 1; i < src.length; i++) {
    const c = src[i];
    if (escaped) {
      escaped = false;
    } else if (c === '\\') {
      escaped = true;
    } else if (c === '"') {
      return i;
    }
  }
  return -1;
}

function extractBalancedJson(source, openIndex) {
  if (openIndex < 0 || openIndex >= source.length) return null;
  const openChar = source[openIndex];
  const closeChar = openChar === '{' ? '}' : openChar === '[' ? ']' : null;
  if (!closeChar) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = openIndex; i < source.length; i++) {
    const c = source[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (c === '\\' && inString) {
      escaped = true;
      continue;
    }
    if (c === '"') {
      inString = !inString;
      continue;
    }
    if (!inString) {
      if (c === openChar) depth++;
      else if (c === closeChar) {
        depth--;
        if (depth === 0) return source.slice(openIndex, i + 1);
      }
    }
  }
  return null;
}

function sanitizeBranding(text) {
  return String(text || '')
    .replace(/sur MIAW/gi, 'sur Yahia TV')
    .replace(/MIAW/gi, 'Yahia TV')
    .replace(/miaw\.tv/gi, 'Yahia TV')
    .replace(/miaw\.ltd/gi, 'Yahia TV');
}

function decodeHtml(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
}

function tmdbPoster(p) {
  if (!p) return '';
  if (p.startsWith('http')) return p;
  return `https://image.tmdb.org/t/p/w342${p.startsWith('/') ? p : `/${p}`}`;
}

function tmdbBackdrop(p) {
  if (!p) return '';
  if (p.startsWith('http')) return p;
  return `https://image.tmdb.org/t/p/w1280${p.startsWith('/') ? p : `/${p}`}`;
}

function formatMediaItem(obj) {
  if (!obj || !obj.kind || !obj.slug || !obj.title) return null;
  const kind = obj.kind;
  const slug = obj.slug;
  const detailsHref = kind === 'series' ? `/series/${slug}` : `/film/${slug}`;
  const watchHref = kind === 'series' ? `${detailsHref}/episode/1/saison/1` : `${detailsHref}/regarder`;
  const parts = [];
  if (obj.year) parts.push(String(obj.year));
  if (kind === 'series' && obj.seasonCount > 0) {
    parts.push(obj.seasonCount === 1 ? '1 saison' : `${obj.seasonCount} saisons`);
  } else if (obj.runtime > 0) {
    const h = Math.floor(obj.runtime / 60);
    const m = obj.runtime % 60;
    parts.push(h > 0 ? `${h}h${String(m).padStart(2, '0')}` : `${m} min`);
  }
  const rating = obj.voteAverage > 0 ? Number(obj.voteAverage).toFixed(1) : null;
  if (rating) parts.push(`★ ${rating}`);

  return {
    id: `${kind}:${slug}`,
    kind,
    tmdbId: obj.id || 0,
    slug,
    title: obj.title,
    poster: tmdbPoster(obj.posterPath),
    backdrop: tmdbBackdrop(obj.backdropPath || obj.posterPath),
    year: obj.year || null,
    runtime: obj.runtime || null,
    seasonCount: obj.seasonCount || null,
    rating,
    subtitleBadge: parts.join(' · ') || 'VOD HD',
    detailsHref,
    watchHref,
    source: 'miaw',
  };
}

function extractHeroes(rsc) {
  const heroes = [];
  const seen = new Set();
  const markerRe = /"key":"(?:movie|series):\d+","kind":/g;
  let m;
  while ((m = markerRe.exec(rsc)) !== null) {
    const open = rsc.lastIndexOf('{', m.index);
    if (open === -1) continue;
    const objStr = extractBalancedJson(rsc, open);
    if (!objStr) continue;
    try {
      const obj = JSON.parse(objStr);
      if (!obj.detailsHref || !obj.title || seen.has(obj.detailsHref)) continue;
      seen.add(obj.detailsHref);
      const kind = obj.kind || (obj.detailsHref.startsWith('/series/') ? 'series' : 'movie');
      const baseHref = obj.detailsHref.replace(/\/$/, '');
      heroes.push({
        id: `${kind}:${baseHref.split('/').pop()}`,
        kind,
        tmdbId: obj.tmdbId || 0,
        title: obj.title,
        overview: sanitizeBranding(obj.overview || ''),
        backdrop: tmdbBackdrop(obj.backdropPath),
        poster: tmdbBackdrop(obj.backdropPath),
        rating: obj.rating || null,
        meta: Array.isArray(obj.meta) ? obj.meta : [],
        subtitleBadge: [obj.rating ? `★ ${obj.rating}` : null, ...(Array.isArray(obj.meta) ? obj.meta.slice(0, 2) : [])]
          .filter(Boolean)
          .join(' · '),
        detailsHref: obj.detailsHref,
        watchHref: kind === 'series' ? `${baseHref}/episode/1/saison/1` : `${baseHref}/regarder`,
        source: 'miaw',
      });
    } catch (_) {}
  }
  return heroes;
}

function extractMediaItemsFromSlice(slice) {
  const items = [];
  const seen = new Set();
  const re = /"item":\{"kind":/g;
  let m;
  while ((m = re.exec(slice)) !== null) {
    const objStr = extractBalancedJson(slice, m.index + '"item":'.length);
    if (!objStr) continue;
    try {
      const parsed = formatMediaItem(JSON.parse(objStr));
      if (parsed && !seen.has(parsed.id)) {
        seen.add(parsed.id);
        items.push(parsed);
      }
    } catch (_) {}
  }
  return items;
}

function extractRails(rsc) {
  const re = /"title":"([^"]{2,80})","subtitle":(?:"([^"]*)"|"\$undefined"|null)/g;
  const matches = [];
  let m;
  while ((m = re.exec(rsc)) !== null) {
    matches.push({ index: m.index, last: re.lastIndex, title: m[1].trim(), subtitle: m[2] || '' });
  }
  const rails = [];
  const seenTitles = new Set();
  for (let i = 0; i < matches.length; i++) {
    const cur = matches[i];
    const title = sanitizeBranding(cur.title);
    const subtitle = cur.subtitle && cur.subtitle !== '$undefined' ? sanitizeBranding(cur.subtitle) : '';
    const sliceEnd = i + 1 < matches.length ? matches[i + 1].index : rsc.length;
    const items = extractMediaItemsFromSlice(rsc.slice(cur.last, sliceEnd));
    if (items.length >= 2 && !seenTitles.has(title)) {
      seenTitles.add(title);
      rails.push({ title, subtitle, items });
    }
  }
  return rails;
}

async function loadHomeFeed(bridge) {
  const { text: homeHtml } = await fetchVodWithFallback('/', bridge);
  const rsc = extractRscStream(homeHtml);
  const heroes = extractHeroes(rsc);
  const rails = extractRails(rsc);
  return { heroes, rails };
}

async function loadCatalog(section, bridge) {
  const pathMap = {
    noel: '/noel',
    movies: '/movies',
    series: '/series',
    animes: '/animes',
    documentaires: '/documentaires',
  };
  const targetPath = pathMap[section] || '/movies';
  const { text: html } = await fetchVodWithFallback(targetPath, bridge);
  const rsc = extractRscStream(html);
  let rails = extractRails(rsc);
  if (!rails.length) {
    const items = extractMediaItemsFromSlice(rsc);
    if (items.length) rails = [{ title: 'Catalogue', subtitle: '', items }];
  }
  if (section === 'noel' && rails.length > 1) {
    const seen = new Set();
    const merged = [];
    for (const r of rails) {
      for (const it of r.items) {
        if (!seen.has(it.id)) {
          seen.add(it.id);
          merged.push(it);
        }
      }
    }
    rails = [{ title: 'Noël', subtitle: 'Films et séries pour Noël', items: merged }];
  }
  return { section, rails };
}

async function loadPlatform(slug, bridge) {
  const { text: html } = await fetchVodWithFallback(`/plateformes/${encodeURIComponent(slug)}?vue=movies`, bridge);
  const cardRe =
    /<a[^>]+href="\/(?:film|movies)\/([^"]+)"[^>]*>.*?<img[^>]+src="([^"]+)".*?<p class="card-title">([^<]+)<\/p>(?:.*?<span class="card-fact"><span>(\d{4})<\/span><\/span>)?(?:.*?<span class="card-rating">.*?([\d,.]+)<\/span>)?/gs;
  const items = [];
  const seen = new Set();
  let m;
  while ((m = cardRe.exec(html)) !== null) {
    const itemSlug = m[1];
    if (seen.has(itemSlug)) continue;
    seen.add(itemSlug);
    const posterUrl = m[2];
    const year = m[4] ? Number(m[4]) : null;
    const rating = m[5] ? m[5].replace(',', '.') : null;
    items.push({
      id: `movie:${itemSlug}`,
      kind: 'movie',
      slug: itemSlug,
      title: decodeHtml(m[3].trim()),
      poster: posterUrl,
      backdrop: posterUrl.replace(/\/t\/p\/w\d+\//, '/t/p/w1280/'),
      year,
      rating,
      subtitleBadge: [year, rating ? `★ ${rating}` : null].filter(Boolean).join(' · ') || 'Film HD',
      detailsHref: `/film/${itemSlug}`,
      watchHref: `/film/${itemSlug}/regarder`,
      source: 'miaw',
    });
  }
  if (!items.length) {
    return { slug, items: extractMediaItemsFromSlice(extractRscStream(html)) };
  }
  return { slug, items };
}

async function loadSearch(query, bridge) {
  const { text: body } = await fetchVodWithFallback(`/api/search?q=${encodeURIComponent(query)}`, bridge, (t) =>
    t.includes('{')
  );
  try {
    const json = JSON.parse(body);
    const titles = json?.data?.titles || [];
    const seen = new Set();
    const items = [];
    for (const raw of titles) {
      const it = formatMediaItem(raw);
      if (it && !seen.has(it.id)) {
        seen.add(it.id);
        items.push(it);
      }
    }
    return { items };
  } catch (_) {
    return { items: [] };
  }
}

async function loadDetail(detailsHref, seasonReq, bridge) {
  const normalized = detailsHref.startsWith('/') ? detailsHref : `/${detailsHref}`;
  const path = seasonReq > 0 ? `${normalized.replace(/\/$/, '')}?saison=${seasonReq}` : normalized;
  const { text: html } = await fetchVodWithFallback(path, bridge, (b) => !b.includes('Chaînes TV en direct'));
  const rsc = extractRscStream(html);
  const isSeries = normalized.startsWith('/series/');
  const kind = isSeries ? 'series' : 'movie';
  const slug = normalized.replace(/\/$/, '').split('/').pop();

  const titlePageIdx = rsc.indexOf('data-title-page');
  const detailRsc = titlePageIdx !== -1 ? rsc.slice(titlePageIdx) : rsc;
  const simStarts = ['about-similar', 'film-similar-title', 'series-similar-title', 'about-more']
    .map((k) => detailRsc.indexOf(k))
    .filter((i) => i !== -1);
  const simIdx = simStarts.length ? Math.min(...simStarts) : detailRsc.length;
  const metaScope = detailRsc.slice(0, simIdx);

  // Extract JSON-LD metadata
  let ld = {};
  const ldMatch = html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>(.*?)<\/script>/is);
  if (ldMatch) {
    try {
      const parsedLd = JSON.parse(ldMatch[1].trim());
      if (parsedLd['@type'] === 'Movie' || parsedLd['@type'] === 'TVSeries') ld = parsedLd;
    } catch (_) {}
  }

  const ogTitle = (html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]+)"/) || [])[1];
  const rawTitle = ld.name || ogTitle || slug.replace(/-/g, ' ');
  const title = decodeHtml(
    rawTitle
      .replace(/^miaw\.tv\s*[-—]\s*/i, '')
      .replace(/^MIAW\s*[-—]\s*/i, '')
      .split(' — ')[0]
      .split(' - MIAW')[0]
      .trim()
  );

  const posterPath =
    (metaScope.match(/"posterPath":"(\/[^"]+\.(?:jpg|jpeg|png|webp))"/) || [])[1] || ld.image || '';
  const backdropPath =
    (metaScope.match(/"backdropPath":"(\/[^"]+\.(?:jpg|jpeg|png|webp))"/) || [])[1] || posterPath;
  const year =
    Number(((ld.datePublished || ld.startDate || '').match(/^(19\d\d|20\d\d)/) || [])[1]) ||
    Number((metaScope.match(/"year":(19\d\d|20\d\d)/) || [])[1]) ||
    null;

  let overview = ld.description ? decodeHtml(ld.description) : '';
  const ovMatch = metaScope.match(/"overview":"([^"]{40,1200})"/);
  if (ovMatch && ovMatch[1].length > overview.length) {
    overview = ovMatch[1];
  }

  const genres = Array.isArray(ld.genre) ? ld.genre.slice(0, 5) : [];

  // Seasons
  let seasons = [];
  const sIdx = detailRsc.indexOf('"seasons":[');
  if (sIdx !== -1) {
    const arrStr = extractBalancedJson(detailRsc, sIdx + '"seasons":'.length);
    try {
      seasons = JSON.parse(arrStr || '[]')
        .filter((s) => s && s.number != null)
        .map((s) => ({
          number: s.number,
          name: s.name || `Saison ${s.number}`,
          episodeCount: s.episodeCount || 0,
        }));
    } catch (_) {}
  }

  // Episodes
  let episodes = [];
  let currentSeason = seasonReq || 1;
  const epIdx = detailRsc.indexOf('"initial":{"season":');
  if (epIdx !== -1) {
    const objStr = extractBalancedJson(detailRsc, epIdx + '"initial":'.length);
    try {
      const epObj = JSON.parse(objStr || '{}');
      currentSeason = epObj.season || currentSeason;
      episodes = (epObj.episodes || []).map((ep) => ({
        season: ep.season || currentSeason,
        number: ep.episode || 1,
        name: ep.name || `Épisode ${ep.episode || 1}`,
        summary: ep.overview || '',
        runtime: ep.runtime || 45,
        airdate: ep.airDate || '',
        href: ep.href || `${normalized.replace(/\/$/, '')}/episode/${ep.episode || 1}/saison/${currentSeason}`,
      }));
    } catch (_) {}
  }

  const similar = extractMediaItemsFromSlice(detailRsc.slice(simIdx))
    .filter((x) => x.slug !== slug)
    .slice(0, 16);

  const watchHref = isSeries
    ? episodes[0]?.href || `${normalized.replace(/\/$/, '')}/episode/1/saison/${seasons[0]?.number || 1}`
    : (metaScope.match(/"watchHref":"(\/[^"]+)"/) || [])[1] || `${normalized.replace(/\/$/, '')}/regarder`;

  return {
    id: `${kind}:${slug}`,
    kind,
    slug,
    title,
    year,
    overview: sanitizeBranding(overview),
    poster: tmdbPoster(posterPath),
    backdrop: tmdbBackdrop(backdropPath),
    genres,
    seasons,
    currentSeason,
    episodes,
    similar,
    detailsHref: normalized,
    watchHref,
    source: 'miaw',
  };
}

async function resolveDirectVodUrl(candidateUrl, activeBase, workerOrigin) {
  try {
    const res = await fetch(candidateUrl, {
      method: 'GET',
      redirect: 'follow',
      headers: { 'user-agent': UA, referer: `${activeBase}/` },
    });
    const finalUrl = res.url || candidateUrl;
    const acao = res.headers.get('access-control-allow-origin');
    const ctype = res.headers.get('content-type') || '';
    const isMedia = /\.(m3u8|mp4)(\?|$)/i.test(finalUrl) || ctype.includes('mpegurl') || ctype.includes('video/mp4');
    if (res.ok && isMedia) {
      if (acao === '*') {
        return { url: finalUrl, type: /\.mp4(\?|$)/i.test(finalUrl) ? 'mp4' : 'hls', corsDirect: true };
      }
      return {
        url: `${workerOrigin}/api/stream?u=${encodeURIComponent(finalUrl)}&r=${encodeURIComponent(`${activeBase}/`)}&rewrite=1`,
        type: /\.mp4(\?|$)/i.test(finalUrl) ? 'mp4' : 'hls',
        corsDirect: false,
      };
    }
  } catch (_) {}
  return null;
}

async function loadWatchSources(watchHref, bridge, workerOrigin) {
  const { base: activeBase, text: html } = await fetchVodWithFallback(watchHref, bridge, (b) =>
    b.includes('"players":[') || b.includes('\\"players\\":[')
  );
  const rsc = extractRscStream(html);
  const idx = rsc.indexOf('"players":[');
  if (idx === -1) return { streams: [], embeds: [] };

  const arrStr = extractBalancedJson(rsc, idx + '"players":'.length);
  let parsed = [];
  try {
    parsed = JSON.parse(arrStr || '[]');
  } catch (_) {}

  const cleanPlayers = parsed
    .filter((p) => p && p.src && p.src !== '$undefined')
    .map((p) => {
      let src = p.src.trim();
      if (src.startsWith('//')) src = `https:${src}`;
      else if (src.startsWith('/')) src = `${activeBase}${src}`;
      return {
        label: p.label || p.name || 'Lecteur',
        language: p.languageLabel || (p.language || 'VF').toUpperCase(),
        mode: p.mode || 'frame',
        hasAds: Boolean(p.popups) || /avec pub/i.test(`${p.name} ${p.label}`),
        src,
        host: p.host || '',
      };
    });

  const directCandidates = cleanPlayers.filter((p) => p.mode === 'mega' || /\.(m3u8|mp4)(\?|$)/i.test(p.src));
  const resolvedStreams = [];

  for (const cand of directCandidates.slice(0, 4)) {
    const resolved = await resolveDirectVodUrl(cand.src, activeBase, workerOrigin);
    if (resolved) {
      resolvedStreams.push({
        url: resolved.url,
        type: resolved.type,
        label: `${cand.label} (${cand.language})`,
      });
    }
  }

  const adFreeEmbeds = cleanPlayers.filter((p) => !p.hasAds && p.mode !== 'mega');
  return {
    streams: resolvedStreams,
    embeds: (adFreeEmbeds.length ? adFreeEmbeds : cleanPlayers).slice(0, 5),
  };
}

/* -------------------- Live TV (954 Channels + EPG + Northlive Proxy) -------------------- */

function normalizeSlug(raw) {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .trim();
}

function resolveLogo(id, label, existing) {
  const cur = String(existing || '').trim();
  if (cur.startsWith('https://') && !/default/i.test(cur)) return cur;
  const k1 = normalizeSlug(id);
  const k2 = normalizeSlug(label).replace(/\+/g, 'plus');
  return CHANNEL_LOGOS[k1] || CHANNEL_LOGOS[k2] || cur || null;
}

async function loadLiveTv(bridge) {
  const sites = [
    bridge?.liveTv?.siteBaseUrl,
    ...(bridge?.liveTv?.fallbackSiteUrls || []),
    ...FALLBACK_LIVE,
  ]
    .map((s) => String(s || '').replace(/\/$/, ''))
    .filter((s, i, a) => s.startsWith('https://') && a.indexOf(s) === i);

  const catPath = bridge?.liveTv?.catalogPath || '/tv';
  const guidePath = bridge?.liveTv?.guidePath || '/api/tv/guide';

  let activeSite = sites[0];
  let html = '';
  for (const site of sites) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetchWithTimeout(`${site}${catPath}`, {
          headers: { 'user-agent': UA },
        }, 7000);
        if (res.ok) {
          const txt = await res.text();
          if (txt.includes('channels')) {
            activeSite = site;
            html = txt;
            break;
          }
        }
      } catch (_) {}
    }
    if (html) break;
  }

  if (!html) throw new Error('Catalogue Live TV indisponible');
  const rsc = extractRscStream(html);
  const chIdx = rsc.indexOf('"channels":[');
  if (chIdx === -1) throw new Error('Liste des chaînes introuvable');
  const chJson = extractBalancedJson(rsc, chIdx + '"channels":'.length);
  const rawChannels = JSON.parse(chJson || '[]');

  const channels = rawChannels
    .map((o) => {
      const id = o.slug || o.id;
      if (!id) return null;
      const srcs = (o.sources || [])
        .map((s) => (typeof s === 'string' ? s : s?.slug))
        .filter(Boolean);
      if (!srcs.length) return null;
      const label = o.label || o.name || id;
      const isFrance = Boolean(o.france || o.flag === 'fr' || o.country === 'France');
      return {
        id,
        number: o.number || 0,
        label,
        logo: resolveLogo(id, label, o.logo),
        category: o.category || (isFrance ? 'France' : 'Chaînes TV'),
        france: isFrance,
        sources: srcs,
      };
    })
    .filter(Boolean);

  let popularIds = [];
  const popIdx = rsc.indexOf('"popular":[', chIdx);
  if (popIdx !== -1) {
    try {
      popularIds = JSON.parse(extractBalancedJson(rsc, popIdx + '"popular":'.length) || '[]');
    } catch (_) {}
  }

  let guide = {};
  try {
    const gRes = await fetchWithTimeout(`${activeSite}${guidePath}`, {
      headers: { 'user-agent': UA, referer: `${activeSite}${catPath}` },
    }, 3500);
    if (gRes.ok) {
      const gJson = await gRes.json();
      guide = gJson.channels || {};
    }
  } catch (_) {}

  return { channels, popularIds, guide, total: channels.length };
}

function b64UrlToBytes(raw) {
  const b64 = raw.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((raw.length + 3) % 4);
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}

async function resolveLivePlay(slug, bridge, workerOrigin, inlineM3u8 = false) {
  const live = bridge?.liveTv || {};
  const siteBase = (live.siteBaseUrl || FALLBACK_LIVE[0]).replace(/\/$/, '');
  const playerBase = (live.playerBaseUrl || FALLBACK_PLAYER).replace(/\/$/, '');
  const framePath = live.framePath || '/api/tv/frame';

  const fr = await fetchWithTimeout(`${siteBase}${framePath}?c=${encodeURIComponent(slug)}`, {
    headers: { 'user-agent': UA, referer: `${siteBase}/tv` },
  }, 6000);
  if (!fr.ok) return { ok: false, error: `frame HTTP ${fr.status}` };
  const fj = await fr.json();
  const a = b64UrlToBytes(fj.a);
  const b = b64UrlToBytes(fj.b);
  const keyBytes = new Uint8Array(Math.min(a.length, b.length));
  for (let i = 0; i < keyBytes.length; i++) keyBytes[i] = a[i] ^ b[i];
  const apiKey = new TextDecoder().decode(keyBytes);

  const playerUrl = `${playerBase}/api/v1/index.php?route=${encodeURIComponent(`tv/${slug}/player`)}&api_key=${encodeURIComponent(apiKey)}`;
  const pr = await fetchWithTimeout(playerUrl, { headers: { 'user-agent': UA, referer: `${siteBase}/` } }, 6000);
  const pHtml = await pr.text();
  const ptMatch = pHtml.match(/const\s+PLAY_TOKEN\s*=\s*"([^"]+)"/);
  if (!pr.ok || !ptMatch) return { ok: false, error: `player HTTP ${pr.status}` };
  const playToken = ptMatch[1];

  const puRes = await fetchWithTimeout(
    `${playerBase}/api/v1/index.php?route=${live.playUrlRoute || 'play_url'}&api_key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: {
        'user-agent': UA,
        referer: playerUrl,
        origin: playerBase,
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ slug, api_key: apiKey, play_token: playToken }),
    },
    6000
  );
  const puJson = await puRes.json();
  let hlsUrl = puJson.url || '';
  if (!puRes.ok || !puJson.success || !hlsUrl) {
    return { ok: false, error: `play_url HTTP ${puRes.status}` };
  }
  if (hlsUrl.startsWith('/')) hlsUrl = `${playerBase}${hlsUrl}`;
  if (!hlsUrl.includes('pt=')) {
    hlsUrl += `${hlsUrl.includes('?') ? '&' : '?'}pt=${encodeURIComponent(playToken)}`;
  }

  const sendOrigin = Boolean(live?.proxyHeaders?.sendOriginOnGet);
  const originHdr = sendOrigin ? playerBase : '';
  const streamUrl = `${workerOrigin}/api/live/play?slug=${encodeURIComponent(slug)}&format=m3u8`;

  if (!inlineM3u8) {
    return { ok: true, streamUrl, type: 'hls', slug };
  }

  // Fetch playlist right inside the same Worker invocation as play_url (matches bridge probe)
  const m3Headers = {
    'user-agent': UA,
    referer: playerUrl,
    accept: '*/*',
    'sec-fetch-site': 'same-origin',
    'sec-fetch-mode': 'cors',
    'sec-fetch-dest': 'empty',
  };
  if (originHdr) m3Headers.origin = originHdr;

  let m3Res = await fetchWithTimeout(hlsUrl, { headers: m3Headers }, 8000);
  let m3Text = await m3Res.text();
  if ((!m3Res.ok || !m3Text.includes('#EXTM3U')) && !originHdr) {
    m3Headers.origin = playerBase;
    m3Res = await fetchWithTimeout(hlsUrl, { headers: m3Headers }, 8000);
    m3Text = await m3Res.text();
  }
  if (!m3Res.ok || !m3Text.includes('#EXTM3U')) {
    return { ok: false, error: `tv_proxy HTTP ${m3Res.status}` };
  }

  const m3u8Body = rewriteHlsPlaylist(m3Text, m3Res.url || hlsUrl, workerOrigin, playerUrl, m3Headers.origin || '');
  return { ok: true, streamUrl, m3u8Body, type: 'hls', slug };
}

/* -------------------- CORS HLS / Segment Proxy -------------------- */

async function handleStreamProxy(request, url) {
  const target = url.searchParams.get('u');
  const referer = url.searchParams.get('r') || '';
  const origin = url.searchParams.get('o') || '';
  const rewrite = url.searchParams.get('rewrite') === '1';

  if (!target || (!target.startsWith('https://') && !target.startsWith('http://'))) {
    return jsonRes({ error: 'Invalid stream URL' }, 400, 0);
  }

  const hdrs = {
    'user-agent': UA,
    accept: '*/*',
    'sec-fetch-site': 'same-origin',
    'sec-fetch-mode': 'cors',
    'sec-fetch-dest': 'empty',
  };
  if (referer) hdrs.referer = referer;
  if (origin) hdrs.origin = origin;
  const range = request.headers.get('range');
  if (range) hdrs.range = range;

  const upstream = await fetchWithTimeout(target, { headers: hdrs, redirect: 'follow' }, 12000);
  const ctype = (upstream.headers.get('content-type') || '').toLowerCase();
  const isPlaylist =
    rewrite ||
    ctype.includes('mpegurl') ||
    ctype.includes('x-mpegurl') ||
    /\.m3u8(\?|$)/i.test(upstream.url || target);

  if (isPlaylist && upstream.ok) {
    const bodyText = await upstream.text();
    if (bodyText.includes('#EXTM3U')) {
      const base = upstream.url || target;
      const rewritten = rewriteHlsPlaylist(bodyText, base, url.origin, referer, origin);
      return new Response(rewritten, {
        status: 200,
        headers: corsHeaders({
          'content-type': 'application/vnd.apple.mpegurl',
          'cache-control': 'no-store',
        }),
      });
    }
    return new Response(bodyText, {
      status: upstream.status,
      headers: corsHeaders({ 'content-type': ctype || 'text/plain' }),
    });
  }

  const outHeaders = corsHeaders({
    'content-type': upstream.headers.get('content-type') || 'application/octet-stream',
    'cache-control': upstream.headers.get('cache-control') || 'no-store',
  });
  for (const h of ['content-length', 'content-range', 'accept-ranges']) {
    const v = upstream.headers.get(h);
    if (v) outHeaders[h] = v;
  }

  return new Response(upstream.body, { status: upstream.status, headers: outHeaders });
}

function rewriteHlsPlaylist(text, baseUrl, workerOrigin, referer, origin) {
  const wrap = (rawUrl) => {
    try {
      const abs = new URL(rawUrl.trim(), baseUrl).toString();
      const needsRewrite = /\.m3u8(\?|$)/i.test(abs) ? '&rewrite=1' : '';
      return `${workerOrigin}/api/stream?u=${encodeURIComponent(abs)}&r=${encodeURIComponent(referer)}&o=${encodeURIComponent(origin)}${needsRewrite}`;
    } catch (_) {
      return rawUrl;
    }
  };

  return text
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith('#')) {
        return line.replace(/URI="([^"]+)"/g, (_, uri) => `URI="${wrap(uri)}"`);
      }
      return wrap(trimmed);
    })
    .join('\n');
}
