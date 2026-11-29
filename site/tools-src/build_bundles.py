# Builds the bundle sales pages (books/start, books/growth) from one template. Run: python3 build_bundles.py
import os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
HERE=os.path.dirname(os.path.abspath(__file__)); SITE=os.path.dirname(HERE)
B={
 'start':dict(id='bundle-start',name='حزمة البداية',img='bundle-start',value=27,
  label='حزمة البداية · للمبتدئ والفريلانسر · بالدارجة',
  h1='أول عملاء ليك…<br><span class="grad">من الصفر، وبطريقة مكتوبة.</span>',
  lead='5 كتيبات بالدارجة بتوديك من «ما عارف أبيع لمنو» لحدي أول عملاء بيدفعوا: تحدد عميلك، تكلّمو صاح، تكتب محتوى بيجيب طلبات، وتخلي الذكاء الاصطناعي يشتغل معاك.',
  fit=['عندك مهارة أو خدمة، ولسه ما عندك عملاء ثابتين.','فريلانسر أو لسه بتبدأ، ودخلك لسه قليل.','ما عارف تبيع لمنو، ولا تبدأ الكلام كيف.','عايز طريقة مكتوبة تطبقها من بكرة.'],
  nofit=['عايز ثراء سريع بدون شغل.','ما ناوي تطبّق ولا تمرين.','عندك مشروع شغّال وعايز تكبّر (شوف حزمة جذب العملاء).'],
  items=[('كيف تحدد العميل المثالي (ICP)','تعرف بتبيع لمنو بالضبط، وتبطّل تكلّم كل الناس',4.5),('أساسيات المبيعات الحديثة','من أول «بكم؟» لحدي التحويل',9),('من أول رسالة لإغلاق الصفقة','رسائل بتفتح محادثة وبتوصل لقرار',4.5),('المحتوى الفيرال الذي يبيع','محتوى بيجيب طلبات، ما لايكات بس',4.5),('من البرومبت إلى الربح','الذكاء الاصطناعي يشتغل معاك في المحتوى والبيع',4.5)],
  band='أول عميل بيدفع أقرب مما إنت متخيّل، لو عرفت بتكلّم منو وبتقول ليهو شنو.',nums=['05','01','12','07','08'],previews=False,other=('growth','عندك مشروع شغّال؟ شوف حزمة جذب العملاء وزيادة المبيعات')),
 'growth':dict(id='bundle-growth',name='حزمة جذب العملاء وزيادة المبيعات',img='bundle-growth',value=36,
  label='حزمة جذب العملاء وزيادة المبيعات · للمشاريع الصغيرة · بالدارجة',
  h1='عملاء أكتر…<br><span class="grad">وبيعات بتتقفل.</span>',
  lead='5 كتيبات بالدارجة لصاحب المشروع الشغّال: نظام بيجيب عملاء بالمحتوى، وعرض قيمتو أكبر من سعرو، وطريقة تقفل بيها البيعة وترد على «غالي» و«بفكر».',
  fit=['عندك مشروع أو محل أو خدمة شغّالة وبتبيع.','الناس بتسأل «بكم؟» وبتختفي.','بتسمع «غالي» و«بفكر» وما عارف ترد.','عايز تطبّق بنفسك قبل ما تشغّل زول معاك.'],
  nofit=['لسه ما عندك منتج أو خدمة (ابدأ بحزمة البداية).','بتدور على طريقة تضغط بيها على الناس.','عايز زول يعمل كل الشغل عنك (شوف باقات المشاريع الصغيرة).'],
  items=[('نظام اكتساب العملاء بالمحتوى','محتوى بيفتح محادثات، ما لايكات بس',9),('فن الإغلاق ومعالجة الاعتراضات','ردود «غالي» و«بفكر» و«بعد دا»',9),('هندسة القيمة','عرض صعب يترفض، والسعر يبان صغير',9),('خارطة بناء نظام جذب العملاء','الخطوات بالترتيب، من غير ما تتوه',4.5),('دليل أصحاب المشاريع','10 أجزاء عن السوق السوداني وإدارة المشروع',4.5)],
  band='لو بتبيع أي حاجة، أول اعتراض حتسمعو بكرة هو «غالي». الرد عليهو مكتوب في الحزمة.',nums=['03','02','04','10','13'],previews=True,other=('start','لسه ببدأ؟ شوف حزمة البداية')),
}
T=open(os.path.join(HERE,'bundle.tpl.html'),encoding='utf-8').read()
for k,v in B.items():
    li=''.join(f'<li class="rv"><div><b>{n}</b><small>{s}</small></div><span class="v">${p:g}</span></li>' for n,s,p in v['items'])
    fit=''.join(f'<li>{x}</li>' for x in v['fit']); nofit=''.join(f'<li>{x}</li>' for x in v['nofit'])
    import json
    from library import LIB, WS
    byn={x[0]:x for x in LIB}
    order=v['nums']+[x[0] for x in LIB if x[0] not in v['nums']]
    total=sum(x[3] for x in LIB)+sum(w[1] for w in WS)
    def cover(n): return f'../../assets/img/pv/b{n}-1.webp'
    feat=''.join(f'''<article class="card feat rv"><img src="{cover(n)}" alt="غلاف {byn[n][1]}" width="640" height="909" loading="lazy"><div class="fx"><span class="tag green">الأهم في الحزمة · النسخة الجديدة {byn[n][2]}</span><h3>{byn[n][1]}</h3><p class="muted" style="margin:0">{byn[n][4]}</p><ul class="stack" style="gap:6px">{''.join(f'<li><div><b>{x}</b></div></li>' for x in byn[n][5])}</ul><button class="btn ghost" type="button" data-tour="{n}">لِف جوّه الكتيب <span class="ar">←</span></button></div></article>''' for n in ['01','02'])
    lib=''.join(f'''<button type="button" class="bk rv" data-tour="{n}"><img src="{cover(n)}" alt="" width="640" height="909" loading="lazy"><span class="n">{n}</span>{'<span class="fr">مجاني</span>' if n=='13' else ''}<b>{byn[n][1]}</b><small>{byn[n][4]}</small><span class="p">${byn[n][3]:g}<i>بيضيف ليك شنو؟</i></span></button>''' for n in order)
    ws=''.join(f'''<div class="card rv" style="gap:8px"><div style="display:flex;justify-content:space-between;align-items:center"><span class="tag green">مجاناً مع الحزمة</span><i data-i="mic"></i></div><b style="font-size:18px">{w[0]}</b><small class="muted">{w[2]}</small><span class="muted" style="font-size:14px">قيمتها <s>${w[1]}</s></span></div>''' for w in WS)
    rows=''.join(f'<li><div><b>{byn[n][1]}</b></div><span class="v">${byn[n][3]:g}</span></li>' for n in order)+''.join(f'<li><div><b>{w[0]}</b><small>ورشة مسجّلة</small></div><span class="v">${w[1]}</span></li>' for w in WS)
    data=json.dumps([dict(n=n,t=byn[n][1],ver=byn[n][2],p=byn[n][3],a=byn[n][4],b=byn[n][5]) for n in order],ensure_ascii=False)
    quote=open(os.path.join(HERE,'previews.html'),encoding='utf-8').read() if v['previews'] else ''
    prev=f'''<section id="inside" style="padding-top:10px">
  <div class="wrap">
    <div class="head c"><span class="label rv">جوّه الحزمة</span><h2 class="rv">{len(LIB)} كتيب + ورشتين، كلهم بـ <bdi>$9</bdi></h2><p class="lead rv">المكتبة كاملة بتاعت Mind Up بالدارجة. اضغط أي كتيب عشان تشوف بيضيف ليك شنو، وصفحات حقيقية من جوّه.</p></div>
    <div class="grid g2">{feat}</div>
    <div class="grid g2" style="margin-top:16px">{ws}</div>
    <div class="guar rv" style="margin-top:16px"><i data-i="star"></i><div><b>تحديثات مجانية</b><p>أي كتيب جديد بنكتبو بيوصلك في نفس الإيميل من غير ما تدفع تاني.</p></div></div>
    <div id="peek" class="head c" style="margin-top:44px"><span class="label rv">لِفّة في المكتبة</span><h2 class="rv">كل كتيب، وبيضيف ليك شنـــو</h2></div>
    <div class="lib">{lib}</div>
    <a class="freebar rv" href="../free/"><span class="tag green">هدية</span><b>«دليل أصحاب المشاريع» مجاني ليك هسي، 163 صفحة</b><span class="ar">حمّلو ←</span></a>
    <details class="calc rv"><summary>شوف حساب القيمة كتيب كتيب</summary><ul class="items" style="margin-top:12px">{rows}<li><div><b>القيمة لو اشتريت كل حاجة براها</b></div><span class="v"><s style="color:var(--red)">${total:g}</s></span></li><li class="total" data-priced><div><b>سعرك اليوم</b><small data-sdg="9"></small></div><span class="v">$9</span></li></ul><p class="muted center" style="font-size:14px;margin-top:10px">القيمة تقديرية لمحتوى الحزمة، ما سعر قديم.</p></details>
    <div class="grid g3" style="margin-top:26px">
      <div class="card rv" style="gap:8px"><i data-i="upload"></i><b>1. ادفع وارفع الإيصال</b><small class="muted">بنكك أو تطبيقات الدفع، أو بطاقة لو برا السودان.</small></div>
      <div class="card rv" style="gap:8px"><i data-i="mail"></i><b>2. اكتب إيميلك صاح</b><small class="muted">بعد ما نتأكد من التحويل، الكتيبات وروابط الورش بتوصلك في الإيميل ده تلقائياً.</small></div>
      <div class="card rv" style="gap:8px"><i data-i="book"></i><b>3. ابدأ بالأهم</b><small class="muted">أساسيات المبيعات وفن الإغلاق أول، وكل جزء فيهو تمرين «اعملها الليلة».</small></div>
    </div>
    <div class="btns center rv" style="justify-content:center;margin-top:26px"><a class="btn primary pulse" data-buy="{v['id']}" href="#">اشتري الحزمة الآن بـ $9 <span class="ar">←</span></a></div>
  </div>
</section>
<script type="application/json" id="lib-data">{data}</script>
'''+quote
    v['value']=int(total)
    h=T
    for a,bv in dict(ID=v['id'],NAME=v['name'],IMG=v['img'],VALUE=str(v['value']),LABEL=v['label'],H1=v['h1'],LEAD=v['lead'],FIT=fit,NOFIT=nofit,ITEMS=li,BAND=v['band'],LIBRARY=prev,NLIB=str(len(LIB)),OTHERK=v['other'][0],OTHERT=v['other'][1],CODE=k.upper(),COUNT=str(len(v['items']))).items():
        h=h.replace('{{'+a+'}}',bv)
    os.makedirs(os.path.join(SITE,'books',k),exist_ok=True)
    open(os.path.join(SITE,'books',k,'index.html'),'w',encoding='utf-8').write(h)
    print('built',k)
