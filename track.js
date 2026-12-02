// track.js — the circuit as a closed Catmull-Rom loop, sampled dense.
// Everything else (cars, AI, camera, minimap) talks to the track through
// pointAt() and nearest(): progress is measured in sample steps along it.

'use strict';

const SAMPLES = 600; // samples around one lap; 600 steps x ~10 px = ~6 km of table

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Build the dense sample list for one track definition from config.js.
export function buildTrack(def) {
  const pts = def.pts;
  const n = pts.length;
  const per = SAMPLES / n;
  const samples = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const steps = Math.round(per);
    for (let s = 0; s < steps; s++) {
      samples.push(catmull(p0, p1, p2, p3, s / steps));
    }
  }
  // heading + cumulative length per sample, so distance is honest
  let total = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i], b = samples[(i + 1) % samples.length];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    samples[i].angle = Math.atan2(dy, dx);
    samples[i].cum = total;
    total += Math.hypot(dx, dy);
  }
  return { def, samples, count: samples.length, length: total };
}

// Point on the centreline `dist` px ahead of sample `i` (wraps around).
export function pointAt(track, i, dist) {
  const step = track.length / track.count; // px per sample, ~10
  let idx = i + Math.round(dist / step);
  idx = ((idx % track.count) + track.count) % track.count;
  return track.samples[idx];
}

// Nearest sample to (x, y), searching around a previous index so the car
// can never jump across the loop. Returns {index, dist} — dist is the
// sideways distance from the centreline (off-track when > halfWidth).
export function nearest(track, x, y, hint) {
  const n = track.count;
  let best = hint, bestD = Infinity;
  for (let k = -28; k <= 28; k++) {
    const i = ((hint + k) % n + n) % n;
    const s = track.samples[i];
    const d = (s[0] - x) * (s[0] - x) + (s[1] - y) * (s[1] - y);
    if (d < bestD) { bestD = d; best = i; }
  }
  // If the hint has gone stale (a respawn, a big jump), fall back to a
  // coarse global scan so the car is never lost.
  if (bestD > 120 * 120) {
    for (let i = 0; i < n; i += 4) {
      const s = track.samples[i];
      const d = (s[0] - x) * (s[0] - x) + (s[1] - y) * (s[1] - y);
      if (d < bestD) { bestD = d; best = i; }
    }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

// Signed progress delta between two sample indices (handles the wrap).
export function indexDelta(track, from, to) {
  let d = to - from;
  const n = track.count;
  if (d > n / 2) d -= n;
  if (d < -n / 2) d += n;
  return d;
}

// Distance in px from sample `i` forward to the start/finish line (sample 0).
export function distToFinish(track, i) {
  return (track.count - i) * (track.length / track.count);
}

// World position of a named corner (fraction `at` along the lap).
export function cornerPos(track, at) {
  const idx = Math.floor(at * track.count) % track.count;
  return track.samples[idx];
}
