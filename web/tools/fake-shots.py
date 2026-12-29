import base64, json, sys, time, asyncio
from playwright.async_api import async_playwright
b64 = lambda d: base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip("=")
exp = int(time.time()) + 3600*24
jwt = b64({"alg":"HS256","typ":"JWT"}) + "." + b64({"sub":"u1","exp":exp,"iat":exp-7200,"role":"authenticated","aud":"authenticated","session_id":"s1","is_anonymous":True}) + ".sig"
sess = {"access_token": jwt, "refresh_token": "r", "expires_at": exp, "expires_in": 3600, "token_type": "bearer", "user": {"id":"u1","aud":"authenticated","role":"authenticated","app_metadata":{},"user_metadata":{},"created_at":"2026-01-01T00:00:00Z"}}
cookie_val = "base64-" + base64.b64encode(json.dumps(sess).encode()).decode().replace("+","-").replace("/","_").rstrip("=")
pages = sys.argv[1].split(",")
widths = [int(w) for w in (sys.argv[2] if len(sys.argv) > 2 else "390,1440").split(",")]
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        for w in widths:
            ctx = await br.new_context(viewport={"width": w, "height": 900}, device_scale_factor=1)
            await ctx.add_cookies([{"name":"sb-localhost-auth-token","value":cookie_val,"domain":"localhost","path":"/"},{"name":"bookit-club","value":"c1","domain":"localhost","path":"/"}])
            pg = await ctx.new_page()
            await pg.add_init_script("try{sessionStorage.setItem('bk-splash','1')}catch(e){}")
            for path in pages:
                await pg.goto(f"http://localhost:3123{path}", wait_until="networkidle", timeout=120000)
                await pg.wait_for_timeout(800)
                name = path.strip("/").replace("/","_").replace("?","_").replace("=","-").replace("&","_") or "home"
                await pg.screenshot(path=f"/home/claude/work/fake/{name}-{w}.png", full_page=True)
                print(name, w, await pg.title())
            await ctx.close()
        await br.close()
asyncio.run(main())
