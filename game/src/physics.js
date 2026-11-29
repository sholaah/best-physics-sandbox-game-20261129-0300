// Bengkel Rakit Kali Code — the physics engine, written from scratch.
// Verlet particles + distance constraints, solved with a few relaxation
// passes per step. No library, no canvas dependency: pure numbers in,
// numbers out, so the same code drives the game and the screenshot scenes.
import { GRAVITY, GROUND_Y, RIVER, VIEW } from './config.js';

export function makeParticle(x, y, mass, pinned) {
  return {
    x, y, ox: x, oy: y,
    fx: 0, fy: 0,
    mass: mass || 1,
    inv: pinned ? 0 : 1 / (mass || 1),
    pinned: !!pinned,
    r: 5,
    dead: false,
  };
}

// A constraint between two particles. kind: 'rod' (stiff, can snap),
// 'spring' (soft, bouncy), 'rope' (only pulls when stretched past rest).
export function makeConstraint(a, b, rest, kind, stiff) {
  return { a, b, rest, kind: kind || 'rod', stiff: stiff === undefined ? 1 : stiff, broken: false };
}

export function applyForce(p, fx, fy) {
  p.fx += fx;
  p.fy += fy;
}

export function integrate(particles, dt, gravityScale) {
  const g = GRAVITY * (gravityScale === undefined ? 1 : gravityScale);
  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    if (p.inv === 0 || p.dead) continue;
    const vx = (p.x - p.ox) * 0.995;
    const vy = (p.y - p.oy) * 0.995;
    p.ox = p.x;
    p.oy = p.y;
    p.x += vx + (p.fx * p.inv) * dt * dt;
    p.y += vy + (g + p.fy * p.inv) * dt * dt;
    p.fx = 0;
    p.fy = 0;
  }
}

function solveOne(c, particles) {
  const a = particles[c.a];
  const b = particles[c.b];
  if (!a || !b || a.dead || b.dead) return 0;
  let dx = b.x - a.x;
  let dy = b.y - a.y;
  const dist = Math.sqrt(dx * dx + dy * dy) || 0.0001;
  if (c.kind === 'rope' && dist <= c.rest) return 0;
  let diff = (dist - c.rest) / dist;
  if (c.kind === 'spring') diff *= 0.35 * c.stiff;
  else diff *= 0.5 * c.stiff;
  const wSum = a.inv + b.inv;
  if (wSum === 0) return 0;
  dx *= diff;
  dy *= diff;
  a.x += (dx * a.inv) / wSum;
  a.y += (dy * a.inv) / wSum;
  b.x -= (dx * b.inv) / wSum;
  b.y -= (dy * b.inv) / wSum;
  return Math.abs(dist - c.rest);
}

export function solveConstraints(constraints, particles, iterations) {
  let worst = 0;
  for (let k = 0; k < iterations; k += 1) {
    for (let i = 0; i < constraints.length; i += 1) {
      const c = constraints[i];
      if (c.broken) continue;
      const stretch = solveOne(c, particles);
      if (stretch > worst) worst = stretch;
    }
  }
  return worst;
}

// Wood snaps: a rod stretched far past its rest length breaks with a crack.
// Short welds get an absolute slack too — a 2 px joint must not snap from
// a 2 px jitter.
export function breakOverstressed(constraints, particles, ratio) {
  const broken = [];
  for (let i = 0; i < constraints.length; i += 1) {
    const c = constraints[i];
    if (c.broken || c.kind !== 'rod') continue;
    const a = particles[c.a];
    const b = particles[c.b];
    if (!a || !b || a.dead || b.dead) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > c.rest * ratio && dist - c.rest > 8) {
      c.broken = true;
      broken.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    }
  }
  return broken;
}

// Particles push each other apart, so planks can stack and a tower can fall.
// Simple O(n^2) pass — the world stays small (a few hundred particles).
export function collideParticles(particles) {
  for (let i = 0; i < particles.length; i += 1) {
    const a = particles[i];
    if (a.inv === 0 || a.dead) continue;
    for (let j = i + 1; j < particles.length; j += 1) {
      const b = particles[j];
      if (b.inv === 0 || b.dead) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const min = a.r + b.r + 2;
      const d2 = dx * dx + dy * dy;
      if (d2 < min * min && d2 > 0.01) {
        const d = Math.sqrt(d2);
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        const wSum = a.inv + b.inv;
        a.x -= nx * push * (a.inv / wSum) * 2 * 0.5;
        a.y -= ny * push * (a.inv / wSum) * 2 * 0.5;
        b.x += nx * push * (b.inv / wSum) * 2 * 0.5;
        b.y += ny * push * (b.inv / wSum) * 2 * 0.5;
        // Friction: touching particles drag each other a little, so stacks
        // of planks settle instead of sliding off forever.
        const avx = a.x - a.ox;
        const avy = a.y - a.oy;
        const bvx = b.x - b.ox;
        const bvy = b.y - b.oy;
        const dvx = (bvx - avx) * 0.12;
        const dvy = (bvy - avy) * 0.12;
        a.ox += dvx * (a.inv / wSum);
        a.oy += dvy * (a.inv / wSum);
        b.ox -= dvx * (b.inv / wSum);
        b.oy -= dvy * (b.inv / wSum);
      }
    }
  }
}

// Free particles (the egg, the ball, falling rocks — anything that is not
// itself part of a built part) also collide with rod segments, not just
// with their endpoints: a rock must bounce off the middle of a roof plank,
// and an egg must rest on it, not slip through between its ends. Particles
// that belong to a part (p.inPart) skip this pass, so welded joints are
// never pushed apart by the segments they join.
export function collideSegments(particles, constraints) {
  for (let ci = 0; ci < constraints.length; ci += 1) {
    const c = constraints[ci];
    if (c.broken || c.kind !== 'rod') continue;
    const a = particles[c.a];
    const b = particles[c.b];
    if (!a || !b || a.dead || b.dead) continue;
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const len2 = abx * abx + aby * aby;
    if (len2 < 1) continue;
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (p.dead || p.inv === 0 || p.inPart) continue;
      if (i === c.a || i === c.b) continue;
      let t = ((p.x - a.x) * abx + (p.y - a.y) * aby) / len2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const cx = a.x + abx * t;
      const cy = a.y + aby * t;
      const dx = p.x - cx;
      const dy = p.y - cy;
      const min = p.r + 5;
      const d2 = dx * dx + dy * dy;
      if (d2 < min * min && d2 > 0.01) {
        const d = Math.sqrt(d2);
        const push = min - d;
        p.x += (dx / d) * push;
        p.y += (dy / d) * push;
      }
    }
  }
}

// Terrain: flat banks, the river gap in the middle, side walls, floor.
// Ground contact applies Coulomb friction: it decelerates sliding by up
// to 500 px/s^2 and stops slow slides outright, so a wheel rolls and a
// sailboat can still be dragged, instead of every touch killing all speed.
export function collideTerrain(particles, dt) {
  const stop = 500 * (dt || 1 / 60);
  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    if (p.inv === 0 || p.dead) continue;
    if (p.x < p.r) { p.x = p.r; p.ox = p.x; }
    if (p.x > VIEW.width - p.r) { p.x = VIEW.width - p.r; p.ox = p.x; }
    const inRiver = p.x > RIVER.x0 && p.x < RIVER.x1;
    if (!inRiver) {
      if (p.y > GROUND_Y - p.r) {
        p.y = GROUND_Y - p.r;
        p.oy = p.y;
        const vx = p.x - p.ox;
        if (Math.abs(vx) <= stop) p.ox = p.x;
        else p.ox += Math.sign(vx) * stop;
      }
    } else if (p.y > RIVER.bottom - p.r) {
      p.y = RIVER.bottom - p.r;
      p.oy = p.y;
      const vx = p.x - p.ox;
      if (Math.abs(vx) <= stop) p.ox = p.x;
      else p.ox += Math.sign(vx) * stop;
    }
  }
}

// Water: buoyancy + drag for particles under the river surface. Buoyancy
// reaches full weight at 45 px of draft, so a hull floats with its deck
// near the surface instead of dragging along the riverbed.
export function applyWater(particles) {
  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    if (p.inv === 0 || p.dead) continue;
    if (p.x > RIVER.x0 && p.x < RIVER.x1 && p.y > RIVER.surface) {
      const depth = Math.min(1, (p.y - RIVER.surface) / 45);
      p.fy -= GRAVITY * p.mass * 1.15 * depth;
      p.fx -= (p.x - p.ox) * 0.12 * p.mass;
      p.fy -= (p.y - p.oy) * 0.06 * p.mass;
    }
  }
}

// Radial blast: everything near (x, y) is thrown away from it.
export function explode(particles, x, y, radius, power) {
  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    if (p.inv === 0 || p.dead) continue;
    const dx = p.x - x;
    const dy = p.y - y;
    const d = Math.sqrt(dx * dx + dy * dy) || 1;
    if (d < radius) {
      const f = (1 - d / radius) * power;
      p.ox -= (dx / d) * f;
      p.oy -= (dy / d) * f;
    }
  }
}
