// Aurora Drift — tuning constants. One place for every number the game
// balances on, so a tweak here is a tweak everywhere.
export const CFG = {
  // World and view.
  WORLD_W: 2400,
  WORLD_H: 1600,
  VIEW_W: 1280,
  VIEW_H: 720,

  // A full day is 75 s of light and 55 s of night; the clock starts at 08:00.
  DAY_LEN: 75,
  NIGHT_LEN: 55,
  DAY_START_HOUR: 8,

  // Player.
  PLAYER_RADIUS: 16,
  PLAYER_SPEED: 175,
  PLAYER_SPRINT: 245,
  PLAYER_GATHER_RANGE: 70,

  // Needs: hunger falls ~1 point per 2 s; warmth falls fast in the open night.
  HUNGER_DRAIN: 1 / 1.8,
  SPRINT_HUNGER_MULT: 2,
  WARMTH_NIGHT_DRAIN: 2.4,
  WARMTH_FIRE_REGEN: 7,
  WARMTH_DAY_REGEN: 2,
  HEALTH_COLD_DRAIN: 3,
  HEALTH_STARVE_DRAIN: 2,
  HEALTH_REGEN: 0.8,
  BERRY_HUNGER: 18,

  // Gathering.
  PINE_HITS: 3,
  PINE_WOOD: 3,
  ROCK_STONE: 2,
  BERRY_YIELD: 2,
  FIBER_YIELD: 2,

  // Building.
  FIRE_WOOD: 4,
  FIRE_STONE: 2,
  FIRE_FUEL: 120,
  FIRE_FEED: 60,
  TORCH_WOOD: 2,
  TORCH_FIBER: 1,
  TORCH_TIME: 30,
  FIRE_LIGHT: 175,
  FIRE_REPEL: 170,
  SHELTER_WOOD: 6,
  SHELTER_FIBER: 4,
  SHELTER_RADIUS: 130,
  // A palisade wall: 3 wood, 30 hit points. Wolves chew through it instead
  // of reaching you — wood spent on walls is wood not burned in the fire.
  WALL_WOOD: 3,
  WALL_HP: 30,

  // Wolves.
  WOLF_SPEED: 152,
  WOLF_BITE: 8,
  WOLF_BITE_COOLDOWN: 1.2,
  WOLF_BITE_RANGE: 30,
  WOLF_BASE_COUNT: 2,

  // Scoring.
  SCORE_PER_DAY: 100,
  SCORE_PER_BUILD: 25,
  SCORE_PER_GATHER: 2,

  // Palette: snowfield polar night. Cold blues and white, aurora green-teal,
  // one warm orange reserved for firelight so the fire reads instantly.
  COLORS: {
    snowDay: '#dce8f2',
    snowDriftDay: '#c6d6e6',
    snowNight: '#16233a',
    snowDriftNight: '#2a4270',
    pine: '#2f8f57',
    pineSnow: '#e9f2f8',
    rock: '#8b98a8',
    rockSnow: '#eef4fa',
    berryBush: '#234434',
    berry: '#d9394d',
    fiber: '#f4f7fa',
    pondDay: '#a9c8e2',
    pondNight: '#16263e',
    pondShine: '#dceefb',
    parka: '#c65b4a',
    fur: '#f2e6d2',
    skin: '#e8b98a',
    wolf: '#8a93a3',
    wolfDark: '#6b7280',
    wolfEye: '#ffd166',
    fireCore: '#ffcf5e',
    fireMid: '#ff9a3c',
    fireEdge: '#ff6b1a',
    hudPanel: 'rgba(8, 16, 30, 0.72)',
    hudText: '#eaf2fa',
    hudMuted: '#9db4cc',
    barHealth: '#e5484d',
    barHunger: '#f5a524',
    barWarmth: '#4aa8ff',
  },
};
