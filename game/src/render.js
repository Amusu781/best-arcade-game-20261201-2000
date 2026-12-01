// Rendering: the neon reef backdrop, the HUD, and the title / game-over screens.
// The HUD is drawn on the canvas so every screenshot carries score, lives and wave.
import { COLORS, VIEW } from './config.js';
import { drawComet, drawDrone, drawEel, drawMine, drawParticles, drawPickup, drawShard, drawSkiff, drawStormShard, drawWell } from './entities.js';

export function createBackdrop(rng) {
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({ x: rng() * VIEW.width, y: rng() * VIEW.height, r: 0.5 + rng() * 1.6, tw: rng() * Math.PI * 2 });
  }
  const rocks = [];
  for (let i = 0; i < 9; i++) {
    const points = [];
    const n = 7 + Math.floor(rng() * 4);
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2;
      points.push({ a, r: 26 + rng() * 42 });
    }
    rocks.push({ x: rng() * VIEW.width, y: rng() * VIEW.height, points, rot: rng() * Math.PI * 2, hue: rng() < 0.5 ? '#0b1030' : '#120a2e' });
  }
  return { stars, rocks };
}

function drawBackdrop(ctx, backdrop, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#070b1e');
  grad.addColorStop(0.55, '#04060f');
  grad.addColorStop(1, '#0a0618');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Nebula wash.
  const neb = ctx.createRadialGradient(980, 120, 40, 980, 120, 420);
  neb.addColorStop(0, 'rgba(177, 75, 255, 0.14)');
  neb.addColorStop(1, 'rgba(177, 75, 255, 0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const neb2 = ctx.createRadialGradient(180, 620, 30, 180, 620, 380);
  neb2.addColorStop(0, 'rgba(77, 232, 255, 0.10)');
  neb2.addColorStop(1, 'rgba(77, 232, 255, 0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  for (const s of backdrop.stars) {
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 1.5 + s.tw);
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Reef rocks: dark silhouettes with a neon rim.
  for (const rock of backdrop.rocks) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rot);
    ctx.beginPath();
    rock.points.forEach((p, i) => {
      const x = Math.cos(p.a) * p.r;
      const y = Math.sin(p.a) * p.r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = rock.hue;
    ctx.fill();
    ctx.strokeStyle = 'rgba(125, 90, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

function drawLivesIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(6, 5);
  ctx.lineTo(3, 9);
  ctx.lineTo(0, 6);
  ctx.lineTo(-3, 9);
  ctx.lineTo(-6, 5);
  ctx.closePath();
  ctx.fillStyle = COLORS.skiff;
  ctx.fill();
  ctx.restore();
}

export function drawHud(ctx, state) {
  const mult = state.multiplier;
  ctx.textBaseline = 'alphabetic';

  // Top bar.
  ctx.fillStyle = 'rgba(3, 6, 18, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, 64);

  // Lives, top-left.
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 24, 26);
  for (let i = 0; i < 3; i++) {
    if (i < state.lives) drawLivesIcon(ctx, 44 + i * 28, 46, 1);
    else {
      ctx.save();
      ctx.globalAlpha = 0.25;
      drawLivesIcon(ctx, 44 + i * 28, 46, 1);
      ctx.restore();
    }
  }

  // Score, top-centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('SCORE', VIEW.width / 2, 22);
  ctx.fillStyle = COLORS.hud;
  ctx.font = '800 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), VIEW.width / 2, 54);
  if (mult > 1) {
    ctx.fillStyle = COLORS.shard;
    ctx.font = '800 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`COMBO x${mult}`, VIEW.width / 2 + 150, 48);
  }

  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WAVE', VIEW.width - 24, 26);
  ctx.fillStyle = COLORS.hud;
  ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${state.wave} / 8`, VIEW.width - 24, 54);

  // Shard progress, bottom-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`SHARDS  ${state.shardsCollected} / ${state.shardsNeeded}`, 24, VIEW.height - 22);
  const barW = 180;
  const frac = Math.min(1, state.shardsCollected / Math.max(1, state.shardsNeeded));
  ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
  ctx.fillRect(24, VIEW.height - 14, barW, 6);
  ctx.fillStyle = COLORS.shard;
  ctx.fillRect(24, VIEW.height - 14, barW * frac, 6);

  // Shield timer, bottom-right.
  if (state.player.shield > 0) {
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.shield;
    ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`SHIELD ${Math.ceil(state.player.shield)}s`, VIEW.width - 24, VIEW.height - 22);
  }
  if (state.boss && state.boss.hp > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.eel;
    ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('STORM EEL', VIEW.width / 2, VIEW.height - 40);
    const bw = 220;
    ctx.fillStyle = 'rgba(177, 75, 255, 0.3)';
    ctx.fillRect(VIEW.width / 2 - bw / 2, VIEW.height - 32, bw, 8);
    ctx.fillStyle = COLORS.eel;
    ctx.fillRect(VIEW.width / 2 - bw / 2, VIEW.height - 32, (bw * state.boss.hp) / 3, 8);
  }
}

function drawWorld(ctx, state, time) {
  for (const well of state.wells) drawWell(ctx, well, time);
  for (const shard of state.shards) drawShard(ctx, shard, time);
  for (const pickup of state.pickups) drawPickup(ctx, pickup, time);
  for (const mine of state.mines) drawMine(ctx, mine, time);
  for (const drone of state.drones) drawDrone(ctx, drone, time);
  for (const eel of state.eels) drawEel(ctx, eel);
  for (const comet of state.comets) drawComet(ctx, comet);
  for (const s of state.stormShards) drawStormShard(ctx, s);
  drawParticles(ctx, state.particles);
  if (state.mode === 'playing' || state.mode === 'dying') drawSkiff(ctx, state.player, time);
}

export function drawTitle(ctx, state, time) {
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hud;
  ctx.font = '900 84px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = COLORS.skiff;
  ctx.shadowBlur = 30;
  ctx.fillText('LUMEN DRIFT', VIEW.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.shard;
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Harvest the light. Dodge the void.', VIEW.width / 2, 300);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Arrows / WASD to fly  ·  SPACE or CLICK to dash  ·  Near misses build your combo', VIEW.width / 2, 350);
  ctx.fillText('Collect the shard quota to clear each wave  ·  Storm Eel boss on waves 3 and 6', VIEW.width / 2, 380);
  ctx.fillStyle = COLORS.hud;
  ctx.font = '800 24px "Segoe UI", system-ui, sans-serif';
  ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.fillText('PRESS ENTER OR CLICK TO DRIFT', VIEW.width / 2, 460);
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('8 waves  ·  6 hazards  ·  3 lives  ·  M to mute', VIEW.width / 2, 520);
  // A few decorative shards drifting on the title screen.
  for (const shard of state.shards) drawShard(ctx, shard, time);
}

export function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(2, 4, 12, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  if (state.won) {
    ctx.fillStyle = COLORS.shard;
    ctx.font = '900 72px "Segoe UI", system-ui, sans-serif';
    ctx.shadowColor = COLORS.shard;
    ctx.shadowBlur = 26;
    ctx.fillText('REEF CLEARED!', VIEW.width / 2, 250);
    ctx.shadowBlur = 0;
  } else {
    ctx.fillStyle = '#ff5c7a';
    ctx.font = '900 72px "Segoe UI", system-ui, sans-serif';
    ctx.shadowColor = '#ff2e63';
    ctx.shadowBlur = 26;
    ctx.fillText('GAME OVER', VIEW.width / 2, 250);
    ctx.shadowBlur = 0;
  }
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`The reef keeps your light. You reached wave ${state.wave} of 8.`, VIEW.width / 2, 300);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW.width / 2, 360);
  ctx.fillStyle = COLORS.shard;
  ctx.font = '900 64px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), VIEW.width / 2, 430);
  ctx.fillStyle = COLORS.hud;
  ctx.font = '700 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Best combo x${state.bestMultiplier}  ·  Shards harvested ${state.totalShards}`, VIEW.width / 2, 480);
  ctx.fillStyle = COLORS.hud;
  ctx.font = '800 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS R TO DRIFT AGAIN', VIEW.width / 2, 540);
}

export function drawWaveBanner(ctx, state) {
  if (state.bannerTimer <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.bannerTimer);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hud;
  ctx.font = '900 56px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = COLORS.skiff;
  ctx.shadowBlur = 24;
  ctx.fillText(`WAVE ${state.wave}`, VIEW.width / 2, 330);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.shard;
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Harvest ${state.shardsNeeded} shards${state.boss ? '  ·  STORM EEL INBOUND' : ''}`, VIEW.width / 2, 372);
  ctx.restore();
}

export function render(ctx, state, backdrop, time) {
  drawBackdrop(ctx, backdrop, time);
  if (state.mode === 'title') {
    drawTitle(ctx, state, time);
    return;
  }
  drawWorld(ctx, state, time);
  drawHud(ctx, state);
  if (state.mode === 'playing' || state.mode === 'dying') drawWaveBanner(ctx, state);
  if (state.mode === 'gameover') drawGameOver(ctx, state);
}
