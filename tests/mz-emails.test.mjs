// MOZLYT emails share one layout (supabase/functions/_shared/mz-email.ts) and the owner's rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const F = new URL('../supabase/functions/', import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, F), 'utf8');
const shared = read('_shared/mz-email.ts');
const users = ['notify-admin', 'notify-franchise-approved', 'notify-providers', 'send-renewal-reminders'];
const BROWNS = ['#2a2118', '#4a3a2b', '#c98b66', '#d99a73', '#cfc8bd', '#e6e1d8', '#c98a5e', '#0e0d0c'];

test('each function keeps an identical copy of the shared layout', () => {
  for (const f of users) assert.equal(read(f + '/mz-email.ts'), shared, f);
});

test('layout and emails use MOZLYT colours and no written-out links', () => {
  for (const f of users) {
    const s = (read(f + '/emails.ts') + shared).toLowerCase();
    for (const c of BROWNS) assert.ok(!s.includes(c), f + ' ' + c);
    assert.ok(!/copy this address|word-break:break-all">\$\{/.test(s), f);
    assert.match(read(f + '/index.ts'), /from '\.\/emails\.ts'/);
  }
});

test('Supabase Auth templates are built, branded and keep the Supabase variables', () => {
  const T = JSON.parse(fs.readFileSync(new URL('../supabase/templates/auth/subjects.json', import.meta.url), 'utf8'));
  assert.equal(T.length, 6);
  for (const t of T) {
    const h = fs.readFileSync(new URL('../supabase/templates/auth/' + t.file, import.meta.url), 'utf8');
    assert.match(h, /logo-light\.png/);
    assert.ok(/\{\{ \.ConfirmationURL \}\}|\{\{ \.Token \}\}/.test(h), t.file);
    assert.ok(!/copy this address/i.test(h), t.file);
  }
});
