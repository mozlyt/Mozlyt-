# Browser checks: every MOZLYT dropdown opens the MOZLYT list (js/mz-ui.js), not the phone's grey picker,
# in each page's own colours (light public pages and dark app pages). Serve this repo on :8766 first:
#   python3 -m http.server 8766    then    python3 tests/ui/mz_picker_ui.py
import asyncio, os
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.abspath(__file__)); SHOTS=os.path.join(ROOT,'shots'); os.makedirs(SHOTS,exist_ok=True)
R=[]
def ok(n,c,i=""):
  R.append((n,bool(c),i)); print(("PASS " if c else "FAIL ")+n+(" — "+str(i) if i and not c else ""), flush=True)
OPEN="document.querySelectorAll('.lz-pick-wrap:not(.out)').length"
async def page(b, path, touch, vp):
  ctx=await b.new_context(viewport=vp,device_scale_factor=2 if touch else 1,has_touch=touch,is_mobile=touch,service_workers="block"); pg=await ctx.new_page(); errs=[]
  pg.on("pageerror", lambda e: errs.append(str(e)))
  await pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://localhost:8766") else r.abort())
  await pg.goto("http://localhost:8766/"+path, wait_until="domcontentloaded"); await pg.wait_for_timeout(1200)
  return ctx, pg, errs
async def tapsel(pg, sel, touch):
  await pg.locator(sel).scroll_into_view_if_needed()
  if touch: await pg.tap(sel)
  else: await pg.click(sel)
  await pg.wait_for_timeout(300)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    for name,vp,touch in (("phone",{"width":390,"height":844},True),("desktop",{"width":1366,"height":900},False)):
      # 1. public booking page (light)
      ctx,pg,errs=await page(b,"gh/index.html",touch,vp); who=f"gh booking ({name}): "
      await pg.evaluate("window.CH=[];document.addEventListener('change',e=>CH.push(e.target.id+'='+e.target.value))")
      await pg.evaluate("(()=>{var s=document.getElementById('btime');var h=s.closest('[hidden]');while(h){h.hidden=false;h=s.closest('[hidden]')}var d=s.closest('dialog');if(d&&!d.open)d.showModal&&d.show()})()")
      vis=await pg.evaluate("(r=>r.width>0&&r.height>0)(document.getElementById('btime').getBoundingClientRect())")
      if not vis: await pg.evaluate("document.body.prepend(document.getElementById('btime').closest('label'))")
      await tapsel(pg,"#btime",touch)
      t=await pg.evaluate("(document.querySelector('.lz-pick')||{}).innerText||''")
      ok(who+"Time opens the MOZLYT list, titled and complete", await pg.evaluate(OPEN)==1 and t.startswith('Time') and 'Overnight (10 PM to 6 AM)' in t, t)
      bg=await pg.evaluate("[getComputedStyle(document.querySelector('.lz-pick')).backgroundColor, getComputedStyle(document.querySelector('.lz-pick-o.on i')).backgroundColor]")
      ok(who+"in MOZLYT colours: white panel, MOZLYT green tick", bg==['rgb(255, 255, 255)','rgb(31, 157, 107)'], bg)
      await pg.screenshot(path=f"{SHOTS}/gh-booking-{name}.png")
      if touch: await pg.tap(".lz-pick-o:has-text('Evening')")
      else: await pg.click(".lz-pick-o:has-text('Evening')")
      await pg.wait_for_timeout(250)
      ok(who+"the choice is kept and the page is told once", await pg.evaluate("document.getElementById('btime').value")=='Evening' and await pg.evaluate("CH.join()")=='btime=Evening' and await pg.evaluate(OPEN)==0, await pg.evaluate("CH.join()"))
      ok(who+"no page errors", not errs, errs); await ctx.close()
      # 2. MOZLYT HQ admin (dark theme)
      ctx,pg,errs=await page(b,"admin.html",touch,vp); who=f"admin, dark ({name}): "
      await pg.evaluate("document.body.insertAdjacentHTML('afterbegin','<div style=\"padding:20px;position:relative;z-index:5\" id=\"labx\"></div>');document.getElementById('labx').appendChild(document.getElementById('ovR').closest('label'))")
      await tapsel(pg,"#ovR",touch)
      t=await pg.evaluate("(document.querySelector('.lz-pick')||{}).innerText||''")
      ok(who+"Period opens the MOZLYT list with the current choice ticked", t.startswith('Period') and await pg.evaluate("document.querySelector('.lz-pick-o.on').textContent.trim()")=='Last 30 days', t)
      bg=await pg.evaluate("getComputedStyle(document.querySelector('.lz-pick')).backgroundColor")
      ok(who+"follows the dark theme (mz-dark.css)", bg=='rgb(11, 16, 22)', bg)
      await pg.screenshot(path=f"{SHOTS}/admin-dark-{name}.png")
      await pg.keyboard.press("Escape"); await pg.wait_for_timeout(250)
      ok(who+"Escape closes it without a change", await pg.evaluate(OPEN)==0 and await pg.evaluate("document.getElementById('ovR').value")=='30')
      ok(who+"the shared dialogs are ready for batch 2", await pg.evaluate("!!(window.LZ&&LZ.ui&&LZ.ui.for&&LZ.ui.pick)"))
      ok(who+"no page errors from mz-ui", not [e for e in errs if 'mz-ui' in e or 'LZ' in e], errs); await ctx.close()
      # 3. a country page made from the template
      ctx,pg,errs=await page(b,"zw/index.html",touch,vp); who=f"zw country page ({name}): "
      n=await pg.evaluate("document.querySelectorAll('select').length")
      ok(who+"loads the system once", await pg.evaluate("document.querySelectorAll('#mz-ui-css').length")==1 and n>0, n)
      await ctx.close()
    await b.close()
  f=[r for r in R if not r[1]]; print(f"\n{len(R)-len(f)} of {len(R)} passed"); raise SystemExit(1 if f else 0)
asyncio.run(main())
