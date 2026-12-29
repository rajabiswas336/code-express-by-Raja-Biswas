# Code Express

A Python visualizer for children. They write real Python, press **Go!**, and a little train drives
through the code line by line. It runs in the browser: no accounts, no server, no tracking.

- **Track map**: every line is a station, a loop is a loop of track, `if` is a switch, a function is its own short line.
- **Signals**: at `if` and `while` the train stops, compares both sides, shows True or False, and lights up the track it will take.
- **Boxes**: what the program remembers. Lists are trains with numbered wagons.
- **Board**: what the program prints.
- **Paper**: what `turtle` draws.
- **The driver** explains every stop in plain words, and can read them out loud.
- 15 starter rides, each with a mission and a stamp.

## Run it

```
npm install
npm run dev
```

Then open http://localhost:5180.

## Check it

`npm test` runs every starter ride, every mission and the usual beginner mistakes through the real
Python engine. `npm test -- rocket` prints one ride stop by stop.

## Put it online

`npm run build` makes a `dist/` folder (about 15 MB, most of it Python itself). Upload its contents to
any static host. On Vercel, import this repository as a new project; the default Vite settings work.

## Where things are

| File | What it does |
| --- | --- |
| `src/rides.js` | The starter programs and missions. Add your own here. |
| `public/python/tracer.py` | Runs a program, records every stop, writes the explanations and friendly errors. |
| `public/python/turtle.py` | The drawing turtle. |
| `src/lib/layout.js` | Turns a program into railway track. |
| `src/lib/worlds.js` | The four worlds, and what scenery grows in each. The drawings are in `src/components/Scenery.jsx`. |
| `src/lib/parcels.js` | Decides which values fly between the boxes, the train and the board. |
| `src/components/` | The screen: map, boxes, board, paper, driver, controls. |

Python in the browser is [Pyodide](https://pyodide.org). `scripts/copy-python.mjs` copies it from
`node_modules` into `public/pyodide` before each run or build, so that folder is not in git.
