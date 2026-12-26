// Live chat: replies from HQ's AI assistant say so in the customer's chat (26 Dec 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const acc = readFileSync(new URL('../js/mz-account.js', import.meta.url), 'utf8');
test("the assistant's replies are labelled in the customer's chat", () => {
  assert.ok(acc.includes("(m.from_ai ? 'MOZLYT assistant (AI) &middot; ' : '')"));
});
test('the chat checks for a reply every 2 seconds for 40 seconds after the customer sends, and promises no reply time', () => {
  assert.ok(acc.includes('fastTill = Date.now() + 40000'));
  assert.ok(acc.includes('n < fastTill || n - lastAt >= 8000'));
  assert.ok(!acc.includes('within a few hours'));
  assert.ok(acc.includes('We reply here as soon as we can.'));
});
