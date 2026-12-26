// Live chat: replies from HQ's AI assistant say so in the customer's chat (26 Dec 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const acc = readFileSync(new URL('../js/mz-account.js', import.meta.url), 'utf8');
test("the assistant's replies are labelled in the customer's chat", () => {
  assert.ok(acc.includes("(m.from_ai ? 'MOZLYT assistant (AI) &middot; ' : '')"));
});
