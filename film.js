// The film on the front page and beside the login form plays only while it’s on screen.
// Someone who asked their system for less motion gets the still picture, and can press play.

for (const box of document.querySelectorAll('.film')) {
  const film = box.querySelector('video'), button = box.querySelector('.pause');
  let stopped = matchMedia('(prefers-reduced-motion: reduce)').matches, seen = false;

  const update = () => {
    button.setAttribute('aria-pressed', stopped);
    if (stopped || !seen) return film.pause();
    film.play().catch(e => { if (e.name === 'NotAllowedError') { stopped = true; update(); } });
  };

  film.addEventListener('playing', () => film.classList.add('on'));
  button.addEventListener('click', () => { stopped = !stopped; update(); });
  new IntersectionObserver(([box]) => { seen = box.isIntersecting; update(); }).observe(box);
  // a phone turned on its side needs the other cut
  matchMedia('(max-width: 760px)').addEventListener('change', () => { film.load(); update(); });
}
