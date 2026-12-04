# AEO (Answer Engine Optimization) for the Mind Up site

Goal: when someone asks ChatGPT, Gemini, Perplexity or Google AI Overviews about growth systems,
client acquisition or sales consulting in Sudan / the Gulf, the engines understand who Mind Up is
and can quote us correctly.

Run: `python3 site/aeo/aeo.py` (the blog build `python3 site/blog/src/build.py` runs it automatically).

It writes:
- JSON-LD `@graph` + canonical/og:url between `<!--aeo-->` markers on the main pages
  (Organization, Person = founder, WebSite, WebPage, Service, BreadcrumbList, FAQPage).
- `/sitemap.xml` and `/llms.txt` at the repo root (served at `/mind-up/`).

Rules
- FAQPage is read from the `<details>` inside `<div class="faq">` on the same page. To change an
  answer, change the visible page; the markup follows. Never put a fact in markup that the page does not say.
- Company/founder facts live in `ENTITY` in aeo.py. Only public facts. No invented clients or numbers.
- Brand name is "Mind Up" (full: Mind Up Growth Systems).
- Blog articles get Article + citation (from `source:` lines) + BreadcrumbList from build.py.

Limit: robots.txt and a sitemap reference only work at the host root
(`mindupagency249-rgb.github.io/robots.txt`), which this project repo can't serve. With no robots.txt
there, all crawlers (incl. GPTBot, PerplexityBot, Google-Extended) are allowed by default. Submit
`/mind-up/sitemap.xml` in Google Search Console and Bing Webmaster Tools instead.
