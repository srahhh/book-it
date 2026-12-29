import asyncio, json, sys
from playwright.async_api import async_playwright
from snap import FLAT, PSEUDO
BASE='file:///home/claude/bookclub/v2.html'
# (name, route, setup, selector, width)
PHONE = [
 ("Reaction / default", "notes", "S.noteBook=PAST[0].t;S.tagOpen=true", "#tag-row .st.lab", 180),
 ("Reaction / selected", "notes", "S.noteBook=PAST[0].t;S.tags=['cry']", ".composer .st.lab.on", 180),
 ("Reaction / on a note", "notes", "S.noteBook=PAST[0].t", ".mytag", 200),
 ("Reaction picker", "notes", "S.noteBook=PAST[0].t;S.tagOpen=true", "#tag-row", 342),
 ("Star rating / your rating", "notes", "S.noteBook=PAST[0].t;S.myStars[PAST[0].t]=4", ".rate", 342),
 ("Toggle", "books", "", ".toggle", 342),
 ("Club switcher", "dashboard", "multiClubs(); route='dashboard'", "main .clubtabs", 342),
 ("Invite card", "dashboard", "S.demoSmall=true", ".invcard", 342),
 ("Activity card / rate the book", "dashboard", "S.eve=true", ".recent .nudge", 342),
 ("Activity card / notes", "dashboard", "", ".recent .ract:not(.nudge)", 342),
 ("Recent activity", "dashboard", "", ".recent", 390),
 ("Shortlist talk", "shortlist", "", ".talk", 300),
 ("Bring picker", "meet", "S.meetTab='bring';myItems().push('Cheese','Homemade hummus');saveItems()", "#meet-bring .stack:has(#bring-l)", 342),
]
DESK = [
 ("Sort menu / closed", "books", "", ".sortsel", 240),
 ("Sort menu / open", "books", "S.sortOpen=true", ".sortsel", 240),
 ("Desktop sidebar", "dashboard", "multiClubs(); route='dashboard'", ".tabs", 273),
 ("Happening now banner", "reminder", "", ".banner", 1103),
 ("Meeting hero / desktop", "dashboard", "", ".hero", 1103),
]
async def run(kind, items):
    W,H = (390,844) if kind=='phone' else (1440,900)
    out=[]; css=None; body=None
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width':W,'height':H}, reduced_motion='reduce', has_touch=(kind=='phone'), is_mobile=(kind=='phone'))
        for name, route, setup, sel, w in items:
            pg = await ctx.new_page()
            await pg.route('**/*', lambda r: r.abort() if 'file://' not in r.request.url else r.continue_())
            await pg.goto(BASE+'#'+route); await pg.wait_for_timeout(300)
            if setup: await pg.evaluate(setup+";render()")
            await pg.wait_for_timeout(200)
            await pg.evaluate("document.querySelectorAll('.late').forEach(e=>e.classList.add('in'))")
            if css is None: css = await pg.evaluate(FLAT); body = await pg.evaluate("document.body.className")
            await pg.evaluate(PSEUDO)
            await pg.evaluate("""document.querySelectorAll('.app .back, .app .ext .u, .app .tlink').forEach(el => { if (el.disabled) return;
              [...el.childNodes].forEach(n => { if (n.nodeType === 3 && n.textContent.trim()){ const s = document.createElement('span'); s.style.cssText = 'border-bottom:1px solid currentColor;padding-bottom:3px'; s.textContent = n.textContent; n.replaceWith(s); } }); })""")
            # keep the ancestor context classes (dark band etc.) by wrapping in a stub with the same ancestor classes
            html = await pg.evaluate("""(sel) => { const el = document.querySelector(sel); if (!el) return null;
              let h = el.outerHTML, p = el.parentElement;
              while (p && !p.classList.contains('app')){ const t = p.tagName.toLowerCase(); h = '<' + t + ' class="' + p.className + '" style="display:contents">' + h + '</' + t + '>'; p = p.parentElement; }
              const app = document.querySelector('.app'); return '<div class="' + app.className + '" style="display:block;min-height:0;background:none">' + h + '</div>'; }""", sel)
            out.append({'name':name,'html':html,'w':w}); print(name, 'ok' if html else 'MISSING')
            await pg.close()
        await b.close()
    return {'css':css,'body':body,'items':out,'W':W,'H':H}
data = {'phone': asyncio.run(run('phone', PHONE)), 'desktop': asyncio.run(run('desktop', DESK))}
json.dump(data, open('comps.json','w'))
