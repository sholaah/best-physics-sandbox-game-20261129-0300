// Bengkel Rakit Kali Code — the deterministic screenshot scenes behind
// ?shot=start|play|end. Each one plays the real rules forward from a fresh
// world for a fixed number of steps, steered by a scripted build, so the
// frame is what a short game really looks like and the same seed always
// gives the same frame.
import { STEP } from './config.js';
import { levelById } from './levels.js';
import { createWorld, placePart, stepWorld } from './world.js';
import { weldNearby } from './parts.js';

function scriptedBuild(world, placements) {
  for (const [type, x, y, angle] of placements) {
    const part = placePart(world, type, x, y, angle || 0);
    weldNearby(world, part);
  }
}

function runSteps(world, seconds) {
  world.mode = 'test';
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i += 1) stepWorld(world, STEP);
}

// start: the workshop at the riverbank — a half-built bridge, the toolbar
// and the HUD all visible, the bridge sagging a little under its own weight.
function stageStart(game) {
  const world = createWorld(levelById('jembatan-code'), 1);
  game.world = world;
  game.levelIndex = 0;
  scriptedBuild(world, [
    ['plank', 430, 628, 0.12],
    ['plank', 505, 622, -0.08],
    ['plank', 580, 622, 0.06],
    ['plank', 655, 626, -0.04],
    ['beam', 300, 628, 0],
    ['wheel', 240, 612, 0],
  ]);
  world.mode = 'test';
  for (let i = 0; i < 90; i += 1) stepWorld(world, STEP);
  world.mode = 'build';
  return { screen: 'play' };
}

// play: the raft mid-flight — balloons lifting, rocket burning, the raft
// sailing over the river with dust and spray behind it.
function stagePlay(game) {
  const world = createWorld(levelById('rakit-terbang'), 1);
  game.world = world;
  game.levelIndex = 2;
  scriptedBuild(world, [
    ['plank', 300, 612, 0],
    ['plank', 390, 612, 0],
    ['beam', 345, 596, 0],
    ['balloon', 300, 560, 0],
    ['balloon', 390, 560, 0],
    ['rocket', 345, 620, -1.5708],
    ['wheel', 345, 580, 0],
  ]);
  world.mode = 'test';
  for (let i = 0; i < 420; i += 1) stepWorld(world, STEP);
  return { screen: 'play' };
}

// end: the tower mid-collapse — TNT has just blown at its base, planks
// flying, dust everywhere, the win banner about to land.
function stageEnd(game) {
  const world = createWorld(levelById('menara-roboh'), 1);
  game.world = world;
  game.levelIndex = 1;
  scriptedBuild(world, [
    ['tnt', 960, 622, 0],
    ['tnt', 1040, 622, 0],
    ['rocket', 900, 600, 0.6],
  ]);
  world.mode = 'test';
  for (let i = 0; i < 330; i += 1) stepWorld(world, STEP);
  return { screen: 'play' };
}

/**
 * Set `game` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, game) {
  if (name === 'play') return stagePlay(game);
  if (name === 'end') return stageEnd(game);
  return stageStart(game);
}
