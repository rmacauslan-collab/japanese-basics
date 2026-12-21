# Japanese Basics

A small, installable Progressive Web App (PWA) for learning Japanese **hiragana** and **katakana**.

## How it teaches
- **Flashcards** — tap a character to reveal its sound and hear it spoken.
- **Quiz** — multiple-choice; you must score **80%+** to unlock the next lesson.
- **Spaced repetition (SRS)** — missed/seen cards resurface on a schedule. A "Review due" button appears on the home screen when cards are ready.
- **Audio** — uses the device's built-in Japanese text-to-speech (no audio files to ship).

All progress is saved locally in the browser (`localStorage`). No account, no server, no tracking.

## Run it locally
A PWA must be served over `http://` (not opened as a `file://`), because of the service worker.

```bash
cd japanese-basics
python3 -m http.server 8000
# then open http://localhost:8000
```

To install on a phone: open that URL in the browser and choose **Add to Home Screen**.

## Notes & limitations
- **Voice quality varies by device.** If a phone has no Japanese TTS voice installed, audio may be silent or use a fallback voice. Recorded audio could be added later for consistency.
- iOS supports PWAs but limits some features vs. native apps.
- Content is the 46 basic gojūon kana per script (no dakuten/combos yet) — that's the deliberate v1 scope.

## Standalone single-file build
`standalone/Japanese Basics.html` is a single, dependency-free copy of the app
(no service worker, no external files) — handy for opening straight from disk or
sharing as one file. **It is generated — do not edit it by hand.** Rebuild it
after changing any source file:

```bash
node build-standalone.js     # or: npm run build
```

`node build-standalone.js --check` (a.k.a. `npm run build:check`) verifies the
committed file is in sync without writing — useful in CI or a pre-commit hook so
the standalone can't silently drift from `app.js`/`kana.js`/`styles.css`.

## Files
| File | Purpose |
|------|---------|
| `index.html` | App shell |
| `styles.css` | Styling (mobile-first) |
| `kana.js` | Hiragana/katakana data, grouped into lessons |
| `app.js` | Flashcards, quiz, SRS, TTS, routing |
| `manifest.webmanifest` | PWA metadata |
| `sw.js` | Service worker (offline caching) |
| `icons/` | App icons |
| `build-standalone.js` | Generates `standalone/` from the source files |
| `standalone/` | Generated single-file build (do not edit by hand) |
