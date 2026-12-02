// VOID STRIKER — every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. A neon vertical shoot-'em-up: pilot a lone striker against escalating
// waves, chain kills into a combo multiplier, grab power-ups, clear wave 10 to win.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  width: 44,
  height: 36,
  speed: 460,
  /** Seconds of mercy after taking a hit. */
  invulnerable: 2,
  /** Seconds between shots at base fire rate. */
  fireInterval: 0.19,
  rapidInterval: 0.1,
  /** Bullets in a spread volley. */
  spreadCount: 3,
};

export const LIVES = 3;

/** Points per kill, before the combo multiplier. */
export const SCORE = {
  drifter: 50,
  weaver: 100,
  darter: 150,
  splitter: 120,
  mini: 40,
  shooter: 200,
  waveBonus: 250,
};

/** Enemy motion, per kind. Speeds grow a little every wave. */
export const ENEMY = {
  drifter: { hp: 1, speed: 110, radius: 20 },
  weaver: { hp: 1, speed: 150, radius: 18, sway: 130 },
  darter: { hp: 1, speed: 95, radius: 17, diveSpeed: 280 },
  splitter: { hp: 2, speed: 90, radius: 26 },
  mini: { hp: 1, speed: 210, radius: 11 },
  shooter: { hp: 2, speed: 80, radius: 21, shotInterval: 3.0 },
};

/** Wave tuning: how many enemies a wave holds and how fast they arrive. */
export const WAVE = {
  baseCount: 6,
  perWave: 3,
  maxCount: 34,
  spawnInterval: 1.0,
  minInterval: 0.32,
  intervalScale: 0.94,
  speedPerWave: 7,
  /** Clearing this wave wins the sector (then endless mode continues). */
  winWave: 10,
};

/** An extra life every this many points, up to the life cap. */
export const EXTRA_LIFE = { every: 10000, maxLives: 5 };
export const COMBO = { window: 2.5, max: 8 };

/** Power-up drop chance per kill, and how long timed ones last. */
export const POWERUP = { dropChance: 0.12, rapidSeconds: 8, spreadSeconds: 10, fallSpeed: 120 };

/** How many bullets, enemies, particles and power-ups can exist at once; pools allocated once. */
export const POOL = { bullets: 96, enemies: 48, particles: 256, powerups: 12 };

export const PALETTE = {
  backdrop: '#070a18',
  star: '#c8d4ff',
  nebulaA: '#141b3d',
  nebulaB: '#241239',
  player: '#4df3ff',
  playerCore: '#e8feff',
  bullet: '#ffe45e',
  enemyDrifter: '#ff5d7a',
  enemyWeaver: '#ff9f43',
  enemyDarter: '#c56cff',
  enemySplitter: '#ff6b9d',
  enemyMini: '#ff8fb0',
  enemyShooter: '#7dff6a',
  enemyBullet: '#ff4d6d',
  powerShield: '#4d9fff',
  powerRapid: '#ffe45e',
  powerSpread: '#ff7ad9',
  panel: '#10142a',
  text: '#eef1f5',
  muted: '#8b93a3',
  danger: '#ff4d6d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'void-striker.best';

/** Attract mode (title screen): how many scenery drifters may glide at once. */
export const ATTRACT = { maxDrifters: 5 };
