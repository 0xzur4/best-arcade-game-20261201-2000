// VOID STRIKER — the renderer. One canvas, one fixed 1280x720 logical field scaled to the
// window, everything drawn in code: starfield, nebula glow, the striker, five enemy kinds,
// bullets, power-ups, particles and the HUD. Four screens: title, play, paused, over, win.

import { FIELD, FONT, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale);
    canvas.height = Math.round(FIELD.height * scale);
    canvas.style.width = `${canvas.width}px`;
    canvas.style.height = `${canvas.height}px`;
  }

  function fit() {
    const scale = canvas.width / FIELD.width;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function drawBackground(state) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Two soft nebula blobs, drawn as radial gradients.
    const nebA = ctx.createRadialGradient(300, 160, 20, 300, 160, 420);
    nebA.addColorStop(0, 'rgba(38, 52, 120, 0.55)');
    nebA.addColorStop(1, 'rgba(38, 52, 120, 0)');
    ctx.fillStyle = nebA;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const nebB = ctx.createRadialGradient(1020, 560, 20, 1020, 560, 380);
    nebB.addColorStop(0, 'rgba(96, 28, 92, 0.5)');
    nebB.addColorStop(1, 'rgba(96, 28, 92, 0)');
    ctx.fillStyle = nebB;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of state.stars) {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(star.twinkle));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = PALETTE.star;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayer(state) {
    const p = state.player;
    if (!p.alive) return;
    if (p.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    // Engine flame.
    const flame = 10 + Math.sin(state.time * 30) * 4;
    ctx.fillStyle = '#ff9f43';
    ctx.beginPath();
    ctx.moveTo(-6, 16);
    ctx.lineTo(0, 16 + flame);
    ctx.lineTo(6, 16);
    ctx.closePath();
    ctx.fill();
    // Hull: a sleek arrow ship.
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(16, 12);
    ctx.lineTo(7, 8);
    ctx.lineTo(0, 14);
    ctx.lineTo(-7, 8);
    ctx.lineTo(-16, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.playerCore;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(5, 6);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    // Shield ring.
    if (p.shield) {
      ctx.strokeStyle = 'rgba(77, 159, 255, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 30 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function enemyColour(kind) {
    if (kind === 'weaver') return '#ff9f43';
    if (kind === 'darter') return '#c56cff';
    if (kind === 'splitter') return '#ff6b9d';
    if (kind === 'mini') return '#ff8fb0';
    if (kind === 'shooter') return '#7dff6a';
    return '#ff5d7a';
  }

  function drawEnemy(e, time) {
    const colour = enemyColour(e.kind);
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.fillStyle = colour;
    ctx.strokeStyle = colour;
    if (e.kind === 'drifter') {
      // Spiked rock.
      ctx.beginPath();
      ctx.moveTo(0, -e.radius);
      ctx.lineTo(e.radius * 0.8, -e.radius * 0.3);
      ctx.lineTo(e.radius, e.radius * 0.6);
      ctx.lineTo(0, e.radius);
      ctx.lineTo(-e.radius, e.radius * 0.6);
      ctx.lineTo(-e.radius * 0.8, -e.radius * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(-e.radius * 0.3, -e.radius * 0.2, e.radius * 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'weaver') {
      // Crescent blade, spinning slowly.
      ctx.rotate(Math.sin(time * 2 + e.t) * 0.4);
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0.3, Math.PI * 2 - 0.3);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'darter') {
      // Arrowhead that telegraphs its dive.
      const diving = e.state === 'dive';
      ctx.rotate(diving ? Math.atan2(e.vy, e.vx) + Math.PI / 2 : 0);
      ctx.beginPath();
      ctx.moveTo(0, -e.radius - 6);
      ctx.lineTo(e.radius, e.radius);
      ctx.lineTo(0, e.radius * 0.4);
      ctx.lineTo(-e.radius, e.radius);
      ctx.closePath();
      ctx.fill();
      if (e.state === 'aim') {
        ctx.strokeStyle = 'rgba(197, 108, 255, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(0, e.radius);
        ctx.lineTo(0, e.radius + 60);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    } else if (e.kind === 'splitter') {
      // Twin-lobed cell.
      ctx.beginPath();
      ctx.arc(-e.radius * 0.45, 0, e.radius * 0.62, 0, Math.PI * 2);
      ctx.arc(e.radius * 0.45, 0, e.radius * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(-e.radius * 0.45, -e.radius * 0.2, 3, 0, Math.PI * 2);
      ctx.arc(e.radius * 0.45, -e.radius * 0.2, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'mini') {
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Shooter: hex turret with a glowing barrel.
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const x = Math.cos(a) * e.radius;
        const y = Math.sin(a) * e.radius;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0a2010';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d8ffd0';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBullets(state) {
    for (const b of state.bullets) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);
      ctx.fillStyle = PALETTE.bullet;
      ctx.beginPath();
      ctx.ellipse(0, 0, 3, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.ellipse(0, 0, 1.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const b of state.enemyBullets) {
      ctx.fillStyle = PALETTE.enemyBullet;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd7de';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPowerups(state) {
    for (const u of state.powerups) {
      const colour = u.kind === 'shield' ? PALETTE.powerShield : u.kind === 'rapid' ? PALETTE.powerRapid : PALETTE.powerSpread;
      ctx.save();
      ctx.translate(u.x, u.y + Math.sin(u.t * 4) * 2);
      ctx.fillStyle = 'rgba(7, 10, 24, 0.9)';
      ctx.strokeStyle = colour;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = colour;
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(u.kind === 'shield' ? 'S' : u.kind === 'rapid' ? 'R' : 'W', 0, 1);
      ctx.restore();
    }
  }

  function drawParticles(state) {
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.colour;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawFloaters(state) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.font = `bold 20px ${FONT}`;
      ctx.fillStyle = f.colour;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, best) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText(`SCORE ${state.score}`, 20, 38);
    ctx.font = `20px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, 20, 66);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 20, 38);
    ctx.font = `20px ${FONT}`;
    ctx.fillStyle = state.combo > 1 ? '#ffe45e' : PALETTE.muted;
    ctx.fillText(state.combo > 1 ? `COMBO x${state.combo}` : 'COMBO x1', FIELD.width - 20, 66);
    // Lives as little ships, top centre.
    ctx.textAlign = 'center';
    for (let i = 0; i < state.lives; i += 1) {
      const x = FIELD.width / 2 - 30 + i * 30;
      ctx.fillStyle = PALETTE.player;
      ctx.beginPath();
      ctx.moveTo(x, 22);
      ctx.lineTo(x + 9, 38);
      ctx.lineTo(x, 33);
      ctx.lineTo(x - 9, 38);
      ctx.closePath();
      ctx.fill();
    }
    // Active power-up timers.
    ctx.textAlign = 'left';
    ctx.font = `bold 18px ${FONT}`;
    let ty = 96;
    if (state.player.shield) {
      ctx.fillStyle = PALETTE.powerShield;
      ctx.fillText('SHIELD', 20, ty);
      ty += 24;
    }
    if (state.player.rapidTimer > 0) {
      ctx.fillStyle = PALETTE.powerRapid;
      ctx.fillText(`RAPID ${Math.ceil(state.player.rapidTimer)}s`, 20, ty);
      ty += 24;
    }
    if (state.player.spreadTimer > 0) {
      ctx.fillStyle = PALETTE.powerSpread;
      ctx.fillText(`SPREAD ${Math.ceil(state.player.spreadTimer)}s`, 20, ty);
    }
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(10, 13, 32, 0.88)';
    ctx.strokeStyle = 'rgba(77, 243, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fill();
    ctx.stroke();
  }

  function drawTitle(state, best) {
    drawBackground(state);
    for (const e of state.enemies) drawEnemy(e, state.time);
    drawParticles(state);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.player;
    ctx.font = `bold 84px ${FONT}`;
    ctx.fillText('VOID STRIKER', FIELD.width / 2, 210);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `26px ${FONT}`;
    ctx.fillText('A neon arcade shooter — clear wave 10 to win the sector', FIELD.width / 2, 262);
    panel(FIELD.width / 2 - 330, 310, 660, 150);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    ctx.fillText('WASD / arrows — fly      cannons fire automatically', FIELD.width / 2, 350);
    ctx.fillText('Grab S shield, R rapid fire, W spread shot', FIELD.width / 2, 382);
    ctx.fillText('Chain kills for a combo multiplier up to x8', FIELD.width / 2, 414);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `19px ${FONT}`;
    ctx.fillText('P pause    M sound    R restart', FIELD.width / 2, 500);
    ctx.fillStyle = '#ffe45e';
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('Press SPACE or click to launch', FIELD.width / 2, 560);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `20px ${FONT}`;
      ctx.fillText(`Best score: ${best}`, FIELD.width / 2, 600);
    }
  }

  function drawOver(state, best) {
    drawBackground(state);
    drawParticles(state);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `bold 72px ${FONT}`;
    ctx.fillText('SHIP DOWN', FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `30px ${FONT}`;
    ctx.fillText(`Score ${state.score}    Wave ${state.wave}    Kills ${state.kills}`, FIELD.width / 2, 320);
    ctx.font = `24px ${FONT}`;
    ctx.fillStyle = state.score >= best && state.score > 0 ? '#ffe45e' : PALETTE.muted;
    ctx.fillText(state.score >= best && state.score > 0 ? 'NEW BEST!' : `Best ${best}`, FIELD.width / 2, 366);
    ctx.fillStyle = '#ffe45e';
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('Press SPACE or click to fly again', FIELD.width / 2, 450);
  }

  function drawWin(state, best) {
    drawBackground(state);
    drawParticles(state);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7dff6a';
    ctx.font = `bold 68px ${FONT}`;
    ctx.fillText('SECTOR CLEARED', FIELD.width / 2, 240);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `28px ${FONT}`;
    ctx.fillText('Wave 10 is down. The void is yours, pilot.', FIELD.width / 2, 300);
    ctx.font = `30px ${FONT}`;
    ctx.fillText(`Score ${state.score}    Kills ${state.kills}`, FIELD.width / 2, 352);
    ctx.fillStyle = '#ffe45e';
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('Press SPACE to keep flying endless — or R to restart', FIELD.width / 2, 440);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(7, 10, 24, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 56px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
    ctx.font = `22px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press P or SPACE to resume', FIELD.width / 2, FIELD.height / 2 + 44);
  }

  function draw(state, screen, best) {
    resize();
    fit();
    ctx.save();
    if (state.shake > 0) {
      const mag = state.shake * 18;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
    } else if (screen === SCREEN_OVER) {
      drawOver(state, best);
    } else if (screen === SCREEN_WIN) {
      drawWin(state, best);
    } else {
      drawBackground(state);
      drawPowerups(state);
      for (const e of state.enemies) drawEnemy(e, state.time);
      drawBullets(state);
      drawPlayer(state);
      drawParticles(state);
      drawFloaters(state);
      drawHud(state, best);
      if (state.waveClearTimer > 0 && state.phase === 'play') {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#7dff6a';
        ctx.font = `bold 40px ${FONT}`;
        ctx.fillText(`WAVE ${state.wave}`, FIELD.width / 2, FIELD.height / 2 - 60);
      }
      if (screen === SCREEN_PAUSED) drawPaused();
    }
    ctx.restore();
  }

  return { draw, resize };
}
