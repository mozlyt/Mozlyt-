// Sideways rows (1 Jan 2027, owner's report): the admin top menu and the portals' tab rows get arrows at the ends that
// have more, in MOZLYT's green, so every tab can be reached on a phone and with a mouse.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const ROOT = new URL('..', import.meta.url).pathname;
const read = f => readFileSync(ROOT + f, 'utf8');
const js = read('js/mz-scrollrow.js');

test('admin and the portals load the sideways-row helper', () => {
  for (const f of ['admin.html', 'seller.html', 'provider.html', 'rider.html', 'franchise.html']) assert.match(read(f), /<script src="\/js\/mz-scrollrow\.js"><\/script>/, f);
});

test('it covers the admin top menu and the tab rows', () => {
  const rows = /var ROWS = '([^']+)'/.exec(js)[1].split(',');
  for (const r of ['#hqTop', '.tabs', '.jtabs', '.fchips']) assert.ok(rows.includes(r), r);
});

test('it keeps to MOZLYT colours and never uses the Lytmoz browns', () => {
  assert.match(js, /#0F4C3A/);
  for (const c of ['#2a2118', '#4a3a2b', '#c98b66', '#d99a73', '#cfc8bd', '#e6e1d8', 'copper']) assert.ok(!js.toLowerCase().includes(c.toLowerCase()), c);
});

test('the arrows are not buttons, so the menus\' own button styles never reach them', () => {
  assert.match(js, /createElement\('span'\)/);
  assert.doesNotMatch(js, /createElement\('button'\)/);
});

test('the shop category row (Ghana shop and seller shops) gets the same arrows', () => {
  for (const f of ['gh/shop.html', 'store.html']) {
    const h = read(f);
    assert.match(h, /<script src="\/js\/mz-scrollrow\.js"><\/script>/, f);
    assert.match(h, /id="chipsRow">\s*<div class="wrap mz-scrollrow">/, f);
  }
});
