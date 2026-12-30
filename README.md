# Project 32 · Wave-driven piston pump

**A pump that lifts water using waves, with no motor.** This is our Applied Physics project at NST × S-VYASA, Bangalore: a 3D simulation where you can change the waves and the pump, and see what the physics does.

### [▶ Open the live simulation](https://pumplab-three.vercel.app)

![Project 32 poster: labelled pump, four steps of how it works, free body diagrams and a graph of simulated flow](poster.png)

## How it works

1. **The wave rises.** Buoyancy lifts the float and the piston. Pressure in the barrel drops, the inlet valve opens and water enters.
2. **The wave falls.** The weight of the float pushes the piston down. The inlet valve shuts, the outlet valve opens and water goes up to the cup.

> Buoyancy lifts it. Weight pumps it.

The two one-way valves make sure water only moves from the tank to the cup.

## The physics

The app doesn't play a fixed animation. It solves Newton's second law for the float in very small time steps.

**Float falling, water delivered**

```math
mg - F_b - \rho g H A - f = ma
```

**Float rising, water drawn in**

```math
F_b - mg - f = ma
```

Here $m$ is the moving mass, $F_b$ is buoyancy, $H$ is the lift height, $A$ is the piston area and $f$ is friction. The code also includes water drag, hose and valve losses, and the inertia of the moving water.

| Our design | Value |
| --- | --- |
| Moving mass | 350 g (weight 3.43 N) |
| Water load $\rho g H A$ | 1.13 N |
| Friction (estimated) | 0.50 N |
| Piston bore | 32.4 mm |
| Lift | 140 mm |
| Waves | 50 mm high, one every 1.1 s |

The weight of 3.43 N is about twice the 1.63 N needed to beat the water load and friction, so the pump delivers water.

## What we found

These are simulated results. Each experiment changes one thing from the normal pump, and all six are in the **Simulation** tab.

| Experiment | Change | Piston stroke | Flow |
| --- | --- | ---: | ---: |
| Normal pump | none | 38.6 mm | **1.39 L/min** |
| Faster waves | one every 0.8 s | 29.8 mm | 1.47 L/min |
| Cup too high | 250 mm lift | 26.2 mm | 0.94 L/min |
| Bigger piston | 45 mm bore | 9.8 mm | 0.68 L/min |
| Float too light | 100 g | 5.1 mm | 0.18 L/min |
| Tiny waves | 12 mm high | 0 mm | 0.00 L/min |

**A bigger piston doesn't always pump more.** It holds more water, but it also has a bigger load, so its stroke gets shorter. About 32 mm works best for our pump.

## Using the app

[![PumpLab showing the 3D pump with its parts labelled](preview.jpg)](https://pumplab-three.vercel.app)

| Tab | What you can do |
| --- | --- |
| **1 Assembly** | Look at the nine parts and select any one |
| **2 Exploded view** | Pull the pump apart |
| **3 Simulation** | Change the wave, float, piston, lift and friction, or run an experiment. Each one shows why it happens, its downside and how to fix it |
| **4 Physics** | See every force as an arrow on the pump, the equations and the energy per wave. **Explain one wave** plays in slow motion and stops at four key moments |
| **5 Analysis** | Read the graphs, export data as CSV and compare with your own measurements |

Press `1` to `5` to change tabs and `Space` to play or pause. Drag to turn the model and scroll to zoom.

## Run it on your computer

You need [Node.js](https://nodejs.org) and a browser with WebGL 2.

```bash
git clone https://github.com/adhithyapandiri-a11y/pumplab.git
cd pumplab
npm ci
npm run build
```

Then open `index.html`. It works offline and needs no server.

To check the physics, run:

```bash
npm test
```

This tests 108 combinations of settings for conservation of volume and energy, valve timing and flow, and compares the results with a separate Python model.

## Files

| File | Purpose |
| --- | --- |
| `equations.js` | The physics: forces, motion and flow |
| `model.js` | The 3D pump, tank and water |
| `app.js` | Controls, graphs and experiments |
| `shell.html`, `design.css` | Page layout and style |
| `test.cjs` | Physics tests |
| `build.cjs` | Builds the single-file app |

Vercel runs the tests and builds the app from this repository.

## Limits

- The results come from a simulation. We haven't measured them on a real pump.
- Friction, water drag, added mass and the 20% loss to leaks are estimates.
- The wave height is set at the float. The app doesn't solve the full motion of the water in the tank.
- The 3D model shows how the pump works. It isn't a drawing to build from.

## Team Timeless

- Venkata Vishaleswar Reddy Kandula
- Sujal Jangde
- Adhithya Pandiri

## Reference

Fraenkel, P. L. (1986). [*Water Lifting Devices*](https://www.fao.org/4/ah810e/AH810E00.htm). FAO Irrigation and Drainage Paper 43.

Built with [Three.js](https://threejs.org), [Inter](https://rsms.me/inter/) and [Lucide](https://lucide.dev).
