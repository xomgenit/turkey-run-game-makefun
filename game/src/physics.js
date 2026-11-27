// physics.js — movement helpers shared by the turkey and the farmer:
// circle-versus-rectangle collision so bodies slide along fences and
// counters, segment-versus-rectangle tests for the farmer's line of sight,
// and arena clamping. Everything is plain math on {x, y} points.

export function clamp(value, lo, hi) {
  return value < lo ? lo : value > hi ? hi : value;
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Push a circle of radius r at (x, y) out of every solid rectangle.
// Returns the corrected position; the caller keeps its velocity, so the
// body slides along walls instead of sticking to them.
export function collideCircle(x, y, r, solids) {
  let px = x;
  let py = y;
  for (const s of solids) {
    const nearestX = clamp(px, s.x, s.x + s.w);
    const nearestY = clamp(py, s.y, s.y + s.h);
    const dx = px - nearestX;
    const dy = py - nearestY;
    const d2 = dx * dx + dy * dy;
    if (d2 >= r * r) continue;
    if (d2 > 0.0001) {
      const d = Math.sqrt(d2);
      px = nearestX + (dx / d) * r;
      py = nearestY + (dy / d) * r;
    } else {
      // Center inside the rectangle: leave by the shortest side.
      const left = px - s.x;
      const right = s.x + s.w - px;
      const top = py - s.y;
      const bottom = s.y + s.h - py;
      const m = Math.min(left, right, top, bottom);
      if (m === left) px = s.x - r;
      else if (m === right) px = s.x + s.w + r;
      else if (m === top) py = s.y - r;
      else py = s.y + s.h + r;
    }
  }
  return { x: px, y: py };
}

// Keep a circle inside the arena rectangle.
export function clampToArena(x, y, r, arena) {
  return {
    x: clamp(x, arena.x + r, arena.x + arena.w - r),
    y: clamp(y, arena.y + r, arena.y + arena.h - r),
  };
}

// Does the segment a->b cross the rectangle? Slab method.
function segmentHitsRect(ax, ay, bx, by, rect) {
  const dx = bx - ax;
  const dy = by - ay;
  let tMin = 0;
  let tMax = 1;
  const axes = [
    [ax, dx, rect.x, rect.x + rect.w],
    [ay, dy, rect.y, rect.y + rect.h],
  ];
  for (const [origin, dir, lo, hi] of axes) {
    if (Math.abs(dir) < 1e-9) {
      if (origin < lo || origin > hi) return false;
    } else {
      let t1 = (lo - origin) / dir;
      let t2 = (hi - origin) / dir;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return false;
    }
  }
  return true;
}

// Can `from` see `to`? Sight is blocked by any sight-blocking rectangle
// (hay bales, counters, tables) the segment crosses. The segment is
// shrunk a few pixels at both ends first, so a turkey pressed flat
// against the far side of a bale is properly hidden instead of leaking
// sight around the corner by a pixel.
export function hasLineOfSight(from, to, blockers) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const d = Math.hypot(dx, dy);
  if (d < 1) return true;
  const shrink = Math.min(6, d / 3);
  const ax = from.x + (dx / d) * shrink;
  const ay = from.y + (dy / d) * shrink;
  const bx = to.x - (dx / d) * shrink;
  const by = to.y - (dy / d) * shrink;
  for (const b of blockers) {
    if (segmentHitsRect(ax, ay, bx, by, b)) return false;
  }
  return true;
}

// Is a point inside any of these rectangles (with a margin)?
export function pointInRects(x, y, rects, margin = 0) {
  for (const r of rects) {
    if (x >= r.x - margin && x <= r.x + r.w + margin && y >= r.y - margin && y <= r.y + r.h + margin) {
      return r;
    }
  }
  return null;
}
