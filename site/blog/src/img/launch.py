"""Launch poster for «نبض السوق» + premium (1080x1350 FB/LinkedIn, 1600x900 X). python3 launch.py && node render.js (jobs.json)."""
import os, json
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "cards.py")).read().split("A = json.load")[0]
exec(src)
P = lambda s: f"file://{PH}/{s}.jpg"
TILES = ["gold-lost-a-third", "ramadan-2027-fmcg-math", "solar-market-sudan", "when-bankak-went-down"]
LBL = ["الذهب", "السلع الاستهلاكية", "الطاقة", "المال والمدفوعات"]
def grid(w, h):
    cells = "".join(f'<div style="position:relative;overflow:hidden"><img src="{P(s)}" style="width:100%;height:100%;object-fit:cover"><span style="position:absolute;{'bottom' if i<2 else 'top'}:14px;right:14px;font-family:SB;font-size:22px;padding:.25em .8em;border-radius:999px;background:rgba(6,8,24,.7);color:#EEF0FA">{l}</span></div>' for i, (s, l) in enumerate(zip(TILES, LBL)))
    return (f'<div style="position:absolute;top:0;left:0;right:0;height:{h}px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:6px">{cells}</div>'
            f'<i style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,8,24,.55) 0%,rgba(6,8,24,.15) 18%,rgba(6,8,24,.2) {h*0.7/1350:.0%},#060818 {(h+60)/1350:.0%})"></i>')
def post():
    w, h = 1080, 1350
    b = (grid(w, 700) + f'<img class="logo" src="{LOGO}"><span class="pill">مدونة Mind Up</span>'
         f'<div style="position:absolute;top:720px;bottom:130px;right:64px;left:64px;display:flex;flex-direction:column;justify-content:center">'
         f'<div style="font-family:D;font-size:96px;line-height:1.1;color:#5EEBA8">نبض السوق</div>'
         f'<div style="margin-top:18px;font-family:DB;font-size:50px;line-height:1.35">الأخبار التي تحرّك السوق السوداني… ومعناها لشركتك</div>'
         f'<div style="margin-top:22px;font-size:29px;line-height:1.6;color:#C9CDE6">تحليل قطاع بقطاع: السلع، الذهب، الطاقة، الاتصالات، المال. والنشرة الأسبوعية لقطاعك هدية.</div>'
         f'<div style="margin-top:30px;display:flex;gap:18px;align-items:center;flex-wrap:wrap">'
         f'<span style="font-family:SB;font-size:30px;padding:16px 34px;border-radius:999px;background:#23B774;color:#fff">{os.environ.get("CTA","اكتب «نبض» في التعليقات")}</span>'
         f'<span style="font-family:SB;font-size:26px;padding:14px 26px;border-radius:999px;border:1.5px solid rgba(94,235,168,.5);color:#5EEBA8">قارئ · مجلس · مجلس تنفيذي</span></div></div>'
         + foot("Mind Up"))
    return page(w, h, b, pad=64, lh=58, ps=28, fs=26)
OUTD = "/tmp/blogcards"; os.makedirs(OUTD, exist_ok=True)
p = f"{OUTD}/launch-post.html"; open(p, "w").write(post())
json.dump([[p, "launch-post", [1080, 1350]]], open(f"{OUTD}/jobs.json", "w")); print("launch ok")
