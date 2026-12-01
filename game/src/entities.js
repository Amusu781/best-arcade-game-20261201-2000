// Entities: the solar skiff, light shards, the six hazard types, pickups and particles.
// Each entity is a plain object; each has an update and a draw.
import { COLORS, HAZARD, PLAYER, VIEW } from './config.js';
import { range } from './random.js';

export function createPlayer() {
  return {
    x: VIEW.width / 2,
    y: VIEW.height / 2 + 120,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    dashTimer: 0,
    dashCooldown: 0,
    invulnerable: 0,
    shield: 0,
    trail: [],
  };
}

export function spawnShard(rng, x, y) {
  return {
    x: x ?? range(rng, 60, VIEW.width - 60),
    y: y ?? range(rng, 90, VIEW.height - 60),
    r: 9,
    phase: rng() * Math.PI * 2,
    bob: range(rng, 0.4, 1.2),
  };
}

export function spawnMine(rng) {
  return {
    x: range(rng, 70, VIEW.width - 70),
    y: range(rng, 110, VIEW.height - 70),
    r: HAZARD.mineRadius,
    phase: rng() * Math.PI * 2,
    drift: range(rng, -12, 12),
  };
}

export function spawnEel(rng, boss) {
  const y = range(rng, 140, VIEW.height - 140);
  const head = { x: -40, y, vx: HAZARD.eelSpeed * (boss ? 0.8 : 1), vy: 0 };
  return {
    boss,
    hp: boss ? HAZARD.bossHp : 1,
    head,
    body: [{ x: head.x, y }],
    trail: [{ x: head.x, y }],
    phase: rng() * Math.PI * 2,
    amp: boss ? 90 : 60,
    freq: boss ? 1.6 : 2.2,
    hitFlash: 0,
  };
}

export function spawnWell(rng) {
  return { x: range(rng, 200, VIEW.width - 200), y: range(rng, 160, VIEW.height - 160), r: HAZARD.wellRadius, phase: rng() * Math.PI * 2 };
}

export function spawnDrone(rng) {
  const dir = rng() < 0.5 ? 1 : -1;
  return {
    x: dir > 0 ? 40 : VIEW.width - 40,
    y: range(rng, 130, VIEW.height - 200),
    dir,
    speed: HAZARD.droneSpeed,
    r: 16,
    phase: rng() * Math.PI * 2,
  };
}

export function spawnComet(rng) {
  return {
    x: range(rng, 60, VIEW.width - 60),
    y: -30,
    vx: range(rng, -90, 90),
    vy: HAZARD.cometSpeed,
    r: 11,
    trail: [],
  };
}

export function spawnStormShard(rng, fromLeft) {
  return {
    x: fromLeft ? -20 : VIEW.width + 20,
    y: range(rng, 100, VIEW.height - 80),
    vx: (fromLeft ? 1 : -1) * HAZARD.stormShardSpeed,
    vy: range(rng, -40, 40),
    r: 10,
    spin: range(rng, -6, 6),
    angle: rng() * Math.PI,
  };
}

export function spawnPickup(rng, kind) {
  return {
    kind, // 'shield' | 'credit'
    x: range(rng, 90, VIEW.width - 90),
    y: range(rng, 120, VIEW.height - 90),
    r: 14,
    phase: rng() * Math.PI * 2,
    life: 12,
  };
}

export function spawnBurst(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, max: 0.9, color, r: 2 + Math.random() * 3 });
  }
}

// --- updates ---

export function updatePlayer(player, input, dt) {
  if (player.dashCooldown > 0) player.dashCooldown -= dt;
  if (player.invulnerable > 0) player.invulnerable -= dt;
  if (player.shield > 0) player.shield -= dt;

  let ax = 0;
  let ay = 0;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  const len = Math.hypot(ax, ay);
  if (len > 0) {
    ax /= len;
    ay /= len;
    player.angle = Math.atan2(ay, ax);
  }
  if (input.dashQueued && player.dashCooldown <= 0 && len > 0) {
    player.dashTimer = PLAYER.dashTime;
    player.dashCooldown = PLAYER.dashCooldown;
    player.vx = ax * PLAYER.dashSpeed;
    player.vy = ay * PLAYER.dashSpeed;
    input.dashQueued = false;
  } else if (player.dashTimer > 0) {
    player.dashTimer -= dt;
  } else {
    player.vx += ax * PLAYER.thrust * dt;
    player.vy += ay * PLAYER.thrust * dt;
    player.vx *= Math.pow(PLAYER.drag, dt * 60);
    player.vy *= Math.pow(PLAYER.drag, dt * 60);
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > PLAYER.maxSpeed) {
      player.vx = (player.vx / speed) * PLAYER.maxSpeed;
      player.vy = (player.vy / speed) * PLAYER.maxSpeed;
    }
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = Math.max(24, Math.min(VIEW.width - 24, player.x));
  player.y = Math.max(76, Math.min(VIEW.height - 24, player.y));
  player.trail.unshift({ x: player.x, y: player.y });
  if (player.trail.length > 14) player.trail.pop();
}

export function updateEel(eel, dt, time) {
  eel.head.x += eel.head.vx * dt;
  eel.head.y += Math.sin(time * eel.freq + eel.phase) * eel.amp * dt;
  eel.head.y = Math.max(100, Math.min(VIEW.height - 60, eel.head.y));
  // Trail sampling: segments sit a fixed path-distance apart, so the serpent
  // reads as a long body instead of a tight cluster around the head.
  eel.trail.unshift({ x: eel.head.x, y: eel.head.y });
  if (eel.trail.length > 80) eel.trail.pop();
  const spacing = eel.boss ? 18 : 16;
  const maxSeg = eel.boss ? HAZARD.bossSegments : HAZARD.eelSegments;
  eel.body = [];
  let last = eel.trail[0];
  eel.body.push({ x: last.x, y: last.y });
  let acc = 0;
  for (let i = 1; i < eel.trail.length && eel.body.length < maxSeg; i++) {
    const p = eel.trail[i];
    acc += Math.hypot(p.x - last.x, p.y - last.y);
    if (acc >= spacing) {
      eel.body.push({ x: p.x, y: p.y });
      last = p;
      acc = 0;
    }
  }
  if (eel.hitFlash > 0) eel.hitFlash -= dt;
  return eel.head.x > VIEW.width + 220;
}

export function updateDrone(drone, dt) {
  drone.x += drone.dir * drone.speed * dt;
  if (drone.x < 40) drone.dir = 1;
  if (drone.x > VIEW.width - 40) drone.dir = -1;
}

export function updateComet(comet, dt) {
  comet.trail.unshift({ x: comet.x, y: comet.y });
  if (comet.trail.length > 10) comet.trail.pop();
  comet.x += comet.vx * dt;
  comet.y += comet.vy * dt;
  return comet.y > VIEW.height + 40;
}

export function updateStormShard(shard, dt) {
  shard.x += shard.vx * dt;
  shard.y += shard.vy * dt;
  shard.angle += shard.spin * dt;
  return shard.x < -40 || shard.x > VIEW.width + 40;
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

// --- drawing ---

export function drawSkiff(ctx, player, time) {
  const blink = player.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle + Math.PI / 2);
  if (player.shield > 0) {
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.strokeStyle = COLORS.shield;
    ctx.globalAlpha = 0.55 + 0.25 * Math.sin(time * 6);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.globalAlpha = blink ? 0.35 : 1;
  // Hull: a swept solar skiff, cyan with a white sail stripe.
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(11, 8);
  ctx.lineTo(6, 16);
  ctx.lineTo(0, 11);
  ctx.lineTo(-6, 16);
  ctx.lineTo(-11, 8);
  ctx.closePath();
  ctx.fillStyle = COLORS.skiff;
  ctx.shadowColor = COLORS.skiff;
  ctx.shadowBlur = 14;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(4, 6);
  ctx.lineTo(-4, 6);
  ctx.closePath();
  ctx.fillStyle = COLORS.skiffTrim;
  ctx.fill();
  // Engine glow.
  ctx.beginPath();
  ctx.arc(0, 16, 4 + Math.sin(time * 20) * 1.2, 0, Math.PI * 2);
  ctx.fillStyle = '#bff6ff';
  ctx.fill();
  ctx.restore();
}

export function drawShard(ctx, shard, time) {
  const pulse = 0.75 + 0.25 * Math.sin(time * 4 + shard.phase);
  const bobY = Math.sin(time * 2 + shard.phase) * 3 * shard.bob;
  ctx.save();
  ctx.translate(shard.x, shard.y + bobY);
  ctx.rotate(time * 1.5 + shard.phase);
  ctx.globalAlpha = pulse;
  ctx.shadowColor = COLORS.shard;
  ctx.shadowBlur = 16;
  ctx.fillStyle = COLORS.shard;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(6, 0);
  ctx.lineTo(0, 10);
  ctx.lineTo(-6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.shardGlow;
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(3, 0);
  ctx.lineTo(0, 5);
  ctx.lineTo(-3, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawMine(ctx, mine, time) {
  const pulse = 1 + HAZARD.minePulse * Math.sin(time * 3 + mine.phase);
  const r = mine.r * pulse;
  ctx.save();
  ctx.translate(mine.x, mine.y);
  ctx.shadowColor = COLORS.mine;
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#2a0a18';
  ctx.strokeStyle = COLORS.mine;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Spikes.
  ctx.strokeStyle = COLORS.mine;
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + mine.phase * 0.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineTo(Math.cos(a) * (r + 9), Math.sin(a) * (r + 9));
    ctx.stroke();
  }
  ctx.fillStyle = COLORS.mine;
  ctx.beginPath();
  ctx.arc(0, 0, 5 + 2 * Math.sin(time * 5 + mine.phase), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawEel(ctx, eel) {
  ctx.save();
  const color = COLORS.eel;
  // A faint spine through the segments so the serpent reads at thumbnail size.
  if (eel.body.length > 1) {
    ctx.beginPath();
    ctx.moveTo(eel.body[0].x, eel.body[0].y);
    for (let i = 1; i < eel.body.length; i++) ctx.lineTo(eel.body[i].x, eel.body[i].y);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = eel.boss ? 14 : 9;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  for (let i = eel.body.length - 1; i >= 0; i--) {
    const seg = eel.body[i];
    const t = 1 - i / eel.body.length;
    const r = eel.boss ? 8 + 12 * t : 5 + 9 * t;
    ctx.beginPath();
    ctx.arc(seg.x, seg.y, r, 0, Math.PI * 2);
    ctx.fillStyle = i === 0 ? COLORS.eelHead : color;
    ctx.globalAlpha = 0.45 + 0.55 * t;
    ctx.shadowColor = color;
    ctx.shadowBlur = eel.boss ? 20 : 12;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  // Boss eyes and HP pips.
  const head = eel.body[0];
  if (head) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(head.x - 4, head.y - 5, 2.5, 0, Math.PI * 2);
    ctx.arc(head.x + 4, head.y - 5, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#12041f';
    ctx.beginPath();
    ctx.arc(head.x - 4, head.y - 5, 1.2, 0, Math.PI * 2);
    ctx.arc(head.x + 4, head.y - 5, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (eel.boss && eel.hitFlash > 0) {
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(head.x, head.y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function drawWell(ctx, well, time) {
  ctx.save();
  ctx.translate(well.x, well.y);
  ctx.rotate(time * 1.2);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(0, 0, well.r + i * 14 + Math.sin(time * 3 + i) * 3, 0, Math.PI * 2);
    ctx.strokeStyle = COLORS.well;
    ctx.globalAlpha = 0.7 - i * 0.2;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.shadowColor = COLORS.well;
  ctx.shadowBlur = 20;
  ctx.fillStyle = '#0a1030';
  ctx.beginPath();
  ctx.arc(0, 0, well.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#cdd8ff';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawDrone(ctx, drone, time) {
  ctx.save();
  ctx.translate(drone.x, drone.y);
  // A faint sweep beam below the drone.
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.lineTo(-14, 110);
  ctx.lineTo(14, 110);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 122, 26, 0.05)';
  ctx.fill();
  ctx.shadowColor = COLORS.drone;
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#2a1200';
  ctx.strokeStyle = COLORS.drone;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, drone.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.drone;
  ctx.beginPath();
  ctx.arc(Math.sin(time * 6) * 4, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawComet(ctx, comet) {
  ctx.save();
  for (let i = comet.trail.length - 1; i >= 0; i--) {
    const t = comet.trail[i];
    ctx.globalAlpha = 0.5 * (1 - i / comet.trail.length);
    ctx.fillStyle = COLORS.comet;
    ctx.beginPath();
    ctx.arc(t.x, t.y, comet.r * (1 - i / comet.trail.length) * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.shadowColor = COLORS.comet;
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#fff3e0';
  ctx.beginPath();
  ctx.arc(comet.x, comet.y, comet.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawStormShard(ctx, shard) {
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(shard.angle);
  ctx.shadowColor = COLORS.stormShard;
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#33060d';
  ctx.strokeStyle = COLORS.stormShard;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(9, 0);
  ctx.lineTo(0, 13);
  ctx.lineTo(-9, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawPickup(ctx, pickup, time) {
  const pulse = 1 + 0.15 * Math.sin(time * 5 + pickup.phase);
  ctx.save();
  ctx.translate(pickup.x, pickup.y);
  ctx.scale(pulse, pulse);
  ctx.shadowBlur = 16;
  if (pickup.kind === 'shield') {
    ctx.shadowColor = COLORS.shield;
    ctx.strokeStyle = COLORS.shield;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.shield;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.shadowColor = COLORS.credit;
    ctx.fillStyle = COLORS.credit;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
      const a2 = a + Math.PI / 5;
      ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.lineTo(Math.cos(a2) * 6, Math.sin(a2) * 6);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
