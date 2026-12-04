"""Brand cards for «نبض السوق» (Mind Up identity: navy/blue/green, Thmanyah, logo top-left, no emoji, no phone).
python3 cards.py  -> writes HTML to /tmp/blogcards/*.html ; render with node render.js -> site/blog/img/*.jpg
Kinds: cover (1600x840, blog hero + og:image + X), fig (in-article visual, 1600x900), post (1080x1350 FB/LinkedIn)."""
import os, json, html, re
OUT = "/tmp/blogcards"; os.makedirs(OUT, exist_ok=True)
E = html.escape
FONTS = "file:///home/user/mind-up/site/assets/fonts/"
LOGO = "file:///home/user/mind-up/site/assets/img/lockup-light-text.png"

CSS = """
@font-face{font-family:D;src:url(%(f)sthmanyah-display-Black.woff2)}
@font-face{font-family:DB;src:url(%(f)sthmanyah-display-Bold.woff2)}
@font-face{font-family:S;src:url(%(f)sthmanyah-sans-Medium.woff2)}
@font-face{font-family:SB;src:url(%(f)sthmanyah-sans-Bold.woff2)}
*{margin:0;box-sizing:border-box}
html,body{margin:0;width:%(w)dpx;height:%(h)dpx;overflow:hidden}
.cv{position:absolute;inset:0;overflow:hidden;direction:rtl;color:#EEF0FA;font-family:S;
 background:radial-gradient(70%% 60%% at 0%% 0%%,rgba(66,81,176,.75),transparent 70%%),radial-gradient(55%% 60%% at 100%% 55%%,rgba(35,183,116,.42),transparent 70%%),linear-gradient(180deg,#0B1030 0%%,#060818 100%%)}
.cv:after{content:"";pointer-events:none;position:absolute;inset:0;opacity:.16;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/></filter><rect width='160' height='160' filter='url(%%23n)' opacity='.55'/></svg>")}
.orb{position:absolute;border:1.5px solid rgba(245,240,232,.16);border-radius:50%%}
.logo{position:absolute;top:%(pad)dpx;left:%(pad)dpx;height:%(lh)dpx;direction:ltr}
.pill{position:absolute;top:%(pad)dpx;right:%(pad)dpx;font-family:SB;font-size:%(ps)dpx;padding:.35em 1em;border-radius:999px;background:rgba(35,183,116,.16);color:#5EEBA8;border:1px solid rgba(94,235,168,.35)}
.foot{position:absolute;bottom:%(pad)dpx;right:%(pad)dpx;left:%(pad)dpx;display:flex;justify-content:space-between;align-items:center;font-size:%(fs)dpx;color:#A3A9CC}
.foot b{font-family:SB;color:#EEF0FA}
.cv div{text-shadow:0 2px 16px rgba(0,0,0,.55)}
.star{position:absolute;width:26px;height:26px;background:#F5F0E8;clip-path:polygon(50%% 0,60%% 40%%,100%% 50%%,60%% 60%%,50%% 100%%,40%% 60%%,0 50%%,40%% 40%%);opacity:.8}
"""

def page(w, h, body, pad=64, lh=54, ps=26, fs=24):
    css = CSS % dict(f=FONTS, w=w, h=h, pad=pad, lh=lh, ps=ps, fs=fs)
    return f"<!doctype html><html><head><meta charset=utf-8><style>{css}</style></head><body><div class=cv>{body}</div></body></html>"

def deco(w, h):
    return (f'<i class="orb" style="width:{h*1.3:.0f}px;height:{h*1.3:.0f}px;left:{-h*.55:.0f}px;bottom:{-h*.75:.0f}px"></i>'
            f'<i class="orb" style="width:{h*.9:.0f}px;height:{h*.9:.0f}px;left:{-h*.3:.0f}px;bottom:{-h*.5:.0f}px"></i>'
            f'<i class="star" style="left:{h*.62:.0f}px;bottom:{h*.36:.0f}px"></i>')

PH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "photos")
def photo(slug, kind):
    f = os.path.join(PH, slug + ".jpg")
    if not os.path.exists(f): return ""
    img = f'<img src="file://{f}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:{"center 40%" if kind!="post" else "35% center"}">'
    ov = {"cover": "radial-gradient(28% 42% at 16% 55%,rgba(6,8,24,.82),transparent 75%),linear-gradient(270deg,rgba(6,8,24,.96) 0%,rgba(6,8,24,.86) 48%,rgba(11,16,48,.45) 78%,rgba(11,16,48,.25) 100%),linear-gradient(0deg,rgba(6,8,24,.9) 0%,transparent 30%),radial-gradient(50% 60% at 100% 0%,rgba(66,81,176,.55),transparent 70%)",
          "post": "linear-gradient(0deg,rgba(6,8,24,.97) 0%,rgba(6,8,24,.9) 52%,rgba(11,16,48,.35) 80%,rgba(11,16,48,.2) 100%),radial-gradient(60% 40% at 100% 100%,rgba(35,183,116,.3),transparent 70%)",
          "fig": "linear-gradient(0deg,rgba(6,8,24,.93),rgba(6,8,24,.88))"}[kind]
    return img + f'<i style="position:absolute;inset:0;background:{ov}"></i>'

def foot(left="mindupagency249-rgb.github.io/mind-up/site/blog"):
    return f'<div class="foot"><span><b>نبض السوق</b> · مدونة Mind Up · بقلم محمد مبارك</span><span style="direction:ltr;font-size:.85em">{E(left)}</span></div>'

def cover(a):  # 1600x840
    w, h = 1600, 840
    b = (photo(a["_slug"], "cover") + deco(w, h) + f'<img class="logo" src="{LOGO}"><span class="pill">{E(a["sector"])}</span>'
         f'<div style="position:absolute;top:140px;bottom:120px;right:64px;left:64px;display:flex;gap:56px;align-items:center">'
         f'<div style="flex:1"><div style="font-family:DB;font-size:{a.get("ts",76)}px;line-height:1.28">{E(a["title"])}</div>'
         f'<div style="margin-top:26px;font-size:30px;line-height:1.6;color:#C9CDE6;max-width:900px">{E(a["dek"])}</div></div>'
         f'<div style="text-align:center;min-width:360px"><div style="font-family:D;font-size:{a.get("ss",190)}px;line-height:1;color:#5EEBA8;direction:ltr;text-shadow:0 10px 60px rgba(35,183,116,.45)">{E(a["stat"])}</div>'
         f'<div style="margin-top:18px;font-size:24px;line-height:1.5;color:#A3A9CC;max-width:380px;margin-inline:auto">{E(a["statlabel"])}</div></div></div>' + foot())
    return page(w, h, b)

def fig(a):  # 1600x900 in-article visual: vs (2 boxes + arrow) or trio (3 boxes)
    w, h = 1600, 900; f = a["fig"]
    def box(v, l, c):
        return (f'<div style="flex:1;padding:44px 36px;border-radius:32px;background:rgba(12,16,44,.62);border:1px solid rgba(255,255,255,.12);text-align:center">'
                f'<div style="font-family:D;font-size:{f.get("vs",104)}px;line-height:1.1;color:{c};direction:{'rtl' if re.search('[\u0600-\u06FF]',v) else 'ltr'}">{E(v)}</div>'
                f'<div style="margin-top:18px;font-size:30px;line-height:1.5;color:#C9CDE6">{E(l)}</div></div>')
    cols = ["#7B89F0", "#5EEBA8", "#F5F0E8"]
    items = f["items"]
    inner = ""
    for i, (v, l) in enumerate(items):
        if i and f.get("arrow"):
            inner += '<div style="font-family:D;font-size:90px;color:#5EEBA8;align-self:center">←</div>'
        inner += box(v, l, cols[i % 3] if not f.get("arrow") else (cols[0] if i == 0 else cols[1]))
    b = (photo(a["_slug"], "fig") + deco(w, h) + f'<img class="logo" src="{LOGO}"><span class="pill">{E(a["sector"])}</span>'
         f'<div style="position:absolute;top:140px;bottom:120px;right:64px;left:64px;display:flex;flex-direction:column;justify-content:center"><div style="font-family:DB;font-size:60px;line-height:1.3">{E(f["head"])}</div>'
         f'<div style="display:flex;gap:28px;margin-top:56px;align-items:stretch">{inner}</div>'
         f'<div style="margin-top:34px;font-size:22px;color:#6E7499">المصدر: {E(f["src"])}</div></div>' + foot())
    return page(w, h, b)

def post(a):  # 1080x1350 for FB / LinkedIn feed
    w, h = 1080, 1350
    b = (photo(a["_slug"], "post") + deco(w, h) + f'<img class="logo" src="{LOGO}"><span class="pill">{E(a["sector"])}</span>'
         f'<div style="position:absolute;top:170px;bottom:150px;right:64px;left:64px;display:flex;flex-direction:column;justify-content:{"flex-end" if photo(a["_slug"],"post") else "center"}">'
         f'<div style="font-family:D;font-size:{a.get("pss",230)}px;line-height:1;color:#5EEBA8;direction:ltr;text-align:right;text-shadow:0 10px 60px rgba(35,183,116,.45)">{E(a["stat"])}</div>'
         f'<div style="margin-top:26px;font-size:32px;line-height:1.55;color:#A3A9CC">{E(a["statlabel"])}</div>'
         f'<div style="margin-top:56px;font-family:DB;font-size:{a.get("pts",74)}px;line-height:1.3">{E(a["hook"])}</div>'
         f'<div style="margin-top:48px;align-self:flex-start;font-family:SB;font-size:30px;padding:16px 34px;border-radius:999px;background:#23B774;color:#fff">اقرأ التحليل كاملاً في «نبض السوق»</div></div>'
         + foot("Mind Up"))
    return page(w, h, b, pad=64, lh=58, ps=28, fs=26)

A = json.load(open(os.path.join(os.path.dirname(__file__), "cards.json")))
jobs = []
ONLY = os.environ.get("ONLY")
for slug, a in A.items():
    a["_slug"] = slug
    if ONLY and slug != ONLY: continue
    for kind, fn, size in (("cover", cover, (1600, 840)), ("fig", fig, (1600, 900)), ("post", post, (1080, 1350))):
        p = f"{OUT}/{slug}-{kind}.html"; open(p, "w").write(fn(a)); jobs.append([p, f"{slug}-{kind}", size])
json.dump(jobs, open(f"{OUT}/jobs.json", "w"))
print(len(jobs), "cards")
