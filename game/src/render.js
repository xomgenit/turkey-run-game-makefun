// render.js — all of Gobble Dash's drawing, in one place.
//
// The look is flat vector shapes on a warm autumn palette: pumpkin
// orange, russet, harvest gold and cream. The turkey is a plump brown
// body under a fan of tail feathers; the farmer is all straw hat and
// overalls with a carving knife. Screens are drawn big and bold so the
// game reads at a glance even when a screenshot is shrunk.

import { ARENA } from './levels.js';

export const PALETTE = {
  ink: '#3b2416',
  cream: '#f7ead2',
  pumpkin: '#e07b24',
  russet: '#b34a1f',
  gold: '#f2b33d',
  barnRed: '#a83226',
  leaf: '#7a8c3f',
  sky: '#f6d9a0',
};

const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, fill, align = 'center') {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 9);
  ctx.strokeStyle = PALETTE.ink;
  ctx.strokeText(str, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(str, x, y);
}

// ---------------------------------------------------------------- floor

function drawFloor(ctx, stage, time) {
  // Checkerboard of two warm tones.
  const tile = 46;
  for (let ty = ARENA.y; ty < ARENA.y + ARENA.h; ty += tile) {
    for (let tx = ARENA.x; tx < ARENA.x + ARENA.w; tx += tile) {
      const odd = (Math.round((tx - ARENA.x) / tile) + Math.round((ty - ARENA.y) / tile)) % 2 === 0;
      ctx.fillStyle = odd ? stage.floor : stage.floorAlt;
      ctx.fillRect(tx, ty, Math.min(tile, ARENA.x + ARENA.w - tx), Math.min(tile, ARENA.y + ARENA.h - ty));
    }
  }
  // Decor: pumpkins, leaf piles, rugs.
  for (const d of stage.decor) {
    if (d.kind === 'pumpkin') drawPumpkin(ctx, d.x, d.y, 1);
    else if (d.kind === 'leaves') drawLeafPile(ctx, d.x, d.y);
    else if (d.kind === 'rug') {
      ctx.fillStyle = 'rgba(168,50,38,0.35)';
      roundRect(ctx, d.x - 90, d.y - 40, 180, 80, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(247,234,210,0.5)';
      ctx.lineWidth = 3;
      roundRect(ctx, d.x - 78, d.y - 30, 156, 60, 8);
      ctx.stroke();
    }
  }
  // Arena border.
  ctx.strokeStyle = stage.trim;
  ctx.lineWidth = 6;
  roundRect(ctx, ARENA.x - 3, ARENA.y - 3, ARENA.w + 6, ARENA.h + 6, 8);
  ctx.stroke();
  // Oven hot zones glow.
  for (const z of stage.hotZones) {
    const pulse = 0.22 + 0.1 * Math.sin(time * 6);
    ctx.fillStyle = `rgba(224, 80, 20, ${pulse})`;
    roundRect(ctx, z.x, z.y, z.w, z.h, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 190, 60, 0.8)';
    text(ctx, 'HOT!', z.x + z.w / 2, z.y + z.h / 2, 15, '#7a1e00');
  }
}

function drawPumpkin(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ellipse(ctx, 0, 2, 15, 12, PALETTE.pumpkin);
  ellipse(ctx, -6, 2, 9, 11, '#ec8a33');
  ellipse(ctx, 6, 2, 9, 11, '#ec8a33');
  ctx.fillStyle = '#5d7a2e';
  ctx.fillRect(-2, -14, 4, 6);
  ctx.restore();
}

function drawLeafPile(ctx, x, y) {
  const colors = ['#d97a26', '#b34a1f', '#f2b33d', '#8a5a2b'];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ellipse(ctx, x + Math.cos(a) * 12, y + Math.sin(a) * 6, 9, 5, colors[i % colors.length]);
  }
}

// ------------------------------------------------------------- obstacles

function drawSolid(ctx, s, time) {
  ctx.save();
  // Soft drop shadow.
  ctx.fillStyle = 'rgba(59,36,22,0.18)';
  roundRect(ctx, s.x + 3, s.y + 4, s.w, s.h, 6);
  ctx.fill();
  if (s.kind === 'fence') {
    ctx.fillStyle = '#a9743f';
    ctx.fillRect(s.x, s.y + 3, s.w, 4);
    ctx.fillRect(s.x, s.y + s.h - 7, s.w, 4);
    ctx.fillStyle = '#8a5a2b';
    for (let x = s.x + 4; x < s.x + s.w - 4; x += 22) ctx.fillRect(x, s.y, 5, s.h);
  } else if (s.kind === 'hay') {
    ctx.fillStyle = '#eec25e';
    roundRect(ctx, s.x, s.y, s.w, s.h, 8);
    ctx.fill();
    ctx.strokeStyle = '#c9973a';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(s.x + 6, s.y + 8 + i * 10);
      ctx.lineTo(s.x + s.w - 6, s.y + 12 + i * 10);
      ctx.stroke();
    }
    ctx.fillStyle = '#a83226';
    ctx.fillRect(s.x + s.w / 2 - 3, s.y, 6, s.h);
  } else if (s.kind === 'crate') {
    ctx.fillStyle = '#b9824c';
    roundRect(ctx, s.x, s.y, s.w, s.h, 4);
    ctx.fill();
    ctx.strokeStyle = '#7c4a21';
    ctx.lineWidth = 3;
    roundRect(ctx, s.x + 2, s.y + 2, s.w - 4, s.h - 4, 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s.x + 3, s.y + 3);
    ctx.lineTo(s.x + s.w - 3, s.y + s.h - 3);
    ctx.moveTo(s.x + s.w - 3, s.y + 3);
    ctx.lineTo(s.x + 3, s.y + s.h - 3);
    ctx.stroke();
  } else if (s.kind === 'counter') {
    ctx.fillStyle = '#8a5a2b';
    roundRect(ctx, s.x, s.y, s.w, s.h, 5);
    ctx.fill();
    ctx.fillStyle = '#f0e2c8';
    roundRect(ctx, s.x, s.y, s.w, 12, 5);
    ctx.fill();
    ctx.fillStyle = 'rgba(59,36,22,0.25)';
    for (let x = s.x + 14; x < s.x + s.w - 10; x += 34) ctx.fillRect(x, s.y + 18, 20, s.h - 24);
  } else if (s.kind === 'table') {
    ctx.fillStyle = '#fdf6e3';
    roundRect(ctx, s.x, s.y, s.w, s.h, 8);
    ctx.fill();
    ctx.strokeStyle = '#d8c49a';
    ctx.lineWidth = 2;
    roundRect(ctx, s.x + 3, s.y + 3, s.w - 6, s.h - 6, 6);
    ctx.stroke();
    // Plates and a centerpiece pumpkin: this table is set for dinner.
    ellipse(ctx, s.x + s.w * 0.25, s.y + s.h * 0.5, 9, 6, '#e8eef2');
    ellipse(ctx, s.x + s.w * 0.75, s.y + s.h * 0.5, 9, 6, '#e8eef2');
    drawPumpkin(ctx, s.x + s.w / 2, s.y + s.h / 2, 0.55);
  } else if (s.kind === 'oven') {
    ctx.fillStyle = '#4a4a52';
    roundRect(ctx, s.x, s.y, s.w, s.h, 6);
    ctx.fill();
    ctx.fillStyle = '#2c2c33';
    roundRect(ctx, s.x + 6, s.y + 6, s.w - 12, s.h - 12, 4);
    ctx.fill();
    const glow = 0.55 + 0.25 * Math.sin(time * 7);
    ctx.fillStyle = `rgba(255, 120, 30, ${glow})`;
    roundRect(ctx, s.x + 10, s.y + 10, s.w - 20, s.h - 20, 3);
    ctx.fill();
    ctx.fillStyle = '#c8c8d0';
    for (let i = 0; i < 3; i++) ellipse(ctx, s.x + 12 + i * 14, s.y + s.h - 6, 3, 3, '#c8c8d0');
  }
  ctx.restore();
}

// ------------------------------------------------------------------ gate

function drawGate(ctx, gate, open, time) {
  ctx.save();
  const { x, y, w, h } = gate;
  if (open) {
    const glow = 0.5 + 0.2 * Math.sin(time * 5);
    ctx.fillStyle = `rgba(120, 220, 110, ${glow * 0.5})`;
    roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 10);
    ctx.fill();
  }
  // Two gate posts and a swinging door.
  ctx.fillStyle = '#7c4a21';
  ctx.fillRect(x - 4, y - 6, 8, h + 12);
  ctx.fillRect(x + w - 4, y - 6, 8, h + 12);
  if (open) {
    ctx.fillStyle = '#a9743f';
    ctx.save();
    ctx.translate(x + 2, y);
    ctx.rotate(-0.5);
    ctx.fillRect(0, 0, w - 6, 8);
    ctx.fillRect(0, h - 8, w - 6, 8);
    ctx.restore();
    text(ctx, 'ESCAPE!', x + w / 2, y + h / 2, 16, '#2e6b1e');
  } else {
    ctx.fillStyle = '#a9743f';
    ctx.fillRect(x + 2, y + 4, w - 4, 8);
    ctx.fillRect(x + 2, y + h - 12, w - 4, 8);
    ctx.fillRect(x + 2, y + h / 2 - 4, w - 4, 8);
    // Padlock.
    ctx.fillStyle = '#f2b33d';
    roundRect(ctx, x + w / 2 - 8, y + h / 2 - 6, 16, 14, 3);
    ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2 - 6, 6, Math.PI, 0);
    ctx.stroke();
  }
  ctx.restore();
}

// --------------------------------------------------------------- pickups

function drawCorn(ctx, x, y, bob) {
  const yy = y + Math.sin(bob) * 2;
  ctx.save();
  ctx.translate(x, yy);
  ctx.rotate(-0.5);
  ellipse(ctx, 0, 0, 7, 12, '#f7c948');
  ctx.fillStyle = '#e0a92e';
  for (let i = -2; i <= 2; i++) ctx.fillRect(-6, i * 5 - 1, 12, 2);
  ctx.fillStyle = '#7a8c3f';
  ctx.beginPath();
  ctx.moveTo(-6, 10);
  ctx.quadraticCurveTo(-12, 16, -4, 14);
  ctx.quadraticCurveTo(0, 12, 0, 8);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, 10);
  ctx.quadraticCurveTo(12, 16, 4, 14);
  ctx.quadraticCurveTo(0, 12, 0, 8);
  ctx.fill();
  ctx.restore();
}

function drawGoldenFeather(ctx, x, y, bob, time) {
  const yy = y + Math.sin(bob) * 3;
  ctx.save();
  ctx.translate(x, yy);
  ctx.rotate(Math.sin(time * 2) * 0.2);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
  glow.addColorStop(0, 'rgba(255, 220, 90, 0.55)');
  glow.addColorStop(1, 'rgba(255, 220, 90, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.quadraticCurveTo(9, -4, 5, 8);
  ctx.quadraticCurveTo(2, 14, 0, 16);
  ctx.quadraticCurveTo(-2, 14, -5, 8);
  ctx.quadraticCurveTo(-9, -4, 0, -14);
  ctx.fill();
  ctx.strokeStyle = '#c9973a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(0, 15);
  ctx.stroke();
  ctx.restore();
}

function drawPie(ctx, x, y, bob) {
  const yy = y + Math.sin(bob) * 2;
  ellipse(ctx, x, yy + 3, 14, 8, '#c8ccd2');
  ellipse(ctx, x, yy, 13, 8, '#d97a26');
  ctx.strokeStyle = '#b34a1f';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(x - 10, yy + i * 4);
    ctx.lineTo(x + 10, yy + i * 4 - 2);
    ctx.stroke();
  }
  ellipse(ctx, x, yy - 3, 4, 3, '#f7ead2');
}

// ---------------------------------------------------------------- knives

function drawKnife(ctx, knife) {
  if (knife.phase === 'warn') {
    const p = knife.t / knife.warnTime;
    ctx.fillStyle = `rgba(59,36,22,${0.15 + 0.3 * p})`;
    ctx.beginPath();
    ctx.ellipse(knife.x, knife.y, 6 + 14 * p, 3 + 6 * p, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(168,50,38,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(knife.x, knife.y, 6 + 14 * p, 3 + 6 * p, 0, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }
  const drop = knife.phase === 'fall' ? (1 - knife.t / knife.fallTime) * 90 : 0;
  ctx.save();
  ctx.translate(knife.x, knife.y - drop);
  ctx.rotate(0.35);
  // Blade.
  ctx.fillStyle = '#dfe6ec';
  ctx.beginPath();
  ctx.moveTo(-3, -26);
  ctx.lineTo(3, -26);
  ctx.lineTo(2, 2);
  ctx.lineTo(0, 8);
  ctx.lineTo(-2, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#9fb2c1';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Handle.
  ctx.fillStyle = '#5d3a1a';
  roundRect(ctx, -3, -38, 6, 13, 2);
  ctx.fill();
  ctx.restore();
  if (knife.phase === 'stuck') {
    ctx.strokeStyle = 'rgba(59,36,22,0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      const a = -0.6 + i * 0.6;
      ctx.beginPath();
      ctx.moveTo(knife.x, knife.y + 4);
      ctx.lineTo(knife.x + Math.sin(a) * 10, knife.y + 4 + Math.cos(a) * 6);
      ctx.stroke();
    }
  }
}

// ---------------------------------------------------------------- turkey

export const TAIL_COLORS = [
  { name: 'Classic Russet', main: '#b34a1f', tip: '#f2b33d' },
  { name: 'Pumpkin Spice', main: '#e07b24', tip: '#f7ead2' },
  { name: 'Golden Harvest', main: '#f2b33d', tip: '#fff3c4' },
  { name: 'Cranberry Royal', main: '#a83226', tip: '#ffd94d' },
];

export function drawTurkey(ctx, t, tail, time) {
  ctx.save();
  ctx.translate(t.x, t.y);
  ctx.scale(1.18, 1.18); // drawn a touch larger than the hit circle, for readability
  const blink = t.invuln > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.globalAlpha = blink ? 0.35 : 1;
  // Shadow.
  ellipse(ctx, 0, 14, 16, 5, 'rgba(59,36,22,0.25)');
  const bobY = Math.abs(Math.sin(t.runPhase)) * 2.2;
  ctx.translate(0, -bobY);
  ctx.scale(t.face, 1);
  // Tail fan behind the body.
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.32 - 0.5;
    const len = 26 - Math.abs(i) * 2.5;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = tail.main;
    ctx.beginPath();
    ctx.ellipse(-len * 0.55, 0, len * 0.55, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tail.tip;
    ctx.beginPath();
    ctx.ellipse(-len * 0.95, 0, 5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Legs.
  ctx.strokeStyle = '#e0a92e';
  ctx.lineWidth = 3;
  const legSwing = Math.sin(t.runPhase) * 5;
  ctx.beginPath();
  ctx.moveTo(-3, 10);
  ctx.lineTo(-3 + legSwing, 17);
  ctx.moveTo(5, 10);
  ctx.lineTo(5 - legSwing, 17);
  ctx.stroke();
  // Body.
  ellipse(ctx, 0, 0, 17, 13, '#8a5a33');
  ellipse(ctx, 2, 2, 12, 9, '#a06a3b');
  // Wing.
  ellipse(ctx, -2, 1, 8, 5.5, '#754a28');
  // Head on a short neck.
  ellipse(ctx, 13, -8, 7, 6.5, '#5b7fa6');
  // Wattle.
  ellipse(ctx, 17, -3, 3, 5, '#c62f22');
  // Beak.
  ctx.fillStyle = '#f2b33d';
  ctx.beginPath();
  ctx.moveTo(19, -9);
  ctx.lineTo(26, -7);
  ctx.lineTo(19, -5);
  ctx.closePath();
  ctx.fill();
  // Eye.
  ellipse(ctx, 14, -10, 1.8, 1.8, '#1c0f05');
  ctx.restore();
  // Hidden indicator: a little leaf over the turkey.
  if (t.hidden) {
    ctx.save();
    ctx.translate(t.x, t.y - 26);
    ctx.fillStyle = PALETTE.leaf;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 4, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ---------------------------------------------------------------- farmer

export function drawFarmer(ctx, f, time) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(1.15, 1.15); // drawn a touch larger than the hit circle, for readability
  ellipse(ctx, 0, 16, 15, 5, 'rgba(59,36,22,0.25)');
  const bobY = Math.abs(Math.sin(f.runPhase)) * 2;
  ctx.translate(0, -bobY);
  ctx.scale(f.face, 1);
  // Legs (overalls).
  ctx.fillStyle = '#3d5a80';
  const swing = Math.sin(f.runPhase) * 4;
  ctx.fillRect(-8 + swing * 0.4, 6, 6, 12);
  ctx.fillRect(3 - swing * 0.4, 6, 6, 12);
  // Boots.
  ctx.fillStyle = '#3b2416';
  ctx.fillRect(-9 + swing * 0.4, 16, 8, 4);
  ctx.fillRect(2 - swing * 0.4, 16, 8, 4);
  // Torso: red shirt under overall bib.
  ctx.fillStyle = '#b3392b';
  roundRect(ctx, -10, -8, 20, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#3d5a80';
  roundRect(ctx, -7, -4, 14, 12, 3);
  ctx.fill();
  // Arm + carving knife.
  ctx.strokeStyle = '#b3392b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(8, -4);
  ctx.lineTo(16, 2 + Math.sin(f.runPhase) * 1.5);
  ctx.stroke();
  ctx.save();
  ctx.translate(17, 3 + Math.sin(f.runPhase) * 1.5);
  ctx.rotate(0.7);
  ctx.fillStyle = '#dfe6ec';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(16, -2);
  ctx.lineTo(18, 1);
  ctx.lineTo(1, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(-6, -1, 7, 4);
  ctx.restore();
  // Head.
  ellipse(ctx, 0, -15, 8, 8, '#f0c297');
  // Straw hat.
  ellipse(ctx, 0, -20, 13, 3.5, '#eec25e');
  ctx.fillStyle = '#e3ae3f';
  roundRect(ctx, -7, -26, 14, 7, 3);
  ctx.fill();
  // Determined face.
  ellipse(ctx, 3, -15, 1.4, 1.4, '#1c0f05');
  ctx.strokeStyle = '#1c0f05';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(1, -18);
  ctx.lineTo(6, -17);
  ctx.stroke();
  ctx.restore();
  // Mode bubble: "!" when he spots you, "?" while searching.
  if (f.spotFlash > 0) {
    text(ctx, '!', f.x, f.y - 42, 26, '#c62f22');
  } else if (f.mode === 'search') {
    text(ctx, '?', f.x, f.y - 42, 22, '#7c4a21');
  } else if (f.mode === 'stunned') {
    text(ctx, '✦', f.x - 8, f.y - 38, 14, '#f2b33d');
    text(ctx, '✦', f.x + 8, f.y - 44, 12, '#f2b33d');
  }
}

// -------------------------------------------------------------- particles

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'feather') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ellipse(ctx, 0, 0, 6, 3, p.color);
      ctx.restore();
    } else {
      ellipse(ctx, p.x, p.y, p.size, p.size, p.color);
    }
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, floaters) {
  for (const f of floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    text(ctx, f.text, f.x, f.y, 17, f.color);
  }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------ HUD

export function drawHud(ctx, game) {
  const { turkey, stage } = game;
  // Top band.
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, 960, 64);
  ctx.fillStyle = PALETTE.pumpkin;
  ctx.fillRect(0, 64, 960, 4);
  // Score.
  text(ctx, 'SCORE', 70, 18, 12, '#f2b33d', 'left');
  text(ctx, String(game.score).padStart(5, '0'), 70, 42, 24, PALETTE.cream, 'left');
  // Feathers (lives) as little feather icons.
  text(ctx, 'FEATHERS', 210, 18, 12, '#f2b33d', 'left');
  for (let i = 0; i < 3; i++) {
    const x = 222 + i * 24;
    ctx.save();
    ctx.translate(x, 42);
    ctx.rotate(-0.4);
    ellipse(ctx, 0, 0, 5, 10, i < turkey.feathers ? '#ffd94d' : 'rgba(247,234,210,0.18)');
    ctx.restore();
  }
  // Corn progress.
  text(ctx, 'CORN', 318, 18, 12, '#f2b33d', 'left');
  text(ctx, `${game.corn} / ${stage.cornNeeded}`, 318, 42, 22, PALETTE.cream, 'left');
  drawCorn(ctx, 404, 40, game.time * 3);
  // Stage name (short form, so it never collides with the corn count).
  const shortName = stage.name.replace(/^Stage \d+ — /, '');
  text(ctx, shortName, 545, 32, 19, PALETTE.cream);
  // Distance.
  text(ctx, 'DISTANCE', 700, 18, 12, '#f2b33d', 'left');
  text(ctx, `${Math.floor(turkey.distanceRun)} m`, 700, 42, 22, PALETTE.cream, 'left');
  // Dash meter.
  text(ctx, 'FLUTTER', 820, 18, 12, '#f2b33d', 'left');
  ctx.fillStyle = 'rgba(247,234,210,0.2)';
  roundRect(ctx, 820, 32, 110, 14, 7);
  ctx.fill();
  ctx.fillStyle = turkey.dashCharge >= 1 ? '#7dd069' : '#f2b33d';
  roundRect(ctx, 820, 32, 110 * turkey.dashCharge, 14, 7);
  ctx.fill();
  // Objective line along the bottom of the arena, clear of the gate.
  const objective = game.gateOpen
    ? 'The gate is open — RUN FOR IT!'
    : `Gather ${stage.cornNeeded - game.corn} more corn to open the gate`;
  ctx.fillStyle = 'rgba(59,36,22,0.85)';
  roundRect(ctx, 300, 584, 360, 26, 13);
  ctx.fill();
  text(ctx, objective, 480, 598, 14, game.gateOpen ? '#a8e69a' : PALETTE.cream);
}

// ---------------------------------------------------------------- scene

export function drawScene(ctx, game) {
  const { stage, turkey, farmer, pickups, knives } = game;
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  // Page background behind the arena.
  ctx.fillStyle = '#f3e3c2';
  ctx.fillRect(0, 0, 960, 640);
  ctx.save();
  ctx.beginPath();
  ctx.rect(ARENA.x - 8, ARENA.y - 8, ARENA.w + 16, ARENA.h + 16);
  ctx.clip();
  drawFloor(ctx, stage, game.time);
  drawGate(ctx, stage.gate, game.gateOpen, game.time);
  // Farmer's sight wedge while chasing, so danger reads instantly.
  if (farmer.mode === 'chase' && farmer.seesTurkey) {
    const facing = Math.atan2(turkey.y - farmer.y, turkey.x - farmer.x);
    ctx.fillStyle = 'rgba(198, 47, 34, 0.12)';
    ctx.beginPath();
    ctx.moveTo(farmer.x, farmer.y);
    ctx.arc(farmer.x, farmer.y, 260, facing - 0.9, facing + 0.9);
    ctx.closePath();
    ctx.fill();
  }
  for (const s of stage.solids) drawSolid(ctx, s, game.time);
  for (const p of pickups) {
    if (p.taken) continue;
    if (p.kind === 'corn') drawCorn(ctx, p.x, p.y, p.bob + game.time * 3);
    else if (p.kind === 'feather') drawGoldenFeather(ctx, p.x, p.y, p.bob, game.time);
    else drawPie(ctx, p.x, p.y, p.bob);
  }
  for (const k of knives) drawKnife(ctx, k);
  // Dash trail.
  if (turkey.dashTime > 0) {
    ctx.globalAlpha = 0.35;
    drawTurkey(ctx, { ...turkey, x: turkey.x - turkey.vx * 0.05, y: turkey.y - turkey.vy * 0.05, invuln: 0, hidden: false }, game.tail, game.time);
    ctx.globalAlpha = 1;
  }
  drawTurkey(ctx, turkey, game.tail, game.time);
  drawFarmer(ctx, farmer, game.time);
  drawParticles(ctx, game.particles);
  drawFloaters(ctx, game.floaters);
  ctx.restore();
  drawHud(ctx, game);
  // Spotted flash vignette.
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(198, 47, 34, ${game.flash * 0.35})`;
    ctx.fillRect(0, 0, 960, 640);
  }
  ctx.restore();
}

// --------------------------------------------------------------- screens

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(43, 24, 10, 0.92)';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.pumpkin;
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
}

export function drawTitle(ctx, game) {
  // A lively farmyard backdrop behind the panel.
  drawScene(ctx, game);
  ctx.fillStyle = 'rgba(43, 24, 10, 0.45)';
  ctx.fillRect(0, 0, 960, 640);
  panel(ctx, 170, 90, 620, 440);
  outlinedText(ctx, 'GOBBLE DASH', 480, 150, 58, '#ffb340');
  text(ctx, '— Thanksgiving Escape —', 480, 192, 22, PALETTE.cream);
  // The hero turkey, big.
  drawTurkey(ctx, { x: 480, y: 262, face: 1, runPhase: game.time * 6, invuln: 0, hidden: false }, game.tail, game.time);
  text(ctx, 'It is the week before Thanksgiving, and YOU are the main course.', 480, 312, 16, PALETTE.cream);
  text(ctx, 'Outrun the farmer, dodge the oven and the falling carving knives,', 480, 336, 16, PALETTE.cream);
  text(ctx, 'gather corn to open the gate — and escape through three stages!', 480, 360, 16, PALETTE.cream);
  text(ctx, 'WASD / Arrows or hold Mouse — run    SPACE — flutter-dash', 480, 398, 15, '#f2b33d');
  text(ctx, 'Hide behind hay, crates and tables to break his sight.  P — pause · M — mute', 480, 422, 15, '#f2b33d');
  const pulse = 0.75 + 0.25 * Math.sin(game.time * 4);
  ctx.globalAlpha = pulse;
  outlinedText(ctx, 'PRESS ENTER OR CLICK TO RUN!', 480, 468, 26, '#a8e69a');
  ctx.globalAlpha = 1;
  if (game.best.score > 0) {
    text(ctx, `Best score ${game.best.score} · Best escape ${Math.floor(game.best.distance)} m · Tail: ${game.tail.name}`, 480, 502, 14, 'rgba(247,234,210,0.8)');
  }
}

export function drawStageIntro(ctx, game) {
  drawScene(ctx, game);
  ctx.fillStyle = 'rgba(43, 24, 10, 0.45)';
  ctx.fillRect(0, 0, 960, 640);
  panel(ctx, 230, 200, 500, 200);
  outlinedText(ctx, game.stage.name.toUpperCase(), 480, 255, 30, '#ffb340');
  const tips = {
    farmyard: 'Gather corn, open the gate, mind the farmer.',
    kitchen: 'Beware the oven mouth — and the knives overhead!',
    feast: 'The table is set. Everything is faster now. RUN!',
  };
  text(ctx, tips[game.stage.id] || '', 480, 300, 17, PALETTE.cream);
  text(ctx, `Corn needed: ${game.stage.cornNeeded}`, 480, 330, 16, '#f2b33d');
  const pulse = 0.75 + 0.25 * Math.sin(game.time * 4);
  ctx.globalAlpha = pulse;
  text(ctx, 'Press ENTER to start', 480, 366, 18, '#a8e69a');
  ctx.globalAlpha = 1;
}

export function drawPaused(ctx, game) {
  drawScene(ctx, game);
  ctx.fillStyle = 'rgba(43, 24, 10, 0.55)';
  ctx.fillRect(0, 0, 960, 640);
  panel(ctx, 300, 230, 360, 160);
  outlinedText(ctx, 'PAUSED', 480, 285, 36, '#ffb340');
  text(ctx, 'Press P or ESC to keep running', 480, 335, 16, PALETTE.cream);
}

export function drawEnd(ctx, game, escaped) {
  drawScene(ctx, game);
  ctx.fillStyle = escaped ? 'rgba(46, 80, 20, 0.45)' : 'rgba(80, 20, 10, 0.5)';
  ctx.fillRect(0, 0, 960, 640);
  panel(ctx, 190, 120, 580, 380);
  if (escaped) {
    outlinedText(ctx, 'YOU ESCAPED!', 480, 185, 44, '#a8e69a');
    text(ctx, 'The turkey lives to gobble another day.', 480, 228, 18, PALETTE.cream);
    text(ctx, 'Thanksgiving dinner is cancelled. The farmer is furious.', 480, 254, 16, PALETTE.cream);
    drawTurkey(ctx, { x: 480, y: 310, face: 1, runPhase: game.time * 6, invuln: 0, hidden: false }, game.tail, game.time);
  } else {
    outlinedText(ctx, 'CAUGHT!', 480, 185, 44, '#ff8a70');
    text(ctx, 'The farmer got you. The oven preheats at 350°…', 480, 228, 18, PALETTE.cream);
    text(ctx, '…but a determined turkey always gets another run.', 480, 254, 16, PALETTE.cream);
    drawFarmer(ctx, { x: 480, y: 305, face: 1, runPhase: 0, mode: 'patrol', spotFlash: 0 }, game.time);
  }
  text(ctx, `Score ${game.score}    Distance ${Math.floor(game.turkey.distanceRun)} m    Stage ${game.stageIndex + 1} of 3`, 480, 380, 19, '#f2b33d');
  text(ctx, `Best score ${game.best.score} · Best escape ${Math.floor(game.best.distance)} m`, 480, 410, 15, 'rgba(247,234,210,0.85)');
  if (game.newTail) {
    text(ctx, `New tail unlocked: ${game.newTail}!`, 480, 438, 16, '#ffd94d');
  }
  const pulse = 0.75 + 0.25 * Math.sin(game.time * 4);
  ctx.globalAlpha = pulse;
  outlinedText(ctx, 'PRESS ENTER TO RUN AGAIN', 480, 472, 22, '#a8e69a');
  ctx.globalAlpha = 1;
}
