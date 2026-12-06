# [EVA](https://github.com/abelleeye/eva)

A professional Markdown editor and developer toolbox as a Chrome extension (Manifest V3). Offline, zero permissions.

[Chrome Web Store](https://chrome.google.com/webstore/detail/eva/dcjhacinagjbejleicefnpcnbeffhihi)

![store](./image/eva_store_pic.png)

## Features

- **Markdown** (first tool): CodeMirror 6 editor, live preview with synced scrolling, GFM, KaTeX math, Mermaid diagrams, syntax highlighting, multi-document tabs, outline sidebar, find/replace, drag & drop, autosave, export to .md / HTML / PDF
- **Timestamp**: any time zone, auto-detect s / ms / us / ns, ISO 8601 / RFC 2822 / relative output
- **Image viewer**: YU12, YV12, NV12, NV21, YUYV, UYVY, RGB/BGR packed and planar, RGBA/BGRA, Gray; pixel inspector, zoom, export to PNG / JPEG / raw
- **Image / Base64**: drag, paste or choose an image; decode Base64 / data URL back to an image
- **Encode / Decode**: Base64 (and URL-safe), URL, HTML entities, Hex, Unicode, MD5, SHA-1/256/512
- **JSON**: format, minify, sort keys, validate, JSONPath, to YAML / XML / CSV, YAML to JSON
- Dark mode, Chinese / English UI

Logo by Peter Qian (钱学毅).

## Development

```bash
npm install
npm run dev        # dev server with HMR (load dist/ as unpacked extension)
npm test           # unit tests (Vitest)
npm run build      # typecheck + production build into dist/
npm run zip        # build and package eva-v<version>.zip for the Chrome Web Store
```

The previous webpack/Material-UI implementation is kept in `legacy/` for reference.

## Install offline

Run `npm run build`, open `chrome://extensions`, enable Developer mode and load the `dist` folder.

## Privacy

Eva requests no permissions and sends no data anywhere. Documents are stored only in your browser's local storage.
