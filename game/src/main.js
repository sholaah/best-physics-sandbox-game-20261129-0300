// Bengkel Rakit Kali Code — the entry point: wires the world, the input,
// the renderer and the sound together, runs the fixed-step loop, and stages
// the deterministic screenshot scenes when the URL asks for one.
import { STEP, VIEW, partDef } from './config.js';
import { LEVELS, levelById } from './levels.js';
import { budgetLeft, createWorld, placePart, resetWorld, spendBudget, stepWorld } from './world.js';
import { removePart, weldNearby } from './parts.js';
import { drawGame } from './render.js';
import { attachInput, snap } from './input.js';
import { checkFeats, loadUnlocked } from './feats.js';
import { setMuted, sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  levels: LEVELS,
  levelIndex: 0,
  world: null,
  screen: 'title',
  selectedPart: 'plank',
  angle: 0,
  mouse: { x: 640, y: 400 },
  wonLevels: new Set(),
  unlockedFeats: loadUnlocked(),
  totalBroken: 0,
  totalExploded: 0,
  eggSaves: 0,
  lastBroken: 0,
  lastExploded: 0,
  toast: null,
  animTime: 0,
  frozen: false,
  muted: false,
  showHelp: false,
  shotMode: null,
};

try {
  const saved = JSON.parse(localStorage.getItem('bengkel-rakit-kali-code-wins-v1') || '[]');
  game.wonLevels = new Set(saved);
} catch {
  game.wonLevels = new Set();
}

function saveWins() {
  try {
    localStorage.setItem('bengkel-rakit-kali-code-wins-v1', JSON.stringify([...game.wonLevels]));
  } catch {
    // Hosted sandbox may block storage; wins stay in memory.
  }
}

function loadLevel(index) {
  game.levelIndex = ((index % LEVELS.length) + LEVELS.length) % LEVELS.length;
  game.world = createWorld(LEVELS[game.levelIndex], 1);
  game.lastBroken = 0;
  game.lastExploded = 0;
  game.toast = null;
  game.angle = 0;
}

game.startGame = function startGame() {
  game.screen = 'play';
  sfx.click();
};

game.toTitle = function toTitle() {
  game.screen = 'title';
  loadLevel(game.levelIndex);
};

game.toggleTest = function toggleTest() {
  const world = game.world;
  if (world.mode === 'build') {
    world.mode = 'test';
    world.time = 0;
    sfx.pop();
  } else if (world.mode === 'test') {
    resetWorld(world, 1);
    game.lastBroken = 0;
    game.lastExploded = 0;
    sfx.click();
  } else {
    resetWorld(world, 1);
    game.lastBroken = 0;
    game.lastExploded = 0;
  }
};

game.resetLevel = function resetLevel() {
  resetWorld(game.world, 1);
  game.lastBroken = 0;
  game.lastExploded = 0;
  sfx.click();
};

game.nextLevel = function nextLevel() {
  loadLevel(game.levelIndex + 1);
  sfx.click();
};

game.prevLevel = function prevLevel() {
  loadLevel(game.levelIndex - 1);
  sfx.click();
};

game.placeSelected = function placeSelected(x, y) {
  const world = game.world;
  const def = partDef(game.selectedPart);
  if (budgetLeft(world) < def.cost) {
    world.message = 'Kayu habis! Hapus part atau uji dulu.';
    world.messageTimer = 2;
    sfx.lose();
    return;
  }
  const px = snap(x);
  const py = snap(y);
  const part = placePart(world, game.selectedPart, px, py, game.angle);
  weldNearby(world, part);
  spendBudget(world, def.cost);
  sfx.place();
};

game.deleteAt = function deleteAt(x, y) {
  const world = game.world;
  if (world.mode !== 'build') return;
  let best = null;
  let bestD = 40;
  for (const part of world.parts) {
    for (const pi of part.plist) {
      const p = world.particles[pi];
      if (!p || p.dead) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = part; }
    }
  }
  if (best) {
    removePart(world, best);
    world.budgetUsed = Math.max(0, world.budgetUsed - best.cost);
    sfx.click();
  }
};

function drainEvents() {
  const world = game.world;
  for (const ev of world.events) {
    if (ev.kind === 'boom') sfx.boom();
    else if (ev.kind === 'snap') sfx.snap();
    else if (ev.kind === 'crack') sfx.crack();
    else if (ev.kind === 'win') sfx.win();
  }
  world.events.length = 0;
}

function afterStep() {
  const world = game.world;
  game.totalBroken += world.stats.broken - game.lastBroken;
  game.totalExploded += world.stats.exploded - game.lastExploded;
  game.lastBroken = world.stats.broken;
  game.lastExploded = world.stats.exploded;
  if (world.mode === 'won' && !game.wonLevels.has(world.level.id)) {
    game.wonLevels.add(world.level.id);
    saveWins();
    if (world.level.id === 'lindungi-telur') game.eggSaves += 1;
  }
  const fresh = checkFeats(game);
  if (fresh.length > 0) {
    game.toast = { text: fresh[0].name, timer: 3 };
  }
  if (game.toast && game.toast.timer > 0) game.toast.timer -= STEP;
  drainEvents();
}

function frame() {
  if (!game.frozen) {
    game.animTime += STEP;
    if (game.screen === 'play' && game.world.mode === 'test') {
      stepWorld(game.world, STEP);
      afterStep();
    }
  }
  drawGame(ctx, game);
  requestAnimationFrame(frame);
}

// Screenshot mode: ?shot=start|play|end&seed=1 — stage the scene once,
// freeze the clock, and draw the same frame forever.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  game.shotMode = shot;
  game.frozen = true;
  game.animTime = 1.2;
  game.mouse = { x: -100, y: -100 }; // no ghost preview in a still frame
  loadLevel(0);
  const staged = stageShot(shot, game);
  game.screen = staged.screen;
  drawGame(ctx, game);
} else {
  loadLevel(0);
  attachInput(canvas, game);
  // Mute toggle also flips the audio module.
  const muteWatcher = setInterval(() => setMuted(game.muted), 500);
  void muteWatcher;
  requestAnimationFrame(frame);
}

// Expose a handle for play-testing from the console.
window.__bengkel = game;
