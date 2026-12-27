# Project 32 · Wave-driven piston pump

Run `npm ci` and `npm run build`, then open `index.html` in a WebGL 2 browser. It includes its scripts, 3D geometry, fonts and icons and runs offline. Vercel serves the same build from `dist/index.html`. No local server is required.

## Controls
- Choose a mode or press 1–5. Space toggles playback when a button or input does not have focus.
- Orbit with drag, zoom with scroll or pinch, and reset the view with the frame icon. The sun toggles the light CAD view. The book opens the assumptions.
- Assembly and Exploded view let you select, focus and isolate nine groups. Exploded view suppresses water and uses the playback bar for separation.
- Simulation lets you edit height, period, bore and volumetric efficiency. Changing a value resets the run. The system pauses at the 500 mL limit.
- Physics shows forces schematically and calculates the minimum lift load.
- Analysis lets you inspect displacement, velocity, delivered volume during a cycle and outlet flow. Click a graph to move the model to that phase. Export cycle samples or add measured volumes and export your trials. Trials are held in memory only. A new run does not delete them.

## Model
A point follower prescribes the vertical travel. With amplitude A, angular frequency ω and piston area S, use x = −A cos(ωt), v = Aω sin(ωt) and Q = ηᵥ S max(0, −v). Volume per cycle is 2AηᵥS. Power is based on the mean delivery rate and static head. The curves are generated analytically. The model does not solve free-surface fluid dynamics, dynamic pressure or whether return force overcomes seal friction. The 3D assembly is illustrative, not a fabrication drawing. See Model notes in the app.

## Source
- Edit `model.js` for geometry and `equations.js` for the numerical relationships.
- Edit `app.js`, `shell.html` and `design.css` for controls and appearance.
- Use `npm ci`, then `npm run build` and `npm test`. A local build also refreshes the standalone Project-32-PumpLab.html copy when present in the parent directory. The browser checks in `qa.cjs` and `export-test.cjs` use Puppeteer Core with the Chrome binary specified by CHROME32.
- Three.js, Inter and Lucide licensing notices are embedded in the HTML.
