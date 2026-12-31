/* MOZLYT HQ alerts: the "Alerts & notifications" screen of admin.html.
   1. Phone alerts: an HQ admin allows alerts on a phone once (mz_push_subscribe). After that every new HQ notification
      also arrives as a phone notification, sent by the push-send server function, even when HQ is closed.
   2. Notifications: the saved list of what happened (new bookings, orders, sign-ups, franchise requests,
      Work with us applications and payments), read or unread, the same on every phone the admin uses.
   Tapping a phone alert or a notification opens the HQ screen it names. No browser pop-ups or dropdowns are used. */
(function () {
  var can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  var P = { state: 'loading', busy: false, msg: '', kind: '' }, N = { items: [], unread: 0, loaded: false }, timer = null;
  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rpc(n, a) { return MZ.rpc(n, a || {}); }
  function when(t) { try { return MZ.when(t); } catch (e) { return ''; } }
  function signedIn() { try { return !!(MZ.user && MZ.user()); } catch (e) { return false; } }
  function keyBytes(b64) {
    var pad = '='.repeat((4 - b64.length % 4) % 4), raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/')), out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i); return out;
  }
  function device() { var u = navigator.userAgent; return (/Android/i.test(u) ? 'Android' : /iPhone|iPad/i.test(u) ? 'iPhone' : /Windows/i.test(u) ? 'Windows' : /Mac/i.test(u) ? 'Mac' : 'Browser') + (/Chrome/i.test(u) ? ' Chrome' : /Firefox/i.test(u) ? ' Firefox' : /Safari/i.test(u) ? ' Safari' : ''); }
  /* HQ alerts use a helper that looks after the HQ pages only (scope /admin), so Android shows them under the
     MOZLYT HQ app, not under the MOZLYT shop app or Chrome. The rest of the site keeps the helper at /. */
  var HQ_SCOPE = '/admin';
  function activeReg(r) {
    if (r.active) return Promise.resolve(r);
    var w = r.installing || r.waiting; if (!w) return Promise.resolve(r);
    return new Promise(function (ok) { var done = function () { if (w.state === 'activated' || w.state === 'redundant') ok(r); }; w.addEventListener('statechange', done); done(); });
  }
  function reg() { return navigator.serviceWorker.register('/sw.js', { scope: HQ_SCOPE }).then(activeReg); }
  /* phones that turned alerts on before this change hold them on the site-wide helper: move them over once */
  function moveOld() {
    return navigator.serviceWorker.getRegistration('/').then(function (old) {
      if (!old || old.scope !== location.origin + '/') return null;
      return old.pushManager.getSubscription().then(function (sub) {
        if (!sub) return null; var ep = sub.endpoint;
        return sub.unsubscribe().then(function () { return rpc('mz_push_unsubscribe', { endpoint_: ep }).catch(function () { }); }).then(function () { return true; });
      });
    }).catch(function () { return null; });
  }
  function subscribeHere() {
    return Promise.all([reg(), publicKey(4)]).then(function (r) {
      return r[0].pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(r[1]) });
    }).then(function (sub) {
      var j = sub.toJSON();
      return rpc('mz_push_subscribe', { endpoint_: j.endpoint, p256dh_: j.keys.p256dh, auth_: j.keys.auth, device_: device() });
    });
  }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

  function css() {
    if ($('#mzp-css')) return; var s = document.createElement('style'); s.id = 'mzp-css';
    s.textContent = '.mzp-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.mzp-pill{font-size:12.5px;font-weight:700;padding:3px 10px;border-radius:99px;background:#EEF2EF;color:#4b5a6a}.mzp-pill.on{background:#E3F4EA;color:#14663f}' +
      '.mzp-p{margin:8px 0 0;font-size:14.5px;line-height:1.55}.mzp-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.mzp-msg{margin:10px 0 0;font-size:14px;padding:9px 12px;border-radius:10px;background:#F3F6F4}.mzp-msg.ok{background:#E3F4EA;color:#14663f}.mzp-msg.err{background:#FDECEC;color:#B42318}' +
      '.mzn{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;border:0;border-bottom:1px solid #eef2ef;background:transparent;padding:12px 4px;cursor:pointer;font:inherit;color:inherit}.mzn:last-child{border-bottom:0}' +
      '.mzn i{flex:none;width:9px;height:9px;border-radius:50%;margin-top:6px;background:transparent}.mzn.u i{background:#1F9D6B}.mzn.u.h i{background:#D9822B}.mzn b{display:block;font-size:14.5px}.mzn.r b{font-weight:600;color:#4b5a6a}' +
      '.mzn span{flex:1;min-width:0}.mzn small{display:block;color:#5b6b7c;font-size:13px;margin-top:2px;line-height:1.45}.mzn em{flex:none;font-style:normal;color:#6b7a8c;font-size:12px;margin-top:2px}.mzn-e{padding:18px 4px;color:#4b5a6a;font-size:14px}';
    document.head.appendChild(s);
  }

  /* ---------- phone alerts card ---------- */
  function paint() {
    var b = $('#mzPushCard'); if (!b) return;
    var body, btns = '';
    if (P.state === 'unsupported') body = 'This browser cannot show phone alerts. On an Android phone, open MOZLYT HQ in Chrome.';
    else if (P.state === 'blocked') body = 'Alerts are blocked for mozlyt.com on this phone. In Chrome, tap the icon to the left of the address, open Permissions, set Notifications to Allow, then come back here.';
    else if (P.state === 'on') { body = 'Phone alerts are on for this phone. New bookings, orders, sign-ups, franchise requests, Work with us applications and payments arrive here as notifications, even when HQ is closed.';
      btns = '<button type="button" class="b2" data-mzp="test">Send a test alert</button><button type="button" class="b2 ghost" data-mzp="off">Turn off on this phone</button>'; }
    else if (P.state === 'off') { body = 'Get a notification on this phone the moment a booking, order, sign-up, franchise request, Work with us application or payment arrives, even when HQ is closed. Your phone will ask you to allow them.';
      btns = '<button type="button" class="b2" data-mzp="on">Turn on phone alerts</button>'; }
    else body = 'Checking this phone…';
    b.innerHTML = '<div class="card2"><div class="mzp-top"><h3 style="margin:0">Phone alerts</h3><span class="mzp-pill' + (P.state === 'on' ? ' on' : '') + '">' + (P.state === 'on' ? 'On' : 'Off') + '</span></div>' +
      '<p class="mzp-p">' + body + '</p>' + (P.msg ? '<p class="mzp-msg ' + P.kind + '" role="status">' + esc(P.msg) + '</p>' : '') +
      (btns ? '<div class="mzp-btns">' + btns + '</div>' : '') + '</div>';
    b.querySelectorAll('button').forEach(function (x) { x.disabled = P.busy; });
    window.MZPush.on = P.state === 'on';
  }
  function say(t, kind) { P.msg = t || ''; P.kind = kind || ''; paint(); }
  function check() {
    if (!can) { P.state = 'unsupported'; return Promise.resolve(paint()); }
    if (Notification.permission === 'denied') { P.state = 'blocked'; return Promise.resolve(paint()); }
    return reg().then(function (r) { return r.pushManager.getSubscription(); }).then(function (sub) {
      if (!sub) {
        return moveOld().then(function (moved) {
          if (!moved || Notification.permission !== 'granted') { P.state = 'off'; return; }
          return subscribeHere().then(function (res) { P.state = res && res.ok === false ? 'off' : 'on'; });
        });
      }
      var j = sub.toJSON(); P.state = 'on'; // keep HQ's list in step with this phone (the phone may renew its address)
      return rpc('mz_push_subscribe', { endpoint_: j.endpoint, p256dh_: j.keys.p256dh, auth_: j.keys.auth, device_: device() }).then(function () { }, function () { });
    }).catch(function () { P.state = 'off'; }).then(paint);
  }
  /* the alert keys are made once, by the push-send function, the first time any admin turns alerts on */
  function publicKey(tries) {
    return rpc('mz_push_public_key').then(function (k) {
      if (k) return k;
      if (tries <= 0) throw new Error('Phone alerts are not ready yet. Try again in a minute.');
      return (tries === 4 ? rpc('mz_push_setup') : Promise.resolve()).then(function () { return wait(2000); }).then(function () { return publicKey(tries - 1); });
    });
  }
  function turnOn() {
    P.busy = true; say('');
    return Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') { P.state = perm === 'denied' ? 'blocked' : 'off'; throw new Error(perm === 'denied' ? '' : 'Alerts were not allowed on this phone.'); }
      return moveOld().then(subscribeHere);
    }).then(function (res) {
      if (res && res.ok === false) throw new Error(res.error);
      P.state = 'on'; P.busy = false; say('Phone alerts are on. Tap Send a test alert to check.', 'ok');
      return reg().then(function (r) { return r.showNotification('Phone alerts are on', { body: 'MOZLYT HQ will tell you here when something needs you.', icon: '/img/app-hq-192.png', badge: '/img/badge-96.png', tag: 'mz-welcome', data: { link: '' } }); }).catch(function () { });
    }).catch(function (err) { P.busy = false; say(err && err.message ? err.message : '', 'err'); });
  }
  function turnOff() {
    P.busy = true; say('');
    return reg().then(function (r) { return r.pushManager.getSubscription(); }).then(function (sub) {
      if (!sub) return;
      var ep = sub.endpoint; return sub.unsubscribe().then(function () { return rpc('mz_push_unsubscribe', { endpoint_: ep }); });
    }).then(function () { P.state = 'off'; P.busy = false; say('Phone alerts are off for this phone.', 'ok'); })
      .catch(function (err) { P.busy = false; say(err && err.message ? err.message : 'That did not work. Try again.', 'err'); });
  }
  function test() {
    P.busy = true; say('');
    return rpc('mz_push_test').then(function (r) {
      P.busy = false;
      if (r && r.ok === false) return say(r.error, 'err');
      say('Test alert sent. It should appear on this phone within a few seconds.', 'ok'); load();
    }, function (err) { P.busy = false; say(err && err.message ? err.message : 'That did not work. Try again.', 'err'); });
  }

  /* ---------- saved notifications ---------- */
  function drawList() {
    var l = $('#mzNList'); if (!l) return;
    var tab = document.querySelector('#dtabs [data-t=alerts] span');
    if (tab) tab.textContent = 'Alerts & notifications' + (N.unread ? ' (' + N.unread + ')' : '');
    var mr = $('#mzNRead'); if (mr) mr.hidden = !N.unread;
    if (!N.loaded) { l.innerHTML = '<div class="mzn-e">Loading…</div>'; return; }
    l.innerHTML = N.items.length ? N.items.map(function (n, i) {
      return '<button type="button" class="mzn' + (n.read ? ' r' : ' u') + (n.priority === 'high' ? ' h' : '') + '" data-mzn="' + i + '"><i aria-hidden="true"></i><span><b>' + esc(n.title) + '</b>' +
        (n.body ? '<small>' + esc(n.body) + '</small>' : '') + '</span><em>' + esc(when(n.at)) + '</em></button>';
    }).join('') : '<div class="mzn-e">No notifications yet. New bookings, orders, sign-ups, requests and payments will show here.</div>';
  }
  function load() {
    if (!signedIn()) return Promise.resolve();
    return rpc('mz_notif_list', { p_limit: 60 }).then(function (d) { d = d || {}; N.items = d.items || []; N.unread = +d.unread || 0; N.loaded = true; drawList(); }, function () { N.loaded = true; drawList(); });
  }
  function open(i) {
    var n = N.items[i]; if (!n) return;
    if (!n.read) { n.read = true; N.unread = Math.max(0, N.unread - 1); rpc('mz_notif_read', { p_ids: [n.id] }).catch(function () { }); }
    drawList(); if (n.link && n.link !== 'alerts') go(n.link);
  }
  function readAll() { N.items.forEach(function (n) { n.read = true; }); N.unread = 0; drawList(); rpc('mz_notif_read', { p_ids: null }).catch(function () { }); }

  /* ---------- opening an HQ screen from an alert ---------- */
  var SCREEN = /^[a-z0-9_-]{1,40}$/;
  function go(link) { if (!SCREEN.test(link || '')) return; var t = document.querySelector('#dtabs [data-t=' + link + ']'); if (t) t.click(); }
  if (can) navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.mzGo) { go(e.data.mzGo); load(); } });
  var m = /^#go=([a-z0-9_-]{1,40})$/.exec(location.hash);
  if (m) {
    var tries = 0, w = setInterval(function () {
      var d = $('#dashView'), ready = d && !d.hidden && signedIn();
      if (ready || ++tries > 60) { clearInterval(w); try { history.replaceState(history.state, '', location.pathname + location.search); } catch (x) { } if (ready) setTimeout(function () { go(m[1]); }, 300); }
    }, 500);
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-mzp],[data-mzn],#mzNRead'); if (!t) return;
    if (t.id === 'mzNRead') return readAll();
    if (t.dataset.mzn != null) return open(+t.dataset.mzn);
    var a = t.dataset.mzp; if (a === 'on') turnOn(); else if (a === 'off') turnOff(); else if (a === 'test') test();
  });

  function start() {
    css(); paint(); drawList(); check(); load();
    clearInterval(timer); timer = setInterval(function () { if (!document.hidden && signedIn()) load(); }, 45000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && signedIn()) load(); });
  }
  window.MZPush = { on: false, refresh: function () { check(); return load(); }, state: function () { return P.state; }, list: function () { return N; } };
  /* start once an admin is signed in and the dashboard shows */
  var st = setInterval(function () { var d = $('#dashView'); if (d && !d.hidden && signedIn()) { clearInterval(st); start(); } }, 700);
})();
