const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = ms => new Promise(done => setTimeout(done, still ? 0 : ms));
const wide = () => document.documentElement.clientWidth;
const small = () => wide() <= 860;

/* ---------- the heart ---------- */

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

function paint(ctx, rows, x, y, colours = PAINT) {
  rows.forEach((row, j) => [...row].forEach((c, i) => {
    if (colours[c]) { ctx.fillStyle = colours[c]; ctx.fillRect(x + i, y + j, 1, 1); }
  }));
}

// look: [-1..1, -1..1], legs: false, or the frame of the walk (0 standing, 1 and 2 striding)
function drawHeart(ctx, look, shut, legs, face = 1) {
  ctx.clearRect(0, 0, 19, 17);
  const lift = legs === false ? 4 : legs ? 1 : 0;
  if (legs !== false) {
    ctx.fillStyle = INK;
    [[6, legs === 1], [11, legs === 2]].forEach(([x, up]) => {
      ctx.fillRect(x, 13, 2, up ? 2 : 4);
      ctx.fillRect(face > 0 ? x : x - 1, up ? 14 : 16, 3, 1);
    });
  }
  paint(ctx, HEART, 1, lift);
  [6, 11].forEach(x => {
    x += look[0];
    const y = 5 + lift + look[1];
    ctx.fillStyle = INK;
    if (shut) return ctx.fillRect(x, y + 1, 2, 1);
    ctx.fillRect(x, y, 2, 3);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x, y, 1, 1);
  });
}

const mouse = { x: innerWidth * .7, y: innerHeight * .4, moved: false };
addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.moved = true; }, { passive: true });
addEventListener('pointerdown', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });

function lookAt(el) {
  const r = el.getBoundingClientRect();
  const dx = mouse.x - (r.left + r.width / 2), dy = mouse.y - (r.top + r.height / 2);
  return [Math.abs(dx) < 50 ? 0 : Math.sign(dx), Math.abs(dy) < 70 ? 0 : Math.sign(dy)];
}

/* ---------- headline ---------- */

const h1 = $('h1');
h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
$$('.line', h1).forEach(line => {
  line.innerHTML = [...line.textContent].map(c => c === ' ' ? ' ' : `<b aria-hidden="true">${c}</b>`).join('');
});
const letters = $$('b', h1);
const stop = letters.at(-1);
const mark = document.createElement('i');
stop.before(mark);

async function beat() {
  if (still) return;
  for (const l of letters) {
    l.classList.add('on');
    setTimeout(() => l.classList.remove('on'), 300);
    await sleep(48);
  }
}

/* ---------- the heart on the taskbar ---------- */

{
  const pet = $('#pet'), cv = $('canvas', pet), say = $('p', pet), ctx = cv.getContext('2d');
  const lines = ['Oh, hello.', 'That tickles.', 'Pick a note. Any note.', 'I live down here.'];
  const floor = () => $('.bar').getBoundingClientRect().top;
  let px, x, y, vx = 0, vy = 0, mode = 'perch', face = 1, goal, said = 0, dip = 0, hush, last = performance.now(), blink = last + 2500, wander = 0;

  const size = () => { px = small() ? 3 : 4; cv.style.width = 19 * px + 'px'; cv.style.height = 17 * px + 'px'; };
  addEventListener('resize', size);
  size();

  const talk = text => {
    clearTimeout(hush);
    say.textContent = text;
    say.hidden = false;
    hush = setTimeout(() => { say.hidden = true; }, 2400);
  };
  const hop = (up, across) => { mode = 'air'; vy = -up; vx = across; };

  cv.addEventListener('click', () => {
    if (mode === 'air') return;
    talk(lines[said++ % lines.length]);
    if (mode === 'walk' && !dip && !still) hop(420, 0);
    beat();
  });

  const settle = () => { stop.style.visibility = ''; mode = 'walk'; };

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    let legs = 0;

    if (mode === 'perch') {
      const r = mark.getBoundingClientRect();
      x = r.left + 9 * px;
      y = r.bottom;
      legs = false;
    } else if (mode === 'air') {
      vy += 2100 * dt;
      x += vx * dt;
      y += vy * dt;
      legs = 1;
      if (y >= floor() && vy > 0) { y = floor(); settle(); }
    } else {
      // stand on the bar, but duck behind it when there's something to read
      const low = { try: 9, answers: 9, end: 20 }[document.body.dataset.at] ?? 0;
      dip = still ? low : dip + Math.max(-40 * dt, Math.min(40 * dt, low - dip));
      y = floor() + Math.round(dip) * px;
      if (!mouse.moved && now > wander) { goal = innerWidth * (small() ? .7 + Math.random() * .22 : .15 + Math.random() * .7); wander = now + 6000; }
      if (mouse.moved) goal = mouse.x;
      goal = Math.max(40, Math.min(innerWidth - 40, goal ?? x));
      const gap = goal - x;
      if (Math.abs(gap) > 70 && !still) {
        face = Math.sign(gap);
        x += face * (Math.abs(gap) > 420 ? 260 : 105) * dt;
        legs = 1 + Math.floor(now / 130) % 2;
      }
      x = Math.max(30, Math.min(innerWidth - 30, x));
    }

    if (now > blink + 130) blink = now + 1800 + Math.random() * 3600;
    drawHeart(ctx, legs > 0 ? [face, 0] : lookAt(cv), now > blink, legs, face);
    pet.style.transform = `translate(${Math.round(x / px) * px}px, ${Math.round(y)}px)`;
    if (!still) requestAnimationFrame(frame);
  }

  document.fonts.ready.then(async () => {
    const r = mark.getBoundingClientRect();
    if (still || r.bottom < 60 || r.bottom > floor()) {
      x = innerWidth * .8;
      settle();
      if (still) for (const type of ['resize', 'scroll']) addEventListener(type, () => frame(performance.now()), { passive: true });
    } else {
      stop.style.visibility = 'hidden';
    }
    requestAnimationFrame(frame);
    if (mode !== 'perch') return;
    await sleep(700);
    await beat();
    await sleep(900);
    x += 4;
    hop(560, small() ? 60 : 150);
    await sleep(500);
    stop.style.visibility = '';
  });
}

/* ---------- say it badly ---------- */

const replies = [
  ['Hi, just to let you know this month’s rent will be three days late. You’ll have the full amount by then.', 'Sorry for the wait, and thanks for bearing with me.'],
  ['Most likely it rose for too long. The dough runs out of strength, then sinks in the oven.', 'Next time, poke it before you bake. If the dent springs back slowly, it’s ready. If it doesn’t spring back at all, you’ve waited too long.'],
  [{ code: '=SUMIF(A:A,"paid",B:B)' }, 'Swap “paid” for any other word in column A and it still works. If Excel complains, use semicolons instead of commas.'],
  ['A little. People read it as “I already told you this.”', 'Try “Sending this again in case it got buried.” Same nudge, no sting.'],
  [{ code: 'list(dict.fromkeys(items))' }, 'A dictionary can’t hold the same key twice, and it remembers the order things went in. One line does both jobs.'],
];
const shrug = ['I’m only the website, so I know five answers and they’re all on the notes.', 'The app will be able to help with that one.'];

{
  const area = $('#try'), log = $('.log'), msg = $('#msg'), notes = $$('.notes button');
  let turn = 0;

  // knock the word "badly" out of line, a block or two at a time
  const bad = $('h2 span', area), off = [1, -2, 2, -1, 3, 0];
  bad.innerHTML = [...bad.textContent].map((c, i) => `<b style="--n:${off[i]}">${c}</b>`).join('');

  const add = (cls, html = '') => {
    const el = document.createElement('div');
    el.className = cls;
    el.innerHTML = html;
    log.append(el);
    log.scrollTop = log.scrollHeight;
    return el;
  };

  async function ask(text, reply, typed) {
    const me = ++turn;
    area.classList.remove('done');
    log.setAttribute('aria-busy', 'true');
    if (!typed) {
      msg.value = '';
      for (const c of text) {
        msg.value += c;
        await sleep(16);
        if (me !== turn) return;
      }
      await sleep(180);
      if (me !== turn) return;
    }
    msg.value = '';
    add('you').textContent = text;
    const row = add('pulse busy', '<img src="heart.svg" alt="Pulse"><div></div>');
    await sleep(750);
    for (const part of reply) {
      const el = document.createElement(part.code ? 'code' : 'p');
      row.lastChild.append(el);
      for (const word of part.code ? [part.code] : part.match(/\S+\s*/g)) {
        el.textContent += word;
        if (me === turn) { log.scrollTop = log.scrollHeight; await sleep(34); }
      }
    }
    row.classList.remove('busy');
    if (me !== turn) return;
    log.removeAttribute('aria-busy');
    area.classList.add('done');
  }

  notes.forEach((note, i) => note.addEventListener('click', () => {
    notes.forEach(n => n.setAttribute('aria-pressed', n === note));
    $('.win').scrollIntoView({ block: 'nearest' });
    ask(note.textContent, replies[i]);
  }));
  $('.say').addEventListener('submit', e => {
    e.preventDefault();
    const text = msg.value.trim();
    if (!text) return msg.focus();
    notes.forEach(n => n.setAttribute('aria-pressed', false));
    ask(text, shrug, true);
  });
}

/* ---------- the hour you're reading this ---------- */

const slots = {
  morning: { at: [8, 14], line: 'The inbox got there first.', what: 'Paste the long email and ask what they actually want from you.' },
  afternoon: { at: [14, 35], line: 'The spreadsheet is winning.', what: 'Say what the column should do in plain words. Get the formula back.' },
  evening: { at: [18, 50], line: 'Three eggs, half a leek, no plan.', what: 'List what’s in the fridge and ask for one dinner. Just the one.' },
  night: { at: [23, 40], line: 'Everyone you’d ask is asleep.', what: 'Ask why the washing machine says E18, or how long rice keeps.' },
};
const slotAt = h => h < 5 || h >= 22 ? 'night' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
const clock = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

{
  const now = $('#now'), picks = $$('.slots button');
  let picked;
  function tell() {
    const d = new Date(), real = slotAt(d.getHours()), slot = picked ?? real, s = slots[slot];
    $('#clock').innerHTML = `${clock.format(d)}<small>${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</small>`;
    if (slot !== real) d.setHours(...s.at);
    $('h2 span', now).textContent = clock.formatToParts(d).filter(p => p.type !== 'dayPeriod').map(p => p.value).join('').trim();
    $('.line', now).textContent = s.line;
    $('.what', now).textContent = s.what;
    now.dataset.slot = slot;
    picks.forEach(b => b.setAttribute('aria-pressed', b.value === slot));
  }
  picks.forEach(b => b.addEventListener('click', () => { picked = b.value; tell(); drawScene(); }));
  setInterval(tell, 5000);
  tell();
}

/* ---------- the desk ---------- */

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

const scene = $('#scene'), sc = scene.getContext('2d');
let sceneTick = 0;

function sizeScene() {
  const dpr = devicePixelRatio || 1, fit = Math.min(Math.floor(wide() / 264), Math.floor($('#now').clientHeight / 128)), s = Math.round((wide() < 560 ? 3 : small() ? 5 : fit) * dpr) / dpr;
  scene.width = Math.ceil(wide() / s);
  scene.height = 128;
  scene.style.width = scene.width * s + 'px';
  scene.style.height = scene.height * s + 'px';
  $('#now').style.setProperty('--scene', scene.style.height);
  drawScene();
}

function drawScene() {
  const slot = $('#now').dataset.slot, c = ROOM[slot], W = scene.width, H = scene.height, t = sceneTick;
  const r = (x, y, w, h, col) => { sc.fillStyle = col; sc.fillRect(Math.round(x), Math.round(y), w, h); };
  const disc = (x, y, rad, col) => { for (let j = -rad; j <= rad; j++) { const w = Math.round(Math.sqrt(rad * rad + rad - j * j)); r(x - w, y + j, w * 2, 1, col); } };
  sc.clearRect(0, 0, W, H);
  const top = H - 30;                       // desk surface
  const ww = Math.min(118, W - 12), wx = Math.max(6, W - 166), wy = 2, wh = 78;

  // window
  r(wx - 1, wy + 3, ww + 5, wh + 2, c.rim);
  r(wx, wy, ww, wh, c.frame);
  const ix = wx + 4, iy = wy + 4, iw = ww - 8, ih = wh - 10;
  sc.save();
  sc.beginPath(); sc.rect(ix, iy, iw, ih); sc.clip();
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
  sc.restore();
  r(ix + Math.round(iw / 2) - 1, iy, 3, ih, c.frame);
  r(ix, iy + 26, iw, 2, c.frame);
  r(wx - 4, wy + wh, ww + 8, 4, c.frame);
  r(wx - 4, wy + wh + 4, ww + 8, 2, c.rim);

  // lamp light on the wall
  const roomy = W > 200, lx = W - 21, on = roomy && c.lit > 0;
  if (on) [38, 28, 18].forEach(rad => disc(lx, top - 30, rad, 'rgba(255,212,81,.12)'));

  // cat, minding the street
  const [fur, stripe] = slot === 'night' ? ['#d9682f', '#a8431f'] : ['#ff8f3f', '#dd5c1f'], kx = wx + 12, ky = wy + wh - 15;
  paint(sc, CAT, kx, ky, { o: fur, s: stripe, p: '#ffc2a8' });
  const swing = [0, 1, 2, 1][Math.floor(t / 3) % 4];
  r(kx + 10, wy + wh, 2, 8, fur); r(kx + 10 + swing, wy + wh + 8, 2, 3, stripe); r(kx + 11 + swing * 2, wy + wh + 11, 2, 2, fur);

  // desk
  r(0, top, W, 9, c.desk); r(0, top, W, 1, c.edge);
  r(0, top + 9, W, 21, c.front); r(0, top + 9, W, 2, c.rim);
  for (let x = W - 64; x > -60; x -= 64) { r(x, top + 11, 1, 19, c.rim); r(x + 27, top + 16, 11, 2, c.edge); }

  // monitor
  const mx = roomy ? W - 106 : W - 70, my = top - 46;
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
    const ex = mx - 31;
    r(ex, top + 1, 9, 5, '#fff8ec'); r(ex - 2, top + 2, 2, 3, '#f3dcb5'); r(ex + 9, top + 1, 7, 5, '#bfe08a'); r(ex + 16, top, 6, 4, '#5da44f'); r(ex + 16, top + 4, 8, 2, '#3b7d3f'); r(ex + 21, top - 2, 4, 3, '#5da44f');
    const ox = ex - 31;
    [2, 10, 17].forEach(x => paint(sc, EGG, ox + x, top - 4, { w: '#fff1df', e: '#eebf9b' }));
    r(ox, top, 24, 6, '#b98a62'); r(ox, top, 24, 1, '#d9ad82'); [0, 8, 15, 23].forEach(x => r(ox + x, top - 1, 1, 2, '#d9ad82')); r(ox + 1, top + 6, 22, 1, c.front);
  }

  if (roomy) {
    // books and a cactus on the far end
    const bx = 10;
    r(bx, top - 1, 40, 6, '#dd3c1c'); r(bx + 3, top - 1, 2, 6, '#ffd451'); r(bx + 39, top, 1, 4, '#fff');
    r(bx + 4, top - 7, 33, 6, '#fff4e6'); r(bx + 30, top - 7, 3, 6, '#ff7a2b');
    r(bx + 2, top - 12, 37, 5, INK); r(bx + 6, top - 12, 1, 5, '#ffa24d');
    paint(sc, CACTUS, bx + 14, top - 30, { g: '#3f9b57', h: '#2a7348', p: '#ff5fa0', r: '#ffa24d', t: '#ff7a2b', s: '#dd3c1c' });
  }

  // lamp
  if (roomy) {
    if (on) r(lx - 24, top, 45, 9, 'rgba(255,212,81,.16)');
    r(lx - 7, top + 2, 15, 3, INK); r(lx - 1, top - 24, 3, 26, INK);
    for (let i = 0; i < 15; i++) r(lx - 6 - Math.floor(i * .55), top - 38 + i, 13 + Math.floor(i * .55) * 2, 1, on ? (i < 2 ? '#ffb21f' : '#ffd451') : '#ff7a2b');
    r(lx - 13, top - 24, 27, 2, on ? '#fff3b0' : '#dd3c1c');
  }
}

addEventListener('resize', sizeScene);
document.fonts.ready.then(sizeScene);
sizeScene();

/* ---------- closing ---------- */

const big = $('#big'), bc = big.getContext('2d');
let bigBlink = 0;
function drawBig() {
  const s = small() ? 13 : Math.max(16, Math.round(wide() / 62));
  big.style.width = 19 * s + 'px';
  big.style.height = 13 * s + 'px';
  bigBlink = (bigBlink + 1) % 30;
  bc.save();
  bc.translate(0, -4);
  drawHeart(bc, lookAt(big), bigBlink === 29, false);
  bc.restore();
}
addEventListener('resize', drawBig);
drawBig();

/* ---------- only animate what's on screen, and keep the taskbar honest ---------- */

const seen = new Set();
new IntersectionObserver(es => es.forEach(e => seen[e.isIntersecting ? 'add' : 'delete'](e.target.id))).observe($('#now'));
new IntersectionObserver(es => es.forEach(e => seen[e.isIntersecting ? 'add' : 'delete'](e.target.id))).observe($('#end'));
if (!still) setInterval(() => {
  sceneTick++;
  if (seen.has('now')) drawScene();
  if (seen.has('end')) drawBig();
}, 140);

const tabs = $$('.bar a[href^="#"]:not(.home)');
const spy = new IntersectionObserver(es => es.forEach(e => {
  const tab = tabs.find(a => a.hash === '#' + e.target.id);
  if (e.isIntersecting) document.body.dataset.at = e.target.id;
  if (still) dispatchEvent(new Event('scroll'));
  if (tab) e.isIntersecting ? tab.setAttribute('aria-current', 'true') : tab.removeAttribute('aria-current');
}), { rootMargin: '-50% 0px -49% 0px' });
$$('section').forEach(s => spy.observe(s));
