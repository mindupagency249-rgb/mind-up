#!/usr/bin/env python3
"""Mind Up AEO builder (Answer Engine Optimization). Stdlib only, safe to re-run.

Usage:  python3 site/aeo/aeo.py          (the blog build runs it too)

What it does
  1. Injects into each main site page, between <!--aeo--> and <!--/aeo--> in <head>:
     canonical, og:url, og:locale and one JSON-LD @graph (Organization, Person, WebSite,
     WebPage, Service where relevant, and FAQPage built ONLY from the <details> Q&A
     that is visible on that same page, so markup never says more than the page).
  2. Writes /sitemap.xml and /llms.txt at the repo root (= https://…/mind-up/).

Facts live in ENTITY below. Rule: add a fact here only if it is already public
(on the site or on the founder's/company's public profiles). No invented numbers.
"""
import html, json, os, re, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
REPO = os.path.dirname(SITE)
ROOT_URL = "https://mindupagency249-rgb.github.io/mind-up/"
BASE = ROOT_URL + "site/"
ORG_ID, PERSON_ID, WEB_ID = BASE + "#org", BASE + "#founder", BASE + "#website"

ENTITY = {
    "org": {
        "@type": ["Organization", "ProfessionalService"],
        "@id": ORG_ID,
        "name": "Mind Up",
        "legalName": "Mind Up Growth Systems",
        "alternateName": ["Mind Up Growth Systems", "مايند أب", "مايند اب"],
        "url": BASE,
        "logo": BASE + "assets/img/logo.png",
        "image": "https://mindupagency249-rgb.github.io/mind-up/tools/kit/og-center.jpg",
        "slogan": "نمو بنظام… ما بالحظ",
        "description": ("Mind Up شركة سودانية لأنظمة النمو، أسسها محمد مبارك. تبني للشركات أنظمة لاكتساب العملاء "
                        "وتحويلهم إلى إيرادات: تشخيص القيد، ثم الاستراتيجية والرسائل، ثم البناء والتنفيذ، ثم القياس بالأرقام. "
                        "ليست وكالة سوشيال ميديا؛ السوشيال ميديا أداة واحدة داخل النظام. تعمل مع الشركات المتوسطة والكبيرة "
                        "والمشاريع الصغيرة والفريلانسرز في السودان ومصر والخليج."),
        "founder": {"@id": PERSON_ID},
        "email": "mindupagency249@gmail.com",
        "telephone": "+249119744949",
        "address": {"@type": "PostalAddress", "addressLocality": "الخرطوم", "addressCountry": "SD"},
        "areaServed": [{"@type": "Country", "name": "السودان"}, {"@type": "Country", "name": "مصر"},
                       {"@type": "Place", "name": "دول الخليج العربي"}],
        "knowsAbout": ["أنظمة النمو", "اكتساب العملاء", "تحويل العملاء المحتملين إلى مبيعات", "استراتيجية التسويق",
                       "إدارة المبيعات والإغلاق", "تكلفة اكتساب العميل CAC", "التسويق بالذكاء الاصطناعي",
                       "السوق السوداني", "Growth systems", "Client acquisition", "Sales conversion", "Sudan market"],
        "sameAs": ["https://www.linkedin.com/company/mind-up-agency"],
        "contactPoint": [{"@type": "ContactPoint", "contactType": "sales", "telephone": "+249119744949",
                          "email": "mindupagency249@gmail.com", "availableLanguage": ["ar", "en"]}],
    },
    "person": {
        "@type": "Person",
        "@id": PERSON_ID,
        "name": "محمد مبارك",
        "alternateName": ["Mohammed Mubarak", "Mohamed Mubarak", "Mohammed Mobarak"],
        "jobTitle": "مؤسس Mind Up Growth Systems",
        "worksFor": {"@id": ORG_ID},
        "image": BASE + "assets/img/founder-portrait.webp",
        "url": BASE + "#founder",
        "description": ("مؤسس Mind Up. يبني أنظمة نمو تجعل الشركات تكبر (I build growth systems that scale businesses). "
                        "يعمل في التسويق والمبيعات ونمو الأعمال مع مشاريع وشركات سودانية داخل السودان وخارجه، "
                        "وقدّم الاستشارة لأكثر من 200 براند. يكتب مدونة «نبض السوق» عن الاقتصاد والقطاعات في السودان."),
        "knowsAbout": ["أنظمة النمو", "المبيعات", "التسويق", "السوق السوداني", "Growth systems", "Sales", "Marketing"],
        "nationality": {"@type": "Country", "name": "السودان"},
        "sameAs": ["https://www.linkedin.com/in/mohammed-mobarak-564058395/"],
    },
    "website": {
        "@type": "WebSite", "@id": WEB_ID, "url": BASE, "name": "Mind Up Growth Systems",
        "inLanguage": "ar", "publisher": {"@id": ORG_ID},
    },
}

SERVICES = {
    "cas": {"name": "Client Acquisition System™ (نظام اكتساب العملاء)", "audience": "شركات متوسطة لديها فريق، والعملاء المحتملون لا يأتون بانتظام",
            "description": "تدفق مستمر من العملاء المحتملين المؤهلين: تشخيص القيد وتحليل السوق والمنافسين والجمهور، ثم الاستراتيجية والرسائل وخطة المحتوى، ثم بناء Funnel ومسار اكتساب العملاء، والتنفيذ معكم أو بالكامل عنكم، ومراجعات وتحسين مستمر بالبيانات. ضمان 60 يوماً: إن لم يتحسن المؤشر المتفق عليه نواصل العمل بدون رسوم إضافية.",
            "url": BASE + "companies/#cas"},
    "rcs": {"name": "Revenue Conversion System™ (نظام تحويل الإيرادات)", "audience": "شركات متوسطة لديها عملاء محتملون وفريق مبيعات لكن التحويل ضعيف",
            "description": "تشخيص نقاط فقدان الإيرادات، وتحليل رحلة العميل والمبيعات، وإطار التحويل ونظام المتابعة، ومؤشرات الأداء وآلية القياس، وتشغيل معكم أو إدارة كاملة. ضمان 60 يوماً: إن لم يتحسن المؤشر المتفق عليه نواصل العمل بدون رسوم إضافية.",
            "url": BASE + "companies/#rcs"},
    "large": {"name": "شراكة نمو على مستوى الشركة", "audience": "شركات كبيرة إيراداتها فوق 50,000$ شهرياً",
              "description": "لا باقات جاهزة: قراءة الحساب قبل أي لقاء، وجلسة اكتشاف مع الإدارة، وتشخيص على مستوى الشركة (اكتساب العملاء والتحويل والفريق والقياس)، ثم عرض مفصّل وخطة تنفيذ مربوطة بمؤشرات إيراد متفق عليها.",
              "url": BASE + "companies/#large"},
    "bdb": {"name": "Business Direction Blueprint™", "audience": "مشاريع صغيرة شغالة والنمو واقف",
            "description": "اتجاه واضح وخطة 90 يوم للمشروع الصغير، تبدأ من تشخيص الاختناق.", "url": BASE + "small/#bdb"},
    "cgb": {"name": "Client Growth Blueprint™", "audience": "مشاريع صغيرة تحتاج شريك نمو شهري",
            "description": "شريك نمو شهري للمحتوى والتسويق وجذب العملاء للمشروع الصغير.", "url": BASE + "small/#cgb"},
}

# path (relative to site/) → page settings. FAQ is always read from the page itself.
PAGES = {
    "index.html": {"type": "WebPage", "about": "org", "services": []},
    "companies/index.html": {"type": "WebPage", "about": "org", "services": ["cas", "rcs", "large"]},
    "small/index.html": {"type": "WebPage", "about": "org", "services": ["bdb", "cgb"]},
    "academy/index.html": {"type": "CollectionPage", "about": "org", "services": []},
    "books/free/index.html": {"type": "WebPage", "about": "org", "services": []},
    "books/start/index.html": {"type": "WebPage", "about": "org", "services": []},
    "books/growth/index.html": {"type": "WebPage", "about": "org", "services": []},
    "workshop/index.html": {"type": "WebPage", "about": "org", "services": []},
    "workshop/nizam/index.html": {"type": "WebPage", "about": "org", "services": []},
}

e = lambda s: html.escape(str(s), quote=True)
TAG = re.compile(r"<[^>]+>")


def text(s):
    return re.sub(r"\s+", " ", html.unescape(TAG.sub("", s))).strip()


def visible_faq(src):
    """Q&A pairs from <div class="faq"> blocks only (never pricing <details>)."""
    out = []
    for block in re.findall(r'<div class="faq">(.*?)</div>\s*</div>', src, re.S):
        for q, a in re.findall(r"<details[^>]*>\s*<summary>(.*?)</summary>(.*?)</details>", block, re.S):
            q, a = text(q), text(a)
            if q and a:
                out.append({"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}})
    return out


def meta(src, name):
    m = re.search(r'<meta (?:name|property)="%s" content="([^"]*)"' % re.escape(name), src)
    return html.unescape(m.group(1)) if m else ""


def page_url(rel):
    d = os.path.dirname(rel)
    return BASE + (d + "/" if d else "")


def graph_for(rel, src, cfg):
    url = page_url(rel)
    title = text(re.search(r"<title>(.*?)</title>", src, re.S).group(1))
    page = {"@type": cfg["type"], "@id": url + "#page", "url": url, "name": title,
            "description": meta(src, "description"), "inLanguage": "ar",
            "isPartOf": {"@id": WEB_ID}, "about": {"@id": ORG_ID}, "publisher": {"@id": ORG_ID}}
    g = [ENTITY["org"], ENTITY["person"], ENTITY["website"], page]
    if rel != "index.html":
        g.append({"@type": "BreadcrumbList", "@id": url + "#crumbs", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Mind Up", "item": BASE},
            {"@type": "ListItem", "position": 2, "name": title.split("|")[0].strip(), "item": url}]})
    for k in cfg["services"]:
        s = SERVICES[k]
        g.append({"@type": "Service", "@id": s["url"], "name": s["name"], "description": s["description"],
                  "serviceType": "Growth systems consulting", "provider": {"@id": ORG_ID}, "url": s["url"],
                  "audience": {"@type": "BusinessAudience", "name": s["audience"]},
                  "areaServed": ENTITY["org"]["areaServed"]})
    faq = visible_faq(src)
    if faq:
        g.append({"@type": "FAQPage", "@id": url + "#faq", "mainEntity": faq, "inLanguage": "ar"})
    return url, {"@context": "https://schema.org", "@graph": g}


def inject(rel, cfg):
    p = os.path.join(SITE, rel)
    src = open(p, encoding="utf-8").read()
    src = re.sub(r"\n?<!--aeo-->.*?<!--/aeo-->", "", src, flags=re.S)
    url, ld = graph_for(rel, src, cfg)
    tags = [f'<link rel="canonical" href="{e(url)}">', f'<meta property="og:url" content="{e(url)}">']
    if 'property="og:type"' not in src:
        tags.append('<meta property="og:type" content="website">')
    tags.append('<meta property="og:locale" content="ar_AR">')
    tags.append('<meta property="og:site_name" content="Mind Up Growth Systems">')
    tags.append('<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False, separators=(",", ":")) + "</script>")
    block = "\n<!--aeo-->\n" + "\n".join(tags) + "\n<!--/aeo-->"
    src = src.replace("</head>", block + "\n</head>", 1)
    open(p, "w", encoding="utf-8").write(src)
    return url, len(ld["@graph"][-1]["mainEntity"]) if ld["@graph"][-1]["@type"] == "FAQPage" else 0


def blog_articles():
    p = os.path.join(SITE, "blog", "articles.json")
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else []


def sitemap(urls):
    today = datetime.date.today().isoformat()
    rows = "".join(f"<url><loc>{e(u)}</loc><lastmod>{d or today}</lastmod></url>\n" for u, d in urls)
    open(os.path.join(REPO, "sitemap.xml"), "w", encoding="utf-8").write(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + rows + "</urlset>\n")


def llms(arts):
    o, p = ENTITY["org"], ENTITY["person"]
    lines = [
        "# Mind Up (Mind Up Growth Systems)",
        "",
        "> Mind Up is a Sudanese growth-systems company founded by Mohammed Mubarak (محمد مبارك). "
        "It builds client-acquisition and revenue-conversion systems for companies: diagnose the growth constraint, "
        "then strategy and messaging, then build and run the system, then measure with agreed numbers. "
        "It is not a social-media agency; social media is one tool inside the system. "
        "Serves medium and large companies, small businesses and freelancers in Sudan, Egypt and the Gulf. Site language: Arabic.",
        "",
        "## Key facts",
        f"- Brand name: Mind Up. Full name: Mind Up Growth Systems. Arabic: مايند أب. Slogan: {o['slogan']}",
        "- Founder: Mohammed Mubarak (محمد مبارك). Positioning: \"I build growth systems that scale businesses.\" Has consulted 200+ brands.",
        "- Based in Khartoum, Sudan. Works remotely with companies in Sudan, Egypt and the Gulf (WhatsApp, Zoom).",
        "- Medium companies (US$10,000–50,000 monthly revenue): Client Acquisition System™ or Revenue Conversion System™, chosen after a diagnosis. 60-day guarantee: if the agreed metric does not improve within 60 days, work continues at no extra fee.",
        "- Large companies (over US$50,000 monthly revenue): company-level growth partnership, custom proposal after a discovery session with management. Requests go directly to the founder.",
        "- Small businesses: Business Direction Blueprint™ (direction + 90-day plan) and Client Growth Blueprint™ (monthly growth partner).",
        "- Free tools: Growth Constraint Diagnostic, Lead Value Calculator, CAC Calculator.",
        "- Academy: booklets, workshops and courses in Sudanese Arabic for freelancers and small business owners.",
        "- Sectors: FMCG, energy and solar, heavy equipment and mining, distribution and wholesale, manufacturing, B2B services, retail, cosmetics, education, healthcare, real estate, government suppliers, NGOs.",
        f"- Contact: {o['email']} · WhatsApp +249 119 744 949 · LinkedIn https://www.linkedin.com/company/mind-up-agency",
        "",
        "## Main pages",
        f"- [Home]({BASE}): what Mind Up does, who it serves, founder, FAQ.",
        f"- [For companies]({BASE}companies/): Client Acquisition System™, Revenue Conversion System™, large-company partnership, free growth tools, FAQ.",
        f"- [Small businesses]({BASE}small/): Business Direction Blueprint™ and Client Growth Blueprint™.",
        f"- [Academy]({BASE}academy/): booklets, workshops and courses in Sudanese Arabic.",
        f"- [Free guide]({BASE}books/free/): 163-page guide to marketing and selling in Sudan.",
        f"- [Free diagnosis]({ROOT_URL}): 3-minute business diagnosis with an instant result.",
        "",
        "## «نبض السوق» blog (Market Pulse): sector analysis of Sudan and the world, by Mohammed Mubarak",
        f"- [Blog home]({BASE}blog/) · [RSS]({BASE}blog/feed.xml). Every number in an article is cited to a dated source; opinion is marked as opinion.",
    ]
    for a in arts:
        lines.append(f"- [{a['title']}]({a['url']}) ({a['date']}): {a['dek']}")
    lines += ["", "## Optional", f"- [Workshops]({BASE}workshop/)", f"- [Sitemap]({ROOT_URL}sitemap.xml)", ""]
    open(os.path.join(REPO, "llms.txt"), "w", encoding="utf-8").write("\n".join(lines))


def main():
    urls = []
    for rel, cfg in PAGES.items():
        if os.path.exists(os.path.join(SITE, rel)):
            u, nfaq = inject(rel, cfg)
            urls.append((u, None))
            print(f"aeo  {rel:28s} faq={nfaq}")
    arts = blog_articles()
    urls.append((BASE + "blog/", arts[0]["date"] if arts else None))
    sec_dir = os.path.join(SITE, "blog")
    for d in sorted(os.listdir(sec_dir)):
        if d in {a["slug"] for a in arts} or not os.path.exists(os.path.join(sec_dir, d, "index.html")):
            continue
        urls.append((BASE + f"blog/{d}/", None))
    urls += [(a["url"], a["date"]) for a in arts]
    urls.append((ROOT_URL, None))
    sitemap(urls)
    llms(arts)
    print(f"aeo  sitemap.xml {len(urls)} urls · llms.txt {len(arts)} articles")


if __name__ == "__main__":
    main()
