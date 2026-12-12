# RajyaKaryaHindi Offline Font Converter

<p align="center">
  <img src="icon-192.png" alt="RajyaKaryaHindi App Icon" width="96">
</p>

An offline-first Progressive Web App (PWA) for bidirectional conversion between **DevLys 010 / Kruti Dev 010** and **Unicode / Mangal** Hindi (Devanagari) text. Built with zero external dependencies for fast, reliable use on mobile and desktop—even without an internet connection.

## Screenshots

<table>
  <tr>
    <td align="center"><strong>Light Mode</strong></td>
    <td align="center"><strong>Dark Mode</strong></td>
    <td align="center"><strong>Fullscreen Editor</strong></td>
  </tr>
  <tr>
    <td><img src="screenshot-light.png" alt="RajyaKaryaHindi Light Mode" width="260"></td>
    <td><img src="screenshot-dark.png" alt="RajyaKaryaHindi Dark Mode" width="260"></td>
    <td><img src="screenshot-editor.png" alt="RajyaKaryaHindi Fullscreen Editor" width="260"></td>
  </tr>
</table>

## Features

- **Bidirectional Conversion**: Convert between **DevLys 010** and **Unicode / Mangal** with nukta, reph (`र्`), and chhotee ee (`ि`) matra handling.
- **Auto-Convert Mode**: Toggle **Auto: On/Off** in the toolbar to convert automatically as you type or paste.
- **Auto-Save Draft**: Automatically saves your current DevLys and Unicode text locally and restores it if you refresh or reopen the app.
- **Instant Undo**: Multi-step **Undo** in both the main view and fullscreen editor restores cleared, pasted, swapped, or converted text in one tap without confirmation popups.
- **One-Tap Share**: Share converted Hindi text directly via your device's native share sheet (or download as a `.txt` file on desktop browsers).
- **100% Offline PWA**: Bundled `DevLys010` web fonts (`.woff2` + `.ttf` fallback) and a cache-first service worker let the app launch and render DevLys Hindi text without internet access or system-installed fonts.
- **Fullscreen Editor**: Distraction-free editing with adjustable text sizes (`S`, `M`, `L`, `XL`), live word and character counts, **Back** to discard edits, and **Done** to save.
- **Light & Dark Themes**: Automatically follows your device theme on first visit and remembers your manual toggle choice.
- **Quick Editing Controls**: Consistent **Clear → Paste → Copy → Convert** action row, one-tap Swap, and `Tab`-to-spaces indentation support.

## Project Structure

```text
.
├── index.html               # App markup and pre-paint theme loader
├── app.css                  # Responsive light/dark theme styles
├── app.js                   # UI controls, undo history, auto-convert, share, and lock screen
├── converter.js             # DevLys 010 ↔ Unicode conversion engine
├── service-worker.js        # Offline caching (cache-first with background refresh)
├── manifest.webmanifest     # PWA install metadata
├── DevLys010.woff2          # Bundled DevLys 010 web font (modern browsers)
├── DevLys010.ttf            # Bundled DevLys 010 TrueType fallback
├── icon-180.png             # Apple touch icon (180×180)
├── icon-192.png             # Standard PWA icon (192×192)
├── icon-512.png             # High-res PWA icon (512×512)
├── icon-maskable-512.png    # Adaptive maskable icon (512×512)
├── screenshot-light.png     # Light mode screenshot
├── screenshot-dark.png      # Dark mode screenshot
└── screenshot-editor.png    # Fullscreen editor screenshot
```

## Deploying to GitHub Pages

1. Upload all files to the root of your GitHub repository.
2. Go to **Settings → Pages** in your repository.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**, select your main branch and `/ (root)`, and click **Save**.
4. Open the published HTTPS URL once while online so the service worker caches all assets for offline use.

## Installing on Your Phone

- **Android (Chrome)**: Open the site, tap the **⋮** menu, and select **Install app** (or **Add to Home screen**).
- **iPhone / iPad (Safari)**: Open the site, tap **Share**, and select **Add to Home Screen**.
