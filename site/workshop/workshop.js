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
  // registration closes at the end of the day before the workshop (Khartoum time)
  var close=new Date(new Date(W.raw.slice(0,10)+'T00:00:00+02:00').getTime()-60000);
  var closeTxt=close.toLocaleDateString('ar-EG-u-nu-latn',Object.assign({weekday:'long',day:'numeric',month:'long'},KH));
  $('wsTitle').textContent='ورشة مجانية: '+W.name;
  $('wsMeta').innerHTML='<span>'+day+'</span><span>8 مساءً بتوقيت السودان</span><span>ساعة ونص · أونلاين</span><span>مجانية</span>';
  $('wsTerms').innerHTML=['الورشة مجانية، والمقاعد محدودة بـ100.','التسجيل بيقفل '+closeTxt+' الساعة 11:59 بالليل.','رابط الورشة بيوصلك في الواتساب والإيميل يوم الورشة، فاكتب رقم صحيح.','احضر في الزمن. الأسئلة في آخر نص ساعة.']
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
    $('wsForm').innerHTML='<p class="notice">التسجيل في الورشة دي قفل. الورش الجاية في <a href="../academy/">صفحة الأكاديمي</a>.</p>'; return;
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
