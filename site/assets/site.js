/* Mind Up website runtime: header/footer, WhatsApp + diagnosis links with source codes, prices and dates from config.js. */
(function(){
  var M=window.MU||{}, d=document, b=d.body, root=b.getAttribute('data-root')||'./';
  var page=b.getAttribute('data-page')||'home';
  var now=new Date();
  var fmt=function(n){return Number(n).toLocaleString('en-US')};

  function wa(msg,code){return 'https://wa.me/'+M.whatsapp+'?text='+encodeURIComponent(msg+(code?'\n['+code+']':''))}
  function diag(src){return M.diagnosisUrl+'?src='+encodeURIComponent(src)}
  function log(code){try{var k='mu_clicks',a=JSON.parse(localStorage.getItem(k)||'[]');a.push({c:code,p:page,t:Date.now()});localStorage.setItem(k,JSON.stringify(a.slice(-200)))}catch(e){}}

  var I={wa:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-1.4-.7-2.4-1.3-3.3-2.9-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.5 3.9 1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>',
         call:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg>'};

  /* header */
  var nav=d.createElement('header');nav.className='nav';
  nav.innerHTML='<div class="wrap"><a class="logo" href="'+root+'"><img src="'+root+'assets/img/logo.png" alt="" width="34" height="34"><span><b>MIND UP</b><small>GROWTH SYSTEMS</small></span></a>'+
    '<ul><li><a href="'+root+'academy/">الأكاديمي</a></li><li><a href="'+root+'small/">المشاريع الصغيرة</a></li><li><a href="'+root+'companies/">الشركات</a></li></ul>'+
    '<a class="btn primary sm" data-diag="site-'+page+'-nav" href="#">شخّص بيزنسك</a></div>';
  b.insertBefore(nav,b.firstChild);

  /* footer */
  var f=d.createElement('footer');
  f.innerHTML='<div class="wrap"><div><a class="logo" href="'+root+'" style="color:#fff"><img src="'+root+'assets/img/logo-white.png" alt="" width="34" height="34"><span><b>MIND UP</b><small style="color:#9a9eb8">GROWTH SYSTEMS</small></span></a>'+
    '<p>نمو بنظام. بنبدأ بالتشخيص، ما بالإعلان.</p><p class="fine">الخرطوم · بنشتغل عن بُعد مع السودان ومصر والخليج</p></div>'+
    '<ul><li><b>المسارات</b></li><li><a href="'+root+'academy/">الأكاديمي</a></li><li><a href="'+root+'small/">المشاريع الصغيرة</a></li><li><a href="'+root+'companies/">الشركات</a></li><li><a data-diag="site-'+page+'-footer" href="#">التشخيص المجاني</a></li></ul>'+
    '<ul><li><b>تواصل</b></li><li><a data-wa="سلام، عندي سؤال" data-code="S-'+page.toUpperCase()+'-FOOT" href="#">واتساب</a></li><li><a href="mailto:'+M.email+'">'+M.email+'</a></li></ul>'+
    '<p class="fine">© '+now.getFullYear()+' Mind Up Growth Systems</p></div>';
  b.appendChild(f);

  /* floating contact */
  var fl=d.createElement('div');fl.className='float';
  fl.innerHTML='<a class="wa" aria-label="واتساب" data-wa="سلام Mind Up" data-code="S-'+page.toUpperCase()+'-FLOAT" href="#">'+I.wa+'</a><a class="call" aria-label="اتصال" href="tel:+'+M.whatsapp+'">'+I.call+'</a>';
  b.appendChild(fl);

  /* links */
  d.querySelectorAll('[data-wa]').forEach(function(a){var c=a.getAttribute('data-code')||'';a.href=wa(a.getAttribute('data-wa'),c);a.target='_blank';a.rel='noopener';a.addEventListener('click',function(){log(c)})});
  d.querySelectorAll('[data-diag]').forEach(function(a){var s=a.getAttribute('data-diag');a.href=diag(s);a.addEventListener('click',function(){log(s)})});

  /* money */
  d.querySelectorAll('[data-sdg]').forEach(function(e){e.textContent=fmt(e.getAttribute('data-sdg')*M.sdgPerUsd)+' جنيه'});
  d.querySelectorAll('[data-acct]').forEach(function(e){e.textContent=M.bankak.account});
  d.querySelectorAll('[data-acct-name]').forEach(function(e){e.textContent=M.bankak.name});
  d.querySelectorAll('.copy').forEach(function(btn){btn.addEventListener('click',function(){try{navigator.clipboard.writeText(M.bankak.account);btn.textContent='اتنسخ ✓'}catch(e){}})});
  if(!M.showAcademyPrices){d.querySelectorAll('[data-priced]').forEach(function(e){e.classList.add('hide')});d.querySelectorAll('[data-noprice]').forEach(function(e){e.classList.remove('hide')})}
  if(!M.bundleGuarantee){d.querySelectorAll('[data-if="guarantee"]').forEach(function(e){e.classList.add('hide')})}
  if(!(M.proof&&M.proof.length)){d.querySelectorAll('[data-if="proof"]').forEach(function(e){e.classList.add('hide')})}

  /* course: early price disappears by itself after its date */
  var C=M.academy&&M.academy.course;
  if(C){var early=now<new Date(C.earlyUntil);
    d.querySelectorAll('[data-course-price]').forEach(function(e){e.innerHTML=early?'<b>$'+C.early+'</b><s>$'+C.price+'</s><small>السعر المبكر لحدي 3 ديسمبر</small>':'<b>$'+C.price+'</b>'});
    d.querySelectorAll('[data-course-open]').forEach(function(e){if(now>new Date(C.date))e.classList.add('hide')});
  }
  /* workshops: past dates are hidden */
  var W=d.getElementById('workshops');
  if(W&&M.academy){var days=['الأحد','الاتنين','التلاتا','الأربعا','الخميس','الجمعة','السبت'],n=0;
    M.academy.workshops.forEach(function(w){var t=new Date(w.date);if(t<now)return;n++;
      var p=w.price?('<b>$'+w.price+'</b><small>بتتخصم من الكورس</small>'):'<b>مجانية</b>';
      var li=d.createElement('li');li.innerHTML='<span><b>'+w.name+'</b><br><small class="muted">'+days[t.getDay()]+' '+t.toLocaleDateString('ar-EG',{day:'numeric',month:'long',timeZone:'Africa/Khartoum'})+'، 8 مساءً بتوقيت السودان</small></span><span class="price" '+(w.price?'data-priced':'')+'>'+p+'</span>';
      W.appendChild(li)});
    if(!n){W.innerHTML='<li>الورش الجاية بتتعلن قريب. أرسل لينا في الواتساب عشان نبلّغك.</li>'}
    if(!M.showAcademyPrices){W.querySelectorAll('[data-priced]').forEach(function(e){e.classList.add('hide')})}
  }

  /* reveal on scroll */
  if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12});
    d.querySelectorAll('.rv').forEach(function(e){io.observe(e)})}else{d.querySelectorAll('.rv').forEach(function(e){e.classList.add('in')})}

  /* Meta Pixel only when the founder sends an ID */
  if(M.metaPixelId){!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,d,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',M.metaPixelId);fbq('track','PageView')}
})();
