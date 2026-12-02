// shots.js — staging hooks for the four screenshots (?shot=cover/proofs/
// signature/progression). Every shot is the real game in a real state:
// real cars on the real track with real numbers, frozen mid-action.
// Nothing here is a mock-up: the same physics, HUD and renderer as play.

'use strict';

import { TOTAL_LAPS } from './config.js';

function placeAtSample(car, sampleIdx, lateral) {
  const track = car.track;
  const n = track.count;
  const i = ((sampleIdx % n) + n) % n;
  const s = track.samples[i];
  const nx = Math.cos(s.angle + Math.PI / 2), ny = Math.sin(s.angle + Math.PI / 2);
  car.x = s[0] + nx * lateral;
  car.y = s[1] + ny * lateral;
  car.angle = s.angle;
  car.sample = i;
  // A car staged behind the leader across the start line is on the PREVIOUS
  // lap, not ahead of the field: the wrap must move the lap, or the field
  // gaps read hundreds of metres wrong (the +684 m board in V1 proofs).
  const lapShift = Math.floor(sampleIdx / n);
  car.lap += lapShift;
  car.progress = (car.lap - 1) * n + i;
  car.speed = 0;
}

function orderPlaces(game) {
  const order = [...game.cars].sort((a, b) => b.progress - a.progress);
  order.forEach((c, i) => { c.place = i + 1; });
}

// Put the field on the track at a chosen lap and spread, then freeze.
// The leader is a rival; the player sits `playerGap` samples behind them,
// so the cover can stage a real P2 draft on the finish straight.
function stageRace(game, opts) {
  game.startRace();
  game.state = 'race';
  game.countdown = 0;
  game.raceTime = opts.raceTime;
  game.player.lapStart = opts.raceTime - opts.lapTime;
  const leaderSample = opts.leaderSample;
  const leader = game.cars[1]; // TEAL TORPEDO leads; the player hunts them
  const others = game.cars.filter((c) => c !== leader && !c.isPlayer);
  const spots = [
    { car: leader, gap: 0, speed: opts.speeds[0], wind: opts.winds[0], lat: -6, yaw: -0.08 },
    { car: game.player, gap: opts.playerGap, speed: opts.speeds[1], wind: opts.winds[1], lat: 20, yaw: 0.16 },
    ...others.map((c, i) => ({
      car: c, gap: 60 + i * 45, speed: opts.speeds[2 + i] ?? 250,
      wind: opts.winds[2 + i] ?? 60, lat: (i % 2 ? -1 : 1) * 16,
    })),
  ];
  for (const s of spots) {
    const c = s.car;
    c.lap = opts.lap;
    c.lapTimes = opts.lapTimes.slice();
    c.bestLap = Math.min(...opts.lapTimes);
    c.lapStart = opts.raceTime - opts.lapTime;
    placeAtSample(c, leaderSample - s.gap, s.lat);
    // yaw stagger: the hero is already pulling out of the leader's wake,
    // so the two silhouettes read as two cars, never one blob
    if (s.yaw) c.angle += s.yaw;
    c.speed = s.speed;
    c.wind = s.wind;
  }
  const p = game.player;
  p.nerve = opts.nerve ?? 0;
  p.overtakes = opts.overtakes ?? 0;
  p.draftChain = opts.draftChain ?? 0;
  p.score = opts.score ?? 0;
  p.lastOvertakeMath = opts.math || null;
  // one honest draft computation so the cone, the gap and the bonus are real
  for (const c of game.cars) c.computeDraft(game.cars);
  p.draftTime = opts.draftTime ?? (p.drafting ? 1.2 : 0);
  if (opts.armSlingshot) { p.draftTime = 1.9; p.slingshotArmed = true; }
  orderPlaces(game);
  game.frozen = true;
}

export function applyShot(game, shot) {
  game.shot = shot;
  if (shot === 'cover') {
    // THE poster: final lap, P2, drafting the leader 8 m out on the finish
    // straight, slingshot about to fire — staged 19 samples (~44 m) BEFORE
    // the checkered band, so the line, the distance and the outcome agree,
    // with the camera looking 60 px up the straight so the line stays
    // visible below the poster band instead of hiding behind it.
    game.trackIndex = 0;
    game.camAhead = 60;
    stageRace(game, {
      lap: TOTAL_LAPS, raceTime: 96.4, lapTime: 31.2,
      lapTimes: [32.1, 31.2], leaderSample: 584,
      playerGap: 3,
      speeds: [312, 318, 290, 276, 262, 248],
      winds: [88, 84, 70, 62, 58, 44],
      nerve: 6, overtakes: 4, draftChain: 2, score: 12400,
      math: '400 x DRAFT 3 x CLEAN 2 x POS 2 = 4,800',
      draftTime: 1.9, armSlingshot: true,
    });
  } else if (shot === 'proofs') {
    // ALL-PROOFS: lap 2, mid-pack battle, every HUD element live at once.
    game.trackIndex = 0;
    stageRace(game, {
      lap: 2, raceTime: 58.7, lapTime: 26.6,
      lapTimes: [32.1], leaderSample: 300,
      playerGap: 3,
      speeds: [285, 272, 268, 250, 238, 226],
      winds: [74, 68, 71, 60, 55, 48],
      nerve: 4, overtakes: 2, draftChain: 1, score: 6800,
      math: '400 x DRAFT 3 x CLEAN 2 x POS 1 = 2,400',
      draftTime: 1.2,
    });
  } else if (shot === 'signature') {
    // SIGNATURE: the draft, isolated — mid-effect, 0.1 s from slingshot,
    // wind at 96 with the snap warning live, workbench hairpin behind.
    game.trackIndex = 1;
    stageRace(game, {
      lap: 2, raceTime: 71.3, lapTime: 29.4,
      lapTimes: [33.8], leaderSample: 420,
      playerGap: 3,
      speeds: [298, 304, 270, 255, 240, 228],
      winds: [90, 96, 66, 58, 52, 40],
      nerve: 5, overtakes: 3, draftChain: 2, score: 9400,
      math: '400 x DRAFT 3 x CLEAN 2 x POS 2 = 4,800',
      draftTime: 1.9, armSlingshot: true,
    });
  } else if (shot === 'progression') {
    // PROGRESSION: the race is won — results, consequences, the next table.
    game.trackIndex = 2;
    game.startRace();
    const p = game.player;
    p.lap = TOTAL_LAPS;
    p.lapTimes = [33.4, 32.8, 31.9];
    p.bestLap = 31.9;
    p.finishTime = 98.1;
    p.finished = true;
    p.place = 1;
    p.nerve = 7;
    p.overtakes = 5;
    p.draftChain = 3;
    p.score = 5600; // overtake points banked during the race
    p.lastOvertakeMath = '400 x DRAFT 3 x CLEAN 2 x POS 2 = 4,800';
    p.wind = 62;
    game.raceTime = 98.1;
    game.buildScoreRows();
    game.state = 'results';
    game.frozen = true;
  }
}
