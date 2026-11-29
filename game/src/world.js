// Bengkel Rakit Kali Code — the world: one flat simulation + the match state.
// Holds particles, constraints and parts, steps the physics, fires part
// behaviours (balloon lift, rocket thrust, piston growth, TNT fuses, wind
// on sails), breaks overstressed wood and asks the level whether it is won.
import { GRAVITY, STEP, VIEW } from './config.js';
import {
  applyWater, breakOverstressed, collideParticles, collideTerrain, explode, integrate, solveConstraints,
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
    stats: { broken: 0, exploded: 0, maxHeight: 0, maxDistance: 0, partsPlaced: 0 },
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
      if (p && !p.dead) p.fy -= GRAVITY * p.mass * 2.6;
    } else if (part.type === 'rocket') {
      if (part.data.fuel > 0) {
        part.data.fuel -= dt;
        const a = world.particles[part.plist[0]];
        const b = world.particles[part.plist[1]];
        if (a && b && !a.dead && !b.dead) {
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 1;
          const push = 2600;
          a.fx += (-dx / d) * push;
          a.fy += (-dy / d) * push;
          b.fx += (-dx / d) * push;
          b.fy += (-dy / d) * push;
          if (world.steps % 3 === 0) {
            world.dust.push({
              x: a.x, y: a.y, vx: (dx / d) * 120, vy: (dy / d) * 120 + 40,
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
        if (!p.dead && p.inv !== 0 && p.x > 470 && p.x < 810 && p.y > 600) p.fx += world.current * p.mass;
      }
    }
    integrate(world.particles, h, 1);
    solveConstraints(world.constraints, world.particles, 6);
    collideParticles(world.particles);
    collideTerrain(world.particles);
    solveConstraints(world.constraints, world.particles, 3);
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
  // Track how high / far the player's build travels.
  for (const part of world.parts) {
    for (const pi of part.plist) {
      const p = world.particles[pi];
      if (!p || p.dead) continue;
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
