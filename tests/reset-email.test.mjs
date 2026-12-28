// The branded MOZLYT reset email (supabase/functions/send-password-reset) keeps MOZLYT's own look and the working link flow.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const email = fs.readFileSync(new URL('../supabase/functions/send-password-reset/email.ts', import.meta.url), 'utf8');
const index = fs.readFileSync(new URL('../supabase/functions/send-password-reset/index.ts', import.meta.url), 'utf8');

test('reset email uses MOZLYT colours, never the Lytmoz browns', () => {
  assert.match(email, /#0F4C3A/);
  for (const c of ['#2a2118', '#4a3a2b', '#c98b66', '#d99a73', '#cfc8bd', '#e6e1d8', '#C98A5E', '#0E0D0C']) assert.ok(!email.toLowerCase().includes(c.toLowerCase()), c);
  assert.ok(!/lytmoz/i.test(email.replace(/Lytmoz HQ reset email/, '')), 'no Lytmoz name in the MOZLYT email');
});

test('reset email escapes the address and keeps the link flow', () => {
  assert.match(email, /const esc = /);
  assert.match(email, /href="\$\{l\}"/);
  assert.ok(!/Copy this address/.test(email), "no written-out link in the HTML email (owner asked, Dec 28)");
  assert.match(index, /seller\.html\?type=recovery&token_hash=/);
  assert.match(index, /subject: 'Reset your MOZLYT password', html, text/);
});
