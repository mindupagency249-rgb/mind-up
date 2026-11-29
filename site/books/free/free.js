/* Free booklet: capture lead → Diagnosis Inbox (source «🧮 أداة: 📘 كتيب مجاني…», skipped by the report writer, batched in the morning email) → open the PDF. */
(function(){
  var EP="https://script.google.com/macros/s/AKfycbypkmlijmb-NVYGN4fnwCGe4raME5Iu_gc4U8HcJE__iBk7ZvV_xZ0nd6Ke9_JVPDZ4/exec";
  var f=document.getElementById('freeForm');if(!f)return;
  var $=function(i){return document.getElementById(i)};
  f.addEventListener('submit',function(e){e.preventDefault();
    var n=$('fn').value.trim(),w=$('fw').value.replace(/[^\d+]/g,''),m=$('fe').value.trim().toLowerCase(),b=$('fb').value.trim(),err=$('fErr');
    if(n.length<2){err.textContent='اكتب اسمك';return}
    if(w.replace(/\D/g,'').length<9){err.textContent='رقم الواتساب ما مكتمل';return}
    if(!/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(m)){err.textContent='الإيميل ما مكتوب صاح';return}
    err.textContent='';
    var src=(location.search.match(/[?&]src=([a-z0-9_-]{1,20})/i)||[])[1]||'';
    var test=/[?&]test=1/.test(location.search);
    var p={name:(test?'اختبار – ':'')+n,whatsapp:w,email:m,business:b,source:'🧮 أداة: 📘 كتيب مجاني – دليل أصحاب المشاريع'+(src?' · '+src:''),
      tool:'free-owners',tool_name:'كتيب مجاني: دليل أصحاب المشاريع',page:'site-free-book',submitted_at:new Date().toISOString()};
    var done=function(){f.classList.add('hide');$('fDone').classList.remove('hide');try{$('fLink').click()}catch(x){}};
    MUdash('intake_lead',{name:n,phone:w,email:m,company:b,source:'free-booklet'+(src?':'+src:''),notes:'كتيب مجاني: دليل أصحاب المشاريع'+(b?' · النشاط: '+b:'')});
    try{fetch(EP,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(p)}).then(done,done)}catch(x){done()}
  });
})();
