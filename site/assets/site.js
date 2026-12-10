/* Mind Up website runtime v2: shell (nav, footer, contact), links with source codes, prices/dates from config.js, icons, motion. */
(function(){
  var M=window.MU||{}, d=document, b=d.body, root=b.getAttribute('data-root')||'./';
  var page=b.getAttribute('data-page')||'home', now=new Date();
  var fmt=function(n){return Number(n).toLocaleString('en-US')};
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

  function wa(msg,code){return 'https://wa.me/'+M.whatsapp+'?text='+encodeURIComponent(msg+(code?'\n['+code+']':''))}
  function diag(src){return M.diagnosisUrl+'?src='+encodeURIComponent(src)}
  function log(code){try{var k='mu_clicks',a=JSON.parse(localStorage.getItem(k)||'[]');a.push({c:code,p:page,t:Date.now()});localStorage.setItem(k,JSON.stringify(a.slice(-200)))}catch(e){}}
  window.MUwa=wa;
  /* dashboard intake (Supabase RPC). Never blocks the page; resolves with the reply or null. Test runs (?test=1) are not sent. */
  window.MUdash=function(fn,p){try{if(!M.supabaseUrl||!M.supabaseKey||/[?&]test=1/.test(location.search))return Promise.resolve(null);
    return fetch(M.supabaseUrl+'/rest/v1/rpc/'+fn,{method:'POST',headers:{'Content-Type':'application/json',apikey:M.supabaseKey},body:JSON.stringify({p:p})})
      .then(function(r){return r.json()}).catch(function(){return null})}catch(e){return Promise.resolve(null)}};

  /* icon set (stroke icons, drawn in on reveal) */
  var P={seed:'M12 21v-9M12 12c0-4 3-6 7-6 0 4-3 6-7 6zM12 15c0-3-2-5-6-5 0 3 2 5 6 5z',shop:'M3 9l1.5-5h15L21 9M4 9v11h16V9M9 20v-6h6v6M3 9h18',building:'M4 21V5l8-3v19M12 8h8v13M7 8h2M7 12h2M7 16h2M15 12h2M15 16h2M2 21h20',tower:'M6 21V3h12v18M10 7h4M10 11h4M10 15h4M2 21h20M9 21v-3h6v3',compass:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18zM15.5 8.5l-2 5-5 2 2-5z',target:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18zM12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10zM12 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2z',chart:'M4 20V10M10 20V4M16 20v-7M22 20H2',users:'M9 11a4 4 0 1 0 0-8 4 4 0 1 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 1 0 0-6M22 21c0-3-2-5-5-5',shield:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5',bolt:'M13 2L4 14h7l-1 8 9-12h-7z',book:'M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-4a3 3 0 0 0-3 3M20 4v14h-6',mic:'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',ai:'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',funnel:'M3 4h18l-7 8v6l-4 2v-8z',money:'M3 7h18v10H3zM12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6zM6 10v4M18 10v4',factory:'M2 21V11l6 4v-4l6 4V7l8 4v10zM2 21h20',sun:'M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',truck:'M1 6h13v10H1zM14 9h5l3 3v4h-8M5 19a2 2 0 1 0 0-4 2 2 0 1 0 0 4zM18 19a2 2 0 1 0 0-4 2 2 0 1 0 0 4z',gov:'M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 21h18M3 18h18',edu:'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5M22 9v6',health:'M12 21s-8-5-8-11a5 5 0 0 1 8-4 5 5 0 0 1 8 4c0 6-8 11-8 11zM9 11h6M12 8v6',phone:'M6 2h12v20H6zM10 18h4',cart:'M3 4h2l2.5 11h11L21 7H6M9 20a1 1 0 1 0 0-2 1 1 0 1 0 0 2zM18 20a1 1 0 1 0 0-2 1 1 0 1 0 0 2z',home:'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6',beauty:'M9 3h6v4H9zM8 7h8v14H8zM10 12h4',food:'M6 3v18M6 9c3 0 4-2 4-6M2 3c0 4 1 6 4 6M18 3c-2 0-4 3-4 7s2 5 4 5v6',plane:'M2 16l20-8-6 12-3-5zM13 15l-4 4',mine:'M14 4c3 0 6 2 7 4-3-1-6-1-9 1M12 9L3 20M10 7C8 4 6 3 4 3c2 3 4 5 5 7',hand:'M2 12l4-4 4 2 4-2 4 4 4-1M6 8l6 6M10 18l-2-2M14 16l-2-2M18 12l-6 6-4-4',chat:'M21 12a8 8 0 0 1-12 7l-5 1 1-4a8 8 0 1 1 16-4z',cal:'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4',upload:'M12 16V4M7 9l5-5 5 5M4 20h16',mail:'M3 5h18v14H3zM3 6l9 7 9-7',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6z',lock:'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',star:'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.5 2.9 1-6.1-4.4-4.3 6.1-.9z',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18zM12 7v5l3 3',map:'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',oil:'M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11z',tractor:'M4 15V8h7l2 5h5v4M7 20a3 3 0 1 0 0-6 3 3 0 1 0 0 6zM18 20a2 2 0 1 0 0-4 2 2 0 1 0 0 4zM6 8V5h4'};
  function svg(n){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(P[n]||P.star).split(/(?=M)/).map(function(s){return '<path d="'+s+'"/>'}).join('')+'</svg>'}
  window.MUsvg=svg;

  /* ambient background + shared gradient for icon strokes */
  var amb=d.createElement('div');amb.className='amb';amb.innerHTML='<i></i><i></i><i></i>';b.insertBefore(amb,b.firstChild);
  var defs=d.createElement('div');defs.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
  defs.innerHTML='<svg width="0" height="0"><defs><linearGradient id="gi" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9AA6FF"/><stop offset="1" stop-color="#5EEBA8"/></linearGradient></defs></svg>';b.appendChild(defs);
  d.querySelectorAll('[data-i]').forEach(function(e){e.classList.add('ic');e.innerHTML=svg(e.getAttribute('data-i'))});

  var I={wa:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-1.4-.7-2.4-1.3-3.3-2.9-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.5 3.9 1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>',
         call:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg>'};

  /* header */
  var links=[['academy/','الأكاديمي'],['small/','المشاريع الصغيرة'],['companies/','الشركات'],['blog/','المدونة'],['#founder','منو نحن']];
  var nav=d.createElement('header');nav.className='nav';
  nav.innerHTML='<div class="wrap">'+'<a class="logo" href="'+root+'" aria-label="Mind Up"><img class="lock lg-d" src="'+root+'assets/img/lockup-light-text.png" alt="Mind Up" width="446" height="110"><img class="lock lg-l" src="'+root+'assets/img/lockup-dark-text.png" alt="Mind Up" width="446" height="110"></a>'+'<ul>'+
    links.map(function(l){var h=l[0].charAt(0)=='#'?root+l[0]:root+l[0];return '<li><a href="'+h+'"'+(page&&l[0].indexOf(page)==0?' class="on"':'')+'>'+l[1]+'</a></li>'}).join('')+
    '</ul><div class="end"><button class="theme-t" type="button" aria-label="الوضع الليلي أو النهاري"></button>'+(page=='companies'?'<a class="btn primary sm" data-gc="site-companies-nav" href="#">شخّص شركتك</a>':'<a class="btn primary sm" data-diag="site-'+page+'-nav" href="#">شخّص بيزنسك</a>')+'</div></div>';
  b.insertBefore(nav,amb.nextSibling);
  var lastY=0;addEventListener('scroll',function(){var y=scrollY;nav.classList.toggle('down',y>lastY&&y>300);lastY=y},{passive:true});

  /* footer */
  var f=d.createElement('footer');
  f.innerHTML='<div class="wrap"><div style="display:grid;gap:12px">'+'<a class="logo" href="'+root+'" aria-label="Mind Up"><img class="lock lg-d" src="'+root+'assets/img/lockup-light-text.png" alt="Mind Up" width="446" height="110"><img class="lock lg-l" src="'+root+'assets/img/lockup-dark-text.png" alt="Mind Up" width="446" height="110"></a>'+
    '<p>نمو بنظام، ما بالحظ. بنبدأ بالتشخيص، ما بالإعلان.</p><p class="fine">📍 '+(M.address||'الخرطوم')+' · بنشتغل كمان عن بُعد مع السودان ومصر والخليج</p></div>'+
    '<ul><li><b>المسارات</b></li><li><a href="'+root+'academy/">الأكاديمي</a></li><li><a href="'+root+'small/">المشاريع الصغيرة</a></li><li><a href="'+root+'companies/">الشركات المتوسطة</a></li><li><a href="'+root+'companies/#large">الشركات الكبيرة</a></li></ul>'+
    '<ul><li><b>المكتبة</b></li><li><a href="'+root+'books/start/">حزمة البداية</a></li><li><a href="'+root+'books/growth/">حزمة جذب العملاء</a></li><li><a data-diag="site-'+page+'-footer" href="#">التشخيص المجاني</a></li><li><a href="'+root+'blog/">مدونة Mind Up</a></li></ul>'+
    '<ul><li><b>تواصل</b></li><li><a href="https://wa.me/'+M.whatsapp+'" target="_blank" rel="noopener">واتساب: <bdi dir="ltr">'+(M.phoneShow||M.whatsapp)+'</bdi></a></li><li><a href="tel:+'+M.whatsapp+'">اتصال: <bdi dir="ltr">'+(M.phoneShow||M.whatsapp)+'</bdi></a></li><li><a href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('MTN Sudan Khartoum')+'" target="_blank" rel="noopener">📍 '+(M.address||'الخرطوم')+'</a></li><li><a href="mailto:'+M.email+'">'+M.email+'</a></li></ul>'+
    '<p class="fine">© '+now.getFullYear()+' Mind Up Growth Systems</p></div>';
  b.appendChild(f);

  /* floating contact */
  var fl=d.createElement('div');fl.className='float';
  fl.innerHTML='<a class="wa" aria-label="واتساب" data-wa="سلام Mind Up" data-code="S-'+page.toUpperCase()+'-FLOAT" data-gate href="#">'+I.wa+'</a><a class="call" aria-label="اتصال" data-gate="call" data-code="S-'+page.toUpperCase()+'-CALL" href="#">'+I.call+'</a>';
  b.appendChild(fl);

  /* links */
  d.querySelectorAll('[data-wa]:not([data-gate])').forEach(function(a){var c=a.getAttribute('data-code')||'';a.href=wa(a.getAttribute('data-wa'),c);a.target='_blank';a.rel='noopener';a.addEventListener('click',function(){log(c)})});
  /* theme: night by default, day on request (remembered) */
  var tt=d.querySelector('.theme-t'),moon='<svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',sun='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  function paintT(){var l=d.documentElement.getAttribute('data-theme')=='light';if(tt){tt.innerHTML=l?moon:sun;tt.title=l?'الوضع الليلي':'الوضع النهاري'}var m=d.querySelector('meta[name=theme-color]');if(m)m.content=l?'#F4F6FC':'#060818'}
  paintT();
  if(tt)tt.addEventListener('click',function(){var h=d.documentElement,l=h.getAttribute('data-theme')!='light';h.classList.add('tt');if(l)h.setAttribute('data-theme','light');else h.removeAttribute('data-theme');try{localStorage.setItem('mu_theme',l?'light':'dark')}catch(e){}paintT();setTimeout(function(){h.classList.remove('tt')},600);log('THEME-'+(l?'day':'night'))});

  /* founder gate: direct contact with Mohammed is for medium and large companies only */
  var G=null,gSrc='',gCall=false;
  function gateBuild(){G=d.createElement('div');G.className='gate';G.setAttribute('role','dialog');G.setAttribute('aria-modal','true');
    G.innerHTML='<div class="box"><button class="x" type="button" aria-label="إغلاق">×</button>'+
    '<span class="label">قبل ما نوصّلك</span><h3>عرّفنا بشركتك في 20 ثانية</h3><p class="muted" style="margin:0;font-size:15px">التواصل المباشر مع أ. محمد مبارك مخصص للشركات المتوسطة والكبيرة، عشان يدي كل شركة وقتها كامل.</p>'+
    '<form novalidate><div class="field"><label for="g-n">اسمك</label><input id="g-n" required autocomplete="name"></div>'+
    '<div class="field"><label for="g-c">اسم الشركة</label><input id="g-c" autocomplete="organization"></div>'+
    '<div class="field"><label for="g-w">رقم الواتساب</label><input id="g-w" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" placeholder="2499xxxxxxxx"></div>'+
    '<div class="field"><label for="g-s">نوع النشاط</label><select id="g-s"><option value="">اختار</option><option>مصنع أو سلع استهلاكية FMCG</option><option>توزيع وتجارة</option><option>طاقة وطاقة شمسية</option><option>مالية ومدفوعات</option><option>اتصالات وتقنية</option><option>تعليم</option><option>صحة</option><option>عقارات ومقاولات</option><option>خدمات شركات B2B</option><option>جهة حكومية أو منظمة</option><option>غير ده</option></select></div>'+
    '<div class="field"><label>حجم الشركة (الإيراد الشهري تقريباً)</label><div class="sizes">'+
    '<label><input type="radio" name="g-z" value="medium"><span><b>شركة متوسطة</b><small><bdi>10,000$</bdi> إلى <bdi>50,000$</bdi> في الشهر</small></span></label>'+
    '<label><input type="radio" name="g-z" value="large"><span><b>شركة كبيرة</b><small>فوق <bdi>50,000$</bdi> في الشهر</small></span></label>'+
    '<label><input type="radio" name="g-z" value="small"><span><b>مشروع صغير</b><small>أقل من <bdi>10,000$</bdi> في الشهر</small></span></label>'+
    '<label><input type="radio" name="g-z" value="start"><span><b>لسه ببدأ أو فريلانسر</b></span></label>'+
    '<label><input type="radio" name="g-z" value="order"><span><b>عندي سؤال عن طلب أو دفع من الموقع</b></span></label></div></div>'+
    '<div class="field"><label for="g-r">منصبك</label><select id="g-r"><option value="">اختار</option><option>المالك أو الشريك</option><option>المدير العام أو التنفيذي</option><option>مدير التسويق أو المبيعات</option><option>غير ده</option></select></div>'+
    '<div class="gmsg"></div><button class="btn primary wide" type="submit">كمّل <span class="ar">←</span></button></form><div class="out hide"></div></div>';
    b.appendChild(G);
    var close=function(){G.classList.remove('on')};
    G.querySelector('.x').addEventListener('click',close);G.addEventListener('click',function(e){if(e.target==G)close()});d.addEventListener('keydown',function(e){if(e.key=='Escape')close()});
    G.querySelector('form').addEventListener('submit',function(e){e.preventDefault();
      var v=function(id){return (G.querySelector('#'+id).value||'').trim()},z=(G.querySelector('input[name=g-z]:checked')||{}).value,msg=G.querySelector('.gmsg');
      msg.innerHTML='';
      if(!z){msg.innerHTML='<div class="notice err">اختار حجم الشركة.</div>';return}
      var out=G.querySelector('.out'),form=G.querySelector('form');
      if(z=='order'){out.innerHTML='<p>تمام. فريقنا بيرد عليك في الواتساب بخصوص طلبك.</p><a class="btn primary wide" target="_blank" rel="noopener" href="'+wa('سلام، عندي سؤال عن طلب أو دفع من الموقع. الاسم: '+(v('g-n')||'-'),gSrc+'-ORDER')+'">افتح الواتساب <span class="ar">←</span></a>'}
      else if(z=='small'||z=='start'){log(gSrc+'-REJECT-'+z);
        out.innerHTML='<h3 style="margin:0">التواصل المباشر مع محمد للشركات المتوسطة والكبيرة.</h3><p class="muted" style="margin:0">لكن عندنا مسار معمول لحجمك بالظبط، وبيوصّلك أسرع:</p>'+
        (z=='small'?'<a class="btn primary wide" href="'+root+'small/">شوف باقات المشاريع الصغيرة <span class="ar">←</span></a>':'<a class="btn primary wide" href="'+root+'academy/">ابدأ من الأكاديمي <span class="ar">←</span></a>')+
        '<a class="btn ghost wide" href="'+diag(gSrc.toLowerCase()+'-gate')+'">شخّص بيزنسك في 3 دقايق</a>'}
      else{if(!v('g-n')||!v('g-c')){msg.innerHTML='<div class="notice err">اكتب اسمك واسم الشركة.</div>';return}
        if(v('g-w').replace(/\D/g,'').length<9){msg.innerHTML='<div class="notice err">اكتب رقم الواتساب كامل، عشان محمد يقدر يرد عليك.</div>';return}
        log(gSrc+'-OK-'+z);
        MUdash('intake_lead',{name:v('g-n'),company:v('g-c'),phone:v('g-w'),segment:z=='large'?'classA':'medium',source:('gate:'+gSrc).slice(0,40),notes:'طلب تواصل من الموقع · النشاط: '+(v('g-s')||'-')+' · المنصب: '+(v('g-r')||'-')+' · الحجم: '+(z=='large'?'فوق 50,000$ شهرياً':'10,000$–50,000$ شهرياً')});
        var t='مرحباً أستاذ محمد، أود التواصل بخصوص شركتنا.\nالاسم: '+v('g-n')+'\nالشركة: '+v('g-c')+'\nالنشاط: '+(v('g-s')||'-')+'\nالحجم: '+(z=='large'?'شركة كبيرة (فوق 50,000$ شهرياً)':'شركة متوسطة (10,000$–50,000$ شهرياً)')+'\nالمنصب: '+(v('g-r')||'-')+'\nالواتساب: '+v('g-w');
        out.innerHTML='<h3 style="margin:0">تمام، شركتك من الشركات البنشتغل معاها.</h3><p class="muted" style="margin:0">الرسالة جاهزة ببياناتك، اضغط إرسال في الواتساب.</p><a class="btn primary wide pulse" target="_blank" rel="noopener" href="'+wa(t,gSrc+'-'+z.toUpperCase())+'">أرسل لمحمد في الواتساب <span class="ar">←</span></a>'+(gCall?'<a class="btn ghost wide" href="tel:+'+M.whatsapp+'">أو اتصل مباشرة</a>':'')+'<a class="btn ghost wide" href="'+M.constraintUrl+'?src='+encodeURIComponent(gSrc.toLowerCase()+'-gate')+'">قبلها: اكشف قيد النمو في شركتك (5 دقايق)</a>'}
      form.classList.add('hide');out.classList.remove('hide')});
  }
  function gateOpen(src,call){if(!G)gateBuild();gSrc=src||'S-GATE';gCall=!!call;G.querySelector('form').classList.remove('hide');G.querySelector('.out').classList.add('hide');G.querySelector('.gmsg').innerHTML='';G.classList.add('on');log(gSrc+'-GATE');if(window.MUprefill)MUprefill();setTimeout(function(){var i=G.querySelector('#g-n');if(i)i.focus()},300)}
  window.MUgate=gateOpen;
  d.querySelectorAll('[data-gate]').forEach(function(a){a.href='#';a.removeAttribute('target');a.addEventListener('click',function(e){e.preventDefault();gateOpen(a.getAttribute('data-code'),a.getAttribute('data-gate')=='call')})});

  /* booklet tour: click a booklet → what it adds + real pages, next/previous booklet */
  var LD=d.getElementById('lib-data');
  if(LD){var LIBD=JSON.parse(LD.textContent),T=null,ti=0,buyId=(d.querySelector('[data-buy]')||{getAttribute:function(){return ''}}).getAttribute('data-buy');
    function tShow(){var x=LIBD[ti],pv=root+'assets/img/pv/b'+x.n+'-';
      T.querySelector('.hd').innerHTML='<img src="'+pv+'1.webp" alt="غلاف '+x.t+'"><div><div class="tg"><span class="tag'+(x.ver?' green':'')+'">'+x.n+(x.ver?' · النسخة الجديدة '+x.ver:'')+'</span><span class="tag">قيمتو $'+x.p+'</span></div><h3>'+x.t+'</h3><p class="muted" style="margin:0 0 8px">'+x.a+'</p><ul class="tb">'+x.b.map(function(y){return '<li>'+y+'</li>'}).join('')+'</ul></div>';
      T.querySelector('.pages').innerHTML=[2,3,4].map(function(k){return '<img src="'+pv+k+'.webp" alt="صفحة من '+x.t+'" loading="lazy">'}).join('');
      T.querySelector('.cnt').textContent=(ti+1)+' من '+LIBD.length;if(window.MUzoomMark)MUzoomMark(T);log('TOUR-'+x.n)}
    function tOpen(n){if(!T){T=d.createElement('div');T.className='tour';T.setAttribute('role','dialog');T.setAttribute('aria-modal','true');
      T.innerHTML='<div class="box"><button class="x" type="button" aria-label="إغلاق">×</button><div class="hd"></div><div><span class="label">أقوى 3 صفحات من جوّه</span><div class="pages" style="margin-top:10px"></div></div><div class="ft"><div class="nav2"><button type="button" class="pv" aria-label="الكتيب السابق">›</button><button type="button" class="nx" aria-label="الكتيب التالي">‹</button><span class="muted cnt" style="align-self:center;font-size:14px"></span></div><a class="btn primary" href="'+root+'pay/?item='+buyId+'">كل الـ'+LIBD.length+' كتيب + ورشتين بـ $9 <span class="ar">←</span></a></div></div>';
      b.appendChild(T);var c=function(){T.classList.remove('on')};T.querySelector('.x').addEventListener('click',c);T.addEventListener('click',function(e){if(e.target==T)c()});
      T.querySelector('.pv').addEventListener('click',function(){ti=(ti-1+LIBD.length)%LIBD.length;tShow()});T.querySelector('.nx').addEventListener('click',function(){ti=(ti+1)%LIBD.length;tShow()});
      d.addEventListener('keydown',function(e){if(!T.classList.contains('on'))return;if(e.key=='Escape')c();if(e.key=='ArrowLeft'){ti=(ti+1)%LIBD.length;tShow()}if(e.key=='ArrowRight'){ti=(ti-1+LIBD.length)%LIBD.length;tShow()}});
}
      ti=Math.max(0,LIBD.map(function(x){return x.n}).indexOf(n));tShow();T.classList.add('on')}
    d.querySelectorAll('[data-tour]').forEach(function(el){el.addEventListener('click',function(){tOpen(el.getAttribute('data-tour'))})})}

  /* book previews: tap any preview page or cover (not inside a link/button) → full-screen zoom, swipe/arrows between pages of the same group, tap/Esc closes (founder 9 Dec) */
  (function(){if(!/\/books\//.test(location.pathname)&&!d.getElementById('lib-data'))return;
    var Zs=d.createElement('style');Zs.textContent='.mu-zm{cursor:zoom-in}.mu-zbox{position:fixed;inset:0;z-index:9999;background:rgba(6,8,20,.94);display:none;align-items:center;justify-content:center;flex-direction:column;padding:12px;touch-action:pan-y}.mu-zbox.on{display:flex}.mu-zbox img{max-width:100%;max-height:calc(100vh - 80px);object-fit:contain;border-radius:8px;box-shadow:0 10px 40px rgba(0,0,0,.5);background:#fff}.mu-zbox .zx{position:absolute;z-index:2;top:10px;left:12px;width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.14);color:#fff;font-size:28px;line-height:44px;cursor:pointer}.mu-zbox .zn{position:absolute;z-index:2;top:50%;transform:translateY(-50%);width:44px;height:44px;border-radius:50%;border:0;background:rgba(20,24,48,.72);color:#fff;font-size:26px;cursor:pointer}.mu-zbox .zp{right:10px}.mu-zbox .zq{left:10px}.mu-zbox .zc{color:#cfd3e6;font-size:13px;margin-top:10px}';d.head.appendChild(Zs);
    var Z=null,zl=[],zi=0;
    function ok(im){return im&&im.tagName=='IMG'&&!im.closest('a,button,.mu-zbox')&&(/\/img\/(pv|bundle)/.test(im.getAttribute('src')||'')||im.closest('.tour'))}
    function mark(scope){(scope||d).querySelectorAll('img').forEach(function(im){if(ok(im)&&!im.classList.contains('mu-zm')){im.classList.add('mu-zm');im.setAttribute('role','button');im.setAttribute('tabindex','0');if(!im.getAttribute('aria-label'))im.setAttribute('aria-label','كبّر الصورة'+(im.alt?': '+im.alt:''))}})}
    window.MUzoomMark=mark;
    function show(){var im=zl[zi];Z.querySelector('img').src=im.currentSrc||im.src;Z.querySelector('img').alt=im.alt||'';Z.querySelector('.zc').textContent=(zl.length>1?(zi+1)+' من '+zl.length+' · ':'')+'اضغط في أي مكان للإغلاق';Z.querySelectorAll('.zn').forEach(function(x){x.style.display=zl.length>1?'':'none'})}
    function step(k){zi=(zi+k+zl.length)%zl.length;show()}
    function open(im){if(!Z){Z=d.createElement('div');Z.className='mu-zbox';Z.setAttribute('role','dialog');Z.setAttribute('aria-modal','true');
        Z.innerHTML='<button type="button" class="zx" aria-label="إغلاق">×</button><button type="button" class="zn zp" aria-label="الصفحة السابقة">›</button><button type="button" class="zn zq" aria-label="الصفحة التالية">‹</button><img alt=""><div class="zc"></div>';b.appendChild(Z);
        Z.addEventListener('click',function(e){var t=e.target;if(t.classList.contains('zp')){step(-1);return}if(t.classList.contains('zq')){step(1);return}Z.classList.remove('on')});
        var sx=null;Z.addEventListener('touchstart',function(e){sx=e.touches[0].clientX},{passive:true});Z.addEventListener('touchend',function(e){if(sx==null||zl.length<2)return;var dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>40){step(dx>0?1:-1)}},{passive:true});
        d.addEventListener('keydown',function(e){if(!Z.classList.contains('on'))return;if(e.key=='Escape'){Z.classList.remove('on');e.stopPropagation()}if(e.key=='ArrowLeft')step(1);if(e.key=='ArrowRight')step(-1)},true)}
      var g=im.parentElement;zl=[].slice.call(g.querySelectorAll('img.mu-zm'));if(zl.length<2){g=g.parentElement||g;zl=[].slice.call(g.querySelectorAll('img.mu-zm'))}zi=Math.max(0,zl.indexOf(im));if(!zl.length){zl=[im];zi=0}
      show();Z.classList.add('on');log('ZOOM')}
    mark();
    d.addEventListener('click',function(e){var im=e.target;if(im&&im.classList&&im.classList.contains('mu-zm')){e.preventDefault();open(im)}});
    d.addEventListener('keydown',function(e){var im=e.target;if((e.key=='Enter'||e.key==' ')&&im&&im.classList&&im.classList.contains('mu-zm')){e.preventDefault();open(im)}});
  })();

  /* testimonials: real client messages (assets/testimonials.js), rendered into [data-testi] by group */
  var TS=d.querySelectorAll('[data-testi]');
  if(TS.length){var sc=d.createElement('script');sc.src=root+'assets/testimonials.js';sc.onload=function(){var A=window.MU_T||[];
    TS.forEach(function(sec){var keys=sec.getAttribute('data-testi').split(','),box=sec.querySelector('.testi');
      var L=A.filter(function(t){return t.g.some(function(g){return keys.indexOf(g)>-1})}).map(function(t,i){return [t,i]}).sort(function(a,b){return ((b[0].s||3)-(a[0].s||3))||(a[1]-b[1])}).map(function(x){return x[0]});
      if(!L.length){sec.classList.add('hide');return}
      box.innerHTML=L.map(function(t){var e=function(x){return x.replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})};
        return '<figure class="tq rv in"><span class="tg2">'+e(t.c)+'</span>'+(t.i?'<img class="shot" src="'+root+'assets/img/testi/'+t.i+'" alt="«'+e(t.q).replace(/"/g,'&quot;')+'»" loading="lazy">':'<blockquote>«'+e(t.q)+'»</blockquote>')+'<figcaption>'+e(t.w)+'</figcaption></figure>'}).join('');
      if(L.length>3){[].slice.call(box.children,3).forEach(function(x){x.classList.add('hide')});var mb=d.createElement('button');mb.type='button';mb.className='btn ghost';mb.style.cssText='margin:6px auto 0;display:flex';mb.textContent='شوف آراء أكتر ('+(L.length-3)+')';mb.onclick=function(){box.querySelectorAll('.hide').forEach(function(x){x.classList.remove('hide')});mb.remove()};box.after(mb)}})};
    d.body.appendChild(sc)}
  /* booklet peek: tabs per booklet + zoom */
  d.querySelectorAll('[data-peek-tabs]').forEach(function(t){var bs=t.querySelectorAll('button');bs.forEach(function(bt){bt.addEventListener('click',function(){bs.forEach(function(x){x.setAttribute('aria-selected','false')});bt.setAttribute('aria-selected','true');
    d.querySelectorAll('.peek').forEach(function(p){p.classList.toggle('on',p.id==bt.getAttribute('aria-controls'))});log('PEEK-'+bt.getAttribute('aria-controls'))})})});
  var LB=null,lbList=[],lbI=0;
  function lbShow(){var im=lbList[lbI];LB.querySelector('img').src=im.getAttribute('data-full')||im.src;LB.querySelector('small').textContent=(im.alt||'')+' · '+(lbI+1)+'/'+lbList.length}
  d.querySelectorAll('.peek figure img').forEach(function(im){im.parentNode.addEventListener('click',function(){
    if(!LB){LB=d.createElement('div');LB.className='lbx';LB.innerHTML='<img alt=""><button class="x" aria-label="إغلاق">×</button><button class="pv" aria-label="السابقة">›</button><button class="nx" aria-label="التالية">‹</button><small></small>';b.appendChild(LB);
      LB.addEventListener('click',function(e){if(e.target==LB||e.target.classList.contains('x'))LB.classList.remove('on')});
      LB.querySelector('.pv').addEventListener('click',function(){lbI=(lbI-1+lbList.length)%lbList.length;lbShow()});
      LB.querySelector('.nx').addEventListener('click',function(){lbI=(lbI+1)%lbList.length;lbShow()});
      d.addEventListener('keydown',function(e){if(!LB.classList.contains('on'))return;if(e.key=='Escape')LB.classList.remove('on');if(e.key=='ArrowLeft'){lbI=(lbI+1)%lbList.length;lbShow()}if(e.key=='ArrowRight'){lbI=(lbI-1+lbList.length)%lbList.length;lbShow()}})}
    lbList=[].slice.call(d.querySelectorAll('.peek figure img'));lbI=lbList.indexOf(im);lbShow();LB.classList.add('on')})});

  d.querySelectorAll('[data-diag]').forEach(function(a){var s=a.getAttribute('data-diag');a.href=diag(s);a.addEventListener('click',function(){log(s)})});
  /* medium + Class A: Growth Constraint Diagnostic and the growth tools */
  d.querySelectorAll('[data-gc]').forEach(function(a){var s=a.getAttribute('data-gc');a.href=M.constraintUrl+'?src='+encodeURIComponent(s);a.addEventListener('click',function(){log(s)})});
  d.querySelectorAll('[data-tool]').forEach(function(a){var t=a.getAttribute('data-tool'),s='site-'+page+'-tool-'+t;a.href=M.toolsBase+t+'/?src='+encodeURIComponent(s);a.addEventListener('click',function(){log(s)})});
  /* workshop attendees (joined the live room, opened the offers page, or came with ?ws=CODE) see their promised offers on every page until the deadline */
  var WSO=M.workshopOffers,WSA=null;try{if(WSO&&new RegExp('[?&]ws='+WSO.code+'\\b','i').test(location.search))localStorage.setItem('mu_ws_att',JSON.stringify({e:'link',n:'',t:Date.now()}));WSA=JSON.parse(localStorage.getItem('mu_ws_att')||'null')}catch(e){}
  if(WSA&&WSO&&!/workshop\/offer/.test(location.pathname)&&Date.now()>=new Date(WSO.opens||0)&&Date.now()<new Date(WSO.until)){var hl=Math.max(1,Math.round((new Date(WSO.until)-Date.now())/36e5)),nm0='';try{nm0=((JSON.parse(localStorage.getItem('mu_dx')||'{}')||{}).name||WSA.n||'').split(' ')[0]}catch(e){}
    d.body.insertAdjacentHTML('afterbegin','<a class="ws-rib" href="'+root+'workshop/offer/?src=rib">🎁 '+(nm0?nm0+'، ':'')+'عروض حضور الورشة ليك: خصم '+WSO.bundles+'% على الحزم وأكتر · باقي '+(hl>48?Math.round(hl/24)+' يوم':hl+' ساعة')+' ←</a>')}
  var CPQ=(/[?&]coupon=([A-Za-z0-9]{2,16})/.exec(location.search)||[])[1]||'';
  d.querySelectorAll('[data-buy]').forEach(function(a){var id=a.getAttribute('data-buy');a.href=root+'pay/?item='+id+(WSA&&WSO&&Date.now()<new Date(WSO.until)&&Date.now()>=new Date(WSO.opens||0)?'&coupon='+WSO.code:CPQ?'&coupon='+CPQ:'');a.addEventListener('click',function(){log('BUY-'+id)})});
  /* founder 2 Dec: people got lost buying the bundles. Every page with a buy button gets a visual «how to buy from the Bankak app» strip,
     and a hint under each buy button that jumps to it. The pay page shows the same strip on top. */
  (function(){var buys=d.querySelectorAll('[data-buy]'),onPay=page=='pay';if(!buys.length&&!onPay)return;
    var bk=((M.payments||{}).sudan||[]).filter(function(x){return x.account})[0]||{name:'بنكك',account:'',holder:''};
    function ph(inner,cls){return '<div class="hb-ph '+(cls||'')+'"><i class="hb-notch"></i>'+inner+'</div>'}
    var S=[['اضغط «اشتري»','اختار الحزمة واضغط الزرار الأخضر. بتفتح ليك صفحة الدفع وفيها المبلغ بالجنيه.',ph('<b class="hb-t">حزمة جذب العملاء</b><span class="hb-pr">$9</span><span class="hb-btn">اشتري الحزمة ←</span><span class="hb-tap"></span>')],
      ['حوّل من تطبيق '+bk.name,'افتح تطبيق '+bk.name+' في موبايلك ← تحويل ← رقم الحساب'+(bk.account?' <b dir="ltr">'+bk.account+'</b>':'')+(bk.holder?' باسم '+bk.holder:'')+'، واكتب المبلغ الظاهر في صفحة الدفع.',ph('<span class="hb-app" style="background:'+(bk.color||'#C8102E')+'">'+bk.name+'</span><span class="hb-row"><small>إلى حساب</small><b dir="ltr">'+(bk.account||'••••')+'</b></span><span class="hb-row"><small>المبلغ</small><b>بالجنيه</b></span><span class="hb-btn">تحويل</span>','red')],
      ['صوّر الإيصال وارفعو','خد سكرين شوت لإيصال التحويل، وارجع لصفحة الدفع، اكتب اسمك وإيميلك وارفع الصورة.',ph('<span class="hb-ok">✓</span><b class="hb-t">تم التحويل</b><span class="hb-row"><small>الإيصال</small><b>📸</b></span><span class="hb-btn">ارفع الإيصال</span>')],
      ['استلم في إيميلك','أول ما نتأكد من التحويل، الكتيبات وروابط الورش بتوصلك في الإيميل. لو ما لقيتها شوف فولدر Spam.',ph('<span class="hb-mail">✉️</span><b class="hb-t">طلبك جاهز</b><span class="hb-row"><small>15 كتيب PDF</small><b>⬇</b></span><span class="hb-row"><small>ورشتين مسجّلتين</small><b>▶</b></span>')]];
    var html='<section class="howbuy" id="howbuy"><div class="wrap"><span class="label">الشراء · 4 خطوات بسيطة</span><h2>كيف تشتري من موبايلك؟</h2><p class="muted">ما محتاج كرت ولا حساب برا. بتدفع من تطبيق البنك العادي في موبايلك، والطلب بيوصلك في الإيميل.</p>'+
      '<ol class="hb-steps">'+S.map(function(x,i){return '<li class="hb-st"><div class="hb-n">'+(i+1)+'</div>'+x[2]+'<h3>'+x[0]+'</h3><p>'+x[1]+'</p></li>'}).join('')+'</ol>'+
      '<p class="muted hb-foot">برا السودان؟ في صفحة الدفع اختار «برا السودان». ولو وقفت في أي خطوة <a href="'+(M.whatsappUrl||('https://wa.me/'+(M.whatsapp||'249119744949')))+'" target="_blank" rel="noopener">كلّمنا في الواتساب</a> ونكمّلها معاك.</p></div></section>';
    if(onPay){var h=d.querySelector('.hero');if(h)h.insertAdjacentHTML('afterend',html.replace('class="howbuy"','class="howbuy compact"'))}
    else{var f=d.querySelector('footer');(f?f:d.body.lastElementChild).insertAdjacentHTML('beforebegin',html);
      buys.forEach(function(a){var box=a.closest('.btns')||a;if(box.nextElementSibling&&box.nextElementSibling.classList.contains('hb-hint'))return;
        box.insertAdjacentHTML('afterend','<a class="hb-hint" href="#howbuy">📱 الدفع من تطبيق '+bk.name+' في موبايلك. شوف الخطوات بالصور ↓</a>')})}})();

  /* money */
  d.querySelectorAll('[data-sdg]').forEach(function(e){e.textContent=fmt(e.getAttribute('data-sdg')*M.sdgPerUsd)+' جنيه'});
  if(!M.showAcademyPrices){d.querySelectorAll('[data-priced]').forEach(function(e){e.classList.add('hide')});d.querySelectorAll('[data-noprice]').forEach(function(e){e.classList.remove('hide')})}
  if(!M.bundleGuarantee){d.querySelectorAll('[data-if="guarantee"]').forEach(function(e){e.classList.add('hide')})}
  if(!(M.proof&&M.proof.length)){d.querySelectorAll('[data-if="proof"]').forEach(function(e){e.classList.add('hide')})}
  /* first-screen result number (companies): shows only when config.proof has a real, client-approved item {metric,label,client} */
  (function(){var P=(M.proof||[]).filter(function(x){return x&&x.metric&&x.client})[0];if(!P)return;
    d.querySelectorAll('[data-proof-slot]').forEach(function(e){var b=d.createElement('b'),s=d.createElement('span');b.textContent=P.metric;s.textContent=(P.label||'')+' · '+P.client+(P.period?' ('+P.period+')':'');e.appendChild(b);e.appendChild(s);e.classList.remove('hide')})})();

  /* course: early price disappears by itself after its date */
  var C=M.academy&&M.academy.course;
  if(C){var early=now<new Date(C.earlyUntil);
    d.querySelectorAll('[data-course-price]').forEach(function(e){e.innerHTML=early?'<b>$'+C.early+'</b><s>$'+C.price+'</s><small>السعر المبكر لحدي 3 ديسمبر</small>':'<b>$'+C.price+'</b>'});
    d.querySelectorAll('[data-course-open]').forEach(function(e){if(now>new Date(C.date))e.classList.add('hide')});
  }
  /* workshop calendar: past dates are hidden */
  var W=d.getElementById('workshops');
  if(W&&M.academy){var days=['الأحد','الاتنين','التلاتا','الأربعا','الخميس','الجمعة','السبت'],n=0;
    M.academy.workshops.forEach(function(w){var t=new Date(w.date);if(t<now)return;n++;
      var p=w.price?('<b>$'+w.price+'</b><small>بتتخصم من الكورس</small>'):'<b class="grad">مجانية</b>';
      var li=d.createElement('li');li.innerHTML='<span><b>'+w.name+'</b><br><small class="muted">'+days[t.getDay()]+' '+t.toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'long',timeZone:'Africa/Khartoum'})+'، 8 مساءً بتوقيت السودان</small></span><span class="price" '+(w.price?'data-priced':'')+'>'+p+(w.price?'':'<a class="btn primary sm" href="'+root+'workshop/?e=ws-'+w.date.slice(0,10)+'">سجّل مجاناً</a>')+'</span>';
      W.appendChild(li)});
    if(!n){W.innerHTML='<li>الورش الجاية بتتعلن قريب. أرسل لينا في الواتساب عشان نبلّغك.</li>'}
    if(!M.showAcademyPrices){W.querySelectorAll('[data-priced]').forEach(function(e){e.classList.add('hide')})}
  }

  /* tabs (sectors) */
  d.querySelectorAll('[data-tabs]').forEach(function(t){var bs=t.querySelectorAll('button');bs.forEach(function(bt){bt.addEventListener('click',function(){bs.forEach(function(x){x.setAttribute('aria-selected','false')});bt.setAttribute('aria-selected','true');
    d.querySelectorAll('[data-panel-of="'+t.getAttribute('data-tabs')+'"]').forEach(function(p){p.classList.toggle('on',p.id==bt.getAttribute('aria-controls'));p.querySelectorAll('.rv,.ic').forEach(function(e){e.classList.add('in')})})})})});
  /* faq filter */
  d.querySelectorAll('[data-faq-cats] button').forEach(function(bt,i,all){bt.addEventListener('click',function(){all.forEach(function(x){x.classList.remove('on')});bt.classList.add('on');var c=bt.getAttribute('data-c');
    d.querySelectorAll('.faq details').forEach(function(x){x.classList.toggle('hide',c!='all'&&x.getAttribute('data-c')!=c)})})});

  /* headline words rise one by one */
  d.querySelectorAll('.split-words').forEach(function(h){var i=0;(function walk(n){[].slice.call(n.childNodes).forEach(function(c){if(c.nodeType==3){var fr=d.createDocumentFragment();c.textContent.split(/(\s+)/).forEach(function(w){if(!w)return;if(/^\s+$/.test(w)){fr.appendChild(d.createTextNode(w));return}var s=d.createElement('span');s.className='w';s.style.transitionDelay=(i++*0.07)+'s';s.textContent=w;fr.appendChild(s)});c.parentNode.replaceChild(fr,c)}else if(c.nodeType==1&&c.tagName!='BR'){walk(c)}})})(h)});

  /* reveal on scroll, staggered inside grids */
  d.querySelectorAll('.grid,.steps,.stack,.faq,.items').forEach(function(g){[].slice.call(g.children).forEach(function(c,i){if(c.classList.contains('rv'))c.style.setProperty('--d',(i%6)*0.08+'s')})});
  var targets=d.querySelectorAll('.rv,.split-words,.ic,.steps-line');
  if('IntersectionObserver' in window&&!reduce){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
    targets.forEach(function(e){io.observe(e)})}else{targets.forEach(function(e){e.classList.add('in')})}

  /* cards: light follows the pointer */
  if(!reduce&&matchMedia('(hover:hover)').matches){d.querySelectorAll('.card').forEach(function(c){c.addEventListener('pointermove',function(ev){var r=c.getBoundingClientRect();c.style.setProperty('--mx',(ev.clientX-r.left)+'px');c.style.setProperty('--my',(ev.clientY-r.top)+'px')})})}

  /* Meta Pixel only when the founder sends an ID */
  if(M.metaPixelId){!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,d,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',M.metaPixelId);fbq('track','PageView')}

  /* founder 30 Nov: the diagnosis and the tools send people to the site (not WhatsApp). They land with ?dx=<constraint>:
     show their result on top, mark the section picked for them, and prefill every form from what they already typed. */
  (function(){
    var q=new URLSearchParams(location.search),k=q.get('dx'),L={};
    try{L=JSON.parse(localStorage.getItem('mu_dx')||'{}')||{}}catch(e){}
    if(L.t&&Date.now()-L.t>30*864e5)L={};
    var e=function(t){return String(t||'').replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
    function fill(id,v){var i=d.getElementById(id);if(i&&v&&!i.value)i.value=v}
    function pre(){fill('name',L.name);fill('phone',L.phone);fill('email',L.email);fill('email2',L.email);fill('fn',L.name);fill('fw',L.phone);fill('fe',L.email);fill('fb',L.business);fill('g-n',L.name);fill('g-c',L.business);fill('g-w',L.phone);var z={medium:'medium',classA:'large'}[L.seg],r=z&&d.querySelector('input[name=g-z][value='+z+']');if(r&&!d.querySelector('input[name=g-z]:checked')){r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}))}}
    window.MUprefill=pre;pre();
    var AR={leads:'جلب العملاء',conversion:'تحويل الاستفسارات لمبيعات',offer:'التسعير وقيمة العرض',start:'عرض واضح وإثبات يجيب أول عملاء',delivery:'التشغيل والأنظمة',retention:'رجوع العملاء',profit:'الربحية',data:'البيانات وقياس الأداء',brand:'البراند والثقة'};
    var SAY={free:'ابدأ بالدليل المجاني ده، وطبّق الجزء الخاص بالمشكلة دي أول.',books:'الحزمة دي فيها الكتيبات البتعالج المشكلة دي خطوة بخطوة، بالترتيب البيناسبك.',academy:'الورش والكورس هنا مبنية على نفس المشكلة دي. ابدأ بالجاية في الجدول.',small:'اخترنا ليك العرض المعلَّم تحت حسب إجاباتك.',companies:'اخترنا لكم القسم المعلَّم تحت حسب إجاباتكم.',pay:'بياناتك من التشخيص اتملت براها. راجعها وكمّل الدفع.'};
    if(!k||!AR[k])return;
    var main=d.querySelector('main')||b, bar=d.createElement('section');bar.className='dxbar';bar.style.padding='0';
    var big=page=='companies';
    bar.innerHTML='<div class="wrap"><div class="dxbar-in"><span class="tag green">من نتيجة '+(big?'تشخيصكم':'تشخيصك')+'</span><b>'+(L.name?e(L.name)+'، ':'')+(big?'الاختناق عندكم في ':'الاختناق عندك في ')+AR[k]+'.</b><span>'+e(SAY[page]||SAY.small)+'</span></div></div>';
    var hero=main.querySelector('section');if(hero&&hero.nextSibling)hero.parentNode.insertBefore(bar,hero.nextSibling);else main.insertBefore(bar,main.firstChild);
    var t=null;try{t=location.hash&&d.querySelector(location.hash)}catch(x){}
    if(t){t.classList.add('dx-pick');var c=t.querySelector('.top');if(c&&!t.querySelector('.dx-badge')){var s=d.createElement('span');s.className='tag gold dx-badge';s.textContent=big?'المرشّح لكم':'المرشّح ليك';c.appendChild(s)}setTimeout(function(){t.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'})},400)}
    if(q.get('open')=='call')setTimeout(function(){gateOpen('S-DX-'+k.toUpperCase(),false)},700);
  })();
})();

/* offers bar (site/assets/promo.js): Thursday, Friday, first purchase, upgrade */
(function(){var r=(document.body.getAttribute('data-root')||'./');function go(){if(!window.MUPromo)return;MUPromo.banner(r);
  /* small-business packages: the live code rides in the WhatsApp message */
  var o=MUPromo.offers().filter(function(x){return x.wa&&x.wa.bdb})[0];if(o)document.querySelectorAll('a[data-code="S-SMALL-BDB"],a[data-code="S-SMALL-CGB"]').forEach(function(a){var c=a.getAttribute('data-code');a.href=MUwa(a.getAttribute('data-wa')+'\nكود الخصم: '+o.code+' ('+o.label+' 30%)',c)})}if(window.MUPromo)go();else{var s=document.createElement('script');s.src=r+'assets/promo.js';s.onload=go;document.head.appendChild(s)}})();
