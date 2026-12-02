// cars.js — one wind-up toy car: its physics, its spring, its draft.
// The player and the five rivals share this code; the AI only differs in
// who holds the keys. Draft is computed here: a car sitting in the cone
// behind another car gets free speed, and a 2 s draft arms a slingshot.

'use strict';

import {
  WIND_MAX, WIND_RATE, WIND_DRAIN_DRIVE, WIND_DRAIN_COAST, SNAP_TIME, SNAP_SPEED,
  BASE_SPEED, WIND_SPEED, KMH, NERVE_MAX, NEAR_MISS_DIST, TOUCH_DIST,
  DRAFT_MIN_PX, DRAFT_MAX_PX, DRAFT_SWEET_PX, DRAFT_LATERAL_PX,
  DRAFT_BONUS_PX, DRAFT_OUTER_PX, DRAFT_ARM_TIME, SLINGSHOT_PX, SLINGSHOT_TIME,
  M_PER_PX, TOTAL_LAPS, OVERTAKE_BASE,
} from './config.js';
import { pointAt, nearest, indexDelta } from './track.js';

let CAR_SEQ = 0;

export class Car {
  constructor(def, track, isPlayer) {
    this.id = CAR_SEQ++;
    this.def = def;                 // roster entry: name, colour, shape, stats
    this.track = track;
    this.isPlayer = isPlayer;
    this.x = 0; this.y = 0;         // world position
    this.angle = 0;                 // heading, radians
    this.speed = 0;                 // px/s
    this.wind = 60;                 // the spring, 0..100
    this.snapped = 0;               // seconds left crawling after a snap
    this.winding = false;           // key turning this frame
    this.throttle = false;
    this.steer = 0;                 // -1 left, +1 right
    this.sample = 0;                // nearest centreline sample
    this.lap = 1;
    this.progress = 0;              // lap * count + sample: the race order
    this.finished = false;
    this.finishTime = 0;
    this.offTrack = false;
    this.offTable = false;
    // draft state
    this.drafting = false;          // inside a rival's cone right now
    this.draftGapM = 0;             // metres to the car ahead in the cone
    this.draftTime = 0;             // continuous draft seconds
    this.draftBonusPx = 0;          // free speed this frame, px/s
    this.slingshotArmed = false;    // 2 s of draft banked
    this.slingshot = 0;             // seconds of burst left
    this.draftTarget = null;        // the car whose cone we sit in
    // scoring
    this.nerve = 0;
    this.overtakes = 0;
    this.draftChain = 0;            // overtakes made straight out of a draft
    this.cleanLaps = 0;
    this.score = 0;
    this.lastOvertakeMath = null;   // "400 x DRAFT 3 x CLEAN 2 x POS 1 = 2,400"
    this.bestLap = Infinity;
    this.lapStart = 0;
    this.timedLap = false;          // first line crossing starts the clock
    this.lapTimes = [];
    this.nearSet = new Set();       // rival ids we are close to (near-miss watch)
    this.keySpin = 0;               // wind-up key angle, for the render
    this.dust = 0;                  // particle timer
    this.place = 1;
  }

  kmh() { return Math.round(this.speed * KMH); }

  topSpeed() {
    const t = this.track.def;
    let top = (BASE_SPEED + this.wind * WIND_SPEED) * this.def.top * t.grip;
    if (this.snapped > 0) top = Math.min(top, SNAP_SPEED);
    if (this.offTrack) top *= 0.5;
    return top;
  }

  placeOnGrid(slot, total) {
    // Grid slots: two columns behind the start line, player at the back.
    const row = Math.floor(slot / 2), col = slot % 2;
    const back = 26 + row * 52;
    const side = col === 0 ? -34 : 34;
    const p = pointAt(this.track, 0, -back);
    const nx = Math.cos(p.angle + Math.PI / 2), ny = Math.sin(p.angle + Math.PI / 2);
    this.x = p[0] + nx * side;
    this.y = p[1] + ny * side;
    this.angle = p.angle;
    this.sample = 0;
    this.speed = 0;
    this.progress = -back;
  }

  // ---- the draft: find a rival cone we sit in ---------------------------
  computeDraft(cars) {
    this.drafting = false;
    this.draftBonusPx = 0;
    this.draftTarget = null;
    if (this.finished) return;
    let best = null, bestGap = Infinity;
    const step = this.track.length / this.track.count; // px per progress step
    for (const o of cars) {
      if (o === this || o.finished) continue;
      // only a car ahead of us on the track can tow us (progress is in
      // sample steps, so convert the gap to px before comparing)
      const aheadPx = (o.progress - this.progress) * step;
      if (aheadPx <= DRAFT_MIN_PX * 0.4 || aheadPx > DRAFT_MAX_PX * 1.6) continue;
      const dx = o.x - this.x, dy = o.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < DRAFT_MIN_PX || dist > DRAFT_MAX_PX) continue;
      // lateral offset from the rival's line of travel
      const fx = Math.cos(o.angle), fy = Math.sin(o.angle);
      const lat = Math.abs(-dx * fy + dy * fx);
      if (lat > DRAFT_LATERAL_PX) continue;
      if (dist < bestGap) { bestGap = dist; best = o; }
    }
    if (best) {
      this.drafting = true;
      this.draftTarget = best;
      this.draftGapM = Math.max(1, Math.round(bestGap * M_PER_PX));
      const sweet = bestGap <= DRAFT_SWEET_PX;
      this.draftBonusPx = sweet ? DRAFT_BONUS_PX : DRAFT_OUTER_PX;
      this.draftTime += 1 / 60;
      if (this.draftTime >= DRAFT_ARM_TIME) this.slingshotArmed = true;
    } else {
      // left the cone: if a slingshot was armed, it fires now
      if (this.slingshotArmed && this.draftTime > 0.4) {
        this.slingshot = SLINGSHOT_TIME;
        this.lastSlingshotAt = this.raceTime || 0;
      }
      this.draftTime = 0;
      this.slingshotArmed = false;
    }
  }

  // ---- one physics step ---------------------------------------------------
  update(dt, input, cars, raceTime) {
    this.raceTime = raceTime;
    if (this.finished) { this.speed *= Math.max(0, 1 - 2 * dt); return; }

    // winding the key: throttle is cut, the spring gains, the key spins
    this.winding = !!input.wind;
    if (this.winding) {
      this.wind += WIND_RATE * dt * this.def.windDrain;
      this.keySpin += dt * 14;
      if (this.wind >= WIND_MAX) {
        this.wind = 0;
        this.snapped = SNAP_TIME;
        this.snapFlash = 1;
      }
    }
    if (this.snapped > 0) this.snapped -= dt;
    if (this.snapFlash > 0) this.snapFlash -= dt;

    // slingshot burst decays
    if (this.slingshot > 0) this.slingshot -= dt;

    this.throttle = !!input.up && !this.winding; // winding cuts the throttle
    this.steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);

    // steering: sharper at speed, weaker off the racing line
    const spdF = Math.min(1, Math.abs(this.speed) / 220);
    const grip = this.track.def.grip * this.def.grip * (this.offTrack ? 0.55 : 1);
    this.angle += this.steer * 2.6 * spdF * grip * dt * (this.speed < 0 ? -1 : 1);

    // speed toward the cap: wind sets the cap, draft and slingshot add free speed
    let cap = this.topSpeed() + this.draftBonusPx + (this.slingshot > 0 ? SLINGSHOT_PX : 0);
    const accel = this.throttle ? 260 : 0;
    if (this.throttle) {
      this.speed += accel * dt;
      this.wind = Math.max(0, this.wind - WIND_DRAIN_DRIVE * dt);
    } else if (!this.winding) {
      this.wind = Math.max(0, this.wind - WIND_DRAIN_COAST * dt);
    }
    if (input.down) this.speed -= 320 * dt; // brake / reverse
    if (this.speed > cap) this.speed = Math.max(cap, this.speed - 300 * dt);
    if (this.speed < -70) this.speed = -70;
    if (!this.throttle && !input.down) this.speed *= Math.max(0, 1 - 0.5 * dt);

    this.x += Math.cos(this.angle) * this.speed * dt;
    this.y += Math.sin(this.angle) * this.speed * dt;

    // table edge: the table ends, the car does not
    const m = 30;
    if (this.x < m || this.x > 2600 - m || this.y < m || this.y > 1700 - m) {
      this.offTable = true;
      this.x = Math.max(m, Math.min(2600 - m, this.x));
      this.y = Math.max(m, Math.min(1700 - m, this.y));
      this.speed *= 0.4;
    } else this.offTable = false;

    // where are we on the circuit? The RAW index jump tells us when the
    // start line was crossed (indexDelta is already wrapped, so it cannot).
    const prevSample = this.sample;
    const near = nearest(this.track, this.x, this.y, this.sample);
    const rawDelta = near.index - prevSample;
    this.sample = near.index;
    this.offTrack = near.dist > this.track.def.halfWidth + 6;
    this.progress += indexDelta(this.track, prevSample, near.index);

    // lap counting: the sample index wrapped past the start line
    if (rawDelta < -this.track.count / 2) {
      this.lap++;
      // the first crossing only ends the short grid-to-line run: it is not
      // a timed lap, it is where lap 1 really starts
      if (this.timedLap) {
        const lt = raceTime - this.lapStart;
        this.lapTimes.push(lt);
        if (lt < this.bestLap) this.bestLap = lt;
      }
      this.timedLap = true;
      this.lapStart = raceTime;
      // the race ends after TOTAL_LAPS timed laps, not after a fixed
      // number of line crossings (the grid run is not a lap)
      if (this.lapTimes.length >= TOTAL_LAPS) {
        this.finished = true;
        this.finishTime = raceTime;
        this.lap = TOTAL_LAPS;
      }
    }
  }

  // ---- bumps and near misses ----------------------------------------------
  collide(cars, onEvent) {
    for (const o of cars) {
      if (o === this) continue;
      const dx = o.x - this.x, dy = o.y - this.y;
      const d = Math.hypot(dx, dy);
      if (d < TOUCH_DIST && d > 0.01) {
        // push apart, trade a little speed, spark
        const push = (TOUCH_DIST - d) / 2;
        const ux = dx / d, uy = dy / d;
        this.x -= ux * push; this.y -= uy * push;
        o.x += ux * push; o.y += uy * push;
        const s = this.speed; this.speed = o.speed * 0.7; o.speed = s * 0.7;
        if (this.isPlayer) onEvent({ type: 'bump', other: o });
        this.nearSet.delete(o.id);
        o.nearSet.delete(this.id);
      } else if (d < NEAR_MISS_DIST) {
        this.nearSet.add(o.id);
      } else if (this.nearSet.has(o.id) && d > NEAR_MISS_DIST + 26) {
        // we passed within a whisker and survived: nerve +1
        this.nearSet.delete(o.id);
        if (this.isPlayer && this.nerve < NERVE_MAX) {
          this.nerve++;
          onEvent({ type: 'nerve', nerve: this.nerve });
        }
      }
    }
  }

  // ---- overtakes pay as maths ----------------------------------------------
  checkOvertake(prevPlace, onEvent) {
    if (this.place < prevPlace && !this.finished) {
      this.overtakes++;
      const draftMult = this.drafting || this.slingshot > 0 ? 3 : 1;
      if (draftMult === 3) this.draftChain++;
      const cleanMult = this.nerve >= 4 ? 2 : 1;
      const posMult = Math.max(1, 7 - this.place);
      const pts = OVERTAKE_BASE * draftMult * cleanMult * posMult;
      this.score += pts;
      this.lastOvertakeMath =
        `${OVERTAKE_BASE} x DRAFT ${draftMult} x CLEAN ${cleanMult} x POS ${posMult} = ${pts.toLocaleString('en-US')}`;
      onEvent({
        type: 'overtake', pts, math: this.lastOvertakeMath,
        text: `OVERTAKE +${pts.toLocaleString('en-US')}`,
      });
    }
  }
}

// ---- the AI: steer at a point ahead, wind on the straights ------------------
export function aiInput(car, cars) {
  const look = 70 + Math.abs(car.speed) * 0.35;
  const target = pointAt(car.track, car.sample, look);
  const want = Math.atan2(target[1] - car.y, target[0] - car.x);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const input = { up: true, down: false, left: diff < -0.06, right: diff > 0.06, wind: false };
  // wind when the spring is low and the road ahead is straight
  const ahead2 = pointAt(car.track, car.sample, look * 2);
  const bend = Math.abs(((Math.atan2(ahead2[1] - car.y, ahead2[0] - car.x) - want + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  const skill = car.def.top;
  if (car.wind < 38 && bend < 0.35) input.wind = true;
  if (car.wind > 88) input.wind = false;
  // a slower rival ahead on the same line: lift, don't ram
  if (Math.abs(diff) > 0.9 && car.speed > 200) input.up = false;
  // rubber band: keep the field close for a whole race
  car._band = car._band || 0;
  return input;
}
