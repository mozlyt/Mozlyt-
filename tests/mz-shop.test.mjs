// The Ghana shop and every seller shop run on the same look and the same shop code. Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const ROOT = new URL('..', import.meta.url).pathname;
const read = f => readFileSync(ROOT + f, 'utf8');

test('the Ghana shop and the seller shop share css/mz-shop.css and js/mz-shop.js', () => {
  for (const f of ['gh/shop.html', 'store.html']) {
    const s = read(f);
    assert.match(s, /<link rel="stylesheet" href="\/css\/mz-shop\.css/, f + ' must load css/mz-shop.css');
    assert.match(s, /<script src="\/js\/mz-shop\.js/, f + ' must load js/mz-shop.js');
    assert.match(s, /MZShop\.start\(/, f + ' must start the shop');
    assert.ok(s.indexOf('/css/mz-shop.css') < s.indexOf('/css/mz-public.css'), f + ': the public palette loads after the shop look');
  }
});

test('the seller shop keeps what only a seller shop needs', () => {
  const s = read('store.html');
  for (const k of ["resolve_domain", "get_store", "store_pay_ready", "join_shop", "store: *true|store:true", "action:'open'"]) assert.match(s, new RegExp(k), 'store.html lost: ' + k);
  assert.doesNotMatch(s, /<select/, 'no phone dropdowns on the seller shop');
});

test('the shop code knows both shops', () => {
  const j = read('js/mz-shop.js');
  assert.match(j, /window\.MZShop=\{start:function\(C\)/);
  assert.match(j, /place_store_order/);
  assert.match(j, /'store-pay'/);
  assert.doesNotMatch(j, /'mozlyt-gh',p_|p_slug:'mozlyt-gh'/, 'the shop must use its own slug, not the Ghana one');
});
