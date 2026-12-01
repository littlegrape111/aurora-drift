// Sprite assets: the Boujoy art list, generated as one pixel-art sheet and
// sliced to individual PNGs with the magenta key removed (the video asks
// for transparent-bottom assets; the image tool cannot output transparency,
// so the key is removed offline). If a file fails to load, its entry stays
// empty and the code-drawn art in render.js is used instead, so the game
// never breaks on a missing asset.
const NAMES = ['player', 'wolf', 'fire', 'pine', 'shelter', 'stake', 'rock', 'berry', 'fiber', 'workbench', 'chest', 'barrel', 'logpile'];
export const SPRITES = {};

export function loadSprites() {
  const loads = NAMES.map((name) => new Promise((resolve) => {
    const img = new Image();
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    img.onload = () => { SPRITES[name] = img; finish(); };
    img.onerror = finish;
    img.src = `assets/sprites/${name}.png`;
    setTimeout(finish, 500);
  }));
  return Promise.all(loads);
}
