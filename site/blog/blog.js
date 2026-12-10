/* Mind Up blog runtime: filters, tool links, share, reading progress, sector newsletter sign-up. Runs after site.js. */
(function(){
  var d=document,b=d.body,M=window.MU||{},root=b.getAttribute('data-root')||'./';
  var NAMES={fmcg:'السلع الاستهلاكية',mining:'التعدين',energy:'الطاقة',telecom:'الاتصالات والتقنية',finance:'المال والمصارف',economy:'الاقتصاد العام'};
  function log(c){try{var k='mu_clicks',a=JSON.parse(localStorage.getItem(k)||'[]');a.push({c:c,p:'blog',t:Date.now()});localStorage.setItem(k,JSON.stringify(a.slice(-200)))}catch(e){}}

  /* free calculators with a source code per article */
  d.querySelectorAll('[data-btool]').forEach(function(a){var s=a.getAttribute('data-src')||'blog';a.href=(M.toolsBase||'../../../tools/')+a.getAttribute('data-btool')+'/?src='+encodeURIComponent(s);a.addEventListener('click',function(){log(s)})});

  /* filter chips (sector on the hub, sub-sector on a sector page) */
  d.querySelectorAll('.b-filter').forEach(function(bar){var by=bar.getAttribute('data-by')=='sub'?'data-sub':'data-sec',list=bar.parentNode.querySelector('[data-list]'),empty=bar.parentNode.querySelector('.b-empty');
    function apply(f){var n=0;list.querySelectorAll('.b-card').forEach(function(c){var on=f=='all'||(' '+c.getAttribute(by)+' ').indexOf(' '+f+' ')>-1;c.classList.toggle('hide',!on);if(on){n++;c.classList.add('in')}});
      bar.querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x.getAttribute('data-f')==f)});if(empty)empty.classList.toggle('hide',n>0)}
    bar.addEventListener('click',function(ev){var t=ev.target.closest('button');if(!t)return;apply(t.getAttribute('data-f'));log('BLOG-F-'+t.getAttribute('data-f'))});
    var h=location.hash.slice(1);if(h&&bar.querySelector('[data-f="'+h+'"]'))apply(h)});

  /* reading progress */
  var pr=d.querySelector('.b-progress i'),art=d.querySelector('.b-body');
  if(pr&&art){var upd=function(){var r=art.getBoundingClientRect(),t=r.height-innerHeight*0.6,p=Math.min(1,Math.max(0,-r.top/(t>0?t:1)));pr.style.width=(p*100)+'%'};addEventListener('scroll',upd,{passive:true});upd()}

  /* share */
  d.querySelectorAll('[data-share]').forEach(function(a){var k=a.getAttribute('data-share'),u=encodeURIComponent(location.href.split('#')[0].split('?')[0]),t=encodeURIComponent(d.title.split(' | ')[0]);
    var H={linkedin:'https://www.linkedin.com/sharing/share-offsite/?url='+u,x:'https://x.com/intent/tweet?url='+u+'&text='+t,facebook:'https://www.facebook.com/sharer/sharer.php?u='+u,whatsapp:'https://wa.me/?text='+t+'%20'+u};
    if(H[k]){a.href=H[k];a.target='_blank';a.rel='noopener'}
    a.addEventListener('click',function(ev){log('BLOG-SHARE-'+k);if(k=='copy'){ev.preventDefault();try{navigator.clipboard.writeText(decodeURIComponent(u));a.textContent='تم النسخ'}catch(e){}}})});


  /* in-article diagnosis prompt (10 Dec, sales report: deep reads, 1 click to the diagnosis): one card mid-article + a slim bar after 60% read */
  (function(){var slug=b.getAttribute('data-article'),body=d.querySelector('.b-article .b-body');if(!slug||!body)return;
    var gc=(M.constraintUrl||'../../../tools/growth-constraint/')+'?src=',dx=(M.diagnosisUrl||'../../../')+'?src=';
    var hs=[].slice.call(body.querySelectorAll(':scope > h2')).filter(function(h){return !h.closest('.b-sources,.b-end')});
    if(hs.length>=3){var h=hs[Math.floor(hs.length/2)],s1='blog-'+slug+'-mid';
      h.insertAdjacentHTML('beforebegin','<aside class="b-dx"><span class="tag green">تشخيص مجاني</span><h3>هل يمسّ هذا شركتك أنت؟</h3><p>القراءة تشرح السوق. التشخيص يحدد أين يتسرّب الإيراد في شركتك تحديداً: جلب العملاء، أم التحويل، أم الاحتفاظ، أم الربحية.</p><div class="b-dx-btns"><a class="btn primary" data-k="'+s1+'" href="'+gc+encodeURIComponent(s1)+'">اكشف قيد النمو في شركتك <span class="ar">←</span></a><a class="btn ghost" data-k="'+s1+'-small" href="'+dx+encodeURIComponent(s1+'-small')+'">مشروع صغير؟ التشخيص السريع</a></div></aside>')}
    var s2='blog-'+slug+'-bar',shown=false,off=false;try{off=sessionStorage.getItem('mu_bdx_off')=='1'}catch(e){}
    if(!off){d.body.insertAdjacentHTML('beforeend','<div class="b-dxbar" role="complementary" aria-label="تشخيص مجاني"><a data-k="'+s2+'" href="'+gc+encodeURIComponent(s2)+'"><b>وصلت لنصّ المقال.</b> <span>اكشف قيد النمو في شركتك مجاناً ←</span></a><button type="button" aria-label="إغلاق">×</button></div>');
      var bar=d.body.lastElementChild,end=d.querySelector('.b-end');
      bar.querySelector('button').addEventListener('click',function(){bar.classList.remove('on');off=true;try{sessionStorage.setItem('mu_bdx_off','1')}catch(e){}});
      var upd=function(){if(off)return;var r=body.getBoundingClientRect(),p=-r.top/Math.max(1,r.height-innerHeight*0.6),e=end&&end.getBoundingClientRect().top<innerHeight;var on=p>0.6&&!e;if(on!=shown){shown=on;bar.classList.toggle('on',on)}};
      addEventListener('scroll',upd,{passive:true});upd()}
    d.querySelectorAll('.b-dx [data-k],.b-dxbar [data-k]').forEach(function(a){a.addEventListener('click',function(){log(a.getAttribute('data-k'))})});
  })();

  /* remember what the reader reads (used to tailor the hub) */
  var slug=b.getAttribute('data-article'),secs=(b.getAttribute('data-secs')||'').split(' ').filter(Boolean);
  if(slug){try{var r=JSON.parse(localStorage.getItem('mu_blog_read')||'{}');secs.forEach(function(s){r[s]=(r[s]||0)+1});localStorage.setItem('mu_blog_read',JSON.stringify(r))}catch(e){}}

  /* hub: subscribed reader sees their sectors first */
  function mine(){var box=d.querySelector('[data-mine]');if(!box)return;var S=null;try{S=JSON.parse(localStorage.getItem('mu_blog_sub')||'null')}catch(e){}
    if(!S||!S.sectors||!S.sectors.length)return;
    box.innerHTML='أهلاً '+(S.name||'').split(' ')[0].replace(/[<>&"]/g,'')+'، رتّبنا لك مقالات قطاعك أولاً: '+S.sectors.map(function(s){return '<a href="'+root+'blog/'+s+'/">'+(NAMES[s]||s)+'</a>'}).join('، ');box.classList.remove('hide');
    var list=d.querySelector('#latest [data-list]');if(list){[].slice.call(list.children).sort(function(a,c){var x=S.sectors.some(function(s){return (' '+a.getAttribute('data-sec')+' ').indexOf(' '+s+' ')>-1})?0:1,y=S.sectors.some(function(s){return (' '+c.getAttribute('data-sec')+' ').indexOf(' '+s+' ')>-1})?0:1;return x-y}).forEach(function(c){list.appendChild(c)})}}
  mine();

  /* membership tier buttons preselect the form */
  d.querySelectorAll('[data-pick-tier]').forEach(function(a){a.addEventListener('click',function(){var t=a.getAttribute('data-pick-tier'),f=d.querySelector('#join .b-form');if(f&&f.tier){f.tier.value=t;f.tier.dispatchEvent(new Event('change'))}log('BLOG-TIER-'+t)})});
  d.querySelectorAll('.b-form select[name=tier]').forEach(function(sl){var f=sl.form,upd=function(){f.classList.toggle('tiered',sl.value!='free');var b=f.querySelector('button[type=submit]');if(b)b.firstChild.nodeValue=sl.value=='free'?'اشترك في نشرة قطاعي ':sl.value=='council'?'اشترك وانتقل للدفع ':'أرسل طلب الانضمام '};sl.addEventListener('change',upd);upd()});

  /* newsletter sign-up → Supabase (blog_subscribe), falls back to intake_lead until blog.sql is installed */
  var em=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  d.querySelectorAll('.b-form').forEach(function(f){
    var prev=null;try{prev=JSON.parse(localStorage.getItem('mu_blog_sub')||'null')}catch(e){}
    var L=null;try{L=JSON.parse(localStorage.getItem('mu_dx')||'null')}catch(e){}
    var pre=prev||L||{};if(pre.name&&!f.name.value)f.name.value=pre.name;if(pre.email&&!f.email.value)f.email.value=pre.email;if(pre.business&&!f.company.value)f.company.value=pre.business;
    f.addEventListener('submit',function(ev){ev.preventDefault();var msg=f.querySelector('.b-msg'),btn=f.querySelector('button[type=submit]');msg.className='b-msg';
      var v=function(n){return ((f[n]||{}).value||'').trim()},sectors=[].slice.call(f.querySelectorAll('input[name=sec]:checked')).map(function(x){return x.value});
      if(!v('name')){msg.className='b-msg err';msg.textContent='اكتب اسمك من فضلك.';f.name.focus();return}
      if(!em.test(v('email'))){msg.className='b-msg err';msg.textContent='تأكد من البريد الإلكتروني.';f.email.focus();return}
      if(!sectors.length){msg.className='b-msg err';msg.textContent='اختر قطاعاً واحداً على الأقل.';return}
      var tier=v('tier')||'free',revenue=v('revenue');
      if(tier=='executive'&&!v('company')){msg.className='b-msg err';msg.textContent='طلب الانضمام يحتاج اسم الشركة أو النشاط.';f.company.focus();return}
      var reader=v('reader')||'other',src=('blog:'+(f.getAttribute('data-where')||'hub')).slice(0,40);
      var rid=(f._rid=f._rid||('blog-'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)));
      var p={request_id:rid,name:v('name'),email:v('email'),sectors:sectors,reader:reader,company:v('company'),role:v('role'),city:v('city'),topic:v('topic'),tier:tier,revenue:revenue,source:src,page:location.pathname,ref:(window.MUref?MUref():'')};
      btn.disabled=true;btn.style.opacity=.6;
      var done=function(){btn.disabled=false;btn.style.opacity='';
        try{localStorage.setItem('mu_blog_sub',JSON.stringify({name:p.name,email:p.email,sectors:sectors,t:Date.now()}))}catch(e){}
        var TN={council:'مجلس نبض السوق',executive:'المجلس التنفيذي'};msg.className='b-msg ok';var PAY=root+'pay/?item=pulse-premium&src='+encodeURIComponent(src);if(tier=='council'){msg.className='b-msg ok';msg.innerHTML='<b>تم تسجيلك.</b> خطوة أخيرة: ادفع 12,000 جنيه بنفس طريقة دفع موقعنا وارفع الإيصال، ونضيفك لقروب '+NAMES[sectors[0]]+' بعد التأكيد. <a class="btn primary" href="'+PAY+'">ادفع الآن <span class="ar">←</span></a>';setTimeout(function(){location.href=PAY},2500);return}
        msg.innerHTML=(tier=='executive'?'<b>وصل طلبك للانضمام إلى '+TN[tier]+'.</b> نراجع الطلبات ونتواصل مع المقبولين بالبريد. وفي الأثناء، ':'')+'<b>تم الاشتراك.</b> ستصلك نشرة '+sectors.map(function(s){return NAMES[s]}).join(' و')+' في بريدك. وإلى أن تصل، هذه <a href="'+root+'blog/'+sectors[0]+'/">مقالات قطاعك</a>.';
        log('BLOG-SUB-'+sectors.join('-'))};
      var call=window.MUdash||function(){return Promise.resolve(null)};
      call('blog_subscribe',p).then(function(r){
        if(r&&r.ok)return done();
        /* blog.sql not installed yet (or offline): keep the reader in the CRM so nobody is lost */
        return call('intake_lead',{name:p.name,email:p.email,company:p.company,segment:reader,source:src,
          notes:(p.ref?'ref:'+p.ref+' · ':'')+'اشتراك نشرة المدونة · القطاعات: '+sectors.map(function(s){return NAMES[s]}).join('، ')+(p.role?' · المنصب: '+p.role:'')+(p.city?' · المدينة: '+p.city:'')+(p.topic?' · يريد أن نكتب عن: '+p.topic:'')+(tier!='free'?' · طلب عضوية: '+tier+(revenue?' ('+revenue+')':''):'')}).then(done,done)
      },done)});
  });
})();
