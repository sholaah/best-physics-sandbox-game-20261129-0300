// Bengkel Rakit Kali Code — the twelve buildable parts.
// Every part is a small cluster of verlet particles joined by constraints,
// so wood bends, ropes sag, wheels roll and rockets push for real.
// A part record keeps its particles, its constraints and its display data;
// the world owns the flat particle/constraint arrays.
import { makeConstraint, makeParticle } from './physics.js';
import { partDef } from './config.js';

let nextPartId = 1;

function addParticle(world, x, y, mass, pinned) {
  const p = makeParticle(x, y, mass, pinned);
  p.inPart = true;
  world.particles.push(p);
  return world.particles.length - 1;
}

function addConstraint(world, a, b, rest, kind, stiff) {
  const c = makeConstraint(a, b, rest, kind, stiff);
  world.constraints.push(c);
  return world.constraints.length - 1;
}

function rod(world, a, b) {
  const pa = world.particles[a];
  const pb = world.particles[b];
  const rest = Math.hypot(pb.x - pa.x, pb.y - pa.y);
  return addConstraint(world, a, b, rest, 'rod', 1);
}

// Build one part at (x, y), rotated by `angle` radians. Returns the part.
export function buildPart(world, type, x, y, angle) {
  const a = angle || 0;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const at = (dx, dy) => [x + dx * cos - dy * sin, y + dx * sin + dy * cos];
  const part = {
    id: nextPartId,
    type,
    name: partDef(type).name,
    cost: partDef(type).cost,
    x, y, angle: a,
    plist: [],
    clist: [],
    data: {},
  };
  nextPartId += 1;
  const P = (dx, dy, mass, pinned) => {
    const [px, py] = at(dx, dy);
    const idx = addParticle(world, px, py, mass, pinned);
    part.plist.push(idx);
    return idx;
  };
  const C = (i, j, kind, stiff) => {
    const pa = world.particles[part.plist[i]];
    const pb = world.particles[part.plist[j]];
    const rest = Math.hypot(pb.x - pa.x, pb.y - pa.y);
    const idx = addConstraint(world, part.plist[i], part.plist[j], rest, kind, stiff);
    part.clist.push(idx);
    return idx;
  };

  if (type === 'plank') {
    P(-45, 0, 2); P(45, 0, 2); C(0, 1, 'rod');
    part.data.len = 90; part.data.w = 12;
  } else if (type === 'beam') {
    P(-75, 0, 2); P(75, 0, 2); C(0, 1, 'rod');
    part.data.len = 150; part.data.w = 12;
  } else if (type === 'wheel') {
    P(0, 0, 3);
    for (let k = 0; k < 4; k += 1) {
      const t = (k / 4) * Math.PI * 2;
      P(Math.cos(t) * 26, Math.sin(t) * 26, 1);
      C(0, k + 1, 'rod');
    }
    C(1, 2, 'rod'); C(2, 3, 'rod'); C(3, 4, 'rod'); C(4, 1, 'rod');
    part.data.radius = 26;
  } else if (type === 'balloon') {
    P(0, 0, 0.25);
    part.data.lift = true;
    part.data.radius = 30;
  } else if (type === 'rocket') {
    // A rigid triangle: nose + two tail fins, so it pushes straight
    // instead of spinning on a single hinge.
    P(20, 0, 1.5); P(-14, -11, 1); P(-14, 11, 1);
    C(0, 1, 'rod'); C(0, 2, 'rod'); C(1, 2, 'rod');
    part.data.thrust = true;
    part.data.fuel = 3.0;
    part.data.len = 34;
  } else if (type === 'tnt') {
    P(0, 0, 1.5);
    part.data.fuse = 1.2;
    part.data.armed = false;
  } else if (type === 'rope') {
    for (let k = 0; k < 5; k += 1) P(-40 + k * 20, 0, 0.6);
    for (let k = 0; k < 4; k += 1) C(k, k + 1, 'rope', 1);
    part.data.len = 80;
  } else if (type === 'anchor') {
    P(0, 0, 1, true);
    part.data.pinned = true;
  } else if (type === 'spring') {
    P(-30, 0, 1); P(30, 0, 1); C(0, 1, 'spring', 1);
    part.data.len = 60;
  } else if (type === 'piston') {
    P(-30, 0, 2); P(30, 0, 2); C(0, 1, 'rod');
    part.data.extend = true;
    part.data.grown = 0;
    part.data.len = 60;
  } else if (type === 'sail') {
    // A rigid triangle — cloth + mast in one part — so the wind pushes
    // the boat instead of flopping the sail underwater.
    P(-35, 0, 0.8); P(35, 0, 0.8); P(0, -52, 0.8);
    C(0, 1, 'rod'); C(0, 2, 'rod'); C(1, 2, 'rod');
    part.data.sail = true;
    part.data.len = 70;
  } else if (type === 'weight') {
    P(0, 0, 8);
    part.data.radius = 14;
  }
  world.parts.push(part);
  return part;
}

// Snap a free end of a new part to the nearest existing particle, so builds
// hold together: a joint forms when two part-ends land within 40 px.
export function weldNearby(world, part) {
  let welded = 0;
  for (const pi of part.plist) {
    const p = world.particles[pi];
    let best = -1;
    let bestD = 40;
    for (let i = 0; i < world.particles.length; i += 1) {
      if (part.plist.includes(i)) continue;
      const q = world.particles[i];
      if (q.dead) continue;
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < bestD) { bestD = d; best = i; }
    }
    if (best >= 0) {
      const rest = Math.max(1, bestD);
      const idx = addConstraint(world, pi, best, rest, 'rod', 1);
      part.clist.push(idx);
      welded += 1;
    }
  }
  return welded;
}

// Remove a part: its constraints go, its particles are marked dead.
export function removePart(world, part) {
  for (const ci of part.clist) world.constraints[ci].broken = true;
  for (const pi of part.plist) world.particles[pi].dead = true;
  world.parts = world.parts.filter((p) => p !== part);
}

// A part is intact while at least one of its own constraints still holds.
export function partIntact(world, part) {
  return part.clist.some((ci) => !world.constraints[ci].broken);
}
