/* Live workshop room (Workshop Producer, 30 Nov 2026).
   ?e=ws-YYYY-MM-DD or course-YYYY-MM-DD (default: today's / next event in config.js academy).
   Tracks: join (= attendance), heartbeat every 60s (time in room), comments, reactions, hand raise, poll answer, offer click, leave.
   Stream: academy.workshops[].stream / academy.course.stream = YouTube link or id (embedded) or a Meet/Zoom link (button; keep this page open beside it). */
(function(){
  var M=window.MU||{}, A=M.academy||{}, d=document, $=function(i){return d.getElementById(i)}, q=new URLSearchParams(location.search);
  var list=(A.workshops||[]).map(function(w){return {id:'ws-'+w.date.slice(0,10),name:w.name,raw:w.date,stream:w.stream||'',poll:w.poll}});
  if(A.course)list.push({id:'course-'+A.course.date.slice(0,10),name:A.course.name,raw:A.course.date,stream:A.course.stream||'',poll:A.course.poll,course:1});
  list.forEach(function(w){w.date=new Date(w.raw)}); list.sort(function(a,b){return a.date-b.date});
  var now=Date.now();
  var W=list.filter(function(w){return w.id===q.get('e')})[0]||list.filter(function(w){return w.date.getTime()+4*36e5>now})[0]||list[list.length-1];
  if(!W)return;
  var KH={timeZone:'Africa/Khartoum'};
  $('lvTitle').textContent=(W.course?'كورس: ':'ورشة: ')+W.name;
  $('lvMeta').textContent=W.date.toLocaleDateString('ar-EG-u-nu-latn',Object.assign({weekday:'long',day:'numeric',month:'long'},KH))+' · '+W.date.toLocaleTimeString('ar-EG-u-nu-latn',Object.assign({hour:'numeric',minute:'2-digit'},KH))+' بتوقيت السودان';
  var test=/[?&]test=1/.test(location.search), SID=null, KEY='mu_lv_'+W.id;
  function minute(){return Math.max(0,Math.round((Date.now()-W.date.getTime())/6e4))}
  function rpc(fn,p){return MUdash(fn,p)}
  function ev(kind,body){if(!SID)return Promise.resolve();return rpc('ws_event',{session_id:SID,kind:kind,body:body||null,minute:minute()})}
  function esc(s){return String(s||'').replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

  // prefill from registration / earlier visits
  try{var L=JSON.parse(localStorage.getItem('mu_dx')||'{}')||{};if(L.name)$('jname').value=L.name;if(L.phone)$('jphone').value=L.phone;if(L.email)$('jemail').value=L.email;}catch(e){}

  function enter(){ $('joinBox').classList.add('hide'); var n=$('handNote'); if(n&&!n.textContent)n.textContent='تم تسجيل حضورك ✓'; }
  $('joinForm').addEventListener('submit',function(e){e.preventDefault();joinNow(false)});
  function joinNow(silent){
    var nm=$('jname').value.trim(), ph=$('jphone').value.trim(), em=$('jemail').value.trim().toLowerCase();
    if(nm.length<2){$('jerr').textContent='اكتب اسمك';return}
    if(ph.replace(/\D/g,'').length<9){$('jerr').textContent='رقم الواتساب ما مكتمل';return}
    $('jerr').textContent=''; $('jbtn').disabled=true;
    try{var L=JSON.parse(localStorage.getItem('mu_dx')||'{}')||{};L.name=nm;L.phone=ph;if(em)L.email=em;localStorage.setItem('mu_dx',JSON.stringify(L));localStorage.setItem('mu_ws_att',JSON.stringify({e:W.id,n:nm,t:Date.now()}))}catch(e){}
    var src=(q.get('src')||'').replace(/[^a-z0-9_-]/gi,'').slice(0,20);
    var t=setTimeout(enter,5000), done=0;
    rpc('ws_join',{event_id:W.id,event_name:W.name,name:(test?'اختبار – ':'')+nm,phone:ph,email:em||null,device:/Mobi/i.test(navigator.userAgent)?'mobile':'desktop',source:('live'+(src?':'+src:'')).slice(0,40)})
      .then(function(r){if(r&&r.session_id){SID=r.session_id;try{sessionStorage.setItem(KEY,SID)}catch(e){}}
        else if(r&&r.code){ // tracking SQL not installed yet: still count attendance through the registration RPC
          rpc('intake_registration',{event_id:W.id,event_name:W.name,name:nm,phone:ph,email:em||null,attend:true,source:'live-room'});}
        clearTimeout(t); if(!done++)enter();});
  }
  try{var s=sessionStorage.getItem(KEY);if(s){SID=s;}}catch(e){}
  /* founder 2 Dec: people go straight into the room. Name/phone is optional (card inside the room);
     if we already know them from the diagnosis/registration, attendance is recorded silently. */
  (function(){var jb=$('joinBox'),slot=$('joinSlot');if(jb&&slot){slot.appendChild(jb);jb.classList.remove('hide');jb.style.maxWidth='none';
      var h=jb.querySelector('h2');if(h)h.textContent='سجّل حضورك (اختياري)';var pm=jb.querySelector('p.muted');if(pm)pm.textContent='اكتب اسمك ورقمك عشان نرسل ليك هدية الورشة وعروض الحضور.';
      $('jbtn').innerHTML='سجّل حضوري ✓';}
    $('room').classList.remove('hide');
    stream(); poll(); feed(); setInterval(feed,15000);
    setInterval(function(){if(SID)rpc('ws_ping',{session_id:SID})},60000);
    setTimeout(offer,0); setInterval(offer,30000);
    if(!SID&&$('jname').value.trim().length>1&&$('jphone').value.replace(/\D/g,'').length>=9)joinNow(true);
    else if(SID&&jb)jb.classList.add('hide');})();

  function ytId(u){var m=String(u).match(/(?:v=|youtu\.be\/|live\/|embed\/)([\w-]{11})/);return m?m[1]:(/^[\w-]{11}$/.test(u)?u:'')}
  function stream(){
    var u=W.stream, box=$('stream'), id=ytId(u);
    if(id){box.innerHTML='<iframe src="https://www.youtube.com/embed/'+id+'?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="البث المباشر"></iframe>';
      $('streamNote').textContent='اكتب أسئلتك في الشات هنا، أ. محمد بيقراها ويرد عليها في الورشة.'; return;}
    if(/^https:\/\//.test(u)){box.innerHTML='<div style="padding:20px;width:100%"><p style="margin:0 0 14px;font-size:17px">🔴 الورشة شغالة هسه في Google Meet</p><a class="btn primary" id="meetBtn" target="_blank" rel="noopener" href="'+esc(u)+'" style="font-size:20px;padding:16px 30px">ادخل الورشة ←</a><p style="margin:12px 0 0;font-size:13px;opacity:.8">بيفتح في تطبيق Meet. ارجع للصفحة دي بعد الورشة عشان العروض.</p></div>';var mb=$('meetBtn');if(mb)mb.addEventListener('click',function(){ev('meet_click','join meet')});
      $('streamNote').textContent='خلي الصفحة دي فاتحة جنب الورشة: الشات والهدايا والعروض هنا.'; return;}
    // no link yet: refresh config every minute until the founder adds it
    if(Date.now()<W.date.getTime()+3*36e5) setTimeout(function(){fetch('../../config.js?'+Date.now()).then(function(r){return r.text()}).then(function(t){
      var m=t.match(new RegExp('date:\\s*"'+W.raw.replace(/[+]/g,'\\+')+'"[^}]*?stream:\\s*"([^"]+)"'));if(m){W.stream=m[1];stream()}else stream()}).catch(stream)},60000);
  }
  function poll(){
    var P=W.poll||{q:'أكبر حاجة واقفة قدامك هسي في شغلك؟',o:['ما عندي عملاء كفاية','في ناس بتسأل وما بتشتري','ما عندي نظام متابعة','ما عارف أسعّر صح','ما عندي زمن أسوّق']};
    $('pollQ').textContent=P.q;
    $('pollOpts').innerHTML=P.o.map(function(o,i){return '<button type="button" data-i="'+i+'">'+esc(o)+'</button>'}).join('');
    $('pollOpts').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
      [].forEach.call($('pollOpts').children,function(x){x.classList.remove('on')});b.classList.add('on');ev('poll',b.textContent)});
  }
  function feed(){rpc('ws_feed',{event_id:W.id}).then(function(r){if(!Array.isArray(r))return;var f=$('feed'),bottom=f.scrollHeight-f.scrollTop-f.clientHeight<40;
    f.innerHTML=r.map(function(m){return '<div class="lv-msg"><b>'+esc(m.n)+'</b>'+esc(m.b)+'</div>'}).join('')||'<p class="muted">أول واحد يكتب سؤال 🙂</p>';
    if(bottom)f.scrollTop=f.scrollHeight;})}
  $('chatForm').addEventListener('submit',function(e){e.preventDefault();var v=$('chatIn').value.trim();if(!v)return;$('chatIn').value='';
    var f=$('feed');f.insertAdjacentHTML('beforeend','<div class="lv-msg"><b>إنت</b>'+esc(v)+'</div>');f.scrollTop=f.scrollHeight;
    ev('comment',v).then(function(){setTimeout(feed,800)})});
  $('reacts').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;b.style.transform='scale(1.3)';setTimeout(function(){b.style.transform=''},200);ev('reaction',b.dataset.r)});
  $('hand').addEventListener('click',function(){ev('hand','عايز مساعدة');this.disabled=true;$('handNote').textContent='وصلنا ✓ فريق Mind Up بيتواصل معاك بعد الورشة.'});
  /* offers: button from the start time; the moment the workshop ends (config academy.workshops[].ended=true, or 85 min after start)
     a full offer panel opens by itself, once per person. */
  var OFF_AT=W.date.getTime()+85*6e4, shown=false;
  function offer(){var o=M.workshopOffers||{};if(W.course||!o.opens)return;var t=Date.now();
    if(t<new Date(o.opens).getTime()||t>new Date(o.until).getTime())return;
    $('offerBtn').classList.remove('hide');
    if(t>=OFF_AT||W.ended)endOffer();
    else if(!W.ended)fetch('../../config.js?'+t).then(function(r){return r.text()}).then(function(s){
      var m=s.match(new RegExp('date:\\s*"'+W.raw.replace(/[+]/g,'\\+')+'"[^}]*?ended:\\s*true'));if(m){W.ended=1;endOffer()}}).catch(function(){})}
  function endOffer(){if(shown)return;shown=true;var b=$('offerBtn');b.classList.remove('ghost');b.classList.add('primary');b.textContent='🎁 الورشة خلصت: افتح عروض الحضور الخاصة ←';
    var k='mu_lv_off_'+W.id;try{if(localStorage.getItem(k))return;localStorage.setItem(k,'1')}catch(e){}
    var ov=d.createElement('div');ov.className='lv-ov';ov.innerHTML='<div class="lv-ovc" role="dialog" aria-modal="true" aria-label="عروض الحضور"><button type="button" class="lv-x" aria-label="قفل">×</button><span class="label">شكراً إنك حضرت 🙏</span><h2>عروضك الخاصة كحاضر فتحت هسه</h2><p>خصم على حزم الكتيبات، استشارة بسعر الحضور، وباقات للشركات. العروض دي للحاضرين بس ولحدي يوم الجمعة.</p><a class="btn primary" href="../offer/?src=live-end" style="width:100%;justify-content:center;font-size:18px;padding:15px">شوف العروض ←</a></div>';
    d.body.appendChild(ov);ev('offer_shown','end popup');
    ov.addEventListener('click',function(e){if(e.target===ov||e.target.className==='lv-x')ov.remove();});
    ov.querySelector('a').addEventListener('click',function(){ev('offer_click','end popup')});}
  $('offerBtn').addEventListener('click',function(){ev('offer_click','offer page')});
  // leaving: keepalive request (the heartbeat gap also shows when someone left)
  var left=0;function bye(){if(left++||!SID||!M.supabaseUrl||test)return;
    try{fetch(M.supabaseUrl+'/rest/v1/rpc/ws_event',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',apikey:M.supabaseKey},body:JSON.stringify({p:{session_id:SID,kind:'leave',minute:minute()}})})}catch(e){}}
  addEventListener('pagehide',bye);
  d.addEventListener('visibilitychange',function(){if(d.visibilityState==='visible'){left=0;if(SID)rpc('ws_ping',{session_id:SID})}});
})();
