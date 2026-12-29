import json, re, sys
from build import inline
D=json.load(open('comps.json'))
def doc(kind, out):
    d=D[kind]; W,H=d['W'],d['H']; css=d['css'].replace('100vh',f'{H}px').replace('100vw',f'{W}px').replace('100cqw',f'{W}px')
    css=re.sub(r'env\(safe-area-inset-[a-z]+\)','0px',css); css=inline(css)
    extra='.back,.ext .u,.lk{background-image:none!important;text-decoration:none!important}.pzb::before{content:none!important}.pza::after{content:none!important}.late{opacity:1!important;transform:none!important}\n'
    extra+='.comp .tabs{position:relative!important;top:0!important;height:900px!important;width:273px!important;background:#EDEBE8}.comp .side-dip{display:block!important}\n'
    body=''
    for it in d['items']:
        st=f"width:{it['w']}px;margin:40px;position:relative;display:block"
        if it['name'].startswith('Sort menu'): st+=';background:#62545E;padding:16px;'+('height:300px' if 'open' in it['name'] else '')
        body+=f'<div class="comp" data-name="{it["name"]}" style="{st}">{inline(it["html"])}</div>\n'
    open(out,'w').write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{css}\n{extra}</style></head><body class="{d["body"]}" style="margin:0;background:#F5F3F0;width:{max(W,1300)}px">{body}</body></html>')
    print(out, len(d['items']))
doc('phone','c1.html'); doc('desktop','c2.html')
