// MOZLYT UI standard guard (docs/ui-standard.md). Run: node --test tests/
// 1. Every page with a dropdown or a dialog (or a script that builds them: mz-crm, mz-ledger) loads js/mz-ui.js, before mz-api.js.
// 2. No dropdown opts out of the MOZLYT list (data-native).
// 3. Browser pop-ups (alert/confirm/prompt) may only shrink: batch 2 replaces the ones left, and new ones fail.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const ROOT = new URL('..', import.meta.url).pathname;
const files = execSync('git ls-files "*.html" "*.js" _src', { cwd: ROOT }).toString().split('\n').filter(f => f && !f.startsWith('tests/') && f !== 'js/mz-ui.js');
const read = f => readFileSync(ROOT + f, 'utf8');
const strip = s => s.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
const POPUP = /(^|[^.\w$])(alert|confirm|prompt)\s*\(/g;
// What is left for batch 2. Lower these as pop-ups are replaced; never raise them.
const LEFT = { 'admin.html': 60, 'franchise.html': 18, 'seller.html': 6, 'rider.html': 4, 'store.html': 1, 'provider.html': 1 };

test('every page with a dropdown or dialog loads js/mz-ui.js before mz-api.js', () => {
  const bad = [];
  for (const f of files.filter(f => f.endsWith('.html'))) {
    const s = read(f);
    // scripts that build dropdowns at run time count as dropdowns on every page that loads them
    if (!/<select/.test(s) && !(strip(s).match(POPUP) || []).length && !/LZ\.ui/.test(s) && !/js\/mz-(crm|ledger)\.js/.test(s)) continue;
    const ui = s.search(/<script src="[^"]*js\/mz-ui\.js"><\/script>/), api = s.search(/<script src="[^"]*js\/mz-api\.js/);
    if (ui < 0 || (api >= 0 && ui > api)) bad.push(f);
  }
  assert.deepEqual(bad, [], 'Add <script src="/js/mz-ui.js"></script> before mz-api.js on:\n' + bad.join('\n'));
});

test('no dropdown opts out of the MOZLYT list', () => {
  const bad = files.filter(f => /<select[^>]*\bdata-native\b|setAttribute\(\s*['"]data-native/.test(read(f)));
  assert.deepEqual(bad, [], bad.join('\n'));
});

test('browser pop-ups only go down (alert, confirm, prompt)', () => {
  const over = [];
  for (const f of files) {
    const n = (strip(read(f)).match(POPUP) || []).length;
    if (n > (LEFT[f] || 0)) over.push(`${f}: ${n} (allowed ${LEFT[f] || 0}). Use LZ.ui.for('App name').confirm / ask / tell / ok / fail instead.`);
  }
  assert.deepEqual(over, [], over.join('\n'));
});

test('the shared system is in place and saved for offline use', () => {
  const ui = readFileSync(ROOT + 'js/mz-ui.js', 'utf8');
  assert.match(ui, /LZ\.ui\.pick = pick/);
  assert.match(ui, /mz-ui-css/);
  assert.match(read('sw.js'), /'js\/mz-ui\.js'/);
});
