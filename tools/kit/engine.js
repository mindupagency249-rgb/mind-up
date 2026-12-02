/* Mind Up Tools engine v2 (26 Nov 2026).
   Every tool = mini sales diagnosis, mapped to the CRM:
     1) شركتك  (fixed): size → segment/ICP, sector, role → decision role
     2) الحسبة (tool-specific questions from window.TOOL.questions)
     3) أهدافك (fixed): 90-day goal (Need), monthly growth budget (Budget), start (Timing), wanted next step, pain in own words
     4) بياناتك (fixed gate): name, WhatsApp, company, email (optional), contact time
   Lead Score /100 = Fit 40 + Authority 15 + Budget 20 + Timing 15 + Pain 10 (tool gives pain 0-10).
   Bands (Drive «شرح النظام»): 0-30 Lead magnet · 31-60 Workshop · 61-80 Business Direction · 81-100 Appointment.
   Posts to the live diagnosis /exec doPost → Diagnosis Inbox (column G = «🧮 أداة: <name>»). */
(function(){
  var ENDPOINT="https://script.google.com/macros/s/AKfycbypkmlijmb-NVYGN4fnwCGe4raME5Iu_gc4U8HcJE__iBk7ZvV_xZ0nd6Ke9_JVPDZ4/exec";
  var WA="249119744949";
  /* Mind Up OS dashboard (Supabase, public publishable key): every tool lead also lands in the app as a contact. */
  var SB_URL="https://owvqqozvqutlolcguxyd.supabase.co", SB_KEY="sb_publishable_toavUqXyGEMZ41KVp9byHQ_M0u36g1p";
  var T=window.TOOL, A={}, i=-1, card=document.getElementById("card"), bar=document.getElementById("bar");

  /* ---------- fixed CRM blocks (same in every tool; edit here once) ---------- */
  var SIZE=[ // → segment + Fit points
    {v:"s1",l:"أقل من 10,000$ في الشهر",d:"بزنس صغير",seg:"small",ar:"بزنس صغير",fit:5},
    {v:"m1",l:"10,000$ – 50,000$ في الشهر",d:"شركة متوسطة",seg:"medium",ar:"بزنس متوسط",fit:28},
    {v:"m2",l:"50,000$ – 100,000$ في الشهر",d:"شركة متوسطة كبيرة",seg:"medium",ar:"بزنس متوسط",fit:36},
    {v:"a1",l:"أكتر من 100,000$ في الشهر",d:"شركة كبيرة",seg:"classA",ar:"شركة كبيرة (Class A)",fit:40},
    {v:"a2",l:"مجموعة أو شركة رائدة في قطاعها",d:"أكتر من 200 موظف",seg:"classA",ar:"شركة كبيرة (Class A)",fit:40}
  ];
  var ROLE=[ // → Contacts «دوره في القرار» + Authority points
    {v:"owner",l:"المالك أو المؤسس",dr:"Decision maker",au:15},
    {v:"ceo",l:"المدير العام أو التنفيذي",dr:"Decision maker",au:15},
    {v:"mkt",l:"مدير التسويق أو البراند",dr:"Influencer",au:10},
    {v:"sales",l:"مدير المبيعات أو التوزيع",dr:"Influencer",au:10},
    {v:"staff",l:"موظف وبجمع معلومات",dr:"Gatekeeper",au:3}
  ];
  var BUDGET=[{v:"0",l:"ما في ميزانية حالياً",p:0},{v:"1",l:"أقل من 500$",p:5},{v:"2",l:"500$ – 2,000$",p:12},{v:"3",l:"2,000$ – 5,000$",p:17},{v:"4",l:"أكتر من 5,000$",p:20}];
  var START=[{v:"now",l:"فوراً، الأسبوع ده",p:15,u:10},{v:"month",l:"خلال الشهر ده",p:11,u:7},{v:"q",l:"خلال 3 شهور",p:6,u:4},{v:"explore",l:"لسه بستكشف",p:1,u:2}];
  var NEXT=[{v:"report",l:"النتيجة بس، وأقرر براي"},{v:"session",l:"جلسة 20 دقيقة نراجع النتيجة سوا"},{v:"proposal",l:"عرض مبدئي لشركتنا"}];
  var NEXT_AR={report:"النتيجة فقط",session:"جلسة مراجعة 20 دقيقة",proposal:"عرض مبدئي"};
  var SEC="شركتك", SEC2=T.section||"الحسبة", SEC3="أهدافك", SEC4="بياناتك";

  var HEAD=[
    {id:"size",sec:SEC,t:"حجم مبيعات شركتكم في الشهر تقريباً؟",d:"عشان نقارن نتيجتك بشركات في نفس حجمك. الرقم ما بيظهر لأي زول.",type:"single",req:true,opts:SIZE},
    {id:"sector",sec:SEC,t:"شركتكم في ياتو قطاع؟",type:"single",req:true,opts:["أغذية ومنتجات استهلاكية (FMCG)","تجارة وتوزيع","طاقة وطاقة شمسية","بنوك ومدفوعات وخدمات مالية","اتصالات وتقنية","تعليم","صحة وأدوية","صناعة وتصنيع","عقارات ومقاولات","مجال تاني"]},
    {id:"role",sec:SEC,t:"دورك في الشركة؟",type:"single",req:true,opts:ROLE}
  ];
  var TAIL=[
    {id:"goal",sec:SEC3,t:"أهم هدف عندكم في الـ90 يوم الجاية؟",type:"single",req:true,opts:["نزيد المبيعات بشكل واضح","نجيب عملاء جدد أكتر","نحوّل الاستفسارات لمبيعات أكتر","نرجّع العملاء القدام ونزيد تكرار الشراء","نبني فريق ونظام مبيعات ما معتمد على شخص واحد","ندخل سوق أو منتج جديد"]},
    {id:"budget",sec:SEC3,t:"الميزانية الشهرية المتاحة للنمو (تسويق ومبيعات)؟",type:"single",req:true,opts:BUDGET},
    {id:"start",sec:SEC3,t:"لو لقيتوا الحل المناسب، متين بتبدوا؟",type:"single",req:true,opts:START},
    {id:"next",sec:SEC3,t:"عايز شنو بعد النتيجة؟",type:"single",req:true,opts:NEXT},
    {id:"pain_text",sec:SEC3,t:"أكبر حاجة مضايقاك في المبيعات أو النمو هسي؟ (اختياري)",d:"بكلماتك، سطر واحد بيكفي.",type:"long",ph:"مثلاً: الاستفسارات كتيرة لكن البيع قليل"}
  ];
  var GATE=[
    {id:"_gate",type:"gatehead"},
    {id:"name",sec:SEC4,t:"اسمك الكريم؟",type:"short",req:true,ph:"مثلاً: أحمد عثمان"},
    {id:"whatsapp",sec:SEC4,t:"رقم الواتساب",type:"short",req:true,ph:"مثلاً: 0912345678",inputmode:"tel"},
    {id:"business",sec:SEC4,t:"اسم الشركة",type:"short",req:true,ph:"مثلاً: شركة النيل للتجارة"},
    {id:"email",sec:SEC4,t:"إيميل العمل (اختياري)",type:"short",ph:"name@company.com",inputmode:"email"},
    {id:"time",sec:SEC4,t:"أنسب وقت نتواصل معاك؟",type:"single",req:true,opts:["الصباح (9 – 12)","الظهر (12 – 4)","المساء (4 – 9)"]}
  ];
  T.questions.forEach(function(q){q.sec=q.sec||SEC2;});
  var Q=HEAD.concat(T.questions,TAIL,GATE);

  /* ---------- helpers ---------- */
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]});}
  function lbl(o){return typeof o==="string"?o:o.l;} function val(o){return typeof o==="string"?o:o.v;}
  function pick(list,v){for(var k=0;k<list.length;k++)if(list[k].v===v)return list[k];return {};}
  window.MU={esc:esc,wa:function(t){return "https://wa.me/"+WA+"?text="+encodeURIComponent(t);},
    money:function(n){if(!isFinite(n))return "–";var r=Math.abs(n)>=100?Math.round(n):Math.round(n*10)/10;return "$"+r.toLocaleString("en-US");},
    pct:function(n){return isFinite(n)?(Math.round(n*1000)/10)+"%":"–";}};
  function visible(q){return !q.when||q.when(A);}
  function go(d){do{i+=d;}while(Q[i]&&!visible(Q[i]));render();}
  var SECS=[SEC,SEC2,SEC3,SEC4], stepsEl=document.getElementById("steps");
  if(stepsEl) stepsEl.innerHTML=SECS.map(function(x,k){return '<li><b>0'+(k+1)+'</b><span>'+x+'</span></li>';}).join("");
  function setBar(done){var p=done?100:(i<0?0:Math.min(100,Math.round(i/Q.length*100)));if(bar)bar.style.width=p+"%";
    if(!stepsEl)return; var cur=done?4:(i<0?-1:SECS.indexOf((Q[i]&&Q[i].sec)||SEC4));
    [].forEach.call(stepsEl.children,function(li,k){li.className=k<cur?"done":k===cur?"on":"";});}
  function intro(){
    var h='<div class="intro" style="display:flex;flex-direction:column;gap:14px">'+T.intro+'</div>';
    h+='<div class="nav"><span class="hint">'+esc(T.duration||"دقيقتين تقريباً")+'</span><button class="btn primary" id="start">يلا نبدأ</button></div>';
    card.innerHTML=h;document.getElementById("start").onclick=function(){go(1)};
  }
  function teaser(){ /* partial result before the gate: show what we found, hide the numbers */
    var R; try{R=T.compute(A);}catch(e){return "";} if(!R) return "";
    if(T.teaser) return T.teaser(R);
    var lab={red:["red","في مشكلة واضحة"],yellow:["yellow","في فرصة تحسين كبيرة"],green:["green","وضعك كويس، وفي مساحة تكبر"]}[R.band]||null, m=(R.missing||[]).length, t='<div class="box teaser">';
    if(lab) t+='<span class="band '+lab[0]+'"><i></i>'+lab[1]+'</span>';
    if(m) t+='<p>لقينا <b>'+m+' '+(m===1?'فاقد':'فواقد')+'</b> في نظامك، والتوصية جاهزة.</p>';
    if(R.extra>0) t+='<p>وفي إيراد إضافي ممكن حوالي <b class="blur">$'+Math.round(R.extra).toLocaleString("en-US").replace(/\d/g,"8")+'</b> من نفس الـLeads.</p>';
    return t+'</div>';
  }
  function render(){
    setBar(); if(i<0) return intro(); var q=Q[i]; if(!q) return submit();
    var vis=Q.filter(function(x){return visible(x)&&x.type!=="gatehead";}), cnt=vis.indexOf(q)+1, h;
    if(q.type==="gatehead"){
      h='<div class="qnum">خطوة أخيرة</div><h2 class="q">نتيجتك جاهزة</h2>'+teaser()+'<p>أكتب بياناتك عشان يظهر ليك الرقم الكامل والتوصية، ونحفظها ليك لو حبيت نراجعها معاك.</p>';
      h+='<div class="nav"><button class="btn ghost" id="back">رجوع</button><button class="btn primary" id="next">التالي</button></div>';
      card.innerHTML=h; bind(q); return;
    }
    h='<div class="qnum">'+esc(q.sec||"")+' · '+cnt+' من '+vis.length+'</div><h2 class="q">'+esc(q.t)+(q.req?' <span class="req">*</span>':'')+'</h2>';
    if(q.d) h+='<p class="hint">'+esc(q.d)+'</p>';
    if(q.type==="single"||q.type==="yesno"){
      var opts=q.type==="yesno"?[{v:"نعم",l:"نعم"},{v:"لا",l:"لا"}]:q.opts;
      h+='<div class="opts'+(q.type==="yesno"?' yn':'')+'">'+opts.map(function(o){var v=val(o);return '<button class="opt" data-v="'+esc(v)+'" aria-pressed="'+(A[q.id]===v)+'">'+esc(lbl(o))+(o.d?'<small>'+esc(o.d)+'</small>':'')+'</button>';}).join("")+'</div>';
    } else if(q.type==="long"){
      h+='<textarea id="in" placeholder="'+esc(q.ph||"")+'">'+esc(A[q.id]||"")+'</textarea>';
    } else {
      h+='<input id="in" '+(q.type==="number"?'inputmode="decimal" dir="ltr"':'')+(q.inputmode?' inputmode="'+q.inputmode+'"':'')+' placeholder="'+esc(q.ph||"")+'" value="'+esc(A[q.id]||"")+'">';
    }
    var last=!Q.slice(i+1).some(visible);
    h+='<div class="err" id="err"></div><div class="nav"><button class="btn ghost" id="back">رجوع</button><button class="btn primary" id="next">'+(last?'أعرض النتيجة':'التالي')+'</button></div>';
    card.innerHTML=h; bind(q);
  }
  function num(s){s=String(s||"").replace(/[٠-٩]/g,function(d){return "٠١٢٣٤٥٦٧٨٩".indexOf(d)}).replace(/[,،\s$]/g,"");return s===""?NaN:Number(s);}
  function bind(q){
    var inp=document.getElementById("in"), err=document.getElementById("err");
    document.getElementById("back").onclick=function(){go(-1)};
    card.querySelectorAll(".opt").forEach(function(b){b.onclick=function(){A[q.id]=b.getAttribute("data-v");render();setTimeout(function(){go(1)},160);};});
    if(inp){inp.focus();if(inp.tagName==="INPUT")inp.onkeydown=function(e){if(e.key==="Enter")document.getElementById("next").click();};}
    document.getElementById("next").onclick=function(){
      if(inp){var v=inp.value.trim();
        if(q.type==="number"){var n=num(v);if(v===""&&!q.req){A[q.id]="";return go(1);}if(!isFinite(n)||n<0){err.textContent="أكتب رقم بس (مثلاً 120)";return;}if(q.min!=null&&n<q.min){err.textContent=q.minMsg||"الرقم صغير شديد";return;}A[q.id]=n;}
        else{if(q.req&&!v){err.textContent="محتاجين الخانة دي";return;}
          if(q.id==="whatsapp"&&v.replace(/\D/g,"").length<9){err.textContent="الرقم ناقص، راجعه";return;}
          if(q.id==="email"&&v&&!/^\S+@\S+\.\S+$/.test(v)){err.textContent="الإيميل ما مكتوب صاح";return;}
          A[q.id]=v;}
        if(q.check){var m=q.check(A);if(m){err.textContent=m;return;}}
      } else if(q.type!=="gatehead"&&q.req&&!A[q.id]){if(err)err.textContent="اختار واحدة";return;}
      go(1);
    };
  }
  /* ---------- CRM scoring ---------- */
  function lead(R){
    var sz=pick(SIZE,A.size), rl=pick(ROLE,A.role), bd=pick(BUDGET,A.budget), st=pick(START,A.start);
    var pain=Math.max(0,Math.min(10,R.pain||0));
    var s=(sz.fit||0)+(rl.au||0)+(bd.p||0)+(st.p||0)+pain;
    var band=s<=30?"Lead magnet – رعاية":s<=60?"Workshop – ورشة":s<=80?"Business Direction – مكالمة أحمد":"Appointment – جلسة مع المؤسس";
    var tier=s>=81?"Hot":s>=61?"Warm":s>=31?"Nurture":"Cold";
    return {score:s,band:band,tier:tier,seg:sz.seg||"",seg_ar:sz.ar||"",size_l:sz.l||"",decision:rl.dr||"",role_l:rl.l||"",
      budget_l:bd.l||"",start_l:st.l||"",urgency:st.u||"",breakdown:{fit:sz.fit||0,authority:rl.au||0,budget:bd.p||0,timing:st.p||0,pain:pain}};
  }
  function submit(){
    setBar(true);
    var R=T.compute(A), L=lead(R); R.lead=L; T._last=R;
    var test=/[?&]test=1/.test(location.search);
    var SRC=(location.search.match(/[?&]src=([a-z0-9_-]{1,20})/i)||[])[1]||"";SRC={ahmed:"أحمد حسن",fadl:"فضل",ig:"انستقرام",fb:"فيسبوك",wa:"واتساب"}[SRC]||SRC;
    var payload={
      name:(test?"اختبار – ":"")+A.name, whatsapp:A.whatsapp, email:A.email||"", business:A.business,
      source:"🧮 أداة: "+T.name+(SRC?" · "+SRC:""), segment_ar:L.seg_ar, segment:L.seg, sector:A.sector, role:L.role_l, stage:L.size_l,
      constraint:R.constraint, score:L.score, tier:L.tier, urgency:L.urgency, start:L.start_l, invest:L.budget_l,
      next:NEXT_AR[A.next]||A.next, time:A.time, pain_text:A.pain_text||"",
      tool:T.id, tool_name:T.name, decision_role:L.decision, goal:A.goal, lead_band:L.band, score_breakdown:L.breakdown,
      tool_score:R.score, tool_summary:R.summary, tool_results:R.store||{}, tool_answers:T.questions.reduce(function(o,q){o[q.id]=A[q.id];return o;},{}),
      tags:(R.tags||[]).join(", "), page:"tool-"+T.id+"-v2", submitted_at:new Date().toISOString()
    };
    card.innerHTML='<h2 class="q">ثواني، بنحسب النتيجة...</h2>';
    var mailed=!!A.email;resultMail({name:A.name,email:A.email,segment:L.seg,tier:L.tier,score:L.score,constraint:R.constraint,invest:L.budget_l,business:A.business},T.id);
    var show=function(){card.innerHTML=T.result(A,R)+nextStep(L)+(mailed?mailNote({email:A.email}):'');window.scrollTo({top:0,behavior:"smooth"});};
    if(!test){try{fetch(SB_URL+"/rest/v1/rpc/intake_lead",{method:"POST",headers:{"Content-Type":"application/json",apikey:SB_KEY},
      body:JSON.stringify({p:{name:A.name,phone:A.whatsapp,email:A.email||"",company:A.business,segment:L.seg,source:("tool:"+T.id+(SRC?":"+SRC:"")).slice(0,40),
      notes:"أداة «"+T.name+"» · Lead Score "+L.score+"/100 ("+L.tier+") · القيد: "+(R.constraint||"-")+" · الخطوة: "+(NEXT_AR[A.next]||A.next||"-")+(A.pain_text?" · الألم: "+A.pain_text:"")}})}).catch(function(){})}catch(x){}}
    fetch(ENDPOINT,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(payload)}).then(show,show);
  }

  // ===== founder 2 Dec: one email from وليد right after the result, with the next step for this person (written by the Apps Script, Code.gs result_mail) =====
  var MAIL_URL="";   // the /exec URL of the Mind Up Orders Apps Script; empty = off
  function resultMail(a,src){try{if(!MAIL_URL||!a.email||/[?&]test=1/.test(location.search))return false;
    fetch(MAIL_URL,{method:"POST",mode:"no-cors",keepalive:true,headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({action:"result_mail",src:src,
      name:a.name||"",email:a.email,seg:a.segment||"",tier:a.tier||"",score:a.score||"",constraint:a.constraint||"",invest:a.invest||"",business:a.business||""})}).catch(function(){});return true}catch(e){return false}}
  function mailNote(a){return a.email?'<div class="mail-note" style="margin:0 0 16px;padding:12px 14px;border-radius:14px;border:1px solid rgba(94,235,168,.35);background:rgba(35,183,116,.10);line-height:1.7">📩 <b>بيوصلك إيميل من وليد، مدير المبيعات عندنا</b> على <span dir="ltr">'+String(a.email).replace(/[<>&"]/g,"")+'</span> فيهو نتيجتك والخطوة الجاية الأنسب ليك (خلال ساعات). لو ما لقيتو، شوف فولدر Spam.</div>':''}
  function nextStep(L){ // founder 30 Nov: the next step opens the Mind Up website (not WhatsApp). No promises, no prices.
    var R=T._last||{}, big=(L.seg==="medium"||L.seg==="classA"), cls=L.seg==="classA";
    var KM={leads:"leads",conv:"conversion",deliv:"delivery",ret:"retention",prof:"profit"};
    var k=KM[(R.store||{}).constraint]||{"cac":"leads","conversion-rate":"conversion","lead-value":"leads"}[T.id]||"leads";
    try{localStorage.setItem("mu_dx",JSON.stringify({name:A.name||"",phone:A.whatsapp||"",email:A.email||"",business:A.business||"",seg:L.seg||"",key:k,t:Date.now()}));}catch(e){}
    var S="../../site/", q="?src=tool-"+T.id+"&dx="+k, opts;
    if(big){
      var sec=cls?"#large":(k==="leads"?"#cas":k==="conversion"?"#rcs":"#medium");
      opts=[
        {t:cls?"شراكة نمو على مستوى الشركة":(k==="leads"?"Client Acquisition System™":k==="conversion"?"Revenue Conversion System™":"أنظمة النمو للشركات المتوسطة"),d:"النظام البيعالج القيد اللي طلع في الحسبة دي.",cta:"شوف النظام المناسب",href:S+"companies/"+q+sec,rec:A.next==="report"},
        {t:cls?"لقاء مع أ. محمد مبارك":(A.next==="proposal"?"اطلب عرض مبدئي لشركتكم":"مكالمة 20 دقيقة نراجع النتيجة"),d:"فورم قصير في صفحة الشركات، بياناتكم من الأداة متعبية فيهو.",cta:cls?"اطلب اللقاء":"احجز المكالمة",href:S+"companies/"+q+"&open=call"+sec,rec:A.next!=="report"}
      ];
    } else {
      opts=[
        {t:"الخيارين البيناسبوا مشروعك",d:"اتجاه وخطة 90 يوم، أو شريك نمو شهري. علّمنا ليك الأنسب.",cta:"شوف الخيارين",href:S+"small/"+q+"#offers",rec:A.next!=="report"},
        {t:"أتعلّم براي: الأكاديمي والكتيبات",d:"ورش وكورس وكتيبات بالدارجة، والكتيب المجاني كمان.",cta:"شوف الأكاديمي",href:S+"academy/"+q,rec:A.next==="report"}
      ];
    }
    var h='<style>.nx{flex-direction:column;align-items:center;text-align:center;gap:4px;border-radius:18px}.nx small{font-weight:400;opacity:.85;font-size:13.5px}.nx.g{background:transparent;box-shadow:none;border:1.5px solid var(--line,rgba(255,255,255,.2));color:inherit}</style><div style="display:flex;flex-direction:column;gap:12px;margin-top:16px">';
    opts.sort(function(x,y){return (y.rec?1:0)-(x.rec?1:0);}).forEach(function(o){
      h+='<a class="cta nx'+(o.rec?'':' g')+'" href="'+o.href+'"><b>'+window.MU.esc(o.cta)+' ←</b><small>'+window.MU.esc(o.t)+': '+window.MU.esc(o.d)+'</small></a>';
    });
    if(!big) h+='<a class="cta nx g" href="../../">أعمل التشخيص المجاني الكامل لبزنسك ←</a>';
    // founder 30 Nov: booklet for the constraint (every segment) + the live offer popup (site/assets/promo.js)
    var BKT={leads:"نظام اكتساب العملاء بالمحتوى",conversion:"أساسيات المبيعات الحديثة",delivery:"خارطة بناء نظام جذب العملاء",retention:"النمو المستدام",profit:"معادلة النمو الخفية: CAC و LTV"}, bb=(k==="leads"||k==="conversion"||k==="delivery"||k==="retention"||k==="profit")?"growth":"start";
    h+='<a class="cta nx g" href="'+S+'books/'+bb+'/'+q+'"><b>كتيبك المقترح: «'+window.MU.esc(BKT[k]||BKT.leads)+'» ←</b><small>أول كتيب في حزمة 15 كتيب بسعر كتيب واحد'+(big?'، مفيد لفريقكم':'')+'.</small></a>';
    setTimeout(function(){function go(){if(window.MUPromo)window.MUPromo.popup({key:k,seg:L.seg,root:S,src:"tool-"+T.id});}
      if(window.MUPromo)go();else{var s=document.createElement("script");s.src=S+"assets/promo.js";s.onload=go;document.head.appendChild(s);}},6000);
    h+='<p class="hint">الأرقام دي محسوبة من إجاباتك إنت.</p></div>';
    return h;
  }
  render();
})();
