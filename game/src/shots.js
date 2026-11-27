// shots.js — deterministic screenshot poses.
//
// Opening the game with ?shot=title|play|action|end (plus &seed=N) poses
// a frozen, composed frame instead of starting a live run, so the
// screenshots in screenshots/ are real renders of the game's own code
// in a browser, composed to show each screen at its most complete.
// main.js checks for the parameter and skips the update loop in shot
// mode; drawing continues from the posed state.

import { STAGES } from './levels.js';
import { makeTurkey, makeFarmer, scatterPickups, makeKnife } from './entities.js';

export function shotFromUrl(search) {
  const params = new URLSearchParams(search || '');
  const shot = params.get('shot');
  return ['title', 'play', 'action', 'end'].includes(shot) ? shot : null;
}

// Build a fresh run state for a stage (shared with main.js).
export function freshStageState(stageIndex, rng) {
  const stage = STAGES[stageIndex];
  return {
    stageIndex,
    stage,
    turkey: makeTurkey(stage.turkeyStart),
    farmer: makeFarmer(stage.farmerStart, stage),
    pickups: scatterPickups(stage, rng),
    knives: [],
    knifeTimer: stage.knifeEvery ? stage.knifeEvery * 0.6 : 0,
    corn: 0,
    gateOpen: false,
    stageTime: 0,
  };
}

export function applyShot(game, shot, rng) {
  game.frozen = true;
  game.time = 12.5; // a fixed moment, so glows and bobs compose the same
  if (shot === 'title') {
    Object.assign(game, freshStageState(0, rng));
    game.screen = 'title';
    game.turkey.x = 300;
    game.turkey.y = 400;
    game.farmer.x = 700;
    game.farmer.y = 250;
    game.score = 0;
    return;
  }
  if (shot === 'play') {
    // The cover: mid-chase in the kitchen — oven glowing, a knife
    // falling, corn half gathered, the farmer right behind.
    Object.assign(game, freshStageState(1, rng));
    game.screen = 'play';
    game.score = 1250;
    game.corn = 4;
    game.turkey.x = 540;
    game.turkey.y = 400;
    game.turkey.face = 1;
    game.turkey.vx = 240;
    game.turkey.vy = -40;
    game.turkey.dashTime = 0.2;
    game.turkey.dashCharge = 0.55;
    game.turkey.feathers = 2;
    game.turkey.distanceRun = 187;
    game.turkey.runPhase = 3.2;
    game.farmer.x = 392;
    game.farmer.y = 368;
    game.farmer.face = 1;
    game.farmer.mode = 'chase';
    game.farmer.seesTurkey = true;
    game.farmer.spotFlash = 0.5;
    game.farmer.runPhase = 2.1;
    const falling = makeKnife(610, 372);
    falling.phase = 'fall';
    falling.t = 0.07;
    const warning = makeKnife(760, 430);
    warning.t = 0.6;
    const stuck = makeKnife(250, 420);
    stuck.phase = 'stuck';
    game.knives = [falling, warning, stuck];
    game.flash = 0.25;
    game.floaters = [
      { text: '+100', x: 500, y: 350, life: 0.8, maxLife: 1, color: '#2e6b1e' },
      { text: 'CLOSE! +25', x: 610, y: 336, life: 0.7, maxLife: 1, color: '#7c4a21' },
    ];
    game.particles = [
      { kind: 'feather', x: 505, y: 415, vx: -30, vy: -20, rot: 0.6, life: 0.7, maxLife: 1, color: '#b34a1f', size: 5 },
      { kind: 'feather', x: 488, y: 428, vx: -45, vy: -5, rot: 1.4, life: 0.6, maxLife: 1, color: '#f2b33d', size: 5 },
      { kind: 'spark', x: 575, y: 385, vx: 20, vy: -30, rot: 0, life: 0.5, maxLife: 0.8, color: '#ffd94d', size: 3 },
    ];
    return;
  }
  if (shot === 'action') {
    // Stage 3: the feast table, two ovens, the farmer searching.
    Object.assign(game, freshStageState(2, rng));
    game.screen = 'play';
    game.score = 2480;
    game.corn = 6;
    game.turkey.x = 300;
    game.turkey.y = 470;
    game.turkey.face = -1;
    game.turkey.feathers = 3;
    game.turkey.dashCharge = 1;
    game.turkey.distanceRun = 342;
    game.turkey.runPhase = 5.0;
    game.turkey.hidden = true;
    game.farmer.x = 560;
    game.farmer.y = 420;
    game.farmer.face = -1;
    game.farmer.mode = 'search';
    game.farmer.runPhase = 1.2;
    const warning = makeKnife(300, 380);
    warning.t = 0.45;
    const stuck = makeKnife(700, 250);
    stuck.phase = 'stuck';
    game.knives = [warning, stuck];
    return;
  }
  if (shot === 'end') {
    Object.assign(game, freshStageState(2, rng));
    game.screen = 'escaped';
    game.score = 3860;
    game.corn = 7;
    game.gateOpen = true;
    game.turkey.distanceRun = 512;
    game.best = { score: 3860, distance: 512 };
    game.newTail = 'Golden Harvest';
    return;
  }
}
