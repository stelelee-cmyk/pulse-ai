// Where accounts live. Both values are public by design: what a visitor can read
// or change is decided by the rules in supabase/schema.sql.
const SUPABASE_URL = 'https://btmsmiomzbxdnqeozchd.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Z1rFlSVNR7e9FOIVlOJxLg_Ogh_w4mC';

{
  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  const NAMES = { free: 'Free', pro: 'Pro', max: 'Max' };
  const asked = new URLSearchParams(location.search).get('plan');
  const picked = Object.hasOwn(NAMES, asked) ? asked : null;
  const db = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY);
  const BROKEN = 'This page didn’t load properly. Refresh it and try again.';

  // Fills a circle with someone's picture, or with the first letter of their name until they add one.
  const draw = (face, name, photo) => {
    const inside = document.createElement(photo ? 'img' : 'b');
    if (photo) { inside.src = photo; inside.alt = ''; } else inside.textContent = [...name][0].toUpperCase();
    face.replaceChildren(inside);
    face.hidden = false;
  };

  // Every page: someone who is logged in gets their account instead of "Log in".
  // Their name and picture are kept here too, so the top of the page can show them without asking the server.
  const MINE = 'pulse-profile';
  let known = false;
  try { known = Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k)); } catch {}
  if (known) {
    $$('.me').forEach(el => { el.innerHTML = '<a class="pill" href="account.html">Your account</a>'; });
    try {
      const { name, photo } = JSON.parse(localStorage.getItem(MINE)), pill = $('.top .me .pill'), face = document.createElement('span'), label = document.createElement('span');
      face.className = 'face';
      face.ariaHidden = true;
      draw(face, name, photo);
      label.textContent = name;
      pill.replaceChildren(face, label);
      pill.classList.add('who');
      pill.title = 'Your account';
    } catch {}                           // no name yet, or a page without that link: it stays "Your account"
    $$('.start').forEach(a => { a.textContent = 'Your account'; a.href = 'account.html'; });
    $$('[data-plan]').forEach(a => { a.href = `account.html?plan=${a.dataset.plan}`; });
  }

  const door = $('#door');
  if (door && !db) $('.bad').textContent = BROKEN;
  if (door && db) {
    const go = $('#door .btn'), bad = $('.bad'), note = $('.note');
    const next = 'account.html' + (picked ? `?plan=${picked}` : '');
    const isNew = () => location.hash === '#new';
    const SAY = {
      invalid_credentials: 'That email and password don’t match.',
      user_already_exists: 'There’s already an account with that email. Log in instead.',
      validation_failed: 'Check the email address, and keep the password to 72 characters or fewer.',
      weak_password: 'Pick a longer password, or one that’s harder to guess.',
      over_request_rate_limit: 'Too many tries. Wait a minute, then try again.',
    };

    const name = door.elements.name;   // door.name would be the form's own name

    const mode = () => {
      door.password.autocomplete = isNew() ? 'new-password' : 'current-password';
      name.disabled = !isNew();          // a hidden field that must be filled in would block logging in
      bad.textContent = '';
    };
    mode();
    addEventListener('hashchange', () => { mode(); ([name, door.email].find(i => !i.disabled && !i.value) ?? door.password).focus(); });
    $('.peek input').addEventListener('change', e => { door.password.type = e.target.checked ? 'text' : 'password'; });

    door.addEventListener('submit', async e => {
      e.preventDefault();
      const who = { email: door.email.value.trim(), password: door.password.value }, at = document.activeElement;
      bad.textContent = '';
      go.disabled = true;
      const { data, error } = isNew() ? await db.auth.signUp({ ...who, options: { data: { name: name.value.trim() } } }) : await db.auth.signInWithPassword(who);
      if (data.session) return location.replace(next);
      go.disabled = false;
      at.focus();
      if (error) console.error(error);
      bad.textContent = !error ? 'Almost there. Open the link we just sent to your email.'
        : error.name === 'AuthRetryableFetchError' && !error.status ? 'Couldn’t reach the server. Check your connection and try again.'
        : SAY[error.code] ?? 'Something went wrong on our side. Try again in a moment.';
    });

    if (picked && picked !== 'free') {
      note.textContent = `You picked ${NAMES[picked]}. Once you’re in, it’s noted on your account. Nothing is charged.`;
      note.hidden = false;
    }
    // login.html keeps this locked: a submit before this script runs would put the password in the address bar
    go.disabled = false;
    db.auth.getSession().then(({ data }) => { if (data.session) location.replace(next); });
  }

  if ($('#account')) (async () => {
    const bad = $('.bad'), out = $('#out'), wanted = $('.wanted'), rename = $('#rename'), saved = $('#rename [role=status]');
    if (!db) { bad.textContent = BROKEN; return; }
    const { data: { session } } = await db.auth.getSession();
    if (!session) return location.replace('login.html');

    out.hidden = false;
    out.addEventListener('click', async () => {
      const { error } = await db.auth.signOut({ scope: 'local' });
      if (error) { bad.textContent = 'Couldn’t log you out. Check your connection and try again.'; return; }
      try { localStorage.removeItem(MINE); } catch {}
      location.href = './';
    });

    const { data: me, error } = await db.from('profiles').select('name, photo, plan, wanted_plan').eq('id', session.user.id).single();
    if (error) { bad.textContent = 'Couldn’t load your account. Refresh the page, or log out and in again.'; return; }

    const show = () => {
      $('h1').textContent = me.name ?? 'Your account';
      $('.email').textContent = session.user.email;
      draw($('.face'), me.name ?? session.user.email, me.photo);
      $('#nophoto').hidden = !me.photo;
      try { localStorage.setItem(MINE, JSON.stringify({ name: me.name, photo: me.photo })); } catch {}
      $('.plan').textContent = NAMES[me.plan];
      wanted.hidden = !me.wanted_plan;
      wanted.querySelector('b').textContent = NAMES[me.wanted_plan] ?? '';
      $('#account dl').hidden = false;
    };
    const save = async change => {
      const { error } = await db.from('profiles').update(change).eq('id', session.user.id);
      if (error) console.error(error);
      bad.textContent = error ? 'That didn’t save. Try again in a moment.' : '';
      if (!error) Object.assign(me, change);
      show();
      return !error;
    };
    const want = plan => save({ wanted_plan: plan === 'free' || plan === me.plan ? null : plan });

    // A square cut from the picture, small enough to be kept in the profile itself.
    const shrink = async file => {
      const pic = new Image(), c = document.createElement('canvas'), pen = c.getContext('2d');
      pic.src = URL.createObjectURL(file);
      await pic.decode();                // an <img> also turns phone photos the right way up
      const { naturalWidth: w, naturalHeight: h } = pic, side = Math.min(w, h);
      c.width = c.height = 256;
      pen.fillStyle = '#fff';
      pen.fillRect(0, 0, 256, 256);
      pen.imageSmoothingQuality = 'high';
      pen.drawImage(pic, (w - side) / 2, (h - side) / 3, side, side, 0, 0, 256, 256);   // faces sit above the middle
      URL.revokeObjectURL(pic.src);
      return c.toDataURL('image/jpeg', .85);
    };

    rename.elements.name.value = me.name ?? '';
    rename.addEventListener('input', () => { saved.textContent = ''; });
    rename.addEventListener('submit', async e => {
      e.preventDefault();
      saved.textContent = await save({ name: rename.elements.name.value.trim() }) ? 'Saved' : '';
    });
    $('#photo').addEventListener('change', async e => {
      const [file] = e.target.files;
      e.target.value = '';               // so the same file can be picked again
      if (!file) return;
      const photo = await shrink(file).catch(() => null);
      if (photo) save({ photo }); else bad.textContent = 'That file didn’t open as a picture. Try a JPG or a PNG.';
    });
    $('#nophoto').addEventListener('click', async () => { if (await save({ photo: null })) $('#photo').focus(); });   // the button itself is gone now
    wanted.querySelector('button').addEventListener('click', () => want('free'));
    if (!picked) return show();
    history.replaceState(null, '', location.pathname);
    want(picked);
  })();
}
