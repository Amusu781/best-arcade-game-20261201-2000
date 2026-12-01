// Waves: the 8-wave campaign spine. Each wave sets a shard quota and a hazard mix;
// waves 3 and 6 add a Storm Eel mini-boss. Clearing the quota advances the wave.
import { VIEW, WAVES } from './config.js';
import { range } from './random.js';
import {
  spawnComet,
  spawnDrone,
  spawnEel,
  spawnMine,
  spawnPickup,
  spawnShard,
  spawnStormShard,
  spawnWell,
} from './entities.js';

export function waveDef(wave) {
  return WAVES[Math.min(Math.max(wave, 1), WAVES.length) - 1];
}

export function startWave(state, wave) {
  const def = waveDef(wave);
  state.wave = wave;
  state.shardsNeeded = def.shards;
  state.shardsCollected = 0;
  state.waveTime = 0;
  state.spawnTimer = 0;
  state.cometTimer = 2;
  state.stormTimer = 6;
  state.bossSpawned = false;
  state.boss = null;
  state.eels = [];
  state.mines = [];
  state.wells = [];
  state.drones = [];
  state.comets = [];
  state.stormShards = [];
  state.pickups = [];
  state.shards = [];
  const rng = state.rng;
  for (let i = 0; i < def.mines; i++) state.mines.push(spawnMine(rng));
  for (let i = 0; i < def.eels; i++) state.eels.push(spawnEel(rng, false));
  for (let i = 0; i < def.wells; i++) state.wells.push(spawnWell(rng));
  for (let i = 0; i < def.drones; i++) state.drones.push(spawnDrone(rng));
  for (let i = 0; i < 9; i++) state.shards.push(spawnShard(rng));
  // A shield pickup early in the run teaches the pickup rule.
  if (wave === 1) state.pickups.push(spawnPickup(rng, 'shield'));
}

export function updateWaveSpawning(state, dt) {
  const def = waveDef(state.wave);
  const rng = state.rng;
  state.waveTime += dt;

  // Storm Eel mini-boss, a few seconds into waves 3 and 6.
  if (def.boss && !state.bossSpawned && state.waveTime > 3) {
    state.bossSpawned = true;
    state.boss = spawnEel(rng, true);
    state.eels.push(state.boss);
  }

  // Keep collectible shards on the field.
  if (state.shards.length < 9 && state.shardsCollected + state.shards.length < def.shards + 4) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      state.shards.push(spawnShard(rng));
      state.spawnTimer = 0.5;
    }
  }

  // Comet showers: faster as the waves climb.
  if (def.comets > 0) {
    state.cometTimer -= dt;
    if (state.cometTimer <= 0) {
      state.comets.push(spawnComet(rng));
      state.cometTimer = range(rng, 1.2, 2.4) / def.comets;
    }
  }

  // Shard storms: a line of dark shards sweeps across the reef.
  if (def.storm > 0) {
    state.stormTimer -= dt;
    if (state.stormTimer <= 0) {
      const fromLeft = rng() < 0.5;
      const n = 5 + def.storm * 2;
      for (let i = 0; i < n; i++) {
        const s = spawnStormShard(rng, fromLeft);
        s.y = range(rng, 110, VIEW.height - 90);
        s.x += (fromLeft ? -1 : 1) * i * 34;
        state.stormShards.push(s);
      }
      state.stormTimer = range(rng, 7, 11) - def.storm;
    }
  }

  // A credit (extra life) pickup appears once, late in the run.
  if (state.wave === 5 && !state.creditDropped && state.shardsCollected >= 6) {
    state.creditDropped = true;
    state.pickups.push(spawnPickup(rng, 'credit'));
  }
}

export function waveCleared(state) {
  const def = waveDef(state.wave);
  if (def.boss && !state.bossSpawned) return false;
  return state.shardsCollected >= state.shardsNeeded && !bossAlive(state);
}

export function bossAlive(state) {
  return state.boss !== null && state.boss.hp > 0;
}
