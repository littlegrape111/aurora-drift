// Aurora Drift — the world: generation, day/night, needs, gathering, building,
// wolves. Pure simulation, no DOM: main.js drives it, render.js draws it,
// shots.js stages it. Every number comes from config.js.
import { CFG } from './config.js';
import { mulberry32, range, int } from './random.js';

const TAU = Math.PI * 2;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

// A resource node. kind: pine | rock | berry | fiber. hp counts chops left
// on a pine; berries regrow each morning; stumps and bare bushes stay put.
function makeResource(rand, kind, x, y) {
  const node = { kind, x, y, hp: kind === 'pine' ? CFG.PINE_HITS : 1, ready: true, sway: rand() * TAU };
  if (kind === 'pine') node.size = range(rand, 26, 40);
  if (kind === 'rock') node.size = range(rand, 14, 24);
  if (kind === 'berry') node.size = range(rand, 18, 26);
  if (kind === 'fiber') node.size = range(rand, 12, 18);
  return node;
}

function scatter(rand, world, kind, count, minGap) {
  let placed = 0;
  let guard = 0;
  while (placed < count && guard < count * 40) {
    guard += 1;
    const x = range(rand, 90, CFG.WORLD_W - 90);
    const y = range(rand, 90, CFG.WORLD_H - 90);
    if (dist(x, y, CFG.WORLD_W / 2, CFG.WORLD_H / 2) < 190) continue;
    let ok = true;
    for (const r of world.resources) {
      if (dist(x, y, r.x, r.y) < minGap) { ok = false; break; }
    }
    if (!ok) continue;
    world.resources.push(makeResource(rand, kind, x, y));
    placed += 1;
  }
}

export function createWorld(seed) {
  const rand = mulberry32(seed);
  const world = {
    seed,
    rand,
    time: 0, // seconds since day 1, 08:00
    day: 1,
    night: false,
    wolvesSpawnedForNight: 0,
    player: {
      x: CFG.WORLD_W / 2, y: CFG.WORLD_H / 2 + 60,
      health: 100, hunger: 100, warmth: 100,
      face: -Math.PI / 2, moving: false, sprinting: false,
      chopAnim: 0, hurtFlash: 0, walkPhase: 0, torch: 0,
    },
    inv: { wood: 0, stone: 0, berry: 0, fiber: 0 },
    resources: [],
    wolves: [],
    fires: [],
    shelters: [],
    walls: [],
    flakes: [],
    gathered: 0,
    built: 0,
    bites: 0,
    over: false,
    overReason: '',
    toast: '',
    toastT: 0,
    pond: { x: CFG.WORLD_W / 2, y: CFG.WORLD_H / 2 - 320, rx: 230, ry: 130 },
  };
  scatter(rand, world, 'pine', 28, 170);
  scatter(rand, world, 'rock', 18, 180);
  scatter(rand, world, 'berry', 14, 200);
  scatter(rand, world, 'fiber', 16, 180);
  for (let i = 0; i < 160; i += 1) {
    world.flakes.push({
      x: rand() * CFG.WORLD_W, y: rand() * CFG.WORLD_H,
      size: range(rand, 1, 3.2), speed: range(rand, 18, 55), drift: range(rand, -14, 14),
    });
  }
  return world;
}

// 0 = full day, 1 = deep night. Dawn and dusk each take ~10 s of the cycle.
export function daylight(world) {
  const cycle = CFG.DAY_LEN + CFG.NIGHT_LEN;
  const t = world.time % cycle;
  const dusk = 10;
  if (t < CFG.DAY_LEN - dusk) return 0;
  if (t < CFG.DAY_LEN) return (t - (CFG.DAY_LEN - dusk)) / dusk;
  if (t < CFG.DAY_LEN + dusk) return 1;
  if (t < cycle - dusk) return 1;
  return 1 - (t - (cycle - dusk)) / dusk;
}

export function clockText(world) {
  const cycle = CFG.DAY_LEN + CFG.NIGHT_LEN;
  const minutes = (world.time % cycle) / cycle * 24 * 60;
  const total = CFG.DAY_START_HOUR * 60 + minutes;
  const hh = Math.floor(total / 60) % 24;
  const mm = Math.floor(total % 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function score(world) {
  return (world.day - 1) * CFG.SCORE_PER_DAY
    + world.built * CFG.SCORE_PER_BUILD
    + world.gathered * CFG.SCORE_PER_GATHER;
}

export function nearestResource(world, kinds) {
  const p = world.player;
  let best = null;
  let bestD = Infinity;
  for (const r of world.resources) {
    if (kinds && !kinds.includes(r.kind)) continue;
    if (!r.ready) continue;
    const d = dist(p.x, p.y, r.x, r.y);
    if (d < bestD) { bestD = d; best = r; }
  }
  return best === null ? null : { node: best, d: bestD };
}

export function nearestLitFire(world) {
  const p = world.player;
  let best = null;
  let bestD = Infinity;
  for (const f of world.fires) {
    if (!f.lit) continue;
    const d = dist(p.x, p.y, f.x, f.y);
    if (d < bestD) { bestD = d; best = f; }
  }
  return best === null ? null : { fire: best, d: bestD };
}

export function nearShelter(world) {
  const p = world.player;
  for (const s of world.shelters) {
    if (dist(p.x, p.y, s.x, s.y) < CFG.SHELTER_RADIUS) return true;
  }
  return false;
}

function say(world, text) {
  world.toast = text;
  world.toastT = 2.2;
}

function gather(world, node) {
  const p = world.player;
  // One swing takes half a second: mashing E cannot strip a pine instantly.
  if (p.chopAnim > 0.12) return;
  p.chopAnim = 0.5;
  if (node.kind === 'pine') {
    node.hp -= 1;
    if (node.hp > 0) { say(world, 'Chop…'); return; }
    world.inv.wood += CFG.PINE_WOOD;
    world.gathered += 1;
    say(world, `+${CFG.PINE_WOOD} wood`);
    node.ready = false; // stump; a new pine grows elsewhere at dawn
    return;
  }
  if (node.kind === 'rock') {
    world.inv.stone += CFG.ROCK_STONE;
    world.gathered += 1;
    say(world, `+${CFG.ROCK_STONE} stone`);
    node.ready = false;
    return;
  }
  if (node.kind === 'berry') {
    world.inv.berry += CFG.BERRY_YIELD;
    world.gathered += 1;
    say(world, `+${CFG.BERRY_YIELD} berries — press Q to eat`);
    node.ready = false; // bush refills at dawn
    return;
  }
  world.inv.fiber += CFG.FIBER_YIELD;
  world.gathered += 1;
  say(world, `+${CFG.FIBER_YIELD} fiber`);
  node.ready = false;
}

function tryBuildFire(world) {
  const p = world.player;
  const inv = world.inv;
  if (inv.wood < CFG.FIRE_WOOD || inv.stone < CFG.FIRE_STONE) {
    say(world, `Campfire needs ${CFG.FIRE_WOOD} wood, ${CFG.FIRE_STONE} stone`);
    return;
  }
  inv.wood -= CFG.FIRE_WOOD;
  inv.stone -= CFG.FIRE_STONE;
  world.fires.push({ x: p.x + 46, y: p.y + 30, fuel: CFG.FIRE_FUEL, lit: true });
  world.built += 1;
  say(world, 'Campfire built — wolves will not cross its light');
}

function tryTorch(world) {
  const p = world.player;
  const inv = world.inv;
  if (p.torch > 0) return;
  if (inv.wood < CFG.TORCH_WOOD || inv.fiber < CFG.TORCH_FIBER) {
    say(world, `Torch needs ${CFG.TORCH_WOOD} wood, ${CFG.TORCH_FIBER} fiber`);
    return;
  }
  inv.wood -= CFG.TORCH_WOOD;
  inv.fiber -= CFG.TORCH_FIBER;
  p.torch = CFG.TORCH_TIME;
  say(world, 'Torch lit — carry the light with you');
}

function tryBuildShelter(world) {
  const p = world.player;
  const inv = world.inv;
  if (inv.wood < CFG.SHELTER_WOOD || inv.fiber < CFG.SHELTER_FIBER) {
    say(world, `Shelter needs ${CFG.SHELTER_WOOD} wood, ${CFG.SHELTER_FIBER} fiber`);
    return;
  }
  inv.wood -= CFG.SHELTER_WOOD;
  inv.fiber -= CFG.SHELTER_FIBER;
  world.shelters.push({ x: p.x - 70, y: p.y + 40 });
  world.built += 1;
  say(world, 'Lean-to built — rest near it to stay warm');
}

// A palisade wall in front of the player. Wolves stop to chew through it
// instead of reaching you — every wall is 3 wood not burned in the fire.
function tryBuildWall(world) {
  const p = world.player;
  const inv = world.inv;
  if (inv.wood < CFG.WALL_WOOD) {
    say(world, `Palisade needs ${CFG.WALL_WOOD} wood`);
    return;
  }
  const d = 56;
  // Snap to the nearest horizontal/vertical axis: a diagonal fence reads
  // as a random slash; an axis-aligned one reads as a deliberate wall.
  const angle = Math.round((p.face + Math.PI / 2) / (Math.PI / 2)) * (Math.PI / 2);
  // Grid-snap the wall centre to the campfire grid (Clash-of-Clans style):
  // a wall is 200px long, half-length 100px. Horizontal walls (north/south)
  // sit at X = a multiple of 200, Y = a multiple of 200 + 100, relative to
  // the fire; vertical walls (east/west) sit at X = a multiple of 200 + 100,
  // Y = a multiple of 200. Snapping the angle alone left the centres
  // 15-30px off-axis, so the four walls never closed into a rectangle.
  let wx = p.x + Math.cos(p.face) * d;
  let wy = p.y + Math.sin(p.face) * d;
  const fire = world.fires[0];
  if (fire) {
    const rx = wx - fire.x;
    const ry = wy - fire.y;
    if (Math.abs(Math.sin(angle)) > 0.7) {
      wx = fire.x + Math.round((rx - 100) / 200) * 200 + 100;
      wy = fire.y + Math.round(ry / 200) * 200;
    } else {
      wx = fire.x + Math.round(rx / 200) * 200;
      wy = fire.y + Math.round((ry - 100) / 200) * 200 + 100;
    }
  }
  wx = clamp(wx, 40, CFG.WORLD_W - 40);
  wy = clamp(wy, 40, CFG.WORLD_H - 40);
  // One wall per grid cell: a duplicate at the same centre is refused and
  // the wood is not spent.
  for (const w of world.walls) {
    if (Math.abs(w.x - wx) < 1 && Math.abs(w.y - wy) < 1) {
      say(world, 'A palisade is already there');
      return;
    }
  }
  inv.wood -= CFG.WALL_WOOD;
  world.walls.push({ x: wx, y: wy, angle, hp: CFG.WALL_HP });
  world.built += 1;
  say(world, 'Palisade built — it will hold the wolves for a while');
}

function tryFeedFire(world) {
  const found = nearestLitFire(world);
  if (found === null || found.d > 120) { say(world, 'No campfire close by'); return; }
  if (world.inv.wood < 1) { say(world, 'No wood to feed the fire'); return; }
  world.inv.wood -= 1;
  found.fire.fuel += CFG.FIRE_FEED;
  say(world, `Fed the fire (+${CFG.FIRE_FEED}s)`);
}

function spawnWolves(world) {
  const count = Math.min(CFG.WOLF_BASE_COUNT + world.day - 1, 5);
  const p = world.player;
  for (let i = 0; i < count; i += 1) {
    const angle = world.rand() * TAU;
    const r = range(world.rand, 520, 720);
    const x = clamp(p.x + Math.cos(angle) * r, 60, CFG.WORLD_W - 60);
    const y = clamp(p.y + Math.sin(angle) * r, 60, CFG.WORLD_H - 60);
    world.wolves.push({
      x, y, biteCd: 0, phase: world.rand() * TAU,
      orbit: world.rand() * TAU, speed: CFG.WOLF_SPEED * range(world.rand, 0.92, 1.08),
    });
  }
  world.wolvesSpawnedForNight = count;
  say(world, count === 1 ? 'Something howls in the dark…' : 'Wolves! Stay by the fire!');
}

function stepWolves(world, dt) {
  const p = world.player;
  for (const w of world.wolves) {
    w.biteCd = Math.max(0, w.biteCd - dt);
    w.phase += dt * 9;
    const d = dist(w.x, w.y, p.x, p.y);
    // A lit campfire holds the pack at the edge of its light.
    let held = false;
    for (const f of world.fires) {
      if (f.lit && dist(w.x, w.y, f.x, f.y) < CFG.FIRE_REPEL) { held = true; break; }
    }
    if (held) {
      w.orbit += dt * 0.9;
      const f = world.fires[0];
      const tx = f.x + Math.cos(w.orbit) * (CFG.FIRE_REPEL + 14);
      const ty = f.y + Math.sin(w.orbit) * (CFG.FIRE_REPEL + 14);
      w.x += (tx - w.x) * Math.min(1, dt * 2);
      w.y += (ty - w.y) * Math.min(1, dt * 2);
      continue;
    }
    // A palisade wall in the way: stop and chew through it.
    let wall = null;
    let wallD = Infinity;
    for (const wl of world.walls) {
      const wd = dist(w.x, w.y, wl.x, wl.y);
      if (wd < wallD) { wallD = wd; wall = wl; }
    }
    if (wall !== null && wallD < 52) {
      if (w.biteCd <= 0) {
        w.biteCd = CFG.WOLF_BITE_COOLDOWN;
        wall.hp -= CFG.WOLF_BITE;
        if (wall.hp <= 0) {
          world.walls.splice(world.walls.indexOf(wall), 1);
          say(world, 'A palisade broke!');
        }
      }
      continue;
    }
    if (d > 4) {
      w.x += ((p.x - w.x) / d) * w.speed * dt;
      w.y += ((p.y - w.y) / d) * w.speed * dt;
    }
    if (d < CFG.WOLF_BITE_RANGE && w.biteCd <= 0) {
      w.biteCd = CFG.WOLF_BITE_COOLDOWN;
      p.health -= CFG.WOLF_BITE;
      p.hurtFlash = 0.5;
      world.bites += 1;
      const kb = 46;
      p.x = clamp(p.x + ((p.x - w.x) / Math.max(d, 1)) * kb, 30, CFG.WORLD_W - 30);
      p.y = clamp(p.y + ((p.y - w.y) / Math.max(d, 1)) * kb, 30, CFG.WORLD_H - 30);
      say(world, `Bitten! -${CFG.WOLF_BITE} health`);
    }
  }
}

// input: {mx, my, sprint, act, eat, buildFire, buildShelter, buildWall,
// feed, torch} — act/eat/build*/feed/torch are one-shot flags, consumed here.
export function stepWorld(world, input, dt) {
  if (world.over) return;
  const p = world.player;
  const cycle = CFG.DAY_LEN + CFG.NIGHT_LEN;
  const prevCycle = Math.floor(world.time / cycle);
  world.time += dt;
  const nextCycle = Math.floor(world.time / cycle);
  if (nextCycle > prevCycle) {
    // Dawn: a new day. Berries refill, stumps regrow, spent nodes return.
    world.day += 1;
    for (const r of world.resources) {
      if (r.kind === 'berry') r.ready = true;
      if (!r.ready && r.kind !== 'berry') {
        r.ready = true;
        r.hp = r.kind === 'pine' ? CFG.PINE_HITS : 1;
        r.x = range(world.rand, 90, CFG.WORLD_W - 90);
        r.y = range(world.rand, 90, CFG.WORLD_H - 90);
      }
    }
    say(world, `Day ${world.day} — the sun is up`);
  }

  const light = daylight(world);
  const wasNight = world.night;
  world.night = light > 0.6;
  if (world.night && !wasNight) spawnWolves(world);
  if (!world.night && wasNight) {
    world.wolves = [];
    world.wolvesSpawnedForNight = 0;
  }

  // Movement.
  const len = Math.hypot(input.mx, input.my);
  p.moving = len > 0.01;
  if (p.moving) {
    const nx = input.mx / len;
    const ny = input.my / len;
    const speed = input.sprint ? CFG.PLAYER_SPRINT : CFG.PLAYER_SPEED;
    p.x = clamp(p.x + nx * speed * dt, 30, CFG.WORLD_W - 30);
    p.y = clamp(p.y + ny * speed * dt, 30, CFG.WORLD_H - 30);
    p.face = Math.atan2(ny, nx);
    p.walkPhase += dt * (input.sprint ? 13 : 10);
  }
  p.sprinting = p.moving && !!input.sprint;
  p.chopAnim = Math.max(0, p.chopAnim - dt);
  p.hurtFlash = Math.max(0, p.hurtFlash - dt);
  p.torch = Math.max(0, p.torch - dt);

  // One-shot actions.
  if (input.act) {
    const found = nearestResource(world, null);
    if (found !== null && found.d < CFG.PLAYER_GATHER_RANGE) gather(world, found.node);
  }
  if (input.eat) {
    if (world.inv.berry < 1) say(world, 'No berries — pick some first');
    else if (p.hunger > 96) say(world, 'Already full');
    else {
      world.inv.berry -= 1;
      p.hunger = Math.min(100, p.hunger + CFG.BERRY_HUNGER);
      say(world, `Ate a berry (+${CFG.BERRY_HUNGER} hunger)`);
    }
  }
  if (input.buildFire) tryBuildFire(world);
  if (input.buildShelter) tryBuildShelter(world);
  if (input.buildWall) tryBuildWall(world);
  if (input.feed) tryFeedFire(world);
  if (input.torch) tryTorch(world);

  // Campfires burn fuel through the night.
  for (const f of world.fires) {
    if (!f.lit) continue;
    if (world.night) f.fuel -= dt;
    if (f.fuel <= 0) {
      f.lit = false;
      say(world, 'The campfire has gone out!');
    }
  }

  // Needs.
  p.hunger -= CFG.HUNGER_DRAIN * (p.sprinting ? CFG.SPRINT_HUNGER_MULT : 1) * dt;
  const fire = nearestLitFire(world);
  const byFire = fire !== null && fire.d < CFG.FIRE_LIGHT;
  const sheltered = nearShelter(world);
  if (world.night) {
    if (byFire || sheltered) p.warmth += CFG.WARMTH_FIRE_REGEN * dt;
    else p.warmth -= CFG.WARMTH_NIGHT_DRAIN * dt;
  } else {
    p.warmth += CFG.WARMTH_DAY_REGEN * dt;
  }
  p.warmth = clamp(p.warmth, 0, 100);
  p.hunger = clamp(p.hunger, 0, 100);
  if (p.warmth <= 0) p.health -= CFG.HEALTH_COLD_DRAIN * dt;
  if (p.hunger <= 0) p.health -= CFG.HEALTH_STARVE_DRAIN * dt;
  if (p.hunger > 25 && p.warmth > 30 && p.health > 0 && p.health < 100) {
    p.health = Math.min(100, p.health + CFG.HEALTH_REGEN * dt);
  }

  if (world.night) stepWolves(world, dt);

  // Snow drifts forever.
  for (const f of world.flakes) {
    f.y += f.speed * dt;
    f.x += f.drift * dt + Math.sin(world.time * 0.7 + f.size * 9) * 8 * dt;
    if (f.y > CFG.WORLD_H + 6) { f.y = -6; f.x = world.rand() * CFG.WORLD_W; }
    if (f.x < -6) f.x = CFG.WORLD_W + 6;
    if (f.x > CFG.WORLD_W + 6) f.x = -6;
  }

  if (world.toastT > 0) world.toastT -= dt;

  // Death.
  if (p.health <= 0) {
    p.health = 0;
    world.over = true;
    world.overReason = p.hunger <= 0 ? 'Starved in the snow' : p.warmth <= 0 ? 'Frozen in the polar night' : 'Taken by the wolves';
  }
}

export function resetWorld(world, seed) {
  const fresh = createWorld(seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}
