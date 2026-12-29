import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width':1600,'height':1000})
        await pg.route('**/*', lambda r: r.abort() if 'file://' not in r.request.url and not r.request.url.startswith('data:') else r.continue_())
        await pg.goto('file:///home/claude/work/fig/'+sys.argv[1]); await pg.wait_for_timeout(800)
        els = await pg.query_selector_all('.shot')
        for i in [int(x) for x in sys.argv[3].split(',')]:
            await els[i].screenshot(path=f'/tmp/{sys.argv[2]}{i}.png')
        await b.close()
asyncio.run(main())
