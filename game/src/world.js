// VOID STRIKER — the rules. A vertical arcade shooter: the striker flies the lower half
// of the field, enemies descend in waves, bullets fly up, kills chain a combo multiplier,
// power-ups drop, and clearing wave 10 wins the sector (then endless mode continues).
// The world is pure data plus a fixed-step update, so screenshots and tests can step it
// deterministically from any seed.

import { COMBO, ENEMY, EXTRA_LIFE, FIELD, LIVES, PLAYER, POOL, POWERUP, SCORE, WAVE } from './config.js';
import { randomInt, randomPick } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_KILL = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE = 8;
export const EVENT_WIN = 16;
export const EVENT_POWERUP = 32;

export const KIND_DRIFTER = 'drifter';
export const KIND_WEAVER = 'weaver';
export const KIND_DARTER = 'darter';
export const KIND_SPLITTER = 'splitter';
export const KIND_MINI = 'mini';
export const KIND_SHOOTER = 'shooter';

const ENEMY_KINDS = [KIND_DRIFTER, KIND_WEAVER, KIND_DARTER, KIND_SPLITTER, KIND_SHOOTER];
const POWERUP_KINDS = ['shield', 'rapid', 'spread'];

/** Which enemy kinds a wave may use: shooters join from wave 3, darters from wave 2. */
function kindsForWave(wave) {
  const kinds = [KIND_DRIFTER, KIND_WEAVER];
  if (wave >= 2) kinds.push(KIND_DARTER, KIND_SPLITTER);
  if (wave >= 3) kinds.push(KIND_SHOOTER);
  return kinds;
}

function waveSize(wave) {
  return Math.min(WAVE.maxCount, WAVE.baseCount + (wave - 1) * WAVE.perWave);
}

function spawnInterval(wave) {
  return Math.max(WAVE.minInterval, WAVE.spawnInterval * Math.pow(WAVE.intervalScale, wave - 1));
}

export function createWorld(random) {
  const state = {
    time: 0,
    phase: 'title',
    score: 0,
    best: 0,
    lives: LIVES,
    wave: 1,
    waveSpawned: 0,
    waveToSpawn: waveSize(1),
    spawnTimer: 0.6,
    combo: 1,
    comboTimer: 0,
    nextLifeAt: EXTRA_LIFE.every,
    kills: 0,
    shake: 0,
    waveClearTimer: 0,
    wonOnce: false,
    player: {
      x: FIELD.width / 2,
      y: FIELD.height - 110,
      vx: 0,
      vy: 0,
      invulnerable: 0,
      fireTimer: 0,
      shield: false,
      rapidTimer: 0,
      spreadTimer: 0,
      alive: true,
    },
    bullets: [],
    enemyBullets: [],
    enemies: [],
    powerups: [],
    particles: [],
    stars: [],
    floaters: [],
  };

  for (let i = 0; i < 90; i += 1) {
    state.stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      size: 1 + random() * 2,
      speed: 12 + random() * 40,
      twinkle: random() * Math.PI * 2,
    });
  }

  function reset() {
    state.time = 0;
    state.phase = 'play';
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.waveSpawned = 0;
    state.waveToSpawn = waveSize(1);
    state.spawnTimer = 0.6;
    state.combo = 1;
    state.comboTimer = 0;
    state.nextLifeAt = EXTRA_LIFE.every;
    state.kills = 0;
    state.shake = 0;
    state.waveClearTimer = 0;
    state.wonOnce = false;
    state.player.x = FIELD.width / 2;
    state.player.y = FIELD.height - 110;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.invulnerable = 0;
    state.player.fireTimer = 0;
    state.player.shield = false;
    state.player.rapidTimer = 0;
    state.player.spreadTimer = 0;
    state.player.alive = true;
    state.bullets.length = 0;
    state.enemyBullets.length = 0;
    state.enemies.length = 0;
    state.powerups.length = 0;
    state.particles.length = 0;
    state.floaters.length = 0;
  }

  function addFloater(x, y, text, colour) {
    if (state.floaters.length > 24) state.floaters.shift();
    state.floaters.push({ x, y, text, colour, life: 1.1 });
  }

  function burst(x, y, colour, count, speed) {
    for (let i = 0; i < count; i += 1) {
      if (state.particles.length >= POOL.particles) return;
      const angle = random() * Math.PI * 2;
      const v = speed * (0.3 + random() * 0.7);
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: 0.4 + random() * 0.4,
        maxLife: 0.8,
        size: 1.5 + random() * 2.5,
        colour,
      });
    }
  }

  function spawnEnemy() {
    if (state.enemies.length >= POOL.enemies) return;
    const kinds = kindsForWave(state.wave);
    const kind = randomPick(random, kinds);
    const spec = ENEMY[kind];
    const speed = spec.speed + (state.wave - 1) * WAVE.speedPerWave;
    const enemy = {
      kind,
      x: 40 + random() * (FIELD.width - 80),
      y: -30 - random() * 40,
      vx: 0,
      vy: speed,
      hp: spec.hp,
      radius: spec.radius,
      speed,
      t: random() * Math.PI * 2,
      baseX: 0,
      state: 'enter',
      stateTimer: 0,
      shotTimer: (spec.shotInterval ?? 0) * (0.5 + random() * 0.5),
    };
    enemy.baseX = enemy.x;
    state.enemies.push(enemy);
    state.waveSpawned += 1;
  }

  function dropPowerup(x, y) {
    if (state.powerups.length >= POOL.powerups) return;
    if (random() > POWERUP.dropChance) return;
    state.powerups.push({ kind: randomPick(random, POWERUP_KINDS), x, y, vy: POWERUP.fallSpeed, t: 0 });
  }

  function fireBullets() {
    const p = state.player;
    if (state.bullets.length > POOL.bullets - 3) return;
    const spread = p.spreadTimer > 0;
    const angles = spread ? [-0.16, 0, 0.16] : [0];
    for (const angle of angles) {
      state.bullets.push({
        x: p.x,
        y: p.y - 22,
        vx: Math.sin(angle) * 720,
        vy: -Math.cos(angle) * 720,
        radius: 4,
      });
    }
  }

  function killEnemy(enemy, index) {
    const base = SCORE[enemy.kind] ?? 50;
    const gained = base * state.combo;
    state.score += gained;
    state.kills += 1;
    state.combo = Math.min(COMBO.max, state.combo + 1);
    state.comboTimer = COMBO.window;
    addFloater(enemy.x, enemy.y, `+${gained}`, '#ffe45e');
    burst(enemy.x, enemy.y, enemyColour(enemy.kind), 14, 260);
    dropPowerup(enemy.x, enemy.y);
    if (enemy.kind === KIND_SPLITTER) {
      for (const dir of [-1, 1]) {
        if (state.enemies.length >= POOL.enemies) break;
        state.enemies.push({
          kind: KIND_MINI,
          x: enemy.x + dir * 18,
          y: enemy.y,
          vx: dir * 140,
          vy: 160,
          hp: 1,
          radius: ENEMY.mini.radius,
          speed: ENEMY.mini.speed,
          t: 0,
          baseX: enemy.x,
          state: 'enter',
          stateTimer: 0,
          shotTimer: 0,
        });
      }
    }
    state.enemies.splice(index, 1);
  }

  function enemyColour(kind) {
    if (kind === KIND_WEAVER) return '#ff9f43';
    if (kind === KIND_DARTER) return '#c56cff';
    if (kind === KIND_SPLITTER || kind === KIND_MINI) return '#ff6b9d';
    if (kind === KIND_SHOOTER) return '#7dff6a';
    return '#ff5d7a';
  }

  function hurtPlayer() {
    const p = state.player;
    if (p.invulnerable > 0 || !p.alive) return EVENT_NONE;
    if (p.shield) {
      p.shield = false;
      p.invulnerable = 1.2;
      burst(p.x, p.y, '#4d9fff', 18, 300);
      addFloater(p.x, p.y - 30, 'SHIELD DOWN', '#4d9fff');
      return EVENT_HIT;
    }
    state.lives -= 1;
    state.combo = 1;
    state.comboTimer = 0;
    state.shake = 0.45;
    p.invulnerable = PLAYER.invulnerable;
    burst(p.x, p.y, '#4df3ff', 26, 340);
    if (state.lives <= 0) {
      p.alive = false;
      burst(p.x, p.y, '#ff5d7a', 40, 420);
      state.phase = 'over';
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  /** Advance the world one fixed step. `input` is { dx, dy, fire }; in attract mode the
   * player never fires and enemies drift as scenery. Returns EVENT_* flags. */
  function step(dt, input, attract) {
    let events = EVENT_NONE;
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    for (const star of state.stars) {
      star.y += star.speed * dt;
      star.twinkle += dt * 3;
      if (star.y > FIELD.height) {
        star.y = -2;
        star.x = random() * FIELD.width;
      }
    }

    const p = state.player;
    if (attract) {
      // Title-screen scenery: a few drifters glide down and fade out at the bottom.
      if (state.enemies.length < 5 && random() < dt * 1.2) {
        const kind = randomPick(random, [KIND_DRIFTER, KIND_WEAVER]);
        state.enemies.push({
          kind,
          x: 60 + random() * (FIELD.width - 120),
          y: -30,
          vx: 0,
          vy: ENEMY[kind].speed * 0.7,
          hp: 99,
          radius: ENEMY[kind].radius,
          speed: ENEMY[kind].speed,
          t: random() * Math.PI * 2,
          baseX: 0,
          state: 'enter',
          stateTimer: 0,
          shotTimer: 0,
        });
        state.enemies[state.enemies.length - 1].baseX = state.enemies[state.enemies.length - 1].x;
      }
      updateEnemies(dt, true);
      updateParticles(dt);
      return EVENT_NONE;
    }

    if (state.phase !== 'play' && state.phase !== 'win') {
      updateParticles(dt);
      updateFloaters(dt);
      return EVENT_NONE;
    }

    // --- player movement ---
    const speed = PLAYER.speed;
    p.x += input.dx * speed * dt;
    p.y += input.dy * speed * dt;
    p.x = Math.max(PLAYER.width / 2 + 8, Math.min(FIELD.width - PLAYER.width / 2 - 8, p.x));
    p.y = Math.max(FIELD.height * 0.35, Math.min(FIELD.height - PLAYER.height / 2 - 12, p.y));
    if (p.invulnerable > 0) p.invulnerable -= dt;
    if (p.rapidTimer > 0) p.rapidTimer -= dt;
    if (p.spreadTimer > 0) p.spreadTimer -= dt;

    // --- firing ---
    p.fireTimer -= dt;
    if (input.fire && p.alive && p.fireTimer <= 0) {
      fireBullets();
      p.fireTimer = p.rapidTimer > 0 ? PLAYER.rapidInterval : PLAYER.fireInterval;
      events |= EVENT_NONE;
    }

    // --- combo decay ---
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }

    // --- spawning ---
    if (state.waveSpawned < state.waveToSpawn) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnEnemy();
        state.spawnTimer = spawnInterval(state.wave) * (0.7 + random() * 0.6);
      }
    } else if (state.enemies.length === 0 && state.waveClearTimer <= 0) {
      // Wave cleared: bonus, fanfare, next wave — or the win at wave 10.
      const bonus = SCORE.waveBonus * state.wave;
      state.score += bonus;
      addFloater(FIELD.width / 2, FIELD.height / 2 - 40, `WAVE ${state.wave} CLEAR  +${bonus}`, '#7dff6a');
      events |= EVENT_WAVE;
      if (state.wave >= WAVE.winWave && !state.wonOnce) {
        state.wonOnce = true;
        state.phase = 'win';
        state.waveClearTimer = 0;
        return events | EVENT_WIN;
      }
      state.wave += 1;
      state.waveSpawned = 0;
      state.waveToSpawn = waveSize(state.wave);
      state.spawnTimer = 1.2;
      state.waveClearTimer = 1.2;
    }
    if (state.waveClearTimer > 0) state.waveClearTimer -= dt;

    updateEnemies(dt, false);
    updateBullets(dt);
    updatePowerups(dt);
    updateParticles(dt);
    updateFloaters(dt);

    // --- collisions: player bullets vs enemies ---
    for (let bi = state.bullets.length - 1; bi >= 0; bi -= 1) {
      const b = state.bullets[bi];
      let consumed = false;
      for (let ei = state.enemies.length - 1; ei >= 0; ei -= 1) {
        const e = state.enemies[ei];
        const dx = b.x - e.x;
        const dy = b.y - e.y;
        const rr = b.radius + e.radius;
        if (dx * dx + dy * dy < rr * rr) {
          e.hp -= 1;
          burst(b.x, b.y, '#ffe45e', 4, 160);
          consumed = true;
          if (e.hp <= 0) {
            killEnemy(e, ei);
            events |= EVENT_KILL;
          }
          break;
        }
      }
      if (consumed) state.bullets.splice(bi, 1);
    }

    // --- collisions: enemies / enemy bullets vs player ---
    if (p.alive && p.invulnerable <= 0) {
      for (let ei = state.enemies.length - 1; ei >= 0; ei -= 1) {
        const e = state.enemies[ei];
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const rr = 12 + e.radius * 0.6;
        if (dx * dx + dy * dy < rr * rr) {
          events |= hurtPlayer();
          state.enemies.splice(ei, 1);
          burst(e.x, e.y, enemyColour(e.kind), 12, 240);
          if (state.phase === 'over') return events;
          break;
        }
      }
      if (state.phase !== 'over') {
        for (let bi = state.enemyBullets.length - 1; bi >= 0; bi -= 1) {
          const b = state.enemyBullets[bi];
          const dx = p.x - b.x;
          const dy = p.y - b.y;
          const rr = 14 + b.radius;
          if (dx * dx + dy * dy < rr * rr) {
            events |= hurtPlayer();
            state.enemyBullets.splice(bi, 1);
            if (state.phase === 'over') return events;
            break;
          }
        }
      }
    }

    // --- collisions: player vs power-ups ---
    for (let i = state.powerups.length - 1; i >= 0; i -= 1) {
      const u = state.powerups[i];
      const dx = p.x - u.x;
      const dy = p.y - u.y;
      if (dx * dx + dy * dy < 34 * 34) {
        if (u.kind === 'shield') {
          p.shield = true;
          addFloater(p.x, p.y - 30, 'SHIELD UP', '#4d9fff');
        } else if (u.kind === 'rapid') {
          p.rapidTimer = POWERUP.rapidSeconds;
          addFloater(p.x, p.y - 30, 'RAPID FIRE', '#ffe45e');
        } else {
          p.spreadTimer = POWERUP.spreadSeconds;
          addFloater(p.x, p.y - 30, 'SPREAD SHOT', '#ff7ad9');
        }
        state.powerups.splice(i, 1);
        events |= EVENT_POWERUP;
      }
    }

    // --- extra life at each score milestone ---
    if (state.score >= state.nextLifeAt) {
      state.nextLifeAt += EXTRA_LIFE.every;
      if (state.lives < EXTRA_LIFE.maxLives) {
        state.lives += 1;
        addFloater(p.x, p.y - 40, 'EXTRA LIFE', '#7dff6a');
      }
    }

    return events;
  }

  function updateEnemies(dt, attract) {
    const p = state.player;
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const e = state.enemies[i];
      e.t += dt;
      if (e.kind === KIND_WEAVER) {
        e.x = e.baseX + Math.sin(e.t * 2.2) * ENEMY.weaver.sway;
        e.y += e.vy * dt;
      } else if (e.kind === KIND_DARTER) {
        if (e.state === 'enter') {
          e.y += e.vy * dt;
          if (e.y > 120) {
            e.state = 'aim';
            e.stateTimer = 0.55;
          }
        } else if (e.state === 'aim') {
          e.stateTimer -= dt;
          e.x += (p.x - e.x) * dt * 1.4;
          e.y += e.vy * dt * 0.4;
          if (e.stateTimer <= 0) {
            e.state = 'dive';
            const dx = p.x - e.x;
            const dy = p.y - e.y;
            const len = Math.max(1, Math.hypot(dx, dy));
            e.vx = (dx / len) * ENEMY.darter.diveSpeed;
            e.vy = (dy / len) * ENEMY.darter.diveSpeed;
          }
        } else {
          e.x += e.vx * dt;
          e.y += e.vy * dt;
        }
      } else if (e.kind === KIND_SHOOTER) {
        e.y += e.vy * dt * 0.6;
        if (e.y > 90 && e.y < FIELD.height * 0.55) e.y += Math.sin(e.t * 1.5) * 18 * dt;
        e.shotTimer -= dt;
        if (!attract && e.shotTimer <= 0 && e.y > 20 && e.y < FIELD.height * 0.6) {
          e.shotTimer = ENEMY.shooter.shotInterval * (0.8 + random() * 0.4);
          const dx = p.x - e.x;
          const dy = p.y - e.y;
          const len = Math.max(1, Math.hypot(dx, dy));
          state.enemyBullets.push({
            x: e.x,
            y: e.y + e.radius,
            vx: (dx / len) * 230,
            vy: (dy / len) * 230,
            radius: 5,
          });
        }
      } else if (e.kind === KIND_MINI) {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.x < 20 || e.x > FIELD.width - 20) e.vx *= -1;
      } else {
        e.y += e.vy * dt;
      }
      if (e.y > FIELD.height + 60 || e.x < -80 || e.x > FIELD.width + 80) {
        state.enemies.splice(i, 1);
      }
    }
  }

  function updateBullets(dt) {
    for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
      const b = state.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -20 || b.x < -20 || b.x > FIELD.width + 20) state.bullets.splice(i, 1);
    }
    for (let i = state.enemyBullets.length - 1; i >= 0; i -= 1) {
      const b = state.enemyBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -20 || b.y > FIELD.height + 20 || b.x < -20 || b.x > FIELD.width + 20) state.enemyBullets.splice(i, 1);
    }
  }

  function updatePowerups(dt) {
    for (let i = state.powerups.length - 1; i >= 0; i -= 1) {
      const u = state.powerups[i];
      u.y += u.vy * dt;
      u.t += dt;
      if (u.y > FIELD.height + 30) state.powerups.splice(i, 1);
    }
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.98;
      pt.vy *= 0.98;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
  }

  function updateFloaters(dt) {
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      const f = state.floaters[i];
      f.y -= 34 * dt;
      f.life -= dt;
      if (f.life <= 0) state.floaters.splice(i, 1);
    }
  }

  return { state, reset, step };
}
