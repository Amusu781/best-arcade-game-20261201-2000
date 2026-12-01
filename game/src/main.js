// Lumen Drift: game loop, state machine, collisions and scoring.
// One rule in ten seconds: collect the light, don't touch the dark.
// Risk pays: grazing a hazard builds the combo multiplier.
import { COLORS, PLAYER, SCORING, VIEW, WAVES } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { makeRng } from './random.js';
import {
  createPlayer,
  spawnBurst,
  spawnComet,
  spawnEel,
  spawnMine,
  spawnPickup,
  spawnShard,
  spawnStormShard,
  updateComet,
  updateDrone,
  updateEel,
  updateParticles,
  updatePlayer,
  updateStormShard,
} from './entities.js';
import { startWave, updateWaveSpawning, waveCleared } from './waves.js';
import { createBackdrop, render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyM') audio.toggleMute();
});

function newState(rng) {
  return {
    mode: 'title',
    score: 0,
    lives: 3,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    bestMultiplier: 1,
    totalShards: 0,
    shardsCollected: 0,
    shardsNeeded: 8,
    player: createPlayer(),
    shards: [],
    mines: [],
    eels: [],
    wells: [],
    drones: [],
    comets: [],
    stormShards: [],
    pickups: [],
    particles: [],
    boss: null,
    bossSpawned: false,
    creditDropped: false,
    waveTime: 0,
    spawnTimer: 0,
    cometTimer: 2,
    stormTimer: 6,
    bannerTimer: 0,
    time: 0,
    won: false,
    rng,
  };
}

let state = newState(makeRng((Math.random() * 1e9) | 0));
let backdrop = createBackdrop(makeRng((Math.random() * 1e9) | 0));
for (let i = 0; i < 7; i++) state.shards.push(spawnShard(state.rng));

function resetGame() {
  state = newState(makeRng((Math.random() * 1e9) | 0));
  backdrop = createBackdrop(makeRng((Math.random() * 1e9) | 0));
  startWave(state, 1);
  state.bannerTimer = 2;
  state.mode = 'playing';
  audio.unlock();
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function awardNearMiss(hazard, radius) {
  const d = dist(state.player.x, state.player.y, hazard.x, hazard.y);
  const nearBand = radius + 46;
  if (d < nearBand && d > radius + state.player.radius - 2) {
    if (!hazard.nearCd || hazard.nearCd <= 0) {
      hazard.nearCd = 1.5;
      state.combo += 1;
      state.comboTimer = SCORING.comboWindow;
      state.multiplier = Math.min(SCORING.maxMultiplier, 1 + Math.floor(state.combo / SCORING.comboStep));
      state.bestMultiplier = Math.max(state.bestMultiplier, state.multiplier);
      state.score += SCORING.nearMiss * state.multiplier;
      audio.nearMiss();
      spawnBurst(state.particles, state.player.x, state.player.y, COLORS.shard, 6, 120);
    }
  }
  if (hazard.nearCd > 0) hazard.nearCd -= 1 / 60;
}

function playerHit() {
  const p = state.player;
  if (p.invulnerable > 0 || p.dashTimer > 0) return;
  if (p.shield > 0) {
    p.shield = 0;
    p.invulnerable = 1.5;
    audio.shieldBreak();
    spawnBurst(state.particles, p.x, p.y, COLORS.shield, 18, 260);
    return;
  }
  state.lives -= 1;
  state.combo = 0;
  state.multiplier = 1;
  audio.hit();
  spawnBurst(state.particles, p.x, p.y, COLORS.mine, 26, 320);
  if (state.lives <= 0) {
    state.mode = 'gameover';
    audio.gameOver();
    return;
  }
  p.x = VIEW.width / 2;
  p.y = VIEW.height / 2 + 120;
  p.vx = 0;
  p.vy = 0;
  p.invulnerable = PLAYER.invulnerableTime;
}

function updatePlaying(dt) {
  const p = state.player;
  updatePlayer(p, input, dt);
  updateWaveSpawning(state, dt);
  if (state.bannerTimer > 0) state.bannerTimer -= dt;

  // Combo decay.
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.combo = 0;
      state.multiplier = 1;
    }
  }

  // Gravity wells pull the skiff.
  for (const well of state.wells) {
    const d = dist(p.x, p.y, well.x, well.y);
    if (d < 280 && d > 1) {
      const pull = 260 * (1 - d / 280) * dt;
      p.vx += ((well.x - p.x) / d) * pull * 8;
      p.vy += ((well.y - p.y) / d) * pull * 8;
    }
    if (d < well.r + p.radius - 4) playerHit();
  }

  // Shards: collect.
  for (let i = state.shards.length - 1; i >= 0; i--) {
    const s = state.shards[i];
    if (dist(p.x, p.y, s.x, s.y) < p.radius + 18) {
      state.shards.splice(i, 1);
      state.shardsCollected += 1;
      state.totalShards += 1;
      state.combo += 1;
      state.comboTimer = SCORING.comboWindow;
      state.multiplier = Math.min(SCORING.maxMultiplier, 1 + Math.floor(state.combo / SCORING.comboStep));
      state.bestMultiplier = Math.max(state.bestMultiplier, state.multiplier);
      state.score += SCORING.shard * state.multiplier;
      audio.collect(state.combo);
      spawnBurst(state.particles, s.x, s.y, COLORS.shard, 10, 200);
    }
  }

  // Pickups.
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const pk = state.pickups[i];
    pk.life -= dt;
    if (pk.life <= 0) {
      state.pickups.splice(i, 1);
      continue;
    }
    if (dist(p.x, p.y, pk.x, pk.y) < p.radius + 20) {
      state.pickups.splice(i, 1);
      if (pk.kind === 'shield') {
        p.shield = 10;
        audio.collect(8);
      } else {
        state.lives = Math.min(3, state.lives + 1);
        state.score += 100;
        audio.waveClear();
      }
      spawnBurst(state.particles, pk.x, pk.y, pk.kind === 'shield' ? COLORS.shield : COLORS.credit, 14, 220);
    }
  }

  // Void mines: deadly touch, near miss pays.
  for (const mine of state.mines) {
    mine.x += mine.drift * dt;
    if (mine.x < 60 || mine.x > VIEW.width - 60) mine.drift *= -1;
    if (dist(p.x, p.y, mine.x, mine.y) < mine.r + p.radius - 3) playerHit();
    awardNearMiss(mine, mine.r);
  }

  // Storm eels (and the boss): deadly body, dash through the boss to hurt it.
  for (let i = state.eels.length - 1; i >= 0; i--) {
    const eel = state.eels[i];
    const off = updateEel(eel, dt, state.time);
    if (off) {
      state.eels.splice(i, 1);
      if (eel.boss) state.boss = null;
      continue;
    }
    for (const seg of eel.body) {
      const segR = eel.boss ? 16 : 12;
      const d = dist(p.x, p.y, seg.x, seg.y);
      if (eel.boss && p.dashTimer > 0 && d < segR + p.radius + 6) {
        eel.hp -= 1;
        eel.hitFlash = 0.25;
        state.score += SCORING.bossHit * state.multiplier;
        audio.bossHit();
        spawnBurst(state.particles, seg.x, seg.y, COLORS.eel, 16, 280);
        p.vx *= -0.4;
        p.vy *= -0.4;
        if (eel.hp <= 0) {
          state.score += SCORING.bossDefeat;
          audio.bossDown();
          spawnBurst(state.particles, seg.x, seg.y, COLORS.eel, 40, 380);
          spawnBurst(state.particles, seg.x, seg.y, COLORS.shard, 20, 300);
          state.eels.splice(i, 1);
          state.boss = null;
        }
        break;
      }
      if (d < segR + p.radius - 4) playerHit();
      if (!eel.boss) {
        const fake = { x: seg.x, y: seg.y, nearCd: eel.nearCd };
        awardNearMiss(fake, segR);
        eel.nearCd = fake.nearCd;
      }
    }
  }

  // Drone sweepers.
  for (const drone of state.drones) {
    updateDrone(drone, dt);
    if (dist(p.x, p.y, drone.x, drone.y) < drone.r + p.radius - 3) playerHit();
    awardNearMiss(drone, drone.r);
  }

  // Comets.
  for (let i = state.comets.length - 1; i >= 0; i--) {
    const c = state.comets[i];
    if (updateComet(c, dt)) {
      state.comets.splice(i, 1);
      continue;
    }
    if (dist(p.x, p.y, c.x, c.y) < c.r + p.radius - 3) playerHit();
    awardNearMiss(c, c.r);
  }

  // Shard storms.
  for (let i = state.stormShards.length - 1; i >= 0; i--) {
    const s = state.stormShards[i];
    if (updateStormShard(s, dt)) {
      state.stormShards.splice(i, 1);
      continue;
    }
    if (dist(p.x, p.y, s.x, s.y) < s.r + p.radius - 3) playerHit();
    awardNearMiss(s, s.r);
  }

  updateParticles(state.particles, dt);

  // Wave cleared: bonus, then the next wave — or victory after wave 8.
  if (waveCleared(state)) {
    state.score += SCORING.waveClear * state.wave;
    audio.waveClear();
    if (state.wave >= WAVES.length) {
      state.won = true;
      state.mode = 'gameover';
      return;
    }
    startWave(state, state.wave + 1);
    state.bannerTimer = 2;
  }
}

function frame(now) {
  const dt = Math.min(1 / 30, (now - (frame.last ?? now)) / 1000 || 1 / 60);
  frame.last = now;
  state.time += dt;

  if (state.mode === 'title') {
    if (input.startQueued) {
      input.startQueued = false;
      resetGame();
    }
  } else if (state.mode === 'playing') {
    updatePlaying(dt);
  } else if (state.mode === 'gameover') {
    if (input.restartQueued) {
      input.restartQueued = false;
      resetGame();
    }
  }
  input.dashQueued = false;
  render(ctx, state, backdrop, state.time);
  requestAnimationFrame(frame);
}

// --- Deterministic screenshot staging: ?shot=action | boss | gameover | title ---
// The same game code renders a dense mid-play frame; nothing is composited or faked.
function stageShot(kind) {
  const rng = makeRng(1337);
  state = newState(rng);
  backdrop = createBackdrop(makeRng(20261201));
  const fakeInput = {
    up: true, down: false, left: false, right: true,
    dashQueued: false, restartQueued: false, startQueued: false,
    mouseX: 640, mouseY: 360, mouseDown: false,
  };
  if (kind === 'title') {
    state.mode = 'title';
    for (let i = 0; i < 12; i++) state.shards.push(spawnShard(rng));
    render(ctx, state, backdrop, 0.52);
    return;
  }
  if (kind === 'gameover') {
    state.mode = 'gameover';
    state.score = 2840;
    state.wave = 5;
    state.lives = 0;
    state.bestMultiplier = 6;
    state.totalShards = 87;
    startWave(state, 5);
    render(ctx, state, backdrop, 2.5);
    return;
  }
  // action / boss: a live mid-play frame.
  const wave = kind === 'boss' ? 6 : 3;
  startWave(state, wave);
  state.mode = 'playing';
  state.score = kind === 'boss' ? 3420 : 1240;
  state.combo = kind === 'boss' ? 20 : 13;
  state.comboTimer = SCORING.comboWindow;
  state.multiplier = kind === 'boss' ? 6 : 4;
  state.bestMultiplier = state.multiplier;
  state.shardsCollected = kind === 'boss' ? 11 : 7;
  state.totalShards = kind === 'boss' ? 64 : 31;
  state.player.x = 620;
  state.player.y = 430;
  state.player.invulnerable = 999;
  if (kind === 'boss') {
    const boss = spawnEel(rng, true);
    boss.head.x = 880;
    boss.head.y = 300;
    boss.trail = [];
    for (let i = 0; i < 60; i++) boss.trail.push({ x: 880 - i * 4, y: 300 + Math.sin(i * 0.25) * 20 });
    boss.hp = 2;
    state.boss = boss;
    state.bossSpawned = true;
    state.eels.push(boss);
    state.pickups.push(spawnPickup(rng, 'shield'));
    state.comets.push(spawnComet(rng));
  } else {
    state.mines.push(spawnMine(rng));
    state.mines.push(spawnMine(rng));
    state.comets.push(spawnComet(rng));
    // Frame the eel mid-screen, the well clear of the skiff, shards clustered
    // around the action so the cover reads dense at thumbnail size.
    if (state.eels.length > 0) {
      const eel = state.eels[0];
      eel.head.x = 760;
      eel.head.y = 300;
      eel.trail = [];
      for (let i = 0; i < 60; i++) eel.trail.push({ x: 760 - i * 4, y: 300 + Math.sin(i * 0.25) * 20 });
    }
    if (state.wells.length > 0) {
      state.wells[0].x = 1060;
      state.wells[0].y = 540;
    }
    const cluster = [[700, 360], [560, 300], [760, 470], [480, 420], [840, 380], [640, 250]];
    for (const [x, y] of cluster) state.shards.push(spawnShard(rng, x, y));
    for (let i = 0; i < 3; i++) {
      const s = spawnStormShard(rng, i % 2 === 0);
      s.x = 300 + i * 180;
      s.y = 260 + i * 60;
      state.stormShards.push(s);
    }
  }
  // Settle the scene with fixed steps so trails, pulses and the eel body read.
  for (let step = 0; step < 45; step++) {
    state.time += 1 / 60;
    updatePlayer(state.player, fakeInput, 1 / 60);
    for (const eel of state.eels) updateEel(eel, 1 / 60, state.time);
    for (const c of state.comets) updateComet(c, 1 / 60);
    for (const s of state.stormShards) updateStormShard(s, 1 / 60);
    for (const shard of state.shards) {
      if (Math.abs(shard.x - state.player.x) < 200 && Math.abs(shard.y - state.player.y) < 200) {
        // keep shards near the skiff for a dense frame
      }
    }
    updateParticles(state.particles, 1 / 60);
  }
  state.bannerTimer = 0;
  render(ctx, state, backdrop, state.time);
}

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  stageShot(shot);
} else {
  requestAnimationFrame(frame);
}
