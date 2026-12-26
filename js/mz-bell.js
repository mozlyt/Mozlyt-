/* MOZLYT notification bell. One small bell, used on every dashboard.
   It only reads what the signed-in person is already allowed to see, so nobody sees anything new.
   Use: MZBell.init({role:'admin'|'franchise'|'seller'|'provider'|'rider'|'buyer', anchor:'#btnOut', slug:'mozlyt-gh'}) */
(function () {
  var cfg = null, ITEMS = [], SEEN = null, KEY = '', timer = null, open = false, box = null, btn = null, first = true;
  function $(s) { return document.querySelector(s); }
  function esc(s) { return MZ.esc ? MZ.esc(s) : String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function uid() { var u = MZ.user && MZ.user(); return u && u.id || ''; }
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } return null; }
  function money(n) { try { return MZ.money(n); } catch (e) { return String(n); } }
  function q(t, s) { return MZ.q(t, s).catch(function () { return []; }); }
  function rpc(n, a) { return MZ.rpc(n, a || {}).catch(function () { return null; }); }
  function when(t) { try { return MZ.when(t); } catch (e) { return ''; } }

  /* ---- what each role is told about ---- */
  function bk(r, who) { return (r || []).map(function (b) { return { k: 'bk' + b.id + b.status, t: b.created_at, x: (b.status === 'cancelled' ? 'Booking cancelled' : 'New booking') + ' #' + b.id + ' · ' + (b.service || '') + (b.customer_name && who ? ' · ' + b.customer_name : '') }; }); }
  function od(r, who) { return (r || []).map(function (o) { return { k: 'od' + o.id + o.status, t: o.created_at, x: (o.status === 'new' ? 'New order' : 'Order ' + (o.status || '')) + ' #' + o.id + (o.total != null ? ' · ' + money(o.total) : '') + (who && o.customer_name ? ' · ' + o.customer_name : '') }; }); }
  function pend(r, label) { return (r || []).filter(function (a) { return a.status === 'pending'; }).map(function (a) { return { k: label + a.id, t: a.created_at, x: label + (a.full_name || a.name ? ' from ' + (a.full_name || a.name) : '') + ' waiting for you' }; }); }
  function pays(r, mine) { return (r || []).map(function (p) { var s = p.status; if (!mine && s !== 'pending') return null; return { k: 'pay' + p.id + s, t: p.created_at, x: mine ? (s === 'confirmed' ? 'Payment confirmed' : s === 'rejected' ? 'Payment was not accepted' : 'Payment waiting to be checked') : 'Payment waiting to be confirmed' + (p.amount != null ? ' · ' + money(p.amount) : '') }; }).filter(Boolean); }

  var SRC = {
    /* HQ admins: the saved HQ notifications (read state kept on the server, the same on every phone); the old lists if those cannot load */
    admin: function () { return rpc('mz_notif_list', { p_limit: 40 }).then(function (d) { if (!d || !d.items) return SRC.adminOld();
      return d.items.map(function (n) { return { k: 'n' + n.id, id: n.id, t: n.at, r: !!n.read, x: n.title + (n.body ? ' · ' + n.body : ''), link: n.link }; }); }); },
    adminOld: function () { return Promise.all([q('bookings', 'select=*&order=created_at.desc&limit=25'), q('orders', 'select=*&order=created_at.desc&limit=25'), q('franchise_applications', 'select=*&order=created_at.desc&limit=25'), q('provider_applications', 'select=*&order=created_at.desc&limit=25'), q('subscription_payments', 'select=*&order=created_at.desc&limit=25')]).then(function (r) { return [].concat(bk(r[0], 1).filter(function (x) { return !/cancelled/.test(x.x); }), od(r[1], 1), pend(r[2], 'Franchise request'), pend(r[3], 'Provider application'), pays(r[4], 0)); }); },
    franchise: function () { var me = uid(); return Promise.all([q('bookings', 'select=*&franchise_id=eq.' + me + '&order=created_at.desc&limit=25'), q('orders', 'select=*&order=created_at.desc&limit=25'), q('provider_applications', 'select=*&franchise_id=eq.' + me + '&order=created_at.desc&limit=25'), q('riders', 'select=*&franchise_id=eq.' + me + '&order=created_at.desc&limit=25'), q('subscription_payments', 'select=*&franchise_id=eq.' + me + '&order=created_at.desc&limit=25')]).then(function (r) { return [].concat(bk(r[0], 1), od(r[1], 1), pend(r[2], 'Provider application'), pend(r[3], 'Rider application'), pays(r[4], 0)); }); },
    seller: function () { var me = uid(); return Promise.all([q('orders', 'select=*&seller_id=eq.' + me + '&order=created_at.desc&limit=25'), q('subscription_payments', 'select=*&seller_id=eq.' + me + '&order=created_at.desc&limit=10')]).then(function (r) { return [].concat(od(r[0], 1), pays(r[1], 1)); }); },
    provider: function () { return rpc('provider_dispatch_state').then(function (d) { d = d || {}; return (d.offers || []).map(function (o) { return { k: 'off' + o.id, t: o.created_at || null, x: 'New job request · ' + (o.service || '') + (o.area ? ' · ' + o.area : '') }; }).concat((d.jobs || []).map(function (j) { return { k: 'job' + j.id + (j.cancelled ? 'x' : ''), t: j.created_at || null, x: (j.cancelled ? 'Job cancelled' : 'Job assigned to you') + ' #' + j.id + ' · ' + (j.service || '') }; })); }); },
    rider: function () { return rpc('rider_deliveries').then(function (r) { return (r || []).filter(function (j) { return j.status === 'offered' || j.status === 'assigned' || j.status === 'cancelled'; }).map(function (j) { return { k: 'dl' + j.id + j.status, t: j.created_at, x: (j.status === 'offered' ? 'New delivery offer' : j.status === 'cancelled' ? 'Delivery cancelled' : 'Delivery assigned') + ' #' + j.id + (j.fee != null ? ' · ' + money(j.fee) : '') + (j.address ? ' · ' + j.address : '') }; }); }); },
    buyer: function () { return Promise.all([rpc('my_bookings'), rpc('get_my_account', { p_slug: cfg.slug })]).then(function (r) { var o = (r[1] && r[1].orders) || []; return (r[0] || []).map(function (b) { return { k: 'mb' + b.id + b.status, t: b.created_at, x: 'Booking #' + b.id + ' · ' + (b.service || '') + ' · ' + (b.status || '') }; }).concat(o.map(function (x) { return { k: 'mo' + x.id + x.status, t: x.created_at, x: 'Your order #' + x.id + ' is ' + (x.status || 'received') }; })); }); }
  };

  /* ---- unread tracking, saved on this phone per person ---- */
  function seen() { if (!SEEN) { SEEN = ls(KEY) || null; } return SEEN; }
  function save() { var a = Object.keys(SEEN); if (a.length > 400) { a.slice(0, a.length - 400).forEach(function (k) { delete SEEN[k]; }); } ls(KEY, SEEN); }
  function unread() { return ITEMS.filter(function (i) { return !SEEN[i.k] && !i.r; }); }

  function beep() { try { var C = window.AudioContext || window.webkitAudioContext, c = new C(), o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination); o.frequency.value = 880; g.gain.value = .08; o.start(); setTimeout(function () { o.stop(); c.close(); }, 180); } catch (e) { } }
  function popup(t) { try { if (cfg && cfg.role === 'admin' && window.MZPush && window.MZPush.on) return; /* the phone alert already showed it */ if ('Notification' in window && Notification.permission === 'granted') new Notification('MOZLYT', { body: t, icon: '/img/logo.png' }); } catch (e) { } }

  function css() {
    if ($('#mzb-css')) return; var s = document.createElement('style'); s.id = 'mzb-css';
    s.textContent = '.mzb{position:relative;display:inline-flex;vertical-align:middle}.mzb-b{position:relative;width:40px;height:40px;border-radius:50%;border:1.5px solid rgba(160,170,180,.5);background:transparent;color:inherit;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0}.mzb-b:focus-visible{outline:2px solid #D4A93A}' +
      '.mzb-n{position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;border-radius:9px;background:#E5484D;color:#fff;font:700 11px/18px system-ui,sans-serif;text-align:center;padding:0 4px;box-sizing:border-box}.mzb-n[hidden]{display:none}' +
      '.mzb-p{position:fixed;z-index:500;left:10px;right:10px;top:64px;max-width:380px;margin-left:auto;background:#fff;color:#0E2A47;border:1px solid #DCE4DE;border-radius:14px;box-shadow:0 12px 36px rgba(0,0,0,.25);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}.mzb-p[hidden]{display:none}' +
      '.mzb-h{display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-bottom:1px solid #e5ebe7}.mzb-h b{font-size:15px}.mzb-h button{border:0;background:none;color:#14663f;font-weight:600;font-size:13px;cursor:pointer;padding:4px}' +
      '.mzb-l{max-height:min(60vh,420px);overflow-y:auto}.mzb-i{padding:11px 14px;border-bottom:1px solid #eef2ef;font-size:14px;line-height:1.4}.mzb-i.u{background:#FFF8E6;font-weight:600}.mzb-i small{display:block;color:#6b7a8c;font-weight:400;margin-top:2px;font-size:12px}.mzb-e{padding:22px 14px;text-align:center;color:#4b5a6a;font-size:14px}' +
      '.mzb-f{padding:10px 14px;border-top:1px solid #e5ebe7;display:flex;gap:8px;justify-content:space-between;align-items:center;font-size:12.5px;color:#4b5a6a}.mzb-f button{border:1px solid #cfd8d2;background:#fff;border-radius:8px;padding:6px 10px;font-size:13px;cursor:pointer;color:#0E2A47}';
    document.head.appendChild(s);
  }

  function build() {
    if (box) return; css();
    box = document.createElement('span'); box.className = 'mzb';
    box.innerHTML = '<button type="button" class="mzb-b" aria-label="Notifications" title="Notifications"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg></button><b class="mzb-n" hidden>0</b>';
    var a = cfg.anchor && $(cfg.anchor);
    if (a && a.parentNode) a.parentNode.insertBefore(box, a); else { box.style.cssText = 'position:fixed;right:12px;top:12px;z-index:400'; document.body.appendChild(box); }
    btn = box.firstChild;
    var p = document.createElement('div'); p.className = 'mzb-p'; p.hidden = true; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Notifications'); document.body.appendChild(p); box._p = p;
    btn.onclick = function (e) { e.stopPropagation(); toggle(); };
    document.addEventListener('click', function (e) { if (open && !p.contains(e.target) && !box.contains(e.target)) toggle(false); });
  }

  function draw() {
    if (!box) return; var u = unread(), n = box.querySelector('.mzb-n');
    n.hidden = !u.length; n.textContent = u.length > 9 ? '9+' : u.length;
    var p = box._p; if (p.hidden) return;
    var al = ('Notification' in window) ? Notification.permission : 'none';
    p.innerHTML = '<div class="mzb-h"><b>Notifications</b><button type="button" data-r>Mark all as read</button></div><div class="mzb-l">' +
      (ITEMS.length ? ITEMS.map(function (i, n) { return '<div class="mzb-i' + (SEEN[i.k] || i.r ? '' : ' u') + '"' + (i.link ? ' data-i="' + n + '" role="button" tabindex="0" style="cursor:pointer"' : '') + '>' + esc(i.x) + (i.t ? '<small>' + esc(when(i.t)) + '</small>' : '') + '</div>'; }).join('') : '<div class="mzb-e">Nothing new yet. We will tell you here.</div>') +
      '</div><div class="mzb-f">' + (cfg.role === 'admin' && window.MZPush ? '<span>' + (window.MZPush.on ? 'Phone alerts are on' : 'Get alerts on your phone, even when HQ is closed') + '</span><button type="button" data-hq>' + (window.MZPush.on ? 'Settings' : 'Turn on') + '</button>'
      : '<span>' + (al === 'granted' ? 'Pop-up alerts are on' : 'Get a pop-up when something arrives') + '</span>' + (al === 'granted' || al === 'none' ? '' : '<button type="button" data-a>Turn on</button>')) + '</div>';
    p.querySelector('[data-r]').onclick = function () { ITEMS.forEach(function (i) { SEEN[i.k] = 1; }); save(); draw(); if (cfg.role === 'admin' && ITEMS.some(function (i) { return i.id; })) { rpc('mz_notif_read', { p_ids: null }); if (window.MZPush) window.MZPush.refresh(); } };
    function tab(t) { var x = document.querySelector('#dtabs [data-t=' + t + ']'); toggle(false); if (x) x.click(); }
    var hq = p.querySelector('[data-hq]'); if (hq) hq.onclick = function () { tab('alerts'); };
    p.querySelectorAll('[data-i]').forEach(function (el) { el.onclick = function () { var i = ITEMS[+el.dataset.i]; if (!i) return; SEEN[i.k] = 1; save();
      if (i.id && !i.r) { i.r = true; rpc('mz_notif_read', { p_ids: [i.id] }); } if (/^[a-z0-9_-]{1,40}$/.test(i.link || '') && i.link !== 'alerts') tab(i.link); else tab('alerts'); if (window.MZPush) window.MZPush.refresh(); }; });
    var ab = p.querySelector('[data-a]'); if (ab) ab.onclick = function () { Notification.requestPermission().then(function () { beep(); draw(); }); };
  }
  function toggle(v) { open = v === undefined ? !open : v; box._p.hidden = !open; if (open) { draw(); } }

  function poll() {
    if (!uid() || !SRC[cfg.role]) return;
    SRC[cfg.role]().then(function (r) {
      var cut = Date.now() - 14 * 864e5;
      ITEMS = (r || []).filter(function (i) { return !i.t || new Date(i.t).getTime() > cut; }).sort(function (a, b) { return (b.t ? new Date(b.t) : Date.now()) - (a.t ? new Date(a.t) : Date.now()); }).slice(0, 40);
      if (!seen()) { SEEN = {}; ITEMS.forEach(function (i) { if (!i.id) SEEN[i.k] = 1; }); save(); } // first time on this phone: start clean (saved HQ notifications keep their own read state)
      else if (!first) { var nw = unread().filter(function (i) { return !i._p; }); if (nw.length) { beep(); popup(nw[0].x + (nw.length > 1 ? ' (+' + (nw.length - 1) + ' more)' : '')); } }
      ITEMS.forEach(function (i) { i._p = 1; });
      first = false; draw();
    }, function () { });
  }

  window.MZBell = {
    init: function (c) {
      cfg = c || {}; if (!uid()) return;
      KEY = 'mzbell:' + cfg.role + ':' + uid(); SEEN = null; first = true;
      build(); box.style.display = ''; poll(); clearInterval(timer); timer = setInterval(function () { if (!document.hidden) poll(); }, 45000);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) poll(); });
    },
    stop: function () { clearInterval(timer); if (box) box.style.display = 'none'; if (box && box._p) box._p.hidden = true; open = false; },
    refresh: poll,
    /* start when someone signs in, stop when they sign out */
    auto: function (c) { var cur = ''; setInterval(function () { var u = uid(); if (u === cur) return; cur = u; if (u) window.MZBell.init(c); else window.MZBell.stop(); }, 1500); }
  };
})();
