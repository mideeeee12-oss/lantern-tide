// The harbor simulation: casting, reading a bite, and the fight.
// Rendering lives in render.js; this file only moves the world.
import { SPECIES, SPOTS, PHASES, GEAR, BAITS, DAY_SECONDS, PHASE_SECONDS } from './config.js';
import { makeRng, clamp, lerp } from './random.js';
import { sfx } from './audio.js';

export const W = 1280, H = 720, HUD = 54, WATER_Y = 302, PANEL_X = 952;
export const depthToY = (d) => 338 + d * 318;
export const yToDepth = (y) => clamp((y - 338) / 318, 0.03, 1);

export function createWorld(seed = 1) {
  const w = {
    rng: makeRng(seed), seed, t: 0, mode: 'title', paused: false,
    elapsed: 0, dayLeft: DAY_SECONDS, day: 1,
    spotIdx: 0, baitIdx: 0, gear: { rod: 0, line: 0, reel: 0 },
    coins: 40, caught: 0, dayValue: 0, totalKg: 0, best: null,
    casts: 0, hooked: 0, lost: 0,
    log: {}, ledger: [],
    aim: { x: 700, y: depthToY(0.45) },
    charge: 0, chargeDir: 1, holding: false, lean: 0,
    bobber: null, hook: null, castDist: 0, accuracy: 0,
    fish: [], target: null, waitStage: null, stageT: 0, nibblesLeft: 0, biteLeft: 0,
    fight: null, card: null, toast: null,
    particles: [], rings: [], bubbles: [],
    shake: 0, flash: 0, gullT: 6,
  };
  for (let i = 0; i < 15; i++) w.fish.push(spawnAmbient(w, true));
  return w;
}
export const phaseOf = (w) => PHASES[Math.min(3, Math.floor(w.elapsed / PHASE_SECONDS))];
export const spotOf = (w) => SPOTS[w.spotIdx];
export const baitOf = (w) => BAITS[w.baitIdx];

function speciesWeight(w, sp, hookDepth) {
  let weight = [0, 100, 55, 26, 11, 4.5][sp.rarity];
  if (sp.spot === spotOf(w).id) weight *= 4.2;
  if (sp.phase === phaseOf(w).id) weight *= 3.4;
  if (hookDepth !== null) weight *= Math.max(0.12, 1.25 - Math.abs(sp.depth - hookDepth) * 1.7);
  const bait = baitOf(w);
  if (sp.rarity >= 3) weight *= 1 + bait.rare * (sp.rarity - 2);
  if (sp.depth > 0.7) weight *= 1 + bait.deep * 2.2;
  if (phaseOf(w).id === 'night' && sp.pattern === 'glow') weight *= 2.4;
  return weight;
}
function pickSpecies(w, hookDepth, forShow = false) {
  let total = 0;
  // Ambient fish use flattened weights so the water shows its variety;
  // the fish that actually bites uses the true odds.
  const weights = SPECIES.map((sp) => {
    const x = forShow ? Math.sqrt(speciesWeight(w, sp, hookDepth)) : speciesWeight(w, sp, hookDepth);
    total += x; return x;
  });
  let r = w.rng.next() * total;
  for (let i = 0; i < SPECIES.length; i++) { r -= weights[i]; if (r <= 0) return SPECIES[i]; }
  return SPECIES[0];
}
function sizeRoll(w, sp) {
  const f = Math.pow(w.rng.next(), 0.8);
  return {
    frac: f,
    lenCm: Math.round(lerp(sp.len[0], sp.len[1], f)),
    kg: +(lerp(sp.kg[0], sp.kg[1], f)).toFixed(2),
    value: Math.max(2, Math.round(sp.value * (0.65 + f * 0.9))),
  };
}
function spawnAmbient(w, anywhere = false) {
  const sp = pickSpecies(w, null, true);
  const dir = w.rng.chance(0.5) ? 1 : -1;
  return {
    sp, dir, phase: w.rng.range(0, 9),
    x: anywhere ? w.rng.range(330, 930) : (dir > 0 ? 320 : 940),
    y: depthToY(clamp(sp.depth + w.rng.range(-0.13, 0.13), 0.05, 0.98)),
    len: clamp(26 + sp.len[1] * 0.42, 34, 118) * w.rng.range(0.8, 1.1),
    speed: w.rng.range(14, 34) * (sp.rarity >= 4 ? 0.7 : 1),
  };
}
export function toast(w, text, sub = '', color = '#ffe9b0') {
  w.toast = { text, sub, color, t: 0 };
}
function splash(w, x, y, n = 16, color = '#dff4ff') {
  for (let i = 0; i < n; i++) {
    w.particles.push({ x, y, vx: w.rng.range(-70, 70), vy: w.rng.range(-190, -40),
      g: 520, life: w.rng.range(0.35, 0.8), t: 0, r: w.rng.range(1.6, 3.6), color });
  }
  w.rings.push({ x, y: WATER_Y + 3, r: 6, t: 0 });
}

// ---- player actions -------------------------------------------------------
export function pressAction(w) {
  if (w.paused) return;
  if (w.mode === 'title') { w.mode = 'idle'; toast(w, 'A new day at Lantern Tide', 'Aim with the mouse · hold SPACE to charge your cast'); return; }
  if (w.mode === 'dayend') { startNextDay(w); return; }
  if (w.mode === 'caught') { w.mode = 'idle'; w.card = null; return; }
  if (w.mode === 'idle') { w.mode = 'charge'; w.charge = 0; w.chargeDir = 1; w.holding = true; return; }
  if (w.mode === 'wait') {
    if (w.waitStage === 'bite') hookFish(w);
    else if (w.waitStage === 'nibble') scareFish(w, 'Too soon!', 'That was only a nibble — wait for the plunge and the !');
    else reelInEmpty(w);
    return;
  }
  if (w.mode === 'fight') w.holding = true;
}
export function releaseAction(w) {
  if (w.mode === 'charge') castLine(w);
  w.holding = false;
}
function castLine(w) {
  const landX = lerp(385, 905, w.charge);
  const aimFrac = (w.aim.x - 385) / 520;
  w.accuracy = clamp(1 - Math.abs(w.charge - aimFrac) * 2.4, 0, 1);
  w.castDist = Math.round(lerp(9, 44, w.charge));
  w.bobber = { x: 292, y: 196, x0: 292, y0: 196, x1: landX, t: 0, landed: false, dip: 0 };
  w.hook = { x: landX, y: WATER_Y + 6, depth: yToDepth(w.aim.y) };
  w.casts++; w.mode = 'cast'; sfx.cast();
}
function beginWait(w) {
  w.mode = 'wait'; w.waitStage = 'approach';
  const hookDepth = w.hook.depth;
  const sp = pickSpecies(w, hookDepth);
  const size = sizeRoll(w, sp);
  const fromLeft = w.hook.x > 640;
  w.target = {
    sp, ...size, dir: fromLeft ? 1 : -1, phase: w.rng.range(0, 9),
    x: fromLeft ? w.hook.x - w.rng.range(230, 330) : w.hook.x + w.rng.range(230, 330),
    y: depthToY(clamp(sp.depth + w.rng.range(-0.08, 0.08), 0.05, 0.98)),
    len: clamp(30 + sp.len[1] * 0.5, 40, 150) * (0.75 + size.frac * 0.45),
    interest: 0,
  };
  w.nibblesLeft = w.rng.int(1, 3);
  w.stageT = w.rng.range(1.6, 3.2) * (1.25 - w.accuracy * 0.45) / (1 + baitOf(w).rare * 0.3);
}
function scareFish(w, text, sub) {
  toast(w, text, sub, '#ffb3a0'); sfx.escape(); w.lost++;
  if (w.target) { w.target.fleeing = true; w.fish.push(w.target); w.target = null; }
  w.bobber = null; w.hook = null; w.mode = 'idle';
}
function reelInEmpty(w) {
  toast(w, 'Reeled in', 'Nothing yet — try another depth, spot or hour', '#cfe6ef');
  if (w.target) { w.target.fleeing = true; w.fish.push(w.target); w.target = null; }
  w.bobber = null; w.hook = null; w.mode = 'idle';
}
function hookFish(w) {
  const t = w.target;
  w.hooked++; sfx.hook(); splash(w, w.bobber.x, WATER_Y, 22);
  w.fight = {
    sp: t.sp, lenCm: t.lenCm, kg: t.kg, value: t.value, frac: t.frac,
    x: t.x, y: t.y, len: t.len, dir: t.dir, phase: t.phase,
    dist: Math.max(12, w.castDist), tension: 42, stamina: 1,
    runT: w.rng.range(1.4, 2.4), running: 0, telegraph: 0, runDir: 1,
    overT: 0, slackT: 0, age: 0, reelClickT: 0,
  };
  w.target = null; w.mode = 'fight'; w.holding = false;
  toast(w, `Hooked! ${t.sp.name}`, 'Hold to reel · ease off when it runs · ← → lean against the pull', '#ffe9b0');
}
function landCatch(w) {
  const f = w.fight;
  const isNew = !w.log[f.sp.id];
  w.log[f.sp.id] = (w.log[f.sp.id] || 0) + 1;
  w.caught++; w.coins += f.value; w.dayValue += f.value; w.totalKg += f.kg;
  if (!w.best || f.value > w.best.value) w.best = { name: f.sp.name, value: f.value, lenCm: f.lenCm };
  w.ledger.unshift({ name: f.sp.name, value: f.value, lenCm: f.lenCm, kg: f.kg, rarity: f.sp.rarity });
  w.ledger = w.ledger.slice(0, 6);
  w.card = { sp: f.sp, lenCm: f.lenCm, kg: f.kg, value: f.value, isNew, t: 0, len: f.len };
  w.fight = null; w.bobber = null; w.hook = null; w.mode = 'caught';
  w.flash = 0.5; splash(w, 330, WATER_Y, 42); sfx.catch(); setTimeout(() => sfx.coin(), 420);
}
function loseFight(w, text, sub) {
  const f = w.fight;
  toast(w, text, sub, '#ffb3a0'); w.lost++;
  w.fish.push({ sp: f.sp, x: f.x, y: f.y, len: f.len, dir: f.x < 640 ? -1 : 1,
    speed: 130, phase: f.phase, fleeing: true });
  w.fight = null; w.bobber = null; w.hook = null; w.mode = 'idle'; w.holding = false;
}
export function setSpot(w, i) {
  if (w.mode !== 'idle' && w.mode !== 'title') return;
  if (i === w.spotIdx) return;
  w.spotIdx = i;
  w.fish = w.fish.slice(0, 5);
  for (let k = 0; k < 11; k++) w.fish.push(spawnAmbient(w, true));
  toast(w, SPOTS[i].name, SPOTS[i].note, '#bfe8ff');
}
export function cycleBait(w) {
  if (w.mode !== 'idle' && w.mode !== 'title') return;
  w.baitIdx = (w.baitIdx + 1) % BAITS.length;
  toast(w, `Bait: ${baitOf(w).name}`, baitOf(w).note, '#ffe9b0');
}
export function buyGear(w, id) {
  const row = GEAR.find((g) => g.id === id);
  const level = w.gear[id];
  if (level >= 3) { toast(w, `${row.name} is fully upgraded`, '', '#cfe6ef'); sfx.deny(); return; }
  const price = row.prices[level + 1];
  if (w.coins < price) { toast(w, `Need ${price} coins for ${row.name} Lv${level + 2}`, 'Sell the day’s catch by landing fish', '#ffb3a0'); sfx.deny(); return; }
  w.coins -= price; w.gear[id]++; sfx.buy();
  toast(w, `${row.name} upgraded to Lv${level + 2}!`, row.note, '#b8ffc8');
}
function startNextDay(w) {
  w.day++; w.elapsed = 0; w.dayLeft = DAY_SECONDS;
  w.caught = 0; w.dayValue = 0; w.ledger = []; w.mode = 'idle';
  toast(w, `Day ${w.day} at Lantern Tide`, 'The dex and your tackle carry over', '#ffe9b0');
}

// ---- simulation -----------------------------------------------------------
export function update(w, dt) {
  if (w.paused) return;
  w.t += dt;
  if (w.toast) { w.toast.t += dt; if (w.toast.t > 3.4) w.toast = null; }
  w.flash = Math.max(0, w.flash - dt);
  w.shake = Math.max(0, w.shake - dt * 2.2);
  w.gullT -= dt;
  if (w.gullT < 0) { w.gullT = w.rng.range(7, 16); if (phaseOf(w).id !== 'night') sfx.gull(); }

  if (!['title', 'dayend'].includes(w.mode)) {
    w.elapsed += dt; w.dayLeft = Math.max(0, DAY_SECONDS - w.elapsed);
    if (w.dayLeft <= 0 && ['idle', 'charge'].includes(w.mode)) {
      w.mode = 'dayend'; w.bobber = null; w.hook = null;
    }
  }
  // ambient fish
  for (const f of w.fish) {
    const sp = f.fleeing ? 190 : f.speed;
    f.x += f.dir * sp * dt;
    f.y += Math.sin(w.t * 1.4 + f.phase) * 6 * dt;
    if (f.x < 300) f.dir = 1;
    if (f.x > 945) f.dir = -1;
  }
  while (w.fish.length < 15) w.fish.push(spawnAmbient(w));
  if (w.rng.chance(dt * 6)) {
    w.bubbles.push({ x: w.rng.range(340, 930), y: 690, r: w.rng.range(1.5, 4), v: w.rng.range(18, 42) });
  }
  w.bubbles = w.bubbles.filter((b) => { b.y -= b.v * dt; b.x += Math.sin(w.t * 3 + b.y * 0.05) * 8 * dt; return b.y > WATER_Y + 8; });
  w.particles = w.particles.filter((p) => {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; return p.t < p.life;
  });
  w.rings = w.rings.filter((r) => { r.t += dt; r.r += 46 * dt; return r.t < 1.1; });

  if (w.mode === 'charge') {
    const speed = 0.85 - w.gear.rod * 0.09;
    w.charge += w.chargeDir * speed * dt;
    if (w.charge >= 1) { w.charge = 1; w.chargeDir = -1; }
    if (w.charge <= 0) { w.charge = 0; w.chargeDir = 1; }
  }
  if (w.mode === 'cast' && w.bobber) {
    const b = w.bobber;
    b.t += dt / 0.85;
    const t = Math.min(1, b.t);
    b.x = lerp(b.x0, b.x1, t);
    b.y = lerp(b.y0, WATER_Y, t) - Math.sin(t * Math.PI) * 130;
    if (t >= 1) { splash(w, b.x, WATER_Y, 18); sfx.splash(); b.landed = true; beginWait(w); }
  }
  if (w.mode === 'wait' && w.target && w.hook) {
    const t = w.target;
    w.hook.y = lerp(w.hook.y, depthToY(w.hook.depth), dt * 1.6);
    w.bobber.dip = Math.max(0, w.bobber.dip - dt * 3);
    const mouthX = t.x + t.dir * t.len * 0.5;
    if (w.waitStage === 'approach') {
      const wantX = w.hook.x - t.dir * t.len * 0.55;
      t.x = lerp(t.x, wantX, dt * 0.85);
      t.y = lerp(t.y, w.hook.y, dt * 0.8);
      w.stageT -= dt;
      if (w.stageT <= 0 && Math.abs(mouthX - w.hook.x) < t.len * 0.75) {
        w.waitStage = 'nibble'; w.stageT = w.rng.range(0.55, 0.95);
        w.bobber.dip = 0.45; sfx.nibble(); w.rings.push({ x: w.bobber.x, y: WATER_Y + 3, r: 4, t: 0 });
      }
    } else if (w.waitStage === 'nibble') {
      t.x += Math.sin(w.t * 9) * 14 * dt;
      w.stageT -= dt;
      if (w.stageT <= 0) {
        w.nibblesLeft--;
        if (w.nibblesLeft > 0) {
          w.waitStage = 'approach'; w.stageT = w.rng.range(0.7, 1.5);
          t.x -= t.dir * 26;
        } else {
          w.waitStage = 'bite';
          w.biteLeft = Math.max(0.55, 1.05 - t.sp.rarity * 0.08);
          w.bobber.dip = 1; sfx.bite(); splash(w, w.bobber.x, WATER_Y, 14);
          w.shake = Math.max(w.shake, 0.35);
        }
      }
    } else if (w.waitStage === 'bite') {
      w.bobber.dip = 1;
      t.y = lerp(t.y, w.hook.y + 16, dt * 4);
      w.biteLeft -= dt;
      if (w.biteLeft <= 0) scareFish(w, 'It spat the hook…', 'Press SPACE the instant it plunges — not on the nibbles');
    }
  }
  if (w.mode === 'fight' && w.fight) updateFight(w, dt);
  if (w.mode === 'caught' && w.card) {
    w.card.t += dt;
    if (w.card.t > 4.2) { w.mode = 'idle'; w.card = null; }
  }
}

function updateFight(w, dt) {
  const f = w.fight;
  f.age += dt;
  // runs: telegraphed, then the fish surges
  if (f.running > 0) {
    f.running -= dt;
  } else if (f.telegraph > 0) {
    f.telegraph -= dt;
    if (f.telegraph <= 0) { f.running = w.rng.range(0.9, 1.5); sfx.run(); splash(w, f.x, WATER_Y, 8); }
  } else {
    f.runT -= dt;
    if (f.runT <= 0) {
      f.telegraph = 0.55;
      f.runDir = w.rng.chance(0.5) ? -1 : 1;
      f.runT = w.rng.range(2.0, 3.6) / (0.7 + f.sp.strength * 0.35);
    }
  }
  const leanHelp = (w.lean !== 0 && w.lean === -f.runDir) ? 0.45 : 1;
  if (w.holding) {
    const reelPower = (4.6 + w.gear.rod * 1.1 + w.gear.reel * 0.9) * (1.25 - f.stamina * 0.45);
    f.dist -= reelPower * dt * (f.running > 0 ? 0.32 : 1);
    f.tension += (17 + f.sp.strength * 9 + (f.running > 0 ? 30 * leanHelp : 0)) * dt;
    if (f.tension > 28 && f.tension < 88) {
      f.stamina -= dt * (0.055 + w.gear.reel * 0.02) * (f.running > 0 ? 0.4 : 1);
    }
    f.reelClickT -= dt;
    if (f.reelClickT <= 0) { f.reelClickT = 0.09; sfx.reel(); }
  } else {
    f.tension -= 36 * dt;
    if (f.running > 0) f.dist += (2.2 + f.sp.strength * 1.6) * dt;
    f.stamina = Math.min(1, f.stamina + dt * 0.012);
  }
  f.tension = clamp(f.tension, 0, 108);
  f.stamina = clamp(f.stamina, 0, 1);
  // fish position follows distance from the pier
  const wantX = lerp(345, 905, clamp(f.dist / 46, 0, 1));
  f.x = lerp(f.x, wantX + (f.running > 0 ? f.runDir * 34 : Math.sin(w.t * 2.1) * 16), dt * 2.4);
  f.y = lerp(f.y, depthToY(clamp(f.sp.depth + Math.sin(w.t * 1.7) * 0.07, 0.06, 0.97)), dt * 1.8);
  f.dir = f.running > 0 ? f.runDir : (w.holding ? -1 : 1);
  if (w.bobber) { w.bobber.x = f.x - f.dir * f.len * 0.2; w.bobber.dip = 1; }
  if (w.hook) { w.hook.x = f.x + f.dir * f.len * 0.48; w.hook.y = f.y; }
  if (w.rng.chance(dt * (f.running > 0 ? 9 : 2.5))) splash(w, f.x, WATER_Y, 5);

  if (f.tension > 93) {
    f.overT += dt; w.shake = Math.max(w.shake, 0.5);
    if (f.overT > 0.45 + w.gear.line * 0.28) {
      sfx.snap(); loseFight(w, 'The line snapped!', 'Ease off during a run — a better Line holds longer'); return;
    }
  } else f.overT = Math.max(0, f.overT - dt * 2);
  if (f.tension < 7 && f.age > 2.5) {
    f.slackT += dt;
    if (f.slackT > 1.25) { loseFight(w, 'Slack line — it slipped free', 'Keep some tension on, even while it runs'); return; }
  } else f.slackT = 0;
  if (f.dist <= 3) landCatch(w);
}
