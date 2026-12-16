(() => {
  'use strict';
  if (window.__vhLoaded) return;
  window.__vhLoaded = true;

  const DEFAULTS = {
    mode: 'site',        // 'site' = site bazlı, 'global' = tüm siteler
    globalSpeed: null,   // null = dokunma
    sites: {},
    step: 0.25,
    overlay: true,
    keys: true,
    enforce: false,
    disabledSites: [],
    v: 2
  };
  const MIN = 0.1, MAX = 16;

  let settings = { ...DEFAULTS };
  let overlayEl = null;
  let overlayTimer = null;
  let lastVideo = null;
  let lastNonOne = 2;

  const host = topHost();

  function topHost() {
    try {
      if (window === window.top) return location.hostname;
      const ao = location.ancestorOrigins;
      if (ao && ao.length) return new URL(ao[ao.length - 1]).hostname;
    } catch (e) { /* yoksay */ }
    return location.hostname;
  }

  const clamp = v => Math.min(MAX, Math.max(MIN, Math.round(v * 100) / 100));

  function isDisabled() {
    return Array.isArray(settings.disabledSites) && settings.disabledSites.includes(host);
  }

  function targetSpeed() {
    if (isDisabled()) return null;
    if (settings.mode === 'site') {
      const s = settings.sites && settings.sites[host];
      return typeof s === 'number' ? s : null;
    }
    return typeof settings.globalSpeed === 'number' ? settings.globalSpeed : null;
  }

  function apply(v) {
    const t = targetSpeed();
    if (t == null || !(v instanceof HTMLVideoElement) || v.__vhEnded) return;
    if (Math.abs(v.playbackRate - t) > 0.001) v.playbackRate = t;
  }

  function applyAll() {
    document.querySelectorAll('video').forEach(apply);
  }

  function save() {
    try { chrome.storage.local.set({ settings }); } catch (e) { /* eklenti yeniden yüklendi */ }
  }

  function setSpeed(v) {
    v = clamp(v);
    if (settings.mode === 'site') {
      settings.sites = { ...settings.sites, [host]: v };
    } else {
      settings.globalSpeed = v;
    }
    save();
    applyAll();
    return v;
  }

  function pickVideo() {
    const vids = [...document.querySelectorAll('video')].filter(v => {
      const r = v.getBoundingClientRect();
      return r.width > 50 && r.height > 50 &&
        r.bottom > 0 && r.right > 0 &&
        r.top < innerHeight && r.left < innerWidth;
    });
    if (!vids.length) return lastVideo && document.contains(lastVideo) ? lastVideo : null;
    vids.sort((a, b) => {
      if (a.paused !== b.paused) return a.paused ? 1 : -1;
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      return rb.width * rb.height - ra.width * ra.height;
    });
    return vids[0];
  }

  function showOverlay(v, text) {
    if (!settings.overlay || !v) return;
    if (!overlayEl) {
      overlayEl = document.createElement('div');
      overlayEl.className = '__vh-overlay';
    }
    const fs = document.fullscreenElement;
    const parent = fs && fs.tagName !== 'VIDEO' ? fs : document.documentElement;
    if (overlayEl.parentNode !== parent) parent.appendChild(overlayEl);
    const r = v.getBoundingClientRect();
    overlayEl.style.left = Math.max(8, r.left + 12) + 'px';
    overlayEl.style.top = Math.max(8, r.top + 12) + 'px';
    overlayEl.textContent = text;
    overlayEl.classList.add('show');
    clearTimeout(overlayTimer);
    overlayTimer = setTimeout(() => overlayEl && overlayEl.classList.remove('show'), 1200);
  }

  const fmt = n => (Math.round(n * 100) / 100).toString() + '×';

  // Video olayları (capture ile dinamik eklenen videoları da yakalar)
  ['loadstart', 'loadedmetadata', 'canplay', 'play', 'playing'].forEach(ev => {
    document.addEventListener(ev, e => {
      if (e.target instanceof HTMLVideoElement) {
        lastVideo = e.target;
        if (ev === 'loadstart' || ev === 'loadedmetadata' || ev === 'play') e.target.__vhEnded = false;
        apply(e.target);
      }
    }, true);
  });

  // Video bitince hızı 1x'e al ve siteyi karıştırma (otomatik sonraki video için)
  document.addEventListener('ended', e => {
    const v = e.target;
    if (!(v instanceof HTMLVideoElement)) return;
    v.__vhEnded = true;
    if (targetSpeed() != null && v.playbackRate !== 1) v.playbackRate = 1;
  }, true);

  // Site hızı sıfırlarsa geri uygula (sonsuz döngüye karşı korumalı)
  document.addEventListener('ratechange', e => {
    const v = e.target;
    if (!(v instanceof HTMLVideoElement) || !settings.enforce || v.__vhEnded) return;
    const t = targetSpeed();
    if (t == null || Math.abs(v.playbackRate - t) < 0.001) return;
    const now = Date.now();
    if (now - (v.__vhWin || 0) > 2000) { v.__vhWin = now; v.__vhCnt = 0; }
    if (++v.__vhCnt > 5) return;
    setTimeout(() => apply(v), 30);
  }, true);

  // Klavye kısayolları
  window.addEventListener('keydown', e => {
    if (!settings.keys || isDisabled()) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const el = e.target;
    if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
    if (!['KeyS', 'KeyD', 'KeyR', 'KeyZ', 'KeyX'].includes(e.code)) return;

    const v = pickVideo();
    if (!v) return;
    lastVideo = v;

    const cur = targetSpeed() ?? v.playbackRate;
    let handled = true;

    switch (e.code) {
      case 'KeyS': {
        const n = setSpeed(cur - settings.step);
        showOverlay(v, fmt(n));
        break;
      }
      case 'KeyD': {
        const n = setSpeed(cur + settings.step);
        showOverlay(v, fmt(n));
        break;
      }
      case 'KeyR': {
        let n;
        if (Math.abs(cur - 1) > 0.001) { lastNonOne = cur; n = setSpeed(1); }
        else { n = setSpeed(lastNonOne); }
        showOverlay(v, fmt(n));
        break;
      }
      case 'KeyZ':
        v.currentTime = Math.max(0, v.currentTime - 10);
        showOverlay(v, '−10 sn');
        break;
      case 'KeyX':
        v.currentTime = Math.min(v.duration || Infinity, v.currentTime + 10);
        showOverlay(v, '+10 sn');
        break;
      default:
        handled = false;
    }
    if (handled) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);

  // Ayarları yükle ve değişiklikleri izle
  function merge(s) {
    const m = { ...DEFAULTS, ...(s || {}), sites: { ...((s && s.sites) || {}) } };
    m.disabledSites = Array.isArray(m.disabledSites) ? m.disabledSites.slice() : [];
    if (!s || !(s.v >= 2)) { m.enforce = false; m.v = 2; }
    return m;
  }

  try {
    chrome.storage.local.get('settings', r => {
      settings = merge(r.settings);
      applyAll();
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.settings) {
        const was = isDisabled();
        settings = merge(changes.settings.newValue);
        if (!was && isDisabled()) {
          document.querySelectorAll('video').forEach(v => { v.playbackRate = 1; });
        } else {
          applyAll();
        }
      }
    });
  } catch (e) { /* yoksay */ }

  document.addEventListener('DOMContentLoaded', applyAll);
})();
