# Changelog

## 14.0
- **Assets bundled:** planet and Moon textures (1k maps from threex.planets), the Natural Earth country borders, and the Bebas Neue, Barlow Condensed and IBM Plex Mono fonts (SIL OFL) are now in `assets/`. The game no longer needs the internet for its look, and the missing-file 404s are gone. `PLAY.html` embeds them all.
- **Phone fix:** on a landscape phone the mission briefing was taller than the screen and "Accept mission" could not be reached. Briefings, sheets, the title screen and other cards now scroll and shrink on short screens.
- **Phone fix:** touch handlers no longer try to cancel events that cannot be cancelled (a console error on every swipe).
- Loading toasts no longer cover the story text on the title screen.
- New `tools/test-soak.js` plays a scripted session on desktop and phone sizes and fails on any logged error or missing bundled asset.

## 13.0
- Two new missions: **The Little Rover** (Mars Pathfinder and Sojourner, 1997) and **Hard Landings** (Luna 2, Beresheet, Vikram of Chandrayaan-2), with real coordinates, database entries, last signals and quizzes. Now 23 missions and 38 machines in the Archive.
- Mission list shows a place tag (MARS, MOON, EARTH ORBIT...) on each mission.
- Star time limit now scales with the number of objectives (10 min plus 7 min per objective).
- Weekly challenge: land on this week's world for 1,500 points.
- Controls card (F1, pause menu, and once automatically after 30 s of first play).
- Gamepad test panel and an FPS cap (unlimited, 60, 30) in Settings.
- A damaged save now falls back to the latest backup instead of failing.
- Briefings carry a short accuracy and scale note.

## 12.0
**Code**
- `src/main.js` is now a small loader. The game lives in `src/game/01..17-*.js` (listed in `src/chunks.json`, loaded in order, run as one module as before). New work goes in `17-v12-pack.js`.
- `tools/build-standalone.py` joins the same chunks into `PLAY.html`.
- The 9 empty `catch` blocks now log to the in-game error log.
- Added `tools/test-boot.js` (headless smoke test) and a GitHub Action `test.yml` that runs it on every push.

**Balance**
- Pilot difficulty is moderately tougher: engines burn 2.7x more fuel than before and hull damage is 1.8x. Veteran: fuel 0.5, hull 0.6 (with its 1.6x damage). Explorer is unchanged.
- A crash now costs research points (15% of unspent on Pilot, 30% on Veteran, none on Explorer). Score is never reduced.
- The Memorial Beacon needs 6 archived signals before it can be lit.
- The mission-complete card shows what each star required.

**Comfort and help**
- Click the briefing text or press Space to show it all at once. "Later" stops the voiceover.
- Letterbox bars hide while a briefing is open.
- New Glossary section in the menu. New "Stuck-help hints" and "Photosensitive mode" settings.
- Title-screen key hint trimmed to the essentials.

**Loading and offline**
- Asset waits are shorter (borders 12 s, loading gate 20 s) when files are missing.
- `@font-face` rules for local fonts in `assets/fonts/` (see the README there).
- Offline support (`sw.js`) and an install manifest (`manifest.webmanifest`, `icon.svg`).
- Saves record `schema:12`.
- Version tag is 12.0.
