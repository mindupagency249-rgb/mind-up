# Mind Up blog — how it works

Static pages for GitHub Pages, built by `python3 site/blog/src/build.py` (no dependencies). Commit the generated HTML.

## Add an article
1. Copy an existing file in `articles/` (name: `YYYY-MM-DD-topic.md`).
2. Front matter: `slug`, `title`, `dek`, `date`, `sectors` (ids from `sectors.py`), `subs`, `offer` (gc | lead-value | cac | diag | cas | rcs), optional `stat` + `statlabel`, `status: draft` to hide it.
3. Every fact needs a `source: title | publisher | date | url` line, cited in the text as `[^1]`, `[^2]`… The build fails if a citation has no source.
4. Body: `## heading`, `> pull quote`, `- list`, `**bold**`, `[text](https://…)`, and blocks:
   - `:::numbers` lines `value | label` `:::`
   - `:::offer cac` `:::` (mid-article tool box; the end box uses `offer`)
   - `:::note` first line title, then text `:::`
   - `:::mindup` text `:::` (Mind Up voice box; real facts only)
5. Run the build. It also refreshes the 3 latest cards on the home page and the companies page (between `<!--blog:latest-->` markers), `feed.xml` (RSS) and `articles.json`.

## Rules (founder, 4 Dec 2026)
- Modern Standard Arabic (exception to the site's Sudanese dialect), narrative storytelling, first person, author محمد مبارك.
- Never invent facts or news; every number has a source and a date. Analysis is labelled as opinion.
- "Mind Up", never "Mind Up Agency". No phone numbers. Fuel companies are never a subject.
- Each article ends on one sales route matched to its reader (offer) plus the 3 reader routes.
- The newsletter is NOT sent automatically. Sending to subscribers needs the founder's approval.

## Newsletter data
Sign-ups call the Supabase RPC `blog_subscribe` (`supabase/blog.sql`, run once in the SQL editor).
Until that SQL is installed, the form falls back to `intake_lead` (source `blog:…`, sectors in notes), so nobody is lost.
