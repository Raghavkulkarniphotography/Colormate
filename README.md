# Street Rush 3D

A 3D browser driving sandbox. Drive a car, bike, truck or plane through a city and knock pedestrians flying (cartoon style, no gore). Built with Three.js.

## Run it on your computer
1. Keep `index.html`, `style.css` and `game.js` in the same folder.
2. Double-click `index.html`. You need internet once, because Three.js loads from a CDN.

## Put it on GitHub (free hosting with GitHub Pages)
1. Create a new repository on github.com, e.g. `street-rush-3d`, set to Public.
2. Click "uploading an existing file", drag in all 4 files, then click Commit changes.
3. Go to Settings, then Pages. Under Source choose "Deploy from a branch", branch `main`, folder `/ (root)`, then Save.
4. After about a minute your game is live at `https://YOUR-USERNAME.github.io/street-rush-3d/`.

## Controls
- Drive: W A S D or arrow keys. Brake: Space. Boost: Shift.
- Plane: W/S throttle, A/D turn. At speed 38+ press Space to climb, Shift to dive. Low flying also hits people.
- Switch vehicle any time: keys 1 2 3 4.

## Make it work offline
Download https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js, save it next to the other files, and change the script tag in `index.html` to `<script src="three.min.js"></script>`.
