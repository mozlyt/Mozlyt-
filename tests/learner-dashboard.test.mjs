// Learner (training) dashboard, owner request 1 Jan 2027.
// People who tap Take a skill sign up on seller.html as learners. They get a sign-up card that says Learner,
// their own tabs (Learn, Certificates, Payments, Account), a home with their progress, honest "Coming soon"
// skills with a "Tell me" button, and a certificate in MOZLYT colours that opens without a pop-up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const ROOT = new URL('..', import.meta.url).pathname;
const read = f => readFileSync(ROOT + f, 'utf8');

test('learner sign-up says Learner and drops the seller promise', () => {
  const s = read('seller.html');
  assert.match(s, /\$\('#faTag'\)\.textContent=k==='trainee'\?'LEARNER':'SELLER'/);
  assert.match(s, /k==='trainee'\?'By signing up you agree to the MOZLYT <a href="terms\.html"/);
  assert.match(s, /trainee:\['Sign up to learn'/);
});

test('learners get their own tabs and home', () => {
  const s = read('seller.html');
  assert.match(s, /id="pane-cert"/);
  for (const t of ['cert', 'sub', 'acc']) assert.match(s, new RegExp(`<button type="button" data-t="${t}" style="display:none">`));
  assert.match(s, /function learnHome\(box,cards,lockCard\)/);
  assert.match(s, /if\(!TR\.path&&isTrainee\(\)\)\{learnHome\(/);
});

test('skills with no lessons are not sold and offer Tell me', () => {
  const s = read('seller.html');
  assert.match(s, /if\(!allSk\(\)&&READY\.length\)tc\.push\(trCard\('tr-pro'/);
  assert.match(s, /if\(lockedReady\.length\)tc\.push\(trCard\('tr-skill'/);
  assert.match(s, /skill_interest/);
  assert.ok(read('supabase/migrations/20270101010000_skill_interest.sql').includes('create table if not exists public.skill_interest'));
});

test('certificate uses MOZLYT colours and no pop-up window', () => {
  const s = read('seller.html');
  const start = s.indexOf('function certificate(C)'), end = s.indexOf('function drawCerts()');
  const cert = s.slice(start, end);
  assert.ok(start > 0 && end > start);
  assert.doesNotMatch(cert, /window\.open/);
  assert.doesNotMatch(s.slice(s.indexOf('#certView{'), s.indexOf('@media print{@page{size:A4 landscape')), /#0E2A47|#1F9D6B/i);
});

test('every career page pauses skill and Pro sign-up until lessons exist', () => {
  const files = execSync('git ls-files "*career.html"', { cwd: ROOT }).toString().trim().split('\n').filter(f => read(f).includes('id="skillPlan"'));
  assert.ok(files.length >= 55, 'expected every country career page');
  const bad = files.filter(f => { const s = read(f); return !s.includes('id="lvSoon"') || !s.includes("btn.textContent=soon?'Sign up free':'Subscribe'"); });
  assert.deepEqual(bad, []);
});
