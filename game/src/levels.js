// levels.js — the three stages of Gobble Dash, as data.
//
// Each stage is a rectangle arena with solid obstacles. An obstacle's kind
// decides how it is drawn and whether it blocks the farmer's sight:
//   fence   — low rail fence: blocks movement, sight passes over it
//   hay     — hay bale: blocks movement and sight (hide behind it)
//   crate   — wooden crate: blocks movement and sight
//   counter — kitchen counter: blocks movement and sight
//   table   — dining table: blocks movement and sight (hide under it)
//   oven    — the oven block: solid; its hot zone in front is a hazard
// The turkey collects corn to unlock the escape gate, then reaches it.

export const ARENA = { x: 20, y: 76, w: 920, h: 544 };

const S = (kind, x, y, w, h) => ({ kind, x, y, w, h });

export const STAGES = [
  {
    id: 'farmyard',
    name: 'Stage 1 — The Farmyard',
    floor: '#e8cf9a',
    floorAlt: '#dfc184',
    trim: '#8a5a2b',
    turkeyStart: { x: 90, y: 540 },
    farmerStart: { x: 820, y: 150 },
    gate: { x: 856, y: 92, w: 64, h: 56 },
    cornTotal: 8,
    cornNeeded: 5,
    featherTotal: 1,
    knifeEvery: 0, // no knives outdoors
    farmerSpeed: 118,
    farmerChaseSpeed: 152,
    patrol: [
      { x: 800, y: 150 },
      { x: 500, y: 160 },
      { x: 200, y: 150 },
      { x: 480, y: 420 },
      { x: 760, y: 480 },
    ],
    solids: [
      S('fence', 220, 220, 220, 16),
      S('fence', 520, 220, 220, 16),
      S('fence', 220, 430, 220, 16),
      S('fence', 520, 430, 220, 16),
      S('hay', 150, 300, 64, 48),
      S('hay', 740, 300, 64, 48),
      S('hay', 448, 320, 64, 48),
      S('crate', 320, 120, 44, 44),
      S('crate', 600, 500, 44, 44),
      S('crate', 120, 470, 44, 44),
      S('hay', 830, 430, 64, 48), // extra cover near the south fence
    ],
    hotZones: [],
    decor: [
      { kind: 'pumpkin', x: 860, y: 560 },
      { kind: 'pumpkin', x: 60, y: 120 },
      { kind: 'pumpkin', x: 480, y: 560 },
      { kind: 'leaves', x: 300, y: 380 },
      { kind: 'leaves', x: 660, y: 380 },
      { kind: 'leaves', x: 480, y: 140 },
    ],
  },
  {
    id: 'kitchen',
    name: 'Stage 2 — The Kitchen',
    floor: '#e6d7c3',
    floorAlt: '#dcc7ab',
    trim: '#7c4a21',
    turkeyStart: { x: 90, y: 150 },
    farmerStart: { x: 820, y: 540 },
    gate: { x: 36, y: 540, w: 64, h: 56 },
    cornTotal: 8,
    cornNeeded: 6,
    featherTotal: 1,
    knifeEvery: 3.4,
    farmerSpeed: 128,
    farmerChaseSpeed: 164,
    patrol: [
      { x: 820, y: 540 },
      { x: 480, y: 520 },
      { x: 180, y: 480 },
      { x: 200, y: 200 },
      { x: 520, y: 180 },
      { x: 800, y: 220 },
    ],
    solids: [
      S('counter', 240, 120, 200, 40),
      S('counter', 520, 120, 200, 40),
      S('counter', 240, 470, 200, 40),
      S('counter', 520, 470, 200, 40),
      S('table', 430, 290, 100, 60),
      S('table', 140, 300, 84, 52),
      S('table', 730, 300, 84, 52),
      S('oven', 440, 76, 80, 44),
      S('crate', 870, 140, 44, 44),
      S('crate', 60, 380, 44, 44),
    ],
    // The oven's open mouth: standing here roasts your feathers.
    hotZones: [{ x: 432, y: 120, w: 96, h: 44 }],
    decor: [
      { kind: 'rug', x: 480, y: 320 },
      { kind: 'leaves', x: 300, y: 220 },
      { kind: 'leaves', x: 660, y: 220 },
      { kind: 'pumpkin', x: 880, y: 580 },
    ],
  },
  {
    id: 'feast',
    name: 'Stage 3 — The Feast',
    floor: '#dfc9a8',
    floorAlt: '#d2b98f',
    trim: '#6e3f1c',
    turkeyStart: { x: 480, y: 560 },
    farmerStart: { x: 480, y: 150 },
    gate: { x: 448, y: 76, w: 64, h: 56 },
    cornTotal: 9,
    cornNeeded: 7,
    featherTotal: 2,
    knifeEvery: 2.5,
    farmerSpeed: 140,
    farmerChaseSpeed: 178,
    patrol: [
      { x: 480, y: 150 },
      { x: 160, y: 200 },
      { x: 160, y: 480 },
      { x: 800, y: 480 },
      { x: 800, y: 200 },
      { x: 480, y: 380 },
    ],
    solids: [
      S('table', 380, 260, 200, 80),
      S('counter', 120, 120, 160, 36),
      S('counter', 680, 120, 160, 36),
      S('counter', 120, 520, 160, 36),
      S('counter', 680, 520, 160, 36),
      S('oven', 60, 300, 44, 80),
      S('oven', 856, 300, 44, 80),
      S('hay', 250, 380, 64, 48),
      S('hay', 646, 380, 64, 48),
      S('crate', 300, 160, 44, 44),
      S('crate', 616, 160, 44, 44),
      S('crate', 458, 470, 44, 44), // a crate to break the long south run
    ],
    hotZones: [
      { x: 104, y: 308, w: 44, h: 64 },
      { x: 812, y: 308, w: 44, h: 64 },
    ],
    decor: [
      { kind: 'rug', x: 480, y: 300 },
      { kind: 'pumpkin', x: 90, y: 110 },
      { kind: 'pumpkin', x: 870, y: 110 },
      { kind: 'leaves', x: 480, y: 480 },
    ],
  },
];

// Sight blockers are the solids tall enough to hide a turkey.
export function sightBlockers(stage) {
  return stage.solids.filter((s) => s.kind !== 'fence');
}

// All solids block movement.
export function movementSolids(stage) {
  return stage.solids;
}
