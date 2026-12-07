# MaxTalk

[![CI](https://github.com/waywardtech/maxtalk/actions/workflows/ci.yml/badge.svg)](https://github.com/waywardtech/maxtalk/actions/workflows/ci.yml)

<p align="center"><img src="app/icon-192.png" width="96" alt="MaxTalk pixel cat icon"></p>

An offline-capable, Game Boy Color-inspired pixel cat companion PWA with continuous local sound recognition and synthesized cat voices.

## What it does

- **Continuous foreground listening:** Press **A / START** once to listen continuously; sound events are grouped using a short silence boundary (up to a 3-second cap). Press **B / STOP** to release the microphone and halt playback (also pauses automatically when hidden or locked).
- **Interactive first-detection rules:** On the first detection of a sound category, listening pauses and lets you choose to ignore it or respond with contextual English, a synthesized cat voice, a written message, or a spoken message. Choices persist per device and can be edited in **Sound Setup**.
- **Local heuristics & custom triggers:** Built-in experimental heuristics for meow, purr, hiss, and double clap, plus four locally trainable spectral triggers. A 4-second cooldown and microphone-release tail prevent feedback loops.
- **100% local & offline-capable:** Synthesizes all cat voices with the Web Audio API, uses optional local `speechSynthesis` for English while keeping on-screen text authoritative, and caches all runtime assets through a service worker. No microphone audio is ever uploaded.

## Quick start

Requires Node.js 18+ (no external npm dependencies).

```bash
# Run acoustic-core and continuous-listening lifecycle tests
npm test

# Start a local preview server
npm start
```

- `app/` contains the static PWA runtime (HTML, CSS, JS, service worker, manifest, icons).
- `server.cjs` serves `app/` locally for development and testing.
- `tests/` contains the unit and listening lifecycle test suite.

## Platform notes & limits

- **iOS / iPadOS installation:** Designed as a standalone foreground PWA (`Safari Share → Add to Home Screen`), requiring HTTPS on real devices for `getUserMedia`.
- **Background audio:** Intentionally releases the microphone and stops playback when backgrounded or when the screen locks; tap **A / START** to resume.
- **Acoustic accuracy:** Meow/purr/hiss/clap detection uses lightweight spectral energy, tonality, and zero-crossing heuristics rather than an ML classifier; real-room tuning and training in **Sound Setup** improve reliability.

## License

[MIT License](LICENSE) © 2026 Daniel Teixeira-Gomes.
