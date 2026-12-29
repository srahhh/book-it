import json, re, base64, mimetypes, os, sys
ROOT='/home/claude/bookclub/'
cache={}
def datauri(path):
    path=path.split('?')[0].split('#')[0]
    if path in cache: return cache[path]
    f=os.path.join(ROOT,path)
    if not os.path.exists(f): return None
    mt=mimetypes.guess_type(f)[0] or ('image/webp' if f.endswith('.webp') else 'application/octet-stream')
    cache[path]='data:%s;base64,%s'%(mt, base64.b64encode(open(f,'rb').read()).decode()); return cache[path]
def inline(s):
    def u(m):
        d=datauri(m.group(2)); return 'url("%s")'%d if d else m.group(0)
    s=re.sub(r'url\((["\']?)(assets/[^"\')]+)\1\)', u, s)
    s=re.sub(r'url\(&quot;(assets/[^&]+)&quot;\)', lambda m: 'url(&quot;%s&quot;)'%(datauri(m.group(1)) or m.group(1)), s)
    def src(m):
        d=datauri(m.group(2)); return '%s="%s"'%(m.group(1), d) if d else m.group(0)
    s=re.sub(r'(src|poster|href)="(assets/[^"]+)"', src, s)
    return s
def build(kind, idx_from, idx_to, out):
    d=json.load(open(f'{kind}.json')); W,H=d['W'],d['H']
    css=d['css']
    css=css.replace('100vh',f'{H}px').replace('100dvh',f'{H}px').replace('100svh',f'{H}px').replace('100vw',f'{W}px').replace('100cqw',f'{W}px')
    css=re.sub(r'env\(safe-area-inset-[a-z]+\)','0px',css)
    css=inline(css)
    extra = '.back,.ext .u,.lk{background-image:none!important;text-decoration:none!important}.back:disabled{text-decoration:none!important}.pzb::before{content:none!important}.pza::after{content:none!important}.splash,.proto{display:none!important}\n'
    if kind in ('phone','tablet'): extra += '.tabs{position:relative!important;bottom:auto!important;top:auto!important}\n'
    else: extra += '.tabs{position:relative!important;top:0!important;height:auto!important;align-self:stretch!important}\n'
    extra += f'.shot{{width:{W}px;position:relative;overflow:hidden;margin:0 0 80px 0}} .shot>.app{{min-height:{H}px}}\n'
    shots=d['shots'][idx_from:idx_to]
    body=''.join(f'<div class="shot" data-name="{kind.title()} / {s["name"]}">{inline(s["html"])}</div>\n' for s in shots)
    doc=f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><style>{css}\n{extra}</style></head><body class="{d["body"]}" style="margin:0;padding:40px;background:#fff;width:{W}px">{body}</body></html>'
    open(out,'w').write(doc); print(out, round(len(doc)/1e6,1),'MB', len(shots),'screens')
if __name__=='__main__':
    k=sys.argv[1]; a=int(sys.argv[2]); b=int(sys.argv[3]); build(k,a,b,sys.argv[4])
