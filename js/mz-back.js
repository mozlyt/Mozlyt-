/* MOZLYT: the phone's Back button closes the open sheet or panel (cart, checkout, My profile,
   categories, a product, bookings) instead of leaving the page. Each panel that opens adds one step
   to the browser history; closing it with its own button takes that step away again.
   Loaded by js/mz-account.js on every page that has the account panel. */
(function () {
  if (window.MZBack) return;
  function hid(e) { return e.hidden || getComputedStyle(e).display === 'none'; }
  function click(e, s) { var b = e.querySelector(s); if (b) { b.click(); return true; } return false; }
  var R = [
    { s: '#ctSheet', o: function (e) { return !e.hidden; }, c: function (e) { if (!click(document, '#ctX')) e.hidden = true; } },
    { s: '#sbox', o: function (e) { return e.classList.contains('show'); }, c: function (e) { e.classList.remove('show'); } },
    { s: '#pmod', o: function (e) { return !e.hidden; }, c: function (e) { e.hidden = true; } },
    { s: '.csheet', o: function (e) { return !e.hidden && e.classList.contains('open'); }, c: function (e) { e.classList.remove('open'); e.hidden = true; } },
    { s: '.sc-ov', o: function (e) { return e.classList.contains('show'); }, c: function (e) { if (!click(e, '.sc-x')) { e.classList.remove('show'); document.body.style.overflow = ''; } } },
    { s: '.ks', o: function (e) { return e.classList.contains('open'); }, c: function (e) { e.classList.remove('open'); } },
    /* My profile: inside a sub-page (Orders, Bookings...) Back returns to the profile first */
    { s: '#mza', o: function (e) { return !e.hidden; }, c: function (e) {
        var b = e.querySelector('.mza-back'); if (b && !hid(b)) { b.click(); return true; }
        if (!click(e, '#mzaClose')) e.hidden = true; } }
  ];
  var stack = [], skip = 0, T = 0;
  function openNow() {
    var out = [];
    R.forEach(function (r) { [].forEach.call(document.querySelectorAll(r.s), function (e) { if (r.o(e)) out.push(e); }); });
    return out;
  }
  function check() {
    T = 0;
    var open = openNow(), gone = stack.filter(function (e) { return open.indexOf(e) < 0; }), added = open.filter(function (e) { return stack.indexOf(e) < 0; });
    stack = stack.filter(function (e) { return open.indexOf(e) > -1; }).concat(added);
    var n = added.length - gone.length;
    if (n > 0) { for (var i = 0; i < n; i++) history.pushState({ mzBack: 1 }, ''); }
    else if (n < 0) { skip++; history.go(n); }
  }
  function soon() { if (!T) T = setTimeout(check, 0); }
  window.addEventListener('popstate', function () {
    if (skip > 0) { skip--; return; }
    var e = stack[stack.length - 1]; if (!e) return;
    var r = R.filter(function (x) { return e.matches(x.s); })[0];
    stack.pop();
    var stay = r && r.c(e);
    if (stay) { stack.push(e); history.pushState({ mzBack: 1 }, ''); }
  });
  function start() {
    if (!window.MutationObserver) return;
    new MutationObserver(soon).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  window.MZBack = { check: check };
})();
