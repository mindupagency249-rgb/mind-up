/* Mind Up offers engine (founder 30 Nov 2026, full approval).
   One place for every automatic discount on the site:
   - FIRST30  first purchase: 30% off everything on the checkout + BDB/CGB, personal 48h window that starts the first time the offer is shown.
   - KHAMIS   every Thursday until 23:59 Khartoum: bundles 30%, course and workshops 20%.
   - JUMAA    every Friday until 23:59 Khartoum: bundles 50%, small-business packages (BDB, CGB) 30%, course and workshops 10%.
   - UP30     after a purchase: next step 30% for 7 days (course, workshops, BDB, CGB); what they paid counts toward BDB (rollover).
   Medium / Class A packages never get a discount. The best offer for an item wins; offers never stack.
   Per-device memory only (localStorage): mu_first_t, mu_bought. No personal data leaves the browser from here. */
(function(){
  if(window.MUPromo) return;
  var KH=2*36e5, now=function(){return Date.now()};
  function kh(t){return new Date((t||now())+KH)}                       // Khartoum wall clock in UTC fields
  function endOfDay(){var d=kh();return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),23,59,59)-KH}
  function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){return null}}
  var BUNDLES=["bundle-start","bundle-growth"], EDU=["course","ws-sales","ws-ai"];
  /* founder 3 Dec 2026 07:20: 3-day workshop «نظام جذب العملاء والإيراد», 50% for 24h, shown on every page, diagnosis and calculators */
  var FLASH={code:"NIZAM50",label:"خصم 50% لمدة 24 ساعة",pct:50,start:Date.parse("2026-12-03T07:00:00+02:00"),end:Date.parse("2026-12-04T09:00:00+02:00"),
    t:"ورشة «نظام جذب العملاء والإيراد» · 3 أيام",d:"التسويق والمبيعات والتشغيل في 3 أيام، ساعتين كل يوم (السبت 5 لحدي الاتنين 7 ديسمبر، 8 بالليل). بتطلع بنظام كامل بيجيب العملاء ويحوّلهم لإيراد."};
  function flash(){var t=now();return t>=FLASH.start&&t<FLASH.end?FLASH:null}
  function pcts(list,p,o){o=o||{};list.forEach(function(k){o[k]=p});return o}

  /* booklet recommended for each diagnosis constraint (all segments, Class A too). Both bundles hold all 15 booklets; the bundle opens with it. */
  var BOOK={
    leads:     {t:"نظام اكتساب العملاء بالمحتوى", why:"بيعالج جلب العملاء: محتوى بيفتح محادثات وبيجيب طلبات.", b:"growth"},
    conversion:{t:"أساسيات المبيعات الحديثة", why:"بيعالج التحويل: من أول «بكم؟» لحدي ما الزبون يدفع.", b:"growth"},
    offer:     {t:"هندسة القيمة: سلم القيمة ومعادلة القيمة", why:"بيعالج العرض والسعر: عرض صعب يترفض.", b:"start"},
    start:     {t:"كيف تحدد العميل المثالي (ICP)", why:"أول خطوة: تعرف بتبيع لمنو بالظبط.", b:"start"},
    brand:     {t:"هندسة الكيان: بناء البراند", why:"بيعالج الثقة: براند الناس بتصدقو قبل ما تشتري.", b:"start"},
    delivery:  {t:"خارطة بناء نظام جذب العملاء", why:"بيرتب الشغل خطوة بخطوة بدل الجري ورا كل حاجة.", b:"growth"},
    retention: {t:"النمو المستدام", why:"بيعالج رجوع العملاء: نمو بيستمر، ما شهر حلو وشهر واقف.", b:"growth"},
    profit:    {t:"معادلة النمو الخفية: CAC و LTV", why:"بيعالج الربحية: العميل بيكلفك كم وبيجيب ليك كم.", b:"growth"},
    data:      {t:"معادلة النمو الخفية: CAC و LTV", why:"بيعالج القياس: الأرقام البتقرر بيها.", b:"growth"}
  };
  function book(k){return BOOK[k]||BOOK.leads}

  function bought(){try{return JSON.parse(ls("mu_bought")||"null")}catch(e){return null}}
  function firstStart(){var t=+ls("mu_first_t");if(!t){t=now();ls("mu_first_t",String(t))}return t}
  function offers(opt){opt=opt||{};var out=[],day=kh().getUTCDay(),b=bought();
    var fl=flash();if(fl) out.push({code:fl.code,label:fl.label,end:fl.end,items:{course:fl.pct},wa:{}});
    if(day===4) out.push({code:"KHAMIS",label:"عرض الخميس",end:endOfDay(),items:pcts(EDU,20,pcts(BUNDLES,30)),wa:{}});
    if(day===5) out.push({code:"JUMAA",label:"عرض الجمعة",end:endOfDay(),items:pcts(EDU,10,pcts(BUNDLES,50)),wa:{bdb:30,cgb:30}});
    if(!b){var s=+ls("mu_first_t")||(opt.start?firstStart():0);if(s&&now()<s+48*36e5) out.push({code:"FIRST30",label:"هدية أول شراء",end:s+48*36e5,items:pcts(EDU,30,pcts(BUNDLES,30)),wa:{bdb:30,cgb:30}})}
    else if(now()<b.t+7*864e5) out.push({code:"UP30",label:"خصم خطوتك الجاية",end:b.t+7*864e5,items:pcts(EDU.filter(function(k){return k!==b.item}),30),wa:{bdb:30,cgb:30}});
    return out}
  function best(item,opt){var r=null;offers(opt).forEach(function(o){var p=o.items[item]||0;if(p&&(!r||p>r.pct))r={code:o.code,pct:p,label:o.label,end:o.end}});return r}
  /* emailed upgrade links (post-purchase routine, other device): ?coupon=UP30&u=YYYYMMDD, valid to the end of that Sudan day, at most 8 days ahead */
  function mailUp(){try{var m=(location.search.match(/[?&]u=(\d{8})/)||[])[1];if(!m)return null;var end=Date.UTC(+m.slice(0,4),+m.slice(4,6)-1,+m.slice(6,8),21,59,59);
    if(now()>end||end-now()>8*864e5)return null;return {code:"UP30",label:"خصم خطوتك الجاية",end:end,items:pcts(EDU,30,pcts(BUNDLES,30)),wa:{bdb:30,cgb:30}}}catch(e){return null}}
  function coupon(code,item){code=String(code||"").toUpperCase();var o=offers().filter(function(x){return x.code===code})[0];if(!o&&code==="UP30")o=mailUp();if(!o)return null;var p=o.items[item]||0;return p?{code:o.code,pct:p,label:o.label,end:o.end}:null}
  function markBought(item){ls("mu_bought",JSON.stringify({item:item,t:now()}))}
  function left(end){var s=Math.max(0,Math.floor((end-now())/1e3)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h<10?"0":"")+h+":"+(m<10?"0":"")+m+":"+(x<10?"0":"")+x}
  function tick(el,end){var f=function(){el.textContent=left(end);if(now()<end)setTimeout(f,1000)};f()}

  var css='.mup-ov{position:fixed;inset:0;z-index:10000;background:rgba(4,6,20,.72);display:flex;align-items:center;justify-content:center;padding:16px;opacity:0;transition:opacity .3s}.mup-ov.on{opacity:1}'+
    '.mup{position:relative;max-width:420px;width:100%;border-radius:22px;padding:26px 22px 20px;text-align:center;color:#fff;background:linear-gradient(160deg,#121a4a,#0b1030);border:1px solid rgba(255,255,255,.14);box-shadow:0 0 0 0 rgba(35,183,116,.6),0 20px 60px rgba(0,0,0,.5);animation:mupGlow 2.2s ease-out infinite;font-family:inherit;direction:rtl}'+
    '@keyframes mupGlow{0%{box-shadow:0 0 0 0 rgba(35,183,116,.55),0 20px 60px rgba(0,0,0,.5)}70%{box-shadow:0 0 0 22px rgba(35,183,116,0),0 20px 60px rgba(0,0,0,.5)}100%{box-shadow:0 0 0 0 rgba(35,183,116,0),0 20px 60px rgba(0,0,0,.5)}}'+
    '.mup .x{position:absolute;top:10px;left:12px;background:none;border:0;color:#fff;opacity:.7;font-size:22px;cursor:pointer}'+
    '.mup .tag{display:inline-block;background:#23B774;color:#04130b;font-weight:800;border-radius:999px;padding:4px 12px;font-size:13px}'+
    '.mup .pct{direction:ltr;unicode-bidi:isolate;font-size:64px;font-weight:900;line-height:1;margin:12px 0 4px;background:linear-gradient(90deg,#7CF5B5,#8FA2FF);-webkit-background-clip:text;background-clip:text;color:transparent}'+
    '.mup h3{margin:6px 0;font-size:19px}.mup p{margin:6px 0;opacity:.88;font-size:14.5px;line-height:1.7}'+
    '.mup .cd{font-variant-numeric:tabular-nums;font-size:26px;font-weight:800;letter-spacing:1px;margin:10px 0 2px;direction:ltr}.mup small{opacity:.7;font-size:12px}'+
    '.mup a.go{display:block;margin-top:14px;background-color:#23B774;color:#04130b;font-weight:800;text-decoration:none;border-radius:14px;padding:13px}.mup a.no{display:block;margin-top:8px;color:#fff;opacity:.65;font-size:13px}'+
    '.mup-bar{position:sticky;top:0;z-index:9998;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;padding:8px 12px;background:linear-gradient(90deg,#23B774,#4251B0);color:#fff;font-weight:700;font-size:14px;direction:rtl;text-align:center}'+
    '.mup-bar b.cd{font-variant-numeric:tabular-nums;direction:ltr;background:rgba(0,0,0,.25);border-radius:8px;padding:2px 8px}.mup-bar a{color:#fff}';
  function style(){if(document.getElementById("mup-css"))return;var s=document.createElement("style");s.id="mup-css";s.textContent=css;document.head.appendChild(s)}
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}

  /* popup after a diagnosis or a calculator: the booklet for their constraint + the best live offer with a countdown */
  function popup(o){o=o||{};var k=o.key||"leads",bk=book(k),item="bundle-"+bk.b,root=o.root||"site/";
    var of=best(item,{start:true});
    var seen="mu_pop_"+(of?of.code:"none")+"_"+k;if(ls(seen)&&!o.force)return;ls(seen,"1");
    style();var ov=document.createElement("div");ov.className="mup-ov";ov.setAttribute("role","dialog");ov.setAttribute("aria-modal","true");
    var big=o.seg==="medium"||o.seg==="classA";
    /* founder 2 Dec: open the bundle page first (cover, booklets, what is inside); its buy buttons carry the coupon to the pay page */
    var href=root+"books/"+bk.b+"/?src="+encodeURIComponent((o.src||"dx")+"-book-"+k)+(of?"&coupon="+of.code:"");
    ov.innerHTML='<div class="mup"><button class="x" aria-label="اقفل">×</button>'+
      (of?'<span class="tag">'+esc(of.label)+'</span><div class="pct">−'+of.pct+'%</div>':'<span class="tag">كتيبك المقترح</span>')+
      '<h3>«'+esc(bk.t)+'»</h3><p>'+esc(bk.why)+(big?' مفيد لفريقكم قبل أي خطوة أكبر.':'')+'</p>'+
      '<p>بتلقاهو أول كتيب في حزمة 15 كتيب + ورشتين مسجلتين، بنفس سعر كتيب واحد.</p>'+
      (of?'<div class="cd" id="mupCd">--:--:--</div><small>العرض بينتهي بعد العداد ده</small>':'')+
      '<a class="go" href="'+href+'">'+(of?'خدها بخصم '+of.pct+'% ←':'شوف الحزمة ←')+'</a>'+
      (flash()?'<div style="margin-top:14px;padding:12px;border-radius:14px;border:1px dashed rgba(124,245,181,.6);text-align:right"><b style="color:#7CF5B5">وكمان: '+esc(FLASH.t)+'</b><p style="margin:4px 0 8px">'+esc(FLASH.d)+'</p><a style="color:#fff;font-weight:800" href="'+root+'workshop/nizam/?src='+encodeURIComponent((o.src||"dx")+'-flash')+'">احجز بخصم 50% (24 ساعة بس) ←</a></div>':'')+
      '<a class="no" href="#">بعدين</a></div>';
    document.body.appendChild(ov);requestAnimationFrame(function(){ov.classList.add("on")});
    if(of)tick(ov.querySelector("#mupCd"),of.end);
    var close=function(e){if(e)e.preventDefault();ov.classList.remove("on");setTimeout(function(){ov.remove()},300)};
    ov.querySelector(".x").onclick=close;ov.querySelector(".no").onclick=close;ov.addEventListener("click",function(e){if(e.target===ov)close()})}

  /* thin bar on every site page while an offer is live */
  function banner(root){root=root||"";if(document.querySelector(".mup-bar"))return;var o=offers();if(!o.length){nzBar(root);return}
    o.sort(function(a,b){return Math.max.apply(0,Object.keys(b.items).map(function(k){return b.items[k]}).concat(0))-Math.max.apply(0,Object.keys(a.items).map(function(k){return a.items[k]}).concat(0))});
    var f=o[0],items=f.items,mx=Math.max.apply(0,Object.keys(items).map(function(k){return items[k]}).concat(0));
    var txt=f.code===FLASH.code?FLASH.t+": خصم 50% لمدة 24 ساعة بس":f.code==="JUMAA"?"عرض الجمعة: 50% على الحزم، 30% على باقات المشاريع الصغيرة (BDB و CGB)":f.code==="KHAMIS"?"عرض الخميس: 30% على الحزم و20% على الكورس والورش":f.code==="UP30"?"خصم خطوتك الجاية: 30% على الكورس والورش والاستشارة":"هدية أول شراء: خصم "+mx+"%";
    style();var b=document.createElement("div");b.className="mup-bar";
    b.innerHTML='<span>'+esc(txt)+' · كود <b>'+f.code+'</b></span><span>بينتهي بعد <b class="cd">--:--:--</b></span><a href="'+root+(f.code===FLASH.code?'workshop/nizam/?src=banner':'books/growth/')+'">'+(f.code===FLASH.code?'احجز ←':'شوف الحزم ←')+'</a>';
    document.body.insertBefore(b,document.body.firstChild);tick(b.querySelector(".cd"),f.end)}

  /* founder 3 Dec 11:47Z campaign: after NIZAM50 ends (Fri 9 AM) and no other offer is live, an honest info bar (no discount, no fake timer):
     counts down to the real start, then «live now, missed nights are recorded» until Mon 7 Dec 22:00 Khartoum. */
  function nzBar(root){var t=now(),st=Date.parse("2026-12-05T20:00:00+02:00"),en=Date.parse("2026-12-07T22:00:00+02:00");if(t<FLASH.end||t>=en)return;
    if(/workshop\/nizam/.test(location.pathname))return;style();var b=document.createElement("div");b.className="mup-bar";
    b.innerHTML=(t<st?'<span>ورشة «نظام جذب العملاء والإيراد» · 3 ليالي · السبت 8 مساءً</span><span>بتبدأ بعد <b class="cd">--:--:--</b></span>':'<span>ورشة «نظام» شغالة الأسبوع ده · 8 مساءً</span><span>فاتتك ليلة؟ التسجيل بيوصلك</span>')+'<a href="'+root+'workshop/nizam/?src=bar">التفاصيل ←</a>';
    document.body.insertBefore(b,document.body.firstChild);if(t<st)tick(b.querySelector(".cd"),st)}

  /* next rung of the ladder after a purchase: free → booklet/bundle → course → BDB → CGB → company systems */
  function nextRung(item){
    if(/^bundle/.test(item)) return {t:"ورشة «نظام جذب العملاء والإيراد» (3 أيام)",d:"الكتيبات بتوريك الطريق، والورشة بتمشي معاك خطوة بخطوة لحدي ما تطبّق.",href:"pay/?item=course&coupon=UP30"};
    if(/^ws/.test(item)) return {t:"ورشة «نظام جذب العملاء والإيراد» (3 أيام)",d:"تمن الورشة بيتخصم منها، ومعاها خصم 30%.",href:"pay/?item=course&coupon=UP30"};
    if(item==="course") return {t:"جلسة اتجاه البزنس (BDB) مع أ. محمد مبارك",d:"خطة 90 يوم على بزنسك بالذات. تمنها بيتخصم، وعليها خصم 30%.",href:"small/?src=upgrade#bdb",wa:"BDB"};
    return {t:"جلسة اتجاه البزنس (BDB)",d:"الخطوة الجاية بعد التعلم: خطة على بزنسك بالذات.",href:"small/?src=upgrade#bdb",wa:"BDB"}}

  window.MUPromo={offers:offers,best:best,coupon:coupon,book:book,popup:popup,banner:banner,markBought:markBought,bought:bought,nextRung:nextRung,left:left,tick:tick,style:style};
})();
