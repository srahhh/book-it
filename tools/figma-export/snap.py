import asyncio, json, sys, re, base64, mimetypes, os
from playwright.async_api import async_playwright
from screens import SCREENS
BASE='file:///home/claude/bookclub/v2.html'
PSEUDO = r'''
(() => {
  const props = ['position','top','left','right','bottom','width','height','background-color','background-image','background-size','background-position','background-repeat','border-radius','box-shadow','opacity','transform','z-index','display','border','mix-blend-mode','color','font-size','font-family','font-weight','line-height','margin','inset'];
  let n = 0;
  document.querySelectorAll('.app *, .app').forEach(el => {
    if (el.closest('svg')) return;
    for (const ps of ['::before','::after']){
      const cs = getComputedStyle(el, ps); const c = cs.content;
      if (!c || c === 'none' || c === 'normal' || cs.display === 'none') continue;
      const sp = document.createElement('span'); sp.className = 'pz';
      sp.setAttribute('style', props.map(p => p + ':' + cs.getPropertyValue(p)).join(';') + ';pointer-events:none');
      const txt = c.replace(/^["']|["']$/g, ''); if (txt && c.startsWith('"')) sp.textContent = txt;
      if (ps === '::before') el.insertBefore(sp, el.firstChild); else el.appendChild(sp);
      el.classList.add(ps === '::before' ? 'pzb' : 'pza'); n++;
    }
  });
  return n;
})()'''
FLAT = r'''
(() => { let out = '';
  const walk = rules => { for (const r of rules){
    if (r instanceof CSSMediaRule){ if (matchMedia(r.conditionText).matches) walk(r.cssRules); }
    else if (r instanceof CSSSupportsRule){ if (CSS.supports(r.conditionText)) walk(r.cssRules); }
    else if (r instanceof CSSFontFaceRule || r instanceof CSSImportRule) {}
    else out += r.cssText + '\n'; } };
  for (const s of document.styleSheets){ try { walk(s.cssRules); } catch(e){} }
  return out; })()'''
async def main(kind):
    W,H = {'phone':(390,844),'tablet':(768,1024)}.get(kind,(1440,900))
    todo = [x for x in SCREENS if kind!='tablet' or x[0][:2] in ('02','11','12','20','24','34')]
    out=[]; css=None; bodycls=None
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width':W,'height':H}, reduced_motion='reduce', has_touch=(kind!='desktop'), is_mobile=(kind!='desktop'))
        for name, route, setup in todo:
            pg = await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.route('**/*', lambda r: r.abort() if 'file://' not in r.request.url else r.continue_())
            await pg.goto(BASE+'#'+route); await pg.wait_for_timeout(350)
            await pg.evaluate("try{sessionStorage.setItem('bk-splash','1')}catch(e){}")
            if setup: await pg.evaluate(setup+";render()")
            await pg.wait_for_timeout(250)
            await pg.evaluate("document.querySelectorAll('.late').forEach(e=>e.classList.add('in')); if(typeof placePill==='function') placePill(true)")
            await pg.wait_for_timeout(250)
            if css is None:
                css = await pg.evaluate(FLAT); bodycls = await pg.evaluate("document.body.className")
            await pg.evaluate(PSEUDO)
            await pg.evaluate("""document.querySelectorAll('.app .back, .app .ext .u, .app .tlink').forEach(el => { if (el.disabled) return;
              [...el.childNodes].forEach(n => { if (n.nodeType === 3 && n.textContent.trim()){ const s = document.createElement('span'); s.className = 'ulx'; s.style.cssText = 'border-bottom:1px solid currentColor;padding-bottom:3px'; s.textContent = n.textContent; n.replaceWith(s); } }); })""")
            html = await pg.evaluate("""(() => { const a = document.querySelector('.app').cloneNode(true);
              a.querySelectorAll('.splash,video,script,.status-strip,noscript').forEach(e => e.remove());
              return a.outerHTML; })()""")
            await pg.screenshot(path=f'/home/claude/work/fig/png/{kind}-{name[:2]}.png', full_page=True)
            out.append({'name':name,'html':html,'errs':errs})
            await pg.close()
        await b.close()
    json.dump({'css':css,'body':bodycls,'shots':out,'W':W,'H':H}, open(f'{kind}.json','w'))
    print(kind, len(out), [ (o['name'],o['errs']) for o in out if o['errs']])
if __name__ == '__main__': os.makedirs('/home/claude/work/fig/png', exist_ok=True)
if __name__ == "__main__": asyncio.run(main(sys.argv[1]))
