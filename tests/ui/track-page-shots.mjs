// Phone pictures of mozlyt.com/track.html with pretend answers from the database (no network).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import puppeteer from 'puppeteer-core'; import chromium from '@sparticuz/chromium';
const ROOT = process.argv[2], OUT = process.argv[3];
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.ico': 'image/x-icon' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }).listen(8769);
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), args: [...chromium.args, '--no-sandbox'], headless: true });
const R = []; const ok = (n, c, i = '') => R.push([n, !!c, i]); const wait = (ms) => new Promise(r => setTimeout(r, ms));
const K = '3f2a9c1e-7b44-4d2a-9e51-0c8d7e6f5a41';
const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const ANS = {
  on_the_way: { id: 1024, placed_at: ago(26), stage: 'on_the_way', paid: true, total: 450, currency: 'GH₵', items: [{ name: 'Massage gun', qty: 1 }, { name: 'Massage oil', qty: 2 }], delivery: { status: 'out', out_at: ago(1) } },
  delivered: { id: 1024, placed_at: ago(30), stage: 'delivered', paid: true, total: 450, currency: 'GH₵', items: [{ name: 'Massage gun', qty: 1 }, { name: 'Massage oil', qty: 2 }], delivery: { status: 'delivered', out_at: ago(5), delivered_at: ago(4) } },
  received: { id: 1031, placed_at: ago(0.2), stage: 'received', paid: false, total: 300, currency: 'GH₵', items: [{ name: 'Foam Roller and Massage Ball Set', qty: 1 }], delivery: null },
};
for (const [name, ans] of [['t1-on-its-way', ANS.on_the_way], ['t2-received', ANS.received], ['t3-delivered', ANS.delivered], ['t4-wrong-link', null]]) {
  const pg = await b.newPage(); await pg.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; pg.on('pageerror', e => errs.push(String(e))); await pg.setRequestInterception(true); let asked = null;
  pg.on('request', rq => { const u = rq.url();
    if (/\/rest\/v1\/rpc\/track_order/.test(u)) { asked = rq.postData(); return rq.respond({ contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(ans) }); }
    if (/supabase\.co/.test(u)) return rq.respond({ contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{}' });
    if (!u.startsWith('http://localhost:8769')) return rq.abort(); rq.continue(); });
  await pg.goto(`http://localhost:8769/track.html?o=${ans ? ans.id : 99}&k=${K}`, { waitUntil: 'networkidle0' }); await wait(800);
  const t = await pg.evaluate(() => document.body.innerText);
  if (ans) {
    ok(name + ': shows the order and its stage', t.includes('Order #' + ans.id) && t.includes(ans.items[0].name), t.slice(0, 300));
    ok(name + ': asked with the order and key', asked && JSON.parse(asked).p_order === ans.id && JSON.parse(asked).p_key === K, asked);
  } else ok(name + ': explains and offers help', t.includes('We could not find that order') && t.includes('Message on WhatsApp'), t);
  ok(name + ': no sideways scroll', await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  ok(name + ': no page errors', !errs.length, errs.join('|'));
  await pg.screenshot({ path: `${OUT}/${name}.png`, fullPage: true }); await pg.close();
}
{ const pg = await b.newPage(); await pg.setRequestInterception(true); let calls = 0;
  pg.on('request', rq => { if (/track_order/.test(rq.url())) calls++; if (!rq.url().startsWith('http://localhost:8769')) return rq.abort(); rq.continue(); });
  await pg.goto('http://localhost:8769/track.html?o=1&k=abc', { waitUntil: 'networkidle0' }); await wait(500);
  ok('a broken link does not even ask the database', calls === 0 && (await pg.evaluate(() => document.body.innerText)).includes('could not find')); await pg.close(); }
for (const [n, c, i] of R) console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  -> ' + i));
console.log(R.filter(x => x[1]).length + '/' + R.length); await b.close(); srv.close();
