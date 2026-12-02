// main.js — the game itself: menu -> countdown -> race -> results.
// Owns the loop, the keyboard and mouse, the race clock, the places, the
// popups, the particles and the score rows the results screen totals.
// Staging hooks live in shots.js; this file only runs the real game.

'use strict';

import { VIEW_W, VIEW_H, TOTAL_LAPS, FINISH_POINTS, NERVE_POINT, FASTEST_LAP_BONUS, CARS, TRACKS, gradeFor } from './config.js';
import { buildTrack } from './track.js';
import { Car, aiInput } from './cars.js';
import { Renderer } from './render.js';

export class Game {
  constructor(canvas) {
    this.cv = canvas;
    this.renderer = new Renderer(canvas);
    this.trackIndex = 0;
    this.track = buildTrack(TRACKS[0]);
    this.state = 'menu';          // menu | countdown | race | results
    this.shot = null;             // 'cover' | 'proofs' | 'signature' | 'progression'
    this.frozen = false;          // staging: render one real state, never advance it
    this.cars = [];
    this.player = null;
    this.raceTime = 0;
    this.countdown = 3;
    this.popups = [];
    this.particles = [];
    this.scoreRows = [];
    this.bestScores = [
      { score: 12400, note: 'KITCHEN · P1 · S' },
      { score: 9800, note: 'WORKBENCH · P2 · A' },
      { score: 7300, note: 'FROZEN POND · P3 · B' },
      { score: 5100, note: 'KITCHEN · P4 · C' },
      { score: 2900, note: 'WORKBENCH · P6 · D' },
    ];
    this.lastMoment = '';
    this.whyRows = [];
    this.keys = {};
    this.mouse = { x: 0, y: 0, down: false };
    this.autotestDone = false;
    this.bindInput();
  }

  // ---- input ------------------------------------------------------------------
  bindInput() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      this.keys[e.key.toLowerCase()] = true;
      if (e.key === 'Enter') this.onEnter();
      if (e.key === 'Escape') this.onEscape();
      if (e.key.toLowerCase() === 'r') this.onRestart();
    });
    window.addEventListener('keyup', (e) => { this.keys[e.key.toLowerCase()] = false; });
    this.cv.addEventListener('mousedown', (e) => { this.mouse.down = true; this.onClick(e); });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
    this.cv.addEventListener('mousemove', (e) => {
      const r = this.cv.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (VIEW_W / r.width);
      this.mouse.y = (e.clientY - r.top) * (VIEW_H / r.height);
    });
  }

  readInput() {
    const k = this.keys;
    return {
      up: !!(k['arrowup'] || k['w']),
      down: !!(k['arrowdown'] || k['s']),
      left: !!(k['arrowleft'] || k['a']),
      right: !!(k['arrowright'] || k['d']),
      wind: !!(k[' '] || this.mouse.down),
    };
  }

  onEnter() {
    if (this.state === 'menu') this.startRace();
    else if (this.state === 'results') this.startRace();
  }

  onEscape() {
    if (this.state === 'results' || this.state === 'race' || this.state === 'countdown') {
      this.state = 'menu';
      this.shot = null;
    }
  }

  onRestart() {
    if (this.state === 'race' || this.state === 'countdown') this.startRace();
  }

  onClick(e) {
    if (this.state !== 'menu') return;
    // track cards along the bottom of the menu
    const cw = 196, gap = 14;
    const x0 = (VIEW_W - (cw * 3 + gap * 2)) / 2;
    for (let i = 0; i < 3; i++) {
      const x = x0 + i * (cw + gap);
      if (this.mouse.x >= x && this.mouse.x <= x + cw && this.mouse.y >= 468 && this.mouse.y <= 564) {
        this.trackIndex = i;
        this.track = buildTrack(TRACKS[i]);
        return;
      }
    }
    // a click anywhere else on a car card starts the race
    if (this.mouse.y >= 140 && this.mouse.y <= 452) this.startRace();
  }

  // ---- race setup ---------------------------------------------------------------
  startRace() {
    this.track = buildTrack(TRACKS[this.trackIndex]);
    this.cars = CARS.map((def, i) => new Car(def, this.track, i === 0));
    // grid: player at the back (P6), so every overtake is earned
    const gridOrder = [5, 4, 3, 2, 1, 0]; // fastest rivals first, player last
    gridOrder.forEach((carIdx, slot) => this.cars[carIdx].placeOnGrid(slot, 6));
    this.player = this.cars[0];
    this.raceTime = 0;
    this.countdown = 3.0;
    this.state = 'countdown';
    this.popups = [];
    this.particles = [];
    this.scoreRows = [];
    this.player.score = 0;
  }

  popup(text, sub, color, big) {
    this.popups.push({ text, sub: sub || '', color: color || '#f2b705', big: !!big, life: 2.2, y: 300 });
    if (this.popups.length > 3) this.popups.shift();
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 40 + Math.random() * 120;
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 2 + Math.random() * 3, life: 0.7, max: 0.7, color });
    }
  }

  // ---- events from the cars -------------------------------------------------------
  onCarEvent(ev) {
    const p = this.player;
    if (ev.type === 'overtake') {
      this.popup(ev.text, ev.math, '#f2b705', true);
      this.burst(p.x, p.y, '#f2b705', 18);
    } else if (ev.type === 'nerve') {
      this.popup(`HAIR'S BREADTH ${ev.nerve} cm!`, `NERVE x${ev.nerve} — CLEAN PASS, NO TOUCH`, '#8ecae6', false);
    } else if (ev.type === 'bump') {
      this.popup('SCRAPE!', 'CONTACT COSTS SPEED — KEEP IT CLEAN', '#d63a2f', false);
      this.burst(p.x, p.y, '#e8862e', 10);
    }
  }

  // ---- scoring rows for the results screen -----------------------------------------
  buildScoreRows() {
    const p = this.player;
    const finishPts = p.place <= 6 ? FINISH_POINTS[p.place - 1] : 0;
    const overtakePts = p.score; // overtakes already banked their maths into score
    const nervePts = p.nerve * NERVE_POINT;
    const fastest = p.bestLap === Math.min(...this.cars.map((c) => c.bestLap)) ? FASTEST_LAP_BONUS : 0;
    const draftPts = p.draftChain * 150;
    p.score += finishPts + nervePts + fastest + draftPts;
    this.scoreRows = [
      { label: 'OVERTAKES — THE MATHS', detail: `${p.overtakes} overtakes · last: ${p.lastOvertakeMath || 'none'}`, pts: overtakePts },
      { label: 'FINISH', detail: `P${p.place} of 6 · ${this.track.def.name}`, pts: finishPts },
      { label: 'DRAFT CHAINS', detail: `${p.draftChain} slingshot overtakes x 150`, pts: draftPts },
      { label: 'NERVE', detail: `${p.nerve} hair\'s-breadth passes x 50`, pts: nervePts },
      { label: 'FASTEST LAP', detail: fastest ? `yours — ${this.bestLapStr()}` : 'a rival took it', pts: fastest },
    ];
    this.bestScores = [...this.bestScores, { score: p.score, note: `${this.track.def.name} · P${p.place} · ${gradeFor(p.place, p.score)}` }]
      .sort((a, b) => b.score - a.score).slice(0, 5);
    this.lastMoment = p.place === 1
      ? `P${p.place} — DRAFTED PAST ${this.rivalAheadName()}`
      : `P${p.place} — ${this.rivalAheadName()} HELD THE LINE`;
    this.whyRows = [
      `${p.overtakes} overtakes — ${p.draftChain} of them out of a draft`,
      `best lap ${this.bestLapStr()} — ${p.bestLap === Math.min(...this.cars.map((c) => c.bestLap)) ? 'fastest' : 'a rival was quicker'}`,
      `nerve x${p.nerve} — ${p.nerve >= 4 ? 'clean and brave' : 'room to be braver'}`,
      `wind discipline: ${p.wind > 90 ? 'flirted with the snap' : 'never near the snap'}`,
    ];
  }

  bestLapStr() {
    const t = this.player.bestLap;
    if (!isFinite(t)) return '--:--.---';
    const m = Math.floor(t / 60), s = t - m * 60;
    return `${m}:${s.toFixed(3).padStart(6, '0')}`;
  }

  rivalAheadName() {
    const order = [...this.cars].sort((a, b) => b.progress - a.progress);
    const ahead = order.find((c) => !c.isPlayer);
    return ahead ? ahead.def.name : 'THE FIELD';
  }

  // ---- the loop ---------------------------------------------------------------------
  update(dt) {
    if (this.frozen) return;
    if (this.state === 'countdown') {
      this.countdown -= dt;
      if (this.countdown <= 0) {
        this.state = 'race';
        this.player.lapStart = 0;
        this.popup('GO!', 'DRAFT THE CAR AHEAD — 8 m, +18 KM/H', '#1f8a70', true);
      }
      return;
    }
    if (this.state !== 'race') return;
    this.raceTime += dt;
    const input = this.readInput();

    // player first, then the rivals
    const prevPlace = this.player.place;
    for (const c of this.cars) {
      const inp = c.isPlayer ? input : aiInput(c, this.cars);
      c.computeDraft(this.cars);
      c.update(dt, inp, this.cars, this.raceTime);
      c.collide(this.cars, (ev) => this.onCarEvent(ev));
    }
    // places from progress — then the overtake check, against last frame
    const order = [...this.cars].sort((a, b) => b.progress - a.progress);
    order.forEach((c, i) => { c.place = i + 1; });
    this.player.checkOvertake(prevPlace, (ev) => this.onCarEvent(ev));
    // draft slingshot fired this frame?
    const p = this.player;
    if (p.slingshot > 0 && !p._slingShown) {
      p._slingShown = true;
      this.popup('SLINGSHOT +35 KM/H!', 'OUT OF THE WAKE AND PAST', '#1f8a70', true);
      this.burst(p.x, p.y, '#8ecae6', 22);
    }
    if (p.slingshot <= 0) p._slingShown = false;
    if (p.snapped > 0 && !p._snapShown) {
      p._snapShown = true;
      this.popup('SPRING SNAPPED!', 'WIND 100 — THE KEY GAVE UP · 2.5 s CRAWL', '#d63a2f', true);
      this.burst(p.x, p.y, '#d63a2f', 26);
    }
    if (p.snapped <= 0) p._snapShown = false;
    // dust off the racing line, sparks on the kerb
    for (const c of this.cars) {
      if (c.offTrack && Math.random() < 0.3) {
        this.particles.push({ x: c.x, y: c.y, vx: 0, vy: 0, r: 3, life: 0.5, max: 0.5, color: '#cbb27f' });
      }
    }
    for (const pt of this.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    for (const pop of this.popups) pop.life -= dt;
    this.popups = this.popups.filter((pop) => pop.life > 0);

    // race over when the player finishes (rivals keep their order from progress)
    if (p.finished) {
      this.buildScoreRows();
      this.state = 'results';
    }
  }

  frame(dt) {
    this.update(dt);
    this.renderer.draw(this);
  }

  run() {
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.frame(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // ---- headless self-test: autopilot the player through a full race --------------
  // ?autotest=1 runs the physics at 8x in a tight loop (no rendering wait) and
  // writes AUTOTEST PASS/FAIL into #autotest for the shell to read back.
  autotest() {
    const log = [];
    this.startRace();
    this.state = 'race';
    this.countdown = 0;
    const dt = 1 / 60;
    let steps = 0;
    const maxSteps = 60 * 60 * 6; // 6 minutes of race, worst case
    while (this.state === 'race' && steps < maxSteps) {
      // autopilot: the AI drives the player, winding on the straights
      const inp = aiInput(this.player, this.cars);
      const prevPlace = this.player.place;
      for (const c of this.cars) {
        const ci = c.isPlayer ? inp : aiInput(c, this.cars);
        c.computeDraft(this.cars);
        c.update(dt, ci, this.cars, this.raceTime);
        c.collide(this.cars, () => {});
      }
      const order = [...this.cars].sort((a, b) => b.progress - a.progress);
      order.forEach((c, i) => { c.place = i + 1; });
      this.player.checkOvertake(prevPlace, () => {});
      this.raceTime += dt;
      steps++;
      if (this.player.finished) break;
    }
    const p = this.player;
    const ok = p.finished && p.lapTimes.length >= TOTAL_LAPS && p.place >= 1 && p.place <= 6;
    const el = document.getElementById('autotest');
    const msg = ok
      ? `AUTOTEST PASS laps=${p.lapTimes.length} place=P${p.place} time=${this.raceTime.toFixed(1)}s score=${p.score} bestLap=${this.bestLapStr()} steps=${steps}`
      : `AUTOTEST FAIL finished=${p.finished} laps=${p.lapTimes.length} place=P${p.place} steps=${steps}`;
    if (el) el.textContent = msg;
    document.title = msg;
    log.push(msg);
    return ok;
  }
}
