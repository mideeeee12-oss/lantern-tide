// All drawing: the harbor scene (sky, pier, underwater), the side
// panel (spots, tackle shop, catch log, ledger) and every prompt.
import { SPECIES, SPOTS, GEAR, BAITS } from './config.js';
import { W, H, HUD, WATER_Y, PANEL_X, phaseOf, spotOf, baitOf, depthToY } from './world.js';
import { drawFish, rarityStars } from './fishart.js';
import { clamp, lerp, TAU } from './random.js';
import { isMuted } from './audio.js';

export const LAYOUT = {
  spotRows: SPOTS.map((_, i) => ({ x: PANEL_X + 14, y: 84 + i * 35, w: 300, h: 30 })),
  baitRow: { x: PANEL_X + 14, y: 249, w: 300, h: 34 },
  gearRows: GEAR.map((_, i) => ({ x: PANEL_X + 14, y: 288 + i * 37, w: 300, h: 32 })),
};
const CREAM = '#fff3d8', DIM = '#b8c9d9', GOLD = '#ffc95e', INK = '#10233a';

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function text(c, s, x, y, size = 16, color = CREAM, align = 'left', weight = 700) {
  c.fillStyle = color;
  c.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(s, x, y);
}
function panelBox(c, x, y, w, h, fill = 'rgba(13,30,52,0.88)') {
  rr(c, x, y, w, h, 12); c.fillStyle = fill; c.fill();
  c.strokeStyle = 'rgba(255,220,160,0.28)'; c.lineWidth = 1.5; c.stroke();
}

export function render(c, w) {
  const phase = phaseOf(w);
  c.save();
  if (w.shake > 0) c.translate((Math.random() - 0.5) * w.shake * 7, (Math.random() - 0.5) * w.shake * 5);
  drawSky(c, w, phase);
  drawWater(c, w, phase);
  drawUnderwater(c, w, phase);
  drawHarbor(c, w, phase);
  drawLineAndBobber(c, w);
  drawAngler(c, w);
  drawParticles(c, w);
  c.restore();
  drawHud(c, w, phase);
  drawSidePanel(c, w);
  drawPrompts(c, w);
  if (w.flash > 0) { c.fillStyle = `rgba(255,240,200,${w.flash * 0.35})`; c.fillRect(0, 0, PANEL_X, H); }
}

function drawSky(c, w, phase) {
  const g = c.createLinearGradient(0, HUD, 0, WATER_Y);
  g.addColorStop(0, phase.sky[0]); g.addColorStop(0.62, phase.sky[1]); g.addColorStop(1, phase.sky[2]);
  c.fillStyle = g; c.fillRect(0, HUD, PANEL_X, WATER_Y - HUD);
  // stars at night / dusk
  if (phase.dark > 0.3) {
    c.fillStyle = 'rgba(255,255,240,0.85)';
    for (let i = 0; i < 70; i++) {
      const x = (i * 137.5) % PANEL_X, y = HUD + 8 + ((i * 61.3) % 130);
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(w.t * 1.6 + i));
      c.globalAlpha = tw * phase.dark;
      c.fillRect(x, y, 2, 2);
    }
    c.globalAlpha = 1;
  }
  // sun or moon
  const sx = phase.sun[0] * PANEL_X, sy = HUD + phase.sun[1] * (WATER_Y - HUD);
  const glow = c.createRadialGradient(sx, sy, 4, sx, sy, 120);
  glow.addColorStop(0, phase.id === 'night' ? 'rgba(240,240,210,0.5)' : 'rgba(255,190,110,0.75)');
  glow.addColorStop(1, 'rgba(255,190,110,0)');
  c.fillStyle = glow; c.fillRect(sx - 130, sy - 130, 260, 260);
  c.fillStyle = phase.sunColor;
  c.beginPath(); c.arc(sx, sy, phase.id === 'night' ? 21 : 27, 0, TAU); c.fill();
  if (phase.id === 'night') {
    c.fillStyle = phase.sky[1];
    c.beginPath(); c.arc(sx + 11, sy - 6, 18, 0, TAU); c.fill();
  }
  // clouds
  c.fillStyle = phase.id === 'night' ? 'rgba(40,58,96,0.75)' : 'rgba(255,244,230,0.8)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 211 + w.t * (4 + i)) % (PANEL_X + 220)) - 110;
    const cy = HUD + 30 + (i % 3) * 38;
    for (const [dx, dy, r] of [[0, 0, 26], [30, 5, 20], [-30, 6, 18], [8, -11, 19]]) {
      c.beginPath(); c.ellipse(cx + dx, cy + dy, r * 1.5, r * 0.55, 0, 0, TAU); c.fill();
    }
  }
  // birds
  if (phase.id !== 'night') {
    c.strokeStyle = 'rgba(30,45,70,0.75)'; c.lineWidth = 2; c.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const bx = ((i * 173 + w.t * 17) % (PANEL_X + 80)) - 40;
      const by = HUD + 42 + (i % 3) * 26 + Math.sin(w.t * 2 + i * 2) * 4;
      const flap = Math.sin(w.t * 7 + i * 1.7) * 5;
      c.beginPath();
      c.moveTo(bx - 9, by - flap); c.quadraticCurveTo(bx - 3, by + 2, bx, by);
      c.quadraticCurveTo(bx + 3, by + 2, bx + 9, by - flap);
      c.stroke();
    }
  }
  // far mountains + headland
  c.fillStyle = phase.id === 'night' ? '#16263f' : '#4a6484';
  c.beginPath(); c.moveTo(0, WATER_Y);
  const peaks = [[0, 238], [130, 178], [250, 226], [390, 160], [520, 220], [660, 182], [800, 228], [952, 196], [952, WATER_Y]];
  for (const [x, y] of peaks) c.lineTo(x, y);
  c.closePath(); c.fill();
  c.fillStyle = phase.id === 'night' ? '#0f1e33' : '#37536e';
  c.beginPath(); c.moveTo(560, WATER_Y);
  for (const [x, y] of [[560, 262], [700, 222], [830, 254], [952, 232], [952, WATER_Y]]) c.lineTo(x, y);
  c.closePath(); c.fill();
}

function drawWater(c, w, phase) {
  const g = c.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, phase.water[0]); g.addColorStop(0.35, phase.water[1]); g.addColorStop(1, '#0a2438');
  c.fillStyle = g; c.fillRect(0, WATER_Y, PANEL_X, H - WATER_Y);
  // sun glitter path
  const sx = phase.sun[0] * PANEL_X;
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 6 + i * 8.5;
    const spread = 14 + i * 2.6;
    const x = sx + Math.sin(i * 12.9 + w.t * 2.2) * spread;
    c.fillStyle = phase.id === 'night' ? 'rgba(230,238,255,0.20)' : 'rgba(255,205,130,0.28)';
    c.fillRect(x - 12 - i * 0.4, y, 24 + i * 0.8, 2.4);
  }
  // surface wavelets
  c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 2;
  c.beginPath();
  for (let x = 0; x <= PANEL_X; x += 8) {
    const y = WATER_Y + Math.sin(x * 0.045 + w.t * 2.6) * 2.4;
    if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();
  for (let i = 0; i < 26; i++) {
    const x = (i * 89.7 + w.t * 13) % PANEL_X;
    const y = WATER_Y + 14 + ((i * 47.3) % 90);
    c.strokeStyle = 'rgba(255,255,255,0.16)';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 22 + (i % 4) * 7, y); c.stroke();
  }
  // light rays underwater
  if (phase.dark < 0.7) {
    c.fillStyle = 'rgba(255,236,190,0.07)';
    for (let i = 0; i < 5; i++) {
      const x = 380 + i * 130 + Math.sin(w.t * 0.5 + i) * 14;
      c.beginPath();
      c.moveTo(x, WATER_Y); c.lineTo(x + 44, WATER_Y);
      c.lineTo(x + 118, H); c.lineTo(x + 30, H);
      c.closePath(); c.fill();
    }
  }
}

function drawUnderwater(c, w, phase) {
  // sandy floor, rocks, weeds, coral, a sunken crate and anchor
  c.fillStyle = '#8a7a55';
  c.beginPath(); c.moveTo(0, H);
  for (let x = 0; x <= PANEL_X; x += 40) c.lineTo(x, 688 + Math.sin(x * 0.02) * 7);
  c.lineTo(PANEL_X, H); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,240,200,0.25)';
  for (let i = 0; i < 40; i++) c.fillRect((i * 67.3) % PANEL_X, 692 + ((i * 29) % 22), 7, 2);
  const rock = (x, y, s, col) => {
    c.fillStyle = col; c.beginPath();
    c.moveTo(x - s, y); c.quadraticCurveTo(x - s * 0.5, y - s * 0.85, x, y - s * 0.9);
    c.quadraticCurveTo(x + s * 0.7, y - s * 0.7, x + s, y); c.closePath(); c.fill();
  };
  rock(390, 700, 62, '#4a5a66'); rock(640, 706, 84, '#42525e'); rock(880, 700, 58, '#4a5a66');
  rock(520, 708, 44, '#54646e'); rock(150, 704, 70, '#42525e');
  // weeds
  for (let i = 0; i < 34; i++) {
    const x = 320 + ((i * 53.7) % 610);
    const hgt = 42 + ((i * 37) % 66);
    const sway = Math.sin(w.t * 1.5 + i * 1.3) * 9;
    c.strokeStyle = i % 3 ? 'rgba(46,140,96,0.85)' : 'rgba(70,170,110,0.85)';
    c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, 700);
    c.quadraticCurveTo(x + sway * 0.4, 700 - hgt * 0.6, x + sway, 700 - hgt);
    c.stroke();
  }
  // coral fans + starfish
  for (const [x, col] of [[455, '#e87a8a'], [735, '#f2a65a'], [905, '#c86ab8']]) {
    c.strokeStyle = col; c.lineWidth = 4;
    for (let a = -2; a <= 2; a++) {
      c.beginPath(); c.moveTo(x, 698);
      c.quadraticCurveTo(x + a * 9, 672, x + a * 17, 656 - Math.abs(a) * -4);
      c.stroke();
    }
  }
  c.fillStyle = '#f2a65a';
  for (const x of [500, 800]) {
    c.save(); c.translate(x, 702); c.rotate(x);
    for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); c.beginPath(); c.ellipse(0, -8, 3.4, 8, 0, 0, TAU); c.fill(); }
    c.restore();
  }
  // depth zones: where you drop the hook decides who visits
  c.setLineDash([3, 7]); c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 1.2;
  for (const [d, label] of [[0.34, 'shallow'], [0.66, 'mid-water'], [0.94, 'the deep']]) {
    const y = depthToY(d);
    c.beginPath(); c.moveTo(326, y); c.lineTo(PANEL_X - 6, y); c.stroke();
    text(c, label, PANEL_X - 10, y - 11, 11.5, 'rgba(220,240,255,0.55)', 'right', 600);
  }
  c.setLineDash([]);
  // bubbles
  c.strokeStyle = 'rgba(220,245,255,0.55)'; c.lineWidth = 1.4;
  for (const b of w.bubbles) { c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.stroke(); }
  // ambient fish (dimmer with depth and darkness)
  const sorted = [...w.fish].sort((a, b) => a.len - b.len);
  for (const f of sorted) {
    const depthDim = clamp(1 - (f.y - WATER_Y) / 620, 0.55, 1);
    drawFish(c, f.sp, f.x, f.y, f.len, f.dir, w.t, { phase: f.phase, alpha: depthDim });
  }
  // the fish on your line / at your hook, drawn last and bright
  if (w.target) {
    const t = w.target;
    drawFish(c, t.sp, t.x, t.y, t.len, t.dir, w.t, { phase: t.phase, wag: 0.22, wagSpeed: 8 });
  }
  if (w.fight) {
    const f = w.fight;
    const shake = f.telegraph > 0 ? Math.sin(w.t * 46) * 3 : 0;
    drawFish(c, f.sp, f.x + shake, f.y, f.len, f.dir, w.t,
      { phase: f.phase, wag: 0.3, wagSpeed: f.running > 0 ? 15 : 9,
        tilt: f.dir * clamp((f.tension - 45) / 220, -0.14, 0.3) });
    if (f.telegraph > 0) {
      text(c, '!', f.x, f.y - f.len * 0.42, 40, '#ffd23e', 'center', 900);
    }
  }
  if (phase.dark > 0) { c.fillStyle = `rgba(6,14,34,${phase.dark * 0.16})`; c.fillRect(0, WATER_Y, PANEL_X, H - WATER_Y); }
}

function drawHarbor(c, w, phase) {
  const lit = phase.dark > 0.15;
  // harbor houses on the far shore (right)
  const houses = [[618, 252, 52, 50, '#7a5a6e'], [676, 240, 58, 62, '#5e6e8a'], [740, 256, 48, 46, '#8a6a52'],
                  [794, 244, 56, 58, '#6e5a7a'], [856, 258, 46, 44, '#5a7a72']];
  for (const [x, y, hw, hh, col] of houses) {
    c.fillStyle = phase.id === 'night' ? '#22314a' : col;
    c.fillRect(x, y, hw, hh);
    c.fillStyle = phase.id === 'night' ? '#18263c' : '#4a3a44';
    c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x + hw / 2, y - 20); c.lineTo(x + hw + 4, y); c.closePath(); c.fill();
    for (let r = 0; r < 2; r++) for (let colI = 0; colI < 2; colI++) {
      c.fillStyle = lit ? '#ffd98a' : 'rgba(230,244,255,0.8)';
      c.fillRect(x + 9 + colI * (hw - 24), y + 10 + r * 22, 11, 13);
    }
  }
  // lighthouse on the headland
  const lx = 548, ly = 302;
  c.fillStyle = '#e8e2d4';
  c.beginPath(); c.moveTo(lx - 15, ly); c.lineTo(lx - 10, ly - 108); c.lineTo(lx + 10, ly - 108); c.lineTo(lx + 15, ly); c.closePath(); c.fill();
  c.fillStyle = '#c84a4a';
  c.fillRect(lx - 13, ly - 82, 26, 17); c.fillRect(lx - 14.5, ly - 44, 29, 17);
  c.fillStyle = '#33475c'; c.fillRect(lx - 12, ly - 126, 24, 18);
  c.fillStyle = lit ? '#ffe9a0' : '#cfe0ea'; c.fillRect(lx - 7, ly - 122, 14, 11);
  c.beginPath(); c.moveTo(lx - 15, ly - 126); c.lineTo(lx, ly - 142); c.lineTo(lx + 15, ly - 126); c.closePath();
  c.fillStyle = '#8a3a3a'; c.fill();
  if (lit) {
    const ang = Math.sin(w.t * 0.45) * 0.5 - 0.12;
    const grad = c.createLinearGradient(lx, ly - 116, lx + Math.cos(ang) * 430, ly - 116 + Math.sin(ang) * 430);
    grad.addColorStop(0, 'rgba(255,233,160,0.4)'); grad.addColorStop(1, 'rgba(255,233,160,0)');
    c.fillStyle = grad;
    c.beginPath(); c.moveTo(lx, ly - 116);
    c.lineTo(lx + Math.cos(ang - 0.09) * 440, ly - 116 + Math.sin(ang - 0.09) * 440);
    c.lineTo(lx + Math.cos(ang + 0.09) * 440, ly - 116 + Math.sin(ang + 0.09) * 440);
    c.closePath(); c.fill();
  }
  // little boat bobbing
  const bx = 452, by = WATER_Y + Math.sin(w.t * 1.6) * 3;
  c.fillStyle = '#8a5a3e';
  c.beginPath(); c.moveTo(bx - 44, by - 4); c.lineTo(bx + 44, by - 4); c.lineTo(bx + 30, by + 15); c.lineTo(bx - 30, by + 15); c.closePath(); c.fill();
  c.fillStyle = '#6e452c'; c.fillRect(bx - 44, by - 10, 88, 7);
  c.strokeStyle = '#5a4030'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(bx, by - 8); c.lineTo(bx, by - 58); c.stroke();
  c.fillStyle = phase.id === 'night' ? '#c9d4e4' : '#fff6e6';
  c.beginPath(); c.moveTo(bx + 3, by - 56); c.lineTo(bx + 34, by - 12); c.lineTo(bx + 3, by - 12); c.closePath(); c.fill();
  if (lit) { c.fillStyle = '#ffd98a'; c.beginPath(); c.arc(bx - 34, by - 18, 4.5, 0, TAU); c.fill(); }
  // reeds at the cove edge
  if (spotOf(w).id === 'cove') {
    c.strokeStyle = '#3e7d52'; c.lineWidth = 4; c.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const x = 316 + i * 9, sway = Math.sin(w.t * 1.8 + i) * 5;
      c.beginPath(); c.moveTo(x, WATER_Y + 8);
      c.quadraticCurveTo(x + sway * 0.4, WATER_Y - 34, x + sway, WATER_Y - 58 - (i % 4) * 9);
      c.stroke();
    }
  }
  // pier: deck, posts, lanterns, crates, bucket
  c.fillStyle = '#6e4f33'; c.fillRect(0, WATER_Y - 8, 318, 13);
  c.fillStyle = '#86633f';
  for (let x = 4; x < 314; x += 26) c.fillRect(x, WATER_Y - 8, 21, 4);
  c.fillStyle = '#543c26';
  for (const x of [26, 108, 190, 272]) c.fillRect(x, WATER_Y + 4, 13, 118);
  c.fillStyle = 'rgba(0,0,0,0.18)';
  for (const x of [26, 108, 190, 272]) c.fillRect(x, WATER_Y + 4, 13, 26);
  for (const x of [52, 300]) {
    c.strokeStyle = '#3c2c1c'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(x, WATER_Y - 6); c.lineTo(x, WATER_Y - 74); c.stroke();
    if (lit) {
      const g = c.createRadialGradient(x, WATER_Y - 84, 2, x, WATER_Y - 84, 52);
      g.addColorStop(0, 'rgba(255,205,110,0.75)'); g.addColorStop(1, 'rgba(255,205,110,0)');
      c.fillStyle = g; c.fillRect(x - 54, WATER_Y - 138, 108, 108);
    }
    rr(c, x - 8, WATER_Y - 94, 16, 20, 4);
    c.fillStyle = lit ? '#ffd98a' : '#9fb6c4'; c.fill();
    c.strokeStyle = '#3c2c1c'; c.lineWidth = 2; c.stroke();
  }
  // crates + bucket + coiled rope
  c.fillStyle = '#96703f'; c.fillRect(96, WATER_Y - 38, 34, 30); c.fillRect(104, WATER_Y - 62, 28, 24);
  c.strokeStyle = '#6e4f26'; c.lineWidth = 2.5;
  c.strokeRect(96, WATER_Y - 38, 34, 30); c.strokeRect(104, WATER_Y - 62, 28, 24);
  c.beginPath(); c.moveTo(96, WATER_Y - 38); c.lineTo(130, WATER_Y - 8); c.stroke();
  c.fillStyle = '#4a7d9e';
  c.beginPath(); c.moveTo(196, WATER_Y - 30); c.lineTo(226, WATER_Y - 30); c.lineTo(221, WATER_Y - 8); c.lineTo(201, WATER_Y - 8); c.closePath(); c.fill();
  drawFish(c, SPECIES[0], 211, WATER_Y - 33, 30, 1, w.t, { wag: 0.3, wagSpeed: 10 });
  c.strokeStyle = '#c9b088'; c.lineWidth = 4;
  c.beginPath(); c.ellipse(160, WATER_Y - 11, 17, 5.5, 0, 0, TAU); c.stroke();
  c.beginPath(); c.ellipse(160, WATER_Y - 14, 12, 4, 0, 0, TAU); c.stroke();
}

function rodTip(w) {
  if (w.mode === 'charge') return { x: 318 - w.charge * 46, y: 196 - w.charge * 34 };
  if (w.mode === 'fight' && w.fight) {
    const bend = clamp(w.fight.tension / 100, 0, 1);
    return { x: 336 + bend * 34, y: 200 + bend * 44 };
  }
  if (w.mode === 'cast') return { x: 344, y: 188 };
  return { x: 332, y: 198 + Math.sin(w.t * 1.8) * 2.5 };
}
function drawAngler(c, w) {
  const x = 252, feet = WATER_Y - 8;
  const lean = w.mode === 'fight' ? clamp(w.lean * 6 - 4, -9, 9) : 0;
  c.save(); c.translate(x + lean, feet);
  // legs + boots
  c.strokeStyle = '#3c4a5e'; c.lineWidth = 11; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-3, -46); c.lineTo(-9, -4); c.stroke();
  c.beginPath(); c.moveTo(5, -46); c.lineTo(14, -4); c.stroke();
  c.fillStyle = '#5a3a26';
  c.fillRect(-19, -7, 17, 7); c.fillRect(7, -7, 18, 7);
  // coat
  const coat = c.createLinearGradient(0, -104, 0, -40);
  coat.addColorStop(0, '#e8a83e'); coat.addColorStop(1, '#d17f2a');
  c.fillStyle = coat;
  c.beginPath();
  c.moveTo(-15, -44); c.quadraticCurveTo(-19, -92, -10, -102);
  c.lineTo(13, -102); c.quadraticCurveTo(20, -88, 16, -44);
  c.closePath(); c.fill();
  c.fillStyle = '#b8661f'; c.fillRect(-16, -56, 33, 6);
  // head + hat + scarf
  c.fillStyle = '#f2c49a';
  c.beginPath(); c.arc(2, -116, 14, 0, TAU); c.fill();
  c.fillStyle = '#7a4a2e';
  c.beginPath(); c.arc(2, -121, 14.5, Math.PI * 0.95, Math.PI * 2.05); c.fill();
  c.fillStyle = '#c84a5e';
  rr(c, -11, -106, 27, 9, 4); c.fill();
  c.fillRect(8, -100, 8, 20 + Math.sin(w.t * 3) * 2);
  c.fillStyle = '#2e6d8e';
  c.beginPath(); c.ellipse(2, -128, 21, 5.5, -0.06, 0, TAU); c.fill();
  rr(c, -11, -142, 26, 15, 6); c.fill();
  c.fillStyle = '#ffd98a'; c.fillRect(-11, -131, 26, 4);
  c.fillStyle = '#26303c';
  c.beginPath(); c.arc(10, -116, 2.1, 0, TAU); c.fill();
  c.strokeStyle = '#a8643c'; c.lineWidth = 2;
  c.beginPath(); c.arc(9, -109, 4.5, 0.3, 1.9); c.stroke();
  // arms to the rod grip
  c.strokeStyle = '#d98a30'; c.lineWidth = 10;
  c.beginPath(); c.moveTo(8, -94); c.quadraticCurveTo(30, -88, 44, -76); c.stroke();
  c.beginPath(); c.moveTo(4, -88); c.quadraticCurveTo(24, -78, 34, -68); c.stroke();
  c.fillStyle = '#f2c49a';
  c.beginPath(); c.arc(45, -75, 5.5, 0, TAU); c.fill();
  c.beginPath(); c.arc(35, -67, 5.5, 0, TAU); c.fill();
  c.restore();
  // rod, bent by charge / tension
  const tip = rodTip(w);
  const grip = { x: x + lean + 38, y: feet - 70 };
  c.strokeStyle = '#4a3220'; c.lineWidth = 4.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(grip.x - 16, grip.y + 9);
  c.quadraticCurveTo((grip.x + tip.x) / 2, (grip.y + tip.y) / 2 - 14, tip.x, tip.y);
  c.stroke();
  c.strokeStyle = '#c9a86a'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(grip.x, grip.y);
  c.quadraticCurveTo((grip.x + tip.x) / 2, (grip.y + tip.y) / 2 - 14, tip.x, tip.y);
  c.stroke();
  // reel
  c.fillStyle = '#8a97a5'; c.beginPath(); c.arc(grip.x + 4, grip.y + 11, 7, 0, TAU); c.fill();
  c.fillStyle = '#4a5866'; c.beginPath(); c.arc(grip.x + 4, grip.y + 11, 3.4, 0, TAU); c.fill();
}

function drawLineAndBobber(c, w) {
  const tip = rodTip(w);
  // aim marker while choosing a cast
  if (w.mode === 'idle' || w.mode === 'charge' || w.mode === 'title') {
    const { x, y } = w.aim;
    const pulse = 1 + Math.sin(w.t * 4) * 0.12;
    c.strokeStyle = 'rgba(255,233,176,0.95)'; c.lineWidth = 2.5;
    c.setLineDash([6, 5]);
    c.beginPath(); c.arc(x, WATER_Y + 4, 20 * pulse, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(x, WATER_Y + 8); c.lineTo(x, y); c.stroke();
    c.setLineDash([]);
    c.beginPath(); c.arc(x, y, 11 * pulse, 0, TAU); c.stroke();
    c.fillStyle = '#ffe9b0';
    c.beginPath(); c.arc(x, y, 3.5, 0, TAU); c.fill();
    const dist = Math.round(9 + ((x - 385) / 520) * 35);
    const depthM = (1 + ((y - 338) / 318) * 11).toFixed(0);
    panelBox(c, x - 62, y - 52, 124, 30, 'rgba(13,30,52,0.82)');
    text(c, `${dist} m · ${depthM} m deep`, x, y - 37, 15, CREAM, 'center');
  }
  const lineTo = (tx, ty, sag, color = 'rgba(240,248,255,0.9)') => {
    c.strokeStyle = color; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(tip.x, tip.y);
    c.quadraticCurveTo((tip.x + tx) / 2, Math.max(tip.y, ty) + sag, tx, ty);
    c.stroke();
  };
  if (w.mode === 'cast' && w.bobber) lineTo(w.bobber.x, w.bobber.y, 26);
  if ((w.mode === 'wait' || w.mode === 'fight') && w.bobber && w.hook) {
    const danger = w.mode === 'fight' && w.fight.tension > 80;
    lineTo(w.bobber.x, WATER_Y + w.bobber.dip * 12, w.mode === 'fight' ? 2 : 16,
      danger ? 'rgba(255,120,110,0.95)' : 'rgba(240,248,255,0.92)');
    // line from bobber down to the hook / fish mouth
    c.strokeStyle = 'rgba(240,248,255,0.75)'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(w.bobber.x, WATER_Y + 6);
    c.quadraticCurveTo(w.bobber.x + 8, (WATER_Y + w.hook.y) / 2, w.hook.x, w.hook.y);
    c.stroke();
    // hook + bait
    if (w.mode === 'wait') {
      const glow = baitOf(w).id === 'glow';
      if (glow) {
        const g = c.createRadialGradient(w.hook.x, w.hook.y, 1, w.hook.x, w.hook.y, 30);
        g.addColorStop(0, 'rgba(150,255,220,0.8)'); g.addColorStop(1, 'rgba(150,255,220,0)');
        c.fillStyle = g; c.fillRect(w.hook.x - 32, w.hook.y - 32, 64, 64);
      }
      c.fillStyle = baitOf(w).id === 'shrimp' ? '#ff9a8a' : glow ? '#a8ffd8' : '#c98a6a';
      c.beginPath(); c.ellipse(w.hook.x, w.hook.y, 8, 5.5, 0.5, 0, TAU); c.fill();
      c.strokeStyle = '#dfe9f2'; c.lineWidth = 2.2;
      c.beginPath(); c.arc(w.hook.x + 3, w.hook.y + 6, 6, Math.PI * 0.2, Math.PI * 1.45); c.stroke();
    }
  }
  // bobber
  if (w.bobber && w.mode !== 'idle') {
    const b = w.bobber;
    const by = w.mode === 'cast' ? b.y : WATER_Y + Math.sin(w.t * 3.2) * 2.4 + (b.dip || 0) * 13;
    c.save(); c.translate(b.x, by); c.rotate(Math.sin(w.t * 2.6) * 0.16 + (b.dip || 0) * 0.5);
    c.fillStyle = '#e84a4a';
    c.beginPath(); c.arc(0, 0, 9, Math.PI, TAU); c.fill();
    c.fillStyle = '#fff6e6';
    c.beginPath(); c.arc(0, 0, 9, 0, Math.PI); c.fill();
    c.strokeStyle = '#7a2e2e'; c.lineWidth = 1.6;
    c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.stroke();
    c.strokeStyle = '#33475c'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(0, -9); c.lineTo(0, -19); c.stroke();
    c.fillStyle = '#ffd23e'; c.beginPath(); c.arc(0, -20, 3.4, 0, TAU); c.fill();
    c.restore();
  }
  // rings
  for (const r of w.rings) {
    c.strokeStyle = `rgba(255,255,255,${0.55 * (1 - r.t / 1.1)})`; c.lineWidth = 2;
    c.beginPath(); c.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, TAU); c.stroke();
  }
}
function drawParticles(c, w) {
  for (const p of w.particles) {
    c.globalAlpha = 1 - p.t / p.life;
    c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
}

function drawHud(c, w, phase) {
  const g = c.createLinearGradient(0, 0, 0, HUD);
  g.addColorStop(0, '#16283f'); g.addColorStop(1, '#0e1e33');
  c.fillStyle = g; c.fillRect(0, 0, W, HUD);
  c.fillStyle = 'rgba(255,201,94,0.55)'; c.fillRect(0, HUD - 2, W, 2);
  text(c, '🏮 LANTERN TIDE', 18, HUD / 2, 21, GOLD, 'left', 900);
  text(c, `Day ${w.day} · ${phase.icon} ${phase.name}`, 252, HUD / 2, 17, CREAM);
  // day progress: dawn -> night
  const bx = 408, bw = 210;
  rr(c, bx, HUD / 2 - 7, bw, 14, 7); c.fillStyle = '#243a56'; c.fill();
  const grad = c.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, '#ffb37a'); grad.addColorStop(0.35, '#a8dcf0');
  grad.addColorStop(0.68, '#ff9a7a'); grad.addColorStop(1, '#33507a');
  rr(c, bx, HUD / 2 - 7, bw * clamp(w.elapsed / 240, 0, 1), 14, 7); c.fillStyle = grad; c.fill();
  text(c, `${Math.ceil(w.dayLeft)}s of daylight`, bx + bw + 12, HUD / 2, 14.5, DIM);
  const stats = [
    ['🪙', `${w.coins}`, 'coins'],
    ['🐟', `${w.caught}`, 'caught'],
    ['💰', `${w.dayValue}`, 'day value'],
    ['📏', w.best ? `${w.best.lenCm}cm` : '—', 'best'],
  ];
  let x = 806;
  for (const [icon, val, label] of stats) {
    text(c, icon, x, HUD / 2, 18, CREAM);
    text(c, val, x + 26, HUD / 2 - 7, 17, CREAM);
    text(c, label, x + 26, HUD / 2 + 11, 11, DIM);
    x += 118;
  }
}

function drawSidePanel(c, w) {
  c.fillStyle = '#0d1e33'; c.fillRect(PANEL_X, HUD, W - PANEL_X, H - HUD);
  c.fillStyle = 'rgba(255,201,94,0.4)'; c.fillRect(PANEL_X, HUD, 2, H - HUD);
  const px = PANEL_X + 14;
  const header = (s, y, right = '') => {
    text(c, s, px, y, 14.5, GOLD, 'left', 900);
    if (right) text(c, right, px + 300, y, 13.5, DIM, 'right');
  };
  header('🎣 FISHING SPOTS', 70, 'keys 1–4');
  SPOTS.forEach((spot, i) => {
    const r = LAYOUT.spotRows[i], active = i === w.spotIdx;
    rr(c, r.x, r.y, r.w, r.h, 8);
    c.fillStyle = active ? '#2e5a7d' : '#16283f'; c.fill();
    c.strokeStyle = active ? GOLD : 'rgba(184,201,217,0.25)'; c.lineWidth = active ? 2 : 1; c.stroke();
    text(c, `${spot.key}`, r.x + 16, r.y + r.h / 2, 14, active ? GOLD : DIM, 'center', 900);
    text(c, spot.name, r.x + 32, r.y + r.h / 2, 16.5, CREAM);
    text(c, spot.note, r.x + r.w - 10, r.y + r.h / 2, 12, active ? '#ffe9b0' : DIM, 'right', 600);
  });
  header('🧰 TACKLE & SHOP', 235, `🪙 ${w.coins}`);
  {
    const r = LAYOUT.baitRow, bait = baitOf(w);
    rr(c, r.x, r.y, r.w, r.h, 8); c.fillStyle = '#3d3460'; c.fill();
    c.strokeStyle = 'rgba(200,180,255,0.5)'; c.lineWidth = 1.5; c.stroke();
    text(c, `Bait: ${bait.name}`, r.x + 12, r.y + r.h / 2, 16.5, CREAM);
    text(c, `${bait.note} · Q`, r.x + r.w - 10, r.y + r.h / 2, 12.5, '#d8ccff', 'right', 600);
  }
  GEAR.forEach((gear, i) => {
    const r = LAYOUT.gearRows[i], level = w.gear[gear.id];
    const maxed = level >= 3, price = maxed ? null : gear.prices[level + 1];
    const afford = !maxed && w.coins >= price;
    rr(c, r.x, r.y, r.w, r.h, 8); c.fillStyle = '#16283f'; c.fill();
    c.strokeStyle = afford ? 'rgba(140,255,170,0.65)' : 'rgba(184,201,217,0.25)';
    c.lineWidth = afford ? 2 : 1; c.stroke();
    text(c, `${gear.name} Lv${level + 1}`, r.x + 12, r.y + r.h / 2, 16, CREAM);
    for (let p = 0; p < 4; p++) {
      c.fillStyle = p <= level ? GOLD : '#33475c';
      rr(c, r.x + 104 + p * 17, r.y + r.h / 2 - 5, 13, 10, 3); c.fill();
    }
    text(c, gear.note, r.x + 176, r.y + r.h / 2, 11.5, DIM, 'left', 600);
    text(c, maxed ? 'MAX' : `🪙${price}`, r.x + r.w - 10, r.y + r.h / 2, 15,
      maxed ? GOLD : afford ? '#8cffaa' : '#ff9a8a', 'right', 900);
  });
  const found = Object.keys(w.log).length;
  header('📖 CATCH LOG', 410, `${found} / ${SPECIES.length} species`);
  SPECIES.forEach((sp, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = px + col * 51, y = 424 + row * 52;
    const n = w.log[sp.id] || 0;
    rr(c, x, y, 47, 47, 8);
    c.fillStyle = n ? '#1d3a56' : '#122238'; c.fill();
    c.strokeStyle = n ? 'rgba(255,201,94,0.55)' : 'rgba(184,201,217,0.18)'; c.stroke();
    drawFish(c, sp, x + 23, y + 20, 36, 1, w.t, { silhouette: !n, wag: 0.1 });
    text(c, n ? `×${n}` : '?', x + 23, y + 39, 12.5, n ? GOLD : DIM, 'center', 900);
  });
  header('🧾 TODAY’S LEDGER', 540, `total 🪙${w.dayValue}`);
  if (!w.ledger.length) {
    text(c, 'Nothing landed yet — the harbor is waiting.', px, 566, 14, DIM, 'left', 600);
  }
  w.ledger.slice(0, 4).forEach((e, i) => {
    const y = 562 + i * 24;
    text(c, '★'.repeat(e.rarity), px, y, 12, GOLD);
    text(c, e.name, px + 58, y, 14.5, CREAM);
    text(c, `${e.lenCm}cm·${e.kg}kg`, px + 178, y, 12.5, DIM, 'left', 600);
    text(c, `+${e.value}`, px + 300, y, 15.5, '#8cffaa', 'right', 900);
  });
  const ly = 562 + Math.min(4, Math.max(1, w.ledger.length)) * 24 + 6;
  c.strokeStyle = 'rgba(255,201,94,0.35)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(px, ly); c.lineTo(px + 300, ly); c.stroke();
  text(c, `Day’s worth: 🪙 ${w.dayValue} · ${w.caught} fish · ${w.totalKg.toFixed(1)} kg`, px, ly + 16, 14.5, CREAM);
  text(c, 'SPACE cast/strike/reel · mouse aim · P pause · M mute', px, H - 16, 12, DIM, 'left', 600);
}

function drawPrompts(c, w) {
  // toast
  if (w.toast && w.mode !== 'title') {
    const a = clamp(1 - Math.max(0, w.toast.t - 2.7) / 0.7, 0, 1);
    c.globalAlpha = a;
    panelBox(c, 176, HUD + 14, 600, w.toast.sub ? 58 : 42, 'rgba(13,30,52,0.9)');
    text(c, w.toast.text, 476, HUD + 14 + (w.toast.sub ? 19 : 21), 21, w.toast.color, 'center', 900);
    if (w.toast.sub) text(c, w.toast.sub, 476, HUD + 48, 14.5, DIM, 'center', 600);
    c.globalAlpha = 1;
  }
  if (w.mode === 'title') drawTitle(c, w);
  if (w.mode === 'idle') hint(c, 'Aim with the mouse — hold SPACE to charge, release to cast');
  if (w.mode === 'charge') drawCharge(c, w);
  if (w.mode === 'wait') {
    if (w.waitStage === 'bite') {
      const s = 1 + Math.sin(w.t * 18) * 0.1;
      c.save(); c.translate(w.bobber.x, WATER_Y - 74); c.scale(s, s);
      text(c, '!', 0, 0, 64, '#ffd23e', 'center', 900);
      c.restore();
      panelBox(c, 316, H - 92, 320, 54, 'rgba(120,40,30,0.92)');
      text(c, 'STRIKE! Press SPACE now!', 476, H - 65, 24, '#fff3d8', 'center', 900);
    } else if (w.waitStage === 'nibble') {
      hint(c, 'tap… tap… a nibble — don’t strike yet, wait for the plunge');
    } else {
      hint(c, 'Something is circling your bait… watch the bobber');
    }
  }
  if (w.mode === 'fight' && w.fight) drawFightHud(c, w);
  if (w.mode === 'caught' && w.card) drawCatchCard(c, w);
  if (w.mode === 'dayend') drawDayEnd(c, w);
  if (w.paused) {
    c.fillStyle = 'rgba(8,18,34,0.55)'; c.fillRect(0, HUD, PANEL_X, H - HUD);
    text(c, 'PAUSED', PANEL_X / 2, H / 2, 52, CREAM, 'center', 900);
    text(c, 'P to resume', PANEL_X / 2, H / 2 + 44, 18, DIM, 'center');
  }
}
function hint(c, s) {
  panelBox(c, 176, H - 56, 600, 40, 'rgba(13,30,52,0.85)');
  text(c, s, 476, H - 36, 16.5, CREAM, 'center');
}
function drawCharge(c, w) {
  const x = 226, y = H - 84, bw = 500;
  panelBox(c, x - 18, y - 34, bw + 36, 76, 'rgba(13,30,52,0.9)');
  text(c, 'CAST POWER — release in the gold to land on your aim', x + bw / 2, y - 16, 15, GOLD, 'center', 900);
  rr(c, x, y, bw, 22, 11); c.fillStyle = '#243a56'; c.fill();
  const aimFrac = clamp((w.aim.x - 385) / 520, 0, 1);
  const sweetW = 0.07 + w.gear.rod * 0.02;
  rr(c, x + bw * (aimFrac - sweetW), y, bw * sweetW * 2, 22, 8);
  c.fillStyle = 'rgba(255,201,94,0.85)'; c.fill();
  const grad = c.createLinearGradient(x, 0, x + bw, 0);
  grad.addColorStop(0, '#5ac8a8'); grad.addColorStop(0.65, '#ffc95e'); grad.addColorStop(1, '#ff7a5e');
  rr(c, x, y, bw * w.charge, 22, 11); c.fillStyle = grad; c.fill();
  text(c, `${Math.round(9 + w.charge * 35)} m`, x + bw / 2, y + 11, 15, INK, 'center', 900);
}
function drawFightHud(c, w) {
  const f = w.fight;
  const x = 176, y = H - 108, bw = 600;
  panelBox(c, x, y, bw, 92, 'rgba(13,30,52,0.92)');
  text(c, `${f.sp.name}  ${rarityStars(f.sp.rarity)}`, x + 18, y + 20, 19, CREAM);
  text(c, `${f.dist.toFixed(0)} m out`, x + bw - 18, y + 20, 17, GOLD, 'right', 900);
  // tension bar with slack / sweet / danger zones
  const tx = x + 18, ty = y + 38, tw = bw - 36;
  rr(c, tx, ty, tw, 20, 10); c.fillStyle = '#243a56'; c.fill();
  c.save(); rr(c, tx, ty, tw, 20, 10); c.clip();
  c.fillStyle = '#4a7d9e'; c.fillRect(tx, ty, tw * 0.18, 20);
  c.fillStyle = '#3fae6a'; c.fillRect(tx + tw * 0.18, ty, tw * 0.62, 20);
  c.fillStyle = '#e84a4a'; c.fillRect(tx + tw * 0.8, ty, tw * 0.2, 20);
  c.fillStyle = 'rgba(255,255,255,0.85)';
  c.fillRect(tx + tw * clamp(f.tension / 100, 0, 1) - 3, ty - 2, 6, 24);
  c.restore();
  text(c, 'SLACK', tx + tw * 0.09, ty + 10, 11.5, '#eaf6ff', 'center', 900);
  text(c, 'LINE TENSION — keep it in the green', tx + tw * 0.49, ty + 10, 12.5, '#eafff0', 'center', 900);
  text(c, 'SNAP!', tx + tw * 0.9, ty + 10, 11.5, '#fff0f0', 'center', 900);
  // stamina + instruction
  rr(c, tx, y + 66, 250, 12, 6); c.fillStyle = '#243a56'; c.fill();
  rr(c, tx, y + 66, 250 * f.stamina, 12, 6); c.fillStyle = '#c86ab8'; c.fill();
  text(c, 'fish stamina', tx + 258, y + 72, 12.5, DIM);
  const msg = f.telegraph > 0 ? `It’s about to run ${f.runDir < 0 ? '◀ left' : 'right ▶'} — lean ${f.runDir < 0 ? '▶' : '◀'}!`
    : f.running > 0 ? 'RUNNING! Ease off the reel!'
    : w.holding ? 'Reeling… watch the tension' : 'Hold SPACE to reel it in';
  text(c, msg, x + bw - 18, y + 72, 15.5, f.running > 0 || f.telegraph > 0 ? '#ffd23e' : CREAM, 'right', 900);
}
function drawCatchCard(c, w) {
  const card = w.card, sp = card.sp;
  const pop = clamp(card.t / 0.35, 0, 1);
  const scale = 0.8 + 0.2 * (1 - Math.pow(1 - pop, 3));
  c.fillStyle = 'rgba(8,18,34,0.45)'; c.fillRect(0, HUD, PANEL_X, H - HUD);
  c.save(); c.translate(PANEL_X / 2, 392); c.scale(scale, scale);
  panelBox(c, -252, -168, 504, 336, 'rgba(16,36,60,0.97)');
  c.strokeStyle = GOLD; c.lineWidth = 3; rr(c, -252, -168, 504, 336, 14); c.stroke();
  text(c, card.isNew ? '✦ NEW SPECIES! ✦' : 'CAUGHT!', 0, -132, 26, GOLD, 'center', 900);
  // sunburst behind the fish
  c.save(); c.translate(0, -38);
  for (let i = 0; i < 12; i++) {
    c.rotate(TAU / 12);
    c.fillStyle = i % 2 ? 'rgba(255,201,94,0.13)' : 'rgba(255,201,94,0.05)';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(190, -26); c.lineTo(190, 26); c.closePath(); c.fill();
  }
  c.restore();
  drawFish(c, sp, 0, -38, Math.min(300, card.len * 2.1), 1, w.t, { wag: 0.24, wagSpeed: 9 });
  text(c, sp.name, 0, 52, 34, CREAM, 'center', 900);
  text(c, rarityStars(sp.rarity), 0, 84, 21, GOLD, 'center', 900);
  const cols = [[`${card.lenCm} cm`, 'length'], [`${card.kg} kg`, 'weight'], [`🪙 ${card.value}`, 'sold for']];
  cols.forEach(([v, label], i) => {
    const x = -150 + i * 150;
    text(c, v, x, 122, 23, CREAM, 'center', 900);
    text(c, label, x, 146, 13, DIM, 'center', 600);
  });
  c.restore();
  hint(c, `Catch #${w.caught} counted in the log — SPACE to cast again`);
}
function drawTitle(c, w) {
  panelBox(c, 300, 120, 560, 400, 'rgba(13,30,52,0.92)');
  c.strokeStyle = GOLD; c.lineWidth = 2.5; rr(c, 300, 120, 560, 400, 16); c.stroke();
  text(c, '🏮 LANTERN TIDE', 580, 172, 46, GOLD, 'center', 900);
  text(c, 'One harbor day, dawn to night — fill the catch log', 580, 210, 17, CREAM, 'center', 600);
  const rows = [
    ['🎯 Aim', 'mouse picks the spot and depth'],
    ['🎣 Cast', 'hold SPACE, release in the gold'],
    ['👀 Read the bite', 'nibbles tease — strike on the plunge + !'],
    ['💪 Fight', 'hold to reel, ease off when it runs'],
    ['🧰 Spend', 'sell catches, upgrade rod / line / reel'],
    ['🌅 Chase the hours', 'spots + dawn/dusk/night change the fish'],
  ];
  rows.forEach(([a, b], i) => {
    const y = 252 + i * 36;
    text(c, a, 348, y, 17.5, CREAM);
    text(c, b, 812, y, 15.5, DIM, 'right', 600);
  });
  const pulse = 0.75 + Math.sin(w.t * 4) * 0.25;
  c.globalAlpha = pulse;
  text(c, 'Press SPACE or click to start the day', 580, 486, 20, '#8cffaa', 'center', 900);
  c.globalAlpha = 1;
}
function drawDayEnd(c, w) {
  c.fillStyle = 'rgba(8,18,34,0.55)'; c.fillRect(0, HUD, PANEL_X, H - HUD);
  panelBox(c, 226, 128, 500, 430, 'rgba(16,36,60,0.97)');
  c.strokeStyle = GOLD; c.lineWidth = 3; rr(c, 226, 128, 500, 430, 16); c.stroke();
  text(c, `🌙 Day ${w.day} at Lantern Tide`, 476, 172, 31, GOLD, 'center', 900);
  text(c, 'The lanterns are lit. Here is what the day was worth:', 476, 206, 15.5, DIM, 'center', 600);
  const found = Object.keys(w.log).length;
  const rows = [
    ['Fish landed', `${w.caught}`],
    ['Day’s worth (sold)', `🪙 ${w.dayValue}`],
    ['Total weight', `${w.totalKg.toFixed(1)} kg`],
    ['Best catch', w.best ? `${w.best.name} · ${w.best.lenCm}cm` : '—'],
    ['Species in the log', `${found} / ${SPECIES.length}`],
    ['Casts / hooked / lost', `${w.casts} / ${w.hooked} / ${w.lost}`],
    ['Coins in pocket', `🪙 ${w.coins}`],
  ];
  rows.forEach(([a, b], i) => {
    const y = 244 + i * 37;
    text(c, a, 272, y, 17.5, DIM);
    text(c, b, 680, y, 18.5, CREAM, 'right', 900);
  });
  text(c, 'SPACE — start the next day (dex + tackle carry over)', 476, 522, 16.5, '#8cffaa', 'center', 900);
}
export { text, panelBox, rr };
