# HANDOFF.md: who is doing what right now

Update this file when you stop working. Newest first.

## Open branches

| Branch | Owner | What |
| --- | --- | --- |
| `codex/amarise-terrace-art` | Nova | Illustration work |
| `codex/arbiter-portraits-ironfang` | Nova | Illustration work |

## 2026-12-07, Flare

**Did**
- Data check (see `CANON.md`): ids, EN/ES parity, every cross-reference and image reference are clean; seven names are shared by two entries.
- Page audit at 1280×800 and 390×844: no console errors, no missing files, no horizontal scroll.
- Added the link preview image, `og:url`, `twitter:card` and a phone icon to `index.html` (no visible change).
- Shared documents: `AGENTS.md`, `CLAUDE.md`, `CANON.md`, `DESIGN.md`, `ROADMAP.md`, `CHANGELOG.md`, `ASSETS.md`, this file.

**Found, not changed**
- First visit loads about 10 MB of uncompressed data: `entries.json` (3.3 MB), `entries_es.json` (3.4 MB, loaded even in English), `adventurers.json` (1 MB) and more. `secrets.js` downloads `entries.json` a second time under a different URL. Plan in `ROADMAP.md` #7.
- Layout shift on entry pages: 0.104 on desktop (target 0.1).
- The landing page has two `<h1>` elements.
- 207 Game Master secrets are readable in the public data (decision for Kafeii).
- 18 images are not used anywhere (`ASSETS.md`).
- `munitorum/` holds another copy of the Munitorum app.

**Nova should know**
- If you change the harbour hero, the link preview (`assets/og/kalvatar.jpg`) still shows the old crop: replace it if you want.
- The seven shared names in `CANON.md` affect what the auto-linker opens; Flare will not change them until Kafeii decides.
