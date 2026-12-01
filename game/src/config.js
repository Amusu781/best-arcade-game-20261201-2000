// Lumen Drift tuning: every number the game balances on lives here.
export const VIEW = { width: 1280, height: 720 };

export const PLAYER = {
  radius: 14,
  thrust: 900,
  drag: 0.92,
  maxSpeed: 420,
  dashSpeed: 900,
  dashTime: 0.22,
  dashCooldown: 1.1,
  invulnerableTime: 2.0,
};

export const SCORING = {
  shard: 10,
  nearMiss: 25,
  waveClear: 100,
  bossHit: 50,
  bossDefeat: 500,
  comboWindow: 3.0,
  comboStep: 4,
  maxMultiplier: 8,
};

// Wave table: 8 waves, escalating. boss: a Storm Eel mini-boss on waves 3 and 6.
export const WAVES = [
  { shards: 8, mines: 3, eels: 0, wells: 0, drones: 0, comets: 0.25, storm: 0, boss: false },
  { shards: 10, mines: 5, eels: 1, wells: 0, drones: 0, comets: 0.35, storm: 0, boss: false },
  { shards: 12, mines: 5, eels: 1, wells: 1, drones: 0, comets: 0.4, storm: 0, boss: true },
  { shards: 14, mines: 7, eels: 2, wells: 1, drones: 1, comets: 0.5, storm: 1, boss: false },
  { shards: 16, mines: 8, eels: 2, wells: 1, drones: 1, comets: 0.6, storm: 1, boss: false },
  { shards: 18, mines: 8, eels: 2, wells: 2, drones: 2, comets: 0.7, storm: 2, boss: true },
  { shards: 20, mines: 10, eels: 3, wells: 2, drones: 2, comets: 0.85, storm: 2, boss: false },
  { shards: 24, mines: 12, eels: 3, wells: 2, drones: 3, comets: 1.0, storm: 3, boss: false },
];

export const HAZARD = {
  mineRadius: 18,
  minePulse: 0.35,
  eelSpeed: 150,
  eelSegments: 9,
  bossSegments: 16,
  bossHp: 3,
  wellRadius: 26,
  wellPull: 260,
  wellRange: 280,
  droneSpeed: 130,
  cometSpeed: 320,
  stormShardSpeed: 380,
};

export const COLORS = {
  bg: '#04060f',
  shard: '#ffd94d',
  shardGlow: '#ffedb0',
  mine: '#ff2e63',
  eel: '#b14bff',
  eelHead: '#e0aaff',
  well: '#3d5afe',
  drone: '#ff7a1a',
  comet: '#ff9d5c',
  stormShard: '#ff3355',
  skiff: '#4de8ff',
  skiffTrim: '#ffffff',
  shield: '#4dffc3',
  credit: '#ffe14d',
  hud: '#eaf6ff',
  hudDim: '#7fa8c9',
};
