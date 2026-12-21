// The sample chat. Every reply here is written in advance.

const replies = [
  ['Hi, just to let you know this month’s rent will be three days late. You’ll have the full amount by then.', 'Sorry for the wait, and thanks for bearing with me.'],
  ['Most likely it rose for too long. The dough runs out of strength, then sinks in the oven.', 'Next time, poke it before you bake. If the dent springs back slowly, it’s ready. If it doesn’t spring back at all, you’ve waited too long.'],
  [{ code: '=SUMIF(A:A,"paid",B:B)' }, 'Swap “paid” for any other word in column A and it still works. If Excel complains, use semicolons instead of commas.'],
  ['A little. People read it as “I already told you this.”', 'Try “Sending this again in case it got buried.” Same nudge, no sting.'],
];
const shrug = ['I’m only the website, so I know four answers: the ones in the pictures.', 'The app will be able to help with that one.'];

const log = document.querySelector('.log'), msg = document.querySelector('#msg'), notes = document.querySelectorAll('.asks button');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = ms => new Promise(done => setTimeout(done, calm ? 0 : ms));
let turn = 0;

function add(cls, html = '') {
  const el = document.createElement('div');
  el.className = cls;
  el.innerHTML = html;
  log.append(el);
  log.scrollTop = log.scrollHeight;
  return el;
}

async function ask(text, reply, typed) {
  const me = ++turn;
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
  const row = add('pulse busy', '<img src="icon.svg" alt="Pulse"><div></div>');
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
  if (me === turn) log.removeAttribute('aria-busy');
}

notes.forEach((note, i) => note.addEventListener('click', () => {
  document.querySelector('.win').scrollIntoView({ block: 'nearest' });
  ask(note.querySelector('b').textContent, replies[i]);
}));
document.querySelector('.ask').addEventListener('submit', e => {
  e.preventDefault();
  const text = msg.value.trim();
  if (text) ask(text, shrug, true); else msg.focus();
});
