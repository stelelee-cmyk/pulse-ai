// The room behind the headline. It keeps the visitor's own hours.

const INK = '#2b0f2e';
const PAINT = { o: INK, y: '#ffd451', l: '#ffa24d', b: '#ff6a1f', s: '#dd3c1c', d: '#98203f' };
const HEART = `
...ooo.....ooo...
.oollloo.oollboo.
.olyyllbobllbbso.
olyyllbbbbbbbbsso
olyllbbbbbbbbbsso
ollbbbbbbbbbbbsso
olbbbbbbbbbbbbsso
olbbbbbbbbbbbssdo
.obbbbbbbbbbssdo.
..obbbbbbbbssdo..
...osbbbbbssdo...
....ossssssdo....
.....ooooooo.....`.trim().split('\n');

function paint(rows, x, y, colours = PAINT) {
  rows.forEach((row, j) => [...row].forEach((c, i) => {
    if (colours[c]) { ctx.fillStyle = colours[c]; ctx.fillRect(x + i, y + j, 1, 1); }
  }));
}

const ROOM = {
  morning: { sky: ['#ff9d7a', '#ffb98a', '#ffd6a0', '#ffeeb8'], far: '#f58d73', near: '#c95a5e', frame: '#fff4e6', rim: '#e0926f', desk: '#a8443a', edge: '#d9694a', front: '#7c2c3a', lit: 0 },
  afternoon: { sky: ['#4fb4ee', '#7ccbf5', '#a9e0fa', '#d3f1fc'], far: '#8fc4dc', near: '#4d86ab', frame: '#ffffff', rim: '#e3b352', desk: '#c9642f', edge: '#ee8b45', front: '#9c4129', lit: 0 },
  evening: { sky: ['#5b2a78', '#a8386f', '#ef5a5a', '#ffb04d'], far: '#a33a63', near: '#471a50', frame: '#ffd3a8', rim: '#a82f2c', desk: '#7a1f38', edge: '#b23b3f', front: '#54152f', lit: .35 },
  night: { sky: ['#0e0a2c', '#17103f', '#231756', '#34206b'], far: '#2a1a55', near: '#0f0826', frame: '#8a5c93', rim: '#270d38', desk: '#4c1c4e', edge: '#74306b', front: '#2d0f36', lit: .55 },
};
const CAT = `
.o.......o...
.oo.....oo...
.opo...opo...
.ooooooooo...
.oossosssoo..
.ooooooooo...
..osssssoo...
..oooooooo...
.oosssssooo..
.oooooooooo..
ooossssssooo.
oooooooooooo.
oossssssssooo
ooooooooooooo
ooooooooooooo`.trim().split('\n');
const CACTUS = `
......p......
.....ggh.....
....ggggh....
....ggggh....
gh..ggggh....
gh..ggggh..gh
gh..ggggh..gh
gggggggghgggh
.gggggggggggh
....ggggh....
....ggggh....
....ggggh....
.rrrrrrrrrrr.
.rttttttttsr.
..tttttttts..
..tttttttts..
...tttttts...
...tttttts...`.trim().split('\n');
const EGG = ['.www.', 'wwwww', 'wwwwe', 'wwwwe', 'wwwee'];

const SLOTS = {
  morning: { at: 8 * 60 + 14, line: 'The inbox got there first.', what: 'Paste the long email and ask what they actually want from you.' },
  afternoon: { at: 14 * 60 + 35, line: 'The spreadsheet is winning.', what: 'Say what the column should do in plain words. Get the formula back.' },
  evening: { at: 18 * 60 + 50, line: 'Three eggs, half a leek, no plan.', what: 'List what’s in the fridge and ask for one dinner. Just the one.' },
  night: { at: 23 * 60 + 40, line: 'Everyone you’d ask is asleep.', what: 'Ask why the washing machine says E18, or how long rice keeps.' },
};
const slotAt = h => h < 5 || h >= 22 ? 'night' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';

const room = document.querySelector('.room'), cv = room.querySelector('canvas'), ctx = cv.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pet = { x: 0, goal: 0, face: 1, legs: 0, look: 0 };
let t = 0, picked, led = false, paused = still;
let gap = 0;                                // hidden on each side until the picture opens to the full width

function drawScene() {
  const slot = room.dataset.slot, c = ROOM[slot], W = cv.width, H = cv.height;
  // on a wide screen the furniture stays together in the middle
  const left = Math.max(gap, (W >> 1) - 141), right = Math.min(W - gap, (W >> 1) + 141), roomy = right - left > 220;
  const r = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  const disc = (x, y, rad, col) => { for (let j = -rad; j <= rad; j++) { const w = Math.round(Math.sqrt(rad * rad + rad - j * j)); r(x - w, y + j, w * 2, 1, col); } };
  ctx.clearRect(0, 0, W, H);
  const top = H - 30;                       // desk surface
  const ww = Math.min(118, right - left - 12), wx = Math.max(left + 6, right - 166), wy = 2, wh = 78;

  // window
  r(wx + 4, wy + 3, ww, wh + 2, c.rim);
  r(wx, wy, ww, wh, c.frame);
  const ix = wx + 4, iy = wy + 4, iw = ww - 8, ih = wh - 10;
  ctx.save();
  ctx.beginPath(); ctx.rect(ix, iy, iw, ih); ctx.clip();
  const band = Math.ceil(ih / c.sky.length);
  c.sky.forEach((col, i) => {
    r(ix, iy + i * band, iw, band, col);
    if (i) for (let x = 0; x < iw; x += 2) { r(ix + x, iy + i * band - 1, 1, 1, col); r(ix + x + 1, iy + i * band - 2, 1, 1, x % 4 ? c.sky[i - 1] : col); }
  });
  if (slot === 'night') {
    [[9, 8], [23, 20], [34, 6], [47, 15], [63, 24], [58, 5], [88, 30], [16, 33], [99, 9]].forEach(([x, y], i) => r(ix + x, iy + y, 1, 1, (t + i * 3) % 11 ? '#fff' : '#8f7ad0'));
    disc(ix + iw - 28, iy + 15, 8, '#ffe9b0');
    disc(ix + iw - 32, iy + 13, 7, c.sky[0]);
  } else {
    const [sx, sy, col] = { morning: [30, 40, '#fff6d6'], afternoon: [iw - 24, 14, '#fff3b0'], evening: [34, 50, '#ffe27a'] }[slot];
    disc(ix + sx, iy + sy, 9, col);
  }
  if (slot === 'afternoon' || slot === 'morning') {
    const cloud = slot === 'morning' ? '#ffe9cf' : '#ffffff', drift = Math.floor(t / 6);
    [[8, 12], [70, 24]].forEach(([x, y], i) => {
      x = ix + (x + drift + i * 9) % (iw + 30) - 24;
      r(x, iy + y, 24, 4, cloud); r(x + 5, iy + y - 3, 12, 3, cloud); r(x + 8, iy + y - 5, 6, 2, cloud);
    });
  }
  [[0, 14, 16], [13, 10, 25], [24, 15, 12], [40, 12, 21], [54, 18, 14], [73, 11, 28], [86, 14, 18], [100, 14, 23]].forEach(([x, w, h]) => r(ix + x, iy + ih - h - 8, w, h + 8, c.far));
  [[-3, 13, 17], [12, 17, 9], [31, 12, 20], [45, 9, 12], [56, 16, 8], [74, 13, 18], [89, 10, 10], [101, 14, 15]].forEach(([x, w, h], n) => {
    r(ix + x, iy + ih - h, w, h, c.near);
    if (c.lit) for (let j = 3; j < h - 1; j += 4) for (let i = 2; i < w - 2; i += 3)
      if ((n * 7 + i * 5 + j * 3) % 10 < c.lit * 10) r(ix + x + i, iy + ih - h + j, 1, 2, '#ffd451');
  });
  ctx.restore();
  r(ix + Math.round(iw / 2) - 1, iy, 3, ih, c.frame);
  r(ix, iy + 26, iw, 2, c.frame);
  r(wx - 4, wy + wh, ww + 8, 4, c.frame);
  r(wx - 4, wy + wh + 4, ww + 8, 2, c.rim);

  // lamp light on the wall
  const lx = right - 21, on = roomy && c.lit > 0;
  if (on) [38, 28, 18].forEach(rad => disc(lx, top - 30, rad, 'rgba(255,212,81,.12)'));

  // cat, minding the street
  const [fur, stripe] = slot === 'night' ? ['#d9682f', '#a8431f'] : ['#ff8f3f', '#dd5c1f'], kx = wx + 12, ky = wy + wh - 15;
  paint( CAT, kx, ky, { o: fur, s: stripe, p: '#ffc2a8' });
  const swing = [0, 1, 2, 1][Math.floor(t / 3) % 4];
  r(kx + 10, wy + wh, 2, 8, fur); r(kx + 10 + swing, wy + wh + 8, 2, 3, stripe); r(kx + 11 + swing * 2, wy + wh + 11, 2, 2, fur);

  // desk
  r(0, top, W, 9, c.desk); r(0, top, W, 1, c.edge);
  r(0, top + 9, W, 21, c.front); r(0, top + 9, W, 2, c.rim);
  for (let x = W - 64; x > -60; x -= 64) { r(x, top + 11, 1, 19, c.rim); r(x + 27, top + 16, 11, 2, c.edge); }

  // monitor
  const mx = right - (roomy ? 106 : 70), my = top - 46;
  r(mx + 26, top - 6, 12, 8, '#1d0a20'); r(mx + 17, top + 1, 30, 3, INK); r(mx + 17, top + 4, 30, 1, c.front);
  r(mx, my, 64, 42, INK); r(mx + 1, my + 1, 62, 1, '#5b3363');
  const sx = mx + 3, sy = my + 3;
  r(sx, sy, 58, 36, slot === 'night' ? '#43204a' : '#fff7ef');
  const dim = slot === 'night' ? '#8c6a94' : '#d9b7a5';
  if (slot === 'morning') {
    r(sx, sy, 15, 36, '#ff7a2b'); [4, 10, 16, 22].forEach((y, i) => r(sx + 3, sy + y, 9, 2, i ? '#ffb98f' : '#fff'));
    [3, 11, 19, 27].forEach((y, i) => { r(sx + 19, sy + y, 4, 4, i === 1 ? '#dd3c1c' : dim); r(sx + 26, sy + y, 26 - i * 4, 2, INK); r(sx + 26, sy + y + 3, 28 - i * 2, 1, dim); });
  } else if (slot === 'afternoon') {
    r(sx, sy, 58, 5, '#ff7a2b');
    for (let x = 0; x <= 58; x += 11) r(sx + x, sy + 5, 1, 31, dim);
    for (let y = 5; y < 36; y += 5) r(sx, sy + y, 58, 1, dim);
    [0, 1, 2, 3, 4, 5].forEach(i => { r(sx + 3, sy + 7 + i * 5, 6, 2, INK); r(sx + 14, sy + 7 + i * 5, 4 + i * 7 % 4, 2, '#b98f7f'); });
    r(sx + 23, sy + 6, 10, 29, '#ffd451'); [0, 1, 2, 3, 4, 5].forEach(i => r(sx + 25, sy + 7 + i * 5, 6, 2, INK));
  } else if (slot === 'evening') {
    disc(sx + 15, sy + 17, 10, INK); disc(sx + 15, sy + 17, 8, '#5b3363'); disc(sx + 14, sy + 17, 5, '#fff'); disc(sx + 15, sy + 16, 2, '#ffb21f'); r(sx + 25, sy + 16, 6, 3, INK);
    [6, 12, 16, 20, 24, 28].forEach((y, i) => r(sx + 35, sy + y, i ? 18 - i % 3 * 4 : 14, i ? 1 : 3, i ? '#b98f7f' : '#dd3c1c'));
  } else {
    r(sx + 30, sy + 4, 24, 6, '#ff7a2b'); r(sx + 33, sy + 6, 17, 1, INK);
    [14, 18, 22].forEach((y, i) => r(sx + 10, sy + y, [36, 40, 22][i], 2, '#fff')); r(sx + 3, sy + 14, 4, 4, '#ff7a2b');
    r(sx + 3, sy + 29, 52, 5, '#fff');
    if (t % 6 < 3) r(sx + 5, sy + 30, 1, 3, '#dd3c1c');
  }
  r(mx - 3, my + 9, 8, 8, '#ffd451'); r(mx - 2, my + 11, 5, 1, INK); r(mx - 2, my + 13, 4, 1, INK);
  r(mx + 58, my + 31, 8, 8, '#ff7a2b'); r(mx + 59, my + 33, 5, 1, INK); r(mx + 59, my + 35, 3, 1, INK);
  r(mx + 10, top + 5, 38, 3, slot === 'night' ? '#8a5c93' : '#fff4e6'); for (let i = 0; i < 18; i++) r(mx + 11 + i * 2, top + 6, 1, 1, c.desk);
  r(mx + 53, top + 5, 5, 3, slot === 'night' ? '#8a5c93' : '#fff4e6');

  // mug, or supper
  const gx = mx - 17, gy = top - 5;
  if (slot !== 'evening') {
  r(gx, gy, 9, 10, '#fff'); r(gx + 7, gy, 2, 10, '#f0cdb8'); r(gx + 9, gy + 2, 3, 1, '#fff'); r(gx + 11, gy + 3, 1, 3, '#fff'); r(gx + 9, gy + 6, 3, 1, '#f0cdb8');
  r(gx + 2, gy + 3, 2, 2, '#ff6a1f'); r(gx + 5, gy + 3, 2, 2, '#ff6a1f'); r(gx + 2, gy + 4, 5, 2, '#ff6a1f'); r(gx + 3, gy + 6, 3, 1, '#ff6a1f'); r(gx + 4, gy + 7, 1, 1, '#ff6a1f');
  [0, 1, 2, 3].forEach(i => r(gx + 3 + ((i + Math.floor(t / 2)) % 2) + (i > 1 ? 1 : 0), gy - 3 - i * 3, 1, 2, i > 2 ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.75)'));
  } else {
    const ox = Math.max(left + 1, mx - 62), ex = ox + 31;
    r(ex, top + 1, 9, 5, '#fff8ec'); r(ex - 2, top + 2, 2, 3, '#f3dcb5'); r(ex + 9, top + 1, 7, 5, '#bfe08a'); r(ex + 16, top, 6, 4, '#5da44f'); r(ex + 16, top + 4, 8, 2, '#3b7d3f'); r(ex + 21, top - 2, 4, 3, '#5da44f');
    [2, 10, 17].forEach(x => paint( EGG, ox + x, top - 4, { w: '#fff1df', e: '#eebf9b' }));
    r(ox, top, 24, 6, '#b98a62'); r(ox, top, 24, 1, '#d9ad82'); [0, 8, 15, 23].forEach(x => r(ox + x, top - 1, 1, 2, '#d9ad82')); r(ox + 1, top + 6, 22, 1, c.front);
  }

  if (roomy) {
    // books and a cactus on the far end
    const bx = left + 10;
    r(bx, top - 1, 40, 6, '#dd3c1c'); r(bx + 3, top - 1, 2, 6, '#ffd451'); r(bx + 39, top, 1, 4, '#fff');
    r(bx + 4, top - 7, 33, 6, '#fff4e6'); r(bx + 30, top - 7, 3, 6, '#ff7a2b');
    r(bx + 2, top - 12, 37, 5, INK); r(bx + 6, top - 12, 1, 5, '#ffa24d');
    paint( CACTUS, bx + 14, top - 30, { g: '#3f9b57', h: '#2a7348', p: '#ff5fa0', r: '#ffa24d', t: '#ff7a2b', s: '#dd3c1c' });
  }

  // lamp
  if (roomy) {
    if (on) r(lx - 24, top, 45, 9, 'rgba(255,212,81,.16)');
    r(lx - 7, top + 2, 15, 3, INK); r(lx - 1, top - 24, 3, 26, INK);
    for (let i = 0; i < 15; i++) r(lx - 6 - Math.floor(i * .55), top - 38 + i, 13 + Math.floor(i * .55) * 2, 1, on ? (i < 2 ? '#ffb21f' : '#ffd451') : '#ff7a2b');
    r(lx - 13, top - 24, 27, 2, on ? '#fff3b0' : '#dd3c1c');
  }

  drawHeart(Math.round(pet.x), top + 9);
}

// y: the floor he stands on
function drawHeart(x, y) {
  const lift = pet.legs ? 1 : 0;
  ctx.fillStyle = INK;
  [[6, pet.legs === 1], [11, pet.legs === 2]].forEach(([leg, up]) => {
    ctx.fillRect(x + leg, y - 4, 2, up ? 2 : 4);
    ctx.fillRect(x + (pet.face > 0 ? leg : leg - 1), y - (up ? 3 : 1), 3, 1);
  });
  paint(HEART, x + 1, y - 17 + lift);
  [6, 11].forEach(eye => {
    eye += x + pet.look;
    ctx.fillStyle = INK;
    if (t % 27 === 26) return ctx.fillRect(eye, y - 11 + lift, 2, 1);
    ctx.fillRect(eye, y - 12 + lift, 2, 3);
    ctx.fillStyle = '#fff';
    ctx.fillRect(eye, y - 12 + lift, 1, 1);
  });
}

function size() {
  const dpr = devicePixelRatio || 1, w = room.clientWidth, side = -parseFloat(getComputedStyle(room).marginLeft) || 0;
  const s = Math.round(Math.min(innerHeight < 800 ? 3 : 9, Math.max(3, Math.floor((w - 2 * side) / 302))) * dpr) / dpr;
  cv.width = Math.ceil(w / s);
  cv.height = 128;
  gap = Math.ceil(side / s);
  if (!pet.x) pet.x = pet.goal = Math.max(gap + 40, (cv.width >> 1) - 70);
  cv.style.width = cv.width * s + 'px';
  cv.style.height = cv.height * s + 'px';
  room.style.setProperty('--scene', cv.style.height);
  drawScene();
}

const clock = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const face = min => clock.formatToParts(new Date(2000, 0, 1, 0, min)).filter(p => p.type !== 'dayPeriod').map(p => p.value).join('').trim();
const picks = room.querySelectorAll('.slots [value]'), tellBox = room.querySelector('.tell');
let shown, said, lap = 0, passing = false;

// words come in one after another
function speak(el, text) {
  el.replaceChildren(...text.split(' ').flatMap((word, i) => {
    const span = document.createElement('span');
    span.className = 'in';
    span.style.animationDelay = i * 60 + 'ms';
    span.textContent = word;
    return i ? [' ', span] : [span];
  }));
}

// one minute of the day: the clock, and the light in the room
function light(min) {
  shown = min % 1440;
  const slot = slotAt(Math.floor(shown / 60));
  if (tellBox) tellBox.querySelector('.clock').textContent = `It’s ${face(shown)}.`;
  if (slot !== room.dataset.slot) { room.dataset.slot = slot; drawScene(); }
}

// Pick another time and the hours run past until it gets there.
function tell(picking) {
  if (passing && !picking) return;
  const d = new Date(), now = slotAt(d.getHours()), slot = picked ?? now;
  const to = slot === now ? d.getHours() * 60 + d.getMinutes() : SLOTS[slot].at;
  const start = shown ?? to, wait = (to - start + 1440) % 1440, me = ++lap;
  picks.forEach(b => b.setAttribute('aria-pressed', b.value === slot));
  const words = () => tellBox && ['line', 'what'].forEach(k => speak(tellBox.querySelector('.' + k), SLOTS[slot][k]));
  const settle = () => {
    passing = false;
    light(to);
    tellBox?.classList.remove('passing');
    if (said !== slot) words();
    said = slot;
  };
  if (still || wait < 2) return settle();
  passing = true;
  said = null;
  tellBox?.classList.add('passing');
  words();                                  // still hidden, but the heading takes its new width now and not when the clock stops
  const t0 = performance.now(), ms = 500 + wait;
  requestAnimationFrame(function step(at) {
    if (me !== lap) return;
    const k = Math.min(1, Math.max(0, at - t0) / ms);
    if (k === 1) return settle();
    light(Math.round(start + wait * k * k * (3 - 2 * k)));
    requestAnimationFrame(step);
  });
}

function tick() {
  t++;
  if (!led && t % 40 === 0) pet.goal = gap + Math.random() * (cv.width - 2 * gap);
  const way = Math.max(gap + 2, Math.min(cv.width - gap - 22, pet.goal)) - pet.x;
  pet.legs = Math.abs(way) < 3 ? 0 : 1 + t % 2;
  if (pet.legs) { pet.face = Math.sign(way); pet.x += pet.face * 2; }
  pet.look = pet.legs ? pet.face : 0;
  drawScene();
}

picks.forEach(b => b.addEventListener('click', () => { picked = b.value; tell(true); }));
const stop = room.querySelector('.pause');
stop?.addEventListener('click', () => { paused = !paused; stop.setAttribute('aria-pressed', paused); });
room.addEventListener('pointermove', e => {
  led = e.pointerType === 'mouse';
  if (led) pet.goal = (e.clientX - cv.getBoundingClientRect().left) / cv.clientWidth * cv.width - 9;
});
room.addEventListener('pointerleave', () => { led = false; });

size();
tell();
new ResizeObserver(size).observe(room);
setInterval(() => { tell(); if (still) drawScene(); }, 5000);
let seen;
new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(room);
setInterval(() => seen && !paused && tick(), 140);
