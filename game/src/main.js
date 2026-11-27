// main.js — Gobble Dash: boot, game state, the update loop, and the
// screen flow (title -> stage intro -> play -> pause -> caught/escaped).
//
// You are a turkey in the week before Thanksgiving. Gather corn to open
// the escape gate, outrun the farmer, hide behind hay and tables, keep
// out of the oven's mouth and out from under the falling carving
// knives. Clear the farmyard, the kitchen and the feast to win.

import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { makeRng, seedFromUrl } from './rng.js';
import { STAGES, ARENA, sightBlockers, movementSolids } from './levels.js';
import {
  TURKEY_RADIUS,
  makeTurkey,
  makeFarmer,
  scatterPickups,
  makeKnife,
  updateKnife,
  updateFarmer,
} from './entities.js';
import { collideCircle, clampToArena, hasLineOfSight, pointInRects } from './physics.js';
import { drawScene, drawTitle, drawStageIntro, drawPaused, drawEnd, TAIL_COLORS } from './render.js';
import { shotFromUrl, freshStageState, applyShot } from './shots.js';

const WALK_SPEED = 178;
const DASH_SPEED = 370;
const DASH_TIME = 0.22;
const DASH_RECHARGE = 1.5;
const BEST_KEY = 'gobble-dash-best-v1';

// Tail unlocks by best score: a reason to run again.
function tailForScore(score) {
  if (score >= 4000) return TAIL_COLORS[3];
  if (score >= 2500) return TAIL_COLORS[2];
  if (score >= 1000) return TAIL_COLORS[1];
  return TAIL_COLORS[0];
}

function loadBest() {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { score: parsed.score | 0, distance: Number(parsed.distance) || 0 };
    }
  } catch (err) {
    // Storage may be unavailable (private mode); bests just do not persist.
  }
  return { score: 0, distance: 0 };
}

function saveBest(best) {
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(best));
  } catch (err) {
    // Non-fatal: the run still counts on screen.
  }
}

function makeGame(rng) {
  const best = loadBest();
  return {
    screen: 'title',
    frozen: false,
    time: 0,
    score: 0,
    stageIndex: 0,
    stage: STAGES[0],
    turkey: makeTurkey(STAGES[0].turkeyStart),
    farmer: makeFarmer(STAGES[0].farmerStart, STAGES[0]),
    pickups: scatterPickups(STAGES[0], rng),
    knives: [],
    knifeTimer: 0,
    particles: [],
    floaters: [],
    corn: 0,
    gateOpen: false,
    stageTime: 0,
    heatTime: 0,
    flash: 0,
    shake: 0,
    best,
    tail: tailForScore(best.score),
    newTail: null,
  };
}

function startStage(game, stageIndex, rng, keepScore) {
  const state = freshStageState(stageIndex, rng);
  const feathers = game.turkey ? game.turkey.feathers : 3;
  const distanceRun = game.turkey ? game.turkey.distanceRun : 0;
  Object.assign(game, state);
  if (keepScore) {
    game.turkey.feathers = Math.min(3, feathers + 1); // a breather between stages
    game.turkey.distanceRun = distanceRun;
  }
  game.particles = [];
  game.floaters = [];
  game.flash = 0;
  game.shake = 0;
  game.heatTime = 0;
  game.screen = 'intro';
}

function burstFeathers(game, x, y, count, tail) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 90;
    game.particles.push({
      kind: 'feather',
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 30,
      rot: Math.random() * Math.PI,
      life: 0.9,
      maxLife: 0.9,
      color: i % 2 ? tail.main : tail.tip,
      size: 5,
    });
  }
}

function addFloater(game, text, x, y, color) {
  game.floaters.push({ text, x, y, life: 1, maxLife: 1, color });
}

// The turkey loses a feather: burst, sound, shake, brief invulnerability.
// Returns true when that was the last feather.
function damageTurkey(game, sound, reason) {
  const t = game.turkey;
  if (t.invuln > 0) return false;
  t.feathers -= 1;
  t.invuln = 2;
  game.shake = 10;
  burstFeathers(game, t.x, t.y, 10, game.tail);
  if (reason === 'caught') sound.caughtSting();
  else sound.gobble();
  addFloater(game, reason === 'oven' ? 'ROASTED!' : reason === 'knife' ? 'OUCH!' : 'CAUGHT!', t.x, t.y - 30, '#c62f22');
  return t.feathers <= 0;
}

function endRun(game, escaped, sound) {
  game.screen = escaped ? 'escaped' : 'caught';
  const oldTail = game.tail;
  if (game.score > game.best.score) game.best.score = game.score;
  if (game.turkey.distanceRun > game.best.distance) game.best.distance = game.turkey.distanceRun;
  saveBest(game.best);
  game.tail = tailForScore(game.best.score);
  game.newTail = game.tail !== oldTail ? game.tail.name : null;
  if (escaped) sound.escapeFanfare();
}

function updateTurkey(game, input, dt, sound) {
  const t = game.turkey;
  const stage = game.stage;
  const solids = movementSolids(stage);

  // Steering: keyboard wins, then hold-mouse-to-run.
  let dir = input.keyVector();
  if (!dir && input.pointer.down && input.pointer.seen) {
    const dx = input.pointer.x - t.x;
    const dy = input.pointer.y - t.y;
    const d = Math.hypot(dx, dy);
    if (d > 12) dir = { x: dx / d, y: dy / d };
  }

  // Flutter-dash.
  if (input.takeDash() && t.dashCharge >= 1 && dir) {
    t.dashTime = DASH_TIME;
    t.dashCharge = 0;
    sound.dashWhoosh();
    burstFeathers(game, t.x, t.y, 4, game.tail);
  }
  if (t.dashTime > 0) t.dashTime -= dt;
  else if (t.dashCharge < 1) t.dashCharge = Math.min(1, t.dashCharge + dt / DASH_RECHARGE);
  if (t.invuln > 0) t.invuln -= dt;

  const speed = t.dashTime > 0 ? DASH_SPEED : WALK_SPEED;
  if (dir) {
    t.vx = dir.x * speed;
    t.vy = dir.y * speed;
    t.face = dir.x !== 0 ? Math.sign(dir.x) : t.face;
  } else {
    t.vx = 0;
    t.vy = 0;
  }
  const moved = collideCircle(t.x + t.vx * dt, t.y + t.vy * dt, TURKEY_RADIUS, solids);
  const clamped = clampToArena(moved.x, moved.y, TURKEY_RADIUS, ARENA);
  const stepX = clamped.x - t.x;
  const stepY = clamped.y - t.y;
  t.x = clamped.x;
  t.y = clamped.y;
  const step = Math.hypot(stepX, stepY);
  t.distanceRun += step / 50; // 50 px = 1 m of desperate running
  t.runPhase += (step / 9) * (t.dashTime > 0 ? 1.6 : 1);

  // Hidden: tucked against something tall with no line of sight.
  const blockers = sightBlockers(stage);
  const nearBlocker = pointInRects(t.x, t.y, blockers, 30) !== null;
  t.hidden = nearBlocker && !hasLineOfSight(game.farmer, t, blockers);

  // Oven heat.
  if (pointInRects(t.x, t.y, stage.hotZones, 0)) {
    game.heatTime += dt;
    if (game.heatTime > 0.35 && Math.floor(game.heatTime * 10) % 3 === 0) sound.ovenSizzle();
    if (game.heatTime >= 0.8) {
      game.heatTime = 0;
      if (damageTurkey(game, sound, 'oven')) return 'dead';
    }
  } else {
    game.heatTime = Math.max(0, game.heatTime - dt * 2);
  }
  return null;
}

function updateKnives(game, dt, sound, rng) {
  const stage = game.stage;
  if (stage.knifeEvery > 0) {
    game.knifeTimer -= dt;
    if (game.knifeTimer <= 0) {
      game.knifeTimer = stage.knifeEvery * rng.range(0.75, 1.25);
      // Knives fall near the turkey more often than not: fair warning,
      // real pressure.
      let x;
      let y;
      if (rng.chance(0.6)) {
        x = game.turkey.x + rng.range(-170, 170);
        y = game.turkey.y + rng.range(-140, 140);
      } else {
        x = rng.range(ARENA.x + 40, ARENA.x + ARENA.w - 40);
        y = rng.range(ARENA.y + 40, ARENA.y + ARENA.h - 40);
      }
      x = Math.min(ARENA.x + ARENA.w - 24, Math.max(ARENA.x + 24, x));
      y = Math.min(ARENA.y + ARENA.h - 24, Math.max(ARENA.y + 24, y));
      game.knives.push(makeKnife(x, y));
    }
  }
  for (const knife of game.knives) {
    const event = updateKnife(knife, dt);
    if (event === 'falling') sound.knifeWhistle();
    if (event === 'landed') {
      sound.knifeStick();
      const d = Math.hypot(knife.x - game.turkey.x, knife.y - game.turkey.y);
      if (d < 30) {
        if (damageTurkey(game, sound, 'knife')) return 'dead';
      } else if (d < 90) {
        game.score += 25; // near miss: style points
        addFloater(game, 'CLOSE! +25', knife.x, knife.y - 24, '#7c4a21');
      }
    }
  }
  game.knives = game.knives.filter((k) => k.phase !== 'gone');
  return null;
}

function updatePickups(game, sound) {
  const t = game.turkey;
  for (const p of game.pickups) {
    if (p.taken) continue;
    if (Math.hypot(p.x - t.x, p.y - t.y) > 26) continue;
    p.taken = true;
    if (p.kind === 'corn') {
      game.corn += 1;
      game.score += 100;
      sound.cornPickup();
      addFloater(game, '+100', p.x, p.y - 18, '#2e6b1e');
      if (game.corn >= game.stage.cornNeeded && !game.gateOpen) {
        game.gateOpen = true;
        game.score += 200;
        sound.gateOpen();
        addFloater(game, 'GATE OPEN! +200', game.stage.gate.x + 32, game.stage.gate.y + 70, '#2e6b1e');
      }
    } else if (p.kind === 'feather') {
      game.score += 250;
      sound.featherPickup();
      addFloater(game, 'GOLDEN FEATHER +250', p.x, p.y - 18, '#a8760a');
    } else if (p.kind === 'pie') {
      game.score += 150;
      if (t.feathers < 3) t.feathers += 1;
      sound.featherPickup();
      addFloater(game, 'PIE! +1 FEATHER', p.x, p.y - 18, '#a8760a');
    }
  }
}

function updateEffects(game, dt) {
  for (const p of game.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 60 * dt; // feathers flutter down
    p.vx *= 0.98;
    p.rot += dt * 3;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const f of game.floaters) {
    f.life -= dt;
    f.y -= 26 * dt;
  }
  game.floaters = game.floaters.filter((f) => f.life > 0);
  if (game.flash > 0) game.flash = Math.max(0, game.flash - dt * 1.6);
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 26);
}

function updatePlay(game, input, dt, sound, rng) {
  game.stageTime += dt;
  // Survival trickle: 2 points a second, accumulated fractionally so a
  // 16 ms frame still counts (flooring each frame would round it away).
  game.survivalBank = (game.survivalBank || 0) + dt * 2;
  const whole = Math.floor(game.survivalBank);
  if (whole > 0) {
    game.score += whole;
    game.survivalBank -= whole;
  }

  const turkeyEvent = updateTurkey(game, input, dt, sound);
  if (turkeyEvent === 'dead') return endRun(game, false, sound);

  const farmerEvent = updateFarmer(game.farmer, game.turkey, game.stage, dt);
  if (farmerEvent === 'spotted') {
    sound.spotted();
    sound.gobble();
    game.flash = 0.7;
  } else if (farmerEvent === 'caught') {
    game.farmer.mode = 'stunned';
    game.farmer.stunTime = 1.3;
    // Knock the turkey away from the farmer's hands.
    const dx = game.turkey.x - game.farmer.x;
    const dy = game.turkey.y - game.farmer.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    game.turkey.x += (dx / d) * 46;
    game.turkey.y += (dy / d) * 46;
    const clamped = clampToArena(game.turkey.x, game.turkey.y, TURKEY_RADIUS, ARENA);
    game.turkey.x = clamped.x;
    game.turkey.y = clamped.y;
    if (damageTurkey(game, sound, 'caught')) return endRun(game, false, sound);
  }

  const knifeEvent = updateKnives(game, dt, sound, rng);
  if (knifeEvent === 'dead') return endRun(game, false, sound);

  updatePickups(game, sound);
  updateEffects(game, dt);

  // Escape through the open gate.
  const g = game.stage.gate;
  if (
    game.gateOpen &&
    game.turkey.x > g.x && game.turkey.x < g.x + g.w &&
    game.turkey.y > g.y && game.turkey.y < g.y + g.h
  ) {
    game.score += 500;
    if (game.stageIndex >= STAGES.length - 1) {
      endRun(game, true, sound);
    } else {
      sound.stageClear();
      startStage(game, game.stageIndex + 1, rng, true);
    }
  }
}

function draw(ctx, game) {
  switch (game.screen) {
    case 'title':
      drawTitle(ctx, game);
      break;
    case 'intro':
      drawStageIntro(ctx, game);
      break;
    case 'play':
      drawScene(ctx, game);
      break;
    case 'paused':
      drawPaused(ctx, game);
      break;
    case 'caught':
      drawEnd(ctx, game, false);
      break;
    case 'escaped':
      drawEnd(ctx, game, true);
      break;
    default:
      drawScene(ctx, game);
  }
}

function boot() {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const input = new Input(canvas);
  const sound = new SoundBank();
  const rng = makeRng(seedFromUrl(window.location.search));
  const game = makeGame(rng);

  const shot = shotFromUrl(window.location.search);
  if (shot) {
    applyShot(game, shot, rng);
    draw(ctx, game);
    // Keep redrawing the frozen pose so a screenshot always lands on a
    // fully painted frame.
    const still = () => {
      draw(ctx, game);
      requestAnimationFrame(still);
    };
    requestAnimationFrame(still);
    return;
  }

  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.time += dt;

    if (input.takeMute()) sound.toggleMute();

    if (game.screen === 'title') {
      if (input.takeConfirm()) {
        sound.ensure();
        sound.uiClick();
        game.score = 0;
        startStage(game, 0, rng, false);
      }
    } else if (game.screen === 'intro') {
      if (input.takeConfirm()) {
        sound.ensure();
        sound.uiClick();
        game.screen = 'play';
      }
    } else if (game.screen === 'play') {
      if (input.takePause()) game.screen = 'paused';
      else updatePlay(game, input, dt, sound, rng);
    } else if (game.screen === 'paused') {
      if (input.takePause() || input.takeConfirm()) game.screen = 'play';
    } else if (game.screen === 'caught' || game.screen === 'escaped') {
      if (input.takeConfirm()) {
        sound.uiClick();
        game.score = 0;
        game.newTail = null;
        startStage(game, 0, rng, false);
      }
    }

    draw(ctx, game);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

boot();
