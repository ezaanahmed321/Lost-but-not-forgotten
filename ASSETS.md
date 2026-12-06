# External files

## Already included
- `vendor/three/` (engine), `assets/earth/` (Earth maps), `assets/textures/` (1k planet and Moon maps), `assets/data/` (country borders), `assets/fonts/` (three font families)

## Downloaded by the "Fetch game assets" workflow (used by the game today)
| Saved as | Download link |
| --- | --- |
| `assets/textures/2k_mercury.jpg` | https://www.solarsystemscope.com/textures/download/2k_mercury.jpg |
| `assets/textures/2k_venus_atmosphere.jpg` | https://www.solarsystemscope.com/textures/download/2k_venus_atmosphere.jpg |
| `assets/textures/2k_mars.jpg` | https://www.solarsystemscope.com/textures/download/2k_mars.jpg |
| `assets/textures/2k_jupiter.jpg` | https://www.solarsystemscope.com/textures/download/2k_jupiter.jpg |
| `assets/textures/2k_saturn.jpg` | https://www.solarsystemscope.com/textures/download/2k_saturn.jpg |
| `assets/textures/2k_uranus.jpg` | https://www.solarsystemscope.com/textures/download/2k_uranus.jpg |
| `assets/textures/2k_neptune.jpg` | https://www.solarsystemscope.com/textures/download/2k_neptune.jpg |
| `assets/textures/2k_moon.jpg` | https://www.solarsystemscope.com/textures/download/2k_moon.jpg |
| `assets/data/ne_110m_admin_0_countries.geojson` | https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson |

If a download fails in the workflow, fetch it by hand, save it under the name above and add
that path to the list in `assets/manifest.json`, like `{"files": ["assets/textures/2k_mars.jpg"]}`.

## For later stages (not used by the game yet, no need to add them now)
| Need | Source | Terms |
| --- | --- | --- |
| Moon colour and height | https://svs.gsfc.nasa.gov/4720 | Credit NASA Scientific Visualization Studio |
| Star sky | https://svs.gsfc.nasa.gov/4851 | Credit NASA/Goddard SVS and ESA/Gaia/DPAC |
| Spacecraft models | https://github.com/nasa/NASA-3D-Resources | NASA usage guidelines |
| Materials and lighting | https://polyhaven.com | CC0 |
| Sound effects | https://www.kenney.nl/assets/sci-fi-sounds | CC0 |
| Menu sounds | https://kenney.nl/assets/interface-sounds | Check the page |
| Star catalogue | https://www.astronexus.com/projects/hyg | CC BY-SA 4.0 |
| Planet positions | https://github.com/cosinekitty/astronomy | Check the licence file |
| Satellite orbits | https://github.com/shashwatak/satellite-js | MIT |
| Fonts | https://fonts.google.com | Usually SIL OFL |
