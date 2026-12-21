// Two bits of lettering: the opening sentence corrects its own typos, and the name at the bottom has a pulse.

const plain = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause = ms => new Promise(done => setTimeout(done, ms));

(async () => {
  if (plain) return;
  await pause(1100);
  for (const word of document.querySelectorAll('.fix')) {
    const right = word.textContent;
    let now = word.dataset.now, same = 0;
    while (now[same] === right[same]) same++;
    word.classList.add('caret');
    await pause(130);
    while (now.length > same) { word.dataset.now = now = now.slice(0, -1); await pause(28); }
    while (now !== right) { word.dataset.now = now = right.slice(0, now.length + 1); await pause(48); }
    await pause(90);
    word.classList.remove('caret');
    delete word.dataset.now;
  }
})();

const NAME = `
######..##...##.##.....######.######....#####..##
##...##.##...##.##....##......##.......##...##.##
##...##.##...##.##....##......##.......##...##.##
######..##...##.##.....#####..#####....#######.##
##......##...##.##.........##.##.......##...##.##
##......#######.######.....##.##.......##...##.##
##.......#####..######.######.######...##...##.##`.trim().split('\n');
// how far a column jumps, in tenths of a block, as the beat passes under it
const BEAT = [0, 1, 3, 4, 2, 0, -3, 6, 18, 11, -5, -2, 0, 2, 4, 5, 3, 1, 0];
const cols = NAME[0].length;

const beat = document.querySelector('.beat'), pen = beat.getContext('2d');
let block, from = 0, since = null;

function drawName(front) {
  pen.clearRect(0, 0, beat.width, beat.height);
  const edge = Math.max(1, Math.round(block / 9));
  for (let x = 0; x < cols; x++) {
    const jump = BEAT[Math.floor(front - Math.abs(x - from))] ?? 0, lift = Math.round(jump * block / 10);
    NAME.forEach((row, y) => {
      if (row[x] !== '#') return;
      const X = x * block, Y = (y + 2) * block - lift, size = block - edge;
      pen.fillStyle = jump > 5 ? '#ffa24d' : '#dd3c1c'; pen.fillRect(X, Y, size, size);
      pen.fillStyle = jump > 5 ? '#ffd451' : '#ff6a1f'; pen.fillRect(X, Y, size - edge, size - edge);
    });
  }
}
function frame(now) {
  const front = (now - since) / 26;
  if (front > cols + BEAT.length) { since = null; return drawName(-1); }
  drawName(front);
  requestAnimationFrame(frame);
}
function thump(x) {
  if (plain || since !== null) return;
  from = x;
  since = performance.now();
  requestAnimationFrame(frame);
}

new ResizeObserver(([e]) => {
  const dpr = devicePixelRatio || 1;
  block = Math.floor(e.contentRect.width * dpr / cols);
  beat.width = cols * block;
  beat.height = Math.ceil(9.6 * block);     // two blocks of room above the name to jump, half of one below
  beat.style.width = beat.width / dpr + 'px';
  drawName(-1);
}).observe(beat.parentElement);
new IntersectionObserver(([e]) => { if (e.isIntersecting) thump(0); }, { threshold: .6 }).observe(beat);
beat.addEventListener('pointermove', e => thump(Math.floor(e.offsetX / beat.clientWidth * cols)));
beat.addEventListener('pointerdown', e => thump(Math.floor(e.offsetX / beat.clientWidth * cols)));
