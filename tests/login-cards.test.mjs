// Admin and seller sign-in use the dark MOZLYT card, like the franchise sign-in (owner request, 31 Dec 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('admin sign-in is the owner only: no create-login form', () => {
  const a = read('admin.html');
  assert.match(a, /id="frAuth"/);
  assert.match(a, /<span class="fa-tag">ADMIN<\/span>/);
  assert.ok(!/Create your admin login|id="fSign"|id="goSign"|MOZLYT admin'\}/.test(a), 'no admin sign-up on the page');
  assert.match(a, /MZ\.recover\(em,'admin'\)/);
  assert.match(a, /css\/mz-auth\.css/);
});

test('seller sign-in keeps its sign-up and gets the dark card', () => {
  const s = read('seller.html');
  assert.match(s, /<span class="fa-tag"( id="faTag")?>SELLER<\/span>/);
  for (const id of ['fLogin', 'fSign', 'fForgot', 'fCode', 'fReset', 'tLogin', 'tSign', 'kShop', 'kTrain', 'sName', 'sPhone', 'sStore', 'sSlug', 'sEmail', 'sPass', 'subBtn']) assert.match(s, new RegExp('id="' + id + '"'), id);
  assert.match(s, /MZ\.verifyCode\(/);
  assert.match(s, /css\/mz-auth\.css/);
});

test('dark card sheet uses MOZLYT greens, never the Lytmoz browns', () => {
  const c = read('css/mz-auth.css');
  assert.match(c, /#0E1F17/);
  assert.match(c, /#1F9D6B/);
  for (const x of ['#2a2118', '#4a3a2b', '#c98b66', '#d99a73', '#C98A5E', '#0E0D0C']) assert.ok(!c.toLowerCase().includes(x.toLowerCase()), x);
});

test('reset email can send the admin back to admin.html', () => {
  const i = read('supabase/functions/send-password-reset/index.ts');
  for (const pg of ['admin', 'provider', 'rider', 'franchise']) assert.match(i, new RegExp(pg + ": '" + pg + '\\.html'));
});

test('no Seller login link in the site menu (owner request, 31 Dec 2026: sellers use Take a shop)', () => {
  for (const f of ['index.html', 'gh/index.html', 'admin.html', 'franchise.html', 'seller.html', 'shop.html']) {
    if (!fs.existsSync(new URL('../' + f, import.meta.url))) continue;
    assert.ok(!/class="mz-login"/.test(read(f)), f);
  }
});

test('Work and Rider use the dark card, 3 sign-up steps and reset by code', () => {
  for (const [f, tag, page] of [['provider.html', 'WORK', 'provider'], ['rider.html', 'RIDER', 'rider']]) {
    const s = read(f);
    assert.match(s, new RegExp('<span class="fa-tag">' + tag + '</span>'), f);
    for (const id of ['frAuth', 'frApply', 'frWait', 'fLogin', 'fForgot', 'fCode', 'fNewPw', 'fApply', 'faBtn', 'apSteps', 'apBack', 'btnOut2', 'btnOut3', 'jName', 'jEmail', 'jPass', 'faPhone', 'faCountry', 'faId', 'faAgree']) assert.match(s, new RegExp('id="' + id + '"'), f + ' ' + id);
    for (const n of [1, 2, 3]) assert.match(s, new RegExp('data-step="' + n + '"'), f);
    assert.match(s, new RegExp("MZ\\.recover\\(em,'" + page + "'\\)"), f);
    assert.match(s, /css\/mz-auth\.css/);
  }
  assert.match(read('rider.html'), /id="faSelfie" type="file" accept="image\/\*" capture="user"/);
  for (const id of ['faSvc', 'faCertTitle', 'faCert']) assert.match(read('provider.html'), new RegExp('id="' + id + '"'));
});
