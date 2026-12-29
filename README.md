# Project 32 · Wave-driven piston pump

![Project 32 poster, Pumped by the Waves: labelled pump, four steps of how it works, free body diagrams and simulated flow graph](poster.png)

Run `npm ci` and `npm run build`, then open `index.html` in a WebGL 2 browser. It includes its scripts, 3D geometry, fonts and icons and runs offline. Vercel serves the same build from `dist/index.html`. No local server is required.

## Controls
- Choose a mode or press 1–5. Space toggles playback when a button or input does not have focus.
- Orbit with drag, zoom with scroll or pinch, and reset the view with the frame icon. The sun toggles the light CAD view. The book opens the assumptions.
- Assembly and Exploded view let you select, focus and isolate nine groups. Exploded view suppresses water and uses the playback bar for separation.
- Simulation lets you edit wave height, period, moving mass, bore, lift, friction and volumetric efficiency, or load one of six experiments. Changing a value resets the run. The system pauses at the 500 mL limit.
- Physics shows the live size of each force, Newton's second law for both strokes, the piston load and the energy per wave.
- Analysis lets you inspect displacement, velocity, delivered volume during a cycle and outlet flow, and plot mean flow against any setting. Click a graph to move the model to that phase. Export cycle samples or add measured volumes and export your trials. Trials are held in memory only. A new run does not delete them.

## Model
The wave prescribes only the water level at the float. The float's motion is solved from its forces: buoyancy, weight mg, water load ρgHS on delivery, friction, water drag, hose and valve losses, and the inertia of the float and the moving water. On delivery, mg − Fb − ρgHS − f − (losses and drag) = ma. `integrate` in `equations.js` steps this for several waves and keeps one settled cycle, which `solve` interpolates. Flow is Q = ηᵥ S max(0, −v).

`npm test` checks conservation of volume and energy, valve timing, the flow integral and agreement with a separate Python model of the same pump. Friction, drag, added mass and efficiency are estimates. The model does not solve free-surface fluid dynamics. The 3D assembly is illustrative, not a fabrication drawing. See Model notes in the app.

## Source
- Edit `model.js` for geometry and `equations.js` for the numerical relationships.
- Edit `app.js`, `shell.html` and `design.css` for controls and appearance.
- Use `npm ci`, then `npm run build` and `npm test`. A local build also refreshes the standalone Project-32-PumpLab.html copy when present in the parent directory. The browser checks in `qa.cjs` and `export-test.cjs` use Puppeteer Core with the Chrome binary specified by CHROME32.
- Three.js, Inter and Lucide licensing notices are embedded in the HTML.
