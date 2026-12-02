// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed number of steps, steered by a simple autopilot: it fires
// constantly, steers toward the nearest enemy's column while dodging anything diving into
// its column, so the frame is what a short game really looks like and the same seed always
// gives the same frame.

import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
// The play scene runs 26 s: long enough for wave 1 to clear and wave 2 to be underway,
// so the frame shows real combat, a combo and a wave banner rather than a fresh field.
const SAMPLE = 1 / 30;

/** Danger at a candidate position: enemies and enemy bullets near the column, weighted. */
function dangerAt(state, x, y) {
  let danger = 0;
  for (const e of state.enemies) {
    const dx = Math.abs(e.x - x);
    const dy = e.y - y;
    if (dy < 0 && dy > -260 && dx < 90) danger += (260 + dy) * (1 - dx / 90) * 0.02;
    if (Math.abs(e.y - y) < 40 && dx < 70) danger += 2;
  }
  for (const b of state.enemyBullets) {
    const dx = Math.abs(b.x - x);
    const dy = b.y - y;
    if (dy < 0 && dy > -200 && dx < 50) danger += 3 * (1 - dx / 50);
  }
  return danger;
}

/**
 * Steer the striker: fire always; pick the safest of a few candidate columns, preferring
 * the one under the lowest enemy so shots land; `reckless` pilots only look a moment ahead
 * and take the enemy column even when it is dangerous, so they get caught out as a hurried
 * player is.
 */
function autopilot(state, reckless) {
  const p = state.player;
  const speed = 460;
  let target = null;
  for (const e of state.enemies) {
    if (target === null || e.y > target.y) target = e;
  }
  const candidates = [];
  const centre = target ? target.x : FIELD.width / 2;
  candidates.push(centre);
  candidates.push(FIELD.width / 2);
  candidates.push(Math.max(60, p.x - 140));
  candidates.push(Math.min(FIELD.width - 60, p.x + 140));
  let bestX = p.x;
  let bestScore = Infinity;
  for (const x of candidates) {
    const danger = dangerAt(state, x, p.y);
    const align = Math.abs(x - centre) / FIELD.width;
    const score = reckless ? danger * 0.2 + align : danger + align * 0.6;
    if (score < bestScore) {
      bestScore = score;
      bestX = x;
    }
  }
  const dx = bestX > p.x + 12 ? 1 : bestX < p.x - 12 ? -1 : 0;
  const dy = p.y > FIELD.height - 150 ? -1 : p.y < FIELD.height - 260 ? 1 : 0;
  return { dx, dy, fire: true };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { dx: 0, dy: 0, fire: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const reckless = name === 'end';
  for (let index = 0; index < limit / STEP; index += 1) {
    const input = autopilot(world.state, reckless);
    if (world.step(STEP, input, false) & EVENT_OVER) break;
    if (world.state.phase === 'win') break;
  }
  // Play scene: keep going (up to 12 more seconds) until at least 3 enemies share the
  // frame, so the shot shows combat rather than an empty field between waves.
  if (name === 'play' && world.state.phase === 'play') {
    for (let index = 0; index < 12 / STEP && world.state.enemies.length < 3; index += 1) {
      const input = autopilot(world.state, false);
      if (world.step(STEP, input, false) & EVENT_OVER) break;
    }
  }
  const over = world.state.phase === 'over';
  const won = world.state.phase === 'win';
  return { screen: over ? SCREEN_OVER : won ? SCREEN_WIN : SCREEN_PLAY, best: world.state.score };
}
