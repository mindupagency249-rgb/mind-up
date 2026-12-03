/* Checkout: product from ?item=, payment method from config.js, receipt upload to the Orders endpoint (Apps Script), WhatsApp fallback. */
(function(){
  var M=window.MU, d=document, $=function(id){return d.getElementById(id)};
  var fmt=function(n){return Number(n).toLocaleString('en-US')};
  var q=new URLSearchParams(location.search), items=M.products, id=q.get('item');
  if(!items[id])id='bundle-start';
  var region='sudan', method=null, file=null;

  /* product */
  /* discounts: ?coupon= (config.js coupons or MUPromo offers), else the best live automatic offer (MUPromo: Thursday, Friday, first purchase, upgrade) */
  var CQ=(q.get('coupon')||'').toUpperCase().replace(/[^A-Z0-9]/g,''),P=window.MUPromo;
  function cpFor(k){var o=(M.coupons||{})[CQ];if(o&&new Date()<new Date(o.until)&&o.items.indexOf(k)>-1)return {code:CQ,pct:o.pct,label:o.label};
    var c=P&&CQ?P.coupon(CQ,k):null,b=P?P.best(k):null;if(c&&(!b||c.pct>=b.pct))return c;return b}
  function base(p){if(p.early&&new Date()<new Date(p.earlyUntil))return p.early;return p.price}
  function cpOn(k){return !!cpFor(k)}
  function price(p,k){var b=base(p);k=k||Object.keys(items).filter(function(x){return items[x]===p})[0];var c=cpFor(k);return c?Math.round(b*(100-c.pct))/100:b}
  var CP=null;
  var pick=$('pick');
  Object.keys(items).forEach(function(k){var o=d.createElement('option');o.value=k;o.textContent=items[k].name+' · $'+price(items[k]);if(k==id)o.selected=true;pick.appendChild(o)});
  pick.addEventListener('change',function(){id=pick.value;history.replaceState(null,'','?item='+id+(CQ?'&coupon='+CQ:''));show()});
  function show(){var p=items[id],usd=price(p);CP=cpFor(id);
    $('pname').textContent=p.name;$('pkind').textContent=p.kind;$('pusd').textContent='$'+usd;
    $('pval').textContent=cpOn(id)?'$'+base(p):(p.value?'$'+p.value:(p.early&&usd<p.price?'$'+p.price:''));var cn=$('cpnote');if(!cn){cn=d.createElement('p');cn.id='cpnote';cn.className='muted';cn.style.margin='6px 0 0';$('psdg').parentNode.insertBefore(cn,$('psdg').nextSibling)}cn.textContent=CP?'✓ '+CP.label+' ('+CP.code+'): −'+CP.pct+'%'+(CP.end?' · بينتهي بعد ':''):'';if(CP&&CP.end&&P){var sp=d.createElement('b');sp.style.direction='ltr';sp.style.display='inline-block';cn.appendChild(sp);P.tick(sp,CP.end)}
    $('psdg').textContent='بالجنيه السوداني: '+fmt(usd*M.sdgPerUsd)+' جنيه';renderHow()}

  /* methods */
  function avail(m){return !!(m.account||m.link)}
  function tile(m){var r=M_root+'assets/img/pay/';
    if(m.logo)return '<span class="mi logo-tile'+(/^(bankak|ocash|sahil|mycashi)$/.test(m.id)?' full':'')+'">'+'<img src="'+r+m.logo+'" alt="">'+(m.logo2?'':'')+'</span>';
    return '<span class="mi" style="background:'+m.color+'">'+m.name.replace(/[^\u0600-\u06FFA-Za-z]/g,'').slice(0,2)+'</span>'}
  var M_root=d.body.getAttribute('data-root')||'../';
  function renderMethods(){var box=$('methods');box.innerHTML='';method=null;var first=null;
    M.payments[region].forEach(function(m){var on=avail(m),b=d.createElement('button');b.type='button';b.className='method'+(on?'':' off');b.setAttribute('aria-pressed','false');
      if(!on){b.setAttribute('aria-disabled','true');b.title='قريباً'}
      b.innerHTML=tile(m)+'<span>'+m.name+(m.sub?'<small>'+m.sub+'</small>':'')+'</span>'+(m.logo2?'<span class="mi logo-tile" style="margin-inline-start:-6px"><img src="'+M_root+'assets/img/pay/'+m.logo2+'" alt=""></span>':'')+(on?'':'<span class="soon">قريباً</span>');
      if(on){b.addEventListener('click',function(){box.querySelectorAll('.method').forEach(function(x){x.setAttribute('aria-pressed','false')});b.setAttribute('aria-pressed','true');method=m;renderHow()});if(!first)first=[b,m]}
      box.appendChild(b)});
    if(first){first[0].setAttribute('aria-pressed','true');method=first[1]}
    var o=d.createElement('a');o.className='method';o.target='_blank';o.rel='noopener';
    o.href=region=='sudan'?MUwa('سلام، عايز أدفع لـ '+items[id].name+' بتطبيق تاني: [اسم التطبيق]','S-PAY-OTHER'):MUwa('سلام، أنا برا السودان وعايز أدفع لـ '+items[id].name+' ($'+price(items[id])+'). أنا في: [البلد] وبدفع بـ: [الطريقة]','S-PAY-ABROAD');
    o.innerHTML='<span class="mi" style="background:#2B3680">+</span><span>'+(region=='sudan'?'تطبيق تاني':'طريقة تانية')+'<small>قول لينا في الواتساب</small></span>';box.appendChild(o);
    renderHow()}
  function renderHow(){var h=$('how'),p=items[id],usd=price(p);if(!method){h.innerHTML='<p>طرق الدفع دي بتتفعّل قريب. هسي أرسل لينا في الواتساب، وبنرسل ليك رابط دفع آمن من بلدك.</p><a class="btn blue" target="_blank" rel="noopener" href="'+MUwa('سلام، أنا برا السودان وعايز أدفع لـ '+p.name+' ($'+usd+'). أنا في: [البلد]','S-PAY-ABROAD')+'">أرسل لينا في الواتساب</a><small class="muted">أو املأ بياناتك تحت وأرسل الطلب، وبنتواصل معاك.</small>';$('receiptBox').classList.add('hide');$('send').firstChild.textContent='أرسل الطلب ';return}
    var needReceipt=true;
    if(method.account){h.innerHTML='<p>حوّل <b>'+(region=='sudan'?fmt(usd*M.sdgPerUsd)+' جنيه':'$'+usd)+'</b> على '+method.name+'</p><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><span class="acct">'+method.account+'</span><button type="button" class="copy" id="cp">انسخ الرقم</button></div>'+(method.holder?'<small class="muted">باسم '+method.holder+'</small>':'')+'<small class="muted">صوّر الإيصال وارفعو تحت.</small>';
      var cp=$('cp');cp.addEventListener('click',function(){try{navigator.clipboard.writeText(method.account);cp.textContent='اتنسخ ✓'}catch(e){}})}
    else if(method.link){h.innerHTML='<p>ادفع <b>$'+usd+'</b> عن طريق '+method.name+'.</p><a class="btn blue" href="'+method.link+'" target="_blank" rel="noopener">افتح صفحة الدفع</a><small class="muted">بعد الدفع، خد سكرين شوت للتأكيد وارفعو تحت.</small>'}
    else{needReceipt=false;h.innerHTML='<p>الطريقة دي بنرسل ليك رابطها أو بياناتها في الواتساب، عشان تدفع بأمان من بلدك.</p><a class="btn blue" target="_blank" rel="noopener" href="'+MUwa('سلام، أنا برا السودان وعايز أدفع لـ '+p.name+' ($'+usd+') عن طريق '+method.name+'. أنا في: [البلد]','S-PAY-ABROAD')+'">أرسل لينا في الواتساب</a><small class="muted">أو املأ بياناتك تحت وأرسل الطلب، وبنتواصل معاك.</small>'}
    $('receiptBox').classList.toggle('hide',!needReceipt);
    $('send').firstChild.textContent=needReceipt?'أرسل الإيصال ':'أرسل الطلب '}
  d.querySelectorAll('[data-region] button').forEach(function(b){b.addEventListener('click',function(){d.querySelectorAll('[data-region] button').forEach(function(x){x.setAttribute('aria-selected','false')});b.setAttribute('aria-selected','true');region=b.getAttribute('data-r');renderMethods()})});

  /* receipt: images are shrunk in the browser before upload */
  var drop=$('drop'),inp=$('file');
  ['dragover','dragenter'].forEach(function(e){drop.addEventListener(e,function(ev){ev.preventDefault();drop.classList.add('over')})});
  ['dragleave','drop'].forEach(function(e){drop.addEventListener(e,function(ev){ev.preventDefault();drop.classList.remove('over')})});
  drop.addEventListener('drop',function(ev){if(ev.dataTransfer.files[0])take(ev.dataTransfer.files[0])});
  inp.addEventListener('change',function(){if(inp.files[0])take(inp.files[0])});
  function take(f){if(f.size>12e6){note('err','الملف كبير شديد. أرسل صورة أصغر من 12 ميقا.');return}
    var r=new FileReader();r.onload=function(){var data=r.result;
      if(/^image\//.test(f.type)){var im=new Image();im.onload=function(){var s=Math.min(1,1600/Math.max(im.width,im.height)),c=d.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
        file={name:(f.name||'receipt').replace(/\.\w+$/,'')+'.jpg',type:'image/jpeg',data:c.toDataURL('image/jpeg',.82)};$('preview').src=file.data;$('preview').classList.remove('hide');$('dropText').textContent='اتختار ✓ اضغط لو عايز تغيّرو'};im.src=data}
      else{file={name:f.name,type:f.type||'application/pdf',data:data};$('preview').classList.add('hide');$('dropText').textContent='اتختار ✓ '+f.name}};
    r.readAsDataURL(f)}

  /* common typos in email domains */
  function typo(e){var p=e.split('@'),dm=p[1]||'',M2={'gmail.com':['gmai.com','gmial.com','gmail.co','gmail.con','gamil.com','gmal.com','gmaill.com','gmail.cm','gmail.om','gnail.com','gmail.comm','g.mail.com'],'yahoo.com':['yaho.com','yahoo.co','yahoo.con','yhoo.com'],'hotmail.com':['hotmai.com','hotmail.co','hotmail.con','hotmial.com','homail.com'],'outlook.com':['outlook.co','outlok.com','outlook.con'],'icloud.com':['iclod.com','icloud.co','icloud.con']};for(var k in M2)if(M2[k].indexOf(dm)>-1)return p[0]+'@'+k;return ''}
  function note(k,t){$('msg').innerHTML=t?'<div class="notice '+k+'">'+t+'</div>':''}
  var INBOX='https://script.google.com/macros/s/AKfycbypkmlijmb-NVYGN4fnwCGe4raME5Iu_gc4U8HcJE__iBk7ZvV_xZ0nd6Ke9_JVPDZ4/exec';
  function rid(){return 'MU-'+Date.now().toString(36).toUpperCase()+'-'+Math.random().toString(36).slice(2,6).toUpperCase()}
  $('waHelp').href=MUwa('سلام، عندي مشكلة في صفحة الدفع','S-PAY-HELP');

  $('pay').addEventListener('submit',function(ev){ev.preventDefault();note('','');
    var name=$('name').value.trim(),phone=$('phone').value.trim(),email=$('email').value.trim(),needReceipt=!$('receiptBox').classList.contains('hide');
    if(!name||!phone){note('err','اكتب اسمك ورقم الواتساب.');return}
    email=email.toLowerCase();var email2=($('email2').value||'').trim().toLowerCase();
    if(!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)){note('err','الإيميل ده ما صحيح. اكتبو زي name@gmail.com، عشان طلبك بيوصلك فيهو.');$('email').focus();return}
    var fix=typo(email);if(fix&&!$('email').getAttribute('data-ok')){note('err','قصدك <b dir="ltr">'+fix+'</b>؟ <a href="#" id="useFix">أيوه، صحّحو</a> · <a href="#" id="keepIt">لا، إيميلي صاح</a>');
      $('useFix').onclick=function(e){e.preventDefault();$('email').value=fix;$('email2').value='';note('ok','اتصحّح. اكتبو تاني في «أكّد الإيميل».');$('email2').focus()};
      $('keepIt').onclick=function(e){e.preventDefault();$('email').setAttribute('data-ok','1');note('','')};return}
    if(email!==email2){note('err','الإيميلين ما زي بعض. اكتب نفس الإيميل في «أكّد الإيميل».');$('email2').focus();return}
    if(needReceipt&&!file){note('err','ارفع صورة الإيصال أول.');return}
    var p=items[id],usd=price(p),cpx=cpFor(id),pn=p.name+(cpx?' (كوبون '+cpx.code+' −'+cpx.pct+'%)':''),order={request_id:rid(),item:id,product:pn,coupon:cpx?cpx.code:'',usd:usd,sdg:usd*M.sdgPerUsd,region:region,method:method?method.name:'',name:name,phone:phone,email:email,page:location.href,
      file:file?file.data.split(',')[1]:'',fileName:file?file.name:'',mime:file?file.type:'',ts:new Date().toISOString()};
    var ref=(window.MUref&&MUref())||'';if(ref){order.ref=ref;order.page=location.href+' · ref:'+ref}
    if(P)P.markBought(id);
    try{localStorage.setItem('mu_last_order',JSON.stringify({id:order.request_id,item:id,email:email}))}catch(e){}
    var waText='سلام، طلب '+pn+' ($'+usd+')\nالاسم: '+name+'\nالإيميل: '+email+'\nطريقة الدفع: '+order.method+'\nرقم الطلب: '+order.request_id+(needReceipt?'\nدي صورة الإيصال':'');
    var dash=MUdash('intake_order',{request_id:order.request_id,item:id,product:pn,usd:usd,sdg:order.sdg,region:region,method:order.method,name:name,phone:phone,email:email,page:order.page,ref:ref,fileName:order.fileName})
      .then(function(r){return file&&file.data?MUdash('intake_receipt',{request_id:order.request_id,data:file.data}).then(function(){return r}):r});
    /* founder 30 Nov: post-purchase emails run automatically. Copy the order (no receipt) to the live Diagnosis Inbox sheet; the daily post-purchase task reads it. */
    if(!/[?&]test=1/.test(location.search)){try{var ob=JSON.stringify({name:name,whatsapp:phone,email:email,business:'🛒 طلب شراء – '+pn,source:'🛒 طلب شراء: '+id+(order.coupon?' · '+order.coupon:'')+(ref?' · ref:'+ref:''),segment_ar:'🛒 طلب شراء',segment:'order',
      constraint:id,score:usd,tier:'Order',next:'',pain_text:'',order_id:order.request_id,item:id,product:pn,coupon:order.coupon,usd:usd,method:order.method,region:region,ref:ref,page:'pay-order'+(ref?' · ref:'+ref:''),submitted_at:order.ts});
      if(!(navigator.sendBeacon&&navigator.sendBeacon(INBOX,new Blob([ob],{type:'text/plain;charset=utf-8'}))))fetch(INBOX,{method:'POST',mode:'no-cors',keepalive:true,headers:{'Content-Type':'text/plain;charset=utf-8'},body:ob})}catch(e){}}
    if(!M.ordersEndpoint){var go1=function(){location.href='../thanks/?o='+order.request_id+'&wa='+encodeURIComponent(MUwa(waText,'S-PAY-'+id.toUpperCase()))};$('send').disabled=true;$('send').innerHTML='<span class="spin"></span> بنرسل الإيصال…';Promise.race([dash,new Promise(function(r){setTimeout(r,15000)})]).then(go1,go1);return}
    var btn=$('send');btn.disabled=true;btn.innerHTML='<span class="spin"></span> بنرسل…';
    var tries=0;(function go(){tries++;fetch(M.ordersEndpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(order)})
      .then(function(r){return r.json()}).then(function(j){if(!j||!j.ok)throw new Error(j&&j.error||'fail');location.href='../thanks/?o='+order.request_id+'&sent=1'})
      .catch(function(){if(tries<3){setTimeout(go,1500*tries);return}
        btn.disabled=false;btn.innerHTML='أرسل تاني <span class="ar">←</span>';
        note('err','ما قدرنا نرسل الطلب من هنا. ما تقلق، أرسلو في الواتساب: <a target="_blank" rel="noopener" href="'+MUwa(waText,'S-PAY-FALLBACK')+'">افتح الواتساب برسالة جاهزة</a> وأرفق صورة الإيصال.')})})()});

  renderMethods();show();
})();
