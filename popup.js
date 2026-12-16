const DEFAULTS = {
  mode: 'site',
  globalSpeed: null,
  sites: {},
  step: 0.25,
  overlay: true,
  keys: true,
  enforce: false,
  disabledSites: [],
  v: 2
};
const MIN = 0.1, MAX = 16;
const PRESETS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4, 8];

const $ = id => document.getElementById(id);
let settings = { ...DEFAULTS };
let host = null;

const clamp = v => Math.min(MAX, Math.max(MIN, Math.round(v * 100) / 100));

// Slider logaritmik: 0..100  ->  0.25x..16x
const sliderToSpeed = x => {
  const raw = 0.25 * Math.pow(64, x / 100);
  const step = raw < 2 ? 0.05 : raw < 4 ? 0.1 : 0.25;
  return clamp(Math.round(raw / step) * step);
};
const speedToSlider = s => 100 * Math.log(Math.max(0.25, s) / 0.25) / Math.log(64);

function current() {
  if (settings.mode === 'site' && host) {
    const s = settings.sites[host];
    return typeof s === 'number' ? s : 1;
  }
  return typeof settings.globalSpeed === 'number' ? settings.globalSpeed : 1;
}

function save() {
  chrome.storage.local.set({ settings });
}

function setSpeed(v) {
  v = clamp(v);
  if (settings.mode === 'site' && host) {
    settings.sites = { ...settings.sites, [host]: v };
  } else {
    settings.globalSpeed = v;
  }
  save();
  render();
}

function render() {
  const s = current();
  $('value').textContent = (Math.round(s * 100) / 100) + '×';
  $('slider').value = speedToSlider(s);
  $('host').textContent = host ? host : 'Bu sayfada yalnızca tüm siteler modu kullanılabilir';

  const siteMode = settings.mode === 'site' && host;
  $('modeSite').classList.toggle('active', !!siteMode);
  $('modeGlobal').classList.toggle('active', !siteMode);
  $('modeSite').disabled = !host;

  document.querySelectorAll('#presets button').forEach(b => {
    b.classList.toggle('active', Math.abs(parseFloat(b.dataset.v) - s) < 0.001);
  });

  $('disabled').checked = !!(host && settings.disabledSites.includes(host));
  $('disabled').disabled = !host;
  $('overlay').checked = settings.overlay;
  $('keys').checked = settings.keys;
  $('enforce').checked = settings.enforce;
}

async function init() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url) {
      const u = new URL(tab.url);
      if (u.protocol === 'http:' || u.protocol === 'https:') host = u.hostname;
    }
  } catch (e) { /* yoksay */ }

  const r = await chrome.storage.local.get('settings');
  const s0 = r.settings;
  settings = { ...DEFAULTS, ...(s0 || {}), sites: { ...((s0 && s0.sites) || {}) } };
  settings.disabledSites = Array.isArray(settings.disabledSites) ? settings.disabledSites.slice() : [];
  if (!s0 || !(s0.v >= 2)) { settings.enforce = false; settings.v = 2; }
  if (!host) settings.mode = 'global';

  const wrap = $('presets');
  PRESETS.forEach(p => {
    const b = document.createElement('button');
    b.textContent = p + '×';
    b.dataset.v = p;
    b.addEventListener('click', () => setSpeed(p));
    wrap.appendChild(b);
  });

  $('minus').addEventListener('click', () => setSpeed(current() - settings.step));
  $('plus').addEventListener('click', () => setSpeed(current() + settings.step));
  $('slider').addEventListener('input', e => setSpeed(sliderToSpeed(parseFloat(e.target.value))));

  $('modeSite').addEventListener('click', () => { if (host) { settings.mode = 'site'; save(); render(); } });
  $('modeGlobal').addEventListener('click', () => { settings.mode = 'global'; save(); render(); });

  ['overlay', 'keys', 'enforce'].forEach(k => {
    $(k).addEventListener('change', e => { settings[k] = e.target.checked; save(); });
  });

  $('disabled').addEventListener('change', e => {
    if (!host) return;
    const set = new Set(settings.disabledSites);
    if (e.target.checked) set.add(host); else set.delete(host);
    settings.disabledSites = [...set];
    save();
    render();
  });

  render();
}

init();
