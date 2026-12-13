// Drawing a fish so it looks like its species: body shape, tail, fins,
// pattern and glow all come from the species row in config.js.
// Drawn facing right, centred on (x, y); dir flips it.
export function drawFish(c, sp, x, y, len, dir, t, opts = {}) {
  const h = len * (sp.eel ? 0.16 : 0.34);
  const wag = Math.sin(t * (opts.wagSpeed ?? 6) + (opts.phase ?? 0)) * (opts.wag ?? 0.16);
  c.save();
  c.translate(x, y);
  c.scale(dir, 1);
  if (opts.tilt) c.rotate(opts.tilt);
  if (opts.alpha !== undefined) c.globalAlpha = opts.alpha;
  if (sp.pattern === 'glow' && !opts.silhouette) {
    const g = c.createRadialGradient(0, 0, 2, 0, 0, len * 0.75);
    g.addColorStop(0, 'rgba(140,220,255,0.35)');
    g.addColorStop(1, 'rgba(140,220,255,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(0, 0, len * 0.75, 0, Math.PI * 2); c.fill();
  }
  const body = opts.silhouette ? '#33475c' : sp.body;
  const belly = opts.silhouette ? '#33475c' : sp.belly;
  const fin = opts.silhouette ? '#2a3c4e' : sp.fin;

  // tail fin, wagging
  c.fillStyle = fin;
  c.beginPath();
  const tx = -len * 0.42, ty = wag * h * 0.9;
  c.moveTo(tx + len * 0.06, 0);
  c.quadraticCurveTo(tx - len * 0.16, ty - h * 0.75, tx - len * 0.20, ty - h * 0.85);
  c.quadraticCurveTo(tx - len * 0.10, ty, tx - len * 0.20, ty + h * 0.85);
  c.quadraticCurveTo(tx - len * 0.16, ty + h * 0.75, tx + len * 0.06, 0);
  c.fill();
  // dorsal fin
  c.beginPath();
  c.moveTo(-len * 0.18, -h * 0.42);
  c.quadraticCurveTo(len * 0.02, -h * (sp.bill ? 1.15 : 0.85), len * 0.22, -h * 0.38);
  c.quadraticCurveTo(0, -h * 0.30, -len * 0.18, -h * 0.42);
  c.fill();

  // body
  const grad = c.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, body); grad.addColorStop(0.62, body); grad.addColorStop(1, belly);
  c.fillStyle = grad;
  c.beginPath();
  if (sp.eel) {
    const w1 = Math.sin(t * 5 + (opts.phase ?? 0)) * h * 0.5;
    c.moveTo(-len * 0.5, w1);
    c.quadraticCurveTo(-len * 0.1, -h * 0.7 - w1, len * 0.34, -h * 0.32);
    c.quadraticCurveTo(len * 0.52, 0, len * 0.34, h * 0.32);
    c.quadraticCurveTo(-len * 0.1, h * 0.7 - w1, -len * 0.5, w1);
  } else {
    c.moveTo(-len * 0.46, 0);
    c.quadraticCurveTo(-len * 0.1, -h * 0.62, len * 0.30, -h * 0.34);
    c.quadraticCurveTo(len * 0.52, -h * 0.08, len * 0.52, 0);
    c.quadraticCurveTo(len * 0.52, h * 0.10, len * 0.30, h * 0.36);
    c.quadraticCurveTo(-len * 0.1, h * 0.62, -len * 0.46, 0);
  }
  c.fill();

  // pattern, clipped to the body
  if (!opts.silhouette && sp.pattern !== 'plain') {
    c.save(); c.clip();
    if (sp.pattern === 'stripes' || sp.pattern === 'bands') {
      c.fillStyle = sp.pattern === 'stripes' ? 'rgba(20,40,70,0.45)' : 'rgba(60,50,20,0.4)';
      const n = sp.pattern === 'stripes' ? 7 : 5;
      for (let i = 0; i < n; i++) {
        const bx = -len * 0.36 + (i / n) * len * 0.72;
        c.beginPath();
        c.ellipse(bx, 0, len * 0.028, h * 0.62, 0.35, 0, Math.PI * 2);
        c.fill();
      }
    } else if (sp.pattern === 'spots') {
      c.fillStyle = 'rgba(255,255,255,0.55)';
      const spots = [[-0.3,-0.15],[-0.14,0.1],[0.02,-0.2],[0.16,0.08],[-0.22,0.22],[0.28,-0.05],[-0.04,0.26]];
      for (const [sx, sy] of spots) {
        c.beginPath(); c.arc(sx * len, sy * h, len * 0.035, 0, Math.PI * 2); c.fill();
      }
    } else if (sp.pattern === 'glow') {
      for (let i = 0; i < 6; i++) {
        const gx = -len * 0.36 + i * len * 0.14;
        const pulse = 0.6 + 0.4 * Math.sin(t * 4 + i * 1.3);
        c.fillStyle = `rgba(160,235,255,${0.85 * pulse})`;
        c.beginPath(); c.arc(gx, h * 0.22, len * 0.032, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = '#bff0ff';
      c.beginPath(); c.arc(len * 0.30, -h * 0.42, len * 0.045, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(160,235,255,0.8)'; c.lineWidth = Math.max(1, len * 0.012);
      c.beginPath(); c.moveTo(len * 0.36, -h * 0.2);
      c.quadraticCurveTo(len * 0.42, -h * 0.45, len * 0.30, -h * 0.42); c.stroke();
    }
    c.restore();
  }

  // marlin bill
  if (sp.bill) {
    c.strokeStyle = fin; c.lineWidth = Math.max(2, len * 0.02); c.lineCap = 'round';
    c.beginPath(); c.moveTo(len * 0.48, -h * 0.04); c.lineTo(len * 0.78, -h * 0.10); c.stroke();
  }
  // pectoral fin
  c.fillStyle = fin;
  c.beginPath();
  c.moveTo(len * 0.16, h * 0.18);
  c.quadraticCurveTo(len * 0.02, h * 0.62, -len * 0.06, h * 0.58);
  c.quadraticCurveTo(len * 0.06, h * 0.3, len * 0.16, h * 0.18);
  c.fill();
  // gill + eye + mouth
  c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = Math.max(1, len * 0.014);
  c.beginPath(); c.arc(len * 0.26, 0, h * 0.34, -1.1, 1.1); c.stroke();
  if (!opts.silhouette) {
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(len * 0.38, -h * 0.14, Math.max(2, len * 0.045), 0, Math.PI * 2); c.fill();
    c.fillStyle = '#14202e';
    c.beginPath(); c.arc(len * 0.40, -h * 0.14, Math.max(1.2, len * 0.026), 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(20,32,46,0.6)';
    c.beginPath(); c.arc(len * 0.47, h * 0.06, len * 0.045, 0.4, 2.2); c.stroke();
  }
  c.restore();
}

export function rarityStars(r) { return '★'.repeat(r) + '☆'.repeat(5 - r); }
