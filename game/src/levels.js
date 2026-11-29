// Bengkel Rakit Kali Code — the twelve challenges.
// Each level is a small contract: a setup that builds the scene (pinned
// posts, a tower, an egg, a target...) and a check that reads the live
// simulation and decides won / lost. Nothing here is scripted: the same
// physics the player plays with decides every verdict.
import { makeConstraint, makeParticle } from './physics.js';
import { buildPart } from './parts.js';
import { countIntactParts, placePart } from './world.js';

function towerFloors(world, x, floors, pinBase) {
  const parts = [];
  for (let f = 0; f < floors; f += 1) {
    const y = 640 - 12 - f * 14;
    const part = buildPart(world, 'plank', x, y, 0);
    if (f === 0 && pinBase) {
      for (const pi of part.plist) world.particles[pi].pinned = true;
      for (const pi of part.plist) world.particles[pi].inv = 0;
    }
    parts.push(part);
  }
  // Cross-brace each floor to the one above, so the tower stands as a
  // rigid truss until a blast breaks it — it must not fall on its own.
  for (let f = 0; f < floors - 1; f += 1) {
    for (let e = 0; e < 2; e += 1) {
      world.constraints.push(makeConstraint(parts[f].plist[e], parts[f + 1].plist[e], 14, 'rod', 1));
      parts[f].clist.push(world.constraints.length - 1);
    }
  }
  return parts;
}

function towerDownCount(world, tower, towerX) {
  // A floor counts as down only when it is lying on the ground or has been
  // thrown clear of the tower — a floor still perched at its height is up,
  // even if it sagged a few pixels under load.
  return tower.filter((part) => {
    const ps = part.plist.map((pi) => world.particles[pi]).filter((p) => p && !p.dead);
    if (ps.length === 0) return true;
    const cx = ps.reduce((s, p) => s + p.x, 0) / ps.length;
    const onGround = ps.every((p) => p.y > 633);
    return onGround || Math.abs(cx - towerX) > 70;
  }).length;
}

function playerSpan(world) {
  // A player part particle over the river: a sagging bridge still counts.
  return world.parts.some((part) => part.plist.some((pi) => {
    const p = world.particles[pi];
    return p && !p.dead && p.x > 500 && p.x < 780 && p.y < 700;
  }));
}

function playerOnRightBank(world) {
  return world.parts.some((part) => part.plist.some((pi) => {
    const p = world.particles[pi];
    return p && !p.dead && p.x > 830 && p.y < 645;
  }));
}

function scoreFor(world, base) {
  return Math.max(50, base - world.budgetUsed * 15 + Math.floor(world.stats.maxDistance / 10));
}

export const LEVELS = [
  {
    id: 'jembatan-code', name: 'Jembatan Code', character: 'darno', budget: 14,
    brief: 'Seberangi Kali Code! Rakit jembatan dari tepi kiri ke tepi kanan. Jangkar di kedua tepi sudah terpasang — las balokmu ke sana.',
    setup(world) {
      placePart(world, 'anchor', 470, 640, 0);
      placePart(world, 'anchor', 810, 640, 0);
      world.scenery.push({ kind: 'sign', x: 300, y: 560, text: 'BENGKEL RAKIT' });
      world.scenery.push({ kind: 'sign', x: 950, y: 560, text: 'TEPI KANAN' });
    },
    check(world) {
      if (world.time > 1 && playerSpan(world) && playerOnRightBank(world)) {
        return { won: true, score: scoreFor(world, 1000), text: 'Jembatan Code berdiri! Darno bangga.' };
      }
      return null;
    },
  },
  {
    id: 'menara-roboh', name: 'Menara Roboh', character: 'raka', budget: 10,
    brief: 'Menara kayu tua itu menghalangi jalan. Roboahkan sampai rata dengan tanah — TNT, roket, atau ayunan pemberat, terserah!',
    setup(world) {
      world.tower = towerFloors(world, 1000, 6, true);
      world.scenery.push({ kind: 'sign', x: 1000, y: 480, text: 'MENARA TUA' });
    },
    check(world) {
      if (world.time < 1) return null;
      const down = towerDownCount(world, world.tower || [], 1000);
      if (down >= 4) {
        return { won: true, score: scoreFor(world, 900), text: 'Menara roboh rata! Raka bersorak.' };
      }
      return null;
    },
  },
  {
    id: 'rakit-terbang', name: 'Rakit Terbang', character: 'raka', budget: 16,
    brief: 'Rakit harus terbang sejauh mungkin! Balon mengangkat, roket mendorong, layar menangkap angin kencang. Seberapa jauh rakitmu bisa melayang?',
    setup(world) {
      world.wind = 500;
      world.scenery.push({ kind: 'sign', x: 200, y: 560, text: 'LANDASAN RAKIT' });
      world.scenery.push({ kind: 'flag', x: 1150, y: 640, text: '100 m' });
    },
    check(world) {
      // A real raft holds together (4+ parts intact) and its furthest
      // piece passes the 100 m flag — height does not matter, reach does.
      if (world.time > 2 && world.stats.maxX > 1120 && countIntactParts(world) >= 4) {
        return { won: true, score: Math.round(world.stats.maxX), text: `Rakit melayang ${Math.round(world.stats.maxX - 200)} px!` };
      }
      return null;
    },
  },
  {
    id: 'lindungi-telur', name: 'Lindungi Telur', character: 'sari', budget: 12,
    brief: 'Telur ayam Mbok Sari jatuh dari langit! Bangun jaring atau bantalan empuk di bawahnya sebelum telur mendarat.',
    setup(world) {
      const p = makeParticle(320, 140, 1);
      p.r = 11;
      world.particles.push(p);
      world.egg = { pi: world.particles.length - 1, alive: true, x: 320, y: 140 };
      world.scenery.push({ kind: 'sign', x: 320, y: 560, text: 'TANGKAP TELUR!' });
    },
    check(world) {
      const egg = world.egg;
      if (!egg) return null;
      if (!egg.alive) return { lost: true, text: 'Telur pecah! Mbok Sari menangis...' };
      if (world.time > 6 && egg.alive) {
        const p = world.particles[egg.pi];
        if (p && p.y > 560) return { won: true, score: scoreFor(world, 950), text: 'Telur selamat! Mbok Sari tersenyum.' };
      }
      return null;
    },
  },
  {
    id: 'menara-darno', name: 'Menara Darno', character: 'darno', budget: 18,
    brief: 'Darno menantang: bangun menara setinggi 400 px yang tetap berdiri 5 detik. Tips Sinta: dua tiang sejajar dengan palang menyilang jauh lebih kokoh daripada satu tiang.',
    setup(world) {
      world.scenery.push({ kind: 'flag', x: 300, y: 240, text: '400 px' });
    },
    check(world) {
      if (world.time > 5 && world.stats.maxHeight >= 400 && world.stats.broken === 0) {
        return { won: true, score: Math.round(world.stats.maxHeight * 2), text: `Menara ${Math.round(world.stats.maxHeight)} px berdiri tegak!` };
      }
      if (world.time > 5 && world.stats.broken > 2) return { lost: true, text: 'Menara runtuh sebelum 5 detik!' };
      return null;
    },
  },
  {
    id: 'kincir-kali', name: 'Kincir Kali', character: 'sinta', budget: 14,
    brief: 'Arus Kali Code deras. Pasang roda kincir di sungai dan biarkan arus memutarnya dua putaran penuh.',
    setup(world) {
      world.current = 260;
      world.scenery.push({ kind: 'sign', x: 640, y: 560, text: 'ARUS DERAS' });
    },
    check(world) {
      const wheel = world.parts.find((p) => p.type === 'wheel');
      if (!wheel) return null;
      const c = world.particles[wheel.plist[0]];
      const rim = world.particles[wheel.plist[1]];
      if (!c || !rim || c.dead || rim.dead) return null;
      if (c.x < 470 || c.x > 810 || c.y < 600) return null;
      const ang = Math.atan2(rim.y - c.y, rim.x - c.x);
      if (world.spinLast === undefined) world.spinLast = ang;
      let d = ang - world.spinLast;
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      world.spinTotal = (world.spinTotal || 0) + d;
      world.spinLast = ang;
      if (Math.abs(world.spinTotal) > Math.PI * 4) {
        return { won: true, score: scoreFor(world, 900), text: 'Kincir berputar dua putaran penuh!' };
      }
      return null;
    },
  },
  {
    id: 'jembatan-gantung', name: 'Jembatan Gantung', character: 'sinta', budget: 14,
    brief: 'Jembatan gantung: dua tiang tinggi, tali menggantung, papan di atasnya. Harus bisa dilewati sampai tepi kanan.',
    setup(world) {
      placePart(world, 'anchor', 470, 480, 0);
      placePart(world, 'anchor', 810, 480, 0);
      world.scenery.push({ kind: 'sign', x: 640, y: 420, text: 'GANTUNG DI SINI' });
    },
    check(world) {
      const usedRope = world.parts.some((p) => p.type === 'rope');
      if (world.time > 1 && usedRope && playerSpan(world) && playerOnRightBank(world)) {
        return { won: true, score: scoreFor(world, 1100), text: 'Jembatan gantung kokoh berdiri!' };
      }
      return null;
    },
  },
  {
    id: 'peluncur-raka', name: 'Peluncur Raka', character: 'raka', budget: 12,
    brief: 'Raka meletakkan bola pemberat di bengkel. Luncurkan bola itu ke keranjang di tepi kanan — piston, pegas, atau roket!',
    setup(world) {
      const p = makeParticle(220, 620, 8);
      p.r = 14;
      world.particles.push(p);
      world.ball = { pi: world.particles.length - 1, x: 220, y: 620 };
      world.scenery.push({ kind: 'basket', x: 1060, y: 600, w: 90, h: 40 });
    },
    check(world) {
      const ball = world.ball;
      if (!ball) return null;
      const p = world.particles[ball.pi];
      if (!p || p.dead) return null;
      ball.x = p.x; ball.y = p.y;
      if (p.x > 1015 && p.x < 1105 && p.y > 560 && p.y < 640) {
        return { won: true, score: scoreFor(world, 1000), text: 'MASUK KERANJANG! Raka melompat girang.' };
      }
      return null;
    },
  },
  {
    id: 'benteng-sari', name: 'Benteng Mbok Sari', character: 'sari', budget: 14,
    brief: 'Batu-batu jatuh dari tebing! Lindungi warung jamu Mbok Sari selama 12 detik — atap kokoh adalah jawabannya.',
    setup(world) {
      world.stall = { x: 980, y: 600, w: 120, h: 40, hit: false };
      world.rockTimer = 0;
      world.rocksSpawned = 0;
      world.scenery.push({ kind: 'stall', x: 980, y: 600, w: 120, h: 40 });
    },
    tick(world, dt) {
      world.rockTimer -= dt;
      if (world.rockTimer <= 0 && world.rocksSpawned < 8) {
        world.rockTimer = 1.4;
        world.rocksSpawned += 1;
        const x = 960 + world.rng() * 120;
        const p = makeParticle(x, 60, 3);
        p.r = 12;
        world.particles.push(p);
        world.rocks = world.rocks || [];
        world.rocks.push(world.particles.length - 1);
      }
      for (const ri of world.rocks || []) {
        const p = world.particles[ri];
        if (!p || p.dead) continue;
        const s = world.stall;
        // A hit means the rock reached the stall's base on the ground:
        // a rock resting on a roof above it does not count.
        if (p.x > s.x - s.w / 2 && p.x < s.x + s.w / 2 && p.y > 620 && p.y < 640) {
          s.hit = true;
        }
      }
    },
    check(world) {
      if (world.stall && world.stall.hit) return { lost: true, text: 'Batu menghantam warung jamu!' };
      if (world.time > 12) {
        return { won: true, score: scoreFor(world, 1000), text: 'Warung selamat 12 detik penuh!' };
      }
      return null;
    },
  },
  {
    id: 'perahu-layar', name: 'Perahu Layar', character: 'sinta', budget: 16,
    brief: 'Angin bertiup ke kanan. Rakit perahu dan bawa sampai TEPI KANAN Kali Code — bangun perahumu langsung di atas air, layar menangkap angin.',
    setup(world) {
      world.wind = 320;
      world.scenery.push({ kind: 'sign', x: 640, y: 560, text: 'ANGIN →' });
      world.scenery.push({ kind: 'flag', x: 860, y: 640, text: 'TEPI KANAN' });
    },
    check(world) {
      // Reaching the far bank (past the river's right edge) is the crossing.
      if (world.time > 2 && world.stats.maxDistance > 840) {
        return { won: true, score: Math.round(world.stats.maxDistance), text: 'Perahu sampai tepi kanan!' };
      }
      return null;
    },
  },
  {
    id: 'runtuh-sempurna', name: 'Runtuh Sempurna', character: 'joyo', budget: 8,
    brief: 'Mbah Joyo: robohkan gudang tua itu dengan MAKSIMAL dua TNT. Hemat, tepat, dan rata dengan tanah.',
    setup(world) {
      world.tower = towerFloors(world, 980, 5, true);
      const shed = buildPart(world, 'beam', 1080, 560, 0.5);
      world.tower.push(shed);
      world.scenery.push({ kind: 'sign', x: 1000, y: 420, text: 'GUDANG TUA' });
    },
    check(world) {
      if (world.time < 1) return null;
      const tntUsed = world.stats.exploded;
      const down = towerDownCount(world, world.tower || [], 1000);
      if (down >= 5 && tntUsed <= 2) {
        return { won: true, score: 1200 - tntUsed * 200, text: 'Gudang rata — dan hemat TNT!' };
      }
      return null;
    },
  },
  {
    id: 'istana-bambu', name: 'Istana Bambu', character: 'joyo', budget: 24,
    brief: 'Bangun bebas! Istana bambu tertinggi yang tetap berdiri 5 detik. Mbah Joyo yang menilai — tinggi dan kokoh.',
    setup(world) {
      world.scenery.push({ kind: 'flag', x: 300, y: 290, text: '350 px' });
    },
    check(world) {
      if (world.time > 5 && world.stats.maxHeight >= 350 && world.stats.broken === 0) {
        return { won: true, score: Math.round(world.stats.maxHeight * 2), text: `Istana ${Math.round(world.stats.maxHeight)} px — Mbah Joyo mengangguk.` };
      }
      return null;
    },
  },
];

export function levelById(id) {
  return LEVELS.find((l) => l.id === id) || LEVELS[0];
}
