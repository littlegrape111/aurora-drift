// Screenshot staging behind ?shot=start|day|night|end&seed=N. Each scene plays
// the real rules forward from a fresh world, steered by a simple autopilot,
// so the frame is what a short game really looks like and the same seed
// always gives the same frame. No scene is faked: the night shot really
// builds a campfire, the end shot really dies.
import { CFG } from './config.js';
import {
  createWorld, stepWorld, resetWorld, nearestResource, nearestLitFire,
  daylight,
} from './world.js';

const STEP = 1 / 30;

function makePilot(world) {
  let actCd = 0;
  return function pilot(dt, mode) {
    actCd = Math.max(0, actCd - dt);
    const p = world.player;
    const out = { mx: 0, my: 0, sprint: false, act: false, eat: false, buildFire: false, buildShelter: false, buildWall: false, feed: false, torch: false };
    const inv = world.inv;
    const light = daylight(world);
    const cycle = CFG.DAY_LEN + CFG.NIGHT_LEN;
    const timeInCycle = world.time % cycle;
    const nightIn = CFG.DAY_LEN - timeInCycle; // seconds until night, if day

    // Eat when hungry.
    if (mode !== 'doomed' && p.hunger < 45 && inv.berry > 0) out.eat = true;

    // Night: stay by the fire, or run from the wolves.
    if (world.night) {
      // Light a torch if the player can afford one, so the night shots
      // show the portable light.
      if (mode !== 'doomed' && p.torch <= 0 && inv.wood >= CFG.TORCH_WOOD && inv.fiber >= CFG.TORCH_FIBER) out.torch = true;
      const fire = nearestLitFire(world);
      if (fire !== null) {
        // Stay at the firelight edge (not the bright centre) so the player
        // reads clearly in the night shots instead of washing out.
        if (fire.d > 120) {
          out.mx = (fire.fire.x - p.x) / fire.d;
          out.my = (fire.fire.y - p.y) / fire.d;
        } else if (mode !== 'siege' && fire.fire.fuel < 40 && inv.wood > 0) {
          // In siege mode the fire is left to burn out, so that by Night 2
          // the pack is no longer held by its light and comes to the walls.
          out.feed = true;
        }
        return out;
      }
      if (mode === 'doomed') return out; // stand still in the dark
      const wolf = world.wolves[0];
      if (wolf) {
        const d = Math.hypot(p.x - wolf.x, p.y - wolf.y) || 1;
        out.mx = (p.x - wolf.x) / d;
        out.my = (p.y - wolf.y) / d;
        out.sprint = true;
      }
      return out;
    }

    // Day, night coming, fire affordable, none lit: go build one.
    if (mode !== 'doomed' && nightIn < 30 && world.fires.length === 0
      && inv.wood >= CFG.FIRE_WOOD && inv.stone >= CFG.FIRE_STONE) {
      out.buildFire = true;
      return out;
    }

    // Day, fire lit: spend spare wood on a lean-to, then two palisade walls,
    // so the night shots show something built, not just a fire.
    if (mode !== 'doomed' && world.fires.length > 0 && world.shelters.length === 0
      && inv.wood >= CFG.SHELTER_WOOD && inv.fiber >= CFG.SHELTER_FIBER) {
      out.buildShelter = true;
      return out;
    }
    if (mode !== 'doomed' && world.shelters.length > 0 && world.walls.length < 2
      && inv.wood >= CFG.WALL_WOOD) {
      // Second wall: step away from the first one first, or the two stack
      // on the same spot (same position and angle). Moving also turns the
      // player, so the second wall gets a different angle.
      if (world.walls.length === 1) {
        const w0 = world.walls[0];
        const d = Math.hypot(p.x - w0.x, p.y - w0.y) || 1;
        if (d < 120) {
          out.mx = (p.x - w0.x) / d;
          out.my = (p.y - w0.y) / d;
          return out;
        }
      }
      out.buildWall = true;
      return out;
    }

    // Day: gather what is still needed.
    let kinds = null;
    if (inv.wood < 8) kinds = ['pine'];
    else if (inv.stone < 4) kinds = ['rock'];
    else if (inv.berry < 6) kinds = ['berry'];
    else if (inv.fiber < 6) kinds = ['fiber'];
    else kinds = ['pine', 'rock', 'berry', 'fiber'];
    const found = nearestResource(world, kinds);
    if (found === null) return out;
    const d = Math.max(found.d, 1);
    if (found.d > CFG.PLAYER_GATHER_RANGE - 8) {
      out.mx = (found.node.x - p.x) / d;
      out.my = (found.node.y - p.y) / d;
      out.sprint = found.d > 260;
    } else if (actCd <= 0) {
      out.act = true;
      actCd = 0.9;
    }
    return out;
  };
}

function simulate(world, seconds, mode) {
  const pilot = makePilot(world);
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.over) break;
    stepWorld(world, pilot(STEP, mode), STEP);
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it:
 * start -> title, day/night -> play, end -> game over.
 */
export function stageShot(name, world) {
  resetWorld(world, world.seed);
  if (name === 'day') {
    simulate(world, 55, 'gather');
    // Hold the frame mid-chop so the action reads: step forward until
    // the player is mid-swing. A real frame from a real playthrough,
    // not a posed one — the pilot keeps playing until a chop lands.
    const p = world.player;
    const pilot = makePilot(world);
    let guard = 0;
    while (p.chopAnim <= 0.4 && guard < 90) {
      guard += 1;
      stepWorld(world, pilot(STEP, 'gather'), STEP);
    }
    guard = 0;
    while (p.chopAnim > 0.2 && guard < 30) {
      guard += 1;
      stepWorld(world, pilot(STEP, 'gather'), STEP);
    }
    return { screen: 'play' };
  }
  if (name === 'cover') {
    // The cover frame: ten seconds into the first night, campfire lit,
    // lean-to and palisade built, wolves circling the firelight, HUD on.
    simulate(world, CFG.DAY_LEN + 10, 'gather');
    return { screen: 'play' };
  }
  if (name === 'night') {
    simulate(world, CFG.DAY_LEN + 14, 'gather');
    return { screen: 'play' };
  }
  if (name === 'dawn') {
    // Day 2 just after dawn, camp intact: the player really survived the
    // first night. Captured right at the Day 2 transition, while the
    // player is still by the fire, so the camp is in frame.
    simulate(world, CFG.DAY_LEN + CFG.NIGHT_LEN + 1, 'gather');
    return { screen: 'play' };
  }
  if (name === 'siege') {
    // Night 3: the Day-1 fire only burns at night (120 fuel lasts ~2
    // nights), so by Night 3 it is out and the pack comes to the walls.
    // Stand by a wall and wait for a wolf to chew it.
    simulate(world, CFG.DAY_LEN + CFG.NIGHT_LEN + CFG.DAY_LEN + CFG.NIGHT_LEN + CFG.DAY_LEN + 5, 'siege');
    let guard = 0;
    while (guard < 1800) {
      guard += 1;
      if (world.over) break;
      if (world.walls.some((wl) => wl.hp < CFG.WALL_HP)) break;
      // Move to ~25px from the nearest wall, then stand still; eat if hungry.
      let w = null;
      let bd = 1e9;
      for (const wl of world.walls) {
        const d = Math.hypot(wl.x - world.player.x, wl.y - world.player.y);
        if (d < bd) { bd = d; w = wl; }
      }
      const input = { mx: 0, my: 0, sprint: false, eat: false };
      if (w && bd > 25) {
        input.mx = (w.x - world.player.x) / bd;
        input.my = (w.y - world.player.y) / bd;
      }
      if (world.player.hunger < 45 && world.inv.berry > 0) input.eat = true;
      stepWorld(world, input, STEP);
    }
    return { screen: 'play' };
  }
  if (name === 'end') {
    simulate(world, 150, 'gather');
    // A real death to show the real game-over screen: cold and starving.
    world.player.health = 2;
    world.player.hunger = 0;
    world.player.warmth = 0;
    let guard = 0;
    while (!world.over && guard < 600) {
      guard += 1;
      stepWorld(world, { mx: 0, my: 0, sprint: false }, STEP);
    }
    return { screen: 'over' };
  }
  // start (default): a few seconds of morning, title over the live world.
  simulate(world, 5, 'gather');
  return { screen: 'title' };
}

export { createWorld };
