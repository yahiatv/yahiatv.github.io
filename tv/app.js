(function () {
  const P = globalThis.YahiaTvProviders;
  const FAVORITES_KEY = 'yahia_webos_favorites_v1';
  const HISTORY_KEY = 'yahia_webos_history_v1';
  const PROXY_KEY = 'yahia_webos_proxy_v1';

  const state = {
    tab: 'home',
    liveCategory: 'Toutes',
    platformId: 'all',
    searchQuery: '',
    heroIndex: 0,
    heroes: [],
    homeRails: [],
    liveChannels: [],
    popularIds: [],
    catalogRails: {
      noel: null,
      movies: null,
      series: null,
      animes: null,
      documentaires: null,
    },
    platformItems: {},
    searchResults: { channels: [], vods: [] },
    bridgeHealth: null,
    activeDetail: null,
    isLoading: true,
    itemIndex: new Map(),
  };

  const els = {
    workspace: document.getElementById('tv-workspace'),
    navBtns: Array.from(document.querySelectorAll('.tv-nav-btn')),
    pinOpenBtn: document.getElementById('open-webos-pin-btn'),
    settingsOpenBtn: document.getElementById('open-settings-btn'),
    detailModal: document.getElementById('detail-modal'),
    detailContent: document.getElementById('detail-modal-content'),
    pinModal: document.getElementById('webos-pin-modal'),
    settingsModal: document.getElementById('settings-modal'),
    settingsBridgeStatus: document.getElementById('settings-bridge-status'),
    proxyInput: document.getElementById('custom-proxy-input'),
    toast: document.getElementById('tv-toast'),
  };

  const player = new globalThis.YahiaTvPlayer({
    overlay: document.getElementById('tv-player-overlay'),
    video: document.getElementById('tv-video-el'),
    embedEl: document.getElementById('tv-embed-el'),
    hud: document.getElementById('tv-player-hud'),
    titleEl: document.getElementById('player-title'),
    subEl: document.getElementById('player-subtitle'),
    statusEl: document.getElementById('player-status'),
    seekFill: document.getElementById('player-seek-fill'),
    seekTrack: document.getElementById('player-seek-track'),
    timeEl: document.getElementById('player-time'),
    playPauseBtn: document.getElementById('player-play-btn'),
    muteBtn: document.getElementById('player-mute-btn'),
    sourceBtn: document.getElementById('player-source-btn'),
    onClose: () => {
      renderCurrentTab();
      focusFirstContent();
    },
    onToast: (msg) => showToast(msg),
  });

  function showToast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.remove('is-hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => els.toast.classList.add('is-hidden'), 2600);
  }

  function indexItems(list) {
    if (!Array.isArray(list)) return;
    for (const item of list) {
      if (item && item.id) state.itemIndex.set(item.id, item);
    }
  }

  function indexRails(rails) {
    if (!Array.isArray(rails)) return;
    for (const r of rails) indexItems(r.items);
  }

  function getFavorites() {
    try {
      const arr = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function isFavorite(id) {
    return getFavorites().some((f) => f.id === id);
  }

  function toggleFavorite(item) {
    const list = getFavorites();
    const exists = list.some((f) => f.id === item.id);
    const next = exists ? list.filter((f) => f.id !== item.id) : [item, ...list].slice(0, 60);
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
    } catch (_) {}
    showToast(exists ? 'Retiré de Ma Liste' : 'Ajouté à Ma Liste');
    return !exists;
  }

  function getHistory() {
    try {
      const arr = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function initData() {
    state.isLoading = true;
    renderCurrentTab();

    const [homeRes, liveRes] = await Promise.allSettled([
      P.fetchHomeFeed(),
      P.fetchLiveChannels(),
    ]);

    if (homeRes.status === 'fulfilled' && homeRes.value) {
      state.heroes = Array.isArray(homeRes.value.heroes) ? homeRes.value.heroes : [];
      state.homeRails = Array.isArray(homeRes.value.rails) ? homeRes.value.rails : [];
      indexItems(state.heroes);
      indexRails(state.homeRails);
    } else if (homeRes.status === 'rejected') {
      console.error('YahiaTV home error:', homeRes.reason);
    }

    if (liveRes.status === 'fulfilled' && liveRes.value) {
      state.liveChannels = liveRes.value.channels || [];
      state.popularIds = liveRes.value.popularIds || [];
      state.bridgeHealth = { ok: true, vodBase: 'miaw.tv', channelCount: state.liveChannels.length };
    } else if (liveRes.status === 'rejected') {
      console.error('YahiaTV live error:', liveRes.reason);
    }

    state.isLoading = false;
    renderCurrentTab();
    updateBridgeStatusUi();
  }

  async function ensureCatalogSection(section) {
    if (Array.isArray(state.catalogRails[section])) return;
    showToast(`Chargement ${section}…`);
    try {
      let rails = await P.fetchCatalogRails(section);
      if (section === 'documentaires') {
        const nasa = await P.fetchNasaDocs('earth').catch(() => []);
        if (nasa.length) {
          rails = [...rails, { title: 'NASA · Terre & Espace 4K', subtitle: 'Documentaires natifs MP4 · 0 pub', items: nasa }];
        }
      }
      state.catalogRails[section] = rails;
      indexRails(rails);
    } catch (err) {
      state.catalogRails[section] = [];
      showToast(`Erreur de chargement (${err?.message || 'réseau'})`);
    }
    renderCurrentTab();
  }

  async function ensurePlatform(slug) {
    if (Array.isArray(state.platformItems[slug])) return;
    showToast('Chargement du catalogue plateforme…');
    try {
      const items = await P.fetchPlatformMovies(slug);
      state.platformItems[slug] = items;
      indexItems(items);
    } catch (_) {
      state.platformItems[slug] = [];
    }
    renderCurrentTab();
  }

  function updateBridgeStatusUi() {
    if (!els.settingsBridgeStatus) return;
    const h = state.bridgeHealth;
    if (h && h.ok) {
      els.settingsBridgeStatus.textContent = `Connecté (${h.vodBase || 'miaw.tv'} + ${state.liveChannels.length || h.channelCount || 954} chaînes Live TV)`;
      els.settingsBridgeStatus.style.color = '#C7F36B';
    } else {
      els.settingsBridgeStatus.textContent = 'Connexion serveur en cours ou hors ligne';
      els.settingsBridgeStatus.style.color = '#FBBF24';
    }
  }

  function setTab(tab) {
    state.tab = tab;
    els.navBtns.forEach((b) => {
      b.classList.toggle('is-active', b.dataset.tab === tab);
    });
    if (els.workspace) els.workspace.scrollTop = 0;

    if (tab === 'noel' || tab === 'movies' || tab === 'series' || tab === 'animes' || tab === 'docs') {
      const sectionKey = tab === 'docs' ? 'documentaires' : tab;
      ensureCatalogSection(sectionKey);
    } else if (tab === 'platforms') {
      ensurePlatform(state.platformId);
    }
    renderCurrentTab();
  }

  function renderHeroSection() {
    const hero = state.heroes[state.heroIndex % Math.max(1, state.heroes.length)];
    if (!hero) {
      return `
        <section class="tv-hero">
          <div class="tv-hero-scrim-left"></div>
          <div class="tv-hero-scrim-bottom"></div>
          <div class="tv-hero-content">
            <div class="tv-hero-badges">
              <span class="tv-badge tv-badge--lime">LG webOS · 1920x1080</span>
              <span class="tv-badge">GHD INTERACTIVE STUDIO</span>
            </div>
            <h1 class="tv-hero-title">Yahia TV</h1>
            <p class="tv-hero-overview">${state.isLoading ? 'Synchronisation complète du catalogue Yahia TV (Live TV, Films, Séries, Animés)…' : 'Bienvenue sur Yahia TV Smart TV.'}</p>
          </div>
        </section>
      `;
    }

    const imgUrl = hero.backdrop || hero.poster || '../assets/screen-accueil.jpg';
    return `
      <section class="tv-hero">
        <img class="tv-hero-backdrop" src="${escapeHtml(imgUrl)}" alt="${escapeHtml(hero.title)}" onerror="this.src='../assets/screen-accueil.jpg'">
        <div class="tv-hero-scrim-left"></div>
        <div class="tv-hero-scrim-bottom"></div>
        <div class="tv-hero-content">
          <div class="tv-hero-badges">
            <span class="tv-badge tv-badge--live">● YAHIA TV OFFICIEL</span>
            ${hero.subtitleBadge ? `<span class="tv-badge tv-badge--lime">${escapeHtml(hero.subtitleBadge)}</span>` : ''}
          </div>
          <h1 class="tv-hero-title">${escapeHtml(hero.title)}</h1>
          <p class="tv-hero-overview">${escapeHtml(hero.overview)}</p>
          <div class="tv-hero-actions">
            <button type="button" class="tv-btn-primary tv-focusable" data-action="play-item" data-id="${escapeHtml(hero.id)}">
              <span>▶ Regarder</span>
            </button>
            <button type="button" class="tv-btn-secondary tv-focusable" data-action="detail-item" data-id="${escapeHtml(hero.id)}">
              <span>ℹ Infos</span>
            </button>
            <button type="button" class="tv-btn-secondary tv-focusable" data-action="next-hero">
              <span>Suivant ↻</span>
            </button>
          </div>
        </div>
      </section>
    `;
  }

  function renderMediaCard(item, wide = false) {
    const progressPct =
      item.positionSec && item.durationSec
        ? Math.min(100, Math.round((item.positionSec / item.durationSec) * 100))
        : 0;
    const thumb = wide ? item.backdrop || item.poster : item.poster || item.backdrop;
    return `
      <button type="button" class="tv-media-card ${wide ? 'tv-media-card--wide' : ''} tv-focusable" data-action="detail-item" data-id="${escapeHtml(item.id)}">
        <img class="tv-media-thumb" src="${escapeHtml(thumb || '../assets/screen-catalogue.jpg')}" alt="${escapeHtml(item.title)}" loading="lazy" onerror="this.src='../assets/screen-catalogue.jpg'">
        <div class="tv-media-meta">
          <span class="tv-media-title">${escapeHtml(item.title)}</span>
          <span class="tv-media-sub">${escapeHtml(item.subtitleBadge || item.year || 'VOD')}</span>
        </div>
        ${progressPct > 0 ? `<div class="tv-progress-bar"><div class="tv-progress-fill" style="width:${progressPct}%"></div></div>` : ''}
      </button>
    `;
  }

  function renderChannelCard(ch) {
    const initials = escapeHtml((ch.label || 'TV').slice(0, 4).toUpperCase());
    const logoHtml = ch.logo
      ? `<img class="tv-channel-logo" src="${escapeHtml(ch.logo)}" alt="${escapeHtml(ch.label)}" loading="lazy" onerror="this.outerHTML='<span class=\\'tv-channel-logo-fallback\\'>${initials}</span>'">`
      : `<span class="tv-channel-logo-fallback">${initials}</span>`;
    const sub = ch.epgTitle
      ? `${ch.epgTitle} • ${ch.sources.length} srv`
      : `${ch.category} • ${ch.sources.length} source${ch.sources.length > 1 ? 's' : ''}`;
    return `
      <button type="button" class="tv-channel-card tv-focusable" data-action="play-channel" data-channel-id="${escapeHtml(ch.id)}">
        <div class="tv-channel-logo-box">${logoHtml}</div>
        <div class="tv-channel-info">
          <span class="tv-channel-name">${escapeHtml(ch.label)}</span>
          <span class="tv-channel-cat">${escapeHtml(sub)}</span>
        </div>
      </button>
    `;
  }

  function renderRailsHtml(rails) {
    return rails
      .map(
        (rail, idx) => `
        <section class="tv-section">
          <div class="tv-section-head">
            <h2 class="tv-section-title">${escapeHtml(rail.title)}</h2>
            ${rail.subtitle ? `<span class="tv-section-sub">${escapeHtml(rail.subtitle)}</span>` : ''}
          </div>
          <div class="tv-rail">
            ${(rail.items || []).map((item) => renderMediaCard(item, idx === 0)).join('')}
          </div>
        </section>
      `
      )
      .join('');
  }

  function renderHome() {
    const history = getHistory();
    const livePreview = state.liveChannels.slice(0, 12);
    return `
      ${renderHeroSection()}
      ${history.length > 0 ? `
        <section class="tv-section">
          <div class="tv-section-head">
            <h2 class="tv-section-title">Reprendre la lecture</h2>
            <span class="tv-section-sub">${history.length} élément${history.length > 1 ? 's' : ''}</span>
          </div>
          <div class="tv-rail">
            ${history.map((item) => renderMediaCard(item, true)).join('')}
          </div>
        </section>
      ` : ''}
      <section class="tv-section">
        <div class="tv-section-head">
          <h2 class="tv-section-title">Chaînes Live TV Direct</h2>
          <span class="tv-section-sub">${state.liveChannels.length} chaînes disponibles (TF1, France TV, Canal+, Sports…)</span>
        </div>
        <div class="tv-channel-grid">
          ${livePreview.length ? livePreview.map(renderChannelCard).join('') : '<p class="tv-section-sub">Chargement des chaînes Live TV…</p>'}
        </div>
      </section>
      ${renderRailsHtml(state.homeRails)}
    `;
  }

  function renderLiveTv() {
    const popSet = new Set(state.popularIds);
    const filtered = state.liveCategory === 'Toutes'
      ? state.liveChannels
      : state.liveCategory === 'Populaires'
        ? state.liveChannels.filter((c) => popSet.has(c.id))
        : state.liveChannels.filter((c) => c.category === state.liveCategory);

    // Render max 180 channels at once on webOS DOM for 60fps remote scrolling
    const visible = filtered.slice(0, 180);

    return `
      <section class="tv-section" style="padding-top:28px;">
        <div class="tv-section-head">
          <div>
            <h1 class="tv-section-title" style="font-size:32px;">Chaînes TV en direct</h1>
            <p class="tv-section-sub">${filtered.length} chaîne${filtered.length > 1 ? 's' : ''} (identique à Yahia TV App)</p>
          </div>
          <button type="button" class="tv-icon-pill tv-focusable" data-action="refresh-live">↻ Actualiser</button>
        </div>

        <div class="tv-filter-row" role="tablist" aria-label="Catégories Live TV">
          ${P.LIVE_CATEGORIES.map((cat) => `
            <button type="button" class="tv-chip tv-focusable ${state.liveCategory === cat ? 'is-active' : ''}" data-action="live-cat" data-cat="${escapeHtml(cat)}">
              ${escapeHtml(cat)}
            </button>
          `).join('')}
        </div>

        <div class="tv-channel-grid">
          ${visible.length ? visible.map(renderChannelCard).join('') : '<p class="tv-section-sub">Aucune chaîne dans cette catégorie.</p>'}
        </div>
      </section>
    `;
  }

  function renderCatalogTab(sectionKey, heading) {
    const rails = state.catalogRails[sectionKey];
    if (rails === null) {
      return `
        <section class="tv-section" style="padding-top:36px;">
          <h1 class="tv-section-title" style="font-size:32px;">${escapeHtml(heading)}</h1>
          <p class="tv-section-sub">Chargement du catalogue complet Yahia TV…</p>
        </section>
      `;
    }
    return `
      <section class="tv-section" style="padding-top:28px;">
        <h1 class="tv-section-title" style="font-size:32px;">${escapeHtml(heading)}</h1>
      </section>
      ${rails.length ? renderRailsHtml(rails) : '<section class="tv-section"><p class="tv-section-sub">Aucun titre trouvé pour cette section.</p></section>'}
    `;
  }

  function renderPlatforms() {
    const active = P.STREAMING_PLATFORMS.find((pl) => pl.id === state.platformId) || P.STREAMING_PLATFORMS[0];
    const items = state.platformItems[state.platformId] || [];

    return `
      <section class="tv-section" style="padding-top:28px;">
        <div class="tv-section-head">
          <div>
            <h1 class="tv-section-title" style="font-size:32px;">Plateformes de Streaming</h1>
            <p class="tv-section-sub">Catalogue officiel par plateforme (Netflix, Prime, Disney+, Canal+, Crunch…) </p>
          </div>
        </div>
        <div class="tv-platforms-grid">
          ${P.STREAMING_PLATFORMS.map((pl) => `
            <button type="button" class="tv-platform-card tv-focusable ${pl.id === state.platformId ? 'is-focused' : ''}" data-action="pick-platform" data-platform="${escapeHtml(pl.id)}" style="background: linear-gradient(145deg, ${pl.darkAtmosphere}, #10131C); border-color: ${pl.id === state.platformId ? pl.primaryColor : 'rgba(255,255,255,0.14)'};">
              ${pl.logoUrl
                ? `<img class="tv-platform-logo" src="${escapeHtml(pl.logoUrl)}" alt="${escapeHtml(pl.name)}" loading="lazy">`
                : `<span style="font-size:20px;font-weight:800;">Yahia TV</span>`}
              <span style="font-size:15px;font-weight:700;color:#F8FAFC;">${escapeHtml(pl.name)}</span>
            </button>
          `).join('')}
        </div>
        <div class="tv-section-head" style="margin-top:16px;">
          <h2 class="tv-section-title">${escapeHtml(active.name)}</h2>
          <span class="tv-section-sub">${items.length} titre${items.length > 1 ? 's' : ''}</span>
        </div>
        <div class="tv-channel-grid" style="grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));">
          ${items.length ? items.map((m) => renderMediaCard(m, false)).join('') : '<p class="tv-section-sub">Chargement des titres…</p>'}
        </div>
      </section>
    `;
  }

  function renderSearch() {
    return `
      <section class="tv-section" style="padding-top:28px;">
        <h1 class="tv-section-title" style="font-size:32px;">Recherche Globale</h1>
        <form id="tv-search-form" class="tv-search-bar">
          <input id="tv-search-input" type="search" class="tv-search-input tv-focusable" placeholder="Rechercher un film, une série, un animé ou une chaîne TV…" value="${escapeHtml(state.searchQuery)}">
          <button type="submit" class="tv-btn-primary tv-focusable">Rechercher</button>
        </form>
        ${state.searchResults.channels.length ? `
          <div class="tv-section-head" style="margin-top:14px;">
            <h2 class="tv-section-title">Chaînes Live TV (${state.searchResults.channels.length})</h2>
          </div>
          <div class="tv-channel-grid">
            ${state.searchResults.channels.slice(0, 36).map(renderChannelCard).join('')}
          </div>
        ` : ''}
        ${state.searchResults.vods.length ? `
          <div class="tv-section-head" style="margin-top:14px;">
            <h2 class="tv-section-title">Films, Séries &amp; Animés (${state.searchResults.vods.length})</h2>
          </div>
          <div class="tv-channel-grid" style="grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));">
            ${state.searchResults.vods.map((m) => renderMediaCard(m, false)).join('')}
          </div>
        ` : ''}
      </section>
    `;
  }

  function renderLibrary() {
    const favs = getFavorites();
    const hist = getHistory();
    indexItems(favs);
    indexItems(hist);
    return `
      <section class="tv-section" style="padding-top:28px;">
        <h1 class="tv-section-title" style="font-size:32px;">Ma Liste &amp; Historique</h1>
        <div class="tv-section-head">
          <h2 class="tv-section-title">Favoris</h2>
          <span class="tv-section-sub">${favs.length} enregistré${favs.length > 1 ? 's' : ''}</span>
        </div>
        <div class="tv-channel-grid" style="grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));">
          ${favs.length ? favs.map((m) => renderMediaCard(m, false)).join('') : '<p class="tv-section-sub">Aucun favori pour l’instant.</p>'}
        </div>
        <div class="tv-section-head" style="margin-top:18px;">
          <h2 class="tv-section-title">Historique de lecture</h2>
          <span class="tv-section-sub">${hist.length}</span>
        </div>
        <div class="tv-channel-grid" style="grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));">
          ${hist.length ? hist.map((m) => renderMediaCard(m, true)).join('') : '<p class="tv-section-sub">Votre historique de lecture apparaîtra ici.</p>'}
        </div>
      </section>
    `;
  }

  function renderCurrentTab() {
    if (!els.workspace) return;
    let html = '';
    switch (state.tab) {
      case 'noel':
        html = renderCatalogTab('noel', 'Sélection Noël');
        break;
      case 'live':
        html = renderLiveTv();
        break;
      case 'movies':
        html = renderCatalogTab('movies', 'Films');
        break;
      case 'series':
        html = renderCatalogTab('series', 'Séries');
        break;
      case 'animes':
        html = renderCatalogTab('animes', 'Animés');
        break;
      case 'docs':
        html = renderCatalogTab('documentaires', 'Documentaires');
        break;
      case 'platforms':
        html = renderPlatforms();
        break;
      case 'search':
        html = renderSearch();
        break;
      case 'library':
        html = renderLibrary();
        break;
      case 'home':
      default:
        html = renderHome();
        break;
    }
    els.workspace.innerHTML = html;
    bindSearchForm();
  }

  function bindSearchForm() {
    const form = document.getElementById('tv-search-form');
    const input = document.getElementById('tv-search-input');
    if (!form || !input) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const q = input.value.trim();
      state.searchQuery = q;
      if (q.length < 2) {
        showToast('Saisissez au moins 2 caractères');
        return;
      }
      showToast(`Recherche « ${q} »…`);
      const lower = q.toLowerCase();
      const chMatches = state.liveChannels.filter(
        (c) => c.label.toLowerCase().includes(lower) || c.category.toLowerCase().includes(lower)
      );
      const vods = await P.searchCatalog(q).catch(() => []);
      indexItems(vods);
      state.searchResults = { channels: chMatches, vods };
      renderCurrentTab();
    });
  }

  function findItemById(id) {
    return (
      state.itemIndex.get(id) ||
      getFavorites().find((x) => x.id === id) ||
      getHistory().find((x) => x.id === id) ||
      null
    );
  }

  async function openDetailModal(item, seasonReq = 0) {
    if (!item || !els.detailModal || !els.detailContent) return;
    els.detailModal.classList.remove('is-hidden');
    els.detailContent.innerHTML = `<p style="font-size:18px;color:#CBD5E1;">Chargement de « ${escapeHtml(item.title)} »…</p>`;

    try {
      const detail =
        item.source === 'nasa'
          ? await P.fetchNasaDetailAndStreams(item.rawId || item.id)
          : await P.fetchMediaDetail(item.detailsHref || `/film/${item.slug}`, seasonReq);

      state.activeDetail = detail;
      indexItems(detail.similar || []);
      const favActive = isFavorite(detail.id);

      const seasonsHtml = detail.seasons && detail.seasons.length > 1
        ? `
          <div class="tv-filter-row" style="padding:4px 0;">
            ${detail.seasons.map((s) => `
              <button type="button" class="tv-chip tv-focusable ${s.number === detail.currentSeason ? 'is-active' : ''}" data-action="switch-season" data-season="${s.number}">
                ${escapeHtml(s.name || `Saison ${s.number}`)}
              </button>
            `).join('')}
          </div>
        `
        : '';

      const episodesHtml = detail.episodes && detail.episodes.length
        ? `
          <div style="display:flex;flex-direction:column;gap:12px;">
            <h3 style="font-size:20px;font-weight:800;">Saison ${detail.currentSeason} • ${detail.episodes.length} épisode${detail.episodes.length > 1 ? 's' : ''}</h3>
            ${seasonsHtml}
            <div class="tv-episode-grid">
              ${detail.episodes.map((ep) => `
                <button type="button" class="tv-episode-card tv-focusable" data-action="play-watch-href" data-watch="${escapeHtml(ep.href)}" data-ep-title="S${String(ep.season).padStart(2, '0')}E${String(ep.number).padStart(2, '0')} — ${escapeHtml(ep.name)}">
                  <span style="font-weight:700;color:#F8FAFC;">E${String(ep.number).padStart(2, '0')} — ${escapeHtml(ep.name)}</span>
                  <span style="font-size:13px;color:#94A3B8;">${ep.runtime || 45} min ${ep.airdate ? `• ${escapeHtml(ep.airdate)}` : ''}</span>
                </button>
              `).join('')}
            </div>
          </div>
        `
        : '';

      const similarHtml = detail.similar && detail.similar.length
        ? `
          <div style="display:flex;flex-direction:column;gap:12px;">
            <h3 style="font-size:20px;font-weight:800;">Titres similaires</h3>
            <div class="tv-rail">
              ${detail.similar.slice(0, 10).map((s) => renderMediaCard(s, false)).join('')}
            </div>
          </div>
        `
        : '';

      els.detailContent.innerHTML = `
        <div class="tv-detail-hero">
          <img class="tv-detail-poster" src="${escapeHtml(detail.poster || detail.backdrop || '../assets/screen-detail.jpg')}" alt="${escapeHtml(detail.title)}" onerror="this.src='../assets/screen-detail.jpg'">
          <div style="display:flex;flex-direction:column;gap:14px;flex:1;">
            <div class="tv-hero-badges">
              <span class="tv-badge tv-badge--lime">${escapeHtml((detail.genres || []).join(' • ') || (detail.kind === 'series' ? 'Série' : 'Film'))}</span>
              ${detail.year ? `<span class="tv-badge">${escapeHtml(detail.year)}</span>` : ''}
            </div>
            <h2 style="font-size:34px;font-weight:800;line-height:1.12;">${escapeHtml(detail.title)}</h2>
            <p style="font-size:17px;line-height:1.5;color:#CBD5E1;">${escapeHtml(detail.overview || 'Synopsis indisponible.')}</p>
            <div class="tv-hero-actions" style="flex-wrap:wrap;">
              <button type="button" id="detail-play-btn" class="tv-btn-primary tv-focusable" data-action="play-active-detail">
                <span>▶ Regarder</span>
              </button>
              <button type="button" class="tv-btn-secondary tv-focusable" data-action="toggle-fav-detail">
                <span>${favActive ? '✓ Dans Ma Liste' : '+ Ma Liste'}</span>
              </button>
              <button type="button" class="tv-btn-secondary tv-focusable" data-action="close-modals">
                <span>Fermer (Retour)</span>
              </button>
            </div>
          </div>
        </div>
        ${episodesHtml}
        ${similarHtml}
      `;
      const playBtn = document.getElementById('detail-play-btn');
      if (playBtn) playBtn.focus();
    } catch (err) {
      els.detailContent.innerHTML = `
        <p style="font-size:18px;color:#FCA5A5;">Impossible de charger la fiche (${escapeHtml(err?.message || 'réseau')}).</p>
        <button type="button" class="tv-btn-secondary tv-focusable" data-action="close-modals" style="align-self:flex-start;">Fermer</button>
      `;
    }
  }

  async function launchVodPlayback(item, watchHref, epTitle = '') {
    showToast('Résolution du lecteur HD…');
    try {
      let sources = { streams: [], embeds: [] };
      if (item.source === 'nasa') {
        const nasaDet = await P.fetchNasaDetailAndStreams(item.rawId || item.id);
        sources = { streams: nasaDet.streams || [], embeds: [] };
      } else {
        sources = await P.fetchWatchSources(watchHref || item.watchHref);
      }

      const historyEntry = getHistory().find((h) => h.id === item.id);
      const resumeSec = historyEntry?.positionSec || 0;
      closeModals();
      player.open({
        item,
        title: epTitle ? `${item.title} — ${epTitle}` : item.title,
        subtitle: `${item.year || 'Yahia TV'} • ${sources.streams.length ? 'Lecteur natif HD (0 pub)' : 'Lecteur compatible'}`,
        streams: sources.streams || [],
        embeds: sources.embeds || [],
        isLive: false,
        resumeSec,
      });
    } catch (err) {
      showToast(`Source indisponible (${err?.message || 'réseau'})`);
    }
  }

  function playChannelById(channelId) {
    const ch = state.liveChannels.find((c) => c.id === channelId);
    if (!ch) return;
    closeModals();
    player.open({
      item: ch,
      title: ch.label,
      subtitle: `${ch.epgTitle || ch.category} • Chaîne #${ch.number}`,
      streams: ch.streams,
      embeds: [],
      isLive: true,
    });
  }

  function stepLiveChannel(delta) {
    if (!player.activeItem || !player.isLive || !state.liveChannels.length) return;
    const idx = state.liveChannels.findIndex((c) => c.id === player.activeItem.id);
    if (idx === -1) return;
    const nextIdx = (idx + delta + state.liveChannels.length) % state.liveChannels.length;
    playChannelById(state.liveChannels[nextIdx].id);
  }

  function closeModals() {
    if (els.detailModal) els.detailModal.classList.add('is-hidden');
    if (els.pinModal) els.pinModal.classList.add('is-hidden');
    if (els.settingsModal) els.settingsModal.classList.add('is-hidden');
  }

  function anyModalOpen() {
    return (
      (els.detailModal && !els.detailModal.classList.contains('is-hidden')) ||
      (els.pinModal && !els.pinModal.classList.contains('is-hidden')) ||
      (els.settingsModal && !els.settingsModal.classList.contains('is-hidden'))
    );
  }

  function getActiveContainer() {
    if (player.isOpen()) return document.getElementById('tv-player-hud');
    if (els.detailModal && !els.detailModal.classList.contains('is-hidden')) return els.detailModal;
    if (els.pinModal && !els.pinModal.classList.contains('is-hidden')) return els.pinModal;
    if (els.settingsModal && !els.settingsModal.classList.contains('is-hidden')) return els.settingsModal;
    return document.querySelector('.tv-app-shell');
  }

  function getFocusableList() {
    const root = getActiveContainer();
    if (!root) return [];
    return Array.from(root.querySelectorAll('.tv-focusable')).filter((el) => {
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && !el.disabled;
    });
  }

  function moveFocusDirection(dir) {
    const candidates = getFocusableList();
    if (!candidates.length) return;
    const active = document.activeElement;
    if (!active || !candidates.includes(active)) {
      candidates[0].focus();
      candidates[0].scrollIntoView({ block: 'nearest', inline: 'nearest' });
      return;
    }

    const ar = active.getBoundingClientRect();
    const acx = ar.left + ar.width / 2;
    const acy = ar.top + ar.height / 2;

    let best = null;
    let bestScore = Infinity;

    for (const el of candidates) {
      if (el === active) continue;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = cx - acx;
      const dy = cy - acy;

      const valid =
        (dir === 'ArrowRight' && dx > 12 && Math.abs(dy) < Math.max(ar.height, r.height) * 2.2) ||
        (dir === 'ArrowLeft' && dx < -12 && Math.abs(dy) < Math.max(ar.height, r.height) * 2.2) ||
        (dir === 'ArrowDown' && dy > 12) ||
        (dir === 'ArrowUp' && dy < -12);

      if (!valid) continue;

      const primaryDist = dir === 'ArrowLeft' || dir === 'ArrowRight' ? Math.abs(dx) : Math.abs(dy);
      const orthoDist = dir === 'ArrowLeft' || dir === 'ArrowRight' ? Math.abs(dy) : Math.abs(dx);
      const score = primaryDist + orthoDist * 2.5;
      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }

    if (best) {
      best.focus();
      best.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    }
  }

  function focusFirstContent() {
    const target = (els.workspace && els.workspace.querySelector('.tv-focusable')) || els.navBtns[0];
    if (target) target.focus();
  }

  document.addEventListener('click', async (e) => {
    const target = e.target.closest('[data-action], .tv-nav-btn');
    if (!target) return;

    if (target.classList.contains('tv-nav-btn')) {
      setTab(target.dataset.tab);
      return;
    }

    const action = target.dataset.action;
    if (action === 'play-channel') {
      playChannelById(target.dataset.channelId);
    } else if (action === 'detail-item') {
      const item = findItemById(target.dataset.id);
      if (item) openDetailModal(item);
    } else if (action === 'play-item') {
      const item = findItemById(target.dataset.id);
      if (item) launchVodPlayback(item, item.watchHref);
    } else if (action === 'next-hero') {
      state.heroIndex = (state.heroIndex + 1) % Math.max(1, state.heroes.length);
      renderCurrentTab();
    } else if (action === 'live-cat') {
      state.liveCategory = target.dataset.cat;
      renderCurrentTab();
    } else if (action === 'pick-platform') {
      state.platformId = target.dataset.platform;
      ensurePlatform(state.platformId);
      renderCurrentTab();
    } else if (action === 'refresh-live') {
      showToast('Actualisation des 954 chaînes…');
      const live = await P.fetchLiveChannels().catch(() => null);
      if (live) {
        state.liveChannels = live.channels;
        state.popularIds = live.popularIds;
      }
      renderCurrentTab();
    } else if (action === 'switch-season' && state.activeDetail) {
      openDetailModal(state.activeDetail, Number(target.dataset.season || 1));
    } else if (action === 'play-active-detail' && state.activeDetail) {
      launchVodPlayback(state.activeDetail, state.activeDetail.watchHref);
    } else if (action === 'play-watch-href' && state.activeDetail) {
      launchVodPlayback(state.activeDetail, target.dataset.watch, target.dataset.epTitle || '');
    } else if (action === 'toggle-fav-detail' && state.activeDetail) {
      const added = toggleFavorite(state.activeDetail);
      target.textContent = added ? '✓ Dans Ma Liste' : '+ Ma Liste';
    } else if (action === 'close-modals') {
      closeModals();
      focusFirstContent();
    } else if (action === 'copy-webos-url') {
      const url = 'https://yahiatv.github.io/tv/';
      try {
        if (navigator.clipboard) await navigator.clipboard.writeText(url);
      } catch (_) {}
      showToast(`URL copiée : ${url}`);
    } else if (action === 'save-proxy' && els.proxyInput) {
      try {
        localStorage.setItem(PROXY_KEY, els.proxyInput.value.trim());
      } catch (_) {}
      showToast('Paramètres enregistrés');
      initData();
    } else if (action === 'clear-storage') {
      try {
        localStorage.removeItem(FAVORITES_KEY);
        localStorage.removeItem(HISTORY_KEY);
        localStorage.removeItem(PROXY_KEY);
      } catch (_) {}
      showToast('Historique et favoris réinitialisés');
      renderCurrentTab();
    }
  });

  if (els.pinOpenBtn && els.pinModal) {
    els.pinOpenBtn.addEventListener('click', () => {
      closeModals();
      els.pinModal.classList.remove('is-hidden');
      const btn = els.pinModal.querySelector('.tv-focusable');
      if (btn) btn.focus();
    });
  }

  if (els.settingsOpenBtn && els.settingsModal) {
    els.settingsOpenBtn.addEventListener('click', () => {
      closeModals();
      if (els.proxyInput) {
        try {
          els.proxyInput.value = localStorage.getItem(PROXY_KEY) || '';
        } catch (_) {}
      }
      updateBridgeStatusUi();
      els.settingsModal.classList.remove('is-hidden');
      const btn = els.settingsModal.querySelector('.tv-focusable');
      if (btn) btn.focus();
    });
  }

  document.getElementById('player-play-btn')?.addEventListener('click', () => player.togglePlay());
  document.getElementById('player-rw-btn')?.addEventListener('click', () => player.seekBy(-10));
  document.getElementById('player-ff-btn')?.addEventListener('click', () => player.seekBy(10));
  document.getElementById('player-mute-btn')?.addEventListener('click', () => player.toggleMute());
  document.getElementById('player-source-btn')?.addEventListener('click', () => player.cycleSource());
  document.getElementById('player-fs-btn')?.addEventListener('click', () => player.toggleFullscreen());
  document.getElementById('player-prev-ch-btn')?.addEventListener('click', () => stepLiveChannel(-1));
  document.getElementById('player-next-ch-btn')?.addEventListener('click', () => stepLiveChannel(1));
  document.getElementById('player-back-btn')?.addEventListener('click', () => player.close());

  document.addEventListener('keydown', (e) => {
    const code = e.keyCode || e.which;
    const isInput = document.activeElement && document.activeElement.tagName === 'INPUT';

    if (player.isOpen()) {
      player.wakeHud();
      if (code === 461 || e.key === 'Escape' || (e.key === 'Backspace' && !isInput)) {
        e.preventDefault();
        player.close();
        return;
      }
      if (code === 415 || code === 19 || code === 179 || e.key === ' ') {
        e.preventDefault();
        player.togglePlay();
        return;
      }
      if (code === 412) {
        e.preventDefault();
        player.seekBy(-15);
        return;
      }
      if (code === 417) {
        e.preventDefault();
        player.seekBy(15);
        return;
      }
      if (code === 427 || code === 33) {
        e.preventDefault();
        stepLiveChannel(1);
        return;
      }
      if (code === 428 || code === 34) {
        e.preventDefault();
        stepLiveChannel(-1);
        return;
      }
    }

    if (code === 461 || e.key === 'Escape' || (e.key === 'Backspace' && !isInput)) {
      e.preventDefault();
      if (anyModalOpen()) {
        closeModals();
        focusFirstContent();
      } else if (state.tab !== 'home') {
        setTab('home');
        focusFirstContent();
      }
      return;
    }

    if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (isInput && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
      e.preventDefault();
      moveFocusDirection(e.key);
    }
  });

  document.addEventListener('mousemove', () => {
    if (player.isOpen()) player.wakeHud();
  });

  initData();
})();
