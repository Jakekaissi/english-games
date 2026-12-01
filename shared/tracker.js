/* Student sign-in + result tracking for english-games.
   Usage in a game page:
     <script src="../shared/tracker.js"></script>
     Tracker.init({game:'Present tenses drills'});
     Tracker.report('A · Simple or continuous', 30, 36, 'Missed: ...');
   Results go to a Google Sheet through a Google Apps Script web app (see teacher/SETUP.md). */
(() => {
  /* ===== Paste your Apps Script web app URL here (ends in /exec) ===== */
  const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwgubCMJghYXfzzrKNVX3jZNgHbH-YYR5j2iX-214Kgc6jZH6sXiLQnuTJ-tchDrjlr/exec';
  /* =================================================================== */

  const KEY = 'eg-student', QKEY = 'eg-queue';
  const ls = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d } catch { return d } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} },
    del(k) { try { localStorage.removeItem(k) } catch {} }
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cleanName = s => s.trim().replace(/\s+/g, ' ').replace(/\b\p{L}/gu, c => c.toUpperCase());

  let game = '', me = ls.get(KEY, null), flushing = false;

  async function post(body) {
    // A plain-string body is sent as text/plain, which Apps Script accepts without a CORS preflight.
    const r = await fetch(SCRIPT_URL, { method: 'POST', body: JSON.stringify(body) });
    return r.json();
  }

  async function flush() {
    if (!SCRIPT_URL || flushing || !me) return;
    const q = ls.get(QKEY, []);
    if (!q.length) return;
    flushing = true;
    try {
      const res = await post({ type: 'results', items: q });
      if (res && res.ok) { ls.set(QKEY, ls.get(QKEY, []).slice(q.length)); toast('Result saved for your teacher ✓') }
      else if (res && res.error) { console.warn('[tracker]', res.error); ls.set(QKEY, ls.get(QKEY, []).slice(q.length)) }
    } catch (e) { console.warn('[tracker] offline, will retry', e) }
    flushing = false;
  }

  /* ---------- UI ---------- */
  const css = `
  .eg-ov{position:fixed;inset:0;z-index:50;display:grid;place-items:center;padding:16px;background:color-mix(in srgb,var(--paper,#f7f1e3) 80%,transparent);backdrop-filter:blur(3px)}
  .eg-card{width:min(440px,100%);background:var(--sheet,#fff);color:var(--ink,#1d2a6b);border:2px solid var(--ink,#1d2a6b);border-radius:18px;padding:28px;box-shadow:8px 8px 0 var(--pink,#ff48b0)}
  .eg-card h2{font-family:Anton,Impact,sans-serif;font-weight:400;font-size:40px;line-height:1;margin:0 0 6px}
  .eg-card p{margin:0 0 18px;color:var(--mut,#4f5a8f);font-weight:500}
  .eg-card label{display:block;font-weight:700;font-size:15px;margin-bottom:14px}
  .eg-card input{display:block;width:100%;margin-top:6px;font:inherit;font-size:18px;padding:10px 14px;border:2px solid var(--ink,#1d2a6b);border-radius:12px;background:var(--sheet,#fff);color:inherit;min-height:50px}
  .eg-card .eg-err{color:var(--bad,#d33);font-weight:700;min-height:1.4em;margin:0 0 10px}
  .eg-card .btn{width:100%}
  .eg-who{display:inline-flex;align-items:center;gap:8px;margin-left:10px;font-weight:700;font-size:14px;background:#fff;color:#1d2a6b;border:2px solid #1d2a6b;border-radius:999px;padding:2px 4px 2px 12px;vertical-align:middle}
  .eg-who button{border:0;background:#1d2a6b;color:#fff;border-radius:999px;padding:3px 10px;font:inherit;font-size:13px;cursor:pointer}
  .eg-toast{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:60;background:var(--ink,#1d2a6b);color:var(--paper,#fff);font-weight:700;padding:10px 18px;border-radius:999px;opacity:0;transition:opacity .25s;pointer-events:none}
  .eg-toast.on{opacity:1}`;

  function toast(msg) {
    let t = document.querySelector('.eg-toast');
    if (!t) { t = document.createElement('div'); t.className = 'eg-toast'; t.setAttribute('role', 'status'); document.body.append(t) }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2200);
  }

  function chip() {
    let host = document.getElementById('who');
    if (!host) { host = document.createElement('div'); host.id = 'who'; host.style.cssText = 'position:fixed;top:8px;right:8px;z-index:40'; document.body.append(host) }
    host.innerHTML = me ? `<span class="eg-who">${esc(me.name)} · ${esc(me.cls)} <button type="button">Log out</button></span>` : '';
    const b = host.querySelector('button');
    if (b) b.onclick = () => { me = null; ls.del(KEY); chip(); login() };
  }

  function login() {
    const ov = document.createElement('div');
    ov.className = 'eg-ov';
    ov.innerHTML = `<form class="eg-card" novalidate>
      <h2>Sign in</h2>
      <p>Type your full name and the class code your teacher gave you. Your scores will be saved for your teacher.</p>
      <label>Your full name<input name="n" maxlength="60" autocomplete="name" required></label>
      <label>Class code<input name="c" maxlength="30" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label>
      <p class="eg-err" aria-live="polite"></p>
      <button class="btn">Start practising</button></form>`;
    document.body.append(ov);
    const f = ov.querySelector('form'), err = ov.querySelector('.eg-err'), btn = ov.querySelector('button');
    f.n.focus();
    f.onsubmit = async e => {
      e.preventDefault();
      const name = cleanName(f.n.value), code = f.c.value.trim().toUpperCase();
      if (name.length < 2 || !name.includes(' ')) { err.textContent = 'Please type your first and last name.'; f.n.focus(); return }
      if (!code) { err.textContent = 'Please type the class code.'; f.c.focus(); return }
      btn.disabled = true; btn.textContent = 'Checking…'; err.textContent = '';
      let cls = code;
      if (SCRIPT_URL) {
        try {
          const r = await post({ type: 'login', name, code, game });
          if (!r.ok) { err.textContent = r.error || 'That class code is not right.'; btn.disabled = false; btn.textContent = 'Start practising'; return }
          cls = r.cls;
        } catch { err.textContent = 'Can’t reach the server. Check your internet and try again.'; btn.disabled = false; btn.textContent = 'Start practising'; return }
      } else console.warn('[tracker] SCRIPT_URL is empty: results are kept on this device only.');
      me = { name, code, cls }; ls.set(KEY, me);
      ov.remove(); chip(); flush();
    };
  }

  window.Tracker = {
    init(opts = {}) {
      game = opts.game || document.title;
      const s = document.createElement('style'); s.textContent = css; document.head.append(s);
      chip();
      if (!me) login(); else flush();
      addEventListener('online', flush);
    },
    report(drill, score, total, details = '') {
      if (!me) return;
      const q = ls.get(QKEY, []);
      q.push({ t: new Date().toISOString(), name: me.name, code: me.code, game, drill, score, total: total ?? '', details: (s => s.length > 900 ? s.slice(0, 897) + '…' : s)(String(details)) });
      ls.set(QKEY, q.slice(-200));
      flush();
    },
    student: () => me,
    url: SCRIPT_URL
  };
})();
