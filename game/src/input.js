// Bengkel Rakit Kali Code — mouse, touch and keyboard input.
// Clicks on the canvas place parts (snapped to the 20 px grid), right-click
// removes the nearest part, keys pick parts and drive the test run. The
// clickable regions (toolbar, HUD buttons) are the ones render.js draws,
// queried through hitRegions so the two can never drift apart.
import { GRID, PART_DEFS, TOOLBAR_Y, VIEW } from './config.js';
import { hitRegions } from './render.js';

export function attachInput(canvas, game) {
  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  function regionAt(x, y) {
    for (const r of hitRegions(game)) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
    }
    return null;
  }

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  canvas.addEventListener('mousemove', (event) => {
    game.mouse = toGameCoords(event);
  });

  canvas.addEventListener('mousedown', (event) => {
    const pos = toGameCoords(event);
    game.mouse = pos;
    if (event.button === 2) {
      game.deleteAt(pos.x, pos.y);
      return;
    }
    const region = regionAt(pos.x, pos.y);
    if (region) {
      region.action();
      return;
    }
    if (game.screen === 'title') {
      game.startGame();
      return;
    }
    if (pos.y < TOOLBAR_Y && game.world.mode === 'build') {
      game.placeSelected(pos.x, pos.y);
    }
  });

  canvas.addEventListener('touchstart', (event) => {
    event.preventDefault();
    const touch = event.touches[0];
    const pos = toGameCoords(touch);
    game.mouse = pos;
    const region = regionAt(pos.x, pos.y);
    if (region) { region.action(); return; }
    if (game.screen === 'title') { game.startGame(); return; }
    if (pos.y < TOOLBAR_Y && game.world.mode === 'build') game.placeSelected(pos.x, pos.y);
  }, { passive: false });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    const def = PART_DEFS.find((d) => d.key === key);
    if (def) {
      game.selectedPart = def.type;
      return;
    }
    if (key === 'r') game.angle = (game.angle + Math.PI / 12) % (Math.PI * 2);
    else if (key === ' ') { event.preventDefault(); game.toggleTest(); }
    else if (key === 'delete' || key === 'backspace') game.deleteAt(game.mouse.x, game.mouse.y);
    else if (key === 'escape') game.toTitle();
    else if (key === 'arrowright') game.nextLevel();
    else if (key === 'arrowleft') game.prevLevel();
    else if (key === 'm') game.muted = !game.muted;
    else if (key === 'h') game.showHelp = !game.showHelp;
  });
}

export function snap(v) {
  return Math.round(v / GRID) * GRID;
}
