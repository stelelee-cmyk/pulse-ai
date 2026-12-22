// The block between the two hands: the Pulse sign, solid and turning.

// The block is 2 wide. Corner radius, half its depth, bevel, height of the raised sign.
const ROUND = .44, HALF = .19, BEVEL = .06, RAISED = .06;
const FACE = [216, 88, 44], SIDE = [196, 70, 32], LIGHT = [-.36, -.6, .71], GLINT = [-.195, -.324, .926];

const rim = [[1, -1], [1, 1], [-1, 1], [-1, -1]].flatMap(([x, y], corner) => Array.from({ length: 17 }, (_, i) => {
  const a = (corner - 1 + i / 16) * Math.PI / 2, nx = Math.cos(a), ny = Math.sin(a);
  return { x: x * (1 - ROUND) + nx * ROUND, y: y * (1 - ROUND) + ny * ROUND, nx, ny };
}));
const ring = (z, inset) => rim.map(p => [p.x - p.nx * inset, p.y - p.ny * inset, z]);
const rings = [ring(HALF, BEVEL), ring(HALF - BEVEL, 0), ring(BEVEL - HALF, 0), ring(-HALF, BEVEL)];

// the strokes of icon.svg as outlines with round ends
const stroke = (x0, y0, x1, y1) => {
  const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2;
  return Array.from({ length: 18 }, (_, i) => {
    const t = a + (i - (i > 8)) * Math.PI / 8, [x, y] = i > 8 ? [x1, y1] : [x0, y0];
    return [(x + Math.cos(t) * 1.45 - 16) / 16, (y + Math.sin(t) * 1.45 - 16) / 16];
  });
};
const SIGN = [stroke(8.4, 10, 14.3, 16.2), stroke(8.4, 22.4, 14.3, 16.2), stroke(17, 22.4, 24.1, 22.4)];

function drawTile(pen, size, angle) {
  const unit = size / 2.4, c = Math.cos(angle), s = Math.sin(angle);
  // spin, then lean: seen a little from above
  const turn = ([x, y, z]) => {
    const X = x * c + z * s, Z = z * c - x * s, Y = y * .985 - Z * .174;
    return [X * .998 - Y * .06, X * .06 + Y * .998, Z * .985 + y * .174];
  };
  const spot = p => { const [x, y, z] = turn(p), k = unit * 6 / (6 - z); return [size / 2 + x * k, size / 2 + y * k]; };
  const fill = (pts, colour) => {
    pen.beginPath();
    for (const p of pts) pen.lineTo(...p);
    pen.closePath();
    pen.fillStyle = pen.strokeStyle = colour;
    pen.fill();
    pen.stroke();                 // covers the hairline between neighbours
  };
  const lit = (base, normal) => {
    const n = turn(normal), len = Math.hypot(...n), dot = l => Math.max(0, (n[0] * l[0] + n[1] * l[1] + n[2] * l[2]) / len);
    return `rgb(${base.map(v => v * (.5 + .62 * dot(LIGHT)) + 60 * dot(GLINT) ** 80)})`;
  };
  // the block is convex, so whatever faces us is in view and nothing needs sorting
  const facing = pts => pts.reduce((sum, [x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; return sum + x * v - u * y; }, 0) / unit ** 2;

  pen.clearRect(0, 0, size, size);
  pen.lineWidth = 1;
  const flat = rings.map(r => r.map(spot));
  for (let r = 0; r < 3; r++) rim.forEach((p, i) => {
    const j = (i + 1) % rim.length, q = rim[j], side = [flat[r + 1][i], flat[r + 1][j], flat[r][j], flat[r][i]];
    if (facing(side) > 0) fill(side, lit(SIDE, [p.nx + q.nx, p.ny + q.ny, 2 * (1 - r)]));
  });
  for (const z of [1, -1]) {
    const face = flat[z > 0 ? 0 : 3], seen = facing(face) * z;
    if (seen <= 0) continue;
    fill(face, lit(FACE, [0, 0, z]));
    const up = RAISED * Math.min(1, seen / 2);        // flat when edge-on, so the sign never pops in
    for (let k = 0; k <= 5; k++) for (const bar of SIGN)
      fill(bar.map(([x, y]) => spot([x * z, y, z * (HALF + up * k / 5)])), k < 5 ? '#8a2f12' : '#fffaf4');
  }
}

document.querySelectorAll('.reach').forEach(box => {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d'), stop = box.querySelector('.pause');
  canvas.className = 'tile';
  box.querySelector('.tile').replaceWith(canvas);
  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches, seen = false, angle = paused ? -.45 : -1.2, speed = 1, last = 0, next;

  const draw = () => drawTile(pen, canvas.width, angle);
  function frame(now) {
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0;
    last = now;
    speed += (1 - speed) * dt * 1.4;
    angle += dt * speed * (1.5 - .8 * Math.cos(2 * angle));      // lingers when the sign faces you
    draw();
    next = requestAnimationFrame(frame);
  }
  function run() {
    cancelAnimationFrame(next);
    last = 0;
    if (seen && !paused) next = requestAnimationFrame(frame);
  }
  new ResizeObserver(() => { canvas.width = canvas.height = Math.round(canvas.clientWidth * devicePixelRatio); draw(); }).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(box);
  canvas.addEventListener('pointerenter', () => { speed = 8; });
  stop.addEventListener('click', () => {
    paused = !paused;
    stop.setAttribute('aria-pressed', paused);
    box.classList.toggle('paused', paused);
    run();
  });
});
