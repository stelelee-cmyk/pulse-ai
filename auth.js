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
    const code = $('#code'), bad = $('.bad'), note = $('.note');
    const next = 'account.html' + (picked ? `?plan=${picked}` : '');
    const SAY = {
      email_address_invalid: 'That email address doesn’t look right.',
      email_address_not_authorized: 'Accounts aren’t open yet. Check back soon.',
      otp_expired: 'That code didn’t work. Check it, or send a new one.',
      over_email_send_rate_limit: 'We can’t send another code just yet. Wait a minute, then try again.',
      over_request_rate_limit: 'Too many tries. Wait a minute, then try again.',
    };

    // The address the code went to sits in the history entry, so a reload keeps it and Back returns to the first step.
    const show = moved => {
      const to = history.state?.email;
      door.hidden = !!to;
      code.hidden = !to;
      code.code.value = bad.textContent = '';
      $('.to').textContent = to ?? '';
      if (moved) (to ? code.code : door.email).focus();
    };
    // Runs one request with the button locked. True when it worked.
    const ask = async (form, request) => {
      const go = form.querySelector('.btn');
      bad.textContent = '';
      go.disabled = true;
      const { error } = await request();
      go.disabled = false;
      if (!error) return true;
      console.error(error);
      bad.textContent = error.name === 'AuthRetryableFetchError' && !error.status ? 'Couldn’t reach the server. Check your connection and try again.'
        : SAY[error.code] ?? 'Something went wrong on our side. Try again in a moment.';
    };
    const send = email => db.auth.signInWithOtp({ email, options: { emailRedirectTo: new URL(next, location).href } });

    door.addEventListener('submit', async e => {
      e.preventDefault();
      const email = door.email.value.trim();
      if (!await ask(door, () => send(email))) return;
      history.pushState({ email }, '');
      show(true);
    });
    code.addEventListener('submit', async e => {
      e.preventDefault();
      const token = code.code.value.replace(/\D/g, '');
      if (await ask(code, () => db.auth.verifyOtp({ email: history.state.email, token, type: 'email' }))) location.replace(next);
      else code.code.select();
    });
    $('#resend').addEventListener('click', async () => {
      if (!await ask(code, () => send(history.state.email))) return;
      code.code.value = '';
      code.code.focus();
      $('#resend').textContent = 'New code sent';
      setTimeout(() => { $('#resend').textContent = 'Send a new code'; }, 4000);
    });
    $('#back').addEventListener('click', () => history.back());
    addEventListener('popstate', () => show(true));

    if (picked && picked !== 'free') {
      note.textContent = `You picked ${NAMES[picked]}. Once you’re in, it’s noted on your account. Nothing is charged.`;
      note.hidden = false;
    }
    show();
    // login.html keeps this locked: a submit before this script runs would put the email in the address bar
    door.querySelector('.btn').disabled = false;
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
