# Screenshots — how to take the 4 real renders

The game stages each scene for you. No editing, no compositing: open the
URL, take the screenshot, save it under `screenshots/` with the name below.

## Setup (on the Windows PC, once)

1. Pull this repo: `git clone https://github.com/littlegrape111/aurora-drift` (or `git pull` if already cloned).
2. `cd aurora-drift` and run `node serve.ts` — it serves the game at http://localhost:8080.
   (Node is already installed. Do NOT edit any code — only run and screenshot.)
3. Open Chrome to http://localhost:8080 and press F11 for fullscreen, or size
   the window to exactly 1280x720. The game canvas is 1280x720.

## The 4 shots

For each row: open the URL, wait 1 second for the scene to settle, then
screenshot with Chrome DevTools: press F12, then Ctrl+Shift+P, type
"Capture screenshot", press Enter. It saves a PNG of the viewport.

| File | URL | Must show |
|---|---|---|
| `1-cover.jpg` | http://localhost:8080/?shot=cover&seed=1 | Night: lit campfire, lean-to and palisade, wolves circling the firelight, health/hunger/warmth bars, 6-slot backpack — the cover, everything at once |
| `2-day.jpg` | http://localhost:8080/?shot=day&seed=1 | Daytime: player gathering, health/hunger/warmth bars, backpack with wood/stone/berries/fiber |
| `3-night.jpg` | http://localhost:8080/?shot=night&seed=7 | Night in a different world: lit campfire, aurora, wolves circling outside the firelight |
| `4-end.jpg` | http://localhost:8080/?shot=end&seed=1 | Game-over screen with days survived and score, campfire + lean-to built |

## Saving

- Each file must be a PNG or JPEG, at most 256 KiB, long side at most 1280 px,
  short side at least 480 px. At 1280x720 the size is right; only the file
  size needs checking.
- DevTools saves PNGs. If a PNG is over 256 KiB, open it in Paint and
  "Save as" JPEG (quality is fine at default) and check it stays under 256 KiB.
- Put the 4 files in the repo's `screenshots/` folder with exactly the names
  above. The first by name (`1-start.jpg`) is the cover — do not rename.
- Send the 4 files back (or push them to the repo) and the entry can be
  submitted. Do NOT take screenshots of any other game or reuse old images.
