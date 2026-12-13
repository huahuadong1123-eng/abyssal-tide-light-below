// CanvasRenderer: the side-view cutaway. Cliff and lighthouse on the left,
// boat on the surface at right, the tide-light cone sweeping down-right
// through the water column, depth ruler on the rock face.
const VIEW = { w: 1000, h: 720, surfaceY: 148, lampX: 96, lampY: 32, boatX: 806 };

function depthAtY(y) {
  return Math.max(0, Math.min(500, ((y - VIEW.surfaceY) / (VIEW.h - VIEW.surfaceY)) * 500));
}
function yAtDepth(depth) {
  return VIEW.surfaceY + (depth / 500) * (VIEW.h - VIEW.surfaceY);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}


// Non-fish neighbours, drawn as themselves: turtle, seahorse, shrimp,
// crab, mystery sack, and the heavy junk — rock and jellyfish.
function drawCreature(ctx, fish, x, y, dir, lit, time, hooked = false) {
  const s = fish.species ? fish.species : fish;
  const len = (hooked ? Math.max(s.size * 1.7, 104) : s.size) * (fish.scale || 1);
  const body = lit || hooked ? s.body : 'rgba(14,30,52,0.40)';
  const belly = lit || hooked ? s.belly : 'rgba(20,40,66,0.40)';
  const fin = lit || hooked ? s.fin : 'rgba(10,22,40,0.42)';
  if (hooked) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,220,130,0.85)'; ctx.lineWidth = 2.6;
    ctx.shadowColor = 'rgba(255,205,90,0.95)'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.ellipse(x, y, len * 0.78, len * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 2 + x * 0.04) * 3);
  ctx.scale(dir, 1);
  if (lit || hooked) { ctx.shadowColor = 'rgba(255,205,110,0.55)'; ctx.shadowBlur = 12; }
  const eye = (ex, ey) => { if (!(lit || hooked)) return;
    ctx.fillStyle = '#12263f'; ctx.beginPath(); ctx.arc(ex, ey, Math.max(2.2, len * 0.045), 0, Math.PI * 2); ctx.fill(); };
  if (s.shape === 'turtle') {
    ctx.fillStyle = fin;
    for (const [fx, fy, r] of [[-0.32,0.28,0.55],[0.3,0.3,-0.5],[-0.34,-0.24,-0.4],[0.32,-0.26,0.45]]) {
      ctx.save(); ctx.translate(len * fx, len * fy); ctx.rotate(r + Math.sin(time * 3 + fx * 9) * 0.18);
      ctx.beginPath(); ctx.ellipse(0, 0, len * 0.2, len * 0.09, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, 0, len * 0.52, len * 0.36, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = belly;
    ctx.beginPath(); ctx.ellipse(0, len * 0.1, len * 0.42, len * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    if (lit || hooked) { ctx.strokeStyle = fin; ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.ellipse(i * len * 0.22, -len * 0.05, len * 0.13, len * 0.17, 0, 0, Math.PI * 2); ctx.stroke(); } }
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(len * 0.62, -len * 0.05, len * 0.16, 0, Math.PI * 2); ctx.fill();
    eye(len * 0.68, -len * 0.1);
  } else if (s.shape === 'seahorse') {
    ctx.strokeStyle = body; ctx.lineCap = 'round';
    ctx.lineWidth = len * 0.2;
    ctx.beginPath();
    ctx.moveTo(len * 0.18, -len * 0.42);
    ctx.quadraticCurveTo(-len * 0.28, -len * 0.3, -len * 0.16, len * 0.05);
    ctx.quadraticCurveTo(-len * 0.02, len * 0.38, len * 0.24, len * 0.34);
    ctx.quadraticCurveTo(len * 0.42, len * 0.3, len * 0.3, len * 0.12);
    ctx.stroke();
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(len * 0.3, -len * 0.44, len * 0.2, len * 0.14, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(len * 0.42, -len * 0.48, len * 0.26, len * 0.09);
    ctx.fillStyle = fin;
    ctx.beginPath(); ctx.moveTo(-len * 0.2, -len * 0.18);
    ctx.quadraticCurveTo(-len * 0.52, -len * 0.05 + Math.sin(time * 8) * 3, -len * 0.18, len * 0.08);
    ctx.closePath(); ctx.fill();
    if (lit || hooked) { ctx.strokeStyle = fin; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-len * 0.2, -len * 0.28 + i * len * 0.18); ctx.lineTo(len * 0.02, -len * 0.22 + i * len * 0.18); ctx.stroke(); } }
    eye(len * 0.34, -len * 0.48);
  } else if (s.shape === 'shrimp') {
    ctx.strokeStyle = body; ctx.lineCap = 'round'; ctx.lineWidth = len * 0.17;
    ctx.beginPath(); ctx.arc(0, 0, len * 0.34, -0.5, 2.4); ctx.stroke();
    ctx.strokeStyle = belly; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { const a = -0.2 + i * 0.55;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * len * 0.24, Math.sin(a) * len * 0.24);
      ctx.lineTo(Math.cos(a) * len * 0.44, Math.sin(a) * len * 0.44); ctx.stroke(); }
    ctx.strokeStyle = fin; ctx.lineWidth = 2;
    for (const off of [-0.12, 0.05]) { ctx.beginPath();
      ctx.moveTo(len * 0.3, -len * 0.22);
      ctx.quadraticCurveTo(len * 0.72, -len * (0.5 + off), len * 0.86, -len * (0.28 + off)); ctx.stroke(); }
    ctx.fillStyle = fin;
    ctx.beginPath(); ctx.moveTo(-len * 0.34, len * 0.12); ctx.lineTo(-len * 0.62, len * 0.3); ctx.lineTo(-len * 0.3, len * 0.36); ctx.closePath(); ctx.fill();
    eye(len * 0.34, -len * 0.24);
  } else if (s.shape === 'crab') {
    ctx.strokeStyle = fin; ctx.lineWidth = len * 0.07; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * len * 0.28, len * 0.12 + i * len * 0.08);
      ctx.lineTo(side * len * (0.52 + i * 0.06), len * (0.34 + i * 0.05) + Math.sin(time * 5 + i) * 2); ctx.stroke(); }
    for (const side of [-1, 1]) {
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.ellipse(side * len * 0.52, -len * 0.24, len * 0.2, len * 0.14, side * 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = belly;
      ctx.beginPath(); ctx.ellipse(side * len * 0.6, -len * 0.32, len * 0.1, len * 0.07, side * 0.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, 0, len * 0.46, len * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = belly;
    ctx.beginPath(); ctx.ellipse(0, len * 0.1, len * 0.34, len * 0.17, 0, 0, Math.PI * 2); ctx.fill();
    eye(-len * 0.13, -len * 0.2); eye(len * 0.13, -len * 0.2);
  } else if (s.shape === 'sack') {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-len * 0.12, -len * 0.34);
    ctx.quadraticCurveTo(-len * 0.52, -len * 0.05, -len * 0.4, len * 0.34);
    ctx.quadraticCurveTo(0, len * 0.52, len * 0.4, len * 0.34);
    ctx.quadraticCurveTo(len * 0.52, -len * 0.05, len * 0.12, -len * 0.34);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = fin;
    ctx.beginPath(); ctx.ellipse(0, -len * 0.38, len * 0.17, len * 0.11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = belly; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-len * 0.2, -len * 0.26); ctx.lineTo(len * 0.2, -len * 0.26); ctx.stroke();
    if (lit || hooked) { ctx.fillStyle = '#ffe98a'; ctx.font = `800 ${Math.round(len * 0.52)}px Georgia, serif`;
      ctx.textAlign = 'center'; ctx.fillText('?', 0, len * 0.28); }
  } else if (s.shape === 'rock') {
    ctx.fillStyle = body;
    ctx.beginPath();
    const pts = [[-0.5,0.3],[-0.42,-0.18],[-0.12,-0.42],[0.28,-0.34],[0.52,0.02],[0.4,0.36],[-0.05,0.46]];
    pts.forEach(([px, py], i) => i ? ctx.lineTo(px * len, py * len) : ctx.moveTo(px * len, py * len));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = belly;
    ctx.beginPath(); ctx.ellipse(-len * 0.12, -len * 0.14, len * 0.24, len * 0.13, -0.4, 0, Math.PI * 2); ctx.fill();
    if (lit || hooked) { ctx.strokeStyle = fin; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-len * 0.3, len * 0.2); ctx.lineTo(-len * 0.05, -len * 0.05); ctx.lineTo(len * 0.22, len * 0.16); ctx.stroke(); }
  } else if (s.shape === 'jelly') {
    ctx.strokeStyle = fin; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const tx = -len * 0.3 + i * len * 0.15;
      ctx.beginPath(); ctx.moveTo(tx, len * 0.08);
      ctx.quadraticCurveTo(tx + Math.sin(time * 3 + i) * 7, len * 0.34, tx + Math.sin(time * 3 + i + 1) * 9, len * 0.58); ctx.stroke(); }
    const grad = ctx.createLinearGradient(0, -len * 0.45, 0, len * 0.15);
    grad.addColorStop(0, belly); grad.addColorStop(1, body);
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, len * 0.08, len * 0.42, Math.PI, 0);
    ctx.quadraticCurveTo(len * 0.2, len * 0.2, 0, len * 0.12);
    ctx.quadraticCurveTo(-len * 0.2, len * 0.2, -len * 0.42, len * 0.08);
    ctx.closePath(); ctx.fill();
    eye(-len * 0.13, -len * 0.12); eye(len * 0.13, -len * 0.12);
  }
  ctx.restore();
}

// Outside the beam everything is the same question: one uniform shadow
// with a "?", whatever it really is — sprat, turtle, rock or Crownfish.
// Only the light reveals what you are looking at.
function drawUnknown(ctx, x, y, dir, time) {
  const len = 58;
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 2 + x * 0.04) * 3);
  ctx.scale(dir, 1);
  ctx.fillStyle = 'rgba(10,24,44,0.55)';
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.72, -len * 0.3);
  ctx.lineTo(-len * 0.66, 0);
  ctx.lineTo(-len * 0.72, len * 0.3);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 0, len * 0.52, len * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.scale(dir, 1); // keep the ? readable either way
  ctx.fillStyle = 'rgba(190,220,250,0.85)';
  ctx.font = `800 ${Math.round(len * 0.44)}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, 1 + Math.sin(time * 3 + x) * 1.5);
  ctx.restore();
}

function drawFish(ctx, fish, x, y, dir, lit, time, hooked = false) {
  const s = fish.species ? fish.species : fish;
  if (!lit && !hooked) return drawUnknown(ctx, x, y, dir, time);
  if (['turtle','seahorse','shrimp','crab','sack','rock','jelly'].includes(s.shape)) return drawCreature(ctx, fish, x, y, dir, lit, time, hooked);
  // The fish on the line is the hero of every frame: a guaranteed hero size
  // (about a quarter of the canvas wide) whatever the species, ringed in
  // gold, always fully lit wherever it struggles. At thumbnail size the
  // diagonal lighthouse -> cone -> line -> glowing fish must read in half
  // a second; a true-to-scale sprat would vanish.
  const len = (hooked ? Math.max(s.size * 1.9, 118) : s.size) * (fish.scale || 1);
  const girthBase = { slender: 0.21, sleek: 0.26, long: 0.23, round: 0.39, deep: 0.34, regal: 0.36 }[s.shape] || 0.3;
  const girth = hooked ? Math.min(girthBase, 0.30) : girthBase;
  const wiggle = Math.sin(time * 6 + x * 0.05) * 0.14;
  if (hooked) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,220,130,0.85)';
    ctx.lineWidth = 2.6;
    ctx.shadowColor = 'rgba(255,205,90,0.95)';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.ellipse(x, y, len * 0.78 + Math.sin(time * 5) * 3, len * 0.5 + Math.sin(time * 5) * 2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(wiggle * 0.35);
  if (hooked) {
    ctx.shadowColor = 'rgba(255,214,120,0.95)';
    ctx.shadowBlur = 22;
  } else if (lit) {
    ctx.shadowColor = 'rgba(255,205,110,0.55)';
    ctx.shadowBlur = 12;
  }
  const body = lit || hooked ? s.body : 'rgba(14,30,52,0.36)';
  const belly = lit || hooked ? s.belly : 'rgba(20,40,66,0.36)';
  const fin = lit || hooked ? s.fin : 'rgba(10,22,40,0.38)';
  // tail
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.72, -len * 0.30 + Math.sin(time * 9 + x) * 3);
  ctx.lineTo(-len * 0.66, 0);
  ctx.lineTo(-len * 0.72, len * 0.30 - Math.sin(time * 9 + x) * 3);
  ctx.closePath();
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -len * 0.3, 0, len * 0.3);
  grad.addColorStop(0, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, len * 0.52, len * girth, 0, 0, Math.PI * 2);
  ctx.fill();
  if (hooked) {
    ctx.strokeStyle = 'rgba(255,236,180,0.95)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
  // dorsal fin
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -len * 0.24);
  ctx.quadraticCurveTo(len * 0.02, -len * 0.52, len * 0.22, -len * 0.22);
  ctx.closePath();
  ctx.fill();
  // pectoral fin and gill line give each silhouette a readable profile
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, len * girth * 0.35);
  ctx.quadraticCurveTo(len * 0.02, len * (girth + 0.22), -len * 0.14, len * girth * 0.55);
  ctx.closePath();
  ctx.fill();
  if (lit || hooked) {
    ctx.strokeStyle = 'rgba(18,38,63,0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(len * 0.24, 0, len * girth * 0.78, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    if (s.mark === 'stripe' || s.mark === 'bars') {
      for (let i = 0; i < 3; i++) ctx.fillRect(-len * 0.25 + i * len * 0.22, -len * 0.26, len * 0.09, len * 0.52);
    } else if (s.mark === 'spots') {
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.3 + i * len * 0.16, Math.sin(i * 2.1) * len * 0.12, len * 0.055, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (s.mark === 'moon') {
      ctx.beginPath();
      ctx.arc(len * 0.05, 0, len * 0.17, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,248,214,0.9)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(len * 0.13, -len * 0.04, len * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = body;
      ctx.fill();
    } else if (s.mark === 'lantern') {
      ctx.strokeStyle = fin;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(len * 0.3, -len * 0.2);
      ctx.quadraticCurveTo(len * 0.62, -len * 0.55, len * 0.78, -len * 0.18);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(len * 0.78, -len * 0.12, len * 0.11, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe98a';
      ctx.shadowColor = '#ffd94d';
      ctx.shadowBlur = 18;
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (s.mark === 'crown') {
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      const cx = len * 0.28;
      const cy = -len * 0.34;
      ctx.moveTo(cx - 14, cy);
      ctx.lineTo(cx - 14, cy - 12);
      ctx.lineTo(cx - 5, cy - 4);
      ctx.lineTo(cx, cy - 16);
      ctx.lineTo(cx + 6, cy - 4);
      ctx.lineTo(cx + 14, cy - 12);
      ctx.lineTo(cx + 14, cy);
      ctx.closePath();
      ctx.fill();
    }
    // eye and mouth
    ctx.fillStyle = '#12263f';
    ctx.beginPath();
    ctx.arc(len * 0.34, -len * 0.07, Math.max(2.4, len * 0.055), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(len * 0.36, -len * 0.10, Math.max(1, len * 0.02), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(18,38,63,0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(len * 0.44, len * 0.05, len * 0.07, 0.3, 1.7);
    ctx.stroke();
  }
  ctx.restore();
}

class CanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  drawScene(state, time) {
    const ctx = this.ctx;
    const { w, h, surfaceY } = VIEW;
    // sky at dawn
    const pal = (state.levelDef && state.levelDef.palette) || {};
    const sky = ctx.createLinearGradient(0, 0, 0, surfaceY);
    sky.addColorStop(0, pal.sky0 || '#2c4a7c');
    sky.addColorStop(0.55, pal.sky1 || '#e8836b');
    sky.addColorStop(1, pal.sky2 || '#ffc46b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, surfaceY);
    // sun and clouds
    ctx.fillStyle = 'rgba(255,236,170,0.95)';
    ctx.shadowColor = 'rgba(255,190,90,0.9)';
    ctx.shadowBlur = 42;
    ctx.beginPath();
    ctx.arc(612, 104, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,220,200,0.55)';
    for (const [cx, cy, cw] of [[300, 42, 150], [560, 28, 190], [880, 52, 130]]) {
      ctx.beginPath();
      ctx.ellipse(cx + Math.sin(time * 0.05 + cx) * 6, cy, cw / 2, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 34, cy + 7, cw / 3, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // sea
    const sea = ctx.createLinearGradient(0, surfaceY, 0, h);
    sea.addColorStop(0, pal.sea0 || '#3d9db8');
    sea.addColorStop(0.35, pal.sea1 || '#1d6f96');
    sea.addColorStop(0.7, pal.sea2 || '#123f6e');
    sea.addColorStop(1, pal.sea3 || '#081c3d');
    ctx.fillStyle = sea;
    ctx.fillRect(0, surfaceY, w, h - surfaceY);
    // light cone under the surface, clipped to the water
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, surfaceY, w, h - surfaceY);
    ctx.clip();
    const pts = state.light.conePoints();
    const cone = ctx.createRadialGradient(VIEW.lampX, VIEW.lampY, 30, VIEW.lampX, VIEW.lampY, state.light.reach);
    const boost = 0.52 + state.light.pulse * 0.28;
    cone.addColorStop(0, `rgba(255,220,140,${boost + 0.18})`);
    cone.addColorStop(0.6, `rgba(255,196,96,${boost * 0.55})`);
    cone.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.closePath();
    ctx.fill();
    // soft bright rim so the cone edge reads as light, not a hard polygon
    ctx.strokeStyle = `rgba(255,224,150,${0.55 + state.light.pulse * 0.35})`;
    ctx.lineWidth = 3;
    ctx.shadowColor = 'rgba(255,205,90,0.8)';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.stroke();
    ctx.shadowBlur = 0;
    // slow god-rays inside the cone for depth
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = 'rgba(255,238,190,0.07)';
    for (let i = 0; i < 5; i++) {
      const off = ((time * 14 + i * 130) % 650) - 60;
      ctx.save();
      ctx.translate(VIEW.lampX + off * 0.55, VIEW.lampY + off * 0.85);
      ctx.rotate(state.light.axisAngle);
      ctx.fillRect(-14, -420, 28, 840);
      ctx.restore();
    }
    ctx.restore();
    // drifting motes inside the light
    ctx.fillStyle = 'rgba(255,232,170,0.75)';
    for (const mote of state.motes) {
      if (!state.light.contains(mote.x, mote.y)) continue;
      ctx.beginPath();
      ctx.arc(mote.x, mote.y + Math.sin(time + mote.seed) * 4, mote.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // kelp and rocks on the floor
    ctx.strokeStyle = 'rgba(38,110,80,0.8)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const kx = 230 + i * 88;
      const sway = Math.sin(time * 0.7 + i * 1.7) * 14;
      ctx.beginPath();
      ctx.moveTo(kx, h);
      ctx.quadraticCurveTo(kx + sway, h - 70, kx + sway * 1.6, h - 118 - (i % 3) * 26);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(20,44,72,0.9)';
    for (const [rx, rw] of [[210, 150], [470, 190], [760, 220]]) {
      ctx.beginPath();
      ctx.ellipse(rx, h + 18, rw / 2, 44, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    this.drawLegendShadow(ctx, time);
    // vignette: darkened corners push the eye to the cone and the line
    const vig = ctx.createRadialGradient(500, 380, 300, 500, 380, 760);
    vig.addColorStop(0, 'rgba(2,8,20,0)');
    vig.addColorStop(1, 'rgba(2,8,20,0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, surfaceY, w, h - surfaceY);
    // surface waves
    ctx.strokeStyle = 'rgba(255,246,214,0.98)';
    ctx.shadowColor = 'rgba(255,214,120,0.9)';
    ctx.shadowBlur = 7;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const y = surfaceY + Math.sin(x * 0.045 + time * 2.2) * 3;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    this.drawCliffAndLighthouse(ctx, time, state.light.level);
    this.drawBoat(ctx, time);
    this.drawDepthRuler(ctx);
  }

  // The memory symbol: a giant crowned legend drifting in the dark water
  // beyond the cone, half again as long as the boat, one amber eye open.
  // It never bites and never leaves — the thing the light is reaching for,
  // and the silhouette a judge remembers after the thumbnail is gone.
  drawLegendShadow(ctx, time) {
    const drift = Math.sin(time * 0.11) * 26;
    const x = 760 + drift;
    const y = 606 + Math.sin(time * 0.23) * 10;
    const len = 560;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(time * 0.17) * 0.03);
    ctx.fillStyle = 'rgba(4,14,30,0.40)';
    // tail
    ctx.beginPath();
    ctx.moveTo(len * 0.34, 0);
    ctx.lineTo(len * 0.58, -len * 0.20 + Math.sin(time * 0.9) * 7);
    ctx.lineTo(len * 0.52, 0);
    ctx.lineTo(len * 0.58, len * 0.20 - Math.sin(time * 0.9) * 7);
    ctx.closePath();
    ctx.fill();
    // body, head to the left, facing the light
    ctx.beginPath();
    ctx.ellipse(0, 0, len * 0.5, len * 0.185, 0, 0, Math.PI * 2);
    ctx.fill();
    // dorsal ridge
    ctx.beginPath();
    ctx.moveTo(-len * 0.1, -len * 0.16);
    ctx.quadraticCurveTo(len * 0.12, -len * 0.30, len * 0.3, -len * 0.13);
    ctx.closePath();
    ctx.fill();
    // crown spikes on the head
    ctx.beginPath();
    const cx = -len * 0.34;
    const cy = -len * 0.145;
    ctx.moveTo(cx - 30, cy + 6);
    ctx.lineTo(cx - 26, cy - 30);
    ctx.lineTo(cx - 8, cy - 8);
    ctx.lineTo(cx + 2, cy - 40);
    ctx.lineTo(cx + 14, cy - 8);
    ctx.lineTo(cx + 30, cy - 28);
    ctx.lineTo(cx + 32, cy + 8);
    ctx.closePath();
    ctx.fill();
    // the one open eye, amber, watching the bait
    const blink = Math.sin(time * 0.5) > 0.985 ? 0.15 : 1;
    ctx.fillStyle = 'rgba(255,190,80,0.92)';
    ctx.shadowColor = 'rgba(255,170,60,0.95)';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.ellipse(-len * 0.36, -len * 0.035, 6.5, 6.5 * blink, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawCliffAndLighthouse(ctx, time, level) {
    const { h, surfaceY } = VIEW;
    ctx.fillStyle = '#4a3b4f';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, 96);
    ctx.lineTo(86, 84);
    ctx.lineTo(150, 150);
    ctx.lineTo(138, 330);
    ctx.lineTo(168, 520);
    ctx.lineTo(150, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,190,150,0.20)';
    ctx.beginPath();
    ctx.moveTo(86, 84);
    ctx.lineTo(150, 150);
    ctx.lineTo(138, 330);
    ctx.lineTo(112, 300);
    ctx.lineTo(118, 160);
    ctx.closePath();
    ctx.fill();
    // tower
    const tx = 92;
    ctx.fillStyle = '#f4ead8';
    ctx.beginPath();
    ctx.moveTo(tx - 17, 92);
    ctx.lineTo(tx - 12, 34);
    ctx.lineTo(tx + 12, 34);
    ctx.lineTo(tx + 17, 92);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c73e3a';
    ctx.fillRect(tx - 15.5, 52, 31, 13);
    ctx.fillRect(tx - 14, 76, 28, 12);
    ctx.fillStyle = '#2c2c3e';
    ctx.fillRect(tx - 13, 24, 26, 12);
    ctx.beginPath();
    ctx.moveTo(tx - 16, 24);
    ctx.lineTo(tx, 8);
    ctx.lineTo(tx + 16, 24);
    ctx.closePath();
    ctx.fill();
    // lamp
    const glow = 0.75 + Math.sin(time * 2.4) * 0.12 + level * 0.03;
    ctx.fillStyle = `rgba(255,224,130,${glow})`;
    ctx.shadowColor = '#ffcf5e';
    ctx.shadowBlur = 34;
    ctx.beginPath();
    ctx.arc(VIEW.lampX, VIEW.lampY, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    void surfaceY;
  }

  drawBoat(ctx, time) {
    const bob = Math.sin(time * 1.6) * 3;
    const bx = VIEW.boatX;
    const by = VIEW.surfaceY + bob;
    ctx.fillStyle = '#7a4a2b';
    ctx.beginPath();
    ctx.moveTo(bx - 62, by - 6);
    ctx.lineTo(bx + 66, by - 6);
    ctx.lineTo(bx + 42, by + 20);
    ctx.lineTo(bx - 38, by + 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#96603a';
    ctx.fillRect(bx - 62, by - 12, 128, 8);
    // fisher, big enough to read at thumbnail size
    ctx.fillStyle = '#274b73';
    ctx.beginPath();
    ctx.moveTo(bx - 4, by - 10);
    ctx.lineTo(bx - 1, by - 46);
    ctx.lineTo(bx + 17, by - 46);
    ctx.lineTo(bx + 20, by - 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#274b73';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx + 4, by - 40);
    ctx.lineTo(bx - 26, by - 56);
    ctx.stroke();
    ctx.fillStyle = '#e8b48c';
    ctx.beginPath();
    ctx.arc(bx + 8, by - 58, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(bx + 8, by - 66, 19, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(bx - 2, by - 78, 20, 13);
    // rod, tip is the line anchor
    ctx.strokeStyle = '#3a2a1c';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(bx - 20, by - 52);
    ctx.quadraticCurveTo(bx - 58, by - 84, bx - 88, by - 66);
    ctx.stroke();
    // lantern on the stern
    ctx.fillStyle = '#ffe98a';
    ctx.shadowColor = '#ffd94d';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(bx + 54, by - 26, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  rodTip(time) {
    return { x: VIEW.boatX - 88, y: VIEW.surfaceY - 66 + Math.sin(time * 1.6) * 3 };
  }

  drawDepthRuler(ctx) {
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    for (let d = 0; d <= 500; d += 100) {
      const y = yAtDepth(d);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(158, y);
      ctx.lineTo(176, y);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.fillText(`${d}m`, 180, d === 0 ? y + 16 : d === 500 ? y - 8 : y + 4);
    }
  }

  drawLineAndBait(state, time) {
    const ctx = this.ctx;
    const tip = this.rodTip(time);
    const bait = state.bait;
    if (!bait) return;
    const tension = state.fight ? state.fight.tension : 12;
    const colour = state.fight ? state.fight.colour : 'rgba(240,248,255,0.92)';
    const sag = Math.max(0, 46 - tension * 0.55);
    ctx.strokeStyle = 'rgba(6,24,44,0.55)';
    ctx.lineWidth = (state.fight && state.fight.danger ? 3.4 : 2.4) + 2.2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + bait.x) / 2, (tip.y + bait.y) / 2 + sag, bait.x, bait.y);
    ctx.stroke();
    ctx.strokeStyle = colour;
    ctx.lineWidth = state.fight && state.fight.danger ? 3.4 : 2.4;
    ctx.shadowColor = colour;
    ctx.shadowBlur = state.fight ? 8 : 0;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + bait.x) / 2, (tip.y + bait.y) / 2 + sag, bait.x, bait.y);
    ctx.stroke();
    ctx.shadowBlur = 0;
    if (!state.hookedFish) {
      ctx.fillStyle = '#ffe98a';
      ctx.shadowColor = '#ffd94d';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(bait.x, bait.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,233,138,0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(bait.x, bait.y, 11 + Math.sin(time * 4) * 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    // tension bar beside the line, offset so it never covers line or fish
    if (state.fight) {
      const mx = Math.min(VIEW.w - 52, (tip.x + bait.x) / 2 + 44);
      const my = Math.max(150, Math.min(VIEW.h - 90, (tip.y + bait.y) / 2));
      const cap = state.fight.tensionCap || 100;
      const bh = 92 + Math.max(0, cap - 100) * 0.55; // Endurance literally lengthens the bar
      ctx.fillStyle = 'rgba(6,18,34,0.62)';
      roundRect(ctx, mx - 16, my - bh / 2 - 22, 52, bh + 50, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      roundRect(ctx, mx, my - bh / 2, 12, bh, 6);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,75,62,0.5)';
      roundRect(ctx, mx, my - bh / 2, 12, bh * (22 / cap), 6);
      ctx.fill();
      const fillH = (Math.min(cap, tension) / cap) * bh;
      ctx.fillStyle = colour;
      roundRect(ctx, mx, my + bh / 2 - fillH, 12, fillH, 6);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TENSION', mx + 6, my - bh / 2 - 8);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = '800 11px system-ui, sans-serif';
      ctx.fillText(`${Math.round(state.fight.progress * 100)}% in`, mx + 6, my + bh / 2 + 17);
      if (state.fight.surge > 0) {
        // Colour, fill and label must agree: red RELEASE only in the danger
        // zone; a surge at safe tension is an amber warning, not an alarm.
        ctx.fillStyle = state.fight.danger ? '#ff6b5e' : '#ffb02e';
        ctx.font = '800 13px system-ui, sans-serif';
        ctx.fillText(state.crewTime > 0 ? 'SAILOR!' : state.fight.danger ? 'RELEASE!' : 'SURGING', mx + 6, my + bh / 2 + 33);
      }
    }
  }

  drawBiteRing(state, time) {
    if (!state.bite) return;
    const ctx = this.ctx;
    const { x, y, windowLeft, windowTotal } = state.bite;
    const frac = Math.max(0, windowLeft / windowTotal);
    ctx.strokeStyle = '#ffe98a';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#ffd94d';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(x, y, 16 + frac * 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff7d6';
    ctx.font = '800 21px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BITE! CLICK / SPACE', x, y - 58 - Math.sin(time * 8) * 3);
  }

  drawAim(state) {
    if (!state.aim || state.bait || state.over) return;
    const ctx = this.ctx;
    const { x, y } = state.aim;
    const lit = state.light.contains(x, y);
    ctx.strokeStyle = lit ? 'rgba(255,233,138,0.95)' : 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = lit ? '#ffe98a' : 'rgba(255,255,255,0.75)';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lit ? `${Math.round(depthAtY(y))}m — cast here` : `${Math.round(depthAtY(y))}m — outside the light`, x, y - 26);
  }

  // Floating pickups: sailor, bomb, lucky clover, hook. Bobbing in a
  // glowing bubble so they read as loot, with a plain label underneath.
  drawItems(state, time) {
    const ctx = this.ctx;
    for (const item of state.items || []) {
      const bob = Math.sin(time * 2 + item.seed) * 5;
      const x = item.x; const y = item.y + bob;
      ctx.save();
      ctx.fillStyle = 'rgba(255,240,200,0.16)';
      ctx.strokeStyle = 'rgba(255,224,150,0.85)';
      ctx.lineWidth = 2;
      ctx.shadowColor = 'rgba(255,205,90,0.9)';
      ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(x, y, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      if (item.type === 'bomb') {
        ctx.fillStyle = '#1c2432';
        ctx.beginPath(); ctx.arc(x, y + 3, 12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#8a6b3a'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(x + 3, y - 8); ctx.quadraticCurveTo(x + 12, y - 16, x + 9, y - 20); ctx.stroke();
        ctx.fillStyle = '#ffd94d';
        ctx.beginPath(); ctx.arc(x + 9, y - 20, 3.4 + Math.sin(time * 9) * 1.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath(); ctx.arc(x - 4, y - 1, 3.4, 0, Math.PI * 2); ctx.fill();
      } else if (item.type === 'crew') {
        ctx.lineWidth = 7;
        for (let i = 0; i < 4; i++) {
          ctx.strokeStyle = i % 2 ? '#f4ead8' : '#e85d3a';
          ctx.beginPath(); ctx.arc(x, y, 11, i * Math.PI / 2 + 0.2, (i + 1) * Math.PI / 2 - 0.2); ctx.stroke();
        }
      } else if (item.type === 'clover') {
        ctx.fillStyle = '#35c759';
        for (const [dx, dy] of [[-6,-6],[6,-6],[-6,4],[6,4]]) {
          ctx.beginPath(); ctx.arc(x + dx, y + dy, 6.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = '#1d7a38'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.quadraticCurveTo(x + 2, y + 14, x + 7, y + 17); ctx.stroke();
      } else { // hook
        ctx.strokeStyle = '#e8f1ff'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x, y + 5);
        ctx.quadraticCurveTo(x, y + 15, x - 9, y + 12); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - 9, y + 12); ctx.lineTo(x - 13, y + 4); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y - 16, 3.6, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#fff7d6';
      ctx.font = '800 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(item.label, x, y + 36);
      ctx.restore();
    }
  }


  // The straight-line hook shot: rope from the rod tip to the flying hook.
  drawHookShot(state, time) {
    const shot = state.hookShot;
    if (!shot) return;
    const ctx = this.ctx;
    const tip = this.rodTip(time);
    ctx.save();
    ctx.strokeStyle = 'rgba(240,248,255,0.95)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(shot.x, shot.y); ctx.stroke();
    ctx.translate(shot.x, shot.y);
    ctx.rotate(Math.atan2(shot.vy, shot.vx) + Math.PI / 2);
    ctx.strokeStyle = '#ffe98a'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
    ctx.shadowColor = '#ffd94d'; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 5);
    ctx.quadraticCurveTo(0, 15, -9, 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-9, 12); ctx.lineTo(-13, 4); ctx.stroke();
    ctx.restore();
  }

  drawParticles(particles) {
    const ctx = this.ctx;
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Banner rides high and slim so it never hides the line, cone or fish.
  drawBanner(text, sub) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(5,16,32,0.58)';
    roundRect(ctx, 300, 158, 400, sub ? 74 : 52, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,150,0.4)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#fff7d6';
    ctx.font = '800 27px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, 500, 192);
    if (sub) {
      ctx.font = '600 14.5px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillText(sub, 500, 216);
    }
  }
}
