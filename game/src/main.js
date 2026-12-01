// Aurora Drift — entry point. Owns the screens (title / play / paused / over),
// the fixed-timestep loop, and the ?shot= staging mode for screenshots.
import { CFG } from './config.js';
import { createWorld, stepWorld, resetWorld, daylight } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawWorld, drawHUD, drawTitle, drawGameOver, drawPaused } from './render.js';
import { stageShot } from './shots.js';
import { loadSprites } from './sprites.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CFG.VIEW_W;
canvas.height = CFG.VIEW_H;

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
const shot = params.get('shot');

const world = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();

let screen = 'title';
let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function draw(t) {
  ctx.clearRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  drawWorld(ctx, world, t);
  if (screen === 'title') drawTitle(ctx, world, t);
  else if (screen === 'over') { drawHUD(ctx, world); drawGameOver(ctx, world); }
  else if (screen === 'paused') { drawHUD(ctx, world); drawPaused(ctx); }
  else drawHUD(ctx, world);
}

function startGame() {
  resetWorld(world, seed);
  screen = 'play';
  audio.unlock();
}

function restart() {
  startGame();
}

// ---- screenshot staging mode: one deterministic frame, no loop ----
// Sprites load first (local files, fast; a 500 ms cap so a missing asset
// never blocks the frame) so staged screenshots show the real art.
if (shot) {
  const staged = stageShot(shot, world);
  screen = staged.screen;
  loadSprites().finally(() => draw(0));
  window.addEventListener('resize', () => draw(0));
} else {
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    const actions = input.readActions();

    if (actions.mute) {
      const muted = audio.toggleMute();
      world.toast = muted ? 'Muted' : 'Sound on';
      world.toastT = 1.5;
    }

    if (screen === 'title') {
      // The world lives behind the title: snow falls, day turns.
      stepWorld(world, { mx: 0, my: 0, sprint: false }, dt);
      if (actions.confirm || actions.clicked) startGame();
    } else if (screen === 'play') {
      if (actions.pause) { screen = 'paused'; }
      else {
        const before = { ...world.inv, health: world.player.health };
        const wasNight = world.night;
        const firesBefore = world.fires.length;
        const acted = actions.act;
        const ate = actions.eat;
        acc += dt;
        while (acc >= STEP) {
          stepWorld(world, actions, STEP);
          acc -= STEP;
          actions.act = false; actions.eat = false; actions.buildFire = false;
          actions.buildShelter = false; actions.buildWall = false; actions.feed = false;
        }
        const gained = world.inv.wood + world.inv.stone + world.inv.berry + world.inv.fiber
          - (before.wood + before.stone + before.berry + before.fiber);
        if (gained > 0) audio.pickup();
        else if (acted) audio.chop();
        if (ate) audio.eat();
        if (world.fires.length > firesBefore) audio.build();
        if (world.player.health < before.health) audio.bite();
        if (world.night && !wasNight) audio.howl();
        const nearFire = world.fires.some((f) => f.lit
          && Math.hypot(f.x - world.player.x, f.y - world.player.y) < 200);
        if (nearFire) audio.startCrackle();
        else audio.stopCrackle();
        if (world.over) { screen = 'over'; audio.stopCrackle(); }
      }
    } else if (screen === 'paused') {
      if (actions.pause) screen = 'play';
    } else if (screen === 'over') {
      if (actions.confirm || actions.clicked) restart();
    }
    draw(t);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') screen = 'paused';
  });
  canvas.addEventListener('mousedown', () => audio.unlock());
  window.addEventListener('keydown', () => audio.unlock(), { once: true });
  loadSprites().finally(() => requestAnimationFrame(frame));
}
