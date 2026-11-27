// entities.js — the living things of Gobble Dash: the turkey, the farmer
// and his chase/search/corner brain, pickups scattered with the seeded
// RNG, and the falling carving knives. Movement itself is integrated by
// the game loop in main.js; this file decides where things want to go.

import { collideCircle, clampToArena, hasLineOfSight, distance } from './physics.js';
import { ARENA, sightBlockers, movementSolids } from './levels.js';

export const TURKEY_RADIUS = 17;
export const FARMER_RADIUS = 18;
export const SIGHT_RANGE = 260;

export function makeTurkey(start) {
  return {
    x: start.x,
    y: start.y,
    vx: 0,
    vy: 0,
    face: 1, // 1 = right, -1 = left, for the sprite flip
    runPhase: 0,
    feathers: 3,
    dashCharge: 1, // 0..1, refills over time
    dashTime: 0,
    invuln: 0,
    hidden: false,
    distanceRun: 0,
  };
}

export function makeFarmer(start, stage) {
  return {
    x: start.x,
    y: start.y,
    vx: 0,
    vy: 0,
    face: -1,
    runPhase: 0,
    mode: 'patrol', // patrol | chase | search | stunned
    patrolIndex: 0,
    pauseTime: 0,
    lastSeen: null,
    searchTime: 0,
    stunTime: 0,
    seesTurkey: false,
    spotFlash: 0,
    speed: stage.farmerSpeed,
    chaseSpeed: stage.farmerChaseSpeed,
  };
}

// Scatter pickups on open floor: not inside a solid, not on the gate,
// not on top of either start. Corn is the stage goal; a golden feather
// is worth score and style; a pie restores a feather of health.
export function scatterPickups(stage, rng) {
  const solids = movementSolids(stage);
  const clearOf = (x, y, pad) => {
    for (const s of solids) {
      if (x > s.x - pad && x < s.x + s.w + pad && y > s.y - pad && y < s.y + s.h + pad) return false;
    }
    const g = stage.gate;
    if (x > g.x - pad && x < g.x + g.w + pad && y > g.y - pad && y < g.y + g.h + pad) return false;
    return true;
  };
  const place = (kind) => {
    for (let tries = 0; tries < 200; tries++) {
      const x = rng.range(ARENA.x + 36, ARENA.x + ARENA.w - 36);
      const y = rng.range(ARENA.y + 36, ARENA.y + ARENA.h - 36);
      if (!clearOf(x, y, 26)) continue;
      if (Math.hypot(x - stage.turkeyStart.x, y - stage.turkeyStart.y) < 90) continue;
      if (Math.hypot(x - stage.farmerStart.x, y - stage.farmerStart.y) < 90) continue;
      return { kind, x, y, taken: false, bob: rng.range(0, Math.PI * 2) };
    }
    return { kind, x: ARENA.x + ARENA.w / 2, y: ARENA.y + ARENA.h / 2, taken: false, bob: 0 };
  };
  const pickups = [];
  for (let i = 0; i < stage.cornTotal; i++) pickups.push(place('corn'));
  for (let i = 0; i < stage.featherTotal; i++) pickups.push(place('feather'));
  pickups.push(place('pie'));
  // Placement order would cluster corn on one side; shuffle so the
  // scatter reads as one even spread.
  return rng.shuffle(pickups);
}

// A falling carving knife: a shadow grows on the floor (the warning),
// then the blade drops. Standing in the shadow when it lands costs a
// feather; the stuck blade then blocks nothing but looks great.
export function makeKnife(x, y) {
  return { x, y, phase: 'warn', t: 0, warnTime: 0.85, fallTime: 0.16, stuckTime: 2.2 };
}

export function updateKnife(knife, dt) {
  knife.t += dt;
  if (knife.phase === 'warn' && knife.t >= knife.warnTime) {
    knife.phase = 'fall';
    knife.t = 0;
    return 'falling';
  }
  if (knife.phase === 'fall' && knife.t >= knife.fallTime) {
    knife.phase = 'stuck';
    knife.t = 0;
    return 'landed';
  }
  if (knife.phase === 'stuck' && knife.t >= knife.stuckTime) {
    knife.phase = 'gone';
    return 'gone';
  }
  return null;
}

// Steer a body toward a target point at a speed, sliding along solids.
export function steerToward(body, target, speed, dt, solids, radius) {
  const dx = target.x - body.x;
  const dy = target.y - body.y;
  const d = Math.hypot(dx, dy);
  if (d < 1) {
    body.vx = 0;
    body.vy = 0;
    return 0;
  }
  body.vx = (dx / d) * speed;
  body.vy = (dy / d) * speed;
  const moved = collideCircle(body.x + body.vx * dt, body.y + body.vy * dt, radius, solids);
  const clamped = clampToArena(moved.x, moved.y, radius, ARENA);
  body.x = clamped.x;
  body.y = clamped.y;
  if (body.vx !== 0) body.face = body.vx > 0 ? 1 : -1;
  body.runPhase += dt * (speed / 18);
  return d;
}

// The farmer's brain, one tick at a time:
//  - patrol: walk the stage's waypoints, looking for the turkey.
//  - chase: line of sight held; run at the turkey, cutting corners by
//    aiming slightly ahead of its velocity.
//  - search: sight lost; go to the last seen spot, look around, then
//    give up and patrol again.
// Returns an event string when something noteworthy happens ('spotted',
// 'lost', 'caught') so the loop can play sounds and feedback.
export function updateFarmer(farmer, turkey, stage, dt) {
  const solids = movementSolids(stage);
  const blockers = sightBlockers(stage);
  let event = null;

  if (farmer.mode === 'stunned') {
    farmer.stunTime -= dt;
    farmer.vx = 0;
    farmer.vy = 0;
    if (farmer.stunTime <= 0) farmer.mode = 'patrol';
    return event;
  }

  const dist = distance(farmer, turkey);
  const canSee =
    dist < SIGHT_RANGE && !turkey.hidden && hasLineOfSight(farmer, turkey, blockers);

  if (canSee) {
    farmer.loseSightTime = 0;
    if (farmer.mode !== 'chase') {
      farmer.mode = 'chase';
      farmer.spotFlash = 0.6;
      event = 'spotted';
    }
    farmer.lastSeen = { x: turkey.x, y: turkey.y };
    farmer.seesTurkey = true;
  } else {
    farmer.seesTurkey = false;
    if (farmer.mode === 'chase') {
      // A short grace period before giving up: sight flickering at a
      // bale's edge should not flip the farmer in and out of chase
      // (and spam the spotted sting) several times a second.
      farmer.loseSightTime = (farmer.loseSightTime || 0) + dt;
      if (farmer.loseSightTime > 0.45) {
        farmer.mode = 'search';
        farmer.searchTime = 2.6;
        farmer.loseSightTime = 0;
        event = 'lost';
      }
    }
  }
  if (farmer.spotFlash > 0) farmer.spotFlash -= dt;

  if (farmer.mode === 'chase') {
    // Aim a little ahead of the turkey: corner-cutting, not tail-chasing.
    // In the grace window after losing sight, charge the last seen spot
    // instead — he is guessing now, not tracking.
    const lead = 0.28;
    const aim = farmer.seesTurkey
      ? { x: turkey.x + turkey.vx * lead, y: turkey.y + turkey.vy * lead }
      : farmer.lastSeen || { x: turkey.x, y: turkey.y };
    steerToward(farmer, aim, farmer.chaseSpeed, dt, solids, FARMER_RADIUS);
    if (dist < TURKEY_RADIUS + FARMER_RADIUS - 4 && turkey.invuln <= 0) {
      event = 'caught';
    }
  } else if (farmer.mode === 'search') {
    farmer.searchTime -= dt;
    if (farmer.lastSeen) {
      const d = steerToward(farmer, farmer.lastSeen, farmer.speed * 1.1, dt, solids, FARMER_RADIUS);
      if (d < 12) {
        // Arrived: look around on the spot.
        farmer.vx = 0;
        farmer.vy = 0;
        farmer.face = Math.sin(farmer.searchTime * 4) > 0 ? 1 : -1;
      }
    }
    if (farmer.searchTime <= 0) {
      farmer.mode = 'patrol';
      farmer.lastSeen = null;
    }
  } else {
    // Patrol: walk the waypoints, pausing a beat at each to look
    // around — a farmer who never stops is a farmer you can time.
    if (farmer.pauseTime > 0) {
      farmer.pauseTime -= dt;
      farmer.vx = 0;
      farmer.vy = 0;
      farmer.face = Math.sin(farmer.pauseTime * 5) > 0 ? 1 : -1;
    } else {
      const waypoint = stage.patrol[farmer.patrolIndex % stage.patrol.length];
      const d = steerToward(farmer, waypoint, farmer.speed, dt, solids, FARMER_RADIUS);
      if (d < 14) {
        farmer.patrolIndex++;
        farmer.pauseTime = 0.9;
      }
    }
  }
  return event;
}
