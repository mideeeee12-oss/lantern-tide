// Keyboard and mouse: aim, cast/strike/reel on SPACE or click,
// spot keys 1-4, bait Q, shop keys 5-7 (or click the panel rows).
import { GEAR } from './config.js';
import { PANEL_X, WATER_Y, pressAction, releaseAction, setSpot, cycleBait, buyGear } from './world.js';
import { LAYOUT } from './render.js';
import { setMuted, isMuted } from './audio.js';
import { clamp } from './random.js';

export function attachInput(canvas, w) {
  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (1280 / r.width), y: (e.clientY - r.top) * (720 / r.height) };
  };
  const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    if (p.x < PANEL_X) {
      w.aim.x = clamp(p.x, 360, 925);
      w.aim.y = clamp(p.y, WATER_Y + 36, 656);
    }
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e);
    if (p.x >= PANEL_X) {
      LAYOUT.spotRows.forEach((r, i) => { if (inRect(p, r)) setSpot(w, i); });
      if (inRect(p, LAYOUT.baitRow)) cycleBait(w);
      LAYOUT.gearRows.forEach((r, i) => { if (inRect(p, r)) buyGear(w, GEAR[i].id); });
      return;
    }
    pressAction(w);
  });
  window.addEventListener('mouseup', () => releaseAction(w));
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'enter') { e.preventDefault(); pressAction(w); }
    else if (k >= '1' && k <= '4') setSpot(w, Number(k) - 1);
    else if (k === '5' || k === '6' || k === '7') buyGear(w, GEAR[Number(k) - 5].id);
    else if (k === 'q') cycleBait(w);
    else if (k === 'arrowleft' || k === 'a') w.lean = -1;
    else if (k === 'arrowright' || k === 'd') w.lean = 1;
    else if (k === 'p') w.paused = !w.paused;
    else if (k === 'm') setMuted(!isMuted());
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'enter') releaseAction(w);
    if (k === 'arrowleft' || k === 'a' || k === 'arrowright' || k === 'd') w.lean = 0;
  });
}
