// MOZLYT pop-ups, notifications and dropdown lists: the same shared system as Lytmoz HQ (Lytmoz assets/lz-ui.js),
// styled with each MOZLYT page's own colours (its :root variables, and mz-dark.css on dark pages).
// Never use the browser's alert(), confirm() or prompt(). One tag per page is enough, styles are built in:
//   <script src="/js/mz-ui.js"></script>     (before any script that opens a dialog)
//
//   var UI = LZ.ui.for('Helpdesk', 'support');        // the app's name and icon (an #i-<icon> in the page)
//   UI.confirm({ title: 'Close ticket #42?', points: ['The client is told it is solved.'], action: 'Close ticket',
//                run: function () { return rpc(...); }, done: 'Ticket closed.' })            -> Promise<true|false>
//   UI.ask({ title: 'Suspend Ama?', fields: [{ name: 'why', label: 'Reason (she sees this)', type: 'textarea',
//            required: true, min: 3 }], action: 'Suspend', danger: true, run: function (v) { ... } }) -> Promise<values|null>
//   UI.ok('Saved.'); UI.info('...'); UI.warn('...'); UI.fail(err)                            (notifications)
//   UI.tell({ title, body })                                                                 (information to read)
//
// confirm / ask with `run`: the action runs inside the dialog; it shows "Working…", closes on success (and shows
// `done`), and on failure keeps the dialog open with the error in plain words, so nothing is lost.
// Dangerous actions (danger: true) are red, focus starts on Cancel, and Enter never confirms them by accident;
// irreversible: true says it cannot be undone; typeToConfirm: '<text>' makes the person type it first.
// Dropdowns: every <select> opens the Lytmoz picker (below) instead of the phone's or browser's own list.
(function () {
  if (window.LZ && window.LZ.ui) return; // loaded once
  var LZ = window.LZ = window.LZ || {};
  (function () { if (document.getElementById('mz-ui-css')) return; var s = document.createElement('style'); s.id = 'mz-ui-css'; s.textContent = "/* Lytmoz dialogs and notifications (assets/lz-ui.js; HQ requirement claude/hq-dialog-standard.md) */\nhtml.lz-dlg-open{overflow:hidden}\n.lz-dlg-wrap{position:fixed;inset:0;z-index:1000;background:rgba(5,10,16,.62);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:20px;animation:lzfade .16s ease}\n.lz-dlg-wrap.out{opacity:0;transition:opacity .15s}\n.lz-dlg{width:100%;max-width:480px;max-height:calc(100vh - 40px);overflow:auto;background:var(--white,#fff);border:1px solid var(--line,#DCE4DE);border-radius:22px;box-shadow:0 24px 60px rgba(0,0,0,.55);animation:lzrise .18s ease}\n.lz-dlg-in{display:flex;flex-direction:column;gap:14px;padding:22px}\n.lz-dlg-app{display:inline-flex;align-items:center;gap:7px;align-self:flex-start;font-size:12px;font-weight:700;letter-spacing:.4px;color:var(--green-d,#157650);background:rgba(31,157,107,.10);border:1px solid rgba(31,157,107,.35);border-radius:999px;padding:4px 11px 4px 8px}\n.lz-dlg-app .ic{width:15px;height:15px}\n.lz-dlg-title{font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:26px;line-height:1.15;color:var(--ink,#0E2A47)}\n.lz-dlg-body{display:flex;flex-direction:column;gap:10px;font-size:14.5px;line-height:1.55;color:var(--ink,#0E2A47)}\n.lz-dlg-body p{margin:0}\n.lz-points{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:7px}\n.lz-points li{position:relative;padding-left:18px}\n.lz-points li:before{content:'';position:absolute;left:3px;top:.62em;width:6px;height:6px;border-radius:50%;background:var(--green,#1F9D6B)}\n.lz-dlg.danger .lz-points li:before{background:#E0705A}\n.lz-undo{display:flex;gap:8px;align-items:center;color:#C4402F;font-weight:600;font-size:13.5px}\n.lz-undo .ic{width:16px;height:16px;flex:none}\n.lz-field{gap:6px}\n.lz-field .lz-opt{font-style:normal;font-weight:500;color:var(--mute,#5B6B7A);font-size:12px}\n.lz-hint{color:var(--mute,#5B6B7A);font-weight:500;font-size:12.5px;line-height:1.45}\n.lz-field [aria-invalid=\"true\"]{outline:2px solid #E0705A;outline-offset:1px}\n.lz-dlg-err{margin:0;padding:10px 12px;border-radius:12px;background:rgba(224,112,90,.12);border:1px solid rgba(224,112,90,.5);color:#C4402F;font-size:13.5px;line-height:1.5}\n.lz-dlg-btns{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:4px}\n.lz-b.lz-danger{background:#C2553F;color:#fff}.lz-b.lz-danger:hover{background:#D86A52;color:#fff}\n.lz-dlg-wrap.busy .lz-b[data-lz-ok]{cursor:wait}\n.lz-dlg.danger{border-color:rgba(224,112,90,.6)}\n@media (max-width:640px){\n  .lz-dlg-wrap{align-items:flex-end;padding:0}\n  .lz-dlg{max-width:none;border-radius:22px 22px 0 0;max-height:92vh;border-bottom:0;animation:lzsheet .2s ease}\n  .lz-dlg-in{padding:20px 18px calc(18px + env(safe-area-inset-bottom))}\n  .lz-dlg-btns{flex-direction:column-reverse}\n  .lz-dlg-btns .lz-b{width:100%;justify-content:center}\n}\n.lz-toasts{position:fixed;z-index:1100;right:20px;top:20px;display:flex;flex-direction:column;gap:10px;width:min(380px,calc(100vw - 40px));pointer-events:none}\n@media (max-width:640px){.lz-toasts{left:12px;right:12px;top:auto;bottom:calc(12px + env(safe-area-inset-bottom));width:auto;flex-direction:column-reverse}}\n@media (max-width:640px){html.lz-dlg-open .lz-toasts{top:calc(12px + env(safe-area-inset-top));bottom:auto;flex-direction:column}} /* a dialog's sheet owns the bottom of a phone */\n.lz-toast{pointer-events:auto;display:flex;gap:10px;align-items:flex-start;background:var(--white,#fff);border:1px solid var(--line,#DCE4DE);border-left:4px solid var(--green,#1F9D6B);border-radius:16px;padding:12px 10px 12px 14px;box-shadow:0 12px 34px rgba(0,0,0,.5);animation:lzrise .18s ease;font-size:14px;line-height:1.45;color:var(--ink,#0E2A47)}\n.lz-toast.out{opacity:0;transform:translateY(-6px);transition:all .18s}\n.lz-toast.ok{border-left-color:#6FBF87}.lz-toast.info{border-left-color:#8A95D6}.lz-toast.warn{border-left-color:#E2A94F}.lz-toast.err{border-left-color:#E0705A}\n.lz-t-ic .ic{width:18px;height:18px;margin-top:1px}\n.lz-toast.ok .lz-t-ic{color:#9FD3AE}.lz-toast.info .lz-t-ic{color:#AEB7E6}.lz-toast.warn .lz-t-ic{color:#F0C27A}.lz-toast.err .lz-t-ic{color:#F0A08A}\n.lz-t-body{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;overflow-wrap:anywhere}\n.lz-t-app{font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--mute,#5B6B7A)}\n.lz-t-x{flex:none;border:0;background:transparent;color:var(--mute,#5B6B7A);font-size:20px;line-height:1;width:32px;height:32px;border-radius:999px;cursor:pointer}\n.lz-t-x:hover{color:var(--ink,#0E2A47);background:var(--line,#DCE4DE)}\n@keyframes lzfade{from{opacity:0}}@keyframes lzrise{from{opacity:0;transform:translateY(8px)}}@keyframes lzsheet{from{transform:translateY(40px);opacity:.4}}\n@media (prefers-reduced-motion:reduce){.lz-dlg-wrap,.lz-dlg,.lz-toast{animation:none}}\n/* Lytmoz picker: the list every dropdown opens (assets/lz-ui.js); a sheet on phones, a panel elsewhere */\nselect:not([multiple]):not([disabled]){cursor:pointer}\n.lz-pick{max-width:420px;display:flex;flex-direction:column;overflow:hidden}\n.lz-pick-in{display:flex;flex-direction:column;gap:12px;padding:20px 18px 18px;min-height:0;max-height:inherit}\n.lz-pick-title{margin:0;padding:0 4px;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:24px;line-height:1.15;color:var(--ink,#0E2A47)}\n.lz-pick-find{margin:0 0 2px}\n.lz-pick-list{list-style:none;margin:0;padding:2px;display:flex;flex-direction:column;gap:4px;overflow:auto;overscroll-behavior:contain;min-height:0;flex:1}\n.lz-pick-list li[hidden]{display:none}\n.lz-pick-grp{padding:10px 12px 2px;font-size:11.5px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--mute,#5B6B7A)}\n.lz-pick-o{width:100%;display:flex;align-items:center;gap:12px;justify-content:space-between;text-align:left;font:inherit;font-size:15.5px;line-height:1.35;color:var(--ink,#0E2A47);background:transparent;border:1px solid transparent;border-radius:14px;padding:13px 14px;min-height:50px;cursor:pointer}\n.lz-pick-o:hover{background:var(--line,#DCE4DE)}\n.lz-pick-o:focus-visible{outline:2px solid var(--green,#1F9D6B);outline-offset:-2px}\n.lz-pick-o.on{background:rgba(31,157,107,.10);border-color:rgba(31,157,107,.35);color:var(--green-d,#157650);font-weight:600}\n.lz-pick-o i{flex:none;width:20px;height:20px;border-radius:50%;border:1.5px solid var(--line,#DCE4DE);position:relative}\n.lz-pick-o.on i{border-color:var(--green,#1F9D6B);background:var(--green,#1F9D6B)}\n.lz-pick-o.on i:after{content:'';position:absolute;left:6px;top:2.5px;width:5px;height:10px;border:solid var(--paper,#F6F8F5);border-width:0 2px 2px 0;transform:rotate(45deg)}\n.lz-pick-o[disabled]{opacity:.45;cursor:not-allowed}\n.lz-pick-none{margin:4px;color:var(--mute,#5B6B7A);font-size:14px}\n.lz-pick .lz-dlg-btns{margin-top:0}\n@media (max-width:640px){.lz-pick{max-width:none;max-height:80vh}.lz-pick-in{padding:16px 14px calc(14px + env(safe-area-inset-bottom))}.lz-pick-in:before{content:'';align-self:center;width:40px;height:4px;border-radius:4px;background:var(--line,#DCE4DE);margin:-4px 0 2px}}\n\n\n.lz-dlg,.lz-toast{color:var(--ink,#0E2A47);font-family:system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif}\n.lz-dlg-body{opacity:.88}\n.lz-b{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:11px 20px;border-radius:999px;border:1px solid var(--green,#1F9D6B);background:var(--green,#1F9D6B);color:#fff;font:inherit;font-weight:700;font-size:15px;cursor:pointer}\n.lz-b:hover{filter:brightness(1.08)}.lz-b:disabled{opacity:.5;cursor:not-allowed}\n.lz-b.ghost{background:transparent;color:var(--ink,#0E2A47);border-color:var(--line,#DCE4DE)}\n.lz-b:focus-visible{outline:2px solid var(--gold,#F2B134);outline-offset:2px}\n.lz-field{display:flex;flex-direction:column;font-weight:600;font-size:14px}\n.lz-dlg input,.lz-dlg textarea,.lz-dlg select,.lz-pick-find{font:inherit;font-size:15px;padding:12px 14px;border-radius:12px;border:1px solid var(--line,#DCE4DE);background:var(--paper,#F6F8F5);color:var(--ink,#0E2A47);width:100%}\n.lz-pick-o.on i:after{border-color:#fff}\n.lz-dlg,.lz-dlg *,.lz-toast,.lz-toast *{box-sizing:border-box}\nhtml.lz-on-dark .lz-dlg-wrap,html.lz-on-dark .lz-toasts{--white:#0b1016;--paper:#05070a;--ink:#EAF0F6;--line:#1f2a36;--mute:#9fb0c3;--green-d:#34c78d}\nhtml.lz-on-dark .lz-dlg-err{color:#F0A08A}html.lz-on-dark .lz-undo{color:#F0A08A}\n"; (document.head || document.documentElement).appendChild(s); })();
  var doc = document, openCount = 0, toastBox = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function icon(name) {
    return name && doc.getElementById('i-' + name) ? '<svg class="ic" aria-hidden="true"><use href="#i-' + esc(name) + '"/></svg>' : '';
  }
  var KIND_ICON = { ok: 'check-circle', info: 'info', warn: 'bell', err: 'shield' };

  // ---------- plain words for errors ----------
  function friendly(err) {
    var m = String((err && (err.message || err.error_description || err.error)) || err || '').trim();
    if (!m) return 'Something went wrong. Please try again.';
    if (/Failed to fetch|NetworkError|Load failed|network request failed/i.test(m)) return 'MOZLYT could not be reached. Check your internet connection and try again.';
    if (/JWT expired|invalid JWT|refresh token|not authenticated|Auth session missing/i.test(m)) return 'Your session has ended. Sign in again, then try once more.';
    if (/permission denied|42501|not allowed|row-level security/i.test(m) && !/[.!?]$/.test(m.replace(/^.*?: /, ''))) return 'You do not have permission to do this. Ask the owner if you need it.';
    if (/duplicate key|already exists/i.test(m)) return 'This already exists. Check the list and try again.';
    if (/schema cache|Could not find the function/i.test(m)) return 'This part of MOZLYT is being updated. Refresh the page in a minute and try again.';
    if (/timeout|timed out/i.test(m)) return 'That took too long. Please try again.';
    m = m.replace(/^(error|exception|P0001|[A-Z0-9]{5}):\s*/i, '');
    return m.length > 400 ? m.slice(0, 400) + '…' : m;
  }

  // ---------- notifications ----------
  function notify(kind, text, o) {
    o = o || {};
    tone(); if (!toastBox) { toastBox = doc.createElement('div'); toastBox.className = 'lz-toasts'; doc.body.appendChild(toastBox); }
    var t = doc.createElement('div'), stay = kind === 'err' || o.stay;
    t.className = 'lz-toast ' + kind;
    t.setAttribute('role', kind === 'err' || kind === 'warn' ? 'alert' : 'status');
    t.innerHTML = '<span class="lz-t-ic">' + icon(KIND_ICON[kind]) + '</span><div class="lz-t-body">' +
      (o.app ? '<span class="lz-t-app">' + esc(o.app) + '</span>' : '') + (o.title ? '<strong>' + esc(o.title) + '</strong>' : '') +
      '<span class="lz-t-text">' + esc(text) + '</span></div><button type="button" class="lz-t-x" aria-label="Dismiss">×</button>';
    function bye() { if (!t.parentNode) return; t.classList.add('out'); setTimeout(function () { if (t.parentNode) t.remove(); }, 200); }
    t.querySelector('.lz-t-x').addEventListener('click', bye);
    toastBox.appendChild(t);
    while (toastBox.children.length > 4) toastBox.firstChild.remove();
    if (!stay) setTimeout(bye, o.ms || (kind === 'warn' ? 7000 : 4500));
    return t;
  }

  // ---------- dialogs ----------
  function field(f, i) {
    var id = 'lzf-' + i, req = f.required ? ' required aria-required="true"' : '', v = f.value == null ? '' : f.value,
      lab = '<span>' + esc(f.label || '') + (f.required ? '' : ' <em class="lz-opt">optional</em>') + '</span>',
      hint = f.hint ? '<small class="lz-hint" id="' + id + '-h">' + esc(f.hint) + '</small>' : '', dh = f.hint ? ' aria-describedby="' + id + '-h"' : '';
    var attrs = ' id="' + id + '" name="' + esc(f.name) + '"' + req + dh + (f.maxlength ? ' maxlength="' + f.maxlength + '"' : '') + (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '');
    var input;
    if (f.type === 'textarea') input = '<textarea rows="' + (f.rows || 3) + '"' + attrs + '>' + esc(v) + '</textarea>';
    else if (f.type === 'select') input = '<select' + attrs + '>' + (f.options || []).map(function (o) { var val = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o;
      return '<option value="' + esc(val) + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>';
    else input = '<input type="' + esc(f.type || 'text') + '"' + attrs + ' value="' + esc(v) + '"' + (f.type === 'number' && f.step ? ' step="' + esc(f.step) + '"' : '') +
      (f.inputmode ? ' inputmode="' + esc(f.inputmode) + '"' : '') + ' autocomplete="' + esc(f.autocomplete || 'off') + '">';
    return '<label class="lz-field" for="' + id + '">' + lab + input + hint + '</label>';
  }
  function check(fields, form) {
    var out = {}, bad = null;
    fields.forEach(function (f) {
      if (bad) return;
      var el = form.elements[f.name], v = el ? String(el.value).trim() : '';
      if (f.required && !v) bad = [f, (f.label || 'This') + ' is needed.'];
      else if (v && f.min && v.length < f.min) bad = [f, (f.label || 'This') + ' needs at least ' + f.min + ' characters.'];
      else if (v && f.pattern && !new RegExp(f.pattern).test(v)) bad = [f, f.patternMsg || 'Check ' + (f.label || 'this') + '.'];
      else if (f.validate) { var m = f.validate(v, out); if (m) bad = [f, m]; }
      out[f.name] = v;
    });
    return bad ? { error: bad[1], el: form.elements[bad[0].name] } : { values: out };
  }

  function dialog(o) {
    return new Promise(function (resolve) {
      var fields = o.fields || [], danger = !!o.danger, opener = doc.activeElement, busy = false, done = false;
      var wrap = doc.createElement('div'); wrap.className = 'lz-dlg-wrap';
      var tid = 'lzd-t-' + Date.now(), did = 'lzd-d-' + Date.now();
      var points = (o.points || []).filter(Boolean);
      wrap.innerHTML = '<div class="lz-dlg' + (danger ? ' danger' : '') + (o.kind ? ' ' + o.kind : '') + '" role="' + (danger ? 'alertdialog' : 'dialog') + '" aria-modal="true" aria-labelledby="' + tid + '" aria-describedby="' + did + '">' +
        '<form class="lz-dlg-in" novalidate>' +
        (o.app ? '<div class="lz-dlg-app">' + icon(o.icon) + '<span>' + esc(o.app) + '</span></div>' : '') +
        '<h2 id="' + tid + '" class="lz-dlg-title">' + esc(o.title || '') + '</h2>' +
        '<div id="' + did + '" class="lz-dlg-body">' + (o.body ? '<p>' + esc(o.body) + '</p>' : '') +
          (points.length ? '<ul class="lz-points">' + points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' : '') +
          (o.irreversible ? '<p class="lz-undo">' + icon('shield') + '<span>This cannot be undone.</span></p>' : '') + '</div>' +
        fields.map(field).join('') +
        (o.typeToConfirm ? '<label class="lz-field lz-type"><span>Type <b>' + esc(o.typeToConfirm) + '</b> to confirm</span><input name="__type" autocomplete="off" autocapitalize="off" spellcheck="false"></label>' : '') +
        '<p class="lz-dlg-err" role="alert" hidden></p>' +
        '<div class="lz-dlg-btns">' + (o.cancel === false ? '' : '<button type="button" class="lz-b ghost" data-lz-cancel>' + esc(o.cancel || 'Cancel') + '</button>') +
          '<button type="submit" class="lz-b' + (danger ? ' lz-danger' : '') + '" data-lz-ok>' + esc(o.action || 'OK') + '</button></div>' +
        '</form></div>';
      tone(); doc.body.appendChild(wrap); openCount++; doc.documentElement.classList.add('lz-dlg-open');
      var form = wrap.querySelector('form'), okB = wrap.querySelector('[data-lz-ok]'), cB = wrap.querySelector('[data-lz-cancel]'), errEl = wrap.querySelector('.lz-dlg-err');
      var typeIn = form.elements.__type;
      function gate() { if (typeIn) okB.disabled = busy || typeIn.value.trim() !== String(o.typeToConfirm); }
      if (typeIn) { typeIn.addEventListener('input', gate); gate(); }
      function showErr(t, el) { errEl.textContent = t; errEl.hidden = false; if (el && el.focus) { el.setAttribute('aria-invalid', 'true'); el.focus(); } }
      function close(val) {
        if (done) return; done = true; openCount--; if (!openCount) doc.documentElement.classList.remove('lz-dlg-open');
        wrap.classList.add('out'); setTimeout(function () { wrap.remove(); }, 160);
        doc.removeEventListener('keydown', key, true);
        if (opener && opener.focus && doc.contains(opener)) { try { opener.focus({ preventScroll: true }); } catch (e) {} }
        resolve(val);
      }
      function setBusy(b) { busy = b; form.querySelectorAll('input,textarea,select,button').forEach(function (x) { x.disabled = b; }); okB.textContent = b ? (o.working || 'Working…') : (o.action || 'OK'); if (!b) gate(); wrap.classList.toggle('busy', b); }
      function key(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!busy && (o.cancel !== false || o.tell)) close(fields.length ? null : false); return; }
        if (e.key === 'Tab') {
          var f = [].filter.call(wrap.querySelectorAll('button,input,select,textarea,a[href]'), function (x) { return !x.disabled && x.offsetParent !== null; });
          if (!f.length) return; var a = f[0], z = f[f.length - 1];
          if (e.shiftKey && doc.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && doc.activeElement === z) { e.preventDefault(); a.focus(); }
        }
        if (e.key === 'Enter' && danger && doc.activeElement === cB) { e.preventDefault(); close(fields.length ? null : false); }
      }
      doc.addEventListener('keydown', key, true);
      if (cB) cB.addEventListener('click', function () { if (!busy) close(fields.length ? null : false); });
      wrap.addEventListener('mousedown', function (e) { if (e.target === wrap && !busy && !danger && o.cancel !== false) close(fields.length ? null : false); });
      form.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid')) e.target.removeAttribute('aria-invalid'); if (!errEl.hidden && !busy) errEl.hidden = true; });
      form.addEventListener('submit', function (e) {
        e.preventDefault(); if (busy) return;
        if (typeIn && typeIn.value.trim() !== String(o.typeToConfirm)) return showErr('Type ' + o.typeToConfirm + ' exactly to confirm.', typeIn);
        var c = check(fields, form); if (c.error) return showErr(c.error, c.el);
        var result = fields.length ? c.values : true;
        if (!o.run) return close(result);
        errEl.hidden = true; setBusy(true);
        Promise.resolve().then(function () { return o.run(result); }).then(function (r) {
          setBusy(false); close(fields.length ? result : true);
          if (o.done) notify('ok', typeof o.done === 'function' ? o.done(r, result) : o.done, { app: o.app });
          if (o.after) o.after(r, result);
        }, function (err) { setBusy(false); showErr(friendly(err)); });
      });
      // focus: dangerous actions start on Cancel; forms on their first field; otherwise on the action
      setTimeout(function () { var first = form.querySelector('.lz-field input,.lz-field textarea,.lz-field select');
        (danger && !first ? cB : first || okB).focus(); }, 30);
    });
  }

  // Light or dark: measured from the page's real background when a pop-up opens, because some MOZLYT pages
  // (admin, seller, rider, provider, franchise) turn dark by class rather than by their :root colours.
  function tone() {
    var c = getComputedStyle(doc.body).backgroundColor, m = c && c.match(/\d+(\.\d+)?/g), dark = false;
    if (m && (m.length < 4 || +m[3] > 0)) dark = (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255 < 0.4;
    doc.documentElement.classList.toggle('lz-on-dark', dark);
  }
  // ---------- Lytmoz picker: every dropdown (<select>) opens this list instead of the phone's or browser's own ----------
  // Nothing to call: it applies to every single-choice <select> on the page, now and later. The <select> stays in the
  // page and keeps its value, so forms, saving and permissions work as before; only the list that opens is ours.
  // Opt out (rare): <select data-native>. Title: data-lz-title, aria-label, or the select's label text.
  function pickTitle(sel) {
    var t = sel.getAttribute('data-lz-title') || sel.getAttribute('aria-label') || '';
    if (!t && sel.id) { var l = doc.querySelector('label[for="' + (window.CSS && CSS.escape ? CSS.escape(sel.id) : sel.id) + '"]'); if (l) t = l.textContent; }
    if (!t) { var p = sel.closest('label'); if (p) { var c = p.cloneNode(true); c.querySelectorAll('select,input,textarea,button,.lz-opt,.lz-hint').forEach(function (x) { x.remove(); }); t = c.textContent; } }
    if (!t) t = sel.title || '';
    t = t.replace(/\s+/g, ' ').replace(/\s*·.*$/, '').replace(/[:*]\s*$/, '').trim();
    return t || 'Choose one';
  }
  function plain(sel) { return !(sel instanceof HTMLSelectElement) || sel.multiple || sel.size > 1 || sel.disabled || sel.hasAttribute('data-native'); }
  var picking = null;
  function pick(sel) {
    if (picking || plain(sel)) return;
    var opts = [].slice.call(sel.options), rows = [], tid = 'lzp-t-' + Date.now();
    var many = opts.filter(function (o) { return !o.hidden; }).length > 8;
    [].forEach.call(sel.children, function (n) {
      if (n.tagName === 'OPTGROUP') { if (n.children.length) rows.push('<li class="lz-pick-grp" role="presentation">' + esc(n.label) + '</li>'); [].forEach.call(n.children, row); }
      else if (n.tagName === 'OPTION') row(n);
    });
    function row(o) {
      if (o.hidden) return;
      var on = o.index === sel.selectedIndex;
      rows.push('<li role="presentation"><button type="button" role="option" class="lz-pick-o' + (on ? ' on' : '') + '" data-i="' + o.index + '" aria-selected="' + on + '"' + (o.disabled ? ' disabled' : '') + '>' +
        '<span>' + esc(o.label || o.text) + '</span><i aria-hidden="true"></i></button></li>');
    }
    var wrap = doc.createElement('div'); wrap.className = 'lz-dlg-wrap lz-pick-wrap';
    wrap.innerHTML = '<div class="lz-dlg lz-pick" role="dialog" aria-modal="true" aria-labelledby="' + tid + '"><div class="lz-pick-in">' +
      '<h2 id="' + tid + '" class="lz-pick-title">' + esc(pickTitle(sel)) + '</h2>' +
      (many ? '<input class="lz-pick-find" type="text" enterkeyhint="search" placeholder="Search" aria-label="Search the list" autocomplete="off">' : '') +
      '<ul class="lz-pick-list" role="listbox" aria-labelledby="' + tid + '">' + rows.join('') + '</ul>' +
      '<p class="lz-pick-none" hidden>Nothing matches.</p>' +
      '<div class="lz-dlg-btns"><button type="button" class="lz-b ghost" data-lz-cancel>Cancel</button></div></div></div>';
    tone(); doc.body.appendChild(wrap); openCount++; doc.documentElement.classList.add('lz-dlg-open'); picking = wrap;
    var list = wrap.querySelector('.lz-pick-list'), find = wrap.querySelector('.lz-pick-find'), none = wrap.querySelector('.lz-pick-none');
    function buttons() { return [].filter.call(list.querySelectorAll('.lz-pick-o'), function (b) { return !b.disabled && !b.closest('li').hidden; }); }
    function close(focusBack) {
      if (picking !== wrap) return; picking = null; openCount--; if (!openCount) doc.documentElement.classList.remove('lz-dlg-open');
      wrap.classList.add('out'); setTimeout(function () { wrap.remove(); }, 160);
      doc.removeEventListener('keydown', key, true);
      if (focusBack !== false) { try { sel.focus({ preventScroll: true }); } catch (e) {} }
    }
    function choose(i) {
      var changed = sel.selectedIndex !== i; sel.selectedIndex = i; close();
      if (changed) { sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); }
    }
    function key(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      var b = buttons(), at = b.indexOf(doc.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!b.length) return;
        var n = at < 0 ? (e.key === 'ArrowDown' ? 0 : b.length - 1) : Math.min(b.length - 1, Math.max(0, at + (e.key === 'ArrowDown' ? 1 : -1))); b[n].focus(); return; }
      if (e.key === 'Home' || e.key === 'End') { if (doc.activeElement === find) return; e.preventDefault(); if (b.length) (e.key === 'Home' ? b[0] : b[b.length - 1]).focus(); return; }
      if (e.key === 'Enter' && doc.activeElement === find) { e.preventDefault(); if (b.length === 1) choose(+b[0].getAttribute('data-i')); else if (b.length) b[0].focus(); return; }
      if (e.key === 'Tab') { var f = [].filter.call(wrap.querySelectorAll('button,input'), function (x) { return !x.disabled && x.offsetParent !== null; });
        if (!f.length) return; var a = f[0], z = f[f.length - 1];
        if (e.shiftKey && doc.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && doc.activeElement === z) { e.preventDefault(); a.focus(); } return; }
      if (!find && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { // type a letter to jump, as a dropdown does
        var ch = e.key.toLowerCase(), start = at + 1;
        for (var k = 0; k < b.length; k++) { var c = b[(start + k) % b.length]; if (c.textContent.trim().toLowerCase().indexOf(ch) === 0) { c.focus(); break; } } }
    }
    doc.addEventListener('keydown', key, true);
    list.addEventListener('click', function (e) { var b = e.target.closest('.lz-pick-o'); if (b && !b.disabled) choose(+b.getAttribute('data-i')); });
    wrap.querySelector('[data-lz-cancel]').addEventListener('click', function () { close(); });
    wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) close(); });
    if (find) find.addEventListener('input', function () {
      var q = find.value.trim().toLowerCase(), shown = 0;
      list.querySelectorAll('li').forEach(function (li) { var b = li.querySelector('.lz-pick-o'); if (!b) return;
        var hit = !q || b.textContent.toLowerCase().indexOf(q) >= 0; li.hidden = !hit; if (hit) shown++; });
      list.querySelectorAll('.lz-pick-grp').forEach(function (g) { var n = g.nextElementSibling, any = false;
        while (n && !n.classList.contains('lz-pick-grp')) { if (!n.hidden) any = true; n = n.nextElementSibling; } g.hidden = !any; });
      none.hidden = shown > 0;
    });
    setTimeout(function () { var cur = list.querySelector('.lz-pick-o.on') || buttons()[0];
      if (cur) cur.scrollIntoView({ block: 'center' });
      if (find && !matchMedia('(pointer:coarse)').matches) find.focus(); else if (cur) cur.focus({ preventScroll: true }); }, 30);
  }
  // Stop the native list from opening and open ours. A touch opens on the tap (not when a scroll starts on the field).
  var lastTouch = 0;
  function target(e) { var s = e.target && e.target.closest ? e.target.closest('select') : null; return s && !plain(s) ? s : null; }
  doc.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' && target(e)) { lastTouch = Date.now(); e.preventDefault(); } }, true);
  doc.addEventListener('mousedown', function (e) { var s = target(e); if (!s) return; e.preventDefault();
    if (e.button === 0 && Date.now() - lastTouch > 800) { try { s.focus({ preventScroll: true }); } catch (x) {} pick(s); } }, true);
  doc.addEventListener('click', function (e) { var s = target(e); if (!s) return; e.preventDefault();
    if (Date.now() - lastTouch <= 800) { try { s.focus({ preventScroll: true }); } catch (x) {} pick(s); } }, true);
  doc.addEventListener('keydown', function (e) { var s = target(e); if (!s || picking) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'F4' || (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp'))) { e.preventDefault(); pick(s); } }, true);

  function bind(app, ic) {
    function ctx(o) { o = o || {}; if (o.app === undefined) o.app = app; if (o.icon === undefined) o.icon = ic; return o; }
    return {
      confirm: function (o) { return dialog(ctx(o)); },
      ask: function (o) { return dialog(ctx(o)); },
      tell: function (o) { o = ctx(typeof o === 'string' ? { title: o } : o); o.cancel = false; o.tell = true; o.action = o.action || 'Got it'; return dialog(o).then(function () {}); },
      ok: function (t, o) { return notify('ok', t, ctx(o)); },
      info: function (t, o) { return notify('info', t, ctx(o)); },
      warn: function (t, o) { return notify('warn', t, ctx(o)); },
      fail: function (err, o) { return notify('err', friendly(err), ctx(o)); },
      friendly: friendly
    };
  }
  LZ.ui = bind(null, null);
  LZ.ui.for = bind;
  LZ.ui.notify = notify;
  LZ.ui.pick = pick;

  // ---------- drop-in answers for the browser's confirm(), prompt() and alert() ----------
  // Always used with await inside a function:  if (!(await mzConfirm('Delete this lesson?'))) return;
  var APPS = { admin: 'MOZLYT HQ', franchise: 'Franchise', seller: 'Seller dashboard', provider: 'Service provider', rider: 'Rider', store: 'Store' };
  function appName() { var m = (location.pathname.split('/').pop() || '').replace(/\.html$/, ''); return APPS[m] || 'MOZLYT'; }
  function splitMsg(m) {
    var t = String(m == null ? '' : m).replace(/\r/g, '').trim(), parts = t.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (parts.length === 1 && t.length > 70) { var k = t.search(/[?.] [A-Z]/); if (k > 10) parts = [t.slice(0, k + 1), t.slice(k + 2)]; }
    return { title: parts[0] || '', body: parts.slice(1).join(' ') };
  }
  var ACTIONS = { delete: 1, remove: 1, reset: 1, discard: 1, cancel: 1, decline: 1, lock: 1, pause: 1, revoke: 1, suspend: 1, reject: 1, clear: 1, unpublish: 1, close: 1,
    publish: 0, record: 0, confirm: 0, use: 0, send: 0, approve: 0, mark: 0, renew: 0, ship: 0, unlock: 0, resume: 0, activate: 0, save: 0, add: 0, apply: 0, import: 0, retry: 0, restore: 0 };
  window.mzConfirm = function (msg) {
    var s = splitMsg(msg), v = (s.title.split(/\s+/)[0] || '').toLowerCase().replace(/[^a-z]/g, ''), known = Object.prototype.hasOwnProperty.call(ACTIONS, v), danger = known && ACTIONS[v] === 1;
    var action = known ? v.charAt(0).toUpperCase() + v.slice(1) : 'Yes, continue';
    return LZ.ui.for(appName()).confirm({ title: s.title, body: s.body, action: action, danger: danger, cancel: 'Go back' });
  };
  window.mzPrompt = function (msg, def) {
    var s = splitMsg(msg), has = def != null && def !== '', num = /amount|payment|fee|price|discount|deposit|percent|how much|%/i.test(msg) || (has && !isNaN(def)),
      opt = /optional|skip|leave blank|blank|empty/i.test(msg) || has, f = { name: 'v', label: 'Your answer', value: has ? def : '', required: !opt };
    if (/^copy /i.test(msg)) { f.type = 'textarea'; f.rows = 5; f.label = 'Select and copy'; f.required = false; }
    else if (/monthly or yearly/i.test(msg)) { f.type = 'select'; f.options = ['monthly', 'yearly']; f.value = def || 'monthly'; f.label = 'Plan'; f.required = true; }
    else if (/standard, plus or premium/i.test(msg)) { f.type = 'select'; f.options = ['standard', 'plus', 'premium']; f.value = def || 'standard'; f.label = 'Level'; f.required = true; }
    else if (num) f.inputmode = 'decimal';
    return LZ.ui.for(appName()).ask({ title: s.title, body: s.body, fields: [f], action: f.type === 'textarea' ? 'Done' : 'Continue', cancel: 'Go back' })
      .then(function (r) { return r ? r.v : null; });
  };
  window.mzAlert = function (msg) { var s = splitMsg(msg); return LZ.ui.for(appName()).tell({ title: s.title, body: s.body }); };
})();
