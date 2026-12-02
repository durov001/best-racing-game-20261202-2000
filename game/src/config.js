// config.js — every number that defines WIND-UP GRAND PRIX: tables, cars, rules.
// One place for tuning so the race, the HUD and the screenshots all agree.

'use strict';

// ---- canvas + world -------------------------------------------------------
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2600;   // the tabletop, in world pixels
export const WORLD_H = 1700;
export const TOTAL_LAPS = 3;
export const RACE_CARS = 6;

// ---- the draft rule (THE signature mechanic: DRAFT = FREE SPEED) --------
// Sit in the slipstream cone behind a rival and the air does the work.
// Sweet spot 8 m behind: +18 km/h free. Hold the draft 2 s and the
// SLINGSHOT arms: pull out to overtake and it fires +35 km/h for 1.5 s.
export const DRAFT_MIN_PX = 10;     // closest the cone starts (px behind rival)
export const DRAFT_MAX_PX = 120;    // far edge of the cone (px behind rival)
export const DRAFT_SWEET_PX = 30;   // inside this gap the bonus is the full +18
export const DRAFT_LATERAL_PX = 30; // how far off the rival's line the cone is
export const DRAFT_BONUS_KMH = 18;  // free speed in the sweet spot
export const DRAFT_BONUS_PX = 29;   // same bonus in px/s (18 / KMH)
export const DRAFT_OUTER_KMH = 8;   // free speed at the far edge of the cone
export const DRAFT_OUTER_PX = 13;
export const DRAFT_ARM_TIME = 2.0;  // seconds of draft to arm the slingshot
export const SLINGSHOT_KMH = 35;    // slingshot burst
export const SLINGSHOT_PX = 56;
export const SLINGSHOT_TIME = 1.5;  // seconds the burst lasts
export const M_PER_PX = 0.29;       // display metres per world px (lap ≈ 1.4 km)
export const LAP_KM = 1.4;          // displayed lap length

// ---- the wind-up rule (the engine system under the draft) -----------------
// Hold SPACE (or hold the mouse) to wind the key. Winding cuts the throttle:
// the car coasts while the key turns. Wind drains while you drive. At 100
// the spring SNAPS: wind 0, the car crawls for 2.5 s.
export const WIND_MAX = 100;
export const WIND_RATE = 30;        // wind gained per second while winding
export const WIND_DRAIN_DRIVE = 4.5; // wind lost per second at full throttle
export const WIND_DRAIN_COAST = 1.5; // wind lost per second coasting
export const SNAP_TIME = 2.5;       // seconds crawling after a snap
export const SNAP_SPEED = 45;       // px/s while snapped
export const BASE_SPEED = 90;       // px/s at wind 0
export const WIND_SPEED = 2.6;      // extra px/s per wind point
export const KMH = 0.62;            // px/s -> displayed km/h

// ---- scoring --------------------------------------------------------------
// Overtakes pay as maths: 400 x DRAFT chain x CLEAN x POSITION — the HUD
// prints the equation every time, and the results screen totals it.
export const FINISH_POINTS = [1000, 700, 500, 350, 250, 150]; // by place
export const OVERTAKE_BASE = 400;
export const NERVE_POINT = 50;      // per nerve level, banked at the finish
export const FASTEST_LAP_BONUS = 200;
export const NERVE_MAX = 9;
export const NEAR_MISS_DIST = 40;   // px: a pass inside this, without touching, is nerve
export const TOUCH_DIST = 34;       // px: closer than this is a bump, not a near miss

// ---- palette: one limited palette, cream paper + toy red + teal -----------
export const PAL = {
  cream: '#fff3d6',
  paper: '#f7e8c3',
  ink: '#2b1d12',
  brown: '#6b4a2b',
  red: '#d63a2f',
  redDark: '#a32418',
  teal: '#1f8a70',
  tealDark: '#14604e',
  gold: '#f2b705',
  amber: '#e8862e',
  sky: '#8ecae6',
  navy: '#1d3557',
};

// ---- the car roster: 6 wind-up toys, each a different silhouette ---------
// shape: 'dart' (long nose), 'beetle' (round), 'van' (boxy), 'rocket' (winged),
// 'frog' (wide), 'crab' (low + wide). skill 0..1 tunes the AI's top speed.
export const CARS = [
  { id: 'scarlet', name: 'SCARLET SPRINT', color: '#d63a2f', dark: '#8f1f14', shape: 'dart',
    top: 1.00, grip: 1.00, windDrain: 1.00, tip: 'WIND TO 85, FLOOR IT' },
  { id: 'teal', name: 'TEAL TORPEDO', color: '#1f8a70', dark: '#0f4d3d', shape: 'dart',
    top: 0.99, grip: 1.02, windDrain: 0.95, tip: 'BRAKE EARLY, HAIRPINS' },
  { id: 'gold', name: 'GOLDEN BEETLE', color: '#f2b705', dark: '#a67c00', shape: 'beetle',
    top: 0.96, grip: 1.06, windDrain: 1.05, tip: 'BUMP TO PASS' },
  { id: 'blue', name: 'BLUE ROCKET', color: '#2e6fd6', dark: '#173a75', shape: 'rocket',
    top: 1.03, grip: 0.94, windDrain: 1.10, tip: 'WIND SHORT, OFTEN' },
  { id: 'green', name: 'GREEN HOPPER', color: '#5aa843', dark: '#2f5c22', shape: 'frog',
    top: 0.95, grip: 1.00, windDrain: 0.90, tip: 'WIND ONCE PER LAP' },
  { id: 'purple', name: 'PURPLE CRAB', color: '#8a5fc0', dark: '#4d2f7d', shape: 'crab',
    top: 0.97, grip: 1.04, windDrain: 1.00, tip: 'BLOCKS THE LINE' },
];

// ---- the three tables: each a track with its own shape, grip and decor ----
export const TRACKS = [
  {
    id: 'kitchen', name: 'KITCHEN TILES', sub: 'THE CHECKERED CLASSIC',
    grip: 1.00, table: 'tiles',
    blurb: 'Warm tiles, sharp corners, a mug to dodge. The fair fight.',
    // closed loop of control points (Catmull-Rom), world coords
    pts: [[520, 470], [920, 350], [1520, 330], [2060, 430], [2260, 800],
          [2100, 1250], [1600, 1400], [1100, 1380], [700, 1250], [480, 900]],
    halfWidth: 72,
    decor: ['mug', 'spoon', 'crumbs', 'shaker', 'plate'],
    corners: [
      { at: 0.08, name: 'MUG CORNER' }, { at: 0.34, name: 'THE KINK' },
      { at: 0.58, name: 'SPOON HAIRPIN' }, { at: 0.82, name: 'CRUMB SWEEP' },
    ],
  },
  {
    id: 'workbench', name: 'WORKBENCH', sub: 'HAIRPINS AND NAILS',
    grip: 0.94, table: 'wood',
    blurb: 'Tight hairpins, oil slicks, a screwdriver for a chicane.',
    pts: [[620, 620], [1020, 420], [1520, 400], [1920, 520], [2200, 760],
          [2060, 1020], [1700, 950], [1520, 1220], [1100, 1320], [700, 1150], [520, 860]],
    halfWidth: 66,
    decor: ['driver', 'nails', 'oil', 'hammer', 'rag'],
    corners: [
      { at: 0.10, name: 'NAIL HAIRPIN' }, { at: 0.36, name: 'OIL SLICK' },
      { at: 0.62, name: 'HAMMER BEND' }, { at: 0.86, name: 'RAG CHICANE' },
    ],
  },
  {
    id: 'pond', name: 'FROZEN POND', sub: 'SLIDE OR SPIN',
    grip: 0.82, table: 'ice',
    blurb: 'Wide sweepers on black ice. Grip is a rumour here.',
    pts: [[560, 720], [920, 400], [1620, 380], [2160, 610], [2260, 1010],
          [1800, 1360], [1100, 1410], [600, 1160], [450, 900]],
    halfWidth: 78,
    decor: ['reeds', 'cone', 'snow', 'skate', 'crack'],
    corners: [
      { at: 0.07, name: 'REED SWEEP' }, { at: 0.33, name: 'BLACK ICE' },
      { at: 0.59, name: 'CONE CURVE' }, { at: 0.84, name: 'CRACK STRAIGHT' },
    ],
  },
];

// ---- counts line (top of every screen — the game's content as numbers) ----
export const COUNTS_LINE =
  '3 TABLES · 6 WIND-UP CARS · 3 LAPS · 4.2 KM · 12 CORNERS · 5 RIVALS · 1 SNAPPABLE SPRING';

// ---- grades ----------------------------------------------------------------
export function gradeFor(place, score) {
  if (place === 1 && score >= 1400) return 'S';
  if (place === 1) return 'A';
  if (place === 2) return 'A';
  if (place === 3) return 'B';
  if (place <= 5) return 'C';
  return 'D';
}
