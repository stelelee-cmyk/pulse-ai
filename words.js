// Two bits of typing: the opening sentence corrects its own typos, and the prompt at the bottom asks something before it’s your turn.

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

const ending = document.querySelector('.turn'), line = ending.querySelector('span'), last = line.textContent;
const others = ['can i freeze eggs', 'is 4 coffees bad', 'what day is it'];
let typing = false;

async function type(text) {
  while (line.textContent) { line.textContent = line.textContent.slice(0, -1); await pause(24); }
  await pause(160);
  for (const c of text) { line.textContent += c; await pause(52); }
}
async function another() {
  if (plain || typing) return;
  typing = true;
  ending.classList.remove('done');
  others.push(others.shift());
  await type(others[0]);
  await pause(1000);
  await type(last);
  ending.classList.add('done');
  typing = false;
}
new IntersectionObserver(([e]) => { if (e.isIntersecting) another(); }, { threshold: .6 }).observe(ending);
ending.addEventListener('pointerenter', another);
