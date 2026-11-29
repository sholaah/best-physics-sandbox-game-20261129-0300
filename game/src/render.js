// Bengkel Rakit Kali Code — all canvas drawing: the riverside workshop, the
// river, the parts, the toolbar, the HUD and the screens. Everything is
// drawn procedurally (gradients, wood grain, waves); no image is loaded.
// hitRegions lists the clickable rectangles, so input.js never guesses.
import { COLORS, GROUND_Y, PART_DEFS, RIVER, TOOLBAR_Y, VIEW, partDef } from './config.js';
import { characterById } from './characters.js';

const HUD_H = 56;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 'bold'} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function woodLine(ctx, x1, y1, x2, y2, w, color, dark) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1 - w / 4);
  ctx.lineTo(x2, y2 - w / 4);
  ctx.stroke();
}

function drawSky(ctx, game) {
  const g = ctx.createLinearGradient(0, 0, 0, 640);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, 700);
  // Sun
  ctx.fillStyle = COLORS.sun;
  ctx.beginPath();
  ctx.arc(1120, 90, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,183,3,0.25)';
  ctx.beginPath();
  ctx.arc(1120, 90, 62, 0, Math.PI * 2);
  ctx.fill();
  // Clouds drift slowly; frozen in screenshot mode.
  const t = game.animTime || 0;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((180 + i * 320 + t * 6) % 1400) - 100;
    const cy = 70 + i * 38;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 40, cy + 6, 50, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills
  ctx.fillStyle = '#9db98a';
  ctx.beginPath();
  ctx.moveTo(0, 640);
  ctx.quadraticCurveTo(300, 520, 640, 640);
  ctx.quadraticCurveTo(980, 540, 1280, 640);
  ctx.lineTo(1280, 640);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx, game) {
  // River
  const t = game.animTime || 0;
  const rg = ctx.createLinearGradient(0, RIVER.surface, 0, RIVER.bottom);
  rg.addColorStop(0, COLORS.riverTop);
  rg.addColorStop(1, COLORS.riverDeep);
  ctx.fillStyle = rg;
  ctx.fillRect(RIVER.x0, RIVER.surface, RIVER.x1 - RIVER.x0, RIVER.bottom - RIVER.surface);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (let r = 0; r < 3; r += 1) {
    ctx.beginPath();
    for (let x = RIVER.x0 + 8; x < RIVER.x1 - 8; x += 16) {
      const y = RIVER.surface + 22 + r * 42 + Math.sin(x / 46 + t * 2 + r * 2) * 4;
      if (x === RIVER.x0 + 8) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Banks
  ctx.fillStyle = COLORS.bank;
  ctx.fillRect(0, GROUND_Y, RIVER.x0, 160);
  ctx.fillRect(RIVER.x1, GROUND_Y, VIEW.width - RIVER.x1, 160);
  ctx.fillStyle = COLORS.bankTop;
  ctx.fillRect(0, GROUND_Y, RIVER.x0, 12);
  ctx.fillRect(RIVER.x1, GROUND_Y, VIEW.width - RIVER.x1, 12);
  // Grass tufts
  ctx.strokeStyle = '#557a2e';
  ctx.lineWidth = 2;
  for (let x = 20; x < RIVER.x0; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x - 4, GROUND_Y - 10);
    ctx.moveTo(x + 8, GROUND_Y);
    ctx.lineTo(x + 12, GROUND_Y - 9);
    ctx.stroke();
  }
  for (let x = RIVER.x1 + 20; x < VIEW.width; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x - 4, GROUND_Y - 10);
    ctx.stroke();
  }
}

function drawHut(ctx) {
  // The workshop hut on the left bank.
  ctx.fillStyle = '#8a6b45';
  ctx.fillRect(56, 540, 190, 100);
  ctx.fillStyle = '#6b4f2e';
  ctx.beginPath();
  ctx.moveTo(40, 544);
  ctx.lineTo(151, 470);
  ctx.lineTo(262, 544);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a4713b';
  ctx.fillRect(40, 540, 222, 8);
  ctx.fillStyle = '#3a2c18';
  ctx.fillRect(128, 580, 46, 60);
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(70, 560, 40, 34);
  ctx.fillRect(192, 560, 40, 34);
  ctx.strokeStyle = '#3a2c18';
  ctx.lineWidth = 2;
  ctx.strokeRect(70, 560, 40, 34);
  ctx.strokeRect(192, 560, 40, 34);
  // Sign board
  ctx.fillStyle = COLORS.woodDark;
  roundRect(ctx, 66, 500, 170, 30, 6);
  ctx.fill();
  text(ctx, 'BENGKEL RAKIT', 151, 516, 15, '#fff6e0', 'bold', 'center');
}

function drawCharacter(ctx, game) {
  const ch = characterById(game.world.level.character);
  const x = 350;
  const y = GROUND_Y;
  // Body
  ctx.fillStyle = ch.color;
  ctx.beginPath();
  ctx.arc(x, y - 52, 13, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, x - 14, y - 40, 28, 40, 8);
  ctx.fill();
  // Hat
  ctx.fillStyle = '#3a2c18';
  if (ch.hat === 'cap') { ctx.fillRect(x - 14, y - 66, 28, 8); ctx.fillRect(x - 2, y - 72, 20, 6); }
  else if (ch.hat === 'bun') { ctx.beginPath(); ctx.arc(x, y - 66, 8, 0, Math.PI * 2); ctx.fill(); }
  else if (ch.hat === 'helmet') { ctx.beginPath(); ctx.arc(x, y - 58, 14, Math.PI, 0); ctx.fill(); ctx.fillRect(x - 16, y - 60, 32, 5); }
  else if (ch.hat === 'blangkon') { roundRect(ctx, x - 15, y - 70, 30, 12, 6); ctx.fill(); }
  else { ctx.beginPath(); ctx.arc(x, y - 58, 13, Math.PI, 0); ctx.fill(); }
  // Name tag
  ctx.fillStyle = 'rgba(43,33,24,0.85)';
  roundRect(ctx, x - 62, y - 96, 124, 22, 8);
  ctx.fill();
  text(ctx, ch.name, x, y - 85, 12, '#fff6e0', 'bold', 'center');
}

function drawScenery(ctx, world) {
  for (const s of world.scenery) {
    if (s.kind === 'sign') {
      ctx.fillStyle = COLORS.woodDark;
      roundRect(ctx, s.x - 70, s.y - 16, 140, 32, 6);
      ctx.fill();
      ctx.fillStyle = '#5b3a1a';
      ctx.fillRect(s.x - 4, s.y + 16, 8, 44);
      text(ctx, s.text, s.x, s.y + 1, 14, '#fff6e0', 'bold', 'center');
    } else if (s.kind === 'flag') {
      ctx.strokeStyle = '#5b3a1a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x, s.y - 64);
      ctx.stroke();
      ctx.fillStyle = COLORS.accent;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - 64);
      ctx.lineTo(s.x + 52, s.y - 52);
      ctx.lineTo(s.x, s.y - 40);
      ctx.closePath();
      ctx.fill();
      text(ctx, s.text, s.x + 60, s.y - 52, 14, COLORS.hud, 'bold');
    } else if (s.kind === 'basket') {
      ctx.fillStyle = '#8a6b45';
      ctx.fillRect(s.x - s.w / 2, s.y - 6, s.w, s.h);
      ctx.fillStyle = '#6b4f2e';
      ctx.fillRect(s.x - s.w / 2 - 6, s.y - 12, s.w + 12, 10);
      text(ctx, 'KERANJANG', s.x, s.y + 22, 12, COLORS.hud, 'bold', 'center');
    } else if (s.kind === 'stall') {
      ctx.fillStyle = '#c98f4e';
      ctx.fillRect(s.x - s.w / 2, s.y - 8, s.w, s.h);
      ctx.fillStyle = '#a34d8f';
      ctx.beginPath();
      ctx.moveTo(s.x - s.w / 2 - 10, s.y - 8);
      ctx.lineTo(s.x, s.y - 44);
      ctx.lineTo(s.x + s.w / 2 + 10, s.y - 8);
      ctx.closePath();
      ctx.fill();
      text(ctx, 'JAMU MBOK SARI', s.x, s.y + 24, 12, COLORS.hud, 'bold', 'center');
    }
  }
}

function drawPart(ctx, world, part) {
  const P = (i) => world.particles[part.plist[i]];
  const a = P(0);
  const b = P(1);
  if (!a) return;
  const broken = part.clist.every((ci) => world.constraints[ci] && world.constraints[ci].broken);
  ctx.save();
  if (broken) ctx.globalAlpha = 0.85;
  switch (part.type) {
    case 'plank':
    case 'beam': {
      if (!b) break;
      woodLine(ctx, a.x, a.y, b.x, b.y, part.data.w || 12, COLORS.wood, COLORS.woodDark);
      ctx.fillStyle = COLORS.ironDark;
      ctx.beginPath(); ctx.arc(a.x, a.y, 3, 0, Math.PI * 2); ctx.arc(b.x, b.y, 3, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'wheel': {
      ctx.strokeStyle = COLORS.ironDark;
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(a.x, a.y, part.data.radius || 26, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = COLORS.wood;
      ctx.lineWidth = 4;
      for (let k = 1; k < part.plist.length; k += 1) {
        const r = P(k);
        if (!r) continue;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(r.x, r.y); ctx.stroke();
      }
      ctx.fillStyle = COLORS.iron;
      ctx.beginPath(); ctx.arc(a.x, a.y, 6, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'balloon': {
      ctx.strokeStyle = COLORS.rope;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(a.x, a.y + 6); ctx.lineTo(a.x, a.y + 34); ctx.stroke();
      ctx.fillStyle = COLORS.balloon;
      ctx.beginPath(); ctx.ellipse(a.x, a.y - 22, 26, 32, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(a.x - 9, a.y - 32, 7, 11, -0.4, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'rocket': {
      const nose = P(0);
      const f1 = P(1);
      const f2 = P(2);
      if (!nose || !f1 || !f2) break;
      ctx.fillStyle = '#dfe6ee';
      ctx.beginPath();
      ctx.moveTo(nose.x, nose.y);
      ctx.lineTo(f1.x, f1.y);
      ctx.lineTo(f2.x, f2.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = COLORS.ironDark;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = COLORS.accent;
      ctx.beginPath(); ctx.arc(nose.x, nose.y, 5, 0, Math.PI * 2); ctx.fill();
      if (world.mode === 'test' && part.data.fuel > 0) {
        const mx = (f1.x + f2.x) / 2;
        const my = (f1.y + f2.y) / 2;
        const dx = nose.x - mx;
        const dy = nose.y - my;
        const d = Math.hypot(dx, dy) || 1;
        ctx.fillStyle = '#ff9f43';
        ctx.beginPath();
        ctx.moveTo(mx - (dy / d) * 6, my + (dx / d) * 6);
        ctx.lineTo(mx - (dx / d) * 26, my - (dy / d) * 26);
        ctx.lineTo(mx + (dy / d) * 6, my - (dx / d) * 6);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'tnt': {
      ctx.fillStyle = COLORS.tnt;
      roundRect(ctx, a.x - 13, a.y - 13, 26, 26, 4);
      ctx.fill();
      ctx.strokeStyle = '#7b241c';
      ctx.lineWidth = 2;
      ctx.strokeRect(a.x - 13, a.y - 13, 26, 26);
      text(ctx, 'TNT', a.x, a.y + 1, 10, '#fff', 'bold', 'center');
      if (part.data.armed && world.mode === 'test') {
        ctx.fillStyle = '#ffd700';
        ctx.beginPath(); ctx.arc(a.x + 10, a.y - 16, 3 + Math.random() * 0, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'rope': {
      ctx.strokeStyle = COLORS.rope;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let k = 0; k < part.plist.length; k += 1) {
        const p = P(k);
        if (!p) continue;
        if (k === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      break;
    }
    case 'anchor': {
      ctx.fillStyle = COLORS.iron;
      ctx.beginPath(); ctx.arc(a.x, a.y, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = COLORS.ironDark;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(a.x - 12, a.y + 8); ctx.lineTo(a.x + 12, a.y + 8); ctx.stroke();
      text(ctx, '⚓', a.x, a.y - 20, 14, COLORS.ironDark, 'bold', 'center');
      break;
    }
    case 'spring': {
      if (!b) break;
      ctx.strokeStyle = COLORS.iron;
      ctx.lineWidth = 3;
      ctx.beginPath();
      const segs = 6;
      for (let k = 0; k <= segs; k += 1) {
        const t = k / segs;
        const x = a.x + (b.x - a.x) * t;
        const y = a.y + (b.y - a.y) * t + (k % 2 === 0 ? -8 : 8);
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      break;
    }
    case 'piston': {
      if (!b) break;
      woodLine(ctx, a.x, a.y, b.x, b.y, 10, COLORS.iron, COLORS.ironDark);
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      ctx.fillStyle = '#c0392b';
      ctx.beginPath(); ctx.arc(mx, my, 9, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'sail': {
      const c = P(2);
      if (!b || !c) break;
      ctx.fillStyle = COLORS.sail;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = COLORS.woodDark;
      ctx.lineWidth = 3;
      ctx.stroke();
      break;
    }
    case 'weight': {
      ctx.fillStyle = COLORS.ironDark;
      ctx.beginPath(); ctx.arc(a.x, a.y, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(a.x - 4, a.y - 5, 4, 0, Math.PI * 2); ctx.fill();
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

function drawEggAndBall(ctx, world) {
  const egg = world.egg;
  if (egg && egg.alive) {
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath(); ctx.ellipse(egg.x, egg.y, 11, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d9c08a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  const ball = world.ball;
  if (ball) {
    const p = world.particles[ball.pi];
    if (p && !p.dead) {
      ctx.fillStyle = COLORS.ironDark;
      ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(p.x - 4, p.y - 5, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (const ri of world.rocks || []) {
    const p = world.particles[ri];
    if (!p || p.dead) continue;
    ctx.fillStyle = '#6c757d';
    ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#495057';
    ctx.beginPath(); ctx.arc(p.x - 3, p.y - 3, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawDust(ctx, world) {
  for (const d of world.dust) {
    ctx.globalAlpha = Math.max(0, 1 - d.age / d.life);
    ctx.fillStyle = d.color;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawGhost(ctx, game) {
  const world = game.world;
  if (world.mode !== 'build' || game.screen !== 'play') return;
  const m = game.mouse;
  if (!m || m.y >= TOOLBAR_Y || m.x < 0 || m.x > VIEW.width) return;
  const def = partDef(game.selectedPart);
  const x = Math.round(m.x / 20) * 20;
  const y = Math.round(m.y / 20) * 20;
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.strokeStyle = COLORS.accent;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, `${def.name} — ${def.cost} kayu`, x, y - 34, 13, COLORS.hud, 'bold', 'center');
  ctx.restore();
}

function drawHud(ctx, game) {
  const world = game.world;
  const level = world.level;
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, 0, VIEW.width, HUD_H);
  ctx.fillStyle = COLORS.woodDark;
  ctx.fillRect(0, HUD_H - 3, VIEW.width, 3);
  text(ctx, `Level ${game.levelIndex + 1}/12 — ${level.name}`, 16, 24, 20, COLORS.hud);
  const brief = level.brief.length > 82 ? `${level.brief.slice(0, 82)}…` : level.brief;
  text(ctx, brief, 16, 46, 12, '#6b5a44');
  const left = level.budget - world.budgetUsed;
  text(ctx, `Kayu: ${left}/${level.budget}`, 700, 24, 16, left < 0 ? COLORS.accent : COLORS.hud, 'bold');
  text(ctx, `Skor: ${world.score}`, 700, 46, 13, COLORS.hud);
  const t = Math.floor(world.time);
  text(ctx, `Waktu: ${t} dtk`, 850, 24, 16, COLORS.hud, 'bold');
  text(ctx, `Prestasi: ${game.unlockedFeats.size}/18`, 850, 46, 13, COLORS.hud);
  // Buttons
  const btns = [
    { label: world.mode === 'test' ? '■ BERHENTI' : '▶ UJI!', x: 960, w: 110 },
    { label: '↺ ULANG', x: 1078, w: 92 },
    { label: '◀', x: 1178, w: 44 },
    { label: '▶', x: 1226, w: 44 },
  ];
  for (const b of btns) {
    ctx.fillStyle = b.label.includes('UJI') ? COLORS.accent : COLORS.wood;
    roundRect(ctx, b.x, 8, b.w, 40, 8);
    ctx.fill();
    text(ctx, b.label, b.x + b.w / 2, 29, 15, '#fff', 'bold', 'center');
  }
}

function drawToolbar(ctx, game) {
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, TOOLBAR_Y, VIEW.width, VIEW.height - TOOLBAR_Y);
  ctx.fillStyle = COLORS.woodDark;
  ctx.fillRect(0, TOOLBAR_Y, VIEW.width, 3);
  PART_DEFS.forEach((def, i) => {
    const x = 8 + i * 106;
    const y = TOOLBAR_Y + 4;
    const sel = game.selectedPart === def.type;
    ctx.fillStyle = sel ? '#ffe1a8' : '#fff';
    roundRect(ctx, x, y, 100, 76, 8);
    ctx.fill();
    ctx.strokeStyle = sel ? COLORS.accent : '#cbb98f';
    ctx.lineWidth = sel ? 3 : 1.5;
    ctx.stroke();
    text(ctx, def.key, x + 8, y + 14, 11, '#999');
    text(ctx, def.name, x + 50, y + 20, 12, COLORS.hud, 'bold', 'center');
    text(ctx, def.blurb, x + 50, y + 40, 10, '#6b5a44', 'normal', 'center');
    text(ctx, `🪵 ${def.cost}`, x + 50, y + 62, 12, COLORS.accent, 'bold', 'center');
  });
}

function drawBriefCard(ctx, game) {
  const world = game.world;
  if (world.mode !== 'build' || game.screen !== 'play') return;
  const ch = characterById(world.level.character);
  ctx.fillStyle = 'rgba(255,246,224,0.92)';
  roundRect(ctx, 16, 66, 430, 96, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.woodDark;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, `${ch.name} — ${ch.role}`, 30, 84, 13, ch.color, 'bold');
  wrapText(ctx, ch.intro, 30, 104, 400, 13, COLORS.hud, 16);
}

function wrapText(ctx, str, x, y, maxW, size, color, lineH) {
  ctx.fillStyle = color;
  ctx.font = `13px system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const words = str.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const testLine = line ? `${line} ${w}` : w;
    if (ctx.measureText(testLine).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = w;
      yy += lineH;
    } else line = testLine;
  }
  ctx.fillText(line, x, yy);
}

function drawBanner(ctx, game) {
  const world = game.world;
  if (world.mode !== 'won' && world.mode !== 'lost') return;
  // In a frozen screenshot frame the scene stays bright behind the banner,
  // so the collapse that earned the win is still visible.
  if (!game.frozen) {
    ctx.fillStyle = 'rgba(43,33,24,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, 340, 250, 600, 220, 14);
  ctx.fill();
  ctx.strokeStyle = world.mode === 'won' ? '#2e7d32' : COLORS.accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, world.mode === 'won' ? '★ BERHASIL! ★' : '✗ GAGAL', 640, 292, 30, world.mode === 'won' ? '#2e7d32' : COLORS.accent, 'bold', 'center');
  wrapText(ctx, world.message || '', 400, 330, 480, 15, COLORS.hud, 20);
  if (world.mode === 'won') text(ctx, `Skor: ${world.score}`, 640, 372, 18, COLORS.hud, 'bold', 'center');
  ctx.fillStyle = COLORS.accent;
  roundRect(ctx, 490, 400, 300, 44, 8);
  ctx.fill();
  text(ctx, world.mode === 'won' ? 'LEVEL BERIKUTNYA ▶' : 'COBA LAGI ↺', 640, 423, 16, '#fff', 'bold', 'center');
}

function drawToast(ctx, game) {
  if (!game.toast || game.toast.timer <= 0) return;
  ctx.fillStyle = 'rgba(46,125,50,0.95)';
  roundRect(ctx, 440, 90, 400, 40, 10);
  ctx.fill();
  text(ctx, `🏆 ${game.toast.text}`, 640, 111, 15, '#fff', 'bold', 'center');
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(43,33,24,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'BENGKEL RAKIT', 640, 130, 64, '#fff6e0', 'bold', 'center');
  text(ctx, 'KALI CODE', 640, 200, 64, '#ffb703', 'bold', 'center');
  text(ctx, 'Sandbox fisika di tepi Sungai Code, Yogyakarta — rakit, uji, robohkan, perbaiki!', 640, 258, 17, '#fff', 'normal', 'center');
  text(ctx, '12 tantangan  •  5 tukang  •  18 prestasi  •  12 macam part', 640, 288, 15, '#ffe1a8', 'bold', 'center');
  ctx.fillStyle = COLORS.accent;
  roundRect(ctx, 490, 330, 300, 56, 12);
  ctx.fill();
  text(ctx, '▶ MULAI MERAKIT', 640, 359, 20, '#fff', 'bold', 'center');
  text(ctx, 'Klik part di toolbar bawah, lalu klik di bengkel untuk menaruhnya.', 640, 420, 14, '#fff', 'normal', 'center');
  text(ctx, 'SPASI = uji / berhenti   •   R = putar   •   Klik kanan = hapus   •   ← → = ganti level', 640, 448, 14, '#fff', 'normal', 'center');
  text(ctx, 'M = bisu   •   H = bantuan', 640, 474, 14, '#fff', 'normal', 'center');
  // Level list
  ctx.fillStyle = 'rgba(255,246,224,0.9)';
  roundRect(ctx, 340, 510, 600, 230, 12);
  ctx.fill();
  text(ctx, 'DAFTAR TANTANGAN', 640, 534, 15, COLORS.hud, 'bold', 'center');
  (game.levels || []).forEach((lv, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 370 + col * 300;
    const y = 562 + row * 28;
    const done = game.wonLevels.has(lv.id);
    text(ctx, `${done ? '✓' : '○'} ${i + 1}. ${lv.name}`, x, y, 14, done ? '#2e7d32' : COLORS.hud, done ? 'bold' : 'normal');
  });
}

export function drawGame(ctx, game) {
  const world = game.world;
  drawSky(ctx, game);
  drawGround(ctx, game);
  drawHut(ctx);
  drawScenery(ctx, world);
  drawCharacter(ctx, game);
  for (const part of world.parts) drawPart(ctx, world, part);
  drawEggAndBall(ctx, world);
  drawDust(ctx, world);
  drawGhost(ctx, game);
  drawHud(ctx, game);
  drawToolbar(ctx, game);
  drawBriefCard(ctx, game);
  drawToast(ctx, game);
  drawBanner(ctx, game);
  if (game.screen === 'title') drawTitle(ctx, game);
  if (game.showHelp) {
    ctx.fillStyle = 'rgba(43,33,24,0.85)';
    roundRect(ctx, 390, 180, 500, 260, 12);
    ctx.fill();
    text(ctx, 'BANTUAN', 640, 210, 20, '#fff', 'bold', 'center');
    const lines = [
      '1-9, 0, -, = : pilih part',
      'Klik : taruh part (snap grid 20px)',
      'R : putar 15°   •   Klik kanan : hapus part',
      'SPASI : uji fisika / kembali ke mode rakit',
      '← → : ganti level   •   M : bisu   •   H : tutup',
      'Tujuan tiap level tertulis di bar atas.',
    ];
    lines.forEach((l, i) => text(ctx, l, 640, 250 + i * 30, 15, '#fff', 'normal', 'center'));
  }
}

// Clickable rectangles for the current screen.
export function hitRegions(game) {
  const regions = [];
  const world = game.world;
  if (game.screen === 'title') return regions;
  PART_DEFS.forEach((def, i) => {
    regions.push({
      x: 8 + i * 106, y: TOOLBAR_Y + 4, w: 100, h: 76,
      action: () => { game.selectedPart = def.type; },
    });
  });
  regions.push({ x: 960, y: 8, w: 110, h: 40, action: () => game.toggleTest() });
  regions.push({ x: 1078, y: 8, w: 92, h: 40, action: () => game.resetLevel() });
  regions.push({ x: 1178, y: 8, w: 44, h: 40, action: () => game.prevLevel() });
  regions.push({ x: 1226, y: 8, w: 44, h: 40, action: () => game.nextLevel() });
  if (world.mode === 'won' || world.mode === 'lost') {
    regions.push({
      x: 490, y: 400, w: 300, h: 44,
      action: () => (world.mode === 'won' ? game.nextLevel() : game.resetLevel()),
    });
  }
  return regions;
}
