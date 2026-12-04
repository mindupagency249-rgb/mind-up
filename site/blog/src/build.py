#!/usr/bin/env python3
"""Mind Up blog builder. Static pages for GitHub Pages, no dependencies.

Usage:  python3 site/blog/src/build.py
Reads   site/blog/src/articles/*.md  (front matter + light markdown, see README.md here)
Writes  site/blog/index.html, site/blog/<sector>/index.html, site/blog/<slug>/index.html, site/blog/feed.xml
        and refreshes the <!--blog:latest--> blocks on site/index.html and site/companies/index.html.
"""
import html, json, os, re, sys, datetime
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from sectors import SECTORS, READERS, OFFERS  # noqa: E402
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(HERE)), "aeo"))
import aeo  # noqa: E402  (shared entity graph: Organization + Person, sitemap, llms.txt)

BLOG = os.path.dirname(HERE)
SITE = os.path.dirname(BLOG)
BASE = "https://mindupagency249-rgb.github.io/mind-up/site/"
SEC = {s["id"]: s for s in SECTORS}
SUBNAME = {(s["id"], k): v for s in SECTORS for k, v in s["subs"]}
MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]
V = "b4"  # cache-buster for blog.css / blog.js

e = lambda s: html.escape(str(s), quote=True)


def ardate(iso):
    d = datetime.date.fromisoformat(iso)
    return f"{d.day} {MONTHS[d.month - 1]} {d.year}"


# ───────────────────────── article source parsing
def parse(path):
    raw = open(path, encoding="utf-8").read()
    m = re.match(r"---\n(.*?)\n---\n(.*)", raw, re.S)
    if not m:
        raise SystemExit(f"{path}: missing front matter")
    meta, body = {}, m.group(2)
    meta["sources"] = []
    for line in m.group(1).splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        k, _, v = line.partition(":")
        k, v = k.strip(), v.strip()
        if k == "source":
            t, pub, date, url = [x.strip() for x in v.split("|")]
            meta["sources"].append({"t": t, "pub": pub, "date": date, "url": url})
        elif k in ("sectors", "subs", "related"):
            meta[k] = [x.strip() for x in v.split(",") if x.strip()]
        else:
            meta[k] = v
    meta.setdefault("status", "published")
    for k in ("slug", "title", "dek", "date", "sectors", "offer"):
        if k not in meta:
            raise SystemExit(f"{path}: missing {k}")
    for s in meta["sectors"]:
        if s not in SEC:
            raise SystemExit(f"{path}: unknown sector {s}")
    if meta["offer"] not in OFFERS:
        raise SystemExit(f"{path}: unknown offer {meta['offer']}")
    meta["body_md"] = body
    meta["words"] = len(re.findall(r"\S+", re.sub(r":::.*", "", body)))
    meta["mins"] = max(3, round(meta["words"] / 150))  # Arabic long-form reading pace
    return meta


def inline(t, a):
    t = e(t)
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+)\)", r'<a href="\2" target="_blank" rel="noopener">\1</a>', t)
    def ref(m):
        n = int(m.group(1))
        if n < 1 or n > len(a["sources"]):
            raise SystemExit(f"{a['slug']}: source [{n}] does not exist")
        return f'<sup class="ref"><a href="#src-{n}" aria-label="المصدر {n}">{n}</a></sup>'
    t = re.sub(r"\[\^(\d+)\]", ref, t)
    return t


def offer_box(key, a, where, root):
    o = OFFERS[key]
    src = f"blog-{a['slug']}-{where}"[:60]
    if o["kind"] == "gc":
        btn = f'<a class="btn primary" data-gc="{e(src)}" href="#">{e(o["btn"])} <span class="ar">←</span></a>'
    elif o["kind"] == "diag":
        btn = f'<a class="btn primary" data-diag="{e(src)}" href="#">{e(o["btn"])} <span class="ar">←</span></a>'
    elif o["kind"] == "tool":
        btn = f'<a class="btn primary" data-btool="{e(o["tool"])}" data-src="{e(src)}" href="#">{e(o["btn"])} <span class="ar">←</span></a>'
    else:
        btn = f'<a class="btn primary" href="{root}{o["href"]}?src={e(src)}">{e(o["btn"])} <span class="ar">←</span></a>'
    return (f'<aside class="b-offer"><span class="tag green">أداة مجانية من Mind Up</span>'
            f'<h3>{e(o["title"])}</h3><p>{e(o["line"])}</p>{btn}</aside>') if o["kind"] != "page" else \
           (f'<aside class="b-offer"><span class="tag">للشركات</span><h3>{e(o["title"])}</h3><p>{e(o["line"])}</p>{btn}</aside>')


def with_fig(a, html_body, root):
    """Put the article's brand figure before its second section heading."""
    if not has_img(a["slug"], "fig"):
        return html_body
    fig = (f'<figure class="b-fig"><img src="{root}blog/img/{a["slug"]}-fig.jpg?v={V}" alt="" loading="lazy" width="1600" height="900"></figure>\n')
    idx = [m.start() for m in re.finditer(r"<h2", html_body)]
    at = idx[1] if len(idx) > 1 else (idx[0] if idx else len(html_body))
    return html_body[:at] + fig + html_body[at:]


def body_html(a, root):
    out, lst, para = [], [], []
    lines = a["body_md"].strip().splitlines()
    i = 0

    def flush():
        nonlocal lst, para
        if para:
            out.append("<p>" + inline(" ".join(para), a) + "</p>")
            para = []
        if lst:
            out.append("<ul>" + "".join(f"<li>{inline(x, a)}</li>" for x in lst) + "</ul>")
            lst = []
    while i < len(lines):
        ln = lines[i].rstrip()
        if not ln.strip():
            flush()
        elif ln.startswith(":::"):
            flush()
            kind = ln[3:].strip()
            block = []
            i += 1
            while i < len(lines) and lines[i].strip() != ":::":
                block.append(lines[i].strip())
                i += 1
            if kind.startswith("offer"):
                key = kind.split()[1] if len(kind.split()) > 1 else a["offer"]
                out.append(offer_box(key, a, "mid", root))
            elif kind == "note":
                ttl, rest = block[0], " ".join(block[1:])
                out.append(f'<aside class="b-note"><b>{inline(ttl, a)}</b><p>{inline(rest, a)}</p></aside>')
            elif kind == "numbers":
                cells = []
                for b in block:
                    if b:
                        n, _, lbl = b.partition("|")
                        cells.append(f'<div><b>{inline(n.strip(), a)}</b><span>{inline(lbl.strip(), a)}</span></div>')
                out.append('<div class="b-nums">' + "".join(cells) + "</div>")
            elif kind == "mindup":
                out.append('<aside class="b-mindup"><span class="label">من دفتر Mind Up</span>' +
                           "".join(f"<p>{inline(b, a)}</p>" for b in block if b) + "</aside>")
        elif ln.startswith("## "):
            flush()
            out.append(f"<h2>{inline(ln[3:], a)}</h2>")
        elif ln.startswith("> "):
            flush()
            out.append(f'<blockquote>{inline(ln[2:], a)}</blockquote>')
        elif ln.startswith("- "):
            if para:
                flush()
            lst.append(ln[2:])
        else:
            if lst:
                flush()
            para.append(ln.strip())
        i += 1
    flush()
    return "\n".join(out)


# ───────────────────────── shared pieces
def head(title, desc, root, url, kind="website", extra="", img=None):
    return f"""<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{e(url)}">
<meta property="og:type" content="{kind}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{e(url)}">
<meta property="og:image" content="{e(img or "https://mindupagency249-rgb.github.io/mind-up/tools/kit/og-center.jpg")}">
<meta property="og:locale" content="ar_AR">
<meta property="og:site_name" content="Mind Up Growth Systems">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#060818">
<link rel="icon" href="{root}assets/img/logo.png">
<link rel="alternate" type="application/rss+xml" title="نبض السوق من Mind Up" href="{root}blog/feed.xml">
<link rel="stylesheet" href="{root}assets/site.css?v=t12">
<link rel="stylesheet" href="{root}blog/blog.css?v={V}">
<script>try{{if(localStorage.getItem("mu_theme")==="light")document.documentElement.setAttribute("data-theme","light")}}catch(e){{}}</script>
{extra}</head>
"""


def foot(root):
    return f"""<script src="{root}config.js"></script>
<script src="{root}assets/site.js"></script>
<script src="{root}blog/blog.js?v={V}"></script>
<script src="{root}../t.js" defer></script><!-- mind-up analytics -->
</body>
</html>
"""


IMGDIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "img")


def has_img(slug, kind):
    return os.path.exists(os.path.join(IMGDIR, f"{slug}-{kind}.jpg"))


def card(a, root, big=False):
    s0 = SEC[a["sectors"][0]]
    tags = "".join(f'<span class="tag">{e(SEC[s]["name"])}</span>' for s in a["sectors"][:2])
    subs = " ".join(a.get("subs", []))
    return (f'<article class="b-card rv" data-sec="{e(" ".join(a["sectors"]))}" data-sub="{e(subs)}">'
            f'<a href="{root}blog/{a["slug"]}/" class="b-card-in">'
            + (f'<img class="b-card-img" src="{root}blog/img/{a["slug"]}-cover.jpg?v={V}" alt="" loading="lazy" width="1600" height="840">' if has_img(a["slug"], "cover") else "") +
            f'<div class="b-card-top"><i data-i="{s0["icon"]}"></i>{tags}</div>'
            f'<h3>{e(a["title"])}</h3><p class="muted">{e(a["dek"])}</p>'
            f'<div class="b-meta"><span>{ardate(a["date"])}</span><span>·</span><span>{a["mins"]} دقائق قراءة</span></div>'
            f'</a></article>')


def signup(root, pre=None, compact=False, where="hub"):
    pre = pre or []
    secs = "".join(
        f'<label class="chk"><input type="checkbox" name="sec" value="{s["id"]}"{" checked" if s["id"] in pre else ""}>'
        f'<span>{e(s["name"])}</span></label>' for s in SECTORS)
    readers = "".join(f'<option value="{k}">{e(v)}</option>' for k, v in READERS)
    head_ = ('<span class="label">نشرة نبض السوق · مجانية</span><h2>تحليل واحد كل أسبوع… عن قطاعك أنت</h2>'
             '<p class="muted">اختر قطاعك، وتصلك المقالات التي تخصّه في بريدك، مع ملخص لأهم ما حدث في السودان والعالم وأثره على سوقك. بلا إزعاج، وتلغي الاشتراك متى شئت.</p>')
    return f"""<div class="b-join{' compact' if compact else ''}" id="join">
  <div class="b-join-copy">{head_}</div>
  <form class="b-form" data-where="{where}" novalidate>
    <div class="row2"><label>الاسم<input name="name" autocomplete="name" required></label>
    <label>البريد الإلكتروني<input name="email" type="email" autocomplete="email" dir="ltr" required></label></div>
    <fieldset><legend>قطاعك (اختر واحداً أو أكثر)</legend><div class="chks">{secs}</div></fieldset>
    <div class="row2"><label>أنت<select name="reader"><option value="" selected disabled>اختر ما يصفك</option>{readers}</select></label>
    <label><span>الشركة أو النشاط <small>(اختياري)</small></span><input name="company" autocomplete="organization"></label></div>
    <div class="row2 more"><label><span>المنصب <small>(اختياري)</small></span><input name="role" autocomplete="organization-title"></label>
    <label><span>البلد أو المدينة <small>(اختياري)</small></span><input name="city"></label></div>
    <div class="row2"><label>المستوى<select name="tier"><option value="free" selected>قارئ: النشرة المجانية</option><option value="council">بريميوم: 12,000 جنيه في الشهر</option><option value="executive">المجلس التنفيذي: طلب انضمام</option></select></label>
    <label class="tier-x"><span>الإيراد الشهري التقريبي <small>(للفلترة فقط)</small></span><select name="revenue"><option value="">اختر</option><option value="lt10k">أقل من 10,000$</option><option value="10-50k">10,000$ إلى 50,000$</option><option value="gt50k">أكثر من 50,000$</option><option value="na">لا أملك نشاطاً تجارياً</option></select></label></div>
    <label class="more"><span>ما الذي تريد أن نكتب عنه؟ <small>(اختياري)</small></span><input name="topic" placeholder="مثلاً: أسعار الاستيراد، الطاقة الشمسية للمصانع"></label>
    <button class="btn primary" type="submit">اشترك في نشرة قطاعي <span class="ar">←</span></button>
    <p class="fine muted">نستخدم بريدك لإرسال النشرة فقط، ولا نشاركه مع أي جهة.</p>
    <div class="b-msg" role="status" aria-live="polite"></div>
  </form>
</div>"""


def membership():
    tiers = [
        ("free", "مجاني · مفتوح للجميع", "قارئ نبض السوق", "لكل من يريد أن يفهم السوق: صاحب شركة، أو مدير، أو فريلانسر، أو قارئ فضولي.",
         ["نشرة أسبوعية لقطاعك في بريدك", "كل المقالات والتحليلات، بلا قيود", "قناة واتساب لقطاعك (قريباً)", "أدوات التشخيص والحاسبات المجانية"],
         "اشترك مجاناً", "", ""),
        ("council", "بريميوم · 12,000 جنيه في الشهر", "مجلس نبض السوق", "لأصحاب ومديري المشاريع والشركات الذين يريدون نقاشاً أعمق مع أقرانهم في القطاع نفسه.",
         ["قروب واتساب مغلق لقطاعك، أعضاؤه مشتركون مثلك", "ملخص شهري معمّق لقطاعك بالأرقام", "جلسة نقاش شهرية أونلاين مع محمد مبارك", "أولوية وخصم في الورش، ونسخة مبكرة من كتاب «نظام النمو» عند إطلاقه"],
         "اشترك في البريميوم", " hot", "تدفع بنفس طريقة دفع موقعنا: بنكك أو تطبيقات الدفع، وترفع الإيصال، ونضيفك للقروب بعد التأكيد."),
        ("executive", "بالترشيح · مقاعد محدودة", "المجلس التنفيذي", "لقادة الشركات الكبيرة: مجموعة صغيرة من صنّاع القرار في كل قطاع.",
         ["كل مزايا البريميوم", "تقرير قطاعي ربع سنوي خاص", "لقاءات مائدة مستديرة مغلقة", "تشخيص على مستوى الشركة بأولوية"],
         "قدّم طلب الانضمام", "", "كل طلب يُراجع قبل القبول."),
    ]
    cards = "".join(
        f'<article class="b-tier{hot}" data-tier-card="{k}"><span class="tag{" green" if k == "free" else ""}">{e(tag)}</span><h3>{e(t)}</h3><p class="muted">{e(who)}</p>'
        f'<ul>{"".join(f"<li>{e(x)}</li>" for x in li)}</ul>'
        f'{f"<p class=fine>{e(note)}</p>" if note else ""}'
        f'<a class="btn {"primary" if k == "free" else "ghost"} wide" href="#join" data-pick-tier="{k}">{e(cta)} <span class="ar">←</span></a></article>'
        for k, tag, t, who, li, cta, hot, note in tiers)
    return (f'<section class="b-sec" id="membership" style="padding-top:0"><div class="wrap">'
            f'<div class="head"><span class="label">عضوية نبض السوق</span><h2>ثلاثة مستويات، والبداية مجانية</h2>'
            f'<p class="muted">ابدأ قارئاً مجاناً. ومن أراد نقاشاً أعمق مع أقرانه، فالبريميوم بـ12,000 جنيه في الشهر (حوالي دولار واحد). والمجلس التنفيذي بالترشيح.</p></div>'
            f'<div class="b-tiers">{cards}</div>'
            f'<div class="b-soon"><span class="label">قريباً</span><ul>'
            f'<li><b>كتاب «نظام النمو»</b>: الإطلاق قريباً، والمشتركون أول من يعرف.</li>'
            f'<li><b>قنوات واتساب القطاعات</b>: قناة لكل قطاع تصلك فيها المقالات.</li>'
            f'<li><b>تقرير رمضان 2027 للسلع الاستهلاكية</b>: تقرير قطاعي معمّق.</li>'
            f'</ul></div></div></section>')


def routes(root, where):
    return f"""<div class="b-routes">
  <a href="{root}companies/?src=blog-{where}-routes"><b>صاحب شركة متوسطة أو كبيرة؟</b><span>أنظمة اكتساب العملاء وتحويل الإيرادات</span></a>
  <a data-diag="blog-{where}-routes" href="#"><b>مشروع صغير أو فريلانسر؟</b><span>تشخيص مجاني بنتيجة فورية</span></a>
  <a href="{root}blog/#latest"><b>تقرأ بدافع الفضول؟</b><span>كل المقالات، بلا تسجيل</span></a>
</div>"""


# ───────────────────────── structured data (AEO)
BLOG_ID = BASE + "blog/#blog"


def graph(*nodes):
    return {"@context": "https://schema.org", "@graph": [aeo.ENTITY["org"], aeo.ENTITY["person"], aeo.ENTITY["website"], *nodes]}


def crumbs(url, items):
    return {"@type": "BreadcrumbList", "@id": url + "#crumbs", "itemListElement": [
        {"@type": "ListItem", "position": i, "name": n, "item": u} for i, (n, u) in enumerate(items, 1)]}


def blog_node():
    return {"@type": "Blog", "@id": BLOG_ID, "url": BASE + "blog/", "name": "نبض السوق · مدونة Mind Up",
            "alternateName": "Market Pulse by Mind Up", "inLanguage": "ar",
            "description": "تحليلات بالفصحى يكتبها محمد مبارك عن الاقتصاد والقطاعات في السودان والعالم، وما تعنيه للشركات بالأرقام.",
            "author": {"@id": aeo.PERSON_ID}, "publisher": {"@id": aeo.ORG_ID}, "isPartOf": {"@id": aeo.WEB_ID}}


def ld_tag(obj):
    return f'<script type="application/ld+json">{json.dumps(obj, ensure_ascii=False, separators=(",", ":"))}</script>\n'


def article_ld(a, url, s0):
    art = {"@type": "Article", "@id": url + "#article", "headline": a["title"], "description": a["dek"], "abstract": a["dek"],
           "datePublished": a["date"], "dateModified": a.get("updated", a["date"]), "inLanguage": "ar",
           "author": {"@id": aeo.PERSON_ID}, "publisher": {"@id": aeo.ORG_ID}, "isPartOf": {"@id": BLOG_ID},
           "mainEntityOfPage": url, "url": url, "wordCount": a["words"],
           "articleSection": [SEC[x]["name"] for x in a["sectors"]],
           "about": [{"@type": "Thing", "name": SEC[x]["name"]} for x in a["sectors"]] + [{"@type": "Country", "name": "السودان"}],
           "keywords": [SUBNAME[(a["sectors"][0], x)] for x in a.get("subs", []) if (a["sectors"][0], x) in SUBNAME],
           "citation": [{"@type": "CreativeWork", "name": x["t"], "url": x["url"], "publisher": {"@type": "Organization", "name": x["pub"]}}
                        for x in a["sources"]]}
    if has_img(a["slug"], "cover"):
        art["image"] = f'{BASE}blog/img/{a["slug"]}-cover.jpg'
    return graph(art, crumbs(url, [("Mind Up", BASE), ("نبض السوق", BASE + "blog/"), (s0["name"], f'{BASE}blog/{s0["id"]}/'), (a["title"], url)]))


# ───────────────────────── pages
def build_article(a, arts):
    root = "../../"
    url = f"{BASE}blog/{a['slug']}/"
    s0 = SEC[a["sectors"][0]]
    sub_tags = "".join(f'<a class="tag" href="{root}blog/{a["sectors"][0]}/#{x}">{e(SUBNAME.get((a["sectors"][0], x), x))}</a>'
                       for x in a.get("subs", []) if (a["sectors"][0], x) in SUBNAME)
    sec_tags = "".join(f'<a class="tag green" href="{root}blog/{s}/">{e(SEC[s]["name"])}</a>' for s in a["sectors"])
    srcs = "".join(f'<li id="src-{i}"><a dir="auto" href="{e(x["url"])}" target="_blank" rel="noopener">{e(x["t"])}</a>'
                   f' <span class="muted">· {e(x["pub"])} · {e(x["date"])}</span></li>'
                   for i, x in enumerate(a["sources"], 1))
    rel = [x for x in arts if x["slug"] != a["slug"] and set(x["sectors"]) & set(a["sectors"])]
    rel += [x for x in arts if x["slug"] != a["slug"] and x not in rel]
    rel_html = "".join(card(x, root) for x in rel[:3])
    ld = article_ld(a, url, s0)
    extra = (f'<meta property="article:published_time" content="{a["date"]}">\n'
             + ld_tag(ld))
    stat = ""
    if has_img(a["slug"], "cover"):
        stat = (f'<img class="b-hero" src="{root}blog/img/{a["slug"]}-cover.jpg?v={V}" alt="{e(a.get("stat", ""))}: {e(a.get("statlabel", ""))}" width="1600" height="840">')
    elif a.get("stat"):
        stat = (f'<div class="b-cover"><i data-i="{s0["icon"]}"></i><b>{e(a["stat"])}</b>'
                f'<span>{e(a.get("statlabel", ""))}</span></div>')
    share_t = e(a["title"])
    out = head(f'{a["title"]} | نبض السوق من Mind Up', a["dek"], root, url, "article", extra,
               f'{BASE}blog/img/{a["slug"]}-cover.jpg' if has_img(a["slug"], "cover") else None)
    out += f"""<body data-root="{root}" data-page="blog" data-article="{e(a['slug'])}" data-secs="{e(' '.join(a['sectors']))}">
<div class="b-progress" aria-hidden="true"><i></i></div>
<article class="b-article">
<header class="b-head wrap">
  <nav class="b-crumbs"><a href="{root}blog/">نبض السوق</a><span>/</span><a href="{root}blog/{s0['id']}/">{e(s0['name'])}</a></nav>
  <div class="b-tags">{sec_tags}{sub_tags}</div>
  <h1>{e(a['title'])}</h1>
  <p class="lead">{e(a['dek'])}</p>
  <div class="b-byline"><img src="{root}assets/img/founder-portrait.webp" alt="" width="48" height="48"><div><b>محمد مبارك</b><span>{ardate(a['date'])} · {a['mins']} دقائق قراءة</span></div></div>
  {stat}
</header>
<div class="b-body wrap">
{with_fig(a, body_html(a, root), root)}
<section class="b-end">
  <span class="label">ماذا يعني هذا لشركتك؟</span>
  {offer_box(a['offer'], a, 'end', root)}
  {routes(root, a['slug'][:24])}
</section>
<section class="b-sources" aria-labelledby="srch"><h2 id="srch">المصادر</h2><ol>{srcs}</ol>
<p class="muted fine">كل رقم في هذا المقال منسوب إلى مصدره وتاريخه. ما ليس منسوباً هو رأيي وتحليلي الشخصي، لا خبر.</p></section>
<aside class="b-author"><img src="{root}assets/img/founder-portrait.webp" alt="محمد مبارك" width="96" height="96" loading="lazy">
<div><span class="label">الكاتب</span><b>محمد مبارك</b><p class="muted">مؤسس Mind Up Growth Systems. يعمل في التسويق والمبيعات ونمو الأعمال مع شركات سودانية داخل السودان وخارجه، ويكتب هنا عن السوق كما يراه من طاولة العمل: بالأرقام، وبالقصة.</p></div></aside>
<div class="b-share"><span class="muted">شارك المقال:</span>
<a data-share="linkedin" href="#">LinkedIn</a><a data-share="x" href="#">X</a><a data-share="facebook" href="#">Facebook</a><a data-share="whatsapp" href="#">واتساب</a><button type="button" data-share="copy">نسخ الرابط</button></div>
</div>
</article>
<section class="b-sec"><div class="wrap">{signup(root, a['sectors'], True, 'article-' + a['slug'][:30])}</div></section>
<section class="b-sec" style="padding-top:0"><div class="wrap"><div class="head"><span class="label">اقرأ أيضاً</span><h2>من القطاع نفسه وما حوله</h2></div><div class="b-grid">{rel_html}</div></div></section>
"""
    out += foot(root)
    d = os.path.join(BLOG, a["slug"])
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, "index.html"), "w", encoding="utf-8").write(out)


def plural(n):
    if n == 0: return "قريباً"
    if n == 1: return "مقال واحد"
    if n == 2: return "مقالان"
    if n <= 10: return f"{n} مقالات"
    return f"{n} مقالاً"


def sector_cards(root, arts):
    out = []
    for s in SECTORS:
        n = sum(1 for a in arts if s["id"] in a["sectors"])
        subs = "".join(f'<span>{e(v)}</span>' for _, v in s["subs"])
        out.append(f'<a class="b-sector rv" href="{root}blog/{s["id"]}/"><div class="b-sector-top"><i data-i="{s["icon"]}"></i>'
                   f'<span class="muted">{plural(n)}</span></div>'
                   f'<h3>{e(s["name"])} <bdi class="en">{s["en"]}</bdi></h3><p class="muted">{e(s["desc"])}</p>'
                   f'<div class="b-subs">{subs}</div></a>')
    return "".join(out)


def build_hub(arts):
    root = "../"
    url = BASE + "blog/"
    chips = '<button class="on" data-f="all">الكل</button>' + "".join(
        f'<button data-f="{s["id"]}">{e(s["name"])}</button>' for s in SECTORS)
    out = head("نبض السوق | مدونة Mind Up: السوق السوداني والعالم، قطاعاً قطاعاً",
               "تحليلات بالفصحى يكتبها محمد مبارك عن الاقتصاد والسياسة والقطاعات في السودان والعالم، وما تعنيه لشركتك بالأرقام.", root, url,
               extra=ld_tag(graph(blog_node() | {"blogPost": [{"@id": f'{BASE}blog/{a["slug"]}/#article'} for a in arts]},
                                  crumbs(url, [("Mind Up", BASE), ("نبض السوق", url)]))))
    out += f"""<body data-root="{root}" data-page="blog">
<section class="hero slim b-hero">
  <div class="wrap"><div class="hero-copy">
    <span class="label">نبض السوق · مدونة Mind Up يكتبها محمد مبارك</span>
    <h1>اقرأ السوق… <span class="grad">قبل أن يقرأك.</span></h1>
    <p class="lead">ما يحدث في العالم يصل إلى السودان، ثم إلى رفّ متجرك وفاتورة مصنعك. هنا أحكي لك القصة كاملة: الخبر، وسببه، وأثره على قطاعك، وماذا تفعل به شركتك.</p>
    <div class="btns"><a class="btn primary" href="#join">اشترك في نشرة قطاعك <span class="ar">←</span></a><a class="btn ghost" href="#latest">تصفّح كزائر</a></div>
  </div></div>
</section>
<div class="wrap b-mine hide" data-mine></div>
<section class="b-sec" id="sectors" style="padding-top:0"><div class="wrap">
  <div class="head"><span class="label">القطاعات</span><h2>اختر قطاعك</h2><p class="muted">ستة قطاعات، ولكل قطاع فروعه. ادخل من الباب الأقرب إلى عملك.</p></div>
  <div class="b-sectors">{sector_cards(root, arts)}</div>
</div></section>
<section class="b-sec" id="latest" style="padding-top:0"><div class="wrap">
  <div class="head"><span class="label">أحدث المقالات</span><h2>آخر ما كتبت</h2></div>
  <div class="b-filter" role="toolbar" aria-label="تصفية حسب القطاع">{chips}</div>
  <div class="b-grid" data-list>{''.join(card(a, root) for a in arts)}</div>
  <p class="b-empty muted hide">لا مقالات في هذا القطاع بعد. اشترك، ويصلك أول مقال فور نشره.</p>
</div></section>
{membership()}
<section class="b-sec" style="padding-top:0"><div class="wrap">{signup(root)}</div></section>
<section class="b-sec" style="padding-top:0"><div class="wrap">{routes(root, 'hub')}</div></section>
"""
    out += foot(root)
    open(os.path.join(BLOG, "index.html"), "w", encoding="utf-8").write(out)


def build_sector(s, arts):
    root = "../../"
    url = f"{BASE}blog/{s['id']}/"
    mine = [a for a in arts if s["id"] in a["sectors"]]
    chips = '<button class="on" data-f="all">كل الفروع</button>' + "".join(
        f'<button data-f="{k}" id="{k}">{e(v)}</button>' for k, v in s["subs"])
    offer_key = "gc"
    listing = "".join(card(a, root) for a in mine)
    sec_ld = {"@type": "CollectionPage", "@id": url + "#page", "url": url, "name": f'{s["name"]} | نبض السوق', "description": s["desc"],
              "inLanguage": "ar", "isPartOf": {"@id": BLOG_ID}, "about": {"@type": "Thing", "name": s["name"], "alternateName": s["en"]},
              "hasPart": [{"@id": f'{BASE}blog/{a["slug"]}/#article'} for a in mine]}
    out = head(f'{s["name"]} | نبض السوق من Mind Up', s["desc"], root, url,
               extra=ld_tag(graph(blog_node(), sec_ld, crumbs(url, [("Mind Up", BASE), ("نبض السوق", BASE + "blog/"), (s["name"], url)]))))
    out += f"""<body data-root="{root}" data-page="blog" data-sector="{s['id']}">
<section class="hero slim b-hero">
  <div class="wrap"><div class="hero-copy">
    <nav class="b-crumbs"><a href="{root}blog/">نبض السوق</a><span>/</span><span>{e(s['name'])}</span></nav>
    <span class="label"><i data-i="{s['icon']}" class="b-hico"></i> قطاع {e(s['name'])} <bdi>{s['en']}</bdi></span>
    <h1>{e(s['name'])}</h1>
    <p class="lead">{e(s['desc'])}</p>
    <div class="btns"><a class="btn primary" href="#join">اشترك في نشرة {e(s['name'])} <span class="ar">←</span></a></div>
  </div></div>
</section>
<section class="b-sec" style="padding-top:0"><div class="wrap">
  <div class="b-filter" role="toolbar" aria-label="تصفية حسب الفرع" data-by="sub">{chips}</div>
  <div class="b-grid" data-list>{listing}</div>
  <p class="b-empty muted{'' if not mine else ' hide'}">نكتب الآن أول مقالات هذا {'الفرع' if mine else 'القطاع'}. اشترك، ويصلك المقال فور نشره.</p>
</div></section>
<section class="b-sec" style="padding-top:0"><div class="wrap b-side">{offer_box(offer_key, {'slug': 'sector-' + s['id']}, 'page', root)}</div></section>
<section class="b-sec" style="padding-top:0"><div class="wrap">{signup(root, [s['id']], False, 'sector-' + s['id'])}</div></section>
<section class="b-sec" style="padding-top:0"><div class="wrap"><div class="head"><span class="label">قطاعات أخرى</span></div><div class="b-sectors small">{sector_cards(root, arts)}</div></div></section>
"""
    out += foot(root)
    d = os.path.join(BLOG, s["id"])
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, "index.html"), "w", encoding="utf-8").write(out)


def build_feed(arts):
    items = "".join(
        f"<item><title>{e(a['title'])}</title><link>{BASE}blog/{a['slug']}/</link><guid>{BASE}blog/{a['slug']}/</guid>"
        f"<pubDate>{datetime.datetime.fromisoformat(a['date']).strftime('%a, %d %b %Y 06:00:00 +0000')}</pubDate>"
        f"<description>{e(a['dek'])}</description>"
        + "".join(f"<category>{e(s)}</category>" for s in a["sectors"]) + "</item>" for a in arts)
    rss = (f'<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>نبض السوق من Mind Up</title>'
           f"<link>{BASE}blog/</link><description>تحليلات قطاعية يكتبها محمد مبارك</description><language>ar</language>{items}</channel></rss>\n")
    open(os.path.join(BLOG, "feed.xml"), "w", encoding="utf-8").write(rss)
    # machine-readable index for the newsletter and the content calendar
    idx = [{k: a[k] for k in ("slug", "title", "dek", "date", "sectors", "offer", "mins")} | {"subs": a.get("subs", []), "url": f"{BASE}blog/{a['slug']}/"} for a in arts]
    open(os.path.join(BLOG, "articles.json"), "w", encoding="utf-8").write(json.dumps(idx, ensure_ascii=False, indent=1))


def inject(path, root, arts, where):
    p = os.path.join(SITE, path)
    s = open(p, encoding="utf-8").read()
    cards = "".join(card(a, root) for a in arts[:3])
    block = (f'<!--blog:latest-->\n<section class="b-home" id="blog"><div class="wrap">'
             f'<div class="b-home-head"><div><span class="label rv">نبض السوق · مدونة Mind Up</span>'
             f'<h2 class="rv">{"اقرأ السوق قبل أن يقرأك" if where == "home" else "قراءات لقطاعكم"}</h2>'
             f'<p class="muted rv">تحليلات أسبوعية بالفصحى عن السودان والعالم، قطاعاً قطاعاً، بقلم محمد مبارك.</p></div>'
             f'<a class="btn ghost sm rv" href="{root}blog/?src=site-{where}">كل المقالات والقطاعات <span class="ar">←</span></a></div>'
             f'<div class="b-grid">{cards}</div></div></section>\n<!--/blog:latest-->')
    if "<!--blog:latest-->" not in s:
        raise SystemExit(f"{path}: marker <!--blog:latest--> missing")
    s = re.sub(r"<!--blog:latest-->.*?<!--/blog:latest-->", lambda m: block, s, flags=re.S)
    if "blog/blog.css" not in s:
        s = s.replace(f'<link rel="stylesheet" href="{root}assets/site.css?v=t12">',
                      f'<link rel="stylesheet" href="{root}assets/site.css?v=t12">\n<link rel="stylesheet" href="{root}blog/blog.css?v={V}">')
    s = re.sub(r'blog/blog\.css\?v=\w+', f'blog/blog.css?v={V}', s)
    open(p, "w", encoding="utf-8").write(s)


def main():
    src = os.path.join(HERE, "articles")
    arts = [parse(os.path.join(src, f)) for f in sorted(os.listdir(src)) if f.endswith(".md")]
    arts = [a for a in arts if a["status"] == "published"]
    arts.sort(key=lambda a: (a["date"], a.get("order", "0")), reverse=True)
    for a in arts:
        build_article(a, arts)
    for s in SECTORS:
        build_sector(s, arts)
    build_hub(arts)
    build_feed(arts)
    inject("index.html", "", arts, "home")
    inject("companies/index.html", "../", arts, "companies")
    print(f"built {len(arts)} articles, {len(SECTORS)} sectors")
    aeo.main()  # refresh JSON-LD on main pages + sitemap.xml + llms.txt with the new articles


if __name__ == "__main__":
    main()
