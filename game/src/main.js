// Lantern Tide entry point: build the world, wire input, run the loop.
// ?seed=N stocks the harbor deterministically; ?shot=NAME freezes one
// of the four screenshot poses from shots.js.
import { createWorld, update } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const world = createWorld(seed);
const shot = params.get('shot');
if (shot) applyShot(world, shot);
attachInput(canvas, world);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(world, dt);
  else world.t += dt * 0.25; // poses breathe, but the state stays put
  render(ctx, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
