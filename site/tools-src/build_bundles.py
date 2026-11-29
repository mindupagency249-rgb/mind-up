# Builds the bundle sales pages (books/start, books/growth) from one template. Run: python3 build_bundles.py
import os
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
    quote=open(os.path.join(HERE,'previews.html'),encoding='utf-8').read() if v['previews'] else ''
    tabs=''.join(f'<button type="button" role="tab" aria-selected="{"true" if i==0 else "false"}" aria-controls="pk{n}">{v["items"][i][0]}</button>' for i,n in enumerate(v['nums']))
    strips=''.join(f'<div class="peek{" on" if i==0 else ""}" id="pk{n}" role="tabpanel">'+''.join(f'<figure><img src="../../assets/img/pv/b{n}-{k}.webp" alt="{v["items"][i][0]}، صفحة {k}" width="640" height="909" loading="lazy"></figure>' for k in range(1,5))+'</div>' for i,n in enumerate(v['nums']))
    prev=('<section id="peek" style="padding-top:0"><div class="wrap"><div class="head c"><span class="label rv">شوف بنفسك قبل ما تشتري</span><h2 class="rv">من جـــوّه الحزمة</h2>'
          f'<p class="lead rv">صفحات حقيقية من الـ{len(v["nums"])} كتيبات. اختار الكتيب، واضغط أي صفحة عشان تكبّرها.</p></div>'
          f'<div class="peek-tabs rv" role="tablist" data-peek-tabs>{tabs}</div>{strips}'
          '<p class="peek-cap center">الغلاف + 3 صفحات من نص كل كتيب. الكتيب الكامل بيوصلك PDF في الإيميل.</p></div></section>')+quote
    h=T
    for a,bv in dict(ID=v['id'],NAME=v['name'],IMG=v['img'],VALUE=str(v['value']),LABEL=v['label'],H1=v['h1'],LEAD=v['lead'],FIT=fit,NOFIT=nofit,ITEMS=li,BAND=v['band'],PREVIEWS=prev,OTHERK=v['other'][0],OTHERT=v['other'][1],CODE=k.upper(),COUNT=str(len(v['items']))).items():
        h=h.replace('{{'+a+'}}',bv)
    os.makedirs(os.path.join(SITE,'books',k),exist_ok=True)
    open(os.path.join(SITE,'books',k,'index.html'),'w',encoding='utf-8').write(h)
    print('built',k)
