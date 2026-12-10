/* Free workshop: registration + attendance → Mind Up OS dashboard (intake_registration; any PostgREST error, e.g. PGRST202 before workshops.sql is run, falls back to intake_lead).
   ?e=ws-YYYY-MM-DD picks a workshop (default: the next free one in config.js). ?here=1 = attendance check-in during the live session. */
(function(){
  var M=window.MU||{}, d=document, $=function(i){return d.getElementById(i)};
  var q=new URLSearchParams(location.search), now=new Date();
  var list=((M.academy||{}).workshops||[]).map(function(w){return {id:'ws-'+w.date.slice(0,10),name:w.name,date:new Date(w.date),price:w.price,raw:w.date}});
  var W=list.filter(function(w){return w.id===q.get('e')})[0]
     || list.filter(function(w){return !w.price && w.date.getTime()+2*36e5>now})[0]
     || list.filter(function(w){return !w.price})[0];
  if(!W)return;
  var KH={timeZone:'Africa/Khartoum'};
  var day=W.date.toLocaleDateString('ar-EG-u-nu-latn',Object.assign({weekday:'long',day:'numeric',month:'long'},KH));
  // registration closes at 6 PM Khartoum on the workshop day (2 hours before the 8 PM start)
  var close=new Date(W.raw.slice(0,10)+'T18:00:00+02:00');
  var closeTxt=close.toLocaleDateString('ar-EG-u-nu-latn',Object.assign({weekday:'long',day:'numeric',month:'long'},KH));
  $('wsTitle').textContent='ورشة مجانية: '+W.name;
  $('wsMeta').innerHTML='<span>'+day+'</span><span>8 مساءً بتوقيت السودان</span><span>ساعة ونص · أونلاين</span><span>مجانية</span>';
  $('wsTerms').innerHTML=['الورشة مجانية، والمقاعد محدودة بـ250.','التسجيل بيقفل '+closeTxt+' الساعة 6 المغرب.','رابط الورشة بيوصلك في الواتساب والإيميل يوم الورشة، فاكتب رقم صحيح.','احضر في الزمن. الأسئلة في آخر نص ساعة.']
    .map(function(t){return '<li>'+t+'</li>'}).join('');
  var src=(q.get('src')||'').replace(/[^a-z0-9_-]/gi,'').slice(0,20), test=/[?&]test=1/.test(location.search);
  function phoneOk(v){return v.replace(/\D/g,'').length>=9}
  function remember(o){try{var L=JSON.parse(localStorage.getItem('mu_dx')||'{}')||{};['name','phone','email','seg'].forEach(function(k){if(o[k])L[k]=o[k]});L.t=L.t||Date.now();localStorage.setItem('mu_dx',JSON.stringify(L))}catch(e){}}
  function send(p){ // registration RPC; if it isn't installed yet (404), keep the person as a lead tagged with the workshop
    var r=MUdash('intake_registration',p);
    return Promise.resolve(r).then(function(res){
      if(res&&res.code) return MUdash('intake_lead',{name:p.name||'حضور ورشة',phone:p.phone,email:p.email,segment:p.segment,source:(p.event_id+(p.attend?':attended':'')).slice(0,40),
        notes:(p.attend?'حضر ':'سجّل في ')+p.event_name+(p.goal?' · عايز يتعلم: '+p.goal:'')});
      return res;
    }).catch(function(){});
  }
  function calUrl(){var s=W.date, e=new Date(s.getTime()+90*6e4), f=function(x){return x.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')};
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent('ورشة Mind Up المجانية: '+W.name)+'&dates='+f(s)+'/'+f(e)+'&details='+encodeURIComponent('رابط الورشة بيوصلك في الواتساب والإيميل يوم الورشة.')}

  if(q.get('here')==='1'){ // attendance check-in
    $('regBox').classList.add('hide'); $('hereBox').classList.remove('hide');
    try{var L=JSON.parse(localStorage.getItem('mu_dx')||'{}')||{}; if(L.name)$('hname').value=L.name; if(L.phone)$('hphone').value=L.phone;}catch(e){}
    $('hereForm').addEventListener('submit',function(e){e.preventDefault();
      var ph=$('hphone').value.trim(), nm=$('hname').value.trim();
      if(!phoneOk(ph)){$('herr').textContent='رقم الواتساب ما مكتمل';return}
      $('herr').textContent=''; remember({name:nm,phone:ph});
      send({event_id:W.id,event_name:W.name,name:(test?'اختبار – ':'')+nm,phone:ph,attend:true,source:'workshop-checkin'});
      $('hereForm').classList.add('hide'); $('giftBox').classList.remove('hide');
    });
    return;
  }
  if(now>close){ // closed
    /* 10 Dec: 17 dead taps on this box came from people who wanted to register after it closed. Point the whole page to the next real event instead of a dead end. */
    var A=M.academy||{},nx=[],cs=A.course;
    if(cs&&cs.date&&new Date(cs.date)>now)nx.push({name:cs.name,date:new Date(cs.date),url:'nizam/?src=ws-closed'+(src?'-'+src:''),meta:'تبدأ '+new Date(cs.date).toLocaleDateString('ar-EG-u-nu-latn',Object.assign({weekday:'long',day:'numeric',month:'long'},KH))+' · '+(cs.hours||'8 بالليل')+' · $'+cs.price});
    (A.workshops||[]).forEach(function(w){var t=new Date(w.date);if(t>now)nx.push({name:w.name,date:t,url:'../academy/?src=ws-closed#workshops',meta:t.toLocaleDateString('ar-EG-u-nu-latn',Object.assign({weekday:'long',day:'numeric',month:'long'},KH))+' · 8 بالليل'+(w.price?' · $'+w.price:' · مجانية')})});
    nx.sort(function(a,b){return a.date-b.date});var N=nx[0];
    if(!N){$('wsForm').innerHTML='<p class="notice">التسجيل في الورشة دي قفل. الورش الجاية في <a href="../academy/">صفحة الأكاديمي</a>.</p>';return}
    $('wsLabel').textContent='الورشة الجاية · Mind Up Academy';$('wsTitle').textContent='الورشة الجاية: '+N.name;$('wsLead').textContent='ورشة «'+W.name+'» خلصت. المقعد الجاي متاح هسه.';
    $('wsMeta').innerHTML='<span>'+N.meta+'</span><span>أونلاين مباشر</span>';
    d.querySelectorAll('[data-reg-jump]').forEach(function(a){a.href=N.url;a.setAttribute('data-next','1');if(a.classList.contains('btn'))a.innerHTML='احجز مقعدك في الورشة الجاية <span class="ar">←</span>'});
    d.querySelector('#regBox .wsx-head h2').innerHTML='احجز مقعدك في الورشة الجاية <span class="ar">←</span>';d.querySelector('#regBox .wsx-head p').textContent='«'+N.name+'» · '+N.meta;
    $('wsForm').innerHTML='<p class="notice" style="margin-bottom:12px">التسجيل في ورشة «'+W.name+'» قفل.</p><a class="btn primary" style="width:100%;justify-content:center" href="'+N.url+'">احجز مقعدك: '+N.name+' <span class="ar">←</span></a>'+
      (nx.length>1?'<p class="muted" style="margin-top:10px">ورش تانية: '+nx.slice(1,3).map(function(x){return '<a href="'+x.url+'">'+x.name+'</a> ('+x.meta+')'}).join('، ')+'</p>':'');
    return;
  }
  (function(){var T=$('wsTimer'),C=$('wsClk');if(!T)return;T.classList.remove('hide');
    var p2=function(n){return (n<10?'0':'')+n};
    (function tick(){var ms=close-new Date();if(ms<=0){location.reload();return}
      var s=Math.floor(ms/1e3),hh=Math.floor(s/3600),mm=Math.floor(s%3600/60),ss=s%60;
      C.textContent=p2(hh)+':'+p2(mm)+':'+p2(ss);
      T.classList.toggle('soon',ms<6*36e5);setTimeout(tick,1000)})();
  })();
  $('wsForm').addEventListener('submit',function(e){e.preventDefault();
    var nm=$('name').value.trim(), ph=$('phone').value.trim(), em=$('email').value.trim().toLowerCase(), goal=$('goal').value.trim(),
        sg=(d.querySelector('input[name=seg]:checked')||{}).value||'', err=$('err');
    if(nm.length<2){err.textContent='اكتب اسمك';return}
    if(!phoneOk(ph)){err.textContent='رقم الواتساب ما مكتمل';return}
    if(!/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(em)){err.textContent='الإيميل ما مكتوب صاح';return}
    if(!sg){err.textContent='اختار إنت شنو';return}
    err.textContent=''; $('send').disabled=true; remember({name:nm,phone:ph,email:em,seg:sg});
    var fin=0,done=function(){if(fin++)return;$('regBox').classList.add('hide');$('okBox').classList.remove('hide');$('okTitle').textContent=nm.split(' ')[0]+'، مقعدك محجوز';$('cal').href=calUrl();window.scrollTo({top:$('reg').offsetTop-20,behavior:'smooth'})};
    var t=setTimeout(done,4000);
    send({event_id:W.id,event_name:W.name,name:(test?'اختبار – ':'')+nm,phone:ph,email:em,segment:sg,goal:goal,source:('workshop'+(src?':'+src:'')).slice(0,40)})
      .then(function(){clearTimeout(t);done()});
  });
})();

/* 10 Dec: the header strip, hero label and empty parts of the form box were tapped like buttons (17+4 dead taps). Now they all take the visitor to the first empty field. */
(function(){var d=document;function go(ev){var f=d.getElementById('wsForm');if(!f||!f.querySelector('#name')||d.getElementById('regBox').classList.contains('hide')){if(!ev){var a=d.querySelector('#regBox .wsx-head');if(a&&a.getAttribute('data-next'))location.href=a.href}return}if(ev)ev.preventDefault();
  var el=[].slice.call(f.querySelectorAll('#name,#phone,#email')).filter(function(x){return !x.value.trim()})[0]||d.getElementById('send');
  d.getElementById('reg').scrollIntoView({behavior:'smooth',block:'start'});if(el)setTimeout(function(){try{el.focus({preventScroll:true})}catch(e){el.focus()}},350)}
  d.querySelectorAll('[data-reg-jump]').forEach(function(a){a.addEventListener('click',go)});
  var box=d.getElementById('regBox');if(box)box.addEventListener('click',function(ev){if(ev.target.closest('input,textarea,select,label,button,a'))return;go()})})();
