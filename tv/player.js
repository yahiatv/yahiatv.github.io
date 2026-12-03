(function (root) {
  const HISTORY_KEY = 'yahia_webos_history_v1';

  class YahiaTvPlayer {
    constructor(options) {
      this.overlay = options.overlay;
      this.video = options.video;
      this.embedEl = options.embedEl;
      this.hud = options.hud;
      this.titleEl = options.titleEl;
      this.subEl = options.subEl;
      this.statusEl = options.statusEl;
      this.seekFill = options.seekFill;
      this.seekTrack = options.seekTrack;
      this.timeEl = options.timeEl;
      this.playPauseBtn = options.playPauseBtn;
      this.muteBtn = options.muteBtn;
      this.sourceBtn = options.sourceBtn;
      this.onClose = options.onClose || (() => {});
      this.onToast = options.onToast || (() => {});

      this.hls = null;
      this.idleTimer = null;
      this.activeItem = null;
      this.streams = [];
      this.embeds = [];
      this.streamIndex = 0;
      this.isLive = false;
      this.lastSaveMs = 0;

      this.bindVideoEvents();
    }

    bindVideoEvents() {
      if (!this.video) return;
      this.video.addEventListener('playing', () => {
        this.setStatus('');
        this.updatePlayPauseLabel();
      });
      this.video.addEventListener('waiting', () => {
        this.setStatus('Mise en mémoire tampon…');
      });
      this.video.addEventListener('pause', () => {
        this.updatePlayPauseLabel();
        this.saveProgress();
      });
      this.video.addEventListener('timeupdate', () => {
        this.updateProgressUi();
        if (!this.isLive && Date.now() - this.lastSaveMs > 5000) {
          this.saveProgress();
        }
      });
      this.video.addEventListener('error', () => {
        if (!this.video.src && !this.hls) return;
        this.handleStreamFailure('Erreur de lecture du flux');
      });
      if (this.seekTrack) {
        this.seekTrack.addEventListener('click', (e) => {
          if (this.isLive || !this.video.duration) return;
          const rect = this.seekTrack.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          this.video.currentTime = ratio * this.video.duration;
        });
      }
    }

    setStatus(msg) {
      if (!this.statusEl) return;
      if (!msg) {
        this.statusEl.classList.add('is-hidden');
        this.statusEl.textContent = '';
      } else {
        this.statusEl.textContent = msg;
        this.statusEl.classList.remove('is-hidden');
      }
    }

    isOpen() {
      return this.overlay && !this.overlay.classList.contains('is-hidden');
    }

    wakeHud() {
      if (!this.hud) return;
      this.hud.classList.remove('is-idle');
      if (this.idleTimer) clearTimeout(this.idleTimer);
      this.idleTimer = setTimeout(() => {
        if (this.video && !this.video.paused) {
          this.hud.classList.add('is-idle');
        }
      }, 4500);
    }

    showNativeMode(showNative) {
      if (this.video) this.video.style.display = showNative ? 'block' : 'none';
      if (this.embedEl) {
        this.embedEl.style.display = showNative ? 'none' : 'block';
        this.embedEl.classList.toggle('is-hidden', showNative);
      }
    }

    open(config) {
      this.activeItem = config.item;
      this.streams = Array.isArray(config.streams) ? config.streams.filter((s) => s && s.url) : [];
      this.embeds = Array.isArray(config.embeds) ? config.embeds.filter((e) => e && e.src) : [];
      this.streamIndex = 0;
      this.isLive = Boolean(config.isLive);

      if (this.titleEl) this.titleEl.textContent = config.title || 'Lecture';
      if (this.subEl) {
        this.subEl.textContent = config.subtitle || (this.isLive ? 'TV en direct' : 'VOD HD');
      }

      if (this.overlay) {
        this.overlay.classList.remove('is-hidden');
      }
      this.wakeHud();

      if (this.streams.length > 0) {
        this.showNativeMode(true);
        this.playCurrentStream(config.resumeSec || 0);
      } else if (this.embeds.length > 0) {
        this.playEmbed(0);
      } else {
        this.showNativeMode(true);
        this.setStatus('Aucune source vidéo disponible pour ce titre.');
      }

      if (this.playPauseBtn) this.playPauseBtn.focus();
    }

    playEmbed(idx) {
      this.destroyHls();
      if (this.video) {
        this.video.pause();
        this.video.removeAttribute('src');
        this.video.load();
      }
      const embed = this.embeds[idx];
      if (!embed || !this.embedEl) return;
      this.showNativeMode(false);
      this.setStatus(`Lecteur ${embed.label || idx + 1}…`);
      this.embedEl.src = embed.src;
      if (this.sourceBtn) {
        this.sourceBtn.textContent = embed.label || `Lecteur ${idx + 1}`;
      }
      setTimeout(() => this.setStatus(''), 1800);
    }

    playCurrentStream(resumeSec = 0) {
      this.destroyHls();
      if (this.embedEl) this.embedEl.src = 'about:blank';
      this.showNativeMode(true);

      const stream = this.streams[this.streamIndex];
      if (!stream) {
        if (this.embeds.length > 0) {
          this.playEmbed(0);
          return;
        }
        this.setStatus('Toutes les sources ont échoué sur ce flux.');
        return;
      }

      this.updateSourceButton();
      this.setStatus(`Connexion à ${stream.label || 'source vidéo'}…`);
      const url = stream.url;
      const isHls = stream.type === 'hls' || /\.m3u8(\?|$)/i.test(url) || url.includes('format=m3u8');

      if (isHls && typeof root.Hls !== 'undefined' && root.Hls.isSupported()) {
        this.hls = new root.Hls({
          enableWorker: true,
          lowLatencyMode: this.isLive,
          backBufferLength: 60,
          manifestLoadingTimeOut: 18000,
          fragLoadingTimeOut: 18000,
        });
        this.hls.loadSource(url);
        this.hls.attachMedia(this.video);
        this.hls.on(root.Hls.Events.MANIFEST_PARSED, () => {
          if (resumeSec > 5 && !this.isLive) {
            this.video.currentTime = resumeSec;
          }
          this.video.play().catch(() => {});
        });
        this.hls.on(root.Hls.Events.ERROR, (_ev, data) => {
          if (data && data.fatal) {
            this.handleStreamFailure(`Flux indisponible (${data.details || 'réseau'})`);
          }
        });
      } else {
        this.video.src = url;
        this.video.load();
        if (resumeSec > 5 && !this.isLive) {
          this.video.addEventListener(
            'loadedmetadata',
            () => {
              if (this.video.duration && resumeSec < this.video.duration - 10) {
                this.video.currentTime = resumeSec;
              }
            },
            { once: true }
          );
        }
        this.video.play().catch(() => {
          this.setStatus('Appuyez sur Lecture (OK) pour démarrer la vidéo.');
        });
      }
    }

    handleStreamFailure(reason) {
      if (this.streamIndex + 1 < this.streams.length) {
        this.streamIndex += 1;
        this.setStatus(`Basculement vers serveur ${this.streamIndex + 1}/${this.streams.length}…`);
        this.playCurrentStream(0);
      } else if (this.embeds.length > 0) {
        this.playEmbed(0);
      } else {
        this.setStatus(`${reason}. Changez de source ou de chaîne.`);
      }
    }

    cycleSource() {
      const total = this.streams.length + this.embeds.length;
      if (total <= 1) {
        this.onToast('Une seule source disponible pour ce média.');
        return;
      }
      this.streamIndex = (this.streamIndex + 1) % total;
      this.wakeHud();
      if (this.streamIndex < this.streams.length) {
        this.playCurrentStream(this.isLive ? 0 : this.video.currentTime || 0);
      } else {
        this.playEmbed(this.streamIndex - this.streams.length);
      }
    }

    updateSourceButton() {
      if (!this.sourceBtn) return;
      const total = this.streams.length + this.embeds.length;
      const cur = this.streams[this.streamIndex];
      this.sourceBtn.textContent =
        total > 1 ? `Source ${this.streamIndex + 1}/${total}` : cur?.label || 'Source 1';
    }

    togglePlay() {
      if (!this.video) return;
      this.wakeHud();
      if (this.video.paused) {
        this.video.play().catch(() => {});
      } else {
        this.video.pause();
      }
    }

    seekBy(deltaSec) {
      if (!this.video || this.isLive || !Number.isFinite(this.video.duration)) return;
      this.wakeHud();
      this.video.currentTime = Math.max(0, Math.min(this.video.duration, (this.video.currentTime || 0) + deltaSec));
    }

    toggleMute() {
      if (!this.video) return;
      this.wakeHud();
      this.video.muted = !this.video.muted;
      if (this.muteBtn) {
        this.muteBtn.textContent = this.video.muted ? 'Son coupé' : 'Son activé';
      }
    }

    toggleFullscreen() {
      this.wakeHud();
      const target = this.overlay || document.documentElement;
      if (!document.fullscreenElement && target.requestFullscreen) {
        target.requestFullscreen().catch(() => {});
      } else if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }

    updatePlayPauseLabel() {
      if (!this.playPauseBtn || !this.video) return;
      this.playPauseBtn.textContent = this.video.paused ? '▶ Lecture' : '⏸ Pause';
    }

    updateProgressUi() {
      if (!this.video) return;
      if (this.isLive) {
        if (this.seekFill) this.seekFill.style.width = '100%';
        if (this.timeEl) this.timeEl.textContent = 'EN DIRECT';
        return;
      }
      const cur = this.video.currentTime || 0;
      const dur = this.video.duration || 0;
      const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
      if (this.seekFill) this.seekFill.style.width = `${pct.toFixed(1)}%`;
      if (this.timeEl) {
        this.timeEl.textContent = `${formatTime(cur)} / ${dur > 0 ? formatTime(dur) : '--:--'}`;
      }
    }

    saveProgress() {
      if (!this.activeItem || this.isLive || !this.video || !this.video.duration) return;
      this.lastSaveMs = Date.now();
      const cur = Math.floor(this.video.currentTime || 0);
      const dur = Math.floor(this.video.duration || 0);
      if (cur < 5 || dur <= 0) return;

      try {
        const raw = localStorage.getItem(HISTORY_KEY);
        const list = raw ? JSON.parse(raw) : [];
        const filtered = Array.isArray(list) ? list.filter((e) => e.id !== this.activeItem.id) : [];
        filtered.unshift({
          ...this.activeItem,
          positionSec: cur,
          durationSec: dur,
          updatedAt: Date.now(),
        });
        localStorage.setItem(HISTORY_KEY, JSON.stringify(filtered.slice(0, 20)));
      } catch (_) {}
    }

    destroyHls() {
      if (this.hls) {
        try {
          this.hls.destroy();
        } catch (_) {}
        this.hls = null;
      }
    }

    close() {
      this.saveProgress();
      this.destroyHls();
      if (this.embedEl) this.embedEl.src = 'about:blank';
      this.showNativeMode(true);
      if (this.video) {
        this.video.pause();
        this.video.removeAttribute('src');
        this.video.load();
      }
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      if (this.overlay) this.overlay.classList.add('is-hidden');
      this.setStatus('');
      this.onClose();
    }
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(rem)}` : `${pad(m)}:${pad(rem)}`;
  }

  root.YahiaTvPlayer = YahiaTvPlayer;
})(typeof globalThis !== 'undefined' ? globalThis : this);
