// Bengkel Rakit Kali Code — the world: one flat simulation + the match state.
// Holds particles, constraints and parts, steps the physics, fires part
// behaviours (balloon lift, rocket thrust, piston growth, TNT fuses, wind
// on sails), breaks overstressed wood and asks the level whether it is won.
import { GRAVITY, STEP, VIEW } from './config.js';
import {
  applyWater, breakOverstressed, collideParticles, collideSegments, collideTerrain, explode, integrate, solveConstraints,
} from './physics.js';
import { buildPart, partIntact, removePart } from './parts.js';
import { makeRng } from './rng.js';

export function createWorld(level, seed) {
  const world = {
    level,
    rng: makeRng(seed || 1),
    particles: [],
    constraints: [],
    parts: [],
    scenery: [], // {kind, x, y, w, h, ...} static drawn things (tower, egg, target)
    mode: 'build', // 'build' | 'test' | 'won' | 'lost'
    time: 0,
    steps: 0,
    score: 0,
    budgetUsed: 0,
    events: [], // {kind, x, y, text} for sound + particles + feats
    dust: [], // {x, y, vx, vy, life, size, color}
    stats: { broken: 0, exploded: 0, maxHeight: 0, maxDistance: 0, maxX: 0, partsPlaced: 0 },
    message: '',
    messageTimer: 0,
    wind: 0,
    won: false,
    lost: false,
    egg: null,
    target: null,
  };
  if (level && level.setup) level.setup(world);
  return world;
}

export function placePart(world, type, x, y, angle) {
  const part = buildPart(world, type, x, y, angle);
  world.stats.partsPlaced += 1;
  return part;
}

export function spendBudget(world, cost) {
  world.budgetUsed += cost;
}

export function budgetLeft(world) {
  return (world.level ? world.level.budget : 99) - world.budgetUsed;
}

function spawnDust(world, x, y, n, color) {
  for (let i = 0; i < n; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const sp = 40 + world.rng() * 160;
    world.dust.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      life: 0.5 + world.rng() * 0.7, age: 0,
      size: 2 + world.rng() * 4,
      color: color || '#c99a5b',
    });
  }
}

function partBehaviours(world, dt) {
  for (const part of world.parts) {
    if (part.type === 'balloon') {
      const p = world.particles[part.plist[0]];
      // One balloon lifts about 13 mass units: two of them carry a small
      // raft gently, one alone barely holds a plank. (The rise speed is
      // capped after the solver runs, in stepWorld.)
      if (p && !p.dead) p.fy -= GRAVITY * 13;
    } else if (part.type === 'rocket') {
      if (part.data.fuel > 0) {
        part.data.fuel -= dt;
        const nose = world.particles[part.plist[0]];
        const b1 = world.particles[part.plist[1]];
        const b2 = world.particles[part.plist[2]];
        if (nose && b1 && b2 && !nose.dead && !b1.dead && !b2.dead) {
          // Thrust pushes from the tail's midpoint toward the nose.
          const mx = (b1.x + b2.x) / 2;
          const my = (b1.y + b2.y) / 2;
          const dx = nose.x - mx;
          const dy = nose.y - my;
          const d = Math.hypot(dx, dy) || 1;
          const push = 2200;
          for (const pi of part.plist) {
            const p = world.particles[pi];
            if (p && !p.dead) { p.fx += (dx / d) * push; p.fy += (dy / d) * push; }
          }
          if (world.steps % 3 === 0) {
            world.dust.push({
              x: mx, y: my, vx: (-dx / d) * 120, vy: (-dy / d) * 120 + 40,
              life: 0.4, age: 0, size: 4, color: '#ff9f43',
            });
          }
        }
      }
    } else if (part.type === 'piston') {
      if (part.data.grown < 80) {
        part.data.grown += dt * 60;
        const c = world.constraints[part.clist[0]];
        if (c && !c.broken) c.rest = Math.min(140, 60 + part.data.grown);
      }
    } else if (part.type === 'sail') {
      for (const pi of part.plist) {
        const p = world.particles[pi];
        if (p && !p.dead) p.fx += world.wind * p.mass;
      }
    } else if (part.type === 'tnt') {
      if (!part.data.armed) {
        part.data.armed = true;
        part.data.fuse = 1.2;
      } else {
        part.data.fuse -= dt;
        if (part.data.fuse <= 0) {
          const p = world.particles[part.plist[0]];
          if (p && !p.dead) {
            explode(world.particles, p.x, p.y, 260, 26);
            spawnDust(world, p.x, p.y, 26, '#ff6b35');
            spawnDust(world, p.x, p.y, 14, '#3a4048');
            world.events.push({ kind: 'boom', x: p.x, y: p.y });
            world.stats.exploded += 1;
          }
          removePart(world, part);
        }
      }
    }
  }
}

function updateScenery(world, dt) {
  // The egg is a real particle: it rides whatever holds it, and cracks
  // when it hits the ground hard.
  const egg = world.egg;
  if (egg && egg.alive) {
    const p = world.particles[egg.pi];
    if (p && !p.dead) {
      egg.x = p.x;
      egg.y = p.y;
      const speed = Math.abs(p.y - p.oy) / dt;
      const onGround = p.y >= 640 - p.r - 1 && (p.x < 470 || p.x > 810);
      if (onGround && speed > 260) {
        egg.alive = false;
        spawnDust(world, p.x, p.y, 18, '#fff6e0');
        world.events.push({ kind: 'crack', x: p.x, y: p.y });
      }
    }
  }
}

export function stepWorld(world, dt) {
  if (world.mode !== 'test') return;
  const sub = 2;
  const h = dt / sub;
  for (let s = 0; s < sub; s += 1) {
    partBehaviours(world, h);
    applyWater(world.particles);
    if (world.current) {
      for (const p of world.particles) {
        // The flow is depth-proportional: a particle just under the
        // surface barely feels it, one 60 px down feels it fully — so a
        // wheel held in the river turns instead of just drifting.
        if (!p.dead && p.inv !== 0 && p.x > 470 && p.x < 810 && p.y > 640) {
          const depth = Math.min(1, (p.y - 640) / 60);
          p.fx += world.current * p.mass * depth;
        }
      }
    }
    integrate(world.particles, h, 1);
    solveConstraints(world.constraints, world.particles, 6);
    collideParticles(world.particles);
    collideSegments(world.particles, world.constraints);
    collideTerrain(world.particles, h);
    solveConstraints(world.constraints, world.particles, 3);
    // A balloon never drags its load up faster than 250 px/s: the cap is
    // applied after the solver runs, so it limits the real velocity
    // instead of fighting the lift force before it is applied.
    for (const part of world.parts) {
      if (part.type !== 'balloon') continue;
      const p = world.particles[part.plist[0]];
      if (!p || p.dead) continue;
      const vy = (p.y - p.oy) / h;
      if (vy < -250) p.oy = p.y + 250 * h;
    }
  }
  world.time += dt;
  world.steps += 1;

  // Wood snaps under too much stretch.
  const snaps = breakOverstressed(world.constraints, world.particles, 1.7);
  for (const snap of snaps) {
    spawnDust(world, snap.x, snap.y, 10, '#a4713b');
    world.events.push({ kind: 'snap', x: snap.x, y: snap.y });
    world.stats.broken += 1;
  }
  // Track how high / far the player's build travels (onscreen only, so a
  // runaway balloon or rocket cannot fake the record). maxX is the same
  // reach without the height cap, for levels that judge a long flight.
  for (const part of world.parts) {
    for (const pi of part.plist) {
      const p = world.particles[pi];
      if (!p || p.dead) continue;
      if (p.x > world.stats.maxX && p.x < 2000) world.stats.maxX = p.x;
      if (p.x < -100 || p.x > 1400 || p.y < -200 || p.y > 900) continue;
      const height = 640 - p.y;
      if (height > world.stats.maxHeight) world.stats.maxHeight = height;
      if (p.x > world.stats.maxDistance) world.stats.maxDistance = p.x;
    }
  }
  updateScenery(world, dt);
  if (world.level && world.level.tick) world.level.tick(world, dt);
  // Dust ages.
  for (const d of world.dust) { d.age += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 300 * dt; }
  world.dust = world.dust.filter((d) => d.age < d.life);
  if (world.messageTimer > 0) world.messageTimer -= dt;

  // Level verdict.
  if (world.level && world.level.check) {
    const verdict = world.level.check(world);
    if (verdict) {
      if (verdict.won && !world.won) {
        world.won = true;
        world.mode = 'won';
        world.score = verdict.score || 0;
        world.message = verdict.text || 'Berhasil!';
        world.messageTimer = 4;
        world.events.push({ kind: 'win', x: VIEW.width / 2, y: 300 });
      } else if (verdict.lost && !world.lost) {
        world.lost = true;
        world.mode = 'lost';
        world.message = verdict.text || 'Gagal — coba lagi!';
        world.messageTimer = 4;
      }
    }
  }
}

export function resetWorld(world, seed) {
  const level = world.level;
  const fresh = createWorld(level, seed || 1);
  Object.keys(fresh).forEach((k) => { world[k] = fresh[k]; });
  world.mode = 'build';
}

export function countIntactParts(world) {
  return world.parts.filter((p) => partIntact(world, p)).length;
}
