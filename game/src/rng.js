// rng.js — a tiny seeded pseudo-random generator (mulberry32).
// The whole game draws its randomness from one of these so that a screenshot
// taken with ?seed=N always composes the same scene, and a normal run can be
// replayed from its seed when debugging.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return {
    // Next float in [0, 1).
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    // Float in [min, max).
    range(min, max) {
      return min + this.next() * (max - min);
    },
    // Integer in [min, max] inclusive.
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    // One element of an array.
    pick(items) {
      return items[Math.floor(this.next() * items.length)];
    },
    // True with the given probability.
    chance(p) {
      return this.next() < p;
    },
    // A shuffled copy of an array (Fisher-Yates), leaving the input alone.
    shuffle(items) {
      const out = items.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(this.next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}

// Read a ?seed= value from the page URL, or invent one from the clock.
export function seedFromUrl(search) {
  const params = new URLSearchParams(search || '');
  const raw = params.get('seed');
  if (raw !== null && raw !== '') {
    const n = Number(raw);
    if (Number.isFinite(n)) return n >>> 0;
  }
  return (Date.now() % 2147483647) >>> 0;
}
