/* MOZLYT customer account panel for a shop page.
   Adds a slide-in panel (sign in, create account, my orders with tracking, my details, help on WhatsApp)
   to a page that already has its own look. It never changes the page itself or how people buy.
   Use: MZAccount.init({slug:'mozlyt-gh', name:'MOZLYT', whatsapp:'233538729743', button:'#mzAcct'}) */
(function () {
  var cfg = null, ACC = null, AT = 'home', AM = 'in', built = false, BK = null, BF = 'all', HS = 'menu', CREF = '', chatT = null;
  var ST = { 'new': 'Received', confirmed: 'Confirmed', paid: 'Paid', delivered: 'Delivered', cancelled: 'Cancelled' };
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return MZ.esc(s); }
  function wa(t) { return cfg.whatsapp ? 'https://wa.me/' + MZ.phoneIntl(cfg.whatsapp) + '?text=' + encodeURIComponent(t) : ''; }
  function first(n) { return String(n || '').trim().split(/\s+/)[0] || ''; }
  function busy(b, on, label) { if (!b) return; b.disabled = on; if (on && label) { b.dataset.l = b.textContent; b.textContent = label; } else if (!on && b.dataset.l) { b.textContent = b.dataset.l; delete b.dataset.l; } }
  function note(t, ty) { var n = $('#mzaNote'); if (n) n.innerHTML = t ? '<div class="mza-msg ' + (ty || 'err') + '">' + esc(t) + '</div>' : ''; }
  function toast(t) { var d = document.createElement('div'); d.className = 'mza-toast'; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2200); }

  function css() {
    if ($('#mza-css')) return;
    var s = document.createElement('style'); s.id = 'mza-css';
    s.textContent = '.mza{position:fixed;inset:0;z-index:300;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1C2421}.mza[hidden]{display:none}' +
      '.mza-bg{position:absolute;inset:0;background:rgba(20,30,26,.5)}.mza-p{position:absolute;right:0;top:0;bottom:0;width:min(440px,100%);background:#fff;padding:18px;overflow-y:auto;box-shadow:-10px 0 40px rgba(0,0,0,.2)}' +
      '.mza-top{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:0 0 12px}.mza-top h3{margin:0;font:700 20px Georgia,serif}' +
      '.mza button,.mza a{font-family:inherit}.mza-x{border:1px solid #E2E0DB;background:#fff;border-radius:10px;padding:9px 14px;font-weight:600;font-size:14px;cursor:pointer;color:#1C2421}' +
      '.mza-tabs button{font-size:13px!important;padding:9px 2px!important}.mza-chat{height:300px;overflow-y:auto;border:1px solid #E2E0DB;border-radius:12px;padding:10px;margin:8px 0;display:flex;flex-direction:column;gap:8px;background:#F5F7F4}.mza-b{max-width:82%;padding:9px 12px;border-radius:14px;font-size:14.5px;line-height:1.4;word-break:break-word}.mza-b small{display:block;margin-top:3px;font-size:11.5px;opacity:.7}.mza-b.u{align-self:flex-end;background:#0F4C3A;color:#fff}.mza-b.a{align-self:flex-start;background:#fff;border:1px solid #E2E0DB;color:#1C2421}' +
      '.mza-sub{margin:0 0 12px;color:#5C6864;font-size:14.5px;line-height:1.5}' +
      '.mza label{display:grid;gap:5px;font-weight:600;font-size:14px;margin:0 0 12px}.mza input{padding:12px;border:1.5px solid #E2E0DB;border-radius:10px;font-size:16px;width:100%;box-sizing:border-box;color:#1C2421;background:#fff}.mza input:disabled{background:#f1f4f2;color:#5C6864}' +
      '.mza input:focus{outline:none;border-color:#0F4C3A;box-shadow:0 0 0 3px rgba(15,76,58,.15)}' +
      '.mza-btn{display:flex;align-items:center;justify-content:center;width:100%;box-sizing:border-box;padding:13px 16px;border:0;border-radius:10px;background:#0F4C3A;color:#fff;font-weight:700;font-size:16px;cursor:pointer;text-decoration:none}.mza-btn:hover{background:#0F4C3A}.mza-btn:disabled{opacity:.6}' +
      '.mza-btn.wa{background:#E8F5EE;color:#0F4C3A;border:1.5px solid #9fd3b6}.mza-btn.sm{width:auto;padding:9px 14px;font-size:14px}.mza-btn.ghost{background:#fff;color:#1C2421;border:1.5px solid #E2E0DB}' +
      '.mza-link{background:none;border:0;color:#0F4C3A;font-weight:600;font-size:14px;text-decoration:underline;cursor:pointer;padding:6px 0}' +
      '.mza-soc{margin-top:16px}.mza-soc .or{display:flex;align-items:center;gap:10px;color:#6b7a8c;font-size:13px;margin-bottom:10px}.mza-soc .or:before,.mza-soc .or:after{content:"";flex:1;border-top:1px solid #E2E0DB}.mza-sb{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;background:#fff;border:1.5px solid #E2E0DB;border-radius:12px;padding:12px;margin-bottom:8px;font:600 15px inherit;font-family:inherit;color:#1C2421;cursor:pointer;min-height:48px}.mza-sb:hover{border-color:#0F4C3A}.mza-p{display:flex;flex-direction:column}#mzaBody{flex:1;display:flex;flex-direction:column}#mzaPane{flex:1}.mza-nav{position:sticky;bottom:-18px;margin:14px -18px -18px!important;padding:8px 12px calc(10px + env(safe-area-inset-bottom));background:#fff;border-top:1px solid #E2E0DB;z-index:2;margin-top:auto!important}.mza-nav button{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 2px;font-size:12px;min-height:62px}.mza-nav svg{width:22px;height:22px}.mza-tabs{display:flex;gap:6px;margin:0 0 12px}.mza-tabs button{flex:1;padding:9px 6px;border:1.5px solid #E2E0DB;background:#fff;color:#1C2421;border-radius:10px;font-weight:600;font-size:14px;cursor:pointer}.mza-tabs button.on{background:#1C2421;color:#fff;border-color:#1C2421}' +
      '.mza-card{background:#fff;border:1px solid #E2E0DB;border-radius:12px;padding:12px 14px;margin:0 0 10px;display:grid;gap:7px}.mza-card .m{color:#5C6864;font-size:13.5px}.mza-card .h{display:flex;justify-content:space-between;gap:8px;align-items:center}' +
      '.mza-tag{display:inline-block;padding:3px 10px;border-radius:99px;background:#E8F5EE;color:#0F4C3A;font-weight:700;font-size:12.5px}.mza-tag.bad{background:#FDE8E8;color:#a32121}.mza-tag.warn{background:#FFF4D6;color:#7a5a00}' +
      '.mza-trk{display:flex;align-items:center;gap:0;margin:4px 0 2px}.mza-trk i{flex:1;height:4px;background:#e1e8e3;border-radius:4px}.mza-trk i.on{background:#0F4C3A}.mza-trk b{width:14px;height:14px;border-radius:50%;background:#e1e8e3;flex:none}.mza-trk b.on{background:#0F4C3A}' +
      '.mza-trkl{display:flex;justify-content:space-between;font-size:12.5px;color:#5C6864}.mza-trkl .on{color:#0F4C3A;font-weight:700}' +
      '.mza-msg{padding:11px 13px;border-radius:10px;font-size:14.5px;margin:0 0 12px}.mza-msg.ok{background:#E8F5EE;color:#0F4C3A}.mza-msg.err{background:#FDE8E8;color:#8a1c1c}' +
      '.mza-empty{text-align:center;color:#5C6864;padding:26px 10px}.mza-eye{position:relative;display:block}.mza-eye button{position:absolute;right:6px;top:50%;transform:translateY(-50%);border:0;background:none;color:#0F4C3A;font-weight:700;font-size:13px;padding:8px;cursor:pointer}' +
      '.mza-toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:#1C2421;color:#fff;padding:11px 18px;border-radius:99px;font-size:14.5px;z-index:400}';
    document.head.appendChild(s);
    var d = document.createElement('style'); d.id = 'mza-dark';
    d.textContent = '.mza{color:#1C2421}.mza-bg{background:rgba(28,36,33,.5)}.mza-p{box-sizing:border-box;background:#F8F7F4;color:#1C2421;box-shadow:-10px 0 40px rgba(28,36,33,.18);padding:16px 14px 28px}.mza-top h3{font:700 22px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1C2421}.mza .mza-x{background:#FFFFFF;border-color:#E2E0DB;color:#1C2421}.mza .mza-sub,.mza .mza-card .m{color:#5C6864}.mza label{color:#1C2421}.mza input{background:#FFFFFF;border-color:#E2E0DB;color:#1C2421}.mza input:disabled{background:#F8F7F4;color:#5C6864}.mza input:focus{border-color:#0F4C3A;box-shadow:0 0 0 3px #E8F1EE}.mza input[type=checkbox]{accent-color:#0F4C3A}.mza .mza-card{background:#FFFFFF;border-color:#E2E0DB;color:#1C2421}.mza .mza-chat{background:#FFFFFF;border-color:#E2E0DB}.mza .mza-b.a{background:#E8F1EE;border-color:#CFE2DA;color:#1C2421}.mza .mza-btn.ghost{background:#FFFFFF;color:#1C2421;border-color:#E2E0DB}.mza .mza-btn.wa{background:#E8F1EE;color:#0F4C3A;border-color:#CFE2DA}.mza .mza-link{color:#0F4C3A}.mza .mza-sb{background:#FFFFFF;border-color:#E2E0DB;color:#1C2421}.mza .mza-soc .or{color:#5C6864}.mza .mza-soc .or:before,.mza .mza-soc .or:after{border-color:#E2E0DB}.mza .mza-tabs button{background:#FFFFFF;border-color:#E2E0DB;color:#1C2421}.mza .mza-tabs button.on{background:#E8F1EE;border-color:#0F4C3A;color:#0F4C3A}.mza .mza-tag{background:#E8F1EE;color:#0F4C3A}.mza .mza-tag.bad{background:#FDE8E8;color:#8a1c1c}.mza .mza-tag.warn{background:#FFF4D6;color:#7a5a00}.mza .mza-trk i,.mza .mza-trk b{background:#E2E0DB}.mza .mza-trk i.on,.mza .mza-trk b.on{background:#0F4C3A}.mza .mza-trkl{color:#5C6864}.mza .mza-trkl .on{color:#0F4C3A}.mza .mza-msg.ok{background:#E8F1EE;color:#0F4C3A}.mza .mza-msg.err{background:#FDE8E8;color:#8a1c1c}.mza .mza-empty{color:#5C6864}.mza .mza-eye button{color:#0F4C3A}.mza .mza-hr{background:#FFFFFF;border-color:#E2E0DB;color:#1C2421}.mza .mza-hr .tx span{color:#5C6864}.mza .mza-hr .ic{background:#E8F1EE;color:#0F4C3A}.mza .mza-hr .ch{color:#5C6864}.mza *{box-sizing:border-box}.mza-toast{background:#FFFFFF;color:#1C2421;border:1px solid #CFE2DA}.mza-back{display:block;align-self:flex-start;text-align:left;margin:0 0 10px;padding:4px 0}.mzh-card{display:block;width:100%;box-sizing:border-box;text-align:left;font:inherit;color:#1C2421;background:#FFFFFF;border:1px solid #E2E0DB;border-radius:26px;padding:18px 16px;margin:0 0 14px}.mzh-hd{display:flex;align-items:center;gap:14px}.mzh-ic{flex:none;width:54px;height:54px;border-radius:16px;display:flex;align-items:center;justify-content:center}.mzh-tt{flex:1;min-width:0}.mzh-tt b{display:block;font-size:20px;font-weight:700;line-height:1.2}.mzh-tt b em{font-style:normal;font-weight:400;margin-right:12px;color:#5C6864}.mzh-tt>span{display:block;margin-top:4px;font-size:14.5px;line-height:1.35;color:#5C6864}.mzh-bd{flex:none;padding:6px 13px;border-radius:99px;background:#F8F7F4;border:1px solid #E2E0DB;color:#1C2421;font-size:14px;white-space:nowrap}.mzh-bd.on{background:#E8F1EE;border-color:#CFE2DA;color:#0F4C3A}.mzh-g{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:16px 0 4px}.mzh-t{background:#E8F1EE;border-radius:20px;padding:16px 16px 14px;min-height:112px;display:flex;flex-direction:column;justify-content:space-between;color:#1C2421}.mzh-t b{font-size:34px;font-weight:300;line-height:1;color:#0F4C3A}.mzh-t span{font-size:15px}.mzh-up{background:#F8F7F4;border:1px solid #E2E0DB;border-radius:20px;padding:16px;margin:16px 0 4px;display:grid;gap:6px}.mzh-up .k{font-size:13px;letter-spacing:.02em;color:#5C6864}.mzh-up b{font-size:19px;line-height:1.25}.mzh-up .m{font-size:14px;color:#5C6864}.mzh-up.c{text-align:center;justify-items:center;padding:22px 16px;color:#5C6864}.mzh-up.c b{color:#1C2421}.mzh-card h4{margin:18px 0 6px;font-size:18px;font-weight:700}.mzh-ls{display:grid}.mzh-li{display:flex;align-items:center;gap:16px;width:100%;text-align:left;background:none;border:0;color:#1C2421;font:inherit;font-size:17px;padding:11px 6px;cursor:pointer;min-height:44px}.mzh-li i{flex:none;width:9px;height:9px;border-radius:50%;background:#0F4C3A;margin:0 6px 0 6px}.mzh-sr{display:flex;align-items:center;gap:14px;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid #E2E0DB;color:#1C2421;font:inherit;padding:16px 2px;cursor:pointer;min-height:64px}.mzh-sr:last-child{border-bottom:0}.mzh-sr .tx{flex:1}.mzh-sr b{display:block;font-size:18px}.mzh-sr .tx span{display:block;margin-top:3px;font-size:14.5px;color:#5C6864}.mzh-sr .ch{font-size:28px;color:#5C6864}.mzh-set{cursor:pointer}.mzh-ch{font-size:30px;color:#5C6864;flex:none}.mzh-ft{display:flex;justify-content:space-between;align-items:center;margin-top:16px;padding-top:16px;border-top:1px solid #E2E0DB;font-size:17px}.mzh-ft .ar{color:#0F4C3A;display:flex}.mzh-out{display:flex;align-items:center;gap:14px;font-size:20px;cursor:pointer;padding:18px}.mzh-tg{display:flex!important;gap:12px;align-items:flex-start;font-weight:500!important;line-height:1.4;margin:0!important}.mzh-tg input{width:auto!important;margin-top:3px}.mzh-lk{display:block;color:#1C2421;text-decoration:none}';
    document.head.appendChild(d);
  }
  function build() {
    if (built) return; built = true; css();
    var d = document.createElement('div'); d.className = 'mza'; d.id = 'mza'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = '<div class="mza-bg" id="mzaBg"></div><div class="mza-p"><div class="mza-top"><h3 id="mzaTitle">Your account</h3><button class="mza-x" id="mzaClose" type="button">Close</button></div><div id="mzaBody"></div><a id="mzaHelp" class="mza-btn wa" target="_blank" rel="noopener" hidden style="margin-top:16px">Need help? Chat with us on WhatsApp</a></div>';
    document.body.appendChild(d);
    $('#mzaBg').onclick = $('#mzaClose').onclick = close;
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }
  function close() { var d = $('#mza'); if (d) d.hidden = true; }
  function eye(root) {
    $$('input[type=password]', root).forEach(function (i) {
      if (i.dataset.eye) return; i.dataset.eye = '1'; var w = document.createElement('span'); w.className = 'mza-eye'; i.parentNode.insertBefore(w, i); w.appendChild(i); i.style.paddingRight = '64px';
      var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Show'; b.onclick = function () { var h = i.type === 'password'; i.type = h ? 'text' : 'password'; b.textContent = h ? 'Hide' : 'Show'; }; w.appendChild(b);
    });
  }

  function open() {
    build(); var h = $('#mzaHelp'), l = wa('Hello ' + cfg.name + ', I need help.'); h.hidden = !l; h.style.display = ''; if (l) h.href = l;
    $('#mza').hidden = false;
    if (MZ.loggedIn()) { $('#mzaBody').innerHTML = '<div class="mza-empty">Loading...</div>'; fetchAcc().then(show); } else show();
  }
  function fetchAcc() {
    if (!MZ.loggedIn()) { ACC = null; return Promise.resolve(null); }
    return MZ.rpc('get_my_account', { p_slug: cfg.slug }).then(function (a) { ACC = a; return a; }, function () { ACC = null; return null; });
  }
  function show() { if (!MZ.loggedIn() || !ACC) authView(); else if (!ACC.joined) joinView(); else mainView(); }

  function authView() {
    authView0();
    if (AM === 'forgot') return;
    var b = $('#mzaBody'), d = document.createElement('div'); d.className = 'mza-soc';
    var G = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M22.5 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.5-2.7c-1 .7-2.2 1-3.8 1-2.9 0-5.4-2-6.3-4.6H2.1v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.7 14c-.2-.7-.4-1.3-.4-2s.1-1.4.4-2V7.2H2.1a11 11 0 0 0 0 9.6z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.1-3.1A11 11 0 0 0 2.1 7.2L5.7 10c.9-2.6 3.4-4.6 6.3-4.6z"/></svg>';
    var F = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#1877F2" d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z"/></svg>';
    var A = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.5 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9s-1.9-.9-3.1-.8a4.6 4.6 0 0 0-3.9 2.4c-1.7 2.9-.4 7.2 1.2 9.5.8 1.2 1.7 2.4 3 2.4s1.7-.8 3.1-.8 1.9.8 3.1.8 2.1-1.2 2.9-2.3c.9-1.3 1.3-2.6 1.3-2.7-.1 0-2.5-1-2.5-3.9zM14 5.5c.7-.8 1.1-1.9 1-3-.9 0-2.1.6-2.8 1.4-.6.7-1.2 1.9-1 3 1.1.1 2.1-.5 2.8-1.4z"/></svg>';
    var txt = AM === 'up' ? 'Sign up with ' : 'Continue with ';
    d.innerHTML = '<div class="or">or</div>' + [['google', 'Google', G]].map(function (x) { return '<button type="button" class="mza-sb" data-p="' + x[0] + '">' + x[2] + '<span>' + txt + x[1] + '</span></button>'; }).join('') + '<div id="mzaSocN" class="mza-sub" style="margin-top:6px"></div>';
    b.appendChild(d);
    $$('.mza-sb', d).forEach(function (x) { x.onclick = function () { $('#mzaSocN').textContent = 'Opening ' + x.dataset.p + '...'; MZ.oauth(x.dataset.p); }; });
  }
  function authView0() {
    var b = $('#mzaBody'); $('#mzaTitle').textContent = AM === 'up' ? 'Create your account' : AM === 'forgot' ? 'Reset password' : 'Sign in';
    if (AM === 'forgot') {
      b.innerHTML = '<p class="mza-sub">Enter your email and we will send you a link to set a new password. After that, come back here and sign in.</p><form id="mzaF"><label>Email<input id="mzaE" type="email" required autocomplete="email"></label><button class="mza-btn" type="submit">Send the link</button></form><div id="mzaNote" style="margin-top:10px"></div><button class="mza-link" type="button" id="mzaBack">Back to sign in</button>';
      $('#mzaBack').onclick = function () { AM = 'in'; authView(); };
      $('#mzaF').onsubmit = function (e) { e.preventDefault(); var bt = $('button[type=submit]', this); busy(bt, true, 'Sending...'); MZ.recover($('#mzaE').value.trim()).then(function () { note('If that email has an account, a link is on its way. Check your inbox and spam.', 'ok'); }, function (er) { note(er.message); }).then(function () { busy(bt, false); }); };
      return;
    }
    if (AM === 'up') {
      b.innerHTML = '<p class="mza-sub">Free. Keep your orders in one place, track them, and keep your delivery address ready for next time.</p><form id="mzaF"><label>Your name<input id="mzaN" required maxlength="80" autocomplete="name"></label><label>Phone / WhatsApp<input id="mzaP" type="tel" required maxlength="20" autocomplete="tel"></label><label>Email<input id="mzaE" type="email" required autocomplete="email"></label><label>Password (8 or more characters)<input id="mzaW" type="password" required minlength="8" autocomplete="new-password"></label><button class="mza-btn" type="submit">Create my account</button></form><div id="mzaNote" style="margin-top:10px"></div><button class="mza-link" type="button" id="mzaSw">I already have an account</button>';
      eye(b); $('#mzaSw').onclick = function () { AM = 'in'; authView(); };
      $('#mzaF').onsubmit = function (e) {
        e.preventDefault(); var bt = $('button[type=submit]', this), nm = $('#mzaN').value.trim(), ph = $('#mzaP').value.trim(); busy(bt, true, 'Creating...');
        MZ.signUp($('#mzaE').value.trim(), $('#mzaW').value, { kind: 'customer', full_name: nm, phone: ph }, 'store.html').then(function (r) {
          if (!r || !r.confirmed) { note('That email already has an account. Please sign in instead.'); AM = 'in'; setTimeout(authView, 1800); return; }
          return MZ.rpc('join_shop', { p_slug: cfg.slug, p_name: nm, p_phone: ph }).then(fetchAcc).then(show);
        }).catch(function (er) { note(er.message); }).then(function () { busy(bt, false); });
      };
      return;
    }
    b.innerHTML = '<form id="mzaF"><label>Email<input id="mzaE" type="email" required autocomplete="email"></label><label>Password<input id="mzaW" type="password" required autocomplete="current-password"></label><button class="mza-btn" type="submit">Sign in</button></form><div id="mzaNote" style="margin-top:10px"></div><div style="display:flex;justify-content:space-between;flex-wrap:wrap"><button class="mza-link" type="button" id="mzaSw">Create a free account</button><button class="mza-link" type="button" id="mzaFg">Forgot password?</button></div>';
    eye(b); $('#mzaSw').onclick = function () { AM = 'up'; authView(); }; $('#mzaFg').onclick = function () { AM = 'forgot'; authView(); };
    $('#mzaF').onsubmit = function (e) { e.preventDefault(); var bt = $('button[type=submit]', this); busy(bt, true, 'Signing in...'); MZ.signIn($('#mzaE').value.trim(), $('#mzaW').value).then(fetchAcc).then(show).catch(function (er) { note(er.message); }).then(function () { busy(bt, false); }); };
  }
  function joinView() {
    var u = MZ.user() || {}; $('#mzaTitle').textContent = 'Welcome';
    $('#mzaBody').innerHTML = '<p class="mza-sub">You are signed in as <b>' + esc(u.email || ACC.email || '') + '</b>. Add your details to start keeping your orders here.</p><form id="mzaF"><label>Your name<input id="mzaN" required maxlength="80" autocomplete="name"></label><label>Phone / WhatsApp<input id="mzaP" type="tel" required maxlength="20" autocomplete="tel"></label><button class="mza-btn" type="submit">Save</button></form><div id="mzaNote" style="margin-top:10px"></div><button class="mza-link" type="button" id="mzaOut">Not you? Sign out</button>';
    $('#mzaOut').onclick = out;
    $('#mzaF').onsubmit = function (e) { e.preventDefault(); var bt = $('button[type=submit]', this); busy(bt, true, 'Saving...'); MZ.rpc('join_shop', { p_slug: cfg.slug, p_name: $('#mzaN').value.trim(), p_phone: $('#mzaP').value.trim() }).then(fetchAcc).then(show).catch(function (er) { note(er.message); }).then(function () { busy(bt, false); }); };
  }
  function out() { MZ.signOut().then(function () { ACC = null; AM = 'in'; authView(); }); }
  function tracker(st) {
    if (st === 'cancelled') return '';
    var n = st === 'delivered' ? 3 : (st === 'confirmed' || st === 'paid') ? 2 : 1, L = ['Received', 'Confirmed', 'Delivered'], bar = '', lab = '';
    for (var i = 1; i <= 3; i++) { bar += (i > 1 ? '<i class="' + (i <= n ? 'on' : '') + '"></i>' : '') + '<b class="' + (i <= n ? 'on' : '') + '"></b>'; lab += '<span class="' + (i === n ? 'on' : '') + '">' + L[i - 1] + '</span>'; }
    return '<div class="mza-trk">' + bar + '</div><div class="mza-trkl">' + lab + '</div>';
  }
  function svg(p, s) { return '<svg viewBox="0 0 24 24" width="' + (s || 26) + '" height="' + (s || 26) + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  var P = {
    box: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M8 3v4M16 3v4M4 10h16M9 15l2 2 4-4"/>',
    cart: '<path d="M3 4h2l2 11h10l2-8H7"/><circle cx="9" cy="19" r="1.3"/><circle cx="16" cy="19" r="1.3"/>',
    basket: '<path d="M4 10h16l-1.6 9H5.6z"/><path d="M8 10l3-6M16 10l-3-6M9 13v3M12 13v3M15 13v3"/>',
    head: '<path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="3" y="13" width="4" height="6" rx="2"/><rect x="17" y="13" width="4" height="6" rx="2"/><path d="M19 19c0 1.5-2 2.5-5 2.5"/>',
    me: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c.8-3.8 3.8-5.8 7.5-5.8s6.7 2 7.5 5.8"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
    sl: '<path d="M4 7h8M18 7h2M4 12h2M12 12h8M4 17h10M20 17h0"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
    sh: '<path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
    out: '<path d="M10 4H5v16h5"/><path d="M15 8l4 4-4 4M19 12H9"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    tk: '<path d="M4 8a2 2 0 0 0 0 8v2h16v-2a2 2 0 0 1 0-8V6H4z"/><path d="M12 9v1M12 14v1"/>',
    bk: '<path d="M3 5.5C5 4.5 8 4.5 12 6.5c4-2 7-2 9-1v13c-2-1-5-1-9 1-4-2-7-2-9-1z"/><path d="M12 6.5v13"/>',
    al: '<path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z"/><path d="M12 8v5M12 16h.01"/>',
    ar: '<path d="M7 17L17 7M9 7h8v8"/>'
  };
  function go(at, hs, cref, bf) { AT = at; HS = hs || 'menu'; CREF = cref || ''; if (bf) BF = bf; mainView(); }
  function upTile() {
    if (BK === null) return '<div class="mzh-up"><span class="k">UPCOMING APPOINTMENT</span><span class="m">Checking your bookings...</span></div>';
    var up = BK.filter(function (x) { return ['pending', 'confirmed', 'travel', 'arrived'].indexOf(x.state) > -1; }).sort(function (x, y) { return String(x.date || '9999').localeCompare(String(y.date || '9999')); })[0];
    if (!up) return '<div class="mzh-up"><span class="k">UPCOMING APPOINTMENT</span><b>No upcoming appointments</b><span class="m">Your confirmed bookings will appear here.</span></div>';
    return '<div class="mzh-up"><span class="k">UPCOMING APPOINTMENT</span><b>' + esc(up.service) + '</b><span class="m">' + (up.date ? esc(up.date) : 'Date flexible') + ', ' + esc(up.slot || 'any time') + (up.place || up.area ? ' &middot; ' + esc([up.place, up.area].filter(Boolean).join(', ')) : '') + '</span></div>';
  }
  function homeView(b) {
    var a = ACC, os = a.orders || [], act = os.filter(function (o) { return ['new', 'confirmed', 'paid'].indexOf(o.status) > -1; }).length, done = os.filter(function (o) { return o.status === 'delivered'; }).length;
    var CL = []; try { CL = JSON.parse(localStorage.getItem('mz-gh-list') || '[]'); } catch (e) { }
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var li = function (k, t) { return '<button type="button" class="mzh-li" data-k="' + k + '"><i></i>' + t + '</button>'; };
    var hd = function (bg, fg, ic, t, s, bd) { return '<div class="mzh-hd"><span class="mzh-ic" style="background:' + bg + ';color:' + fg + '">' + svg(ic, 28) + '</span><span class="mzh-tt"><b>' + t + '</b><span>' + s + '</span></span>' + (bd || '') + '</div>'; };
    var row = function (k, ic, t, d) { return '<button type="button" class="mzh-sr" data-k="' + k + '">' + svg(P[ic], 26) + '<span class="tx"><b>' + t + '</b><span>' + d + '</span></span><span class="ch">&rsaquo;</span></button>'; };
    var set = function (k, n, bg, fg, ic, t, d, foot) { return '<button type="button" class="mzh-card mzh-set" data-k="' + k + '"><span class="mzh-hd"><span class="mzh-ic" style="background:' + bg + ';color:' + fg + '">' + svg(P[ic], 28) + '</span><span class="mzh-tt"><b><em>' + n + '</em>' + t + '</b><span>' + d + '</span></span><span class="mzh-ch">&rsaquo;</span></span><span class="mzh-ft"><span>' + foot + '</span><span class="ar">' + svg(P.ar, 18) + '</span></span></button>'; };
    b.innerHTML = '<p class="mza-sub" style="margin:0 0 14px">Hi, <b>' + esc(first(a.name) || 'there') + '</b>. Your orders, bookings and account in one place.</p>' +
      '<div class="mzh-card">' + hd('#E8F1EE', '#0F4C3A', P.box, 'Orders', 'Your purchasing activity', act ? '<span class="mzh-bd on">' + act + ' active</span>' : '') +
      '<div class="mzh-g"><div class="mzh-t"><b>' + pad(act) + '</b><span>Active orders</span></div><div class="mzh-t"><b>' + pad(done) + '</b><span>Completed</span></div></div>' +
      '<h4>Order services</h4><div class="mzh-ls">' + li('ot', 'Track an order') + li('oh', 'View order history') + li('or', 'Manage returns and cancellations') + li('orc', 'Download receipts') + '</div></div>' +
      '<div class="mzh-card">' + hd('#E8F1EE', '#0F4C3A', P.cal, 'Bookings', 'Appointments and reservations') + '<div id="mzhUp">' + upTile() + '</div>' +
      '<h4>Booking services</h4><div class="mzh-ls">' + li('ba', 'My appointments') + li('bs', 'Schedule a booking') + li('br', 'Reschedule or cancel') + li('bh', 'Booking history') + '</div></div>' +
      '<div class="mzh-card">' + hd('#E8F1EE', '#0F4C3A', P.cart, 'Shopping Cart', 'Your selected products and services', '<span class="mzh-bd">' + CL.length + ' item' + (CL.length === 1 ? '' : 's') + '</span>') +
      (CL.length ? '<div class="mzh-up"><span class="k">IN YOUR CART</span><b>' + esc(CL[0]) + (CL.length > 1 ? ' and ' + (CL.length - 1) + ' more' : '') + '</b></div>' : '<div class="mzh-up c">' + svg(P.basket, 40) + '<b>Your cart is currently empty</b><span class="m">Products you select will appear here.</span></div>') +
      '<h4>Shopping services</h4><div class="mzh-ls">' + li('cs', 'Saved cart items') + li('cl', 'Saved for later') + li('cd', 'Delivery and checkout') + li('co', 'Order summary') + '</div></div>' +
      '<div class="mzh-card">' + hd('#F5EEDF', '#8A6420', P.head, 'Help &amp; Support', 'Customer assistance centre') +
      '<h4>Support services</h4>' + row('hc', 'chat', 'Contact support', 'Speak with the customer service team.') + row('hr', 'tk', 'My support requests', 'Track existing complaints and enquiries.') + row('hh', 'bk', 'Help centre', 'Find answers to common questions.') + row('hp', 'al', 'Report a problem', 'Report an issue with an order or service.') + '</div>' +
      set('pi', '01', '#E8F1EE', '#0F4C3A', 'me', 'Personal Information', 'Manage your name, phone number, WhatsApp and email address.', 'Manage personal information') +
      set('dm', '02', '#E8F1EE', '#0F4C3A', 'pin', 'Delivery Management', 'Manage delivery addresses and saved locations.', 'Manage delivery addresses') +
      set('cp', '03', '#E8F1EE', '#0F4C3A', 'sl', 'Communication &amp; Preferences', 'Control promotional offers and updates from this shop.', 'Manage preferences') +
      set('sec', '04', '#E8F1EE', '#0F4C3A', 'sh', 'Account Security &amp; Privacy', 'Reset your password and read our privacy and account policies.', 'Manage security and privacy') +
      '<button type="button" class="mzh-card mzh-out" data-k="out"><span style="color:#d9776d">' + svg(P.out, 26) + '</span>Sign out</button>';
    var G = {
      ot: function () { go('orders'); }, oh: function () { go('orders'); }, or: function () { go('help', 'chat', 'Return or cancellation'); }, orc: function () { go('help', 'chat', 'Receipt request'); },
      ba: function () { go('book', 'menu', '', 'all'); }, bs: function () { location.href = '/gh/services.html'; }, br: function () { go('help', 'chat', 'Reschedule or cancel a booking'); }, bh: function () { go('book', 'menu', '', 'completed'); },
      cs: function () { go('cart'); }, cl: function () { go('cart'); }, cd: function () { go('cart'); }, co: function () { go('cart'); },
      hc: function () { go('help'); }, hr: function () { go('help', 'chat'); }, hh: function () { location.href = '/gh/delivery-returns.html'; }, hp: function () { go('help', 'chat', 'Problem report'); },
      pi: function () { go('pi'); }, dm: function () { go('dm'); }, cp: function () { go('cp'); }, sec: function () { go('sec'); }, out: out
    };
    $$('[data-k]', b).forEach(function (x) { x.onclick = function () { var f = G[x.dataset.k]; if (f) f(); }; });
    if (BK === null) MZ.rpc('my_bookings', {}).then(function (r) { BK = r || []; var t = $('#mzhUp'); if (t) t.innerHTML = upTile(); }, function () { BK = BK || []; var t = $('#mzhUp'); if (t) t.innerHTML = upTile(); });
  }
  function saveAcc(name, phone, addr, bt) {
    busy(bt, true, 'Saving...');
    MZ.rpc('save_my_account', { p_slug: cfg.slug, p_name: name, p_phone: phone, p_addresses: (addr || []).filter(function (x) { return String(x).trim(); }) }).then(fetchAcc).then(function () { toast('Saved'); mainView(); }).catch(function (er) { note(er.message); }).then(function () { busy(bt, false); });
  }
  function mainView() {
    if (!ACC) { show(); return; }
    var a = ACC, b = $('#mzaBody'), TT = { home: 'My profile', orders: 'My orders', book: 'My bookings', cart: 'My cart', help: 'Help & Support', pi: 'Personal Information', dm: 'Delivery Management', cp: 'Communication & Preferences', sec: 'Account Security & Privacy' };
    $('#mzaTitle').textContent = TT[AT] || 'My profile';
    clearInterval(chatT);
    var hh = $('#mzaHelp'); if (hh) hh.style.display = 'none';
    if (AT === 'home') { homeView(b); return; }
    b.innerHTML = '<button class="mza-link mza-back" type="button" id="mzaHome">&larr; My profile</button><div id="mzaPane"></div>';
    $('#mzaHome').onclick = function () { go('home'); };
    var p = $('#mzaPane');
    if (AT === 'cart') {
      var CL = []; try { CL = JSON.parse(localStorage.getItem('mz-gh-list') || '[]'); } catch (e) { }
      p.innerHTML = CL.length ? '<p class="mza-sub">Products waiting to be checked out.</p>' + CL.map(function (n) { return '<div class="mza-card"><b>' + esc(n) + '</b></div>'; }).join('') + '<a class="mza-btn" style="display:block;text-align:center;text-decoration:none;margin-top:10px" href="/gh/shop.html#cart">Go to checkout</a>' : '<div class="mza-empty"><b>Your cart is empty</b><br>Products you add to your list will wait here.</div><a class="mza-btn" style="display:block;text-align:center;text-decoration:none;margin-top:10px" href="/gh/shop.html">Browse the shop</a>';
    } else if (AT === 'orders') {
      p.innerHTML = (a.orders || []).map(function (o) {
        return '<div class="mza-card"><div class="h"><b>Order #' + o.id + '</b><span class="mza-tag' + (o.status === 'cancelled' ? ' bad' : o.status === 'new' ? ' warn' : '') + '">' + esc(ST[o.status] || o.status || 'Received') + '</span></div>' +
          '<div class="m">' + MZ.when(o.created_at) + (o.paid ? ' &middot; Paid online' : '') + '</div>' + tracker(o.status) +
          '<div>' + (o.items || []).map(function (i) { return esc((i.qty || 1) + ' x ' + i.name); }).join(', ') + '</div>' + (o.total != null ? '<div><b>' + MZ.money(o.total) + '</b></div>' : '') +
          '<div><a class="mza-btn sm ghost" style="display:inline-flex" target="_blank" rel="noopener" href="' + esc(wa('Hello ' + cfg.name + ', I have a question about my order #' + o.id + '.')) + '">Ask about this order</a></div></div>';
      }).join('') || '<div class="mza-empty">No orders here yet. Orders you place with us will show up here so you can follow them.</div>';
    } else if (AT === 'book') {
      bookView(p);
    } else if (AT === 'pi') {
      p.innerHTML = '<p class="mza-sub">Manage your name, phone number, WhatsApp and email address.</p><form id="mzaF"><label>Name<input id="mzaN" required maxlength="80" value="' + esc(a.name) + '"></label><label>Phone / WhatsApp<input id="mzaP" type="tel" required maxlength="20" value="' + esc(a.phone) + '"></label><label>Email<input value="' + esc(a.email || '') + '" disabled></label><button class="mza-btn" type="submit">Save my details</button></form><div id="mzaNote" style="margin-top:10px"></div>';
      $('#mzaF').onsubmit = function (e) { e.preventDefault(); saveAcc($('#mzaN').value.trim(), $('#mzaP').value.trim(), a.addresses, $('button[type=submit]', this)); };
    } else if (AT === 'dm') {
      var ad = (a.addresses || []).slice(0, 5); if (!ad.length) ad = [''];
      p.innerHTML = '<p class="mza-sub">Keep up to 5 delivery addresses ready for checkout.</p><form id="mzaF"><div id="mzaAd"></div><button class="mza-link" type="button" id="mzaAdd">+ Add another address</button><button class="mza-btn" type="submit">Save addresses</button></form><div id="mzaNote" style="margin-top:10px"></div>';
      var draw = function () { $('#mzaAd').innerHTML = ad.map(function (x, i) { return '<label>Delivery address ' + (i + 1) + '<input class="mzaad" maxlength="200" placeholder="e.g. East Legon, near the mall" value="' + esc(x) + '"></label>'; }).join(''); $('#mzaAdd').hidden = ad.length >= 5; $$('.mzaad').forEach(function (inp, i) { inp.oninput = function () { ad[i] = inp.value; }; }); }; draw();
      $('#mzaAdd').onclick = function () { ad.push(''); draw(); var l = $$('.mzaad'); l[l.length - 1].focus(); };
      $('#mzaF').onsubmit = function (e) { e.preventDefault(); saveAcc(a.name, a.phone, ad, $('button[type=submit]', this)); };
    } else if (AT === 'cp') {
      p.innerHTML = '<p class="mza-sub">Control the offers and updates you get from this shop.</p><label class="mza-card mzh-tg"><input type="checkbox" id="mzaMk"' + (a.marketing_ok ? ' checked' : '') + '><span>Send me offers and updates from this shop</span></label>';
      $('#mzaMk').onchange = function () { var v = this.checked; MZ.rpc('set_my_marketing', { p_slug: cfg.slug, p_ok: v }).then(function () { if (ACC) ACC.marketing_ok = v; toast(v ? 'You will get offers from this shop' : 'You will not get offers any more'); }, function (er) { toast(er.message); }); };
    } else if (AT === 'sec') {
      p.innerHTML = '<p class="mza-sub">You are signed in as <b>' + esc(a.email || '') + '</b>.</p><button class="mza-btn ghost" type="button" id="mzaRp">Send me a password reset link</button><div id="mzaNote" style="margin:10px 0"></div><a class="mza-card mzh-lk" href="/gh/privacy.html">Privacy policy</a><a class="mza-card mzh-lk" href="/gh/terms.html">Terms and account policies</a><button class="mza-btn ghost" type="button" id="mzaOut" style="margin-top:6px">Sign out</button>';
      $('#mzaOut').onclick = out;
      $('#mzaRp').onclick = function () { var bt = this; busy(bt, true, 'Sending...'); MZ.recover(a.email || (MZ.user() || {}).email).then(function () { note('A reset link is on its way. Check your inbox and spam.', 'ok'); }, function (er) { note(er.message); }).then(function () { busy(bt, false); }); };
    } else {
      helpView(p);
    }
  }
  var BST = { pending: ['Pending', ' warn'], confirmed: ['Confirmed', ''], travel: ['Provider on the way', ''], arrived: ['Provider arrived', ''], finished: ['Service done', ''], completed: ['Completed', ''], cancelled: ['Cancelled', ' bad'] };
  var BSTEP = { pending: 0, confirmed: 1, travel: 2, arrived: 3, finished: 4, completed: 4, cancelled: -1 };
  function bookView(p) {
    p.innerHTML = '<p class="mza-sub">Your service requests and appointments. Product orders are under My orders.</p><div class="mza-tabs" id="mzaBF"></div><div id="mzaBL"><div class="mza-empty">Loading...</div></div>';
    var draw = function () {
      var F = [['all', 'All'], ['pending', 'Pending'], ['confirmed', 'Confirmed'], ['completed', 'Completed']];
      $('#mzaBF').innerHTML = F.map(function (f) { return '<button type="button" data-f="' + f[0] + '" class="' + (BF === f[0] ? 'on' : '') + '">' + f[1] + '</button>'; }).join('');
      $$('#mzaBF button').forEach(function (b) { b.onclick = function () { BF = b.dataset.f; draw(); }; });
      var list = (BK || []).filter(function (b) { return BF === 'all' || (BF === 'pending' && b.state === 'pending') || (BF === 'confirmed' && ['confirmed', 'travel', 'arrived', 'finished'].indexOf(b.state) > -1) || (BF === 'completed' && b.state === 'completed'); });
      $('#mzaBL').innerHTML = list.map(function (b) {
        var st = BST[b.state] || BST.pending, n = BSTEP[b.state], L = ['Requested', 'Confirmed', 'On the way', 'Arrived', 'Done'], bar = '', lab = '';
        if (n >= 0) for (var i = 0; i < 5; i++) { bar += (i ? '<i class="' + (i <= n ? 'on' : '') + '"></i>' : '') + '<b class="' + (i <= n ? 'on' : '') + '"></b>'; lab += '<span class="' + (i === n ? 'on' : '') + '">' + L[i] + '</span>'; }
        return '<div class="mza-card"><div class="h"><b>' + esc(b.service) + '</b><span class="mza-tag' + st[1] + '">' + esc(st[0]) + '</span></div>' +
          '<div class="m">Booking #' + b.id + ' &middot; ' + (b.date ? esc(b.date) : 'Date flexible') + ', ' + esc(b.slot || 'any time') + '<br>' + esc([b.place, b.area].filter(Boolean).join(', ')) + '</div>' +
          (n >= 0 ? '<div class="mza-trk">' + bar + '</div><div class="mza-trkl" style="font-size:11px">' + lab + '</div>' : '') +
          '<div>' + (b.providers && b.providers.length ? 'Provider' + (b.providers.length > 1 ? 's' : '') + ': <b>' + esc(b.providers.join(', ')) + '</b><br>' : '') + (b.price != null ? 'Price: <b>' + MZ.money(b.price) + '</b>' : '<span class="m">Price: MOZLYT will confirm the price with you</span>') + '</div>' +
          '<div style="margin-top:8px"><button type="button" class="mza-btn sm ghost" data-ask="' + b.id + '">Contact support about this booking</button></div></div>';
      }).join('') || '<div class="mza-empty"><svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="#8a97a8" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;margin:0 auto 8px"><rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M8 3v4M16 3v4M4 10h16M9 14h.01M12 14h.01M15 14h.01M9 17h.01M12 17h.01"/></svg><b>' + (BK && BK.length ? 'Nothing in this list' : 'No bookings yet') + '</b><br>Your service requests and appointments will appear here. Once you book a service, you can follow its progress.<br><a class="mza-btn" style="margin-top:12px;display:inline-flex" href="/gh/services.html">Explore services</a></div>';
      $$('#mzaBL [data-ask]').forEach(function (b) { b.onclick = function () { AT = 'help'; HS = 'chat'; CREF = 'Booking #' + b.dataset.ask; mainView(); }; });
    };
    if (BK) draw();
    MZ.rpc('my_bookings', {}).then(function (r) { BK = r || []; draw(); }, function () { BK = BK || []; draw(); });
  }
  function helpView(p) {
    if (HS === 'chat') { chatView(p); return; }
    var l = wa('Hello ' + cfg.name + ', I need help.');
    var IC = { chat: '<path d="M4 5h16v11H9l-5 4z"/>', wa: '<path d="M4 20l1.3-4.2A8 8 0 1 1 8.4 19z"/>', sms: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>' };
    var row = function (k, id, href, t, d) { var tag = href ? 'a' : 'button', at = href ? ' href="' + esc(href) + '"' + (/^https/.test(href) ? ' target="_blank" rel="noopener"' : '') : ' type="button"';
      return '<' + tag + ' class="mza-hr"' + at + (id ? ' id="' + id + '"' : '') + '><span class="ic"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + IC[k] + '</svg></span><span class="tx"><b>' + t + '</b><span>' + d + '</span></span><span class="ch">&rsaquo;</span></' + tag + '>'; };
    p.innerHTML = '<style>.mza-hr{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:#fff;border:1px solid #E2E0DB;border-radius:14px;padding:12px;margin-bottom:10px;color:#1C2421;text-decoration:none;font:inherit;cursor:pointer;min-height:64px}.mza-hr .ic{flex:none;width:44px;height:44px;border-radius:12px;background:#E8F1EE;color:#0F4C3A;display:flex;align-items:center;justify-content:center}.mza-hr .tx{flex:1}.mza-hr b{display:block;font-size:16px}.mza-hr .tx span{display:block;font-size:13px;color:#5C6864}.mza-hr .ch{font-size:26px;color:#8a97a8}</style>' +
      '<div class="mza-card"><b>How can we help you?</b><div class="m">Choose how you would like to contact the MOZLYT support team.</div></div>' +
      row('chat', 'mzaLC', '', 'Live chat<span id="mzaUn"></span>', 'Chat with support directly on MOZLYT.') +
      (l ? row('wa', '', l, 'WhatsApp support', 'Continue the conversation on WhatsApp.') : '') +
      row('sms', '', 'sms:+233538729743', 'Text message (SMS)', 'Send a normal text from your phone.') +
      row('mail', '', 'mailto:Info@mozlyt.com', 'Email', 'Info@mozlyt.com');
    $('#mzaLC').onclick = function () { HS = 'chat'; mainView(); };
    MZ.rpc('my_support_unread', {}).then(function (n) { if (n > 0 && $('#mzaUn')) $('#mzaUn').textContent = ' - ' + n + ' new'; }, function () { });
  }
  function chatView(p) {
    p.innerHTML = '<button class="mza-link" type="button" id="mzaCB">&larr; Back</button><div class="mza-chat" id="mzaCM"><div class="mza-empty">Loading...</div></div>' + (CREF ? '<div class="mza-sub" style="margin:6px 0">About: <b>' + esc(CREF) + '</b></div>' : '') + '<form id="mzaCF" style="display:flex;gap:8px"><input id="mzaCI" maxlength="1000" placeholder="Write your message" required style="flex:1"><button class="mza-btn" type="submit" style="width:auto;padding:10px 16px">Send</button></form><div id="mzaNote" style="margin-top:8px"></div><div class="mza-sub" style="margin-top:8px">We reply here as soon as we can. For something urgent, use WhatsApp.</div>';
    $('#mzaCB').onclick = function () { HS = 'menu'; CREF = ''; mainView(); };
    var load = function () { MZ.rpc('my_support_messages', {}).then(function (r) {
      var box = $('#mzaCM'); if (!box) return; var atEnd = box.scrollTop + box.clientHeight >= box.scrollHeight - 40;
      box.innerHTML = (r || []).map(function (m) { return '<div class="mza-b ' + (m.from_admin ? 'a' : 'u') + '"><div>' + esc(m.body) + '</div><small>' + (m.from_ai ? 'MOZLYT assistant (AI) &middot; ' : '') + (m.ref ? esc(m.ref) + ' &middot; ' : '') + MZ.when(m.created_at) + '</small></div>'; }).join('') || '<div class="mza-empty">Say hello. MOZLYT will reply here.</div>';
      if (atEnd || !box.dataset.s) { box.scrollTop = box.scrollHeight; box.dataset.s = '1'; } }, function () { }); };
    // Check every 8 seconds; for 40 seconds after the customer sends, every 2 seconds, so a quick answer shows at once.
    var fastTill = 0, lastAt = 0;
    load(); clearInterval(chatT); chatT = setInterval(function () { if (!$('#mzaCM') || $('#mza').hidden) { clearInterval(chatT); return; } var n = Date.now(); if (n < fastTill || n - lastAt >= 8000) { lastAt = n; load(); } }, 2000);
    $('#mzaCF').onsubmit = function (e) { e.preventDefault(); var i = $('#mzaCI'), bt = $('button[type=submit]', this), v = i.value.trim(); if (!v) return; busy(bt, true, 'Sending...');
      MZ.rpc('send_support_message', { p_body: v, p_ref: CREF || null }).then(function () { i.value = ''; CREF = ''; note(''); fastTill = Date.now() + 40000; load(); }, function (er) { note(er.message); }).then(function () { busy(bt, false); }); };
  }
  window.MZAccount = {
    open: function () { if (cfg) open(); },
    openAuth: function (m) { if (!cfg) return; AM = m === 'up' ? 'up' : 'in'; open(); },
    openChat: function () { if (!cfg) return; AT = 'help'; HS = 'chat'; CREF = ''; open(); },
    init: function (o) {
      cfg = { slug: o.slug, name: o.name || 'us', whatsapp: o.whatsapp || '' };
      if (!window.MZBack && !document.getElementById('mz-back-js')) { var bk = document.createElement('script'); bk.id = 'mz-back-js'; bk.src = '/js/mz-back.js'; document.head.appendChild(bk); }
      var b = o.button && $(o.button); if (b) b.addEventListener('click', function (e) { e.preventDefault(); open(); });
      if (/access_token=|error_description=/.test(location.hash)) { var gt = function () { if (window.MZ && MZ.takeHash) { var r = MZ.takeHash(); open(); if (r && r.error) setTimeout(function () { var n = $('#mzaBody'); if (n) { var e = document.createElement('div'); e.className = 'mza-sub'; e.style.color = '#ff9a9a'; e.textContent = r.error; n.insertBefore(e, n.firstChild); } }, 600); } else setTimeout(gt, 100); }; gt(); }
      if (location.hash === '#chat') { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } var gc = function () { if (window.MZ) window.MZAccount.openChat(); else setTimeout(gc, 100); }; gc(); }
      if (location.hash === '#account') { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } var go = function () { if (window.MZ) open(); else setTimeout(go, 100); }; go(); }
    }
  };
})();
