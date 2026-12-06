# Lost But Not Forgotten

## Quickest way to play
**Double-click `PLAY.html`.** It is the whole game in one file and works offline from any folder in Chrome, Edge or Firefox. No server, VS Code or Python needed.

Saves are kept per browser. If you change `src/game/` or `css/`, rebuild it with `python tools/build-standalone.py` (optional; the folder version below always works with a server).

## Publishing on GitHub Pages
Upload everything in this folder (keep the folders and `.nojekyll`), then Settings > Pages > Deploy from branch > main / root. `index.html` is the page that GitHub serves.
Note: `assets/manifest.json` here is empty; after uploading run the **Fetch game assets** workflow once (Actions tab) to fill it, or do not overwrite your existing one.

---
# Lost But Not Forgotten

A browser space-recovery game built with Three.js.

## Put it on GitHub Pages
1. Upload **everything in this folder** to the root of your repository, keeping the folders.
   The hidden `.github` folder and `.nojekyll` file matter. Dragging into the GitHub web
   uploader can skip hidden items; see "If `.github` did not upload" below.
2. In **Settings > Pages**, choose "Deploy from a branch", your main branch, folder `/ (root)`.
3. In the **Actions** tab, open **Fetch game assets** and press **Run workflow**. It downloads
   planet textures and country borders into `assets/` and commits them.
4. If the live site does not update after that bot commit, make any small commit of your own
   (or re-run the Pages deployment from the Actions tab).

The game already includes 1k planet textures, borders and fonts, so step 3 is optional. Running the workflow replaces the textures with sharper 2k ones.

### If `.github` did not upload
On GitHub choose **Add file > Create new file**, type `.github/workflows/fetch-assets.yml`
as the name, paste in the contents of that file, and commit.

## Run it on your own computer
Opening `index.html` by double-click no longer works. From this folder run
`python3 -m http.server 8000` and visit `http://localhost:8000`.
To fetch assets locally: `python3 tools/fetch-assets.py`.

## Mouse and keyboard
Drag on the view to steer; every on-screen button stays clickable. Press **Tab** to capture the
mouse instead, and Tab again to free it. Hold **Space** to lift off.

## Controller layout (changed in this version)
| Control | Action |
| --- | --- |
| Left stick | Analog thrust and strafe |
| Right stick | Look |
| A / B | Up / down |
| LB / RB | Roll left / right |
| LT | Brake |
| RT | Boost |
| X / Y | Interact / camera |
| D-pad | Throttle up and down, autopilot, labels |

Dead zone and response curve are sliders in the settings.

## Saves
Saves are stored per web address. If the new version lives at a different address from the
old one, use **Export** in the old game and **Import saves** in the new one.

## Multiplayer
The server file was not part of the upload, so the button is hidden on public sites.
If you have your `server.js`, add it under `server/`, host it on a Node host (GitHub Pages
cannot run it) and put its address in `config.js`.

## Layout
| Path | What it is |
| --- | --- |
| `index.html`, `css/` | The page and styles |
| `src/main.js`, `src/chunks.json`, `src/game/` | The game: a loader plus 17 ordered source files (they share one scope) |
| `sw.js`, `manifest.webmanifest`, `icon.svg` | Offline support and install |
| `tools/test-boot.js` | Headless smoke test (`npm i playwright`, then `node tools/test-boot.js`) |
| `CHANGELOG.md` | What changed in each version |
| `config.js` | Your deployment settings |
| `vendor/three/` | Three.js r160, so no CDN is needed for the engine |
| `assets/` | Textures and data |
| `tools/`, `.github/` | Asset download script and workflow |
