# Video Hızlandırıcı

![Manifest](https://img.shields.io/badge/manifest-v3-blue)
![License](https://img.shields.io/badge/license-MIT-green)

A small browser extension that plays any HTML5 video from 0.1x to 16x.
Plain JavaScript, no dependencies, no build step. The interface is in Turkish.

<img src="docs/popup.png" width="320" alt="Extension popup with speed slider and presets">

## Features

- Slider, +/- buttons and presets from 0.5x to 8x
- Remembers the speed per site, or uses one speed everywhere
- Keyboard shortcuts and a small on-screen speed indicator
- Works with videos inside iframes
- Can be turned off for a single site

## Shortcuts

| Key | Action |
|-----|--------|
| `S` / `D` | Slower / faster (0.25x) |
| `R` | Back to 1x, press again for the previous speed |
| `Z` / `X` | Back / forward 10 seconds |

Shortcuts are ignored while typing and can be disabled in the popup.

## Install

1. Download this repo (**Code > Download ZIP**) and extract it.
2. Open `edge://extensions` or `chrome://extensions`.
3. Turn on **Developer mode**.
4. Click **Load unpacked** and pick the folder that contains `manifest.json`.

Tested on Microsoft Edge. It uses only standard Manifest V3 APIs, so other
Chromium browsers should work too.

## Privacy

The extension makes no network requests. Settings, including the names of sites
with a saved speed, stay in the browser's local storage.

It needs access to all sites because a video can be on any page.

## Türkçe

Web sitelerindeki videoları 0.1x ile 16x arasında oynatır. Hızı site bazında
hatırlar, klavye kısayollarıyla çalışır ve hiçbir veri göndermez.

Kurmak için depoyu indirip klasöre çıkarın, `edge://extensions` sayfasında
**Geliştirici modu**nu açın ve **Paketlenmemiş öğe yükle** ile klasörü seçin.

## License

MIT
