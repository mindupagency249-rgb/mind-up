"""Visit each company site: screenshots (desktop/mobile/full), text of key pages,
images, colors, contacts and 'old site' signals. One folder per site in out/."""
import sys, os, re, json, asyncio, hashlib
from urllib.parse import urljoin, urlparse
from playwright.async_api import async_playwright

KEY = re.compile(r'about|who|service|product|project|portfolio|solution|contact|team|عن|من-نحن|خدمات|منتجات|مشاريع|اتصل|تواصل', re.I)

EXTRACT = r"""() => {
  const tx = document.body ? document.body.innerText : '';
  const imgs = [...document.images].map(i => ({src: i.currentSrc || i.src, w: i.naturalWidth, h: i.naturalHeight, alt: i.alt || ''}));
  const bg = [...document.querySelectorAll('*')].slice(0, 3000).map(e => getComputedStyle(e).backgroundImage).filter(b => b && b.startsWith('url(')).map(b => b.slice(5, -2));
  const logo = [...document.querySelectorAll('img')].filter(i => /logo/i.test(i.src + i.alt + i.className + (i.parentElement ? i.parentElement.className : ''))).map(i => i.currentSrc || i.src);
  const colors = {};
  [...document.querySelectorAll('header, nav, a, button, h1, h2, h3, footer, .btn')].slice(0, 400).forEach(e => {
    const s = getComputedStyle(e);
    [s.color, s.backgroundColor].forEach(c => { if (c && !/rgba\(0, 0, 0, 0\)|rgb\(255, 255, 255\)|rgb\(0, 0, 0\)/.test(c)) colors[c] = (colors[c] || 0) + 1; });
  });
  const html = document.documentElement.outerHTML;
  return {
    title: document.title, lang: document.documentElement.lang || '', desc: (document.querySelector('meta[name=description]') || {}).content || '',
    text: tx.slice(0, 12000),
    links: [...document.querySelectorAll('a[href]')].map(a => ({href: a.href, text: (a.innerText || '').trim().slice(0, 60)})),
    imgs, bg, logo,
    colors: Object.entries(colors).sort((a, b) => b[1] - a[1]).slice(0, 8),
    signals: {
      viewport: !!document.querySelector('meta[name=viewport]'),
      https: location.protocol === 'https:',
      generator: (document.querySelector('meta[name=generator]') || {}).content || null,
      jquery: (window.jQuery && jQuery.fn && jQuery.fn.jquery) || null,
      tables: document.querySelectorAll('table').length,
      flash: /\.swf|<embed|<object/i.test(html), marquee: /<marquee/i.test(html), font_tag: /<font/i.test(html),
      years: (tx.match(/(?:©|copyright|حقوق)[^\n]{0,60}/ig) || []).slice(0, 3),
      final_url: location.href,
    },
    contacts: {
      emails: [...new Set((tx + ' ' + html).match(/[\w.+-]+@[\w-]+\.[a-z.]{2,}/ig) || [])].filter(e => !/\.(png|jpg|gif|webp)$/i.test(e)).slice(0, 10),
      phones: [...new Set(tx.match(/(?:\+|00)\d[\d\s()-]{7,}\d|0\d[\d\s-]{7,}\d/g) || [])].slice(0, 10),
      social: [...new Set([...document.querySelectorAll('a[href]')].map(a => a.href).filter(h => /facebook|instagram|linkedin|twitter|x\.com|youtube|tiktok|wa\.me|whatsapp|snapchat/i.test(h)))].slice(0, 12),
    },
  };
}"""

async def grab(ctx, url, outdir):
    os.makedirs(outdir, exist_ok=True)
    rep = {"input_url": url, "pages": {}, "error": None}
    page = await ctx.new_page()
    try:
        r = await page.goto(url, wait_until="load", timeout=45000)
        rep["status"] = r.status if r else None
        await page.wait_for_timeout(3500)
        for _ in range(4):  # hosting bot-check pages resolve themselves after a few seconds
            body = await page.evaluate("document.body ? document.body.innerText.slice(0,400) : ''")
            if not re.search(r'يتم التحقق من طلبك|Checking the site connection|Just a moment|Checking your browser|Verifying you are human', body): break
            await page.wait_for_timeout(7000)
            try: await page.wait_for_load_state("load", timeout=15000)
            except Exception: pass
        rep["botcheck_left"] = bool(re.search(r'يتم التحقق من طلبك|Checking the site connection|Just a moment|Checking your browser|Verifying you are human', await page.evaluate("document.body ? document.body.innerText.slice(0,400) : ''")))
        await page.screenshot(path=f"{outdir}/before_desktop.jpg", type="jpeg", quality=82)
        h = await page.evaluate("document.documentElement.scrollHeight")
        await page.set_viewport_size({"width": 1440, "height": min(max(h, 900), 3000)})
        await page.screenshot(path=f"{outdir}/before_full.jpg", type="jpeg", quality=70)
        await page.set_viewport_size({"width": 1440, "height": 900})
        home = await page.evaluate(EXTRACT)
        rep["pages"]["home"] = home
        host = urlparse(page.url).netloc
        cand = []
        for l in home["links"]:
            u = l["href"].split("#")[0]
            if urlparse(u).netloc == host and u.rstrip('/') != page.url.rstrip('/') and (KEY.search(u) or KEY.search(l["text"])) and u not in cand:
                cand.append(u)
        for u in cand[:6]:
            try:
                await page.goto(u, wait_until="load", timeout=30000)
                await page.wait_for_timeout(1500)
                d = await page.evaluate(EXTRACT)
                rep["pages"][u] = {k: d[k] for k in ("title", "text", "imgs", "bg", "contacts")}
            except Exception as e:
                rep["pages"][u] = {"error": str(e)[:200]}
        # mobile shot of home
        m = await ctx.browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148")
        mp = await m.new_page()
        try:
            await mp.goto(url, wait_until="load", timeout=45000); await mp.wait_for_timeout(9000)
            await mp.screenshot(path=f"{outdir}/before_mobile.jpg", type="jpeg", quality=80)
        except Exception as e:
            rep["mobile_error"] = str(e)[:200]
        await m.close()
        # images: collect, download largest
        seen, imgs = set(), []
        for p in rep["pages"].values():
            for i in p.get("imgs", []):
                if i["src"].startswith("http") and i["src"] not in seen and (i["w"] or 0) * (i["h"] or 0) >= 120 * 80:
                    seen.add(i["src"]); imgs.append(i)
            for b in p.get("bg", []):
                if b.startswith("http") and b not in seen:
                    seen.add(b); imgs.append({"src": b, "w": 0, "h": 0, "alt": "bg"})
        for s in home.get("logo", [])[:2]:
            if s not in seen: imgs.insert(0, {"src": s, "w": 0, "h": 0, "alt": "logo"}); seen.add(s)
        os.makedirs(f"{outdir}/img", exist_ok=True)
        saved = []
        for i in imgs[:25]:
            try:
                resp = await ctx.request.get(i["src"], timeout=20000)
                if resp.ok:
                    b = await resp.body()
                    if len(b) < 2500: continue
                    ext = (os.path.splitext(urlparse(i["src"]).path)[1] or ".jpg")[:5]
                    fn = hashlib.md5(i["src"].encode()).hexdigest()[:10] + ext
                    try:
                        from PIL import Image; import io
                        im = Image.open(io.BytesIO(b)); im.thumbnail((1600, 1600))
                        keep_png = im.mode in ("RGBA", "LA", "P") and (i.get("alt") == "logo" or "logo" in i["src"].lower() or ext.lower() == ".png")
                        buf = io.BytesIO()
                        if keep_png: im.save(buf, "PNG", optimize=True); fn = fn.rsplit(".", 1)[0] + ".png"
                        else: im.convert("RGB").save(buf, "JPEG", quality=82); fn = fn.rsplit(".", 1)[0] + ".jpg"
                        b = buf.getvalue()
                    except Exception:
                        if len(b) > 1500000: continue
                    open(f"{outdir}/img/{fn}", "wb").write(b)
                    saved.append({"file": fn, **i, "bytes": len(b)})
            except Exception:
                pass
        rep["images"] = saved
    except Exception as e:
        rep["error"] = str(e)[:300]
    finally:
        await page.close()
    json.dump(rep, open(f"{outdir}/scout.json", "w"), ensure_ascii=False, indent=1)
    print(url, "->", rep.get("status"), rep.get("error"))


async def harvest(ctx, line, out):
    # harvest:URL|REGEX  -> visit page, follow same-host links matching REGEX (max 60), collect external links
    spec = line.split(":", 1)[1]; url, _, rx = spec.partition("|")
    res = {"src": url, "external": []}
    page = await ctx.new_page()
    def ext(links, host):
        for l in links:
            h = urlparse(l).netloc.lower()
            if l.startswith("http") and h and host not in h and not re.search(r'facebook|instagram|linkedin|twitter|x\.com|youtube|tiktok|whatsapp|google|apple\.com|wa\.me|goo\.gl|bit\.ly', h):
                res["external"].append(l)
    try:
        await page.goto(url, wait_until="load", timeout=45000); await page.wait_for_timeout(3000)
        host = urlparse(page.url).netloc.lower().replace("www.", "")
        links = await page.evaluate("[...document.querySelectorAll('a[href]')].map(a=>a.href)")
        ext(links, host)
        if rx:
            sub = []
            for l in links:
                if host in urlparse(l).netloc.lower() and re.search(rx, l) and l not in sub: sub.append(l)
            res["followed"] = len(sub)
            for u in sub[:60]:
                try:
                    await page.goto(u, wait_until="domcontentloaded", timeout=25000); await page.wait_for_timeout(800)
                    ext(await page.evaluate("[...document.querySelectorAll('a[href]')].map(a=>a.href)"), host)
                except Exception: pass
    except Exception as e:
        res["error"] = str(e)[:200]
    await page.close()
    res["external"] = sorted(set(res["external"]))
    os.makedirs(f"{out}/_harvest", exist_ok=True)
    json.dump(res, open(f"{out}/_harvest/" + hashlib.md5(line.encode()).hexdigest()[:8] + ".json", "w"), indent=1)
    print("harvest", url, len(res["external"]))

async def main(listfile, out):
    urls = [l.strip() for l in open(listfile) if l.strip() and not l.startswith("#")]
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1440, "height": 900}, ignore_https_errors=True, locale="ar")
        sem = asyncio.Semaphore(4)
        async def one(u):
            async with sem:
                if u.startswith("harvest:"):
                    return await harvest(ctx, u, out)
                slug = re.sub(r'[^a-z0-9]+', '-', urlparse(u if '://' in u else 'http://' + u).netloc.lower().replace('www.', '')).strip('-')
                await grab(ctx, u if '://' in u else 'http://' + u, f"{out}/{slug}")
        await asyncio.gather(*[one(u) for u in urls])
        await b.close()

asyncio.run(main(sys.argv[1], sys.argv[2]))
