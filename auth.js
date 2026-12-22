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

  // Every page: someone who is logged in gets their account instead of "Log in".
  let known = false;
  try { known = Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k)); } catch {}
  if (known) {
    $$('.me').forEach(el => { el.innerHTML = '<a class="pill" href="account.html">Your account</a>'; });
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

    const mode = () => {
      door.password.autocomplete = isNew() ? 'new-password' : 'current-password';
      bad.textContent = '';
    };
    mode();
    addEventListener('hashchange', () => { mode(); (door.email.value ? door.password : door.email).focus(); });
    $('.peek input').addEventListener('change', e => { door.password.type = e.target.checked ? 'text' : 'password'; });

    door.addEventListener('submit', async e => {
      e.preventDefault();
      const who = { email: door.email.value.trim(), password: door.password.value }, at = document.activeElement;
      bad.textContent = '';
      go.disabled = true;
      const { data, error } = isNew() ? await db.auth.signUp(who) : await db.auth.signInWithPassword(who);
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
    const bad = $('.bad'), out = $('#out'), wanted = $('.wanted');
    if (!db) { bad.textContent = BROKEN; return; }
    const { data: { session } } = await db.auth.getSession();
    if (!session) return location.replace('login.html');

    out.hidden = false;
    out.addEventListener('click', async () => {
      const { error } = await db.auth.signOut({ scope: 'local' });
      if (error) bad.textContent = 'Couldn’t log you out. Check your connection and try again.'; else location.href = './';
    });

    const { data: me, error } = await db.from('profiles').select('plan, wanted_plan').eq('id', session.user.id).single();
    if (error) { bad.textContent = 'Couldn’t load your account. Refresh the page, or log out and in again.'; return; }

    const show = () => {
      $('.email').textContent = session.user.email;
      $('.plan').textContent = NAMES[me.plan];
      wanted.hidden = !me.wanted_plan;
      wanted.querySelector('b').textContent = NAMES[me.wanted_plan] ?? '';
      $('#account dl').hidden = false;
    };
    const want = async plan => {
      const wanted_plan = plan === 'free' || plan === me.plan ? null : plan;
      const { error } = await db.from('profiles').update({ wanted_plan }).eq('id', session.user.id);
      bad.textContent = error ? 'That didn’t save. Try again in a moment.' : '';
      if (!error) me.wanted_plan = wanted_plan;
      show();
    };

    wanted.querySelector('button').addEventListener('click', () => want('free'));
    if (!picked) return show();
    history.replaceState(null, '', location.pathname);
    want(picked);
  })();
}
