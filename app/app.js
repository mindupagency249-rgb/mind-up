/* Mind Up App — dashboard, CRM, pipeline, orders, payments, workshops, tasks, reports.
   Static SPA (GitHub Pages) + Supabase (Auth + Postgres with RLS). Demo mode runs on labelled sample data. */
(function(){
'use strict';
var C=window.MUAPP||{}, d=document, app=d.getElementById('app');
var SOFT={contacts:1,deals:1,orders:1,payments:1,registrations:1,tasks:1};
var TZ='Africa/Khartoum';

/* ───────── helpers */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function $(s,r){return (r||d).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||d).querySelectorAll(s))}
function money(n){n=Number(n||0);return '$'+n.toLocaleString('en-US',{maximumFractionDigits:n%1?2:0})}
function sdg(n){return Number(n||0).toLocaleString('en-US',{maximumFractionDigits:0})+' ج'}
function today(){return new Date().toLocaleDateString('en-CA',{timeZone:TZ})}
function addDays(s,n){var x=new Date(s+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)}
function kday(ts){return ts?new Date(ts).toLocaleDateString('en-CA',{timeZone:TZ}):''}
function fdate(ts){if(!ts)return '';var x=new Date(ts.length==10?ts+'T12:00:00Z':ts);return x.toLocaleDateString('ar-EG-u-nu-latn',{timeZone:TZ,day:'numeric',month:'short'})}
function ftime(ts){return ts?new Date(ts).toLocaleString('ar-EG-u-nu-latn',{timeZone:TZ,day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}):''}
function normPhone(p){var x=String(p||'').replace(/\D/g,'');if(!x)return null;if(x.indexOf('00')==0)return x.slice(2);if(x[0]=='0')return '249'+x.slice(1);if(x.length==9)return '249'+x;return x}
function wa(phone,text){return 'https://wa.me/'+normPhone(phone)+(text?'?text='+encodeURIComponent(text):'')}
function uid(){return (crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,function(c){var r=Math.random()*16|0;return(c=='x'?r:(r&3|8)).toString(16)}))}
function toast(t,err){var e=d.createElement('div');e.className='toast'+(err?' err':'');e.textContent=t;d.body.appendChild(e);setTimeout(function(){e.remove()},3200)}
var ICON={dx:'<path d="M9 3h6M10 3v5L5 18a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-10V3"/><path d="M7.5 14h9"/>',act:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',route:'<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h8"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
 home:'<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .7 3.2 2.4 3.5 5.2"/>',
 pipe:'<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="4" height="7" rx="1.5"/>',
 cart:'<path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 8H6.2"/><circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/>',
 cash:'<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>',
 cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 check:'<path d="M4 12.5 9 17.5 20 6.5"/>',
 chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
 cog:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>'};
function ic(n){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+ICON[n]+'</svg>'}

var L={
 seg:{starter:'مبتدئ',freelancer:'فريلانسر',small:'مشروع صغير',medium:'شركة متوسطة',classA:'Class A',other:'تاني'},
 stage:{lead:'ليد',contacted:'اتواصلنا',diagnosis:'تشخيص',proposal:'عرض',negotiation:'تفاوض',client:'عميل',lost:'ما مهتم'},
 dstage:{new:'جديد',contacted:'اتواصلنا',diagnosis:'تشخيص',proposal:'عرض اتبعت',negotiation:'تفاوض',won:'اتقفلت ✓',lost:'ضاعت'},
 ostatus:{pending_receipt:'منتظر الإيصال',pending_confirm:'منتظر التأكيد',confirmed:'اتأكد الدفع',delivered:'اتسلّم',cancelled:'اتلغى',refunded:'اترجّع'},
 temp:{cold:'بارد',warm:'دافي',hot:'حار 🔥'},
 src:{website:'الموقع',diagnosis:'التشخيص',whatsapp:'واتساب',referral:'ترشيح',outreach:'تواصل مباشر',workshop:'ورشة',import:'من الشيت',manual:'يدوي'}};
var OCHIP={pending_receipt:'a',pending_confirm:'a',confirmed:'g',delivered:'b',cancelled:'r',refunded:'r'};
function opts(map,sel,blank){return (blank?'<option value="">'+blank+'</option>':'')+Object.keys(map).map(function(k){return '<option value="'+k+'"'+(k==sel?' selected':'')+'>'+map[k]+'</option>'}).join('')}

/* ───────── data layer: live (Supabase) or demo (in-memory sample) */
var DB=null, USER=null;
/* ───────── device store (founder 27 Dec «قديم وثقيل»): every page used to download all contacts with all sheet columns (1.6 MB)
   plus thousands of visits and history rows. Now this device keeps them and each visit downloads only what changed.
   contacts → by updated_at (hidden rows come too, so they leave the list); site_events and activities → by id (append-only tables).
   Full reload once a day. Wiped on sign-out. If the browser has no IndexedDB the old direct loading is used. */
var ST={contacts:{by:'updated_at'},site_events:{by:'id',keep:['ts',62]},activities:{by:'id',keep:['created_at',90]}},SM={},SP={},SW={};
function idb(mode,fn){return new Promise(function(ok,no){var q=indexedDB.open('mu_store',1);q.onupgradeneeded=function(){q.result.createObjectStore('t')};q.onerror=function(){no(q.error)};
  q.onsuccess=function(){var b=q.result,x=b.transaction('t',mode),r=fn(x.objectStore('t'));x.oncomplete=function(){b.close();ok(r&&r.result)};x.onerror=x.onabort=function(){b.close();no(x.error)}}})}
function stWipe(){SM={};SP={};SW={};try{indexedDB.deleteDatabase('mu_store')}catch(e){}}
function stUse(t,o){if(!ST[t]||!window.indexedDB||o.eq||o.in||o.like||o.lte)return false;var k=ST[t].keep;
  if(!k)return !o.gte;return !!(o.gte&&o.gte[0]==k[0]&&new Date(o.gte[1]).getTime()>=Date.now()-(k[1]-1)*864e5)}
function stDirty(t){if(SM[t])SM[t].chk=0;SW[t]=(SW[t]||0)+1}
function stSync(sb,t){if(SP[t])return SP[t].w==(SW[t]||0)?SP[t].p:SP[t].p.then(function(){return stSync(sb,t)},function(){return stSync(sb,t)});var w0=SW[t]||0,D=ST[t],who=(USER&&USER.id)||'';
  function rows(from){/* all rows after «from», 1000 at a time, by a stable order */
    function pg(i){var q=sb.from(t).select('*');if(D.keep)q=q.gte(D.keep[0],new Date(Date.now()-D.keep[1]*864e5).toISOString());
      if(from!=null)q=D.by=='id'?q.gt('id',from):q.gte(D.by,from);else if(SOFT[t])q=q.is('deleted_at',null);
      q=q.order(D.by,{ascending:true});if(D.by!='id')q=q.order('id',{ascending:true});
      return q.range(i,i+999).then(function(r){if(r.error)throw r.error;return r.data})}
    return pg(0).then(function(a){if(a.length<1000)return a;var out=a;
      function more(i){return Promise.all([pg(i),pg(i+1000),pg(i+2000)]).then(function(R){var end=false;R.forEach(function(x){out=out.concat(x);if(x.length<1000)end=true});return end?out:more(i+3000)})}return more(1000)})}
  var p=(SM[t]?Promise.resolve(SM[t]):idb('readonly',function(s){return s.get(t)}).catch(function(){return null})).then(function(c){
    if(!c||c.who!=who||Date.now()-c.full>864e5)c=null;
    if(c&&Date.now()-(c.chk||0)<(D.by=='id'?15000:20000)){SM[t]=c;return c}
    var from=null;if(c&&c.last!=null)from=D.by=='id'?Math.max(0,c.last-50):new Date(new Date(c.last).getTime()-5000).toISOString();
    return rows(from).then(function(n){var m={},all;(c?c.rows:[]).forEach(function(x){m[x.id]=x});var last=c?c.last:null,ch=!c;
      n.forEach(function(x){if(x.deleted_at){if(m[x.id]){delete m[x.id];ch=true}}else{var y=m[x.id];if(!y||(D.by!='id'&&y[D.by]!=x[D.by]))ch=true;m[x.id]=x}
        if(last==null||(D.by=='id'?x.id>last:new Date(x[D.by])>new Date(last)))last=x[D.by]});
      var cut=D.keep?Date.now()-D.keep[1]*864e5:0;all=Object.keys(m).map(function(k){return m[k]});if(cut)all=all.filter(function(x){return new Date(x[D.keep[0]]).getTime()>=cut});
      var z={who:who,rows:all,last:last,full:c?c.full:Date.now(),chk:w0==(SW[t]||0)?Date.now():0};SM[t]=z;
      if(ch)idb('readwrite',function(s){return s.put(z,t)}).catch(function(){});return z})});
  SP[t]={p:p,w:w0};function off(){if(SP[t]&&SP[t].p==p)delete SP[t]}p.then(off,off);return p}
function stList(sb,t,o){return stSync(sb,t).then(function(z){var a=z.rows,g=o.gte,k=o.order&&o.order[0],up=o.order&&o.order[1]?1:-1;
  if(g){var gt=new Date(g[1]).getTime();a=a.filter(function(x){return new Date(x[g[0]]).getTime()>=gt})}
  a=a.map(function(x){return Object.assign({},x)});
  if(k)a.sort(function(x,y){var p=x[k],q=y[k];if(p==null||q==null)return p==null&&q==null?0:p==null?-up:up;return p<q?-up:p>q?up:0});
  return o.limit&&a.length>o.limit?a.slice(0,o.limit):a})}
/* short read cache: page switches feel instant; any write clears it */
var RC={};function rcClear(){RC={}}
function liveDB(sb){return{mode:'live',
  list:function(t,o){o=o||{};var ck=t+'|'+JSON.stringify(o),hit=RC[ck];if(hit&&!o.fresh&&Date.now()-hit.t<180000)return Promise.resolve(hit.v.slice());
    if(hit&&hit.p&&!o.fresh)return hit.p.then(function(v){return v.slice()});
    var me=this,pr=stUse(t,o)?stList(sb,t,o).catch(function(){return me._list(t,o)}):this._list(t,o);RC[ck]={t:0,p:pr};return pr.then(function(v){RC[ck]={t:Date.now(),v:v};return v.slice()},function(e){delete RC[ck];throw e})},
  /* founder 21 Dec «خفيف شديد»: big lists were fetched 1000 rows at a time one after another; now page 1 first, the rest in parallel (fresh query per page) */
  _list:function(t,o){function mk(){var q=sb.from(t).select(o.select||'*');if(SOFT[t])q=q.is('deleted_at',null);
    (o.eq||[]).forEach(function(e){q=q.eq(e[0],e[1])});if(o.in)q=q.in(o.in[0],o.in[1]);if(o.gte)q=q.gte(o.gte[0],o.gte[1]);if(o.lte)q=q.lte(o.lte[0],o.lte[1]);if(o.like)q=q.like(o.like[0],o.like[1]);
    if(o.order)q=q.order(o.order[0],{ascending:!!o.order[1]});return q}
    var lim=o.limit||1000;
    function page(from){return mk().range(from,Math.min(from+999,lim-1)).then(function(r){if(r.error)throw r.error;return r.data})}
    return page(0).then(function(first){if(first.length<1000||lim<=1000)return first;
      var ps=[],n=0;for(var f=1000;f<lim&&n<5;f+=1000,n++)ps.push(page(f));
      return Promise.all(ps).then(function(rs){var out=first,end=false;rs.forEach(function(d){if(end)return;out=out.concat(d);if(d.length<1000)end=true});
        if(end||out.length>=lim)return out;
        function more(from){if(from>=lim)return Promise.resolve(out);return page(from).then(function(d){out=out.concat(d);return d.length<1000?out:more(from+1000)})}
        return more(1000+ps.length*1000)})})},
  get:function(t,id){return sb.from(t).select('*').eq('id',id).maybeSingle().then(function(r){if(r.error)throw r.error;return r.data})},
  insert:function(t,row){rcClear();return sb.from(t).insert(row).select().single().then(function(r){if(r.error)throw r.error;rcClear();stDirty('contacts');stDirty('activities');kick();return r.data})},
  update:function(t,id,patch){rcClear();return sb.from(t).update(patch).eq('id',id).select().single().then(function(r){if(r.error)throw r.error;rcClear();stDirty('contacts');stDirty('activities');kick();return r.data})},
  rpc:function(n,a){if(!/^(dashboard|app_ping|blog_stats)/.test(n)){rcClear();stDirty('contacts');stDirty('activities')}return sb.rpc(n,a).then(function(r){if(r.error)throw r.error;kick();return r.data})}}}

function demoDB(){
  var K='mu_app_demo_v1',S;
  try{S=JSON.parse(localStorage.getItem(K)||'null')}catch(e){}
  if(!S)S=seed();
  function save(){try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}}
  function tbl(t){return S[t]||(S[t]=[])}
  function log(cid,entity,eid,action,summary){tbl('activities').push({id:Date.now()+Math.random(),contact_id:cid,entity:entity,entity_id:eid,action:action,summary:summary,actor:'demo',created_at:new Date().toISOString()})}
  return{mode:'demo',
    list:function(t,o){o=o||{};var r=tbl(t).filter(function(x){return !(SOFT[t]&&x.deleted_at)});
      (o.eq||[]).forEach(function(e){r=r.filter(function(x){return x[e[0]]==e[1]})});
      if(o.in)r=r.filter(function(x){return o.in[1].indexOf(x[o.in[0]])>-1});if(o.gte)r=r.filter(function(x){return x[o.gte[0]]>=o.gte[1]});if(o.lte)r=r.filter(function(x){return x[o.lte[0]]!=null&&x[o.lte[0]]<=o.lte[1]});if(o.like){var lre=new RegExp('^'+o.like[1].replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/%/g,'.*')+'$');r=r.filter(function(x){return lre.test(String(x[o.like[0]]||''))})}
      if(o.order){var f=o.order[0],a=o.order[1]?1:-1;r=r.slice().sort(function(x,y){return (x[f]>y[f]?1:x[f]<y[f]?-1:0)*a})}
      return Promise.resolve(JSON.parse(JSON.stringify(r.slice(0,o.limit||1000))))},
    get:function(t,id){return Promise.resolve(JSON.parse(JSON.stringify(tbl(t).filter(function(x){return x.id==id})[0]||null)))},
    insert:function(t,row){row=Object.assign({id:uid(),created_at:new Date().toISOString()},row);tbl(t).push(row);
      if(t=='contacts')log(row.id,'contact',row.id,'insert','عميل جديد: '+row.name);
      if(t=='deals')log(row.contact_id,'deal',row.id,'insert','صفقة جديدة: '+row.title);
      if(t=='orders')log(row.contact_id,'order',row.id,'insert','طلب جديد: '+(row.product_name||''));
      if(t=='payments')log(row.contact_id,'payment',row.id,'confirmed','دفعة مؤكدة: $'+row.amount_usd);
      save();return Promise.resolve(row)},
    update:function(t,id,patch){var x=tbl(t).filter(function(r){return r.id==id})[0];if(!x)return Promise.reject(new Error('not found'));
      if(t=='contacts'&&patch.stage&&patch.stage!=x.stage)log(x.id,'contact',x.id,'stage','المرحلة: '+x.stage+' ← '+patch.stage);
      if(t=='deals'&&patch.stage&&patch.stage!=x.stage)log(x.contact_id,'deal',x.id,'update','الصفقة '+x.title+': '+x.stage+' ← '+patch.stage);
      if(t=='orders'&&patch.status&&patch.status!=x.status)log(x.contact_id,'order',x.id,'update','الطلب '+x.product_name+': '+x.status+' ← '+patch.status);
      Object.assign(x,patch,{updated_at:new Date().toISOString()});save();return Promise.resolve(x)},
    rpc:function(n,a){
      if(n=='dashboard_stats')return Promise.resolve(stats(S));
      if(n=='confirm_order'){var o=tbl('orders').filter(function(r){return r.id==a.p_order})[0];if(['confirmed','delivered'].indexOf(o.status)>-1)return Promise.resolve({ok:true,already:true});
        var usd=a.p_currency=='USD'?a.p_amount:Math.round(a.p_amount*a.p_rate*100)/100;
        this.insert('payments',{order_id:o.id,contact_id:o.contact_id,amount:a.p_amount,currency:a.p_currency,rate_to_usd:a.p_rate,amount_usd:usd,method:a.p_method||o.method,receipt_url:o.receipt_url,paid_on:today(),status:'confirmed',confirmed_by:'demo'});
        this.update('orders',o.id,{status:'confirmed'});tbl('tasks').forEach(function(t){if(t.order_id==o.id)t.done=true});
        var c=tbl('contacts').filter(function(r){return r.id==o.contact_id})[0];if(c&&c.stage!='client')this.update('contacts',c.id,{stage:'client'});
        tbl('registrations').forEach(function(r){if(r.order_id==o.id)r.paid=true});save();return Promise.resolve({ok:true})}
      return Promise.reject(new Error('rpc '+n))},
    reset:function(){localStorage.removeItem(K);S=seed()}}}

function stats(S){var t=today(),m0=t.slice(0,8)+'01',P=S.payments.filter(function(p){return !p.deleted_at&&p.status=='confirmed'});
  function sum(a,f){return a.reduce(function(s,x){return s+Number(x[f]||0)},0)}
  var by=[];for(var i=29;i>=0;i--){var dd=addDays(t,-i);by.push({d:dd,usd:sum(P.filter(function(p){return p.paid_on==dd}),'amount_usd')})}
  var C=S.contacts.filter(function(c){return !c.deleted_at}),O=S.orders.filter(function(o){return !o.deleted_at&&/^pending/.test(o.status)});
  return{cash_month:sum(P.filter(function(p){return p.paid_on>=m0}),'amount_usd'),cash_today:sum(P.filter(function(p){return p.paid_on==t}),'amount_usd'),cash_total:sum(P,'amount_usd'),
    pending_orders:O.length,pending_usd:sum(O,'amount_usd'),leads_7d:C.filter(function(c){return kday(c.created_at)>addDays(t,-7)}).length,contacts:C.length,
    clients:C.filter(function(c){return c.stage=='client'}).length,pipeline_usd:sum(S.deals.filter(function(x){return !x.deleted_at&&['won','lost'].indexOf(x.stage)<0}),'value_usd'),
    followups_due:C.filter(function(c){return c.next_follow_up&&c.next_follow_up<=t&&!c.do_not_contact}).length,
    tasks_due:S.tasks.filter(function(x){return !x.done&&(!x.due||x.due<=t)}).length,outbox_pending:0,by_day:by}}

function seed(){ /* SAMPLE DATA — clearly labelled in the UI, never mirrored anywhere */
  var t=today(),n=function(k){return new Date(Date.now()-k*864e5).toISOString()};
  var c=[['أحمد (تجريبي)','249912000001','starter','website','client','warm'],['سارة (تجريبي)','249912000002','small','diagnosis','proposal','hot'],
    ['شركة النيل للتوزيع (تجريبي)','249912000003','medium','outreach','diagnosis','warm'],['منى (تجريبي)','249912000004','freelancer','workshop','lead','cold'],
    ['مصنع الأمل (تجريبي)','249912000005','classA','referral','negotiation','hot'],['خالد (تجريبي)','249912000006','small','whatsapp','contacted','warm']]
    .map(function(r,i){return{id:uid(),name:r[0],phone:r[1],segment:r[2],source:r[3],stage:r[4],temperature:r[5],owner:i%2?'أحمد':'المؤسس',next_follow_up:i<3?addDays(t,i-1):null,created_at:n(i*3+1),email:i==0?'demo@example.com':null}});
  var P=[{id:'bundle-start',name:'حزمة البداية',kind:'bundle',price_usd:9,active:true},{id:'bundle-growth',name:'حزمة جذب العملاء وزيادة المبيعات',kind:'bundle',price_usd:9,active:true},
    {id:'ws-sales',name:'ورشة أساسيات التسويق والمبيعات',kind:'workshop',price_usd:10,active:true},{id:'ws-ai',name:'ورشة التسويق بالذكاء الاصطناعي',kind:'workshop',price_usd:10,active:true},
    {id:'course',name:'كورس ماكينة جذب العملاء',kind:'course',price_usd:27,active:true},{id:'BDB',name:'Business Direction Blueprint',kind:'service',active:true},
    {id:'CGB',name:'Client Growth Blueprint',kind:'service',active:true},{id:'CAS',name:'Client Acquisition System',kind:'service',active:true},{id:'RCS',name:'Revenue Control System',kind:'service',active:true}];
  var o=[{id:uid(),request_id:'MU-DEMO-1',contact_id:c[0].id,product_id:'bundle-start',product_name:'حزمة البداية',amount_usd:9,amount_sdg:108000,method:'بنكك',region:'sudan',customer_name:c[0].name,customer_phone:c[0].phone,status:'confirmed',source:'website',created_at:n(2)},
    {id:uid(),request_id:'MU-DEMO-2',contact_id:c[3].id,product_id:'course',product_name:'كورس ماكينة جذب العملاء',amount_usd:12,amount_sdg:144000,method:'بنكك',region:'sudan',customer_name:c[3].name,customer_phone:c[3].phone,status:'pending_confirm',receipt_url:'#',source:'website',created_at:n(0.2)},
    {id:uid(),request_id:'MU-DEMO-3',contact_id:c[5].id,product_id:'ws-sales',product_name:'ورشة أساسيات التسويق والمبيعات',amount_usd:10,method:'PayPal',region:'abroad',customer_name:c[5].name,customer_phone:c[5].phone,status:'pending_receipt',source:'website',created_at:n(0.5)}];
  var pay=[{id:uid(),order_id:o[0].id,contact_id:c[0].id,amount:108000,currency:'SDG',rate_to_usd:1/12000,amount_usd:9,method:'بنكك',paid_on:addDays(t,-2),status:'confirmed',confirmed_by:'demo',created_at:n(2)},
    {id:uid(),contact_id:c[4].id,amount:600,currency:'USD',rate_to_usd:1,amount_usd:600,method:'تحويل بنكي',paid_on:addDays(t,-6),status:'confirmed',confirmed_by:'demo',notes:'دفعة أولى',created_at:n(6)}];
  var dl=[{id:uid(),contact_id:c[1].id,title:'CGB – سارة',product_id:'CGB',value_usd:450,stage:'proposal',created_at:n(4)},{id:uid(),contact_id:c[2].id,title:'CAS – النيل للتوزيع',product_id:'CAS',value_usd:1800,stage:'diagnosis',created_at:n(8)},
    {id:uid(),contact_id:c[4].id,title:'RCS – مصنع الأمل',product_id:'RCS',value_usd:2500,stage:'negotiation',created_at:n(12)},{id:uid(),contact_id:c[5].id,title:'BDB – خالد',product_id:'BDB',value_usd:250,stage:'contacted',created_at:n(1)}];
  var w=[['نظام جذب العملاء','2026-12-02T18:00:00Z',0],['المبيعات والإغلاق','2026-12-09T18:00:00Z',10],['التسويق بالذكاء الاصطناعي','2026-12-16T18:00:00Z',10],['خريطة نمو البيزنس','2026-12-23T18:00:00Z',10],['كورس ماكينة جذب العملاء','2026-12-05T16:00:00Z',27]]
    .map(function(r){return{id:uid(),name:r[0],starts_at:r[1],price_usd:r[2],status:'scheduled'}});
  return{contacts:c,products:P,orders:o,payments:pay,deals:dl,workshops:w,
    registrations:[{id:uid(),workshop_id:w[0].id,contact_id:c[3].id,name:c[3].name,phone:c[3].phone,paid:false,created_at:n(1)},{id:uid(),workshop_id:w[4].id,contact_id:c[3].id,order_id:o[1].id,name:c[3].name,phone:c[3].phone,paid:false,created_at:n(.2)}],
    tasks:[{id:uid(),title:'راجع الإيصال وأكّد الدفع: كورس ماكينة جذب العملاء',contact_id:c[3].id,order_id:o[1].id,due:t,done:false,created_at:n(.2)},{id:uid(),title:'اتصل بسارة عن عرض CGB',contact_id:c[1].id,due:addDays(t,-1),done:false,owner:'المؤسس',created_at:n(2)}],
    activities:[],sync_outbox:[]}}

/* ───────── Sheets/Drive mirror: push pending outbox rows to the Apps Script endpoint */
var kicking=false;
function kick(){if(!DB||DB.mode!='live'||!C.mirrorEndpoint||kicking)return;kicking=true;setTimeout(function(){mirror().catch(function(){}).then(function(){kicking=false})},600)}
function tok(){return SB.auth.getSession().then(function(r){return r.data.session&&r.data.session.access_token})}
function mirror(){return DB.list('sync_outbox',{in:['status',['pending','failed']],order:['id',true],limit:25}).then(function(rows){
  if(!rows.length)return 0;return tok().then(function(t){return fetch(C.mirrorEndpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'app_mirror',access_token:t,rows:rows})})})
  .then(function(r){return r.json()}).then(function(j){if(!j||!j.ok)throw new Error(j&&j.error||'mirror failed');
    return Promise.all(rows.map(function(x){return SB.from('sync_outbox').update({status:'sent',sent_at:new Date().toISOString(),tries:x.tries+1}).eq('id',x.id)})).then(function(){return rows.length})})
  .catch(function(e){return Promise.all(rows.map(function(x){return SB.from('sync_outbox').update({status:'failed',tries:x.tries+1,last_error:String(e.message||e).slice(0,200)}).eq('id',x.id)})).then(function(){throw e})})})}
function uploadFile(file,folder){ /* sends a file to Drive through the Apps Script; returns the Drive link */
  return new Promise(function(res,rej){if(!C.mirrorEndpoint)return rej(new Error('رابط الدرايف لسه ما اتوصل'));var r=new FileReader();r.onload=function(){
    tok().then(function(t){return fetch(C.mirrorEndpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'app_file',access_token:t,folder:folder,name:file.name,mime:file.type,data:String(r.result).split(',')[1]})})})
    .then(function(x){return x.json()}).then(function(j){j&&j.ok?res(j.url):rej(new Error(j&&j.error||'upload failed'))}).catch(rej)};r.readAsDataURL(file)})}


/* ───────── sheet columns kept on each contact (contacts.details) */
function dpairs(c){var d=c&&c.details;if(!d)return [];if(Array.isArray(d))return d.filter(function(x){return x&&x[1]!==''&&x[1]!=null});return Object.keys(d).map(function(k){return [k,d[k]]})}
function dget(c,keys){var P=dpairs(c),o=[];keys.forEach(function(k){for(var i=0;i<P.length;i++)if(P[i][0]==k){o.push(String(P[i][1]));break}});return o}
function dsum(c){var k=c.code||'';return dget(c,/^MM-DX/.test(k)?['Score','الاختناق (Constraint)','الدخل الشهري']:/^ACC/.test(k)?['الأولوية','المرحلة','الدولة']:/^WS/.test(k)?['statues']:['الليستة','المشكلة الأساسية','حالة المتابعة']).join(' · ')}
function dval(v){v=String(v);return /^https?:\/\//.test(v)?'<a href="'+esc(v)+'" target="_blank" rel="noopener">فتح ↗</a>':esc(v)}

/* ───────── import the exported Drive CRM file (mindup-crm-data.json) through import_crm() */
function importFile(file,out,btn){busy(btn,true);out.textContent='بنقرأ الملف…';
  file.text().then(function(s){var d=JSON.parse(s),C2=d.contacts||[],A=d.activities||[],D=d.deals||[],i=0,tot=null;
    function call(p){return SB.rpc('import_crm',{p:p}).then(function(r){if(r.error)throw r.error;tot=r.data&&r.data.contacts_total;return r.data})}
    function nextC(){if(i>=C2.length)return Promise.resolve();var b=C2.slice(i,i+150);i+=150;return call({contacts:b}).then(function(){out.textContent='العملاء: '+Math.min(i,C2.length)+' من '+C2.length+'…';return nextC()})}
    var j=0;function nextA(){if(j>=A.length)return Promise.resolve();var b=A.slice(j,j+300);j+=300;return call({activities:b,deals:j<=300?D:[]}).then(function(){out.textContent='السجل: '+Math.min(j,A.length)+' من '+A.length+'…';return nextA()})}
    return nextC().then(nextA).then(function(){rcClear();stDirty('contacts');stDirty('activities');busy(btn,false);out.innerHTML='<b>✓ خلص.</b> في الداشبورد هسي '+(tot==null?'':'<b class="num">'+tot+'</b> ')+'عميل. الملف فيه '+C2.length+' عميل و'+A.length+' سجل و'+D.length+' صفقة. لو شغلتو تاني ما بيتكرر أي حاجة.';toast('الاستيراد خلص ✓')})
  }).catch(function(e){busy(btn,false);var m=(e&&e.message)||String(e);
    out.innerHTML=/import_crm|function|schema cache/i.test(m)?'⚠️ لازم الخطوة 1 الأول (كود الإعداد في Supabase)، وبعدها اختار الملف تاني.':/owner or manager/i.test(m)?'⚠️ الاستيراد للمالك أو المدير بس.':/JSON|Unexpected/i.test(m)?'⚠️ ده ما ملف الـ CRM. اختار mindup-crm-data.json.':'⚠️ '+esc(m)})}

/* ───────── one-time import from the Google Sheets CRM (through the Apps Script; nothing in the sheet changes) */
function importCRM(btn,out){busy(btn,true);out.textContent='بنقرأ الشيت…';
  tok().then(function(t){return fetch(C.mirrorEndpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'app_export',access_token:t})})}).then(function(r){return r.json()}).then(function(j){
    if(!j||!j.ok)throw new Error(j&&j.error||'export failed');
    var sup={};(j.suppression||[]).forEach(function(r){r.forEach(function(v){v=String(v||'').trim();if(/@/.test(v))sup[v.toLowerCase()]=1;else{var p=normPhone(v);if(p&&p.length>=9)sup[p]=1}})});
    function hdr(rows,key){for(var i=0;i<Math.min(rows.length,10);i++)if(rows[i].indexOf(key)>-1)return i;return -1}
    function seg(v){v=String(v||'').toLowerCase();return /class\s*a/.test(v)?'classA':/medium|متوسط/.test(v)?'medium':/small|صغير/.test(v)?'small':/freelanc|فريلانس/.test(v)?'freelancer':null}
    function temp(v){v=String(v||'').toLowerCase();return /hot|حار/.test(v)?'hot':/warm|دافي/.test(v)?'warm':/cold|بارد/.test(v)?'cold':null}
    function date(v){return /^\d{4}-\d{2}-\d{2}$/.test(String(v||'').trim())?String(v).trim():null}
    var rows=[],L1=j.leads||[],h=hdr(L1,'Client ID');
    if(h>-1){var H=L1[h],ix=function(n){return H.indexOf(n)};L1.slice(h+1).forEach(function(r){var code=String(r[ix('Client ID')]||'').trim(),name=String(r[ix('الاسم')]||'').trim();if(!code||!name)return;var ph=normPhone(r[ix('الرقم')]);
      rows.push({code:code,name:name.slice(0,120),phone:ph,segment:seg(r[ix('Segment')]),temperature:temp(r[ix('Temperature')]),owner:r[ix('Owner')]||null,next_follow_up:date(r[ix('المتابعة الجاية')]),source:'import',
        stage:/مهتم|interested/i.test(r[ix('حالة المتابعة')]||'')?'contacted':'lead',do_not_contact:!!(ph&&sup[ph]),notes:[r[ix('المشكلة الأساسية')],r[ix('رده / ملاحظات')],r[ix('مصدر الـ Lead')]&&('المصدر: '+r[ix('مصدر الـ Lead')])].filter(Boolean).join(' · ').slice(0,1000)||null})})}
    var B=j.b2b||[],hb=hdr(B,'الشركة');
    if(hb>-1){var HB=B[hb],ib=function(n){return HB.indexOf(n)};B.slice(hb+1).forEach(function(r){var code=String(r[ib('ID')]||'').trim(),co=String(r[ib('الشركة')]||'').trim();if(!code||!co)return;var ph=normPhone(r[ib('الهاتف')]),em=String(r[ib('البريد')]||'').trim().toLowerCase()||null;
      if(em&&!/^[^\s@]+@[^\s@]+$/.test(em))em=null;var st=String(r[ib('المرحلة')]||'');
      rows.push({code:code,name:co.slice(0,120),company:co.slice(0,120),phone:ph,email:em,segment:/^A$/.test(r[ib('الأولوية')])?'classA':'medium',sector:[r[ib('القطاع')],r[ib('القطاع الفرعي')]].filter(Boolean).join(' / ')||null,owner:r[ib('مسؤول الحساب')]||null,source:'outreach',
        stage:/مهتم|اجتماع|meeting/i.test(st)?'diagnosis':/تواصل/.test(st)?'contacted':/رفض|no/i.test(st)?'lost':'lead',do_not_contact:!!((ph&&sup[ph])||(em&&sup[em])),notes:(r[ib('الخطوة الجاية')]||'').slice(0,1000)||null})})}
    var seen={};rows=rows.filter(function(r){if(seen[r.code])return false;seen[r.code]=1;return true});
    out.textContent='لقينا '+rows.length+' صف. بنحفظ…';var done=0;
    function batch(i){rcClear();stDirty('contacts');if(i>=rows.length)return Promise.resolve();return SB.from('contacts').upsert(rows.slice(i,i+200),{onConflict:'code',ignoreDuplicates:true}).then(function(r){if(r.error)throw r.error;done=Math.min(rows.length,i+200);out.textContent='اتحفظ '+done+' من '+rows.length+'…';return batch(i+200)})}
    return batch(0).then(function(){out.textContent='✓ الاستيراد خلص: '+rows.length+' (الموجودين من قبل ما اتكرروا). الممنوعين من التواصل اتعلّموا.';busy(btn,false)})})
  .catch(function(e){busy(btn,false);out.textContent='ما نجح: '+(e.message||e)})}


/* ───────── diagnosis requests (from the site form + the Drive sheet) */
function dg(c,k){var v=dget(c,[k])[0];if(v==null)v=dget(c,['تشخيص · '+k])[0];return v==null?'':v}
function isDx(c){return /^MM-DX/.test(c.code||'')||c.source=='diagnosis'||!!dg(c,'Score')}
function pDiagnosis(m){return DB.list('contacts',{order:['created_at',false],limit:5000}).then(function(all){
  var X=all.filter(isDx).map(function(c){var dt=dg(c,'التاريخ')||kday(c.created_at),sc=parseInt(dg(c,'Score'),10),rep=dg(c,'حالة التقرير'),h=dt?Math.max(0,Math.round((Date.now()-new Date(dt.length==10?dt+'T09:00:00+02:00':dt))/36e5)):0;
    return {c:c,dt:dt,sc:isNaN(sc)?null:sc,rep:rep,link:dg(c,'رابط التقرير'),h:h,late:!rep&&h>12,con:dg(c,'الاختناق (Constraint)'),inc:dg(c,'الدخل الشهري'),biz:dg(c,'البزنس'),seg:dg(c,'الشريحة')}}).sort(function(a,b){return (b.dt||'').localeCompare(a.dt||'')});
  var f='all';
  m.innerHTML=head('التشخيص','كل طلبات التشخيص المجاني: الـ Score، الاختناق، وحالة التقرير. التقرير لازم يطلع خلال 12 ساعة.')+
    '<div class="ctabs" id="dt"></div><div id="dbulk" style="margin:0 0 10px"></div><div class="card scroll"><table class="tbl"><thead><tr><th>العميل</th><th>Score</th><th class="hide-m">الاختناق</th><th class="hide-m">الدخل</th><th>التقرير</th><th></th></tr></thead><tbody id="dtb"></tbody></table></div>';
  var F={all:['الكل',function(){return true}],hot:['Hot (61+)',function(x){return x.sc>=61}],late:['متأخر التقرير',function(x){return x.late}],wait:['ما اتبعت تقرير',function(x){return !x.rep}],sent:['التقرير اتبعت',function(x){return /اتبعت|✅/.test(x.rep)}]};
  function draw(){$('#dt').innerHTML=Object.keys(F).map(function(k){return '<button class="ctab'+(k==f?' on':'')+'" data-k="'+k+'">'+F[k][0]+' <b>'+X.filter(F[k][1]).length+'</b></button>'}).join('');
    $$('#dt .ctab').forEach(function(b){b.onclick=function(){f=b.dataset.k;draw()}});
    $('#dtb').innerHTML=X.filter(F[f][1]).map(function(x){var c=x.c;return '<tr class="click" data-id="'+c.id+'"><td><b>'+esc(c.name)+'</b><div class="dim" style="font-size:12px">'+esc([x.biz,x.seg,x.dt?fdate(x.dt):''].filter(Boolean).join(' · '))+'</div></td>'+
      '<td><span class="chip '+(x.sc>=61?'g':x.sc>=45?'a':'')+' num">'+(x.sc==null?'—':x.sc)+'</span></td><td class="hide-m" style="font-size:13px">'+esc(x.con||'—')+'</td><td class="hide-m dim num" style="font-size:12px">'+esc(x.inc||'—')+'</td>'+
      '<td style="font-size:12px">'+(x.rep?esc(x.rep.slice(0,40)):x.late?'<span class="chip r">متأخر '+(x.h>48?Math.round(x.h/24)+' يوم':x.h+' ساعة')+'</span>':'<span class="chip a">باقي '+Math.max(0,12-x.h)+' ساعة</span>')+(x.link?' <a href="'+esc(x.link)+'" target="_blank" rel="noopener" onclick="event.stopPropagation()">التقرير ↗</a>':'')+'</td>'+
      '<td style="white-space:nowrap">'+(c.phone&&!c.do_not_contact?'<a class="btn sm wa" target="_blank" rel="noopener" href="'+wa(c.phone,cMail(c,x.con).wa)+'" onclick="event.stopPropagation()">واتساب</a>':'')+(c.email&&!c.do_not_contact?' <button class="btn sm" data-dm="'+c.id+'">✉️</button>':'')+'</td></tr>'}).join('')||'<tr><td colspan="6" class="empty">ما في طلبات هنا</td></tr>';
    $$('#dtb tr.click').forEach(function(tr){tr.onclick=function(){location.hash='#/contact/'+tr.dataset.id}});
    var LS=X.filter(F[f][1]).filter(function(x){return x.c.email&&!x.c.do_not_contact});
    $('#dbulk').innerHTML=LS.length?'<button class="btn sm pri" id="dbm">✉️ إيميل للكل بكليك ('+LS.length+')</button> <span class="dim" style="font-size:12px">كل واحد بيتجمّع مع الناس اللي عندهم نفس الاختناق، وكل مجموعة ليها رسالتها.</span>':'';
    if($('#dbm'))$('#dbm').onclick=function(){vBulk(LS.map(function(x){return cMail(x.c,x.con)}),'إيميل لـ«'+F[f][0]+'» في التشخيص')};bulkLeft($('#dbm'),LS.map(function(x){return {id:x.c.id,email:x.c.email}}));
    $$('#dtb [data-dm]').forEach(function(b){b.onclick=function(e){e.stopPropagation();var x=X.filter(function(y){return y.c.id==b.dataset.dm})[0];if(x)mAct(cMail(x.c,x.con),'em')}})}
  draw()})}

/* ───────── activity log: who did what, when */
function pActivity(m){return Promise.all([DB.list('activities',{order:['created_at',false],limit:400}),DB.list('contacts',{select:'id,name'})]).then(function(r){
  var cn={};r[1].forEach(function(c){cn[c.id]=c.name});var A=r[0],f='';
  var AL={insert:'إضافة',update:'تعديل',stage:'مرحلة',confirmed:'تأكيد',note:'ملاحظة',call:'مكالمة',whatsapp:'واتساب',email:'إيميل',meeting:'اجتماع',visit:'زيارة'};
  m.innerHTML=head('سجل النشاط','كل حاجة اتعملت في النظام: منو عملها ومتين. آخر 400.','<button class="btn pri" id="aadd">+ إضافة</button>')+'<div class="filters"><select class="in" id="af"><option value="">كل الأنواع</option>'+opts(AL)+'</select><input class="in" id="aq" placeholder="ابحث بالاسم أو النص"></div><div class="card"><div class="list" id="al"></div></div>';
  function draw(){var q=$('#aq').value.trim().toLowerCase();f=$('#af').value;
    $('#al').innerHTML=A.filter(function(a){return (!f||a.action==f)&&(!q||((cn[a.contact_id]||'')+' '+(a.summary||'')+' '+(a.actor||'')).toLowerCase().indexOf(q)>-1)}).slice(0,400).map(function(a){
      return '<div class="row"><div class="grow"><div class="t">'+(a.contact_id?'<a href="#/contact/'+a.contact_id+'">'+esc(cn[a.contact_id]||'عميل')+'</a> · ':'')+esc((a.summary||'').slice(0,220))+'</div><div class="sub">'+esc(a.actor||'')+' · '+ftime(a.created_at)+'</div></div><span class="chip">'+esc(AL[a.action]||a.action)+'</span></div>'}).join('')||'<div class="empty">لسه ما في نشاط</div>'}
  $('#af').onchange=draw;$('#aq').oninput=draw;draw();
  $('#aadd').onclick=function(){addActivity(r[1])}})}
function addActivity(CS){var K={note:['📝 ','ملاحظة'],call:['📞 ','مكالمة'],whatsapp:['💬 ','واتساب'],email:['✉️ ','إيميل'],meeting:['🤝 ','اجتماع'],visit:['🚶 ','زيارة / دخل علينا']},byN={};CS.forEach(function(c){byN[(c.name||'').trim()]=c});
  modal('إضافة للسجل','<form class="form" id="axf"><label class="fld">العميل *<input class="in" name="who" list="axl" required placeholder="اكتب الاسم: لو موجود بيطلع، لو جديد بيتضاف" autocomplete="off"></label><datalist id="axl">'+CS.slice(0,3000).map(function(c){return '<option value="'+esc(c.name)+'">'}).join('')+'</datalist>'+
    '<div id="axn" style="display:none"><p class="dim" style="font-size:12px;margin-bottom:6px">عميل جديد، بيتضاف لقائمة العملاء:</p><label class="fld">الرقم<input class="in num" name="phone" inputmode="tel"></label><label class="fld">الإيميل<input class="in" name="email" type="email"></label><label class="fld">الشريحة<select class="in" name="segment">'+opts(L.seg,'','—')+'</select></label></div>'+
    '<label class="fld">النوع<select class="in" name="kind">'+Object.keys(K).map(function(k){return '<option value="'+k+'">'+K[k][1]+'</option>'}).join('')+'</select></label><label class="fld">التفاصيل *<textarea class="in" name="text" rows="3" required placeholder="حصل شنو؟"></textarea></label><button class="btn pri" id="axs">حفظ</button></form>',function(mm,close){
    var w=$('[name=who]',mm);w.oninput=function(){$('#axn',mm).style.display=w.value.trim()&&!byN[w.value.trim()]?'':'none'};
    $('#axf',mm).onsubmit=function(e){e.preventDefault();var x=formData(e.target),b=$('#axs',mm),c=byN[(x.who||'').trim()];busy(b,true);
      (c?Promise.resolve(c):DB.insert('contacts',{name:x.who.slice(0,120),phone:normPhone(x.phone),email:x.email?x.email.toLowerCase():null,segment:x.segment,source:'manual',stage:'lead'}))
      .then(function(c2){return DB.insert('activities',{contact_id:c2.id,entity:'contact',entity_id:c2.id,action:x.kind,summary:K[x.kind][0]+x.text,actor:USER&&USER.email||'demo'})})
      .then(function(){close();toast('اتحفظ في السجل ✓');route()},function(er){busy(b,false);fail(er)})}})}

/* ───────── close probability: every open customer scored from CRM data + site behavior, ranked daily, with the next offer and a ready message.
   Nothing is sent from here: WhatsApp / email open ready and the founder presses Send. Do-not-contact is excluded; anyone emailed in the last 48h or in the follow-up engine gets WhatsApp, not email. */
var DVAL={starter:9,freelancer:27,small:250,medium:1800,classA:2500,other:27};
var SBASE={lead:6,contacted:12,diagnosis:30,proposal:45,negotiation:60,client:40};
function cEntry(c){var d=dg(c,'تاريخ الدخول')||dg(c,'التاريخ')||String(c.created_at||'').slice(0,10);return /^\d{4}-\d{2}-\d{2}/.test(d)?d.slice(0,10):''}
function cAge(d){if(!d)return '';var n=Math.round((Date.now()-new Date(d))/864e5);return n<1?'النهارده':n<31?'من '+n+' يوم':n<365?'من '+Math.round(n/30)+' شهر':'من '+(Math.round(n/36.5)/10)+' سنة'}
function cInfo(c,s,X){var R=[],en=cEntry(c),la=(X&&X.act[c.id]||{}).last||dg(c,'آخر تواصل');
  R.push(['دخل عندنا',en?fdate(en)+' ('+cAge(en)+')':'ما معروف']);
  R.push(['جا من',(L.src[c.source]||c.source||'')+(dg(c,'مصدر الـ Lead')?' · '+dg(c,'مصدر الـ Lead'):'')]);
  R.push(['آخر تواصل',la?fdate(String(la).slice(0,10))+' ('+cAge(String(la).slice(0,10))+')':'ما في تواصل مسجّل']);
  [['حالة المتابعة','حالة المتابعة'],['القطاع','القطاع'],['البزنس','البزنس'],['الدخل الشهري','الدخل الشهري'],['Score التشخيص','Score'],['الاختناق','الاختناق (Constraint)'],['الإلحاح','الإلحاح 1-10'],['يبدأ متين','يبدأ متين'],['الاستعداد للاستثمار','الاستعداد للاستثمار'],['المشكلة','المشكلة الأساسية'],['بكلماتو','الوصف بكلماته'],['ردّو / ملاحظات','رده / ملاحظات']].forEach(function(k){var v=dg(c,k[1]);if(v&&!/لسه ما معروف/.test(v))R.push([k[0],v])});
  return R.filter(function(r){return r[1]})}
function cScore(c,X){var p=SBASE[c.stage]||6,why=[],o=X.ord[c.id],a=X.act[c.id]||{},v=X.vis[c.id],dx=parseInt(dg(c,'Score'),10);
  why.push('المرحلة: '+(L.stage[c.stage]||c.stage||'ليد'));
  if(c.temperature=='hot'){p+=15;why.push('مصنّف حار 🔥')}else if(c.temperature=='warm'){p+=7;why.push('مصنّف دافي')}
  if(!isNaN(dx)){if(dx>=61){p+=10;why.push('Score التشخيص '+dx)}else if(dx>=45){p+=5;why.push('Score التشخيص '+dx)}}
  if(o){p+=25;why.push('عندو طلب ما اكتمل: '+(o.product_name||''))}
  if(X.paid[c.id]&&c.stage!='client'){p+=10;why.push('دفع قبل كده')}
  if(a.last){var d=(Date.now()-new Date(a.last))/864e5;if(d<=7){p+=8;why.push('في تواصل آخر 7 أيام')}else if(d>30){p-=8;why.push('ما في تواصل من '+Math.round(d)+' يوم')}}
  else if((Date.now()-new Date(c.created_at))/864e5>30){p-=5}
  var en=cEntry(c);if(en&&(Date.now()-new Date(en))/864e5>180){p-=5;why.push('داتا قديمة: دخل '+fdate(en))}else if(!a.last)why.push('ما في تواصل مسجّل معاهو')
  if(v){if(v.temp=='hot'){p+=15;why.push('سلوكو في الموقع حار ('+v.score+')')}else if(v.temp=='warm'){p+=7;why.push('زار الموقع ('+v.score+')')}}
  if(c.next_follow_up&&c.next_follow_up<today())why.push('متابعتو متأخرة من '+fdate(c.next_follow_up));
  /* founder 3 Dec 11:59 Sudan: strict. Being in the CRM, a visit or one click is NOT an opportunity. Hot needs a hard buying signal; warm needs at least one real signal. */
  var wk=7*864e5,vr=v&&(Date.now()-new Date(v.last))<wk,dl0=X.deal[c.id],nego=c.stage=='negotiation'||c.stage=='proposal'||(dl0&&/proposal|negotiation/.test(dl0.stage||'')),
    rdy=!isNaN(dx)&&dx>=75&&(parseInt(dg(c,'الإلحاح 1-10'),10)||0)>=8&&/فور|الأسبوع|الشهر ده/.test(dg(c,'يبدأ متين')||'')&&/نعتمد|أيوه|جاهز|نعم/.test(dg(c,'الاستعداد للاستثمار')||''),
    hard=!!o||nego||(vr&&v.pay>0),soft=(vr&&v.wa>0)+(vr&&v.sessions>=2&&v.offer&&v.deep)+(rdy?1:0)+(X.paid[c.id]?1:0);
  if(rdy)why.push('جاهز يبدأ: Score '+dx+' + إلحاح عالي + بيبدأ قريب + مستعد يستثمر');
  if(vr&&v.pay)why.push('ضغط الدفع آخر 7 أيام');
  if(!hard&&!soft){p=Math.min(p,15)}else if(!hard&&soft<2){p=Math.min(p,40)}else if(!hard){p=Math.min(p,55)}
  if(!hard&&a.last&&(Date.now()-new Date(a.last))/864e5>30)p=Math.min(p,15);
  p=Math.max(3,Math.min(95,Math.round(p)));
  var dl=X.deal[c.id],val=dl&&+dl.value_usd||(o&&+o.amount_usd)||DVAL[c.segment]||27;
  return{p:p,why:why,val:val,ev:Math.round(p*val)/100,o:o,dl:dl,v:v,con:dg(c,'الاختناق (Constraint)'),em48:a.email48,fu:isDx(c)}}
/* the next offer, from the 4 active offers + the site products (never a price in the first message) */
function cOffer(c,s){if(s.o)return{t:'يكمّل طلبو: '+(s.o.product_name||''),k:'order'};
  if(s.dl&&s.dl.product_id)return{t:'صفقة '+s.dl.product_id+' ('+(L.dstage[s.dl.stage]||s.dl.stage)+')',k:'deal'};
  if(c.segment=='classA')return{t:'RCS: نظام التحكم في الإيرادات (اجتماع)',k:'meet'};
  if(c.segment=='medium')return{t:'CAS: نظام جذب العملاء (اجتماع)',k:'meet'};
  if(c.segment=='small')return s.p>=45?{t:'CGB: خطة نمو العملاء',k:'call'}:{t:'BDB: خريطة اتجاه البيزنس',k:'call'};
  return s.p>=30?{t:'حزمة 9$ أو الكورس',k:'small'}:{t:'الكتيب المجاني + ورشة الأربعاء',k:'free'}}
/* WhatsApp scripts per segment (founder 30 Nov): the founder sees an editable script before sending. Signed by Ahmed since 25 Dec,
   soft Sudanese voice, ONE link, no price. Templates can be edited and saved per script on this device (localStorage mu_ct_<key>) with {الاسم} {الرابط} {الاختناق}. */
/* founder 2 Dec 23:30: rewritten Hormozi-style. Every message = them first (their problem in one line) -> the outcome they want, fast and easy -> ONE real proof -> ONE easy yes/no reply. Short, human, from Ahmed (25 Dec, was Ethar), no prices, no fake urgency. */
var CT={
 order:{n:'يكمّل طلبو',t:'{التحية}\nمعاك أحمد حسن من Mind Up.\n\nطلبك معانا لسه مفتوح، وقلت أطمّن عليك بنفسي.\nأغلب الناس بيقيفوا في حاجة صغيرة: التحويل علّق، أو سؤال ما لقى إجابة. وده عادي جداً.\n\nلو في حاجة وقّفتك، رد عليّ بكلمة وبحلّها معاك هسه. ولو جاهز تكمّل، ده الرابط:\n{الرابط}\n\nأحمد حسن'},
 nego:{n:'سؤال قبل القرار',t:'{التحية}\nمعاك أحمد حسن من Mind Up.\n\n{الفهم}\n\nعارف إنو قرار زي ده محتاج تفكير، وده طبيعي.\nسؤال واحد بس: لو حاجة وحدة اتحلّت، بتبدأ الأسبوع ده؟ شنو هي الحاجة دي؟\n\nرد بسطر. ولو حسّينا إنو الموضوع ما مناسب ليك هسه، بنقول ليك بصراحة.\n\nأحمد حسن'},
 call:{n:'متوسط/Class A: جلسة مع المؤسس',t:'{التحية}\nمعاكم أحمد حسن من Mind Up.\n\n{الفهم}\n\nشركات كتيرة بتحاول تحل النقطة دي بزيادة الإعلانات، والمشكلة بتكبر معاها. مصنع ديبلي كان في وضع قريب، ولما رتّبنا النظام جاب أكتر من 90 عميل محتمل في 14 يوم.\n\nنقترح جلسة 20 دقيقة {المسؤول}: بتطلعوا منها بالخطوة الأولى لنقطتكم إنتو، ومن غير أي التزام بعدها.\n\n{المواعيد}ياتو وقت يناسبكم؟ ولو حابين تشوفوا طريقتنا قبلها:\n{الرابط}\n\nأحمد حسن · Mind Up'},
 small:{n:'صغير: جلسة',t:'{التحية}\nمعاك أحمد حسن من Mind Up.\n\n{الفهم}\n\nالخبر الكويس إنو دي من النقاط البتتصلّح بسرعة لو بديت صاح.\nفي جلسة وحدة {المسؤول}، بنطلع ليك خطة لمشروعك إنت: الخطوات الأولى تبدأ بيها الأسبوع ده، بدل التجريب والصرف على الفاضي.\n\n{المواعيد}تحب نحجز ليك؟ رد بـ«أيوه» وبرتّبها معاك، أو شوف التفاصيل هنا:\n{الرابط}\n\nأحمد حسن'},
 bundle:{n:'الحزمة (ميزانية محدودة)',t:'{التحية}\nمعاك أحمد حسن من Mind Up.\n\n{الفهم}\n\nجمعنا الكتيبات اللي بتعالج النقطة دي بالظبط في حزمة وحدة، مكتوبة للسوق السوداني. كل كتيب بيتقرا في قعدة، وفيهو تمرين تطبّقو نفس اليوم.\nوزول حضر معانا طبّق معلومة وحدة بس نفس اليوم، وجابت ليهو أول عمولة.\n\nدي الحزمة وكل الكتيبات الجواها:\n{الرابط}\n\nلو عندك سؤال قبل ما تقرر، رد عليّ هنا.\n\nأحمد حسن'},
 free:{n:'الكتيب المجاني',t:'{التحية}\nمعاك أحمد حسن من Mind Up.\n\n{الفهم}\n\nجهّزت ليك هدية صغيرة: دليل مجاني بيتقرا في 10 دقايق، فيهو أول خطوات للنقطة دي بالظبط:\n{الرابط}\n\nاقراهو وقول لي: ياتو خطوة حتبدأ بيها؟\n\nأحمد حسن'},
 pack:{n:'ما عندو داتا: الحزمة + الأكاديمية',t:'{التحية}\nمعاك أحمد حسن من Mind Up.\n\n{الفهم}\n\n{الحزمة}\n\nدي الأكاديمية كلها، تقدر تشوف جوّه كل حزمة وصفحات منها قبل ما تقرر:\n{الرابط}\n\nما متأكد ياتا تناسبك؟ قول لي في سطر شغلك شنو، وبقول ليك بصراحة تبدأ بياتا.\n\nأحمد حسن'},
 nizam:{n:'🔥 ورشة نظام: تبدأ الأحد 13 ديسمبر',t:'{التحية}\nمعاك أحمد حسن من Mind Up.\n\nفي ورشة أمس المجانية شفنا إنو العميل = انتباه × ثقة × عرض واضح × متابعة. وإنو صفر واحد بيصفّر الباقي.\n\nالورشة الجاية بتصلّح الصفر ده معاك: ورشة «نظام جذب العملاء والإيراد»، 3 ليالي × ساعتين، تبدأ الأحد 13 ديسمبر 8 بالليل (السودان): التسويق، والمبيعات، والتشغيل.\n\nسعرها $26، وبخصم 75% بقت $6.5 بس لحدي الأحد 8 بالليل (كود NIZAM75):\nhttps://mindupagency249-rgb.github.io/mind-up/site/workshop/nizam/?src=dash-nizam\n\nعندك سؤال قبل ما تحجز؟ رد عليّ هنا.\n\nأحمد حسن'},
 late:{n:'متأخر: نطمّن ونرجع',t:'{التحية}\nمعاك أحمد حسن من Mind Up.\n\nاتكلمنا قبل كده عن مشروعك، وحبيت أطمّن عليك.\nلسه الموضوع ده مهم ليك؟\n\nرد بـ«أيوه» وبرتّب معاك الخطوة الجاية، أو «بعدين» وبرجع ليك في وقت تاني. الاتنين تمام.\n\nأحمد حسن'},
 fu:{n:'رسالة الرحلة (قصة حسب وضعو)',fu:1,t:''},
 tool:{n:'حاسبة لمشكلتو (مجانية)',t:'{التحية}\nمعاك أحمد حسن من Mind Up.\n\n{الفهم}\n\nقبل أي حل، في رقم واحد لو عرفتو بتشوف الصورة كلها.\nالحاسبة المجانية دي بتاخد دقيقتين، وبتوريك وين القروش بتضيع بالظبط:\n{الرابط}\n\nرسّل لي الرقم الطلع ليك، وبقول ليك الخطوة الجاية.\n\nأحمد حسن'},
 nurture:{n:'دافي: سؤال خفيف (رحلة المتابعة)',t:'{التحية}\nمعاك أحمد حسن من Mind Up.\n\n{الفهم}\n\nسؤال سريع: الموضوع ده لسه هو الواقف قدامك، ولا ظهرت حاجة أهم؟\nرد بسطر، وبرسل ليك الحاجة البتفيدك فيها بالظبط.\n\nأحمد حسن'}};
/* greeting: companies formal, everyone else warm and short (no «أستاذ/ة» slash) */
function cHi(c){var co=c.segment=='medium'||c.segment=='classA',nm=String(c.name||'').trim(),org=String(c.company||'').trim();
  if(co){var person=nm&&nm!=org&&!/مصنع|شركة|مجموعة|مؤسسة|بنك|كلية|جامعة|مدرسة|مستشفى|وكالة|متجر|مطعم|\(|company|group|ltd|co\./i.test(nm);return 'السلام عليكم'+(person?' أستاذ '+nm.split(/\s+/).slice(0,2).join(' '):org||nm?' فريق '+(org||nm):'')+' 🌷'}
  nm=nm.split(/\s+/)[0];return 'سلام'+(nm?' '+nm:'')+' 🌷'}
/* the intro that shows we understood them, from their own data (diagnosis constraint, business, problem they told us) */
var CKEY=[['leads',/جلب|ليد|عملاء جدد|leads/i],['conversion',/تحويل|مبيع|بيع|إغلاق|اغلاق|conversion/i],['retention',/رجوع|احتفاظ|تكرار|retention/i],['offer',/تسعير|سعر|عرض|offer/i],['start',/بداية|أول عملاء|اول عملاء|إثبات|start/i],['delivery',/تشغيل|أنظمة|انظمة|تسليم|delivery|ops/i],['profit',/ربح|أرباح|هامش|profit/i],['data',/بيانات|قياس|أرقام|data/i],['brand',/براند|ثقة|brand/i]];
function cOwner(c,s){
  return cFounder(c,s)?'مع أستاذ محمد مبارك، مؤسس Mind Up':'معاي أنا شخصياً'}
var SLOTS=['09:30','10:00','14:30','16:30'],CBUSY=[];
function cBusyLoad(){var since=new Date(Date.now()-60*864e5).toISOString(),B=[];
  var A=((window.MU||{}).academy||{});[].concat(A.workshops||[],A.courses||[]).forEach(function(w){[w.date].concat(w.sessions||[]).forEach(function(d){if(d)B.push([new Date(d).getTime()-3*36e5,new Date(d).getTime()+4*36e5])})});
  return Promise.all([DB.list('workshops',{order:['starts_at',true]}).catch(function(){return []}),
    DB.list('activities',{eq:[['action','meeting']],gte:['created_at',since],select:'summary,contact_id,created_at',limit:2000}).catch(function(){return []})]).then(function(r){
    r[0].forEach(function(w){if(w.status=='cancelled')return;var t=new Date(w.starts_at).getTime();B.push([t-3*36e5,t+4*36e5])});
    r[1].forEach(function(a){var m=/\[slot:([^\]]+)\]/.exec(a.summary||'');if(m){var t=new Date(m[1]).getTime();B.push([t-30*6e4,t+60*6e4])}});
    CBUSY=B;return B})}
function cSlotFree(t){for(var i=0;i<CBUSY.length;i++)if(t>=CBUSY[i][0]&&t<CBUSY[i][1])return false;return true}
function cSlots(n,perDay){var out=[],now=Date.now(),d0=new Date(today()+'T00:00:00+02:00').getTime();
  for(var day=0;day<10&&out.length<n;day++){var base=d0+day*864e5,dow=new Date(base+12*36e5).getUTCDay(),k=0;if(dow==5)continue;
    (perDay?['09:30','14:30','10:00','16:30']:SLOTS).forEach(function(h){var t=base+(+h.slice(0,2))*36e5+(+h.slice(3))*6e4;if(out.length<n&&(!perDay||k<perDay)&&t>now+3*36e5&&cSlotFree(t)){out.push(t);k++}})}
  return out.sort(function(a,b){return a-b})}
function cSlotLabel(t){var x=new Date(t),day=x.toLocaleDateString('ar-EG-u-nu-latn',{timeZone:TZ,weekday:'long',day:'numeric',month:'long'}),
  hm=x.toLocaleTimeString('en-GB',{timeZone:TZ,hour:'2-digit',minute:'2-digit'}),H=+hm.slice(0,2),h12=(H>12?H-12:H)+':'+hm.slice(3);
  return day+'، الساعة '+h12+(H<12?' الصباح':H<16?' الضهر':' العصر')}
function cSlotsText(c,s){if(!cFounder(c,s))return '';var L=cSlots(4,2);if(!L.length)return '';
  return 'المواعيد المتاحة مع أستاذ محمد (بتوقيت السودان):\n'+L.map(function(t){return '• '+cSlotLabel(t)}).join('\n')+'\n'}
/* founder 3 Dec 06:20Z: the founder only takes medium / Class A, or a small business with monthly income over $2,000 AND score 80+ (very hot) */
function cIncome(c){var t=String(dg(c||{},'الدخل الشهري')||''),n=(t.replace(/,/g,'').match(/\d+(\.\d+)?/g)||[]).map(Number);if(!n.length)return 0;var lo=Math.min.apply(null,n);return /أقل|less|under/i.test(t)?lo-1:lo}
function cFounder(c,s){var dx=parseInt(dg(c,'Score'),10)||0;return (c.segment=='medium'||c.segment=='classA')||(c.segment=='small'&&cIncome(c)>=2000&&Math.max(dx,(s&&s.v&&s.v.score)||0)>=80)}
/* رحلة المتابعة (WhatsApp from Ahmed since 25 Dec, founder 30 Nov): warm leads get value first, then the offer, then a last message. Tracked with [FU:n] tags in activities. */
/* founder 30 Nov 19:25Z: the journey depends on the client: segment (company / small / freelancer) x state (hot / warm / cold) x diagnosis (yes / no). Track picked at enrollment, tagged [FU:0:track]. */
var FUD=[0,3,7,14,30],FUDT={hot:[0,1,3,5,7],warm:[0,3,7,14,30],cold:[0,4,10,20,35]},FUTN={hot:'حار',warm:'دافي',cold:'بارد'};
function fuTrack(c,s){return s.p>=50||c.temperature=='hot'?'hot':s.p>=25||c.temperature=='warm'?'warm':'cold'}
function fuKey(n,c,s){return 'fu'}
function fuSeg(c){return c.segment=='medium'||c.segment=='classA'?'co':c.segment=='small'?'sm':'fr'}
/* founder 30 Nov 19:43Z: the journey is Hormozi storytelling, not light questions: each message = hook + a real story (approved bank, /mnt/project-files/mindup-followup/TOUCHES.md) + one lesson + ONE next step for this client's type (no diagnosis -> the free diagnosis; with diagnosis -> tool / booklet / workshop / offer) + a one-word question. */
var FST={
 door:['في 90 يوم بس، جانا أكتر من 800 زول بيسألوا عن خدماتنا… وأغلبهم ما رجعنا ليهم 😔','ما كانت المشكلة في الإعلانات، الرسايل كانت بتجي كل يوم. المشكلة إنو ما في زول شايل التلفون وبيرجع للناس في وقتهم. زي دكان مليان زباين والبياع قاعد جوه: الزبون بيقيف شوية… وبيمشي للجيران.','الدرس: قبل ما تجيب ناس أكتر، شوف الناس البتجيك أصلاً، بترجع ليهم؟','لو جاك 10 ناس بكرة بيسألوا، منو حيرد عليهم؟'],
 factory:['مصنع سوداني للصناعات المعدنية جاب 1.8 مليون مشاهدة في 14 يوم بس 😮','أكتر من 51 ألف متابع جديد، وأكتر من 90 زول كتبوا وسألوا. والسؤال المهم بعد الأرقام دي ما كان «كم مشاهدة؟»، كان: «الـ90 ديل منو بيرد عليهم، ومتين، وبيقول ليهم شنو؟»','الدرس: الشهرة من غير نظام مبيعات زي المطرة في أرض ما فيها حفير، بتنزل كتيرة… وبتمشي.','لو جاكم 90 زول بكرة، منو حيرد عليهم؟'],
 pipe:['براند بيع أونلاين كانت طلباتو بتجي كل يوم… وآخر الشهر القروش ما بتظهر.','قعدنا نحسب طلب طلب، ولقينا الشحن بياكل الهامش كلو. كل طلب «ناجح» كان في الحقيقة طلب خسران. زي زول بيملا التانكة كل يوم، والموية ماشة من ماسورة مخرومة تحت.','الدرس: المبيعات ما هي الربح. اعرف العميل الواحد بيكلفك كم قبل ما تزيد المبيعات.','بتعرف هسه العميل الواحد بيكلفك كم؟ أيوه ولا لا بس.'],
 m18:['أستاذ محمد، مؤسس Mind Up، لما بدأ فريلانسر جاهو 3 عملاء في أول أسبوع… وبعدها قعد 18 شهر واقف بين 5 و7 عملاء.','كل ما يجيب واحد، واحد بيمشي. المشكلة ما كانت في شغلو، كانت إنو ما عندو نظام: لا متابعة، لا عرض واضح، لا طريقة تجيب الناس من غير ما يكون هو شايلها براهو.','الدرس: المهارة بتسلّم، لكن النظام هو البيأكّل.','إنت هسه في «أول أسبوع» ولا في «الـ18 شهر»؟'],
 reach:['وكالة سفر اشتغلت معانا: الإعلان وصل لـ59,600 زول في 28 يوم… والمحادثات؟ 6 بس.','ما كانت محتاجة ميزانية أكبر. كانت محتاجة تعرف رقم واحد: من كل 10 بيسألوها، كم بيشتروا؟ والزول البيسأل الليلة وما يلقى رد، بكرة بيكون نسى.','الدرس: الوصول ما هو الزبون. الزبون هو الزول اللقى رد في وقتو.','من آخر 10 ناس سألوك، كم واحد اشترى؟ رد بالرقم بس.'],
 coach:['رسالة وصلت أستاذ محمد من واحد حضر معانا: «الليلة يا كوتش… أول مرة أتحصّل على عمولة باستخدام معلومة واحدة بس.»','معلومة واحدة، ما كورس كامل. طبّقها نفس اليوم وجابت ليهو عمولة 10,000 جنيه. الفرق بينو وبين ناس كتار سمعوا نفس الكلام؟ هو طبّق الليلة، ما «بكرة».','الدرس: المعلومة ما بتغير حاجة، التطبيق هو البيغير.','شنو الحاجة الواحدة اللي لو طبقتها الأسبوع ده بتفرق معاك؟'],
 chain:['بتعرف ليه الركشة بتقيف وماكينتها سليمة؟ لأنو سير واحد بس انقطع.','البزنس كده بالظبط: زول يعرفك ← يشتري منك ← تسلّمو الشغل ← يرجع ليك تاني ← وإنت تربح. ومعظم الناس بيصرفوا كل قروشهم على الحلقة الأولى، والمشكلة قاعدة في التالتة ولا الرابعة.','الدرس: صلّح أضعف حلقة بس. واحدة. وبعدها شوف الجاية.','الحلقة الأضعف عندكم هسه ياتا؟']};
var FSEQ={co:['factory','chain','reach','pipe'],sm:['door','pipe','reach','coach'],fr:['m18','door','coach','reach']};
function fuMsg(n,c,s,tr){tr=tr||'warm';var g=fuSeg(c),co=g=='co',dx=isDx(c)||!!s.con,JL=jLinks(),R0=JL.ws.replace(/ws\/$/,''),src='?src=fu-'+tr+'-'+g,nm=cName(c),
  O1=cHi(c)+'\nمعاك أحمد حسن من Mind Up.\n\n',
  O2=cHi(c)+'\nأحمد تاني 😊 عندي ليك'+(co?'م':'')+' قصة قصيرة.\n\n',
  END=co?'\n\nأحمد حسن · Mind Up':'\n\nأحمد حسن',it=cIntro(c,s),dxl=R0+src,book=JL.free+src+'#get',ws=JL.ws+src,
  tool=R0+'tools/'+(co?'growth-constraint':g=='sm'?'cac':'lead-value')+'/'+src,ok=co?'call':cNoData(c,s)?'pack':g=='sm'||!isDx(c)?'small':'bundle';
  function story(i){var t=FST[FSEQ[g][(i-1)%4]];return t[0]+'\n\n'+t[1]+'\n\n'+t[2]}
  function q(i){return FST[FSEQ[g][(i-1)%4]][3]}
  var C={dx:[co?'عشان تعرفوا الحلقة الأضعف عندكم إنتو بالظبط، التشخيص المجاني بياخد 3 دقايق وبيطلع ليكم تقرير بالأولوية الأولى:':'عشان تعرف الحلقة الأضعف عندك إنت بالظبط، التشخيص المجاني بياخد 3 دقايق وبيوريك من وين تبدأ:',dxl],
    tool:[co?'وعشان تقيسوا الحتة دي عندكم، الأداة المجانية دي بتاخد دقيقتين:':g=='sm'?'وعشان تعرف الرقم ده عندك، الحاسبة المجانية دي بتاخد دقيقتين:':'وعشان تعرف العميل الواحد بيسوى ليك كم، الحاسبة المجانية دي بتاخد دقيقتين:',tool],
    book:[co?'ولو حابين تطبّقوا ده على نقطتكم إنتو، الدليل المجاني ده خطوة بخطوة، ممكن يفيد فريق الإدارة:':'ولو حابب تطبّق ده على نقطتك إنت، الدليل المجاني ده خطوة بخطوة:',book],
    ws:['وعشان كده عاملين ورشة مجانية الأربعاء الساعة 8 مساءً بتوقيت السودان، بنطبّق فيها الكلام ده على بيزنسات حقيقية'+(co?'، وممكن يحضرها زول من فريق التسويق أو المبيعات عندكم':'')+':',ws]};
  function msg(first,i,cta){return (first?O1+it+'\n\n':O2)+story(i)+'\n\n'+C[cta][0]+'\n'+C[cta][1]+'\n\n'+q(i)+END}
  function last(){return O2+(co?'دي آخر رسالة مني في الموضوع ده، ما بنحب نزحم زول.\n\nفي حاجة واحدة اتعلمناها من الـ800 زول اللي ما رجعنا ليهم: الناس ما بتقول «لا»، الناس بتقول «بعدين»… والبعدين بيطول.\n\nلو حابين نكمل معاكم ردوا بكلمة «جاهزين»، ولو الوقت ما مناسب ردوا «بعدين» وبرجع ليكم بعد شهر.':'دي آخر رسالة مني في الموضوع ده، ما بنحب نزحم زول.\n\nفي حاجة واحدة اتعلمناها من الـ800 زول اللي ما رجعنا ليهم: الناس ما بتقول «لا»، الناس بتقول «بعدين»… والبعدين بيطول.\n\nلو حابب نكمل معاك رد بكلمة «جاهز»، ولو الوقت ما مناسب رد «بعدين» وبرجع ليك بعد شهر.')+'\n\nبالتوفيق دايماً 🌷'}
  if(n>=5)return last();
  if(tr=='hot'){
    if(n==1)return cFill(ok,c,s);
    var sl=cSlotsText(c,s),lk=cLink(ok,c,s);
    if(n==2)return O2+story(1)+'\n\n'+(sl?sl+(co?'ياتو وقت يناسبكم؟ ردوا بيهو وبنثبّتو.':'ياتو وقت يناسبك؟ رد بيهو وبنثبّتو ليك.'):lk?(co?'وده الرابط لو حابين تشوفوا الخطوة الجاية:\n':'وده الرابط لو حابب تشوف الخطوة الجاية:\n')+lk:'')+END;
    if(n==3)return O2+FST.coach[0]+'\n\n'+FST.coach[1]+'\n\n'+FST.coach[2]+'\n\n'+(co?'ولو جاهزين نبدأ، ردوا بكلمة «جاهزين».':'ولو جاهز نبدأ، رد بكلمة «جاهز».')+END;
    return O2+(sl?(co?'لسه الجلسة مع أستاذ محمد متاحة ليكم، بدون أي التزام.\n\n':'لسه الجلسة مع أستاذ محمد متاحة ليك، بدون أي التزام.\n\n')+sl+(co?'ياتو وقت يناسبكم؟':'ياتو وقت يناسبك؟'):(co?'قولوا لي الوقت المناسب ليكم ونرتّب الخطوة الجاية.':'قول لي متين يناسبك ونبدأ الخطوة الجاية.')+(lk?'\n'+lk:''))+END}
  if(tr=='cold'){
    if(n==1)return msg(true,1,dx?'book':'dx');
    if(n==2)return msg(false,2,'tool');
    if(n==3)return msg(false,3,'ws');
    return dx?cFill(ok,c,s):msg(false,4,'dx')}
  if(n==1)return msg(true,1,dx?'tool':'dx');
  if(n==2)return msg(false,2,dx?'book':'tool');
  if(n==3)return msg(false,3,'ws');
  return cFill(ok,c,s)}
function fuState(c,X){return X.fu[c.id]||null}
function cKey(con){con=con||'';for(var i=0;i<CKEY.length;i++)if(CKEY[i][1].test(con))return CKEY[i][0];return ''}
var CWHY={leads:['يعني المنتج كويس، بس الناس الصاح ما بتوصل ليك بانتظام.','يعني المشكلة ما في الخدمة، المشكلة إنو العملاء الصاح ما بيوصلوا ليكم بانتظام.'],
 conversion:['يعني الناس بتسأل وبتهتم، بس جزء كبير منهم بيمشي بدون ما يشتري.','يعني الاهتمام موجود، بس جزء كبير من المهتمين بيضيع قبل ما يبقى عميل.'],
 retention:['يعني العميل بيشتري مرة، وبعدها ما بيرجع.','يعني العميل بيشتري مرة، وبعدها ما بيرجع بالقدر المفروض.'],
 offer:['يعني العرض والسعر محتاجين يتوضّحوا عشان الزبون يشوف القيمة طوالي.','يعني العرض محتاج يتقدّم بطريقة تخلي العميل يشوف القيمة قبل السعر.'],
 start:['يعني محتاج عرض واضح وإثبات بسيط يجيب ليك أول عملاء.','يعني محتاجين عرض واضح وإثبات يفتح ليكم أول باب.'],
 delivery:['يعني الشغل كلو واقف عليك إنت، وده بيحدّ النمو.','يعني الشغل معتمد على أشخاص أكتر من نظام، وده بيحدّ النمو.'],
 profit:['يعني في مبيعات، بس اللي بيتبقى في جيبك قليل.','يعني المبيعات موجودة، بس الربح ما ماشي معاها.'],
 data:['يعني القرارات بتتاخد بالإحساس أكتر من الأرقام.','يعني القرارات بتتاخد من غير أرقام واضحة تقيس الشغل.'],
 brand:['يعني الناس محتاجة تثق فيك أكتر قبل ما تشتري.','يعني السوق محتاج يثق فيكم أكتر قبل ما يقرر.']};
var CSTEP={leads:['وأول حاجة بتفرق معاك هنا: مصدر واحد ثابت يجيب ليك العملاء الصاح، بدل الاعتماد على الصدفة.','وأول حاجة بتفرق معاكم هنا: قناة واحدة ثابتة تجيب ليكم العملاء الصاح كل شهر.'],
 conversion:['وأول حاجة بتفرق معاك هنا: طريقة رد ومتابعة واضحة تحوّل السؤال لشراء.','وأول حاجة بتفرق معاكم هنا: مسار رد ومتابعة واضح يحوّل المهتم لعميل.'],
 retention:['وأول حاجة بتفرق معاك هنا: نظام بسيط يرجّع العميل يشتري منك تاني.','وأول حاجة بتفرق معاكم هنا: نظام يرجّع العميل يشتري تاني ويرشّحكم لغيرو.'],
 offer:['وأول حاجة بتفرق معاك هنا: عرض واحد واضح يوري الزبون القيمة قبل السعر.','وأول حاجة بتفرق معاكم هنا: عرض واضح يوري العميل القيمة قبل السعر.'],
 start:['وأول حاجة بتفرق معاك هنا: عرض واحد واضح وأول 3 عملاء يبقوا إثبات ليك.','وأول حاجة بتفرق معاكم هنا: عرض واضح وأول عملاء يبقوا إثبات ليكم.'],
 delivery:['وأول حاجة بتفرق معاك هنا: خطوات مكتوبة تخلي الشغل يمشي حتى لو إنت ما موجود.','وأول حاجة بتفرق معاكم هنا: أنظمة مكتوبة تخلي الشغل ما يقيف على أشخاص.'],
 profit:['وأول حاجة بتفرق معاك هنا: مراجعة التسعير والتكاليف قبل ما تزيد المبيعات.','وأول حاجة بتفرق معاكم هنا: مراجعة التسعير والهامش قبل أي توسّع.'],
 data:['وأول حاجة بتفرق معاك هنا: كم رقم بسيط تتابعهم كل أسبوع عشان قرارك يبقى واضح.','وأول حاجة بتفرق معاكم هنا: لوحة أرقام بسيطة تتابعوها كل أسبوع.'],
 brand:['وأول حاجة بتفرق معاك هنا: رسالة واحدة واضحة وإثبات حقيقي يبني الثقة.','وأول حاجة بتفرق معاكم هنا: رسالة واضحة وإثبات حقيقي يبني ثقة السوق.']};
function cScoreLine(c,big){var d=parseInt(dg(c,'Score'),10);if(isNaN(d))return '';
  var b=d>=61?(big?'يعني إنتو قريبين، والنقطة دي بس هي القافلة الباب.':'يعني إنت قريب، والنقطة دي بس هي القافلة الباب.'):d>=45?(big?'يعني الأساس موجود، والنقطة دي هي البتوقف النمو.':'يعني الأساس موجود، والنقطة دي هي البتوقف نموك.'):(big?'يعني في أساس محتاج يتبني قبل أي صرف على التسويق.':'يعني في أساس محتاج يتبني قبل ما تصرف على التسويق.');
  return (big?'ونتيجتكم في التشخيص كانت ':'ونتيجتك في التشخيص كانت ')+d+' من 100، '+b}
function cProblem(c){var n=String(c.notes||'').split(' · ')[0];return /^المصدر:/.test(n)?'':n.slice(0,140)}
function cIntro(c,s){var big=c.segment=='medium'||c.segment=='classA',biz=dg(c,'البزنس')||c.company||'',con=s.con||'',k=cKey(con),why=k?CWHY[k][big?1:0]:'',d=parseInt(dg(c,'Score'),10);
  if(con)return (big?'من تشخيص '+(biz||'شركتكم')+'، أكبر حاجة واقفة قدامكم هسه هي «'+con+'».':'من التشخيص اللي عملتو'+(biz?' عن '+biz:'')+'، أكبر حاجة واقفة قدامك هسه هي «'+con+'».')+(why?'\n'+why:'')+(d>=61?(big?' والخبر الكويس إنو نتيجتكم '+d+' من 100، يعني إنتو قريبين.':' والخبر الكويس إنو نتيجتك '+d+' من 100، يعني إنت قريب.'):'');
  var pr=cProblem(c);if(pr)return (big?'فهمنا منكم إنو التحدي عندكم في: ':'فهمت منك إنو التحدي عندك في: ')+pr+'.';
  return big?'حبينا نتواصل معاكم بخصوص '+(biz||'شركتكم')+'. أغلب الشركات البنقعد معاها عندها نفس النقطة: الاهتمام موجود، لكن المبيعات ما ماشية بنفس السرعة.':'حبيت أتواصل معاك بنفسي بخصوص مشروعك'+(biz?' ('+biz+')':'')+'. أغلب أصحاب المشاريع البنتكلم معاهم عندهم نفس النقطة: الناس بتسأل، لكن البيع ما ثابت.'}
function ctGet(k){try{var v=localStorage.getItem('mu_ct_'+k);if(v)v=v.replace(/إيثار/g,'أحمد حسن').replace(/مع {المسؤول}/g,'{المسؤول}');if(v&&v.indexOf('{التحية}')>-1&&v.indexOf('{الفهم}')>-1&&(v.indexOf('{المسؤول}')>-1||!/{المسؤول}/.test(CT[k].t))&&(v.indexOf('{المواعيد}')>-1||!/{المواعيد}/.test(CT[k].t)))return v}catch(e){}return CT[k].t}
function cGrowth(con){return /عملاء|ليد|تحويل|مبيع|بيع|رجوع|احتفاظ|ربح|أرباح|بيانات|أرقام/.test(con||'')}
function cSite(){return (C.siteUrl||'https://mindupagency249-rgb.github.io/mind-up/site/').replace(/\/?$/,'/')}
function cLink(k,c,s){var L=jLinks(),src='?src=closer-'+(c.segment||'x');
  if(k=='order')return cSite()+'pay/'+src+(s.o&&s.o.product_id?'&item='+encodeURIComponent(s.o.product_id):'');
  if(k=='call'){var ky=cKey(s.con);return cSite()+'companies/'+src+(ky?'&dx='+ky+'&open=call':'')+(c.segment=='classA'?'#large':'#medium')}
  if(k=='small')return (s.p>=45?L.cgb:L.bdb).replace('#',src+'#');
  if(k=='bundle')return (cGrowth(s.con)?L.growth:L.start)+'&src=closer-'+(c.segment||'x');
  if(k=='free')return L.free+src+'#get';
  if(k=='pack')return cSite()+'academy/'+src+(c.segment=='small'?'#growth':'#start');
  if(k=='tool')return cTool(c,s);
  return ''}
function cNoData(c,s){return !isDx(c)&&!s.con&&!cProblem(c)}
function cPack(c){return c.segment=='small'?'عندنا «حزمة جذب العملاء وزيادة المبيعات»، معمولة لصاحب المشروع الشغّال الداير يجيب عملاء أكتر ويقفل بيعات أكتر، ويطبّق بنفسو خطوة بخطوة.':'عندنا «حزمة البداية»: 15 كتيب وورشتين مسجّلتين، بتوديك من «ما عارف أبيع لمنو» لحدي أول عملاء بيدفعوا.'}
/* founder 2 Dec: messages chosen for the client, not by me. Budget from the diagnosis (الاستعداد للاستثمار + الدخل الشهري). */
function cBudget(c){var inv=dg(c,'الاستعداد للاستثمار'),inc=dg(c,'الدخل الشهري');
  if(/محدود|بسيط|صغيرة|مجانية|بتعلم|ما في ميزانية/.test(inv)||/لسه ما في دخل|أقل من 100\$|100\$ – 300\$|أقل من 500\$/.test(inc))return 'low';
  if(/أيوه|مقنع|عرض|الإدارة|\$/.test(inv)||/500\$|1,000|10,000|50,000/.test(inc))return 'ok';return ''}
function cTool(c,s){var k=cKey(s.con||cProblem(c)||''),co=c.segment=='medium'||c.segment=='classA',t=k=='conversion'?'conversion-rate':k=='leads'?(c.segment=='small'||co?'cac':'lead-value'):co?'growth-constraint':c.segment=='small'?'cac':'lead-value';
  return cSite().replace(/site\/$/,'')+'tools/'+t+'/?src=closer-'+(c.segment||'x')}
function cPickWhy(k,c,s){var b=cBudget(c),con=s.con||cProblem(c);
  return {order:'عندو طلب ما اكتمل، فأقرب حاجة يكمّلو.',nego:'في مرحلة القرار، محتاج سؤال يزيل التردد.',call:(L.seg[c.segment]||'شركة')+': الخطوة الصح جلسة مع المؤسس.',
    small:'صاحب مشروع '+(s.p>=50||c.temperature=='hot'?'حار':'')+(b=='ok'?' وعندو استعداد يستثمر':'')+'، فالأنسب جلسة '+(s.p>=45?'CGB':'BDB')+'.',
    bundle:(b=='low'?'ميزانيتو محدودة حسب التشخيص':'فريلانسر/بادئ')+'، فالأنسب الحزمة بـ9$ بدون ضغط.',
    tool:'مشكلتو «'+(con||'—')+'»، والحاسبة بتوريهو الرقم قبل أي عرض.',free:'لسه بارد، نبدأ بقيمة مجانية.',pack:'ما عندو داتا، نوريهو الحزمة والأكاديمية يختار.',
    late:'متابعتو متأخرة، نطمّن ونرجع.',fu:'جوه رحلة المتابعة، ودي رسالتو الجاية.',nurture:'دافي، سؤال يفتح الكلام.'}[k]||''}
function cPick(c,s,of){if(of.k=='order')return 'order';if(c.stage=='negotiation'||c.stage=='proposal')return 'nego';
  if(c.segment=='medium'||c.segment=='classA')return 'call';
  var b=cBudget(c),hot=s.p>=50||c.temperature=='hot';
  if(cNoData(c,s))return 'pack';
  if(c.segment=='small'&&hot&&b!='low')return 'small';
  if(b=='low')return 'bundle';
  if(!hot&&(s.con||cProblem(c)))return 'tool';
  if(c.segment=='small')return 'small';
  return s.p>=30?'bundle':'free'}
function cPickOld(c,s,of){if(of.k=='order')return 'order';if(c.stage=='negotiation'||c.stage=='proposal')return 'nego';
  if(c.segment!='medium'&&c.segment!='classA'&&cNoData(c,s))return 'pack';
  if(s.p>=25&&s.p<50)return 'nurture';
  if(c.segment=='medium'||c.segment=='classA')return 'call';
  if(c.segment=='small')return 'small';
  if(!isDx(c))return 'small';
  return s.p>=30?'bundle':'free'}
function cName(c){return (c.segment=='medium'||c.segment=='classA')?(c.name||c.company||''):(c.name||'').split(' ')[0]}
function cFill(k,c,s,fu){if(k=='fu')return fuMsg(fu&&fu.next||1,c,s,fu&&fu.tr||fuTrack(c,s)).replace(/\n{3,}/g,'\n\n');var JL=jLinks();return ctGet(k).split('{رابط_الكتيب}').join(JL.free+'?src=fu-'+(c.segment||'x')+'#get').split('{رابط_الورشة}').join(JL.ws+'?src=fu-'+(c.segment||'x')).split('{المواعيد}').join(cSlotsText(c,s)).split('{الحزمة}').join(cPack(c)).split('{الفهم}').join(cIntro(c,s)).split('{المسؤول}').join(cOwner(c,s)).split('{التحية}').join(cHi(c)).split('{الاسم}').join(cName(c)).split('{الاختناق}').join(s.con?' بخصوص «'+s.con+'»':'').split('{الرابط}').join(cLink(k,c,s)).replace(/\n{3,}/g,'\n\n')}
function cMsg(c,s,of){return cFill(cPick(c,s,of),c,s)}

function pCloser(m){return cBusyLoad().catch(function(){}).then(function(){return pCloser2(m)})}
function pCloser2(m){var since=new Date(Date.now()-60*864e5).toISOString(),since30=new Date(Date.now()-30*864e5).toISOString();
  return Promise.all([DB.list('contacts',{order:['created_at',false],limit:10000}),DB.list('deals',{limit:2000}),DB.list('orders',{order:['created_at',false],limit:3000}),
    DB.list('activities',{select:'contact_id,action,created_at,summary',gte:['created_at',new Date(Date.now()-75*864e5).toISOString()],order:['created_at',false],limit:20000}).catch(function(){return []}),
    (DB.mode=='demo'?Promise.resolve(demoEvents()):DB.list('site_events',{gte:['ts',since30],order:['ts',true],limit:40000}).catch(function(){return []}))]).then(function(r){
  var CS=r[0],X={ord:{},paid:{},deal:{},act:{},vis:{},fu:{}};
  r[3].forEach(function(a){var m=/\[FU:(\d)(?::(hot|warm|cold))?\]/.exec(a.summary||'');if(!m||!a.contact_id)return;var f=X.fu[a.contact_id]||(X.fu[a.contact_id]={n:-1,start:null,tr:'warm'});var n=+m[1];if(n>f.n)f.n=n;if(n==0&&(!f.start||a.created_at<f.start)){f.start=a.created_at;f.tr=m[2]||'warm'}});
  r[2].forEach(function(o){if(!o.contact_id)return;if(/^pending/.test(o.status)&&!X.ord[o.contact_id])X.ord[o.contact_id]=o;if(o.status=='confirmed'||o.status=='delivered')X.paid[o.contact_id]=1});
  r[1].forEach(function(d){if(d.contact_id&&['won','lost'].indexOf(d.stage)<0&&(!X.deal[d.contact_id]||+d.value_usd>+X.deal[d.contact_id].value_usd))X.deal[d.contact_id]=d});
  var h48=Date.now()-48*36e5,t0=today();X.ef={};X.efToday=0;r[3].forEach(function(a){if(!a.contact_id)return;var x=X.act[a.contact_id]||(X.act[a.contact_id]={last:a.created_at});if(a.action=='email'&&new Date(a.created_at)>h48)x.email48=true;
    var dl=new Date(a.created_at).toLocaleDateString('en-CA',{timeZone:TZ});if(a.action=='email'&&dl==t0)x.emToday=true;
    var em=/\[EF:hot:(\d)\]/.exec(a.summary||'');if(em){var f=X.ef[a.contact_id]||(X.ef[a.contact_id]={n:0,last:null});if(+em[1]>f.n){f.n=+em[1];f.last=a.created_at}if(dl==t0)X.efToday++}});
  try{var VM=vModel(r[4],CS);Object.keys(VM.V).forEach(function(k){var v=VM.V[k];if(v.contact)X.vis[v.contact.id]=v})}catch(e){}
  var R=CS.filter(function(c){return !c.do_not_contact&&c.stage!='lost'}).map(function(c){var s=cScore(c,X),of=cOffer(c,s),f=X.fu[c.id]||null;if(f){f.next=f.n+1;f.due=f.next<=5&&c.next_follow_up&&c.next_follow_up<=today()}return{c:c,s:s,of:of,fu:f,X:X,ef:X.ef[c.id]||null}}).sort(function(a,b){return b.s.ev-a.s.ev||b.s.p-a.s.p});
  var tab='top',F={top:['أحسن 15 النهارده',function(x,i){return i<15}],hot:['حار (50%+)',function(x){return x.s.p>=50}],warm:['دافي (25–49%)',function(x){return x.s.p>=25&&x.s.p<50}],
    ord:['طلبات ما اكتملت',function(x){return !!x.s.o}],late:['متابعتهم متأخرة',function(x){return !x.fu&&x.c.next_follow_up&&x.c.next_follow_up<today()}],
    fu:['رسايل الرحلة النهارده',function(x){return x.fu&&x.fu.due}],
    ef:['✉️ إيميلات الحارين النهارده',function(x){if(!x.ef||!x.c.email)return false;var e=efState(x);return e.due&&!e.done}]};
  function fuLoad(){var L={};R.forEach(function(x){if(x.fu&&x.fu.next<=5&&x.c.next_follow_up){var k=x.c.next_follow_up<today()?today():x.c.next_follow_up;L[k]=(L[k]||0)+1}});return L}
  /* auto (founder 30 Nov «فعل الحاجة طوالي»): warm leads + new website leads (last 30 days) join the journey by themselves; hot, orders, medium/Class A drafts still go through the founder */
  var WEB={website:1,workshop:1,diagnosis:1},cut30=new Date(Date.now()-30*864e5).toISOString();
  function fuAuto(){return R.filter(function(x){var c=x.c;return !x.fu&&c.phone&&!x.s.o&&x.s.p<50&&(x.s.p>=25||(WEB[c.source]&&c.created_at>cut30))})}
  var hot=R.filter(F.hot[1]),pipe=R.filter(function(x){return x.s.p>=25}).reduce(function(t,x){return t+x.s.ev},0);
  m.innerHTML=head('فرص الإغلاق','احتمال إن كل عميل يقفل، محسوب من مرحلتو وحرارتو وتشخيصو وطلباتو وتواصلو وسلوكو في الموقع. مرتبين بالقيمة المتوقعة (الاحتمال × قيمة الصفقة).')+
    '<div class="grid g4 sec">'+[[hot.length,'عملاء حارين','احتمال 50% وفوق'],[money(Math.round(pipe)),'قيمة متوقعة','الحارين والدافيين'],[R.filter(F.ord[1]).length,'طلبات ما اكتملت','أسرع فلوس'],[R.filter(F.late[1]).length,'متابعات متأخرة','من الكل']]
      .map(function(k){return '<div class="card kpi"><span class="l">'+k[1]+'</span><span class="v num">'+k[0]+'</span><span class="s">'+k[2]+'</span></div>'}).join('')+'</div>'+
    '<div class="ctabs" id="ct"></div><div id="cbulk" style="margin:0 0 10px"></div><div class="card"><div class="list" id="cl"></div></div>'+
    '<details class="card" style="margin-top:10px;padding:12px"><summary><b>رحلة المتابعة بتشتغل كيف؟</b></summary><p style="font-size:13px;margin-top:8px;line-height:1.9"><b>رحلة المتابعة</b> = 5 رسايل واتساب من أحمد حسن للعميل، متوزعة على أيام، كل رسالة فيها قصة حقيقية من شغلنا (هوك، قصة، درس) وبعدها خطوة واحدة تناسبو. <b>«دخّلهم الرحلة»</b> يعني بنحط ليهم الرسالة الأولى في قائمة «رسايل الرحلة النهارده»، وكل ما ترسل واحدة الجاية بتتجدول براها. ما في حاجة بتترسل براها: إنت البتضغط واتساب.<br>الخطوة بتتحدد من نوع العميل: <b>الما عمل تشخيص</b> القصة بتوديهو للتشخيص المجاني، <b>والعمل تشخيص</b> بتوديهو لأداة أو دليل لنقطتو، وبعدها الورشة، وبعدها العرض (الحزمة للفريلانسر، الجلسة للصغير، جلسة معاك للشركات).<br>المسار من حالتو: 🔥 حار يوم 0، 1، 3، 5، 7 (العرض أول) · 🌤 دافي يوم 0، 3، 7، 14، 30 · ❄️ بارد يوم 0، 4، 10، 20، 35.<br>الدافيين وأي زول جديد جا من الموقع (آخر 30 يوم) بيدخلوها أوتوماتيك، ما أكتر من 30 في اليوم. أي زول رد بيطلع من الرحلة وبتتابعو إنت.</p></details>'+
    '<p class="dim" style="font-size:11px;margin-top:8px">القواعد: الممنوعين من التواصل ما بيظهروا. أي زول اتبعت ليهو إيميل آخر 48 ساعة أو جوه محرك الفولو أب، الزرار بيقترح واتساب بدل الإيميل عشان ما يجيهو إيميلين. ما في حاجة بتترسل براها: إنت البتضغط Send.</p>';
  function draw(){$('#ct').innerHTML=Object.keys(F).map(function(k){return '<button class="ctab'+(k==tab?' on':'')+'" data-k="'+k+'">'+F[k][0]+' <b>'+R.filter(F[k][1]).length+'</b></button>'}).join('');
    $$('#ct .ctab').forEach(function(b){b.onclick=function(){tab=b.dataset.k;draw()}});
    var LST=R.filter(F[tab][1]);
    $('#cbulk').innerHTML=tab=='warm'?'<button class="btn sm pri" id="cba">دخّل كل الدافيين رحلة المتابعة ('+LST.filter(function(x){return !x.fu}).length+')</button> <span class="dim" style="font-size:12px">بيتوزعوا 30 في اليوم عشان أحمد يقدر يتابعهم.</span>':tab=='late'?'<button class="btn sm pri" id="cbq">ابدأ المتابعة واحد ورا التاني ('+LST.length+')</button> <button class="btn sm" id="cba">دخّلهم كلهم رحلة المتابعة</button>':tab=='fu'?'<button class="btn sm pri" id="cbq">جهّز رسايل النهارده واحد ورا التاني ('+LST.length+')</button>':
      tab=='hot'?'<button class="btn sm pri" id="cbq" data-m="wa">🔥 ابدأ متابعة الحارين واحد ورا التاني ('+LST.length+')</button> <button class="btn sm" id="cbe" data-m="em">✉️ ابدأ ليهم نظام الإيميل ('+LST.filter(function(x){return x.c.email&&!x.ef}).length+')</button> <span class="dim" style="font-size:12px">كل عميل بتفتح رسالتو جاهزة، إنت تضغط إرسال وبيجيك الجاي.</span>':
      tab=='ef'?'<button class="btn sm pri" id="cbq" data-m="em">✉️ جهّز إيميلات النهارده واحد ورا التاني ('+LST.length+')</button>':'';
    var em=LST.filter(function(x){return x.c.email&&!x.c.do_not_contact}).length;if(em)$('#cbulk').insertAdjacentHTML('beforeend',' <button class="btn sm" id="cbm">✉️ إيميل للكل بكليك ('+em+')</button>');
    var bm=$('#cbm');bulkLeft(bm,LST.filter(function(x){return x.c.email&&!x.c.do_not_contact}).map(function(x){return {id:x.c.id,email:x.c.email}}));if(bm)bm.onclick=function(){vBulk(LST.filter(function(x){return x.c.email}).map(function(x){var M=cMail(x.c,x.s.con||cProblem(x.c),X.vis[x.c.id]);M.open=function(go){cOpen(x,draw,go,'em')};return M}),'إيميل لـ«'+F[tab][0]+'»')};
    var ba=$('#cba');if(ba)ba.onclick=function(){fuEnroll(LST.filter(function(x){return !x.fu}),ba,draw,fuLoad())};
    function queue(list,md){var q=list.slice(),go=function(){var x=q.shift();if(x)cOpen(x,draw,go,md);else{toast('خلصت القائمة ✓');draw()}};go()}
    var bq=$('#cbq');if(bq)bq.onclick=function(){queue(LST,bq.dataset.m)};
    var be=$('#cbe');if(be)be.onclick=function(){queue(LST.filter(function(x){return x.c.email&&!x.ef}),'em')};
    $('#cl').innerHTML=LST.slice(0,100).map(function(x,i){var c=x.c,s=x.s;return '<div class="row click" data-i="'+R.indexOf(x)+'"><span class="chip '+(s.p>=50?'g':s.p>=25?'a':'')+' num">'+s.p+'%</span><div class="grow"><div class="t">'+esc(c.name)+' <span class="dim" style="font-size:12px">· '+esc(L.seg[c.segment]||'')+'</span></div><div class="sub">'+esc(x.of.t)+' · قيمة '+money(s.val)+' · '+esc(s.why.slice(1,3).join('، '))+'</div><div class="sub dim" style="font-size:11px">دخل '+esc(cEntry(c)?fdate(cEntry(c)):'—')+' · '+esc(L.src[c.source]||c.source||'')+((X.act[c.id]||{}).last?' · آخر تواصل '+esc(fdate(String(X.act[c.id].last).slice(0,10))):' · ما في تواصل')+'</div></div>'+(x.fu?'<span class="chip b">'+FUTN[x.fu.tr||'warm']+' · '+(x.fu.next>5?'خلصت':'رسالة '+x.fu.next+' من 5')+'</span>':!s.o?'<button class="btn sm" data-add="'+R.indexOf(x)+'" title="يدخل رحلة المتابعة: 5 رسايل واتساب من أحمد حسن، مسار '+FUTN[fuTrack(c,s)]+'">+ الرحلة</button>':'')+'<button class="btn sm pri">'+(x.fu&&x.fu.due?'رسالة '+x.fu.next+' من 5':'تواصل')+'</button></div>'}).join('')||'<div class="empty">ما في عملاء هنا</div>';
    $$('#cl [data-add]').forEach(function(b){b.onclick=function(e){e.stopPropagation();fuEnroll([R[+b.dataset.add]],b,draw,fuLoad())}});
    $$('#cl .row').forEach(function(rw){rw.onclick=function(){cOpen(R[+rw.dataset.i],draw,null,tab=='ef'?'em':'')}})}
  draw();var AU=fuAuto();if(AU.length)fuEnroll(AU,null,draw,fuLoad(),true)})}
function fuEnroll(list,btn,redraw,load,quiet){if(!list.length){if(!quiet)toast('ما في زول جديد يدخل');return Promise.resolve()}if(btn)btn.disabled=true;var i=0,PER=30;load=load||{};
  function slot(){for(var d=0;d<60;d++){var k=addDays(today(),d);if((load[k]||0)<PER){load[k]=(load[k]||0)+1;return d}}return 60}
  function one(){if(i>=list.length){toast((quiet?'دخلوا الرحلة أوتوماتيك ✓ ':'دخلوا الرحلة ✓ ')+list.length+' (ما أكتر من '+PER+' في اليوم)');redraw();return Promise.resolve()}var x=list[i],c=x.c,day=slot(),tr=fuTrack(c,x.s);i++;
    var up={next_follow_up:addDays(today(),day)};if(c.stage=='lead')up.stage='contacted';
    return Promise.all([DB.insert('activities',{contact_id:c.id,entity:'contact',entity_id:c.id,action:'note',summary:'🔁 دخل رحلة المتابعة [FU:0:'+tr+'] (مسار '+FUTN[tr]+'، '+x.s.p+'%'+(quiet?'، أوتوماتيك':'')+')',actor:USER&&USER.email||'demo'}),DB.update('contacts',c.id,up)])
      .then(function(){Object.assign(c,up);x.fu={n:0,next:1,tr:tr,start:new Date().toISOString(),due:up.next_follow_up<=today()};if(btn&&list.length>3)btn.textContent='بدخّلهم… '+i+' من '+list.length}).catch(function(){}).then(one)}
  return one()}
/* founder 2 Dec 12:59Z «فرص الإغلاق»: hot leads must not go cold. One click → WhatsApp (3 strong choices from Ahmed) or the hot EMAIL follow-up system
   (5 emails from وليد, day 0/1/3/5/7, each logged [EF:hot:n]). Strong = their own words and numbers + the cost of waiting + a clear yes/no + real founder slots.
   No fake scarcity, no invented proof, no prices. Email goes from the Mind Up inbox; max 1 email per person per day, max EFCAP a day from here (hot lane). */
var EFD=[0,1,3,5,7],EFCAP=10,EFN=['فهمنا وضعك + الخطوة','سؤال أيوه/لا','قصة حقيقية','تكلفة الانتظار','أقفل ملفك؟'];
function hHot(x){return x.s.p>=50}
function hCtx(c,s,of){var big=c.segment=='medium'||c.segment=='classA',k=cPick(c,s,of);if(k=='nego'||k=='free'||k=='tool'||k=='pack')k=big?'call':c.segment=='small'?'small':'bundle';
  var step={order:'تكمّل طلبك',call:'جلسة 15 دقيقة مع أستاذ محمد مبارك، مؤسس Mind Up',small:'جلسة «'+(s.p>=45?'خطة نمو العملاء':'خريطة اتجاه البيزنس')+'» مع '+(cFounder(c,s)?'أستاذ محمد مبارك':'أستاذ أحمد حسن'),bundle:'«'+(cGrowth(s.con)?'حزمة جذب العملاء وزيادة المبيعات':'حزمة البداية')+'»، تبدأ بيها الليلة'}[k];
  var con=s.con||cProblem(c)||'';
  return{big:big,k:k,nm:cName(c),biz:dg(c,'البزنس')||c.company||'',P:con?'«'+con+'»':(big?'النقطة الواقفة قدامكم':'النقطة الواقفة قدامك'),step:step,lk:cLink(k,c,s),sl:cSlotsText(c,s),it:cIntro(c,s),dx:isDx(c),T:function(a,b){return big?b:a}}}
function hWA(v,c,s,of){var h=hCtx(c,s,of);h.step=h.step.replace('مع أستاذ أحمد حسن','معاي أنا');var T=h.T,O=cHi(c)+T('\nمعاك','\nمعاكم')+' أحمد حسن من Mind Up.\n\n'+h.it+'\n\n';
  if(v==1)return O+T('خليني أكون صريح معاك: ','بكون صريح معاكم: ')+h.P+T(' ما بتتحل براها. كل أسبوع بتفضل فيهو زي ما هي، في عملاء بيسألوا وبيمشوا لزول تاني جاهز أكتر، وقروش كان المفروض تكون في جيبك.',' ما بتتحل براها. كل شهر بتفضل فيهو، الفرق بينكم وبين المنافس الجاهز بيكبر، والتكلفة بتظهر في المبيعات قبل ما تظهر في التقارير.')+
    '\n\n'+T('إنت أصلاً عملت الخطوة الأصعب لمن ','إنتو أصلاً عملتوا الخطوة الأصعب لمن ')+(h.dx?T('عملت التشخيص','عملتوا التشخيص'):T('تواصلت معانا','تواصلتوا معانا'))+'. الوقوف هنا هو الحاجة الوحيدة البتكلّف.\n\nالخطوة الجاية: '+h.step+'\n'+h.lk+'\n\n'+(h.sl?h.sl+'\n':'')+T('رد عليّ بكلمة «جاهز» وأنا برتّب ليك الباقي النهارده 🌷','ردوا بكلمة «جاهزين» ونثبّت ليكم الموعد النهارده 🌷');
  if(v==2)return O+'سؤال واحد، ومحتاج إجابة واضحة: '+T('إنت جاد تحل ','إنتو جادين تحلّوا ')+h.P+' الشهر ده؟\n\n✅ لو أيوه: '+T('رد «أيوه» وبثبّت ليك ','ردوا «أيوه» ونثبّت ليكم ')+h.step+' النهارده.\n❌ لو لا: '+T('رد «لا» وما بزعجك تاني، وعد.','ردوا «لا» وما بنزعجكم تاني، وعد.')+'\n\nالإجابتين ما فيهم مشكلة. الحاجة الوحيدة الغلط إنو الموضوع يفضل معلّق شهر تاني.';
  return O+T('ما حطوّل عليك. ده الحل المناسب لوضعك بالظبط: ','ما حنطوّل عليكم. ده الحل المناسب لوضعكم بالظبط: ')+h.step+'\n'+h.lk+'\n\n'+
    (h.sl?h.sl+'\nأستاذ محمد بيشتغل بنفسو مع كل عميل، فالمواعيد دي بتتقفل أول بأول.\n':h.k=='order'?'طلبك محفوظ. لو وقفت في التحويل أرسل لي صورة الإشعار هنا وبأكّد ليك في دقايق.\n':'اعملها الليلة، ولو وقفت في أي حتة أرسل لي هنا وبحلّها معاك في دقيقة.\n')+'\nمستني ردك اليوم 🌷'}
function hEM(n,c,s,of){var h=hCtx(c,s,of),T=h.T,L=jLinks(),G='سلام '+h.nm+'،\n\n',SIG='\n\nوليد\nمدير المبيعات، Mind Up\nواتساب: '+L.wa.replace('https://','');
  var st=FST[{co:'factory',sm:'door',fr:'m18'}[fuSeg(c)]];
  if(n==1)return{su:h.nm+'، '+(s.con?'«'+s.con+'» ممكن تتحل الشهر ده':'الخطوة الجاية لـ'+(h.biz||T('مشروعك','شركتكم'))),body:'السلام عليكم ورحمة الله وبركاته '+h.nm+'،\n\nمعاك وليد، مدير المبيعات في Mind Up.\n\n'+h.it+'\n\n'+T('والحل ما محتاج شهور. محتاج خطوة واحدة صح تبدأ بيها الأسبوع ده: ','والحل ما محتاج شهور. محتاج خطوة واحدة صح تبدؤوا بيها الأسبوع ده: ')+h.step+'\n'+h.lk+'\n\n'+(h.sl?h.sl+'\n':'')+T('رد على الإيميل ده بكلمة «جاهز» وبنرتّب الباقي معاك اليوم.','ردوا على الإيميل ده بكلمة «جاهزين» ونرتّب الباقي معاكم اليوم.')+SIG};
  if(n==2)return{su:'سؤال واحد بس، '+h.nm,body:G+'إيميل قصير: '+T('إنت جاد تحل ','إنتو جادين تحلّوا ')+h.P+' الشهر ده؟\n\n'+T('رد بكلمة واحدة:','ردوا بكلمة واحدة:')+'\n«أيوه»: '+T('وبنثبّت ليك ','ونثبّت ليكم ')+h.step+' خلال 24 ساعة.\n«لا»: '+T('وما برسل ليك تاني في الموضوع ده.','وما برسل ليكم تاني في الموضوع ده.')+'\n\nالإجابة الوحيدة الغلط هي «بعدين»، لأنو «بعدين» دي هي الخلّت '+h.P+' قاعدة لحدي هسه.'+SIG};
  if(n==3)return{su:T('القصة دي شبه وضعك يا ','القصة دي شبه وضعكم يا ')+h.nm,body:G+st[0]+'\n\n'+st[1]+'\n\n'+st[2]+'\n\n'+T('ونفس الشي ممكن يكون حاصل عندك مع ','ونفس الشي ممكن يكون حاصل عندكم مع ')+h.P+T('. الفرق إنك هسه عارف.','. الفرق إنكم هسه عارفين.')+'\n\nالخطوة: '+h.step+'\n'+h.lk+SIG};
  if(n==4)return{su:T('كم كلّفك الأسبوع الفات؟','كم كلّفكم الأسبوع الفات؟'),body:G+T('من أول إيميل رسلتو ليك عدّى أسبوع تقريباً. في الأسبوع ده ','من أول إيميل رسلتو ليكم عدّى أسبوع تقريباً. في الأسبوع ده ')+h.P+T(' كانت لسه شغالة: غالباً في عملاء سألوا وما اشتروا، وقرارات اتاخدت من غير أرقام. ما بقول ليك الرقم كم، إنت عارفو أكتر مني.',' كانت لسه شغالة: غالباً في عملاء سألوا وما اشتروا، وقرارات اتاخدت من غير أرقام. ما بقول ليكم الرقم كم، إنتو عارفينو أكتر مني.')+
    '\n\nالسؤال الحقيقي ما «نبدأ ولا لا». السؤال: «نخسر كم أسبوع تاني قبل ما نبدأ؟»\n\n'+h.step+':\n'+h.lk+'\n\n'+(h.sl?h.sl:'')+SIG};
  return{su:'أقفل ملفك يا '+h.nm+'؟',body:G+T('رسلت ليك 4 إيميلات وما وصلني رد، فغالباً واحد من تلاتة:','رسلت ليكم 4 إيميلات وما وصلني رد، فغالباً واحد من تلاتة:')+'\n1) الوقت ما مناسب هسه.\n2) '+T('لقيت حل تاني (وده كويس، بالتوفيق).','لقيتوا حل تاني (وده كويس، بالتوفيق).')+'\n3) '+T('لسه عايز تحل ','لسه عايزين تحلّوا ')+h.P+' بس الإيميلات ضاعت وسط الزحمة.\n\n'+T('رد برقم واحد بس (1 أو 2 أو 3). لو ما وصلني رد، بقفل ملفك عندي وما برسل ليك تاني في الموضوع ده.','ردوا برقم واحد بس (1 أو 2 أو 3). لو ما وصلني رد، بقفل الملف عندي وما برسل ليكم تاني في الموضوع ده.')+'\n\nولو 3، دي الخطوة:\n'+h.lk+SIG}}
function efState(x){var e=x.ef||{n:0},n=e.n+1,gap=n>1&&n<=5?EFD[n-1]-EFD[n-2]:0,days=e.last?Math.floor((Date.now()-new Date(e.last).getTime())/864e5):99;return{n:n,done:n>5,due:n<=5&&days>=gap,wait:Math.max(0,gap-days)}}
function cOpen(x,redraw,next,mode){var c=x.c,s=x.s,of=x.of,fu=x.fu,ck=fu&&fu.due?fuKey(fu.next,c,s):(!fu&&c.next_follow_up&&c.next_follow_up<today()&&!s.o&&cNoData(c,s)?'late':cPick(c,s,of)),msg=cFill(ck,c,s,fu),warm=!s.o,noMail=s.em48||s.fu,big=c.segment=='medium'||c.segment=='classA',hot=hHot(x),hv=hot&&!(fu&&fu.due)?1:0,ES=efState(x),XX=x.X||{},emT=(XX.act&&XX.act[c.id]||{}).emToday,efT=XX.efToday||0;if(hv)msg=hWA(1,c,s,of);
  modal(esc(c.name)+' · <span class="num">'+s.p+'%</span>','<p><b>العرض الجاي:</b> '+esc(of.t)+' · القيمة المتوقعة <span class="num">'+money(Math.round(s.ev))+'</span></p>'+
    '<div class="card" style="margin:8px 0;padding:10px 12px;font-size:13px"><b>ليه '+s.p+'%؟</b><ul style="margin:4px 18px 8px 0;padding:0">'+s.why.map(function(w){return '<li>'+esc(w)+'</li>'}).join('')+'</ul><b>معلومات العميل</b><div style="display:grid;grid-template-columns:auto 1fr;gap:2px 10px;margin-top:4px">'+cInfo(c,s,x.X).map(function(r){return '<span class="dim">'+esc(r[0])+'</span><span>'+esc(String(r[1]))+'</span>'}).join('')+'</div></div>'+(s.v?'<p style="font-size:13px">🧭 في الموقع: '+esc(s.v.stage)+' · '+s.v.views+' صفحة · '+dur(s.v.dur)+'</p>':'')+
    (big?'<p class="chip a" style="margin:6px 0">شركة '+esc(L.seg[c.segment])+': راجع الرسالة بنفسك قبل ما تمشي</p>':'')+
    (fu?'<p class="chip b" style="margin:6px 0">في رحلة المتابعة (مسار '+FUTN[fu.tr||'warm']+') · '+(fu.next>5?'خلصت كل اللمسات':'الرسالة الجاية '+fu.next+' من 5'+(fu.due?' (النهارده)':''))+'</p>':'')+
(hot?'<div class="card" style="margin-top:10px;padding:12px;border-color:#ff6b4a;box-shadow:0 0 0 1px #ff6b4a inset"><b>🔥 عميل حار: ما تخليهو يبرد</b><div class="dim" style="font-size:12px;margin-top:2px">اختار القناة. الرسايل مكتوبة من بياناتو هو (مشكلتو، نتيجتو، بزنسو) وفيها خطوة واحدة واضحة.</div>'+
      '<div class="ctabs" id="hch" style="margin-top:8px"><button class="ctab'+(mode!='em'?' on':'')+'" data-h="wa" type="button">💬 واتساب (3 خيارات)</button><button class="ctab'+(mode=='em'?' on':'')+'" data-h="em" type="button">✉️ إيميل: نظام الفولو أب '+(ES.done?'✓':(ES.n-1)+'/5')+'</button></div>'+
      '<div id="hwa"'+(mode=='em'?' hidden':'')+'><div class="ctabs" id="hvs">'+[[1,'💥 تكلفة الانتظار'],[2,'✅ أيوه ولا لا'],[3,'🎯 الخطوة مباشرة']].map(function(v){return '<button class="ctab'+(v[0]==hv?' on':'')+'" data-v="'+v[0]+'" type="button">'+v[1]+'</button>'}).join('')+'</div><div class="dim" style="font-size:12px">الرسالة بتنزل تحت في المربع، عدّلها لو عايز واضغط «واتساب ✓».</div></div>'+
      '<div id="hem"'+(mode=='em'?'':' hidden')+'>'+(!c.email?'<p class="chip r">ما عندو إيميل، استعمل واتساب</p>':ES.done?'<p class="chip g">خلصت الـ5 إيميلات. لو ما رد، ملفو بيتقفل ويرجع للرحلة العادية.</p>':
        '<div style="font-size:13px;line-height:1.9">'+EFN.map(function(t,i){var k=i+1;return '<span class="chip '+(k<ES.n?'g':k==ES.n?'a':'')+'" style="margin:2px">'+(k<ES.n?'✓ ':'')+k+'. '+t+' · يوم '+EFD[i]+'</span>'}).join('')+'</div>'+
        '<label class="fld" style="margin-top:8px">العنوان (إيميل '+ES.n+' من 5)<input class="in" id="hsu"></label><label class="fld">الإيميل من وليد<textarea class="in" id="hbd" rows="9"></textarea></label>'+
        (emT?'<p class="chip a">اتبعت ليهو إيميل النهارده. الإيميل الجاي بكرة (إيميل واحد في اليوم).</p>':!ES.due?'<p class="chip a">الإيميل '+ES.n+' موعدو بعد '+ES.wait+' يوم. ممكن ترسل واتساب هسه.</p>':efT>=EFCAP?'<p class="chip a">وصلنا '+EFCAP+' إيميلات متابعة حارة النهارده (حد الحارين). الباقي بكرة.</p>':'')+
        '<div style="margin-top:8px"><a class="btn pri" id="hes" target="_blank" rel="noopener" href="#">'+(ES.n==1?'ابدأ نظام الفولو أب: إيميل 1 من 5 ✉️':'ارسل إيميل '+ES.n+' من 5 ✉️')+'</a></div>'+
        '<p class="dim" style="font-size:12px;margin-top:6px">بيفتح Gmail من إيميل Mind Up جاهز، إنت تضغط Send. بعدها الإيميل الجاي بيطلع في تبويب «إيميلات الحارين النهارده» في يومو'+(s.fu?'، ومحرك الفولو أب بتاع الصباح بيشوف الإيميل ده وما بيرسل ليهو في نفس اليومين':'')+'.</p>')+'</div></div>':'')+
    '<div class="card" style="margin-top:10px;padding:10px 12px;border-color:var(--acc,#2bd67b);box-shadow:0 0 0 1px var(--acc,#2bd67b) inset"><b>⭐ الأنسب ليهو: '+esc(CT[ck].n)+'</b><div class="dim" style="font-size:13px;margin-top:2px">'+esc(cPickWhy(ck,c,s))+'</div></div>'+
    '<div class="ctabs" id="cks" style="margin-top:8px">'+Object.keys(CT).filter(function(k){return !CT[k].fu||fu}).map(function(k){return '<button class="ctab'+(k==ck?' on':'')+'" data-k="'+k+'">'+(k==ck?'⭐ ':'')+CT[k].n+'</button>'}).join('')+'</div>'+
    '<label class="fld" style="margin-top:8px">السكربت من أحمد حسن (عدّلو قبل ما ترسل)<textarea class="in" id="cm" rows="10">'+esc(msg)+'</textarea></label>'+
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><button class="btn sm" id="csv" type="button">احفظ كقالب للنوع ده</button><button class="btn sm" id="crs" type="button">رجّع الأصلي</button></div>'+
    (cFounder(c,s)?'<div class="card" style="margin-top:10px;padding:12px"><b>📅 العميل أكّد موعد؟</b><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><select class="in" id="cbk" style="flex:1;min-width:180px">'+cSlots(10).map(function(t){return '<option value="'+t+'">'+esc(cSlotLabel(t))+'</option>'}).join('')+'</select><button class="btn sm pri" id="cbb" type="button">ثبّت الموعد</button></div><p class="dim" style="font-size:12px;margin-top:6px">بيتسجّل في سجل العميل، وبيختفي من المواعيد في الرسايل الجاية، وبيفتح ليك الكالندر عشان تحفظو.</p></div>':'')+
    (warm&&!fu?'<div class="card" style="margin-top:10px;padding:12px"><b>رحلة المتابعة: مسار '+FUTN[fuTrack(c,s)]+' ('+s.p+'%)</b> <span class="dim" style="font-size:13px">'+{hot:'العرض طوالي، وبعدو متابعة قريبة (يوم 1، 3، 5، 7).',warm:'سؤال وقيمة أول، وبعدها العرض (يوم 3، 7، 14، 30).',cold:(isDx(c)||s.con?'دليل مجاني لنقطتو، أداة، ورشة، وبعدها العرض':'رابط التشخيص المجاني أول، أداة، ورشة، وتذكير بالتشخيص')+' (يوم 4، 10، 20، 35).'}[fuTrack(c,s)]+'</span>'+(s.fu?'<p class="dim" style="font-size:12px;margin-top:4px">هو أصلاً جوه محرك الفولو أب بالإيميل.</p>':'')+'<div style="margin-top:8px"><button class="btn sm pri" id="cjn" type="button">دخّلو رحلة المتابعة</button></div></div>':'')+
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">'+(c.phone?'<a class="btn pri wa" id="cw" target="_blank" rel="noopener" href="#">واتساب ✓</a>':'')+
    (c.email&&!noMail?'<a class="btn" id="ce" target="_blank" rel="noopener" href="#">إيميل ✉️</a>':'')+'<a class="btn" href="#/contact/'+c.id+'">ملف العميل</a></div>'+
    (c.email&&noMail?'<p class="dim" style="font-size:12px;margin-top:6px">الإيميل مقفول هنا: '+(s.em48?'اتبعت ليهو إيميل آخر 48 ساعة.':'هو جوه محرك الفولو أب وبيجيهو إيميل يومي.')+' استعمل واتساب.</p>':'')+
    (!c.phone&&!(c.email&&!noMail)?'<p class="chip r" style="margin-top:8px">ما عندو رقم ولا إيميل متاح</p>':'')+
    '<p class="dim" style="font-size:12px;margin-top:10px">لمن تضغط واتساب أو إيميل بيتسجّل في سجل النشاط، والمتابعة الجاية بتتحط بعد يومين.</p>',function(mm,close){
    function done(kind){var t=$('#cm',mm).value,tn=fu&&fu.due&&ck=='fu'?fu.next:0;DB.insert('activities',{contact_id:c.id,entity:'contact',entity_id:c.id,action:kind,summary:(kind=='email'?'✉️ ':'💬 ')+(hv&&kind=='whatsapp'?'🔥 حار [HW:'+hv+'] ':'')+(tn?'رحلة المتابعة [FU:'+tn+'] ':'فرص الإغلاق ')+'('+s.p+'%): '+t.slice(0,300),actor:USER&&USER.email||'demo'}).catch(function(){});
      var DD=FUDT[fu&&fu.tr||'warm'],gap=tn?(tn<5?DD[tn]-DD[tn-1]:30):2,up={next_follow_up:addDays(today(),gap)};if(c.stage=='lead')up.stage='contacted';DB.update('contacts',c.id,up).then(function(){Object.assign(c,up)}).catch(function(){});s.em48=s.em48||kind=='email';
      if(tn){fu.n=tn;fu.next=tn+1;fu.due=false}toast(tn?'رسالة '+tn+' من 5 اتسجّلت ✓ الجاية بعد '+gap+' يوم':'اتسجّل ✓ المتابعة الجاية بعد يومين');setTimeout(function(){close();redraw();if(next)next()},400)}
    $$('#hch .ctab',mm).forEach(function(b){b.onclick=function(){$$('#hch .ctab',mm).forEach(function(z){z.classList.toggle('on',z==b)});$('#hwa',mm).hidden=b.dataset.h!='wa';$('#hem',mm).hidden=b.dataset.h!='em'}});
    $$('#hvs .ctab',mm).forEach(function(b){b.onclick=function(){hv=+b.dataset.v;$$('#hvs .ctab',mm).forEach(function(z){z.classList.toggle('on',z==b)});$$('#cks .ctab',mm).forEach(function(z){z.classList.remove('on')});$('#cm',mm).value=hWA(hv,c,s,of);$('#cm',mm).scrollIntoView({block:'center',behavior:'smooth'})}});
    var hsu=$('#hsu',mm);if(hsu){var E0=hEM(ES.n,c,s,of);hsu.value=E0.su;$('#hbd',mm).value=E0.body}
    var hes=$('#hes',mm);if(hes){if(emT||!ES.due||efT>=EFCAP){hes.classList.remove('pri');hes.setAttribute('aria-disabled','true');hes.style.opacity=.5}
      hes.onclick=function(ev){if(emT||!ES.due||efT>=EFCAP){ev.preventDefault();toast(emT?'اتبعت ليهو إيميل النهارده، الجاي بكرة':!ES.due?'الإيميل ده موعدو بعد '+ES.wait+' يوم':'وصلنا حد إيميلات الحارين النهارده');return}
        var x2={to:c.email,su:$('#hsu',mm).value,body:$('#hbd',mm).value};hes.href=MOB?mailtoUrl(x2):jGmail(x2);if(MOB)hes.removeAttribute('target');var n=ES.n;
        DB.insert('activities',{contact_id:c.id,entity:'contact',entity_id:c.id,action:'email',summary:'✉️ فولو أب حار [EF:hot:'+n+'] ('+s.p+'%): '+x2.su,actor:USER&&USER.email||'demo'}).catch(function(){});
        var up={next_follow_up:addDays(today(),n<5?EFD[n]-EFD[n-1]:30)};if(c.stage=='lead')up.stage='contacted';DB.update('contacts',c.id,up).then(function(){Object.assign(c,up)}).catch(function(){});
        x.ef={n:n,last:new Date().toISOString()};if(XX.act){(XX.act[c.id]=XX.act[c.id]||{}).emToday=true}XX.efToday=efT+1;s.em48=true;
        toast(n<5?'إيميل '+n+' من 5 اتسجّل ✓ الجاي بعد '+(EFD[n]-EFD[n-1])+' يوم':'آخر إيميل اتسجّل ✓');setTimeout(function(){close();redraw();if(next)next()},400)}}
    $$('#cks .ctab',mm).forEach(function(b){b.onclick=function(){hv=0;ck=b.dataset.k;$$('#cks .ctab',mm).forEach(function(z){z.classList.toggle('on',z==b)});$('#cm',mm).value=cFill(ck,c,s,fu)}});
    $('#csv',mm).onclick=function(){if(hv){toast('رسايل الحار بتتكتب من بيانات كل عميل، عدّلها هنا وارسلها');return}if(ck=='fu'){toast('رسايل الرحلة بتتغير حسب العميل، عدّلها هنا وارسلها');return}var t=$('#cm',mm).value,n=cName(c),ln=cLink(ck,c,s),cn=s.con?' بخصوص «'+s.con+'»':'';
      var it=cIntro(c,s);if(it)t=t.split(it).join('{الفهم}');var sl=cSlotsText(c,s);if(sl)t=t.split(sl).join('{المواعيد}');t=t.split(cOwner(c,s)).join('{المسؤول}');if(ln)t=t.split(ln).join('{الرابط}');if(cn)t=t.split(cn).join('{الاختناق}');if(n)t=t.split(n).join('{الاسم}');
      try{localStorage.setItem('mu_ct_'+ck,t);toast('اتحفظ ✓ القالب ده بيطلع لكل «'+CT[ck].n+'»')}catch(e){toast('ما قدرت أحفظ في الجهاز ده')}};
    $('#crs',mm).onclick=function(){try{localStorage.removeItem('mu_ct_'+ck)}catch(e){}$('#cm',mm).value=cFill(ck,c,s,fu);toast('رجع القالب الأصلي')};
    var bb=$('#cbb',mm);if(bb)bb.onclick=function(){var t=+$('#cbk',mm).value;if(!t)return;var iso=new Date(t).toISOString(),lab=cSlotLabel(t);
      DB.insert('activities',{contact_id:c.id,entity:'contact',entity_id:c.id,action:'meeting',summary:'📅 جلسة مع أستاذ محمد مبارك: '+lab+' [slot:'+iso+']',actor:USER&&USER.email||'demo'}).catch(function(){});
      var up={next_follow_up:new Date(t).toLocaleDateString('en-CA',{timeZone:TZ})};if(['lead','contacted'].indexOf(c.stage)>-1)up.stage='diagnosis';
      DB.update('contacts',c.id,up).then(function(){Object.assign(c,up)}).catch(function(){});CBUSY.push([t-30*6e4,t+60*6e4]);
      var f=function(x){return new Date(x).toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'')};
      window.open('https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent('جلسة Mind Up · '+(c.name||''))+'&dates='+f(t)+'/'+f(t+45*6e4)+'&details='+encodeURIComponent((c.phone?'واتساب: +'+normPhone(c.phone)+'\n':'')+'من فرص الإغلاق'),'_blank','noopener');
      toast('اتثبّت ✓ '+lab);setTimeout(function(){close();redraw()},400)};
    var j=$('#cjn',mm);if(j)j.onclick=function(){j.disabled=true;fuEnroll([x],null,function(){close();redraw()})};
    var w=$('#cw',mm);if(w)w.onclick=function(){w.href=wa(c.phone,$('#cm',mm).value);done('whatsapp')};
    var e=$('#ce',mm);if(e)e.onclick=function(){var x2={to:c.email,su:'Mind Up · '+(c.name||'').split(' ')[0],body:$('#cm',mm).value};e.href=MOB?mailtoUrl(x2):gmailUrl(x2);if(MOB)e.removeAttribute('target');done('email')}})}

/* ───────── customer journey after a purchase / workshop / free booklet: upsell + cross-sell touches on a schedule (Hormozi ascension: win first, then the next step),
   plus a weekly offer (Thursday: individuals & freelancers, Friday: small businesses). The founder presses Send; each send is logged with a [J:…] tag so it never repeats.
   Email goes from the Mind Up inbox (Gmail authuser), max 10 a day here (client lane of the 80/day cap), never twice in 48h, never to do-not-contact; diagnosis-engine people get WhatsApp. */
var JCAP=10;
function offerLive(){var o=(window.MU||{}).workshopOffers;return !!(o&&o.until&&Date.now()<new Date(o.until).getTime())}
function jLinks(){var S=(C.siteUrl||'https://mindupagency249-rgb.github.io/mind-up/site/').replace(/\/?$/,'/'),R=S.replace(/site\/$/,'');
  return{offer:S+'workshop/offer/',start:S+'pay/?item=bundle-start',growth:S+'pay/?item=bundle-growth',course:S+'pay/?item=course',free:S+'books/free/',ws:R+'ws/',bdb:S+'small/#bdb',cgb:S+'small/#cgb',co:S+'companies/',wa:'https://wa.me/'+(C.whatsapp||'249119744949')}}
function jq(u,t){return u+(u.indexOf('?')>-1?'&':'?')+'src=journey-'+t}
var JT={
 attend:{n:'حضر الورشة',T:[
  [0,'شكراً + عروض الحضور',function(n,L){return['شكراً إنك حضرت الليلة 🙏','سلام '+n+'،\n\nشكراً إنك كنت معانا في الورشة. أهم حاجة هسي: طبّق خطوة وحدة من الاتعلمتو الليلة قبل ما تنوم.\n\nوعشان إنت حضرت، فتحنا ليك عروض خاصة بالحضور لفترة قصيرة:\n'+jq(L.offer,'attend0')+'\n\nفريق Mind Up']},offerLive],
  [1,'خطوة تطبّقها + الكورس',function(n,L){return['خطوة وحدة تجيب ليك أول عميل الأسبوع ده','سلام '+n+'،\n\nسؤال سريع: طبّقت الخطوة من الورشة؟ لو لسه، ابدأ بيها النهارده، 20 دقيقة بس.\n\nولو عايز النظام كامل خطوة بخطوة، كورس «ماكينة جذب العملاء»:\n'+jq(L.course,'attend1')+'\n\nفريق Mind Up']}],
  [2,'آخر فرصة للعروض',function(n,L){return['عروض الحضور بتقفل الليلة','سلام '+n+'،\n\nتذكير بس: عروض حضور الورشة بتقفل الليلة الساعة 12. بعدها بترجع الأسعار العادية.\n'+jq(L.offer,'attend2')+'\n\nفريق Mind Up']},offerLive],
  [7,'جلسة BDB / اجتماع',function(n,L,c){var big=c.segment=='medium'||c.segment=='classA';return[big?'15 دقيقة عن نمو شركتكم؟':'عايز نشوف بيزنسك سوا؟','سلام '+n+'،\n\nبعد الورشة، لو حاسي إنك محتاج زول يشوف بيزنسك ويديك اتجاه واضح، '+(big?'خلينا نتكلم 15 دقيقة عن وضعكم:\n'+jq(L.co,'attend7'):'جلسة «خريطة اتجاه البيزنس» معمولة ليك:\n'+jq(L.bdb,'attend7'))+'\n\nفريق Mind Up']}],
  [14,'دعوة الورشة الجاية',function(n,L){return['ورشة الأربعاء الجاي','سلام '+n+'،\n\nعندنا ورشة جديدة الأربعاء الساعة 8 مساءً. التسجيل هنا:\n'+jq(L.ws,'attend14')+'\n\nفريق Mind Up']}]]},
 noshow:{n:'سجّل وما حضر',T:[
  [0,'فاتتك + هدية',function(n,L){return['فاتتك الورشة؟ عندك هدية','سلام '+n+'،\n\nلاحظنا إنك سجّلت وما قدرت تحضر، عادي بتحصل. عشان ما يفوتك المحتوى، ده دليل مجاني فيه أهم الخطوات:\n'+jq(L.free,'noshow0')+'\n\nوالورشة الجاية الأربعاء:\n'+jq(L.ws,'noshow0')+'\n\nفريق Mind Up']}],
  [3,'الحزمة بـ 9$',function(n,L){return['الكتيبات كلها بـ 9 دولار','سلام '+n+'،\n\nلو عايز تبدأ براك بدون ما تنتظر ورشة: حزمة البداية فيها 15 كتيب وورشتين مسجّلتين، بـ 9 دولار بس:\n'+jq(L.start,'noshow3')+'\n\nفريق Mind Up']}]]},
 booklet:{n:'أخد الكتيب المجاني',T:[
  [1,'قريت الكتيب؟',function(n,L){return['قريت الدليل؟ ابدأ من هنا','سلام '+n+'،\n\nالدليل طويل شوية، فلو ما عندك وقت ابدأ بالجزء الأول بس وطبّق التمرين الفيهو الليلة. ده بيفرق معاك أكتر من قراية الكتاب كلو.\n\nلو عندك سؤال رد على الإيميل ده.\n\nفريق Mind Up']}],
  [3,'الحزمة بـ 9$',function(n,L){return['الخطوة الجاية بعد الدليل','سلام '+n+'،\n\nلو عجبك الدليل، حزمة البداية فيها 15 كتيب بنفس الطريقة (خطوات تطبّقها الليلة) وورشتين مسجّلتين، بـ 9 دولار:\n'+jq(L.start,'booklet3')+'\n\nفريق Mind Up']}],
  [7,'دعوة الورشة',function(n,L){return['ورشة مجانية الأربعاء','سلام '+n+'،\n\nعندنا ورشة مجانية الأربعاء 8 مساءً، بنطبّق فيها الكلام ده على بيزنسات حقيقية. التسجيل:\n'+jq(L.ws,'booklet7')+'\n\nفريق Mind Up']}],
  [14,'الكورس',function(n,L){return['النظام كامل في كورس واحد','سلام '+n+'،\n\nلو عايز تجيب عملاء بنظام ثابت بدل الحظ، ورشة «نظام جذب العملاء والإيراد» (3 أيام) فيها النظام كامل:\n'+jq(L.course,'booklet14')+'\n\nفريق Mind Up']}]]},
 bundle:{n:'اشترى حزمة',T:[
  [2,'بدأت؟ (أول نتيجة)',function(n,L){return['بدأت بأنهي كتيب؟','سلام '+n+'،\n\nسؤال واحد: بدأت بأنهي كتيب؟ لو لسه، ابدأ بـ «أساسيات المبيعات الحديثة» وطبّق تمرين «اعملها الليلة». رد علينا وقول لينا حصل شنو.\n\nفريق Mind Up']}],
  [5,'الكورس (cross-sell)',function(n,L){return['الكتيبات + النظام كامل','سلام '+n+'،\n\nالكتيبات بتديك الخطوات، والكورس بيربطها ليك في نظام واحد يجيب عملاء كل أسبوع، ومعاك فيهو خطوة بخطوة:\n'+jq(L.course,'bundle5')+'\n\nفريق Mind Up']}],
  [10,'جلسة BDB (upsell)',function(n,L,c){var big=c.segment=='medium'||c.segment=='classA';return['عايز زول يشوف بيزنسك؟','سلام '+n+'،\n\nلو طبّقت الكتيبات وعايز خطة على مقاس بيزنسك إنت، '+(big?'خلينا نتكلم 15 دقيقة:\n'+jq(L.co,'bundle10'):'جلسة «خريطة اتجاه البيزنس» معمولة لكده:\n'+jq(L.bdb,'bundle10'))+'\n\nفريق Mind Up']}],
  [21,'رأيك + ترشيح',function(n,L){return['محتاجين رأيك في دقيقة','سلام '+n+'،\n\nالكتيبات فادتك في شنو؟ سطر واحد بيفرق معانا كتير. ولو في صاحب مشروع تعرفو محتاج الكلام ده، رشّحنا ليهو.\n\nفريق Mind Up']}]]},
 course:{n:'اشترى الكورس',T:[
  [3,'أول نتيجة',function(n,L){return['طبّقت أول خطوة من الكورس؟','سلام '+n+'،\n\nأهم حاجة في الكورس أول نتيجة. طبّقت أول خطوة؟ رد علينا بالحصل، ولو وقفت في حتة قول لينا.\n\nفريق Mind Up']}],
  [10,'جلسة BDB / CGB',function(n,L){return['الخطوة الجاية بعد الكورس','سلام '+n+'،\n\nلو عايز نطبّق النظام على بيزنسك إنت بالظبط، عندنا جلستين: «خريطة اتجاه البيزنس» و«خطة نمو العملاء»:\n'+jq(L.bdb,'course10')+'\n\nفريق Mind Up']}],
  [21,'رأيك + ترشيح',function(n,L){return['محتاجين رأيك في دقيقة','سلام '+n+'،\n\nالكورس غيّر شنو عندك؟ سطر واحد بيفرق معانا. ولو في زول محتاجو، رشّحنا ليهو.\n\nفريق Mind Up']}]]}};
var JW={4:{n:'عرض الخميس: أفراد وفريلانسرز',seg:/^(starter|freelancer|other|)$/,f:function(n,L){return['عرض الخميس 🎁','سلام '+n+'،\n\nعرض الأسبوع للأفراد والفريلانسرز: ابدأ بحزمة جذب العملاء وزيادة المبيعات، 15 كتيب وورشتين مسجّلتين بـ 9 دولار:\n'+jq(L.growth,'thu')+'\n\nفريق Mind Up']}},
  5:{n:'عرض الجمعة: المشاريع الصغيرة',seg:/^small$/,f:function(n,L){return['لأصحاب المشاريع: خطوة الأسبوع ده','سلام '+n+'،\n\nلو بيزنسك واقف في نفس المكان، جلسة «خريطة اتجاه البيزنس» بتطلّعك بخطة واضحة لـ 90 يوم. الأماكن محدودة كل أسبوع:\n'+jq(L.bdb,'fri')+'\n\nفريق Mind Up']}}};
function jDay(){return new Date(today()+'T12:00:00Z').getUTCDay()}
function jGmail(x){return 'https://mail.google.com/mail/?authuser=mindupagency249@gmail.com&view=cm&fs=1&to='+encodeURIComponent(x.to||'')+'&su='+encodeURIComponent(x.su)+'&body='+encodeURIComponent(x.body)}

function pJourney(m){var since=new Date(Date.now()-75*864e5).toISOString();
  return Promise.all([DB.list('contacts',{order:['created_at',false],limit:10000}),DB.list('orders',{order:['created_at',false],limit:5000}),
    DB.list('event_registrations',{limit:10000}).catch(function(){return []}),
    DB.list('activities',{select:'contact_id,action,summary,created_at',gte:['created_at',since],order:['created_at',false],limit:30000}).catch(function(){return []})]).then(function(r){
  var CS={},Lk=jLinks(),td=today(),now=Date.now();r[0].forEach(function(c){CS[c.id]=c});
  var done={},last48={},wk={},sentToday=0,h48=now-48*36e5;
  r[3].forEach(function(a){var s=a.summary||'',mt=s.match(/\[J:([a-z0-9:]+)\]/);if(mt){(done[a.contact_id]=done[a.contact_id]||{})[mt[1]]=1;if(/^wk:/.test(mt[1])&&now-new Date(a.created_at)<6*864e5)wk[a.contact_id]=1;
      if(a.action=='email'&&kday(a.created_at)==td)sentToday++}
    if(a.action=='email'&&new Date(a.created_at)>h48)last48[a.contact_id]=1});
  /* who is in which track, and since when */
  var P={};function add(cid,tr,ts,extra){var c=CS[cid];if(!c||c.do_not_contact||!ts)return;var k=cid+'|'+tr;if(P[k]&&P[k].ts>=ts)return;P[k]=Object.assign({c:c,tr:tr,ts:ts},extra||{})}
  r[1].forEach(function(o){if(!o.contact_id||['confirmed','delivered'].indexOf(o.status)<0)return;var ts=o.delivered_at||o.created_at;
    if(/^bundle/.test(o.product_id||''))add(o.contact_id,'bundle',ts,{item:o.product_name});else if(o.product_id=='course')add(o.contact_id,'course',ts,{item:o.product_name})});
  r[2].forEach(function(g){var evd=(g.event_id||'').replace(/^ws-/,'');if(g.status=='attended')add(g.contact_id,'attend',g.attended_at||(evd+'T18:00:00Z'),{item:g.event_name});
    else if(g.status=='registered'&&/^\d{4}-\d{2}-\d{2}$/.test(evd)&&evd<td)add(g.contact_id,'noshow',evd+'T20:00:00Z',{item:g.event_name})});
  r[0].forEach(function(c){if(/^free-booklet/.test(c.source||''))add(c.id,'booklet',c.created_at)});
  var ALL=Object.keys(P).map(function(k){return P[k]});
  /* a buyer leaves the lower tracks: no booklet/no-show touches for someone who already bought */
  var bought={};ALL.forEach(function(x){if(x.tr=='bundle'||x.tr=='course')bought[x.c.id]=1});
  ALL=ALL.filter(function(x){return !(bought[x.c.id]&&(x.tr=='booklet'||x.tr=='noshow'))});
  ALL.forEach(function(x){var dd=Math.floor((new Date(td+'T12:00:00Z')-new Date(kday(x.ts)+'T12:00:00Z'))/864e5),T=JT[x.tr].T,due=null;x.days=dd;
    for(var i=T.length-1;i>=0;i--)if(T[i][0]<=dd&&(!T[i][3]||T[i][3]())){if(dd-T[i][0]<=4)due=i;break}
    var key=due==null?null:x.tr+':d'+T[due][0];x.done=due!=null&&done[x.c.id]&&done[x.c.id][key];x.due=due!=null&&!x.done?{i:due,key:key,t:T[due]}:null;
    var nx=T.filter(function(t){return t[0]>dd})[0];x.next=nx?{d:nx[0]-dd,t:nx[1]}:null});
  /* one touch per person per day: the most recent track wins */
  var per={},DUE=[];ALL.filter(function(x){return x.due}).sort(function(a,b){return b.ts>a.ts?1:-1}).forEach(function(x){if(!per[x.c.id]){per[x.c.id]=1;DUE.push(x)}});
  var wd=jDay(),W=JW[wd],WK=[];if(W){var seen={};ALL.forEach(function(x){var c=x.c;if(seen[c.id]||per[c.id]||wk[c.id])return;if(!W.seg.test(c.segment||''))return;seen[c.id]=1;WK.push({c:c,tr:'wk',w:W,key:'wk:'+td})})}
  var tab='due',left=Math.max(0,JCAP-sentToday);
  m.innerHTML=head('رحلة العميل','بعد الورشة أو الكتيب أو الشراء: كل عميل بيمشي في رحلة (نتيجة أولى، بعدها العرض الجاي). اللي عليهم الدور النهارده هنا، وإنت تضغط Send.')+
    '<div class="grid g4 sec">'+[[DUE.length,'عليهم الدور النهارده','رسالة وحدة لكل زول'],[W?WK.length:'—',W?W.n:'العرض الأسبوعي','الخميس والجمعة'],[left+' / '+JCAP,'إيميلات متبقية النهارده','من حد الـ 80 اليومي'],[ALL.length,'في الرحلات','كل المسارات']]
      .map(function(k){return '<div class="card kpi"><span class="l">'+k[1]+'</span><span class="v num">'+k[0]+'</span><span class="s">'+k[2]+'</span></div>'}).join('')+'</div>'+
    '<div class="ctabs" id="jt"></div><div class="card"><div class="list" id="jl"></div></div>'+
    '<p class="dim" style="font-size:11px;margin-top:8px">القواعد: الإيميل بيطلع من إيميل Mind Up، 10 في اليوم كحد أقصى من هنا، وما بيتبعت لزول اتبعت ليهو إيميل آخر 48 ساعة أو جوه محرك الفولو أب (ليهم واتساب). الممنوعين من التواصل ما بيظهروا. أي رسالة اتبعت ما بتتكرر.</p>';
  function rows(L2){return L2.map(function(x,i){var c=x.c,ti=x.tr=='wk'?x.w.n:x.due?x.due.t[1]:(x.next?'الجاي بعد '+x.next.d+' يوم: '+x.next.t:'خلص الرحلة');
    return '<div class="row'+(x.due||x.tr=='wk'?' click':'')+'" data-i="'+i+'"><span class="chip '+(x.tr=='bundle'||x.tr=='course'?'g':x.tr=='attend'?'b':x.tr=='wk'?'a':'')+'">'+(x.tr=='wk'?'عرض الأسبوع':JT[x.tr].n)+'</span><div class="grow"><div class="t">'+esc(c.name)+' <span class="dim" style="font-size:12px">· '+esc(L.seg[c.segment]||'')+'</span></div><div class="sub">'+esc(ti)+(x.tr!='wk'?' · يوم '+x.days:'')+(x.item?' · '+esc(x.item):'')+'</div></div>'+(x.due||x.tr=='wk'?'<button class="btn sm pri">جهّز</button>':'')+'</div>'}).join('')||'<div class="empty">ما في حد هنا النهارده ✓</div>'}
  function draw(){var kv=$$('.kpi .v',m);if(kv[2])kv[2].textContent=left+' / '+JCAP;if(kv[0])kv[0].textContent=DUE.length;var T2={due:['النهارده',DUE],wk:[W?W.n:'العرض الأسبوعي (الخميس/الجمعة)',WK],all:['كل الرحلات',ALL.slice().sort(function(a,b){return a.days-b.days})]};
    $('#jt').innerHTML=Object.keys(T2).map(function(k){return '<button class="ctab'+(k==tab?' on':'')+'" data-k="'+k+'">'+T2[k][0]+' <b>'+T2[k][1].length+'</b></button>'}).join('');
    $$('#jt .ctab').forEach(function(b){b.onclick=function(){tab=b.dataset.k;draw()}});var cur=T2[tab][1];
    $('#jl').innerHTML=tab=='wk'&&!W?'<div class="empty">العرض الأسبوعي بيظهر هنا يوم الخميس (أفراد وفريلانسرز) ويوم الجمعة (مشاريع صغيرة).</div>':rows(cur);
    $$('#jl .row.click').forEach(function(rw){rw.onclick=function(){jOpen(cur[+rw.dataset.i],Lk,{left:left,l48:last48},function(sent){if(sent)left=Math.max(0,left-1);var k=cur[+rw.dataset.i];DUE=DUE.filter(function(y){return y!==k});WK=WK.filter(function(y){return y!==k});draw()})}})}
  draw()})}
function jOpen(x,Lk,G,after){var c=x.c,n=(c.name||'').split(' ')[0],f=x.tr=='wk'?x.w.f:x.due.t[2],tag=x.tr=='wk'?x.key:x.due.key,ms=f(n,Lk,c),noMail=!c.email||G.l48[c.id]||isDx(c)||G.left<=0;
  modal(esc(c.name)+' · '+esc(x.tr=='wk'?x.w.n:x.due.t[1]),'<label class="fld">العنوان<input class="in" id="js" value="'+esc(ms[0])+'"></label><label class="fld">الرسالة<textarea class="in" id="jb" rows="9">'+esc(ms[1])+'</textarea></label>'+
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">'+(!noMail?'<a class="btn pri" id="je" target="_blank" rel="noopener" href="#">ابعت من إيميل Mind Up ✉️</a>':'')+(c.phone?'<a class="btn wa" id="jw" target="_blank" rel="noopener" href="#">واتساب</a>':'')+'<button class="btn" id="jk">تخطي</button></div>'+
    (noMail?'<p class="dim" style="font-size:12px;margin-top:6px">الإيميل مقفول: '+(!c.email?'ما عندو إيميل.':G.left<=0?'حد إيميلات النهارده كمل.':G.l48[c.id]?'اتبعت ليهو إيميل آخر 48 ساعة.':'جوه محرك الفولو أب.')+(c.phone?' استعمل واتساب.':'')+'</p>':'')+
    '<p class="dim" style="font-size:12px;margin-top:8px">لو Gmail فتح بإيميل تاني، بدّلو لـ mindupagency249 من فوق قبل Send.</p>',function(mm,close){
    function log(kind,skip){DB.insert('activities',{contact_id:c.id,entity:'contact',entity_id:c.id,action:skip?'note':kind,summary:(skip?'⏭️ اتخطّى: ':kind=='email'?'✉️ رحلة العميل: ':'💬 رحلة العميل: ')+$('#js',mm).value+' [J:'+tag+']',actor:USER&&USER.email||'demo'}).then(function(){rcClear()}).catch(function(){});
      toast(skip?'اتخطّى ✓':'اتسجّل ✓');setTimeout(function(){close();after(kind=='email'&&!skip)},300)}
    var e=$('#je',mm);if(e)e.onclick=function(){var y={to:c.email,su:$('#js',mm).value,body:$('#jb',mm).value};e.href=MOB?mailtoUrl(y):jGmail(y);if(MOB)e.removeAttribute('target');log('email')};
    var w=$('#jw',mm);if(w)w.onclick=function(){w.href=wa(c.phone,$('#jb',mm).value);log('whatsapp')};
    $('#jk',mm).onclick=function(){log('note',true)}})}

/* ───────── website visitors: live ticker, daily numbers, each visitor's path, and the behavior analyst (site_events from t.js) */
var PG={'/':'التشخيص المجاني','/index.html':'التشخيص المجاني','/diagnosis/':'التشخيص','/site/':'الرئيسية','/site/index.html':'الرئيسية','/site/pay/':'صفحة الدفع','/site/academy/':'الأكاديمية',
  '/site/workshop/':'الورشة المجانية','/site/workshop/offer/':'عرض الورشة','/site/small/':'المشاريع الصغيرة','/site/companies/':'صفحة الشركات','/site/thanks/':'شكراً (بعد الطلب)',
  '/site/books/free/':'الكتيب المجاني','/site/books/start/':'كتيب البداية','/site/books/growth/':'كتيب النمو','/site/books/sales-closing/':'كتيب المبيعات','/ws/':'تسجيل الورشة','/tools/':'الأدوات المجانية'};
function pgName(p){p=p||'/';if(PG[p])return PG[p];var t=p.match(/^\/tools\/([^/]+)/);if(t)return 'أداة: '+t[1];return p}
var OFFER=/\/(pay|academy|small|companies|workshop\/offer|books\/(start|growth|sales-closing))\//, DXP=/^\/(index\.html)?$|\/diagnosis\/|\/tools\//;
function dur(s){s=Math.round(s||0);return s<60?s+'ث':Math.floor(s/60)+'د'+(s%60?' '+s%60+'ث':'')}
function ago(ts){var s=(Date.now()-new Date(ts))/1000;return s<60?'هسي':s<3600?'قبل '+Math.round(s/60)+'د':s<86400?'قبل '+Math.round(s/3600)+' ساعة':fdate(ts)}
function devIc(x){return x=='mobile'?'📱':x=='tablet'?'📟':'💻'}
function srcName(s){var x=(s.src||s.ref||'').toLowerCase();if(!x)return 'مباشر / واتساب';if(/facebook|fb|m\.facebook|l\.facebook/.test(x))return 'فيسبوك';if(/instagram|ig/.test(x))return 'إنستغرام';
  if(/linkedin/.test(x))return 'لينكدإن';if(/tiktok/.test(x))return 'تيك توك';if(/google/.test(x))return 'قوقل';if(/mail/.test(x))return 'الإيميل';if(/t\.co|twitter|x\.com/.test(x))return 'X';return s.src||s.ref}

/* sessions and visitors from raw events */
function vModel(E,cts){var S={},order=[];
  E.forEach(function(e){var s=S[e.sid];if(!s){s=S[e.sid]={sid:e.sid,vid:e.vid,start:e.ts,end:e.ts,ev:[],pages:{},seq:[],src:e.src,ref:e.ref,device:e.device,lead:null,wa:0,pay:0,clicks:0};order.push(s)}
    s.end=e.ts;s.ev.push(e);var p=e.path||'/',pg=s.pages[p]||(s.pages[p]={dur:0,scroll:0,n:0});
    if(e.type=='view'){s.seq.push(p);pg.n++}
    if(e.type=='leave'||e.type=='hb'){pg.dur=Math.max(pg.dur,e.dur||0);pg.scroll=Math.max(pg.scroll,e.scroll||0)}
    if(e.type=='click'&&!(e.meta&&e.meta.k=='tap')){s.clicks++;var k=e.meta&&e.meta.k;if(k=='whatsapp'||k=='call')s.wa++;if(k=='pay')s.pay++}
    if(e.type=='lead')s.lead=e.meta||{}});
  order.forEach(function(s){s.dur=0;s.offer=false;s.dx=false;s.deep=false;Object.keys(s.pages).forEach(function(p){var g=s.pages[p];s.dur+=g.dur;if(OFFER.test(p)){s.offer=true;if(g.scroll>=75)s.deep=true}if(DXP.test(p))s.dx=true});
    s.views=s.seq.length;s.bounce=s.views<=1&&s.dur<15&&!s.clicks;s.day=kday(s.start);s.exit=s.seq[s.seq.length-1]});
  var V={},byPh={},byEm={};(cts||[]).forEach(function(c){var p=normPhone(c.phone);if(p)byPh[p]=c;if(c.email)byEm[String(c.email).toLowerCase()]=c});
  order.forEach(function(s){var v=V[s.vid]||(V[s.vid]={vid:s.vid,S:[],views:0,dur:0,wa:0,pay:0,lead:null,offer:false,dx:false,deep:false,first:s.start,last:s.end,device:s.device});
    v.S.push(s);v.views+=s.views;v.dur+=s.dur;v.wa+=s.wa;v.pay+=s.pay;v.offer=v.offer||s.offer;v.dx=v.dx||s.dx;v.deep=v.deep||s.deep;v.last=s.end;v.device=s.device;if(s.lead)v.lead=s.lead});
  Object.keys(V).forEach(function(k){var v=V[k];v.sessions=v.S.length;if(v.lead){var p=normPhone(v.lead.phone);v.contact=(p&&byPh[p])||(v.lead.email&&byEm[String(v.lead.email).toLowerCase()])||null}
    var sc=vScore(v);v.score=sc.n;v.why=sc.why;var hs=(v.pay?1:0)+(v.wa?1:0)+(v.sessions>=2&&v.offer&&v.deep?1:0);v.temp=(v.score>=75&&(v.pay||hs>=2))?'hot':(v.score>=45&&hs>=1)?'warm':'cold';v.stage=vStage(v);v.next=vNext(v)});
  return {S:order,V:V}}
/* intent score 0–100: what the visitor did, weighted by how close it is to buying */
function vScore(v){var s=Math.min(20,v.views*2)+Math.min(20,Math.floor(v.dur/30)),w=[];
  if(v.sessions>=3){s+=15;w.push('رجع '+v.sessions+' مرات')}else if(v.sessions==2){s+=10;w.push('رجع مرة تانية')}
  if(v.offer){s+=15;w.push('شاف صفحات العروض والأسعار')}if(v.deep){s+=5;w.push('قرأ العرض لآخرو')}
  if(v.dx){s+=10;w.push('استعمل التشخيص أو أداة')}if(v.pay){s+=15;w.push('ضغط على الدفع')}
  if(v.wa){s+=25;w.push('ضغط واتساب أو اتصال')}if(v.lead){s+=30;w.push('ساب بياناتو')}
  if(v.dur>=180)w.push('قعد '+dur(v.dur));return{n:Math.min(100,s),why:w}}
function vStage(v){return v.lead?'ساب بياناتو':v.wa||v.pay?'جاهز يشتري':v.offer?'بيقارن الأسعار':v.views>1||v.dur>60?'مهتم':'بيتفرج'}
function vNext(v){if(v.lead&&v.score>=60)return 'في قائمة الصباح: ابدأ معاه بالمشكلة اللي شافها، ما بالسعر.';
  if(v.lead)return 'ساب بياناتو: متابعة عادية في قائمة الصباح.';
  if(v.wa||v.pay)return 'وقف قبل ما يكمّل: غالباً سؤال ثقة أو سعر. صفحة الدفع محتاجة ضمان وحالة حقيقية جنب السعر.';
  if(v.offer&&v.sessions>1)return 'رجع للعرض أكتر من مرة: محتاج سبب يتحرك هسي (موعد حقيقي أو مقاعد محدودة حقيقية).';
  if(v.offer)return 'شاف العرض وما اتحرك: محتاج دليل (نتيجة عميل حقيقي) أو وعد أوضح.';
  return 'بيتفرج: محتاج محتوى يبني الثقة قبل أي عرض.'}

/* the daily report: one day vs the day before, read through the Hormozi value equation and the funnel */
function vReport(M,day){var S=M.S.filter(function(s){return s.day==day}),P=M.S.filter(function(s){return s.day==addDays(day,-1)});
  function k(A){var vids={},o={visits:A.length,people:0,bounce:0,dur:0,offer:0,act:0,wa:0,pay:0,leads:0,pages:0};A.forEach(function(s){vids[s.vid]=1;if(s.bounce)o.bounce++;o.dur+=s.dur;o.pages+=s.views;if(s.offer)o.offer++;if(s.wa||s.pay)o.act++;o.wa+=s.wa;o.pay+=s.pay;if(s.lead)o.leads++});
    o.people=Object.keys(vids).length;o.br=A.length?Math.round(o.bounce/A.length*100):0;o.avg=A.length?o.dur/A.length:0;o.ppv=A.length?o.pages/A.length:0;return o}
  var a=k(S),b=k(P),first={};M.S.forEach(function(s){if(!first[s.vid]||s.start<first[s.vid])first[s.vid]=s.start});
  a.fresh=Object.keys(S.reduce(function(o,s){if(kday(first[s.vid])==day)o[s.vid]=1;return o},{})).length;
  var pg={};S.forEach(function(s){Object.keys(s.pages).forEach(function(p){var g=pg[p]||(pg[p]={p:p,views:0,dur:0,scroll:0,exits:0,n:0});g.views+=s.pages[p].n||1;g.dur+=s.pages[p].dur;g.scroll+=s.pages[p].scroll;g.n++});if(s.exit&&pg[s.exit])pg[s.exit].exits++});
  var PGS=Object.keys(pg).map(function(p){var g=pg[p];g.avg=g.dur/g.n;g.sc=Math.round(g.scroll/g.n);g.er=Math.round(g.exits/g.n*100);return g}).sort(function(x,y){return y.views-x.views});
  var src={};S.forEach(function(s){var n=srcName(s);src[n]=(src[n]||0)+1});var SRC=Object.keys(src).map(function(n){return[n,src[n]]}).sort(function(x,y){return y[1]-x[1]});
  var L=[];function pct(x,y){if(!y)return '';var d=Math.round((x-y)/y*100);return d>0?' (▲ '+d+'% عن أمس)':d<0?' (▼ '+(-d)+'% عن أمس)':' (زي أمس)'}
  if(!a.visits)return{a:a,b:b,PGS:PGS,SRC:SRC,lines:['لسه ما في زيارات في اليوم ده.'],next:'شارك رابط الموقع في محتوى اليوم عشان يجي ناس.'};
  L.push('جانا <b>'+a.visits+'</b> زيارة من <b>'+a.people+'</b> شخص ('+a.fresh+' أول مرة)'+pct(a.visits,b.visits)+'. متوسط القعدة '+dur(a.avg)+' و'+a.ppv.toFixed(1)+' صفحة للزيارة.');
  if(SRC[0])L.push('أكتر مصدر جاب ناس: <b>'+esc(SRC[0][0])+'</b> ('+SRC[0][1]+' زيارة)'+(SRC[1]?'، وبعدو '+esc(SRC[1][0])+' ('+SRC[1][1]+')':'')+'.');
  var top=PGS[0];if(top)L.push('أكتر صفحة اتفتحت: <b>'+esc(pgName(top.p))+'</b> ('+top.views+' مرة، قعدوا فيها '+dur(top.avg)+' في المتوسط، ونزلو لحد '+top.sc+'%).');
  if(a.br>=55)L.push('⚠️ <b>'+a.br+'%</b> طلعوا من أول صفحة في أقل من 15 ثانية. الهوك ما شادّي: أول سطر لازم يكون وعد بنتيجة واضحة (Dream Outcome)، ما كلام عام عن الشركة.');
  else L.push('نسبة الطلوع السريع '+a.br+'%: الهوك شغّال كويس.');
  var leak=PGS.filter(function(g){return g.n>=3&&!/thanks/.test(g.p)}).sort(function(x,y){return y.er-x.er})[0];
  if(leak&&leak.er>=50)L.push('أكبر نقطة تسريب: <b>'+esc(pgName(leak.p))+'</b>، '+leak.er+'% من الشافوها طلعوا من الموقع منها.');
  if(a.offer)L.push('<b>'+a.offer+'</b> شافوا العروض والأسعار، <b>'+a.act+'</b> منهم ضغطوا دفع أو واتساب'+(a.offer>=3&&a.act/a.offer<.15?'. ده ضعيف: حسب معادلة القيمة زوّد احتمالية النجاح (حالة حقيقية أو ضمان جنب السعر) وقلّل المجهود (خطوة دفع وحدة واضحة).':'.'));
  if(a.wa)L.push('<b>'+a.wa+'</b> ضغطة واتساب أو اتصال: دي محادثات محتملة، اتأكد إنها اتردّ عليها في نفس اليوم.');
  if(a.leads)L.push('<b>'+a.leads+'</b> ساب بياناتو في فورم (بيظهروا في قائمة الصباح).');
  var hot=Object.keys(M.V).map(function(k){return M.V[k]}).filter(function(v){return v.temp=='hot'&&kday(v.last)==day});
  if(hot.length)L.push('🔥 <b>'+hot.length+'</b> زائر حار النهارده (Score فوق 60). تحت في القائمة.');
  /* the single next action: the weakest step of the funnel */
  var next=a.visits<10?'الزيارات قليلة (المشكلة في جذب الناس، ما في الموقع): انشر محتوى اليوم وفيه رابط واحد واضح للموقع، وتابع المصدر.'
    :a.br>=55?'غيّر أول عنوان في '+esc(pgName((PGS[0]||{}).p))+' لوعد بنتيجة واضحة وجرّبو يومين.'
    :a.offer/a.visits<.25?'قليلين وصلوا للعروض: حط زرار واضح من الرئيسية للعرض المناسب لكل شريحة.'
    :a.act/Math.max(a.offer,1)<.15?'الناس بتشوف العرض وما بتتحرك: زوّد دليل (نتيجة عميل حقيقي) وضمان جنب السعر.'
    :a.leads<a.act?'في ناس ضغطوا وما كمّلوا: سهّل الفورم والدفع (أقل حقول، خطوة وحدة).'
    :'القمع شغّال: كبّر الزيارات من '+esc((SRC[0]||['المصدر الأحسن'])[0])+' لأنو أحسن مصدر.';
  return{a:a,b:b,PGS:PGS,SRC:SRC,lines:L,next:next}}

function demoEvents(){var E=[],P=['/site/','/site/academy/','/site/pay/','/site/small/','/site/companies/','/','/tools/lead-value/','/site/books/free/','/site/workshop/'],SR=['facebook','','instagram','linkedin','','google'],DV=['mobile','mobile','desktop','mobile'];
  var r=1;function rnd(){r=(r*16807)%2147483647;return r/2147483647}
  for(var v=0;v<70;v++){var vid='demo'+v,ns=1+(rnd()<.25?1:0)+(rnd()<.1?1:0);for(var s=0;s<ns;s++){var t=Date.now()-Math.floor(rnd()*14*864e5)+(v<6?13*864e5*(1-rnd()*.1):0);if(t>Date.now())t=Date.now()-rnd()*36e5;
    var sid=vid+'s'+s,src=SR[Math.floor(rnd()*SR.length)],dev=DV[Math.floor(rnd()*DV.length)],np=1+Math.floor(rnd()*4);
    for(var i=0;i<np;i++){var p=i==0?P[Math.floor(rnd()*6)]:P[Math.floor(rnd()*P.length)],d0=Math.floor(5+rnd()*200);
      E.push({ts:new Date(t).toISOString(),vid:vid,sid:sid,type:'view',path:p,src:src,device:dev});
      if(rnd()<.3){t+=d0*400;E.push({ts:new Date(t).toISOString(),vid:vid,sid:sid,type:'click',path:p,label:/pay/.test(p)?'اطلب هسي':'واتساب',meta:{k:/pay/.test(p)?'pay':'whatsapp',to:/pay/.test(p)?'/site/pay/?item=bundle-growth':'https://wa.me/1',x:Math.floor(150+rnd()*700),y:Math.floor(300+rnd()*2500),yf:Math.floor(80+rnd()*800)},src:src,device:dev})}
      t+=d0*1000;E.push({ts:new Date(t).toISOString(),vid:vid,sid:sid,type:'leave',path:p,dur:d0,scroll:Math.floor(20+rnd()*80),src:src,device:dev})}
    if(rnd()<.12)E.push({ts:new Date(t).toISOString(),vid:vid,sid:sid,type:'lead',path:'/site/pay/',label:'intake_order',meta:{name:'زائر تجريبي '+v,phone:'0912'+(100000+v),email:'demo'+v+'@example.com'},src:src,device:dev})}}
  return E.sort(function(a,b){return a.ts<b.ts?-1:1})}

var VT=null;
function pVisitors(m){var per=14;try{per=+localStorage.getItem('mu_vper')||14}catch(x){}var E=[],C=[],day=today(),since=new Date(Date.now()-(per+1)*864e5).toISOString();
  function load(after){if(DB.mode=='demo')return Promise.resolve(after?[]:demoEvents());
    return DB.list('site_events',{gte:['ts',after||since],order:['ts',true],limit:40000,fresh:true})}
  return Promise.all([load(),DB.list('contacts',{select:'id,name,phone,email',limit:10000}).catch(function(){return []})]).then(function(r){E=r[0];C=r[1];draw();
    clearInterval(VT);VT=setInterval(function(){if(!/^#\/visitors/.test(location.hash)){clearInterval(VT);return}if(d.querySelector('.modal')||d.hidden)return;
      var lt=E.length?E[E.length-1].ts:since;load(lt).then(function(n){n=n.filter(function(e){return e.ts>lt||!E.some(function(x){return x.id&&x.id==e.id})});if(n.length){E=E.concat(n);draw(true)}}).catch(function(){})},20000)},
  function(e){var msg=String(e&&e.message||e);if(/site_events|schema cache|does not exist|PGRST205|42P01/i.test(msg)){
    m.innerHTML=head('الزوار','كل زائر للموقع: دخل من وين، شاف شنو، ضغط على شنو، وقعد قدر كم.')+'<div class="card"><h2>خطوة وحدة عشان التتبع يشتغل</h2><p>كود التتبع اتركّب في كل صفحات الموقع، بس محتاج كود الإعداد يتشغّل مرة وحدة في Supabase عشان الزيارات تتحفظ.</p><p style="margin-top:8px">من <a href="#/settings">الإعدادات</a> اضغط «انسخ كود الإعداد»، الصقو في SQL Editor ودوس Run. بعدها الصفحة دي بتبدأ تتملى براها.</p></div>';return}throw e});
  function draw(quiet){var HK=quiet?$('#vheat',m):null;if(HK&&!HK.firstChild)HK=null;var M=vModel(E,C),R=vReport(M,day),now=Date.now(),on={};E.forEach(function(e){if(now-new Date(e.ts)<5*60e3)on[e.vid]=1});var online=Object.keys(on).length;
    /* chart buckets: days for 14 days, weeks for 3 months, months for a year */
    var days=[],cnt={};M.S.forEach(function(s){cnt[s.day]=(cnt[s.day]||0)+1});
    if(per<=14){for(var i=13;i>=0;i--){var dd=addDays(today(),-i);days.push({d:dd.slice(5),n:cnt[dd]||0})}}
    else if(per<=90){for(var w=12;w>=0;w--){var n0=0,e0=addDays(today(),-w*7);for(var q=0;q<7;q++)n0+=cnt[addDays(e0,-q)]||0;days.push({d:'أسبوع '+addDays(e0,-6).slice(5),n:n0})}}
    else{var mm={};Object.keys(cnt).forEach(function(k){mm[k.slice(0,7)]=(mm[k.slice(0,7)]||0)+cnt[k]});for(var z=11;z>=0;z--){var dt=new Date();dt.setDate(1);dt.setMonth(dt.getMonth()-z);var key=dt.toLocaleDateString('en-CA',{timeZone:TZ}).slice(0,7);days.push({d:key,n:mm[key]||0})}}
    var PL={14:'آخر 14 يوم',90:'آخر 3 شهور',365:'آخر سنة'},mx=Math.max.apply(null,days.map(function(x){return x.n}).concat([1]));
    var tk=E.slice(-60).reverse().filter(function(e){return e.type!='hb'&&!(e.meta&&e.meta.k=='tap')}).slice(0,24).map(function(e){var cls=e.type=='lead'||e.type=='click'?'up':e.type=='leave'&&(e.dur||0)<10?'dn':'';
      var t=e.type=='view'?'فتح '+pgName(e.path):e.type=='click'?'ضغط «'+(e.label||'')+'» في '+pgName(e.path):e.type=='lead'?'ساب بياناتو 🎯':'طلع من '+pgName(e.path)+' بعد '+dur(e.dur);
      return '<span class="ti '+cls+'">'+(cls=='up'?'▲':cls=='dn'?'▼':'●')+' '+esc(t)+' · '+devIc(e.device)+' · '+ago(e.ts)+'</span>'}).join('');
    function kp(v,l,cur,prev,inv,fmt){var dl=prev?Math.round((cur-prev)/prev*100):0,good=inv?dl<0:dl>0;return '<div class="card kpi"><span class="l">'+l+'</span><span class="v num">'+v+'</span><span class="s">'+(prev?'<span class="'+(dl==0?'':good?'up':'dn')+'">'+(dl>0?'▲ ':dl<0?'▼ ':'')+Math.abs(dl)+'%</span> عن اليوم القبلو':'&nbsp;')+'</span></div>'}
    var a=R.a,b=R.b,VS=Object.keys(M.V).map(function(k){return M.V[k]}).filter(function(v){return v.S.some(function(s){return s.day==day})}).sort(function(x,y){return y.score-x.score});
    var dopt='';for(var j=0;j<14;j++){var dd2=addDays(today(),-j);dopt+='<option value="'+dd2+'"'+(dd2==day?' selected':'')+'>'+(j==0?'النهارده':j==1?'أمس':fdate(dd2))+'</option>'}
    m.innerHTML=head('الزوار','كل زائر للموقع: دخل من وين، شاف شنو، ضغط على شنو، وقعد قدر كم. بيتحدّث براهو كل 20 ثانية.','<select class="in" id="vper" style="width:auto">'+[14,90,365].map(function(k){return '<option value="'+k+'"'+(k==per?' selected':'')+'>'+PL[k]+'</option>'}).join('')+'</select><select class="in" id="vday" style="width:auto">'+dopt+'</select>')+
      '<div class="tick card"><span class="live"><i></i> لايف · <b class="num">'+online+'</b> في الموقع هسي</span><div class="trk"><div class="mv">'+(tk||'<span class="ti">لسه ما في حركة</span>')+(tk?tk:'')+'</div></div></div>'+
      '<div class="grid g4 sec">'+kp(a.visits,'زيارات',a.visits,b.visits)+kp(a.people,'أشخاص ('+a.fresh+' جدد)',a.people,b.people)+kp(Math.floor(a.avg/60)+':'+('0'+Math.round(a.avg%60)).slice(-2),'متوسط القعدة (دقيقة)',a.avg,b.avg)+kp(a.br+'%','طلعوا طوالي',a.br,b.br,true)+'</div>'+
      '<div class="card sec ai"><h2>🧠 محلل السلوك: تقرير '+(day==today()?'النهارده':fdate(day))+'</h2><ul class="rep">'+R.lines.map(function(l){return '<li>'+l+'</li>'}).join('')+'</ul><div class="note"><b>الخطوة الوحدة لبكرة:</b> '+R.next+'</div><p class="dim" style="font-size:11px;margin-top:8px">التحليل بقواعد منهجية Mind Up + معادلة القيمة (Hormozi) + سلوك الشراء. الرسايل تحت في قائمة الزوار: 💬 و✉️ لكل زائر معروف، وزرار واحد للكل.</p></div>'+
      '<div class="grid g2 sec"><div class="card"><h2>الزيارات '+PL[per]+' <span class="dim num" style="font-size:13px">('+M.S.length+')</span></h2><div class="bars">'+days.map(function(x){return '<i class="'+(x.n?'':'z')+'" style="height:'+(x.n?Math.max(4,x.n/mx*100):3)+'%" data-t="'+x.d+' · '+x.n+' زيارة"></i>'}).join('')+'</div></div>'+
      '<div class="card"><h2>القمع (النهارده)</h2>'+[['زاروا الموقع',a.visits],['شافوا العروض والأسعار',a.offer],['ضغطوا دفع أو واتساب',a.act],['سابوا بياناتهم',a.leads]].map(function(f){return '<div class="fn"><span>'+f[0]+'</span><b class="num">'+f[1]+'</b><div class="bar"><i style="width:'+(a.visits?Math.max(2,f[1]/a.visits*100):0)+'%"></i></div></div>'}).join('')+'</div></div>'+
      '<div class="card sec"><h2>الزوار ('+VS.length+')</h2>'+(function(){var K=VS.filter(function(v){var W=vWho(v);return (W.email||W.phone)&&!W.dnc});return K.length?'<div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px"><button class="btn sm pri" id="vbm">✉️ إيميل لكل الزوار المعروفين ('+K.filter(function(v){return vWho(v).email}).length+')</button><button class="btn sm" id="vbq">💬 واتساب واحد ورا التاني ('+K.filter(function(v){return vWho(v).phone}).length+')</button><button class="btn sm" id="vbf">🔁 دخّلهم كلهم المتابعة</button></div>':'<p class="dim" style="font-size:12px;margin:0 0 8px">الزوار البيظهر اسمهم بس (سابوا بيانات أو عندهم ملف) هم البنقدر نرسل ليهم.</p>'})()+'<div class="list">'+(VS.map(function(v){var nm=v.contact?esc(v.contact.name):v.lead&&v.lead.name?esc(v.lead.name):'زائر #'+esc(v.vid.slice(-5));
        return '<div class="row click" data-v="'+esc(v.vid)+'"><span class="chip '+(v.temp=='hot'?'g':v.temp=='warm'?'a':'')+' num">'+v.score+'</span><div class="grow"><div class="t">'+nm+' · <span class="dim">'+esc(v.stage)+'</span></div><div class="sub">'+devIc(v.device)+' '+esc(srcName(v.S[0]))+' · '+v.views+' صفحة · '+dur(v.dur)+(v.sessions>1?' · '+v.sessions+' زيارات':'')+' · '+ago(v.last)+'</div></div>'+(function(){var W=vWho(v);return W.dnc?'':(W.phone?'<button class="btn sm wa" data-va="'+esc(v.vid)+'" title="واتساب برسالة من سلوكو">💬</button>':'')+(W.email?'<button class="btn sm" data-ve="'+esc(v.vid)+'" title="إيميل من سلوكو">✉️</button>':'')})()+(v.contact?'<a class="btn sm" href="#/contact/'+v.contact.id+'" onclick="event.stopPropagation()">العميل</a>':'')+'</div>'}).join('')||'<div class="empty">ما في زوار في اليوم ده</div>')+'</div></div>'+
      '<div class="card sec"><h2>🔥 الخريطة الحرارية</h2><div id="vheat"></div></div>'+
      '<div class="grid g2 sec"><div class="card scroll"><h2>الصفحات</h2><table class="tbl"><thead><tr><th>الصفحة</th><th>مرات</th><th>القعدة</th><th class="hide-m">نزلو لحد</th><th>طلعوا منها</th></tr></thead><tbody>'+
        (R.PGS.map(function(g){return '<tr><td>'+esc(pgName(g.p))+'</td><td class="num">'+g.views+'</td><td class="num">'+dur(g.avg)+'</td><td class="num hide-m">'+g.sc+'%</td><td class="num">'+g.er+'%</td></tr>'}).join('')||'<tr><td colspan="5" class="empty">—</td></tr>')+'</tbody></table></div>'+
      '<div class="card"><h2>المصادر</h2><div class="list">'+(R.SRC.map(function(s){return '<div class="row"><div class="grow">'+esc(s[0])+'</div><b class="num">'+s[1]+'</b></div>'}).join('')||'<div class="empty">—</div>')+'</div></div></div>';
    $('#vday').onchange=function(){day=this.value;draw()};
    $('#vper').onchange=function(){try{localStorage.setItem('mu_vper',this.value)}catch(x){}clearInterval(VT);route()};
    $$('[data-v]',m).forEach(function(r){r.onclick=function(){vJourney(M.V[r.dataset.v])}});
    $$('[data-va]',m).forEach(function(b){b.onclick=function(e){e.stopPropagation();vAct(M.V[b.dataset.va],'wa')}});
    $$('[data-ve]',m).forEach(function(b){b.onclick=function(e){e.stopPropagation();vAct(M.V[b.dataset.ve],'em')}});
    var KV=VS.filter(function(v){var W=vWho(v);return (W.email||W.phone)&&!W.dnc});
    if($('#vbm'))$('#vbm').onclick=function(){vBulk(KV.map(function(v){var x=vMsg(v);x.v=v;return x}),'إيميل للزوار المعروفين ('+(day==today()?'النهارده':fdate(day))+')')};bulkLeft($('#vbm'),KV.map(vWho).filter(function(W){return W.email}));
    if($('#vbq'))$('#vbq').onclick=function(){var q=KV.filter(function(v){return vWho(v).phone});vQueue(q.map(function(v){return function(nx){vAct(v,'wa',nx)}}))};
    if($('#vbf'))$('#vbf').onclick=function(){vFollow(KV.map(vWho),$('#vbf'))};
    if(HK)$('#vheat',m).replaceWith(HK);else try{vHeat(E,$('#vheat',m))}catch(x){}}}
function vJourney(v){var nm=v.contact?v.contact.name:v.lead&&v.lead.name||'زائر #'+v.vid.slice(-5);
  modal('رحلة '+esc(nm),'<p><span class="chip '+(v.temp=='hot'?'g':v.temp=='warm'?'a':'')+' num">Score '+v.score+'</span> <b>'+esc(v.stage)+'</b></p>'+(v.why.length?'<p class="dim" style="font-size:13px;margin-top:6px">ليه: '+esc(v.why.join('، '))+'</p>':'')+
    '<div class="note" style="margin:10px 0"><b>الخطوة الجاية:</b> '+esc(v.next)+'</div>'+(function(){var W=vWho(v);return W.dnc?'<p class="dim">ممنوع التواصل.</p>':(W.phone||W.email)?'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">'+(W.phone?'<button class="btn sm wa" data-jv="wa">💬 واتساب برسالة من سلوكو</button>':'')+(W.email?'<button class="btn sm" data-jv="em">✉️ إيميل من سلوكو</button>':'')+(W.id?'<button class="btn sm" data-jv="fu">🔁 المتابعة</button>':'')+'</div>':'<p class="dim" style="font-size:12px">زائر ما ساب بياناتو، ما بنقدر نرسل ليهو.</p>'})()+
    v.S.slice().reverse().map(function(s){return '<div class="card" style="margin-top:8px;padding:12px"><div class="dim" style="font-size:12px">'+ftime(s.start)+' · '+devIc(s.device)+' '+esc(srcName(s))+' · '+dur(s.dur)+'</div><div class="tl" style="margin-top:6px">'+
      s.ev.filter(function(e){return e.type!='hb'}).map(function(e){var t=new Date(e.ts).toLocaleTimeString('ar-EG-u-nu-latn',{timeZone:TZ,hour:'numeric',minute:'2-digit'});
        return '<div style="font-size:13px;padding:3px 0"><span class="dim num">'+t+'</span> · '+(e.type=='view'?'فتح <b>'+esc(pgName(e.path))+'</b>':e.type=='click'?'ضغط «'+esc(e.label||'')+'»':e.type=='lead'?'🎯 ساب بياناتو'+(e.meta&&e.meta.name?' ('+esc(e.meta.name)+')':''):'قعد '+dur(e.dur)+' ونزل لحد '+(e.scroll||0)+'%')+'</div>'}).join('')+'</div></div>'}).join(''),function(mm){$$('[data-jv]',mm).forEach(function(b){b.onclick=function(){var k=b.dataset.jv;if(k=='fu'){vFollow([vWho(v)],b);return}var md=mm.closest?mm.closest('.modal'):null;if(md)md.remove();vAct(v,k)}})})}


/* founder 2 Dec 20:23Z: actions under the behavior analyst. Every known visitor gets a WhatsApp (Ahmed) and an email (وليد) written from
   what HE did on the site (pages, offers, pay/WhatsApp clicks, returns, time, diagnosis), «+ المتابعة» puts him in the follow-up journey,
   and one click mails a whole list: people are grouped by what they did, each group gets its own message (one Gmail window per group, BCC).
   No prices, no fake scarcity, suppression list and the 80/day shared email cap respected (counted from today's logged emails). */
var VOFF=[[/books\/growth|bundle-growth/,'حزمة جذب العملاء وزيادة المبيعات','books/growth/'],[/books\/start|bundle-start/,'حزمة البداية','books/start/'],[/books\/sales/,'كتيب المبيعات','books/sales-closing/'],
  [/companies/,'صفحة الشركات','companies/'],[/workshop\/offer/,'عروض حضور الورشة','workshop/offer/'],[/academy|course/,'الكورس','academy/'],[/small/,'باقات المشاريع الصغيرة','small/'],[/\/pay\//,'صفحة الدفع','pay/']];
function vFacts(v){var F={off:[],pay:null,wa:v.wa,dx:v.dx,ses:v.sessions,dur:v.dur,last:'',book:0},seen={};
  v.S.forEach(function(s){Object.keys(s.pages).forEach(function(p){VOFF.forEach(function(o){if(o[0].test(p)&&!seen[o[1]]){seen[o[1]]=1;F.off.push({n:o[1],u:o[2],sc:s.pages[p].scroll||0})}});if(/books\/free/.test(p))F.book=1});
    s.ev.forEach(function(e){if(e.type=='click'&&e.meta&&e.meta.k=='pay'){var to=String(e.meta.to||''),m=VOFF.filter(function(o){return o[0].test(to)})[0];F.pay=m?{n:m[1],u:m[2]}:{n:'الطلب',u:'pay/'}}});F.last=s.exit});
  F.off=F.off.filter(function(o){return o.n!='صفحة الدفع'||!F.pay});return F}
function vKey(v){var F=vFacts(v);return F.pay?'pay':F.wa?'wa':F.off.length&&v.sessions>1?'back':F.off.length?'offer':F.dx?'dx':'look'}
var VKN={order:'عندو طلب ما اكتمل',pay:'وصلوا الدفع وما كمّلوا',wa:'ضغطوا واتساب',back:'رجعوا للعرض أكتر من مرة',offer:'شافوا عرض وما اتحركوا',dx:'عملوا التشخيص',look:'بيتفرجوا بس'};
function vWho(v){var c=v.contact||{},l=v.lead||{};return{id:c.id||null,name:c.name||l.name||'',phone:c.phone||l.phone||'',email:String(c.email||l.email||'').trim().toLowerCase(),seg:c.segment||'',dnc:!!c.do_not_contact}}
function vMsg(v){var W=vWho(v),F=vFacts(v),k=vKey(v),co=W.seg=='medium'||W.seg=='classA',S=cSite(),T=function(a,b){return co?b:a};
  /* founder 2 Dec 22:34: the client must feel a human is talking. No «شفت إنك ضغطت»: speak like a person checking in, one easy question, one link */
  var nm=(W.name||'').trim().split(/\s+/)[0]||'';if(/^(زائر|زاير|visitor|guest|—|-)$/i.test(nm))nm='';var o=F.pay||F.off[0]||null,on=o?o.n:'',u=(o?S+o.u:S+'books/free/')+'?src=vb-'+k,L=[],q='',link=false;
  if(k=='pay'){L.push(T('طلبك في «'+on+'» لسه ما اكتمل، وقلت أطمّن عليك بنفسي.','طلبكم في «'+on+'» لسه ما اكتمل، وحبينا نطمّن عليكم بنفسنا.'));
    L.push(T('أحياناً التحويل بيعلّق، أو بيكون في سؤال صغير ما لقى إجابة، وده عادي جداً.','أحياناً الدفع بيعلّق، أو بيكون في سؤال صغير محتاج إجابة، وده عادي جداً.'));
    q=T('لو في أي حاجة وقفتك، قول لي بكلمة وأنا معاك لحدي ما تكمّل.','لو في أي حاجة وقفتكم، قولوا لينا بكلمة ونحن معاكم لحدي ما تكمّلوا.')}
  else if(k=='wa'){L.push(T('كنت عايز أتأكد إنو سؤالك لقى رد لما كلمتنا.','حبينا نتأكد إنو سؤالكم لقى رد لما كلمتونا.'));
    q=T('لو لسه في حاجة ما واضحة'+(on?' في «'+on+'»':'')+'، اكتبها لي هنا وبرد عليك بنفسي.','لو لسه في حاجة ما واضحة'+(on?' في «'+on+'»':'')+'، اكتبوها هنا ونرد عليكم بنفسنا.')}
  else if(k=='back'){L.push(T('واضح إنو «'+on+'» شدّ انتباهك، وده بيفرحنا. بس ما بنحب زول يدخل في حاجة وهو متردد.','واضح إنو «'+on+'» شدّ انتباهكم، وده بيفرحنا. بس ما بنحب نبدأ مع زول وهو متردد.'));
    q=T('ممكن أسألك: الواقف قدامك إنك ما متأكد من النتيجة، ولا التوقيت ما مناسب هسه؟ أي إجابة بتساعدني أوجهك صاح.','ممكن نسألكم: الواقف قدامكم التأكد من النتيجة، ولا التوقيت؟ أي إجابة بتساعدنا نوجهكم صاح.')}
  else if(k=='offer'){L.push(T('حبيت أشاركك قصة قصيرة: مصنع ديبلي طبّق نفس الطريقة اللي في «'+on+'»، وجاب أكتر من 90 عميل محتمل في 14 يوم.','حبينا نشارككم مثال حقيقي: مصنع ديبلي طبّق نفس النظام اللي في «'+on+'»، وجاب أكتر من 90 عميل محتمل في 14 يوم.'));
    q=T('ما كل بزنس زي التاني، فلو كتبت لي نوع شغلك بقول ليك بصراحة إذا بيناسبك ولا لا.','ما كل شركة زي التانية، فلو كتبتوا لينا نوع نشاطكم بنقول ليكم بصراحة إذا بيناسبكم ولا لا.')}
  else if(k=='dx'){L.push(T('شكراً إنك أخدت وقتك وعملت التشخيص. الخطوة الجاية بعدو بسيطة، وبتفرق كتير لو بديتها صاح.','شكراً إنكم أخدتوا وقتكم وعملتوا التشخيص. الخطوة الجاية بعدو بسيطة، وبتفرق كتير لو بديتوها صاح.'));
    q=T('تحب أرسل ليك الخطوة الأولى المناسبة لنتيجتك؟ رد بـ«أيوه» بس.','تحبوا نرسل ليكم الخطوة الأولى المناسبة لنتيجتكم؟ ردوا بـ«أيوه» بس.')}
  else{L.push(T('شكراً على زيارتك لموقعنا 🙏 جهّزنا كتيب صغير مجاني فيه أول خطوات جذب العملاء، بيتقرا في 10 دقايق، وحابين نهديهو ليك.','شكراً على زيارتكم لموقعنا 🙏 جهّزنا دليل مجاني قصير فيه أول خطوات جذب العملاء، بيتقرا في 10 دقايق، وحابين نهديهو ليكم.'));
    q=T('','');link=true}

  /* founder 3 Dec: a guess from what they read, so they feel understood (no «شفت إنك ضغطت») */
  var gs=(k!='pay'&&k!='wa')?vGuess(v,W):'';if(gs)L.unshift(gs+'\n');
  /* founder 2 Dec 23:10: every visitor message ends with an easy Grand Slam choice (free, no price, no pressure): diagnosis, free booklet, or a one-word reply */
  var DX=(C.diagUrl||'https://mindupagency249-rgb.github.io/mind-up/')+'?src=vb-'+k,FB=S+'books/free/?src=vb-'+k;
  var menu=(k=='pay'||k=='dx')?'':T('\n\nوعشان أسهّلها عليك، اختار الأريح ليك (كلو مجاني):\n1️⃣ تشخيص لبزنسك في 3 دقايق، بيوريك وين بيضيع منك العملاء بالضبط: '+DX+'\n2️⃣ كتيب «أول خطوات جذب العملاء»، بيتقرا في 10 دقايق: '+FB+'\n3️⃣ أو رد عليّ بكلمة «خطة»، وبرسل ليك خطوة واحدة مناسبة لشغلك إنت.',
    '\n\nوعشان نسهّلها عليكم، اختاروا الأريح ليكم (كلو مجاني):\n1️⃣ تشخيص لنمو شركتكم في 3 دقايق، بيوريكم وين بيتسرّب النمو: '+DX+'\n2️⃣ دليل «أول خطوات جذب العملاء» للشركات: '+FB+'\n3️⃣ أو ردوا بكلمة «مكالمة»، ونحدد معاكم 20 دقيقة مع فريقنا تطلعوا منها بخطة واضحة.');
  if(menu){q=q.replace(/\s*ده اللينك:$/,'');link=false}
  /* founder 3 Dec: freelancer → ONE action, the diagnosis; people we already know (dx done) keep the soft «أيوه» */
  if(W.seg=='freelancer'&&k!='pay'&&k!='dx'){q='';link=false;menu='\n\nالخطوة الأسهل ليك: تشخيص مجاني في 3 دقايق، بيوريك وين بيضيع منك العملاء بالظبط:\n'+DX+'\nخلّصو ورد عليّ بكلمة «تم»، وبقرا ليك النتيجة بنفسي.'}
  var hi=(nm?'سلام '+nm:'السلام عليكم')+'،\n',body=L.join('\n')+(q?'\n\n'+q:'')+menu;
  var wa=hi+'أنا أحمد حسن من Mind Up 🌷\n\n'+body+(link?'\n'+u:'')+'\n\nأحمد حسن';
  var em=hi+'أنا وليد من فريق Mind Up.\n\n'+body+(link?'\n'+u:(k=='pay'||(!menu&&(k=='offer'||k=='back'))?'\n\nالتفاصيل هنا لو حابب ترجع ليها: '+u:''))+'\n\nتحياتي،\nوليد\nMind Up · واتساب: wa.me/'+(C.whatsapp||'249119744949');
  var su={pay:T('طلبك في «'+on+'»','طلبكم في «'+on+'»'),wa:T('سؤالك لقى رد؟','سؤالكم لقى رد؟'),back:'بخصوص «'+on+'»',offer:'قصة قصيرة عن «'+on+'»',dx:'الخطوة الجاية بعد التشخيص',look:'هدية صغيرة: أول خطوات جذب العملاء'}[k];
  return{k:k,g:k+'|'+on,gl:VKN[k]+(on?' · '+on:''),wa:wa,su:(nm?nm+'، ':'')+su,body:em,W:W}}
/* today's emails already sent (shared 80/day cap) */
var VCAP=80;function vSentToday(){var t0=today();return DB.list('activities',{select:'action,created_at',eq:[['action','email']],gte:['created_at',new Date(Date.now()-30*36e5).toISOString()],limit:2000}).then(function(A){return A.filter(function(a){return kday(a.created_at)==t0}).length}).catch(function(){return 0})}
/* founder 8 Dec «برسل رسالة بيجي تاني بلقى نفس الرسالة»: every send is recorded, also for people with no CRM card (by email/phone), and every list checks this before offering a message again */
function vPid(W){return String(W.email||'').trim().toLowerCase()||String(W.phone||'').replace(/\D/g,'')}
function vTouched(hours){return DB.list('activities',{select:'contact_id,entity,entity_id,action,created_at',gte:['created_at',new Date(Date.now()-hours*36e5).toISOString()],limit:5000}).then(function(A){var T={id:{},key:{},em:{}};
  A.forEach(function(a){if(!/email|whatsapp|call/.test(a.action))return;if(a.contact_id){T.id[a.contact_id]=1;if(a.action=='email')T.em[a.contact_id]=1}if(a.entity=='lead'&&a.entity_id){T.key[a.entity_id]=1;if(a.action=='email')T.em['k:'+a.entity_id]=1}});return T}).catch(function(){return {id:{},key:{},em:{}}})}
/* bulk buttons show only the people who can still get an email (nobody emailed in the last 48h) */
function bulkLeft(btn,Ws){if(!btn)return;vTouched(48).then(function(T){if(!btn.isConnected)return;var n=Ws.filter(function(W){return !vWas(T,W,true)}).length;
  if(!n){btn.disabled=true;btn.classList.remove('pri');btn.textContent='✓ كلهم وصلهم إيميل آخر 48 ساعة'}else btn.textContent=btn.textContent.replace(/\(\d+\)\s*$/,'('+n+')')})}
function vWas(T,W,emailOnly){var k=vPid(W);return emailOnly?!!((W.id&&T.em[W.id])||(k&&T.em['k:'+k])):!!((W.id&&T.id[W.id])||(k&&T.key[k]))}
function vLog(W,kind,txt,tag){var k=vPid(W);if(!W.id&&!k)return Promise.resolve();return DB.insert('activities',{contact_id:W.id||null,entity:W.id?'contact':'lead',entity_id:W.id||k,action:kind,summary:(kind=='email'?'✉️ ':'💬 ')+'سلوك الموقع ['+tag+']: '+String(txt).slice(0,280),actor:USER&&USER.email||'demo'}).catch(function(){})}
function vFollow(L,btn,done){L=L.filter(function(W){return W.id&&!W.dnc});if(!L.length){toast('ما في زول معروف يدخل المتابعة');return}if(btn)busy(btn,true);
  Promise.all(L.map(function(W){return Promise.all([DB.insert('activities',{contact_id:W.id,entity:'contact',entity_id:W.id,action:'note',summary:'🔁 دخل رحلة المتابعة [FU:0:hot] (من سلوك الموقع)',actor:USER&&USER.email||'demo'}),DB.update('contacts',W.id,{next_follow_up:today()})]).catch(function(){})}))
    .then(function(){if(btn)busy(btn,false);toast('دخلوا المتابعة ✓ '+L.length+' (بيظهروا في فرص الإغلاق ← رسايل الرحلة النهارده)');if(done)done()})}
function vQueue(F){var q=F.slice(),go=function(){var f=q.shift();if(f)f(go);else toast('خلصت القائمة ✓')};go()}
function vAct(v,mode,next){mAct(vMsg(v),mode,next,v.why)}
function mAct(M,mode,next,why){var W=M.W;if(W.dnc){toast('الزول ده في قائمة ممنوع التواصل',true);return}
  modal('تابع '+esc(W.name||'الزائر'),'<p class="dim" style="font-size:13px">'+(String(M.k).indexOf('p:')==0?'من تشخيصو':'سلوكو')+': <b>'+esc(VKN[M.k])+'</b>'+(why&&why.length?' · '+esc(why.slice(0,3).join('، ')):'')+'</p>'+
    '<div class="ctabs" id="vch"><button class="ctab'+(mode!='em'?' on':'')+'" data-c="wa">💬 واتساب</button><button class="ctab'+(mode=='em'?' on':'')+'" data-c="em">✉️ إيميل</button></div>'+
    '<div id="vwa"><textarea class="in" id="vwt" rows="10">'+esc(M.wa)+'</textarea>'+(W.phone?'<a class="btn pri wa" id="vws" target="_blank" rel="noopener" style="width:100%;justify-content:center;margin-top:8px">افتح الواتساب برسالتو</a>':'<p class="dim">ما عندو رقم.</p>')+'</div>'+
    '<div id="vem" class="hide"><input class="in" id="vsu" value="'+esc(M.su)+'"><textarea class="in" id="vbd" rows="11" style="margin-top:8px">'+esc(M.body)+'</textarea>'+(W.email?(MAILD().url?'<button class="btn pri" id="ved" style="width:100%;justify-content:center;margin-top:8px">✉️ ابعت هسه ('+esc(W.email)+')</button>':'<a class="btn pri" id="ves" target="_blank" rel="noopener" style="width:100%;justify-content:center;margin-top:8px">افتح الإيميل جاهز ('+esc(W.email)+')</a><p class="dim" style="font-size:12px;margin-top:6px">عايز تبعت بضغطة من غير ما يفتح Gmail؟ فعّل «الإرسال المباشر» من الإعدادات مرة وحدة.</p>')+'<p class="dim" id="vcap" style="font-size:12px;margin-top:6px"></p>':'<p class="dim">ما عندو إيميل.</p>')+'</div>'+
    (W.id?'<button class="btn" id="vfu" style="width:100%;justify-content:center;margin-top:10px">🔁 دخّلو رحلة المتابعة</button>':'')+'<p class="dim" style="font-size:11px;margin-top:8px">الرسالة مكتوبة من اللي عملو في الموقع. عدّل فيها لو حابب، بعدها اضغط.</p>',
    function(mm,close){var after=function(){if(next)setTimeout(function(){close();next()},400)};function sw(c){$$('#vch .ctab',mm).forEach(function(b){b.classList.toggle('on',b.dataset.c==c)});$('#vwa',mm).classList.toggle('hide',c!='wa');$('#vem',mm).classList.toggle('hide',c!='em')}
      sw(mode=='em'?'em':'wa');$$('#vch .ctab',mm).forEach(function(b){b.onclick=function(){sw(b.dataset.c)}});
      var ws=$('#vws',mm);if(ws)ws.onclick=function(){ws.href=wa(W.phone,$('#vwt',mm).value);vLog(W,'whatsapp',$('#vwt',mm).value,'VB:'+M.k);toast('اتسجّل ✓');after()};
      var es=$('#ves',mm);if(es){vSentToday().then(function(n){var c=$('#vcap',mm);if(c)c.textContent='إيميلات النهارده: '+n+' من '+VCAP+(n>=VCAP?' · وصلنا الحد، خليها لبكرة أو اتأكد إنها مهمة.':'')});
        es.onclick=function(){var y={to:W.email,su:$('#vsu',mm).value,body:$('#vbd',mm).value};es.href=MOB?mailtoUrl(y):jGmail(y);if(MOB)es.removeAttribute('target');vLog(W,'email',y.su,'VB:'+M.k);toast('اتسجّل ✓');after()}}
      var ed=$('#ved',mm);if(ed){vSentToday().then(function(n){var c=$('#vcap',mm);if(c)c.textContent='إيميلات النهارده: '+n+' من '+VCAP});
        ed.onclick=function(){var y={to:W.email,su:$('#vsu',mm).value,body:$('#vbd',mm).value};ed.disabled=true;ed.innerHTML='<span class="spin"></span> بنبعت…';
          mSendDirect([y]).then(function(j){var r=(j.results||[])[0]||{};if(!r.sent){ed.textContent='ما اتبعت: '+(r.why||'—');toast('ما اتبعت: '+(r.why||'—'),true);return}ed.textContent='اتبعت ✓';vLog(W,'email',y.su,'VB:'+M.k+':direct');toast('الإيميل اتبعت ✓ · الباقي النهارده '+j.left);after()},function(e){ed.disabled=false;ed.textContent='✉️ جرّب تاني';toast('ما اتبعت: '+e.message,true)})}}
      var fu=$('#vfu',mm);if(fu)fu.onclick=function(){vFollow([W],fu)}})}

/* founder 3 Dec: «فرص ساخنة». Hot people (site behavior + CRM) in one list, each with an owner (المؤسس / أحمد), WHY they are hot,
   a guess that shows we understood them, and ONE click: email when we have it (direct send if set up, otherwise Gmail opens ready),
   otherwise WhatsApp opens with the message. Freelancers get the diagnosis, people we already know get a soft yes/no.
   Rules kept: do-not-contact hidden, contacted in the last 48h → WhatsApp not email, shared 80/day email cap, medium/Class A only for the founder. */
function vGuess(v,W){var P={};v.S.forEach(function(s){Object.keys(s.pages).forEach(function(p){P[p]=1})});var ps=Object.keys(P).join(' '),co=W.seg=='medium'||W.seg=='classA',g='';
  if(/companies/.test(ps)||co)g='عندكم منتج أو خدمة قوية، بس النمو ما ماشي بنفس سرعة الصرف على التسويق، والأرقام بتطلع وتنزل من شهر لشهر.';
  else if(/sales-closing|\/pay\//.test(ps))g='عندك ناس بتسأل وبتهتم، بس كتير منهم بيختفوا أول ما تقول السعر.';
  else if(/books\/growth|bundle-growth/.test(ps))g='شغلك نفسو كويس، بس العملاء الجداد ما جايين بانتظام: شهر زحمة وشهر فاضي.';
  else if(/books\/start|bundle-start/.test(ps)||W.seg=='freelancer'||W.seg=='starter')g='لسه في مرحلة البناء، وأصعب حاجة هسه أول عملاء يدفعوا ويثقوا فيك.';
  else if(/\/small\//.test(ps))g='مشروعك شغال، بس إنت شايل كل حاجة براك: التسويق والرد والبيع، والوقت ما بيكفي.';
  else if(/academy|workshop/.test(ps))g='إنت جاد في إنك تتعلم النظام صاح، ما عايز حلول مؤقتة.';
  else if(/\/tools\//.test(ps))g='إنت زول بيحب يشوف الأرقام قبل ما يقرر، ودي حاجة نادرة.';
  if(!g)return '';return (co?'خلونا نخمّن: ':'خليني أخمّن: ')+g+(co?' صاح كلامنا؟':' صاح كلامي؟')}
/* founder 25 Dec: two owners only. المؤسس = medium/Class A, or small with monthly income $2,000+ and score 80+. أحمد = everyone else (he books medium companies, never prices or closes them). */
function hOwner(W,c,sc){c=c||{};var seg=W.seg||c.segment||'',dx=parseInt(dg(c,'Score'),10)||0;
  return seg=='medium'||seg=='classA'||(seg=='small'&&cIncome(c)>=2000&&Math.max(sc||0,dx)>=80)?'founder':'ahmed'}
/* the next step matches the person: a session with Ahmed for hot or consultation-fit people, the booklets for the rest */
function hSession(W,c,sc,hot){c=c||{};var seg=W.seg||c.segment||'';sc=Math.max(sc||0,parseInt(dg(c,'Score'),10)||0);
  return !!(hot||sc>=60||c.temperature=='hot'||(seg=='small'&&isDx(c))||cIncome(c)>=2000||/جلسة|استشار|مكالمة/.test(dg(c,'الخطوة المطلوبة')||''))}
function hTierMsg(M,own,ses){if(own=='founder'||M.k=='order'||M.k=='pay')return M;var S=cSite(),bk=S+'academy/?src=hot-ahmed';
  var wa=ses?'ولو حابب نرتّبها مع بعض، ممكن أقعد معاك 20 دقيقة ونطلع بخطة لمشروعك إنت. رد بكلمة «جلسة» وبنحدد الموعد.':'ولو حابب تبدأ براك من النهارده، الكتيبات مكتوبة للسوق السوداني، كل واحد بيتقرا في قعدة وفيهو تمرين تطبّقو نفس اليوم:\n'+bk;
  var em=ses?'ولو حابب نرتّبها مع بعض، أستاذ أحمد حسن من فريقنا ممكن يقعد معاك 20 دقيقة ويطلع معاك بخطة لمشروعك إنت. رد بكلمة «جلسة» وبنحدد الموعد.':wa;
  function add(t,x,sig){var i=t.lastIndexOf(sig);return i>0?t.slice(0,i)+'\n\n'+x+t.slice(i):t+'\n\n'+x}
  function m3(e){return ses?(e?'3️⃣ أو رد بكلمة «جلسة»، وأستاذ أحمد حسن بيقعد معاك 20 دقيقة ويطلع معاك بخطة لمشروعك.':'3️⃣ أو رد بكلمة «جلسة»، وبقعد معاك 20 دقيقة ونطلع بخطة لمشروعك.'):'3️⃣ أو ابدأ بالكتيبات: مكتوبة للسوق السوداني، وكل واحد بيتقرا في قعدة: '+bk}
  if(/\n3️⃣[^\n]*/.test(M.wa)){if(!ses){M.wa=M.wa.replace(' (كلو مجاني)','');M.body=M.body.replace(' (كلو مجاني)','')}M.wa=M.wa.replace(/\n3️⃣[^\n]*/,'\n'+m3(0));M.body=M.body.replace(/\n3️⃣[^\n]*/,'\n'+m3(1));return M}
  M.wa=add(M.wa,wa,'\n\nأحمد حسن');M.body=add(M.body,em,'\n\nتحياتي');return M}
var HOWN={founder:['المؤسس','g'],ahmed:['أحمد','a']};
/* one click: email if we have it (and nothing sent in the last 48h), else WhatsApp */
function oneClick(M,btn,c48,done){var W=M.W;if(W.dnc){toast('الزول ده في قائمة ممنوع التواصل',true);return}
  var useEm=W.email&&!c48,y={to:W.email,su:M.su,body:M.body};
  function mark(t){if(btn){btn.textContent=t;btn.disabled=true}toast(t+' ✓');if(done)done()}
  function waGo(){if(!W.phone){toast('ما عندو رقم واتساب',true);return}window.open(wa(W.phone,M.wa),'_blank');vLog(W,'whatsapp',M.wa,'HOT1:'+M.k);mark('💬 اتفتح')}
  if(!useEm)return waGo();
  if(!MAILD().url){if(MOB)location.href=mailtoUrl(y);else window.open(jGmail(y),'_blank');vLog(W,'email',y.su,'HOT1:'+M.k);return mark('✉️ جاهز في Gmail')}
  if(btn){btn.disabled=true;btn.innerHTML='<span class="spin"></span>'}
  vSentToday().then(function(n){if(n>=VCAP){M.W=Object.assign({},W,{email:''});if(btn){btn.disabled=false;btn.textContent='💬 واتساب'}toast('وصلنا حد الـ'+VCAP+' إيميل النهارده. اضغط تاني يفتح واتساب.',true);return}
    return mSendDirect([y]).then(function(j){var r=(j.results||[])[0]||{};if(!r.sent){if(btn){btn.disabled=false;btn.textContent='⚡ جرّب تاني'}toast('ما اتبعت: '+(r.why||'—'),true);return}vLog(W,'email',y.su,'HOT1:'+M.k+':direct');mark('✉️ اتبعت')})})
  .catch(function(e){if(btn){btn.disabled=false;btn.textContent='⚡ جرّب تاني'}toast('ما اتبعت: '+e.message,true)})}
/* founder 4 Dec 2026: «نبض السوق» blog subscribers per sector + premium requests, so the newsletter list is ready without sorting leads by hand.
   Reads blog_subscribers when supabase/blog.sql is installed; until then it reads the CRM leads the blog form creates (source blog:…). */
var BSEC={fmcg:'السلع الاستهلاكية',mining:'التعدين',energy:'الطاقة',telecom:'الاتصالات والتقنية',finance:'المال والمصارف',economy:'الاقتصاد العام'};
function blogLeads(r){var inv={};Object.keys(BSEC).forEach(function(k){inv[BSEC[k]]=k});
  return r.map(function(c){var n=c.notes||'',m=n.match(/القطاعات:\s*([^·]+)/),secs=m?m[1].split(/[،,]/).map(function(x){x=x.trim();return BSEC[x]?x:inv[x]}).filter(Boolean):[],t=n.match(/طلب عضوية:\s*(\w+)/);
    return {id:c.id,name:c.name,email:c.email,company:c.company,phone:c.phone,role:((n.match(/المنصب:\s*([^·]+)/)||[])[1]||'').trim(),sectors:secs,tier:t?t[1]:'free',at:c.created_at,source:c.source,topic:((n.match(/يريد أن نكتب عن:\s*([^·]+)/)||[])[1]||'').trim()}})}
/* union: blog_subscribers (when installed) + blog leads in the CRM that the table doesn't have yet (sign-ups before the install) */
function blogRows(){var tb=DB.list('blog_subscribers',{order:['created_at',false],limit:5000}).then(function(r){return r.filter(function(x){return x.status!='unsubscribed'}).map(function(x){return {id:x.contact_id,name:x.name,email:x.email,company:x.company,role:x.role,city:x.city,sectors:x.sectors||[],tier:x.tier||'free',at:x.created_at,source:x.source,topic:x.topic}})},function(){return null});
  var ld=DB.list('contacts',{like:['source','blog:%'],order:['created_at',false],limit:5000}).then(blogLeads,function(){return []});
  return Promise.all([tb,ld]).then(function(r){var t=r[0]||[],seen={};t.forEach(function(x){seen[(x.email||'').toLowerCase()]=1});
    return {src:r[0]?'table':'leads',rows:t.concat(r[1].filter(function(x){return !seen[(x.email||'').toLowerCase()]}))}})}
var BART={'gold-lost-a-third':'الذهب خسر ثلث قيمته','ramadan-2027-fmcg-math':'حسبة رمضان 2027','solar-market-sudan':'سوق الطاقة الشمسية','internet-from-the-sky':'الإنترنت من السماء','gum-arabic-origin':'الصمغ العربي','when-bankak-went-down':'يوم تعطّل التطبيق'};
function blogVisits(E){if(E==null)return '<div class="card sec"><h2>زوار المدونة</h2><p class="muted">ما قدرنا نقرأ الزيارات هسي (جدول الزوار ما ظاهر). جرّب تحدّث الصفحة، ولو استمر شوف صفحة <a href="#/visitors">الزوار</a>.</p></div>';
  var day=today(),wk=addDays(day,-6),V={},S={},Sd={},art={},src={},daysN={},dur=[],sc=[],tdy={};
  E.forEach(function(e){var dd=new Date(e.ts).toLocaleDateString('en-CA',{timeZone:TZ}),m=(e.path||'').match(/^\/site\/blog\/([^/]+)\//),a=m?m[1]:'(الرئيسية/القطاعات)';
    if(e.type=='view'){V[e.vid]=1;if(!S[e.sid]){S[e.sid]=1;daysN[dd]=(daysN[dd]||0)+1;if(dd==day)tdy[e.sid]=1;var k=(e.src||'').trim()||(e.ref?'ref: '+String(e.ref).replace(/^https?:\/\/(www\.)?/,'').split('/')[0]:'مباشر');src[k]=(src[k]||0)+1}
      var A=art[a]=art[a]||{v:0,p:{},d:[]};A.v++;A.p[e.vid]=1}
    if(e.type=='leave'){if(e.dur)dur.push(e.dur);if(e.scroll!=null)sc.push(e.scroll);if(art[a]&&e.dur)art[a].d.push(e.dur)}});
  var avg=function(x){return x.length?Math.round(x.reduce(function(s,v){return s+v},0)/x.length):0},mmss=function(t){return Math.floor(t/60)+':'+('0'+t%60).slice(-2)};
  var ses=Object.keys(S).length,ppl=Object.keys(V).length,w7=0;Object.keys(daysN).forEach(function(k){if(k>=wk)w7+=daysN[k]});
  var bars=[],mx=1;for(var i=13;i>=0;i--){var d0=addDays(day,-i);bars.push({d:d0.slice(5),n:daysN[d0]||0});mx=Math.max(mx,daysN[d0]||0)}
  var AR=Object.keys(art).map(function(k){return {k:k,v:art[k].v,p:Object.keys(art[k].p).length,t:avg(art[k].d)}}).sort(function(a,b){return b.v-a.v});
  var SR=Object.keys(src).map(function(k){return [k,src[k]]}).sort(function(a,b){return b[1]-a[1]}).slice(0,12);
  var kp=function(v,l,s){return '<div class="card kpi"><span class="l">'+l+'</span><span class="v num">'+v+'</span><span class="s">'+(s||'&nbsp;')+'</span></div>'};
  return '<h2 class="sec" style="margin-bottom:8px">👀 زوار المدونة <span class="dim" style="font-size:13px">آخر 30 يوم</span></h2>'+
    '<div class="grid g4">'+kp(Object.keys(tdy).length,'زيارات النهارده')+kp(w7,'زيارات آخر 7 أيام')+kp(ppl,'أشخاص','('+ses+' زيارة في 30 يوم)')+kp(mmss(avg(dur)),'متوسط القراية (دقيقة)','نزلوا '+avg(sc)+'% من الصفحة')+'</div>'+
    '<div class="grid g2 sec"><div class="card"><h2>الزيارات يوم بيوم</h2><div class="bars">'+bars.map(function(x){return '<i class="'+(x.n?'':'z')+'" style="height:'+(x.n?Math.max(4,x.n/mx*100):3)+'%" data-t="'+x.d+' · '+x.n+' زيارة"></i>'}).join('')+'</div></div>'+
    '<div class="card"><h2>جايين من وين</h2>'+(SR.length?'<div class="list">'+SR.map(function(x){return '<div class="row"><div class="grow"><div class="t" style="direction:ltr;text-align:right">'+esc(x[0])+'</div></div><span class="num">'+x[1]+'</span></div>'}).join('')+'</div>':'<p class="muted">لسه ما في زيارات.</p>')+'</div></div>'+
    '<div class="card sec"><h2>المقالات</h2>'+(AR.length?'<div class="list">'+AR.map(function(x){return '<div class="row"><div class="grow"><div class="t">'+esc(BART[x.k]||x.k)+'</div><div class="sub">'+x.p+' شخص · متوسط القراية '+mmss(x.t)+'</div></div><span class="num">'+x.v+'</span><span class="dim" style="font-size:12px">مشاهدة</span></div>'}).join('')+'</div>':'<p class="muted">لسه ما في مشاهدات للمقالات.</p>')+'</div>';}
function pBlog(m){var q=new URLSearchParams(location.hash.split('?')[1]||''),sec=q.get('s')||'',tier=q.get('t')||'';
  var vsince=new Date(Date.now()-31*864e5).toISOString();
  return Promise.all([blogRows(),DB.list('orders',{like:['product_name','%نبض السوق%'],order:['created_at',false],limit:2000}).catch(function(){return []}),
    (DB.mode=='demo'?Promise.resolve(demoEvents()):DB.list('site_events',{like:['path','/site/blog/%'],gte:['ts',vsince],order:['ts',true],limit:40000,fresh:true})).then(function(E){return (E||[]).filter(function(e){return /^\/site\/blog\//.test(e.path||'')})},function(){return null})]).then(function(r){var all=r[0].rows,ords=r[1],wk=Date.now()-7*864e5,BV=blogVisits(r[2]);
    var paid={},pend=0;ords.forEach(function(o){if(o.status=='confirmed'||o.status=='delivered')paid[(o.customer_email||'').toLowerCase()]=1;else if(o.status=='pending_confirm'||o.status=='pending_receipt')pend++});
    var cnt={};Object.keys(BSEC).forEach(function(k){cnt[k]=0});all.forEach(function(x){x.sectors.forEach(function(s){if(s in cnt)cnt[s]++})});
    var prem=all.filter(function(x){return x.tier=='council'}),exe=all.filter(function(x){return x.tier=='executive'}),mx=Math.max.apply(null,Object.keys(cnt).map(function(k){return cnt[k]}).concat([1]));
    var rows=all.filter(function(x){return (!sec||x.sectors.indexOf(sec)>-1)&&(!tier||x.tier==tier)});
    var TL={free:'قارئ',council:'بريميوم',executive:'تنفيذي'},TC={free:'',council:'b',executive:'g'};
    var lnk=function(s,t){return '#/blog?'+(s?'s='+s:'')+(s&&t?'&':'')+(t?'t='+t:'')};
    m.innerHTML=head('نبض السوق','مشتركين المدونة بالقطاع، وطلبات البريميوم والتنفيذي.'+(r[0].src=='leads'?' (القراءة من ليدز المدونة لحدي ما ملف blog.sql يتشغّل.)':''),'<button class="btn" id="bcsv">⬇ CSV '+(sec?BSEC[sec]:'الكل')+'</button><a class="btn" target="_blank" rel="noopener" href="https://mindupagency249-rgb.github.io/mind-up/site/blog/">افتح المدونة</a>')+
    '<div class="grid g4 sec">'+[[all.length,'كل المشتركين','آخر 7 أيام: +'+all.filter(function(x){return new Date(x.at)>wk}).length],[prem.length,'اختاروا البريميوم','12,000 جنيه/شهر'],[Object.keys(paid).length,'بريميوم مدفوع',pend+' منتظر تأكيد الدفع'],[exe.length,'طلبات التنفيذي','بالترشيح']]
      .map(function(k,i){return '<div class="card kpi reveal" style="animation-delay:'+i*60+'ms"><span class="l">'+k[1]+'</span><span class="v num">'+k[0]+'</span><span class="s">'+k[2]+'</span></div>'}).join('')+'</div>'+
    BV+'<div class="card sec"><h2>المشتركين حسب القطاع</h2><div class="list">'+Object.keys(BSEC).map(function(k){return '<a class="row" href="'+lnk(sec==k?'':k,tier)+'" style="color:inherit'+(sec==k?';background:rgba(35,183,116,.12)':'')+'"><div class="grow"><div class="t">'+BSEC[k]+'</div><div style="height:6px;border-radius:4px;background:rgba(127,127,127,.18);margin-top:6px"><i style="display:block;height:100%;border-radius:4px;background:#23B774;width:'+(cnt[k]/mx*100)+'%"></i></div></div><span class="num" style="min-width:40px;text-align:left">'+cnt[k]+'</span></a>'}).join('')+'</div></div>'+
    '<div class="card sec"><div class="hd" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><h2 style="margin:0">القائمة'+(sec?' · '+BSEC[sec]:'')+' ('+rows.length+')</h2>'+['','free','council','executive'].map(function(t){return '<a class="chip '+(tier==t?'g':'')+'" href="'+lnk(sec,t)+'">'+(t?TL[t]:'الكل')+'</a>'}).join('')+'</div>'+
    (rows.length?'<div class="list">'+rows.slice(0,300).map(function(x){var pd=paid[(x.email||'').toLowerCase()];return '<div class="row"><span class="chip '+TC[x.tier]+'">'+TL[x.tier]+(x.tier=='council'?(pd?' ✓ مدفوع':' · ما دفع'):'')+'</span><div class="grow"><div class="t">'+(x.id?'<a href="#/contact/'+x.id+'">'+esc(x.name)+'</a>':esc(x.name))+(x.company?' · '+esc(x.company):'')+'</div><div class="sub">'+esc(x.email||'')+' · '+x.sectors.map(function(s){return BSEC[s]}).join('، ')+(x.role?' · '+esc(x.role):'')+(x.topic?' · عايز نكتب عن: '+esc(x.topic):'')+' · '+fdate(x.at)+'</div></div>'+(x.email?'<a class="btn sm" href="mailto:'+esc(x.email)+'">إيميل</a>':'')+(x.phone?'<a class="btn sm wa" target="_blank" rel="noopener" href="'+wa(x.phone)+'">واتساب</a>':'')+'</div>'}).join('')+'</div>'
      :'<p class="muted">لسه ما في مشتركين هنا.</p>')+'</div>';
    $('#bcsv').onclick=function(){var h=['name','email','company','role','sectors','tier','paid','date','source'],c=function(v){v=String(v==null?'':v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
      var t='﻿'+h.join(',')+'\n'+rows.map(function(x){return [x.name,x.email,x.company,x.role,x.sectors.map(function(s){return BSEC[s]}).join(' / '),TL[x.tier],paid[(x.email||'').toLowerCase()]?'yes':'',(x.at||'').slice(0,10),x.source].map(c).join(',')}).join('\n');
      var a=d.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv'}));a.download='nabd-alsouq-'+(sec||'all')+'.csv';a.click()}})}
function pHot(m){var since=new Date(Date.now()-3*864e5).toISOString(),own='all';try{own=localStorage.getItem('mu_hown')||'all'}catch(x){}if(own=='ethar')own='ahmed';try{if(USER&&USER.role=='sales'&&!localStorage.getItem('mu_hown'))own='ahmed'}catch(x){}
  return Promise.all([DB.mode=='demo'?Promise.resolve(demoEvents()):DB.list('site_events',{gte:['ts',since],order:['ts',true],limit:40000,fresh:true}).catch(function(){return []}),
    DB.list('contacts',{select:'id,code,source,name,company,phone,email,segment,stage,temperature,do_not_contact,details,created_at',limit:10000}).catch(function(){return []}),
    vTouched(7*24),
    DB.list('orders',{in:['status',['pending_confirm','pending_receipt']],select:'contact_id,product_name,amount_usd,status'}).catch(function(){return []}),
    DB.list('orders',{in:['status',['pending_confirm','pending_receipt','confirmed']],order:['created_at',false],limit:300,fresh:true}).catch(function(){return []})]).then(function(r){
    /* 10 Dec (sales report): a paid receipt waited 3 days (7→10 Dec) without delivery. Any order whose receipt arrived, or whose payment was confirmed,
       and that is still not delivered after 12 hours shows as a red alert at the top of this page until it is delivered or cancelled. */
    var STK=(r[4]||[]).filter(function(o){if(o.deleted_at)return false;if(o.status=='pending_receipt'&&!o.receipt_url)return false;
      var t=new Date(o.status=='confirmed'?(o.updated_at||o.created_at):o.created_at).getTime();return t&&Date.now()-t>12*36e5}).sort(function(a,b){return new Date(a.created_at)-new Date(b.created_at)});
    var SB=STK.length?'<div class="card" style="border:1px solid rgba(240,82,82,.55);background:rgba(240,82,82,.08);margin-bottom:12px"><div class="t" style="font-weight:800;margin-bottom:6px">⚠️ إيصال وصل ولسه ما اتسلّم ('+STK.length+')</div>'+
      '<div class="sub" style="margin-bottom:8px">ناس دفعوا ومستنين الطلب أكتر من 12 ساعة. طابق التحويل، أكّد الدفع، وسلّم من صفحة الطلبات. الهدف: التسليم في أقل من 12 ساعة.</div><div class="list">'+
      STK.map(function(o){return '<div class="row" style="flex-wrap:wrap"><span class="chip r">'+ago(o.created_at)+'</span><div class="grow"><div class="t">'+esc(o.customer_name||'عميل')+' · '+esc(o.product_name||'')+'</div><div class="sub">'+
        (o.amount_usd?'$'+o.amount_usd:'')+(o.amount_sdg?' · '+Number(o.amount_sdg).toLocaleString('en')+' جنيه':'')+' · '+esc((L.ostatus||{})[o.status]||o.status)+(o.request_id?' · <span class="num">'+esc(o.request_id)+'</span>':'')+'</div></div><a class="btn sm pri" href="#/orders">سلّم الطلب</a></div>'}).join('')+'</div></div>':'';
    /* founder 8 Dec: once someone got the first hot message (email or WhatsApp) they leave this one-click list for 7 days, so the same message is never offered twice.
       Their next steps are the different follow-up emails in «فرص الإغلاق» (حار → نظام الإيميل). */
    var E=r[0],CS=r[1],T=r[2],O=r[3],ord={},seen={},HL=[],done=function(W){return vWas(T,W)};O.forEach(function(o){if(o.contact_id)ord[o.contact_id]=o});
    var MV=vModel(E,CS);
    Object.keys(MV.V).forEach(function(k){var v=MV.V[k],W=vWho(v);if(!(W.email||W.phone)||W.dnc)return;
      if(v.temp!='hot')return;if(W.id)seen[W.id]=1;
      var ow=hOwner(W,v.contact,v.score);HL.push({sc:v.score,W:W,M:hTierMsg(vMsg(v),ow,hSession(W,v.contact,v.score,v.temp=='hot'||v.pay||v.wa)),why:v.why,own:ow,last:v.last,ord:W.id&&ord[W.id]})});
    CS.forEach(function(c){if(seen[c.id]||c.do_not_contact||c.stage=='lost'||c.stage=='client'||!(c.email||c.phone))return;var o=ord[c.id];
      if(!(o||c.stage=='negotiation'||c.stage=='proposal'))return;
      var x=cMail(c,dg(c,'الاختناق (Constraint)')||cProblem(c),null),why=[];if(o)why.push('طلب ما اكتمل: '+(o.product_name||''));if(c.temperature=='hot')why.push('مصنّف حار 🔥');if(c.stage=='negotiation'||c.stage=='proposal')why.push('في مرحلة '+((L.stage||{})[c.stage]||c.stage));
      if(o){var nm=(c.name||'').trim().split(/\s+/)[0];x.k='order';x.su=(nm?nm+'، ':'')+'طلبك في «'+(o.product_name||'')+'»';
        x.wa='سلام '+nm+' 🌷\nمعاك أحمد حسن من Mind Up.\n\nطلبك في «'+(o.product_name||'')+'» لسه مفتوح، وقلت أطمّن عليك بنفسي. لو التحويل علّق أو عندك سؤال صغير، رد عليّ بكلمة وبحلّها معاك هسه.\n\nأحمد حسن';
        x.body='سلام '+nm+'،\nأنا وليد من فريق Mind Up.\n\nطلبك في «'+(o.product_name||'')+'» لسه مفتوح، وحبيت أطمّن عليك بنفسي. أحياناً التحويل بيعلّق أو بيكون في سؤال صغير، وده عادي جداً.\n\nلو في أي حاجة وقفتك، رد على الإيميل ده بسطر وبنحلّها معاك النهارده.\n\nتحياتي،\nوليد\nMind Up · واتساب: wa.me/'+(C.whatsapp||'249119744949')}
      var sc0=parseInt(dg(c,'Score'),10)||(o?90:c.temperature=='hot'?70:60),ow=hOwner(x.W,c,sc0);HL.push({sc:sc0,W:x.W,M:hTierMsg(x,ow,hSession(x.W,c,sc0,!!o||c.stage=='negotiation')),why:why,own:ow,last:c.created_at,ord:o})});
    HL.forEach(function(x){x.done=done(x.W)});HL.sort(function(a,b){return (a.done?1:0)-(b.done?1:0)||(b.ord?1:0)-(a.ord?1:0)||b.sc-a.sc});
    function draw(){var V=HL.filter(function(x){return own=='all'||x.own==own}),cnt=function(o){return HL.filter(function(x){return x.own==o}).length};
      m.innerHTML=head('🔥 فرص ساخنة','الناس الأقرب للشراء من سلوكهم في الموقع وبياناتهم (آخر 3 أيام). كل واحد عندو رسالة جاهزة من سلوكو، وزرار واحد: إيميل لو عندو، واتساب لو ما عندو.')+SB+
        '<div class="ctabs">'+[['all','الكل',HL.length],['ahmed','أحمد',cnt('ahmed')],['founder','المؤسس',cnt('founder')]].map(function(t){return '<button class="ctab'+(t[0]==own?' on':'')+'" data-o="'+t[0]+'">'+t[1]+' <b>'+t[2]+'</b></button>'}).join('')+'</div>'+
        '<div class="card"><div class="list">'+(V.map(function(x,i){var W=x.W,cc=x.done,em=W.email&&!cc,fo=x.own=='founder';
          return '<div class="row" style="align-items:flex-start;flex-wrap:wrap"><span class="chip '+(x.sc>=60?'g':'a')+' num">'+x.sc+'</span><div class="grow"><div class="t">'+esc(W.name||'زائر')+' <span class="chip '+HOWN[x.own][1]+'" style="font-size:11px">'+HOWN[x.own][0]+'</span> <span class="dim" style="font-size:12px">'+esc((L.seg||{})[W.seg]||'')+'</span></div>'+
            '<div class="sub">'+esc((x.why||[]).slice(0,4).join('، '))+(x.last?' · '+ago(x.last):'')+'</div>'+(cc?'<div class="sub dim" style="font-size:11px">✓ وصلتو رسالتنا الأولى آخر 7 أيام. المتابعة الجاية من «فرص الإغلاق»، ما بنرسل ليهو نفس الرسالة تاني.</div>':'')+
            (fo?'<div class="sub dim" style="font-size:11px">'+(W.seg=='medium'?'شركة متوسطة: أحمد بيحجز الموعد بس (من غير سعر)، والمؤسس بيقعد معاهم ويقفل.':'Class A، أو مشروع دخلو $2,000 وفوق ونتيجتو 80+: المؤسس بيتواصل بنفسو.')+'</div>':'<div class="sub dim" style="font-size:11px">أحمد: تواصل، تأهيل، وإغلاق.</div>')+'</div>'+
            (cc?'<button class="btn sm" disabled style="opacity:.6">✓ اتواصلنا</button>':'<button class="btn sm pri'+(em?'':' wa')+'" data-one="'+i+'">⚡ '+(em?'إيميل':'واتساب')+'</button>')+'<button class="btn sm" data-ed="'+i+'" title="شوف الرسالة وعدّلها">✏️</button>'+(W.id?'<a class="btn sm" href="#/contact/'+W.id+'">العميل</a>':'')+'</div>'}).join('')||'<div class="empty">ما في فرص ساخنة في آخر 3 أيام.</div>')+'</div></div>'+
        '<p class="dim" style="font-size:11px;margin-top:8px">⚡ = ضغطة وحدة: الإيميل بيتبعت طوالي لو «الإرسال المباشر» مفعّل في الإعدادات (وإلا بيفتح Gmail جاهز)، والواتساب بيفتح بالرسالة. كل إرسال بيتسجّل في سجل العميل. الممنوعين من التواصل ما بيظهروا، والإيميل جوه حد الـ80 المشترك. وكل صباح 8:30 (ما عدا الجمعة) أحمد بيجيهو إيميل واحد بقائمتو.</p>';
      $$('.ctab[data-o]',m).forEach(function(b){b.onclick=function(){own=b.dataset.o;try{localStorage.setItem('mu_hown',own)}catch(x){}draw()}});
      $$('[data-one]',m).forEach(function(b){b.onclick=function(){var x=V[+b.dataset.one];oneClick(x.M,b,x.done,function(){x.done=true})}});
      $$('[data-ed]',m).forEach(function(b){b.onclick=function(){var x=V[+b.dataset.ed];mAct(x.M,x.W.email&&!x.done?'em':'wa',null,x.why)}})}
    draw()})}

/* founder 2 Dec 23:10: «بضغط في الإيميل بوديني جيميل… خليني أرسل الرسالة مباشرة».
   Direct send = a tiny Apps Script web app on mindupagency249 (GmailApp). URL + token saved on this device only (never in code). */
function MAILD(){try{return JSON.parse(localStorage.getItem('mu_maild')||'{}')}catch(x){return {}}}
function mSendDirect(list){/* list: [{to,su,body}] -> Promise({ok,sent,err}) */var D=MAILD();if(!D.url||!D.token)return Promise.reject(new Error('الإرسال المباشر لسه ما اتفعّل'));
  return fetch(D.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({token:D.token,msgs:list})}).then(function(r){return r.json()}).then(function(j){if(!j||!j.ok)throw new Error(j&&j.error||'ما اتبعت');return j})}
function MAILD_CODE(tok){/* guards (shared 80 cap, client reserve, suppression, 48h/person, 1/company/day) live in the script itself */return fetch('apps-script/DirectSend.gs?v='+Date.now()).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){return t.replace('__TOKEN__',tok)})}
/* one click for a whole list: group by behavior, one email per group, cap-aware.
   founder 8 Dec: no person gets the same email twice. Anyone emailed in the last 48h is taken out before the window opens,
   each group's button works once, the shared 80 count is read right, and the lists refresh after sending so the sent people leave them. */
function vAfterSend(L){L.forEach(function(x){var c=x.c||null,id=x.W&&x.W.id;if(!id)return;var up={next_follow_up:addDays(today(),2)};if(c&&c.next_follow_up&&c.next_follow_up>up.next_follow_up)delete up.next_follow_up;if(c&&c.stage=='lead')up.stage='contacted';if(!Object.keys(up).length)return;
  DB.update('contacts',id,up).then(function(){if(c)Object.assign(c,up)}).catch(function(){})})}
function vBulk(items,title){/* items: [{W, k, su, body}] */
  Promise.all([vSentToday(),vTouched(48)]).then(function(r){var sent=r[0],T=r[1],skip=0;
  var seen={},G={};items.forEach(function(x){var W=x.W;if(!W.email||W.dnc||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(W.email)||seen[W.email])return;seen[W.email]=1;if(vWas(T,W,true)){skip++;return}var gk=x.g||x.k;(G[gk]||(G[gk]={k:x.k,gl:x.gl||VKN[x.k]||x.k,L:[],su:x.su,body:x.body})).L.push(x)});
  var K=Object.keys(G);if(!K.length){toast(skip?'كل الناس في القائمة دي وصلهم إيميل آخر 48 ساعة ('+skip+'). الإيميل الجاي بعد يومين، أو كلمهم واتساب.':'ما في إيميلات صالحة في القائمة دي',true);return}
    var left=Math.max(0,VCAP-sent),tot=K.reduce(function(t,k){return t+G[k].L.length},0),direct=!!MAILD().url,changed=false;
    modal('✉️ '+esc(title),'<p style="font-size:13px"><b class="num">'+tot+'</b> إيميل في <b class="num">'+K.length+'</b> مجموعة حسب سلوكهم. كل مجموعة ليها رسالتها.'+(direct?' «ابعت هسه» بيبعت لكل واحد إيميل براهو من mindupagency249.':' الزرار بيفتح الإيميل جاهز بكل المجموعة (BCC، ما زول بيشوف إيميل التاني)، وإنت تضغط Send مرة وحدة.')+'</p>'+
      (skip?'<p class="chip a" style="margin:6px 0">اتشالوا '+skip+' وصلهم إيميل آخر 48 ساعة، عشان ما يجيهم نفس الإيميل تاني.</p>':'')+
      (!direct?'<p class="dim" style="font-size:12px;margin:6px 0">عايز الكليك الواحد يبعت براهو من غير Gmail؟ فعّل <a href="#/settings">«الإرسال المباشر»</a> في الإعدادات مرة وحدة.</p>':'')+
      '<p class="dim" style="font-size:12px;margin:6px 0 10px">حد الإيميلات المشترك: اتبعت النهارده '+sent+' من '+VCAP+' · الباقي <b class="num">'+left+'</b>.'+(tot>left?' القائمة أكبر من الباقي: كل مجموعة بتتقصّ للباقي، والباقين بيظهروا تاني بكرة.':'')+' الممنوعين والمكررين اتشالوا.</p>'+
      K.map(function(k,i){var g=G[k];return '<div class="card" style="padding:12px;margin-top:10px"><b>'+esc(g.gl)+'</b> <span class="chip num">'+g.L.length+'</span><input class="in" data-gs="'+i+'" value="'+esc(g.su.replace(/^[^،]+، /,''))+'" style="margin-top:8px"><textarea class="in" data-gb="'+i+'" rows="7" style="margin-top:6px">'+esc(g.body.replace(/^سلام [^،\n]+،/,'السلام عليكم،'))+'</textarea>'+(direct?'<button class="btn pri sm" data-gd="'+i+'" style="margin-top:8px">✉️ ابعت هسه لكل واحد براهو ('+g.L.length+')</button>':'<a class="btn pri sm" data-go="'+i+'" target="_blank" rel="noopener" style="margin-top:8px">'+(MOB?'افتح الإيميل':'افتح Gmail')+' للمجموعة دي ('+g.L.length+')</a>')+' <button class="btn sm" data-one="'+i+'">رسالة لكل زول براهو</button></div>'}).join(''),
      function(mm,close){var used=0;function refresh(){if(changed)setTimeout(route,300)}$('.x',mm).onclick=function(){close();refresh()};mm.addEventListener('click',function(e){if(e.target==mm)refresh()});
        $$('[data-go]',mm).forEach(function(a){a.onclick=function(ev){if(a.dataset.done){ev.preventDefault();toast('المجموعة دي اتفتحت قبل شوية. ما بنرسل ليهم نفس الإيميل تاني.',true);return false}
          var g=G[K[+a.dataset.go]],room=Math.max(0,left-used),L=g.L.slice(0,room||0);if(!L.length){ev.preventDefault();toast('وصلنا حد الـ'+VCAP+' النهارده',true);return false}
          used+=L.length;var su=$('[data-gs="'+a.dataset.go+'"]',mm).value,bd=$('[data-gb="'+a.dataset.go+'"]',mm).value,bcc=L.map(function(x){return x.W.email}).join(',');
          a.href=MOB?'mailto:mindupagency249@gmail.com?bcc='+encodeURIComponent(bcc).replace(/%40/g,'@').replace(/%2C/g,',')+'&subject='+encodeURIComponent(su)+'&body='+encodeURIComponent(bd):
            'https://mail.google.com/mail/?authuser=mindupagency249@gmail.com&view=cm&fs=1&to=mindupagency249@gmail.com&bcc='+encodeURIComponent(bcc)+'&su='+encodeURIComponent(su)+'&body='+encodeURIComponent(bd);
          if(MOB)a.removeAttribute('target');a.dataset.done='1';changed=true;
          L.forEach(function(x){vLog(x.W,'email',su,'VB:bulk:'+g.k)});vAfterSend(L);setTimeout(function(){a.removeAttribute('href');a.textContent='اتفتح ✓ ('+L.length+')';a.classList.remove('pri');a.style.opacity=.6},50)}});
        $$('[data-gd]',mm).forEach(function(a){a.onclick=function(){var i=a.dataset.gd,g=G[K[+i]],room=Math.max(0,left-used),L=g.L.slice(0,room||0);if(!L.length){toast('وصلنا حد الـ'+VCAP+' النهارده',true);return}
          var su=$('[data-gs="'+i+'"]',mm).value,bd=$('[data-gb="'+i+'"]',mm).value;a.disabled=true;a.innerHTML='<span class="spin"></span> بنبعت…';
          var msgs=L.map(function(x){var f=(x.W.name||'').trim().split(/\s+/)[0];return {to:x.W.email,su:(f?f+'، ':'')+su,body:f?bd.replace(/^السلام عليكم،/,'سلام '+f+'،'):bd}});
          mSendDirect(msgs).then(function(j){var R=j.results||[],ok=0,why={},S=[];R.forEach(function(r,ix){if(r.sent){ok++;S.push(L[ix]);vLog(L[ix].W,'email',su,'VB:bulk:'+g.k+':direct')}else why[r.why||'—']=(why[r.why||'—']||0)+1});used+=ok;vAfterSend(S);if(ok)changed=true;
            a.textContent='اتبعت ✓ ('+ok+')';a.classList.remove('pri');var wk=Object.keys(why);toast('اتبعت '+ok+' إيميل'+(wk.length?' · ما اتبعت: '+wk.map(function(k){return why[k]+' ('+k+')'}).join('، '):'')+' ✓',!ok)},function(e){a.disabled=false;a.textContent='جرّب تاني';toast('ما اتبعت: '+e.message,true)})}});
        $$('[data-one]',mm).forEach(function(b){b.onclick=function(){var q=G[K[+b.dataset.one]].L.slice(),go=function(){var x=q.shift();if(!x){toast('خلصت المجموعة ✓');route();return}if(x.open)x.open(go);else if(x.v)vAct(x.v,'em',go);else mAct(x,'em',go)};
          var md=mm.closest('.modal')||mm;md.remove();go()}})})})}
/* heatmap: where people tap on each page (t.js sends x/y with every tap since 2 Dec) + how far they scroll */
function vHeat(E,box){if(!box)return;var P={};E.forEach(function(e){if(e.type!='click'||!e.meta||e.meta.y==null)return;var p=e.path||'/',g=P[p]||(P[p]={p:p,n:0});g.n++});
  var S={};E.forEach(function(e){if((e.type=='leave'||e.type=='hb')&&e.scroll){var p=e.path||'/',k=e.sid+'|'+p;S[k]={p:p,s:Math.max((S[k]||{}).s||0,e.scroll)}}});
  var pages=Object.keys(P).sort(function(a,b){return P[b].n-P[a].n});
  var allp={};Object.keys(S).forEach(function(k){allp[S[k].p]=1});Object.keys(allp).forEach(function(p){if(pages.indexOf(p)<0)pages.push(p)});
  if(!pages.length){box.innerHTML='<div class="empty">لسه ما في بيانات. الضغطات بتتسجّل من الليلة، وبتبدأ تظهر هنا أول ما الناس يزوروا.</div>';return}
  var cur=pages[0],dv='mobile';
  function draw(){var W=dv=='mobile'?390:1280,pts=E.filter(function(e){return e.type=='click'&&e.meta&&e.meta.y!=null&&(e.path||'/')==cur&&((e.device=='desktop')==(dv=='desktop'))});
    var sc=Object.keys(S).map(function(k){return S[k]}).filter(function(x){return x.p==cur}),band=[];for(var b=0;b<10;b++){var reach=sc.filter(function(x){return x.s>=b*10+5}).length;band.push(sc.length?Math.round(reach/sc.length*100):0)}
    var top=pts.reduce(function(o,e){var l=e.label||'—';o[l]=(o[l]||0)+1;return o},{}),TL=Object.keys(top).sort(function(a,b){return top[b]-top[a]}).slice(0,6);
    box.innerHTML='<div class="filters" style="margin-bottom:8px"><select class="in" id="hp">'+pages.map(function(p){return '<option value="'+esc(p)+'"'+(p==cur?' selected':'')+'>'+esc(pgName(p))+' ('+((P[p]||{}).n||0)+' ضغطة)</option>'}).join('')+'</select><select class="in" id="hd" style="width:auto"><option value="mobile"'+(dv=='mobile'?' selected':'')+'>📱 موبايل</option><option value="desktop"'+(dv=='desktop'?' selected':'')+'>💻 كمبيوتر</option></select></div>'+
      '<div class="hm-wrap"><div class="hm" id="hm"><div class="hm-in" id="hin"><div class="hm-band">'+band.map(function(x,i){return '<i style="opacity:'+(0.15+x/100*0.85)+'" title="'+x+'% وصلوا هنا"><span>'+x+'%</span></i>'}).join('')+'</div><iframe id="hf" title="معاينة الصفحة" scrolling="no" tabindex="-1"></iframe><div class="hm-dots" id="hdots"></div></div></div></div>'+
      '<p class="dim" style="font-size:12px;margin-top:8px">'+pts.length+' ضغطة على '+(dv=='mobile'?'الموبايل':'الكمبيوتر')+'. العمود الجنبي: كم في المية من الناس نزلوا لحد الجزء ده من الصفحة.</p>'+
      (TL.length?'<div class="list" style="margin-top:6px">'+TL.map(function(l){return '<div class="row"><div class="grow">'+esc(l)+'</div><b class="num">'+top[l]+'</b></div>'}).join('')+'</div>':'');
    $('#hp',box).onchange=function(){cur=this.value;draw()};$('#hd',box).onchange=function(){dv=this.value;draw()};
    var hm=$('#hm',box),f=$('#hf',box),k=hm.clientWidth/W;f.style.width=W+'px';f.style.transform='scale('+k+')';
    f.onload=function(){var h=1600;try{h=f.contentDocument.documentElement.scrollHeight;var st=f.contentDocument.createElement('style');st.textContent='.rv,.w{opacity:1!important;transform:none!important;filter:none!important}.gate,.tour,.mup-ov,.mu-fab,.mup-bar{display:none!important}*{animation:none!important;transition:none!important}';f.contentDocument.head.appendChild(st)}catch(x){}
      h=Math.min(h,12000);f.style.height=h+'px';$('#hin',box).style.height=Math.round(h*k)+'px';
      $('#hdots',box).innerHTML=pts.map(function(e){var x=+e.meta.x/1000*100,y=e.meta.yf!=null?+e.meta.yf/1000*100:Math.min(100,+e.meta.y/h*100);return '<i style="left:'+x+'%;top:'+y+'%"></i>'}).join('')};
    try{localStorage.setItem('mu_staff','1')}catch(x){}
    f.src='../'+String(cur).replace(/^\//,'')+(cur.indexOf('?')>-1?'&':'?')+'test=1'}
  draw()}

/* contacts (closer / diagnosis / contacts lists): a message from their site behavior when we have it, else from their diagnosis problem */
var PKN={leads:'مشكلتهم جلب العملاء',conversion:'الناس بتسأل وما بتشتري',retention:'العميل ما بيرجع',offer:'العرض والتسعير',start:'محتاجين أول عملاء',delivery:'الشغل واقف عليهم',profit:'الربح قليل',data:'ما في أرقام واضحة',brand:'الثقة',nodx:'ما عملوا التشخيص'};
Object.keys(PKN).forEach(function(k){VKN['p:'+k]=PKN[k]});
function cMail(c,con,vis){if(vis&&vis.score>=30){var M=vMsg(vis);M.W.id=c.id;M.W.email=M.W.email||String(c.email||'').trim().toLowerCase();M.W.phone=M.W.phone||c.phone;M.W.dnc=!!c.do_not_contact;M.c=c;return M}
  var big=c.segment=='medium'||c.segment=='classA',b=big?1:0,k=con?cKey(con):'nodx',nm=big?'':(c.name||'').trim().split(/\s+/)[0],J=jLinks(),S=cSite(),R=S.replace(/site\/$/,''),u,body,su;
  if(k=='nodx'||!CWHY[k]){k='nodx';u=R+'?src=vb-nodx';su=big?'تشخيص مجاني لشركتكم في 4 دقايق':'تشخيص مجاني لبزنسك في 4 دقايق';
    body=(big?'تشخيص مجاني في 4 دقايق بيوريكم وين بالضبط النمو واقف في شركتكم: جلب العملاء، ولا التحويل، ولا رجوع العميل.\nالنتيجة بتظهر طوالي، ومعاها أول خطوة.':'تشخيص مجاني في 4 دقايق بيوريك وين بالضبط بزنسك واقف: جلب العملاء، ولا التحويل، ولا رجوع العميل.\nالنتيجة بتظهر ليك طوالي، ومعاها أول خطوة.')+'\n\nابدأ من هنا: '+u}
  else{u=(big?J.co:c.segment=='freelancer'?S+'books/start/':S+'small/')+'?src=vb-'+k;su='بخصوص «'+String(con).slice(0,40)+'»';
    body=(big?'من تشخيصكم، أكبر حاجة واقفة قدامكم هي «':'من تشخيصك، أكبر حاجة واقفة قدامك هي «')+con+'».\n'+CWHY[k][b]+'\n\n'+CSTEP[k][b]+'\n'+(big?'ده بالظبط اللي عملناهو مع مصنع ديبلي: أكتر من 90 عميل محتمل في 14 يوم.':'وده ما محتاج ميزانية كبيرة، محتاج ترتيب صاح بس.')+'\n\n'+(big?'الطريقة اللي بنمشي بيها مع الشركات: ':'الخطوة المناسبة ليك: ')+u+'\n\n'+(big?'لو حابين 20 دقيقة نوريكم الخطة على أرقامكم، ردوا بكلمة «مكالمة».':'لو عندك سؤال قبل ما تبدأ، رد بسطر وبرد عليك بنفسي.')}
  var hi=nm?'سلام '+nm+'،':'السلام عليكم،';
  return{k:'p:'+k,g:'p:'+k+'|'+(con||''),gl:(con?'الاختناق: '+String(con).slice(0,50):PKN.nodx),su:(nm?nm+'، ':'')+su,body:hi+'\nأنا وليد من فريق Mind Up.\n\n'+body+'\n\nتحياتي،\nوليد\nMind Up · واتساب: wa.me/'+(C.whatsapp||'249119744949'),
    wa:hi+'\nأنا أحمد حسن من Mind Up 🌷\n\n'+body+'\n\nأحمد حسن',
    W:{id:c.id,name:c.name,phone:c.phone,email:String(c.email||'').trim().toLowerCase(),seg:c.segment,dnc:!!c.do_not_contact},c:c}}

/* ───────── quick capture: write anything, turn it into a lead or a task */
function pCapture(m){m.innerHTML=head('إدخال سريع','اكتب أي اسم أو رقم أو فكرة بسرعة، وحوّلها لـ Lead أو مهمة.')+
  '<div class="card"><textarea class="in" id="cq" rows="4" placeholder="مثلاً: أحمد صاحب مطعم في بحري 0912345678 عايز يكبّر الطلبات"></textarea>'+
  '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn pri" id="cl">حفظ كـ Lead</button><button class="btn" id="ct2">حفظ كمهمة لبكرة</button><button class="btn" id="ct3">مهمة لليوم</button></div><p class="dim" id="co" style="font-size:12px;margin-top:8px">الرقم بيتعرف براهو من النص.</p></div>';
  function txt(){return $('#cq').value.trim()}
  function done(msg,href){$('#cq').value='';rcClear();$('#co').innerHTML=msg+(href?' <a href="'+href+'">افتح ↗</a>':'');toast(msg)}
  $('#cl').onclick=function(){var s=txt();if(!s)return;var mm=s.match(/(\+?\d[\d\s-]{7,}\d)/),ph=mm?normPhone(mm[1]):null,name=(mm?s.replace(mm[1],''):s).replace(/\s+/g,' ').trim();
    var nm=name.split(/[،,.\-–]/)[0].trim().slice(0,60)||('Lead '+(ph||''));busy($('#cl'),true);
    DB.insert('contacts',{name:nm,phone:ph,source:'manual',stage:'lead',notes:s}).then(function(x){busy($('#cl'),false);done('اتحفظ Lead ✓','#/contact/'+(x&&x.id||''))},function(e){busy($('#cl'),false);fail(e)})};
  function task(due){var s=txt();if(!s)return;DB.insert('tasks',{title:s.slice(0,300),due:due}).then(function(){done('اتحفظت مهمة ✓','#/tasks')},fail)}
  $('#ct2').onclick=function(){task(addDays(today(),1))};$('#ct3').onclick=function(){task(today())}}


/* ───────── free workshop sign-ups from the site (event_registrations; before its SQL is run: contacts with source ws-…) */
var EVN={'ws-2026-12-02':'نظام جلب العملاء · الأربعاء 2 ديسمبر','ws-2026-12-09':'المبيعات والإغلاق · 9 ديسمبر','ws-2026-12-16':'التسويق بالذكاء الاصطناعي · 16 ديسمبر','ws-2026-12-23':'Business Growth Blueprint · 23 ديسمبر'};
var WSURL='https://mindupagency249-rgb.github.io/mind-up/ws/';
function siteFree(){var W=((window.MU||{}).academy||{}).workshops||[],o={},cut=Date.now()-3*864e5;
  W.forEach(function(w){if(+w.price||!w.date||new Date(w.date).getTime()<cut)return;var id='ws-'+w.date.slice(0,10);o[id]={name:w.name,date:w.date}});return o}
function evName(id,a){var s=siteFree()[id];return (a&&a[0]&&a[0].event_name)||(s?s.name+' · '+fdate(s.date):'')||EVN[id]||id}
function evLinks(){return '<span class="dim" style="font-size:12px">رابط التسجيل: <a href="'+WSURL+'" target="_blank" rel="noopener" onclick="event.stopPropagation()" class="num" dir="ltr" style="unicode-bidi:isolate">/mind-up/ws/</a> · رابط الحضور أثناء الورشة: <a href="'+WSURL+'?here=1" target="_blank" rel="noopener" onclick="event.stopPropagation()" class="num" dir="ltr" style="unicode-bidi:isolate">/ws/?here=1</a></span>'}
function evRegs(){return Promise.all([DB.list('event_registrations',{order:['registered_at',false],limit:5000}).catch(function(){return null}),DB.list('contacts',{select:'id,name,phone,email,segment,source,created_at,notes',limit:10000})]).then(function(r){
  var R=r[0]||[],seen={};R.forEach(function(x){seen[x.event_id+'|'+x.contact_id]=1});
  r[1].forEach(function(c){var m=/^(ws-[0-9-]+)(:attended)?$/.exec(c.source||'');if(!m||seen[m[1]+'|'+c.id])return;
    R.push({event_id:m[1],contact_id:c.id,name:c.name,phone:c.phone,email:c.email,segment:c.segment,status:m[2]?'attended':'registered',registered_at:c.created_at,goal:'',fallback:true})});
  var cn={};r[1].forEach(function(c){cn[c.id]=c});R.forEach(function(x){var c=cn[x.contact_id];if(c){x.name=x.name||c.name;x.phone=x.phone||c.phone}});
  return {R:R,installed:!!r[0]}})}
/* founder 30 Nov 19:45Z: for people who ATTENDED a workshop, one click = a thank-you from Ahmed by WhatsApp + email, built from how they behaved in the live room
   (minutes, left early, comments, questions, hands, polls, offer clicks; data from site/workshop/live -> ws_sessions/ws_events), with the life we give them,
   their real attendee bonus (site config workshopOffers) and ONE link that fits their type and score. Logged as [J:attend:d0] so the journey page won't repeat it. */
var WSQ=/[؟?]|^(كيف|شنو|ليه|متين|كم|هل|وين|منو|ياتو)\b/,WSB=/سعر|بكم|كم السعر|اشترك|أشترك|عايز|داير|ابدأ|أبدأ|الحزمة|الكورس|استشارة|جلسة|باقة|التسجيل|احجز|أحجز|الدفع/;
function wsAnalyze(r,ss,ev,c){var A={min:0,left:null,com:[],q:[],hand:0,poll:0,click:0,buy:0,score:0,why:[]};
  if(ss){A.min=Math.max(1,Math.round((new Date(ss.last_seen)-new Date(ss.joined_at))/6e4));if(ss.left_at)A.left=A.min}
  (ev||[]).forEach(function(e){var b=String(e.body||'');if(e.kind=='comment'){A.com.push(b);if(WSQ.test(b.trim()))A.q.push(b);if(WSB.test(b))A.buy++}else if(e.kind=='hand')A.hand++;else if(e.kind=='poll')A.poll++;else if(e.kind=='offer_click')A.click++;else if(e.kind=='leave'&&e.minute)A.left=e.minute});
  var sc=Math.min(45,Math.round(A.min*0.5));A.why.push('قعد '+A.min+' دقيقة'+(A.left&&A.min<60?' وطلع بدري (الدقيقة '+A.left+')':''));
  if(A.com.length){sc+=Math.min(20,A.com.length*6);A.why.push(A.com.length+' تعليق')}
  if(A.q.length){sc+=Math.min(12,A.q.length*6);A.why.push(A.q.length+' سؤال')}
  if(A.hand){sc+=8;A.why.push('رفع إيدو '+A.hand+' مرة')}
  if(A.poll){sc+=4;A.why.push('صوّت')}
  if(A.click){sc+=20;A.why.push('ضغط على العروض '+A.click+' مرة')}
  if(A.buy){sc+=15;A.why.push('كلامو فيهو نية شراء')}
  var d=c?parseInt(dg(c,'Score'),10):NaN;if(!isNaN(d)&&d>=45){sc+=5;A.why.push('Score التشخيص '+d)}
  A.score=Math.min(100,sc);A.temp=A.score>=60?'hot':A.score>=35?'warm':'cold';
  A.key=cKey(A.com.join(' ')+' '+(r.goal||'')+' '+(c?dg(c,'الاختناق (Constraint)'):''));return A}
function wsOffer(seg,A){var M=window.MU||{},O=M.workshopOffers||null,live=O&&new Date(O.until)>new Date(),S=cSite(),C=O&&O.code,
  until=live?new Date(O.until).toLocaleDateString('ar-EG-u-nu-latn',{timeZone:TZ,weekday:'long',day:'numeric',month:'long'})+' الساعة 11:59 بالليل':'';
  if(seg=='medium'||seg=='classA')return{k:'co',t:'جلسة 15 دقيقة مع أستاذ محمد'+(live?' + خصم '+O.packages+'% على الأنظمة':''),pct:live?O.packages:0,until:until,link:S+'companies/?src=ws-ty'+(A.key?'&dx='+A.key+'&open=call':'')+(seg=='classA'?'#large':'#medium')};
  if(seg=='small'){var pk=A.temp=='hot'||A.click||A.buy;return{k:pk?'cgb':'bdb',t:pk?'Client Growth Blueprint (شريك نمو شهري)':'Business Direction Blueprint (اتجاه وخطة 90 يوم)',pct:live?(pk?O.packages:O.consulting):0,until:until,link:live?S+'workshop/offer/?src=ws-ty':S+'small/?src=ws-ty'+(pk?'#cgb':'#bdb')}}
  var g=/leads|conversion|retention|profit|data/.test(A.key||'')&&seg!='starter';
  return{k:g?'growth':'start',t:g?'حزمة جذب العملاء وزيادة المبيعات':'حزمة البداية (15 كتيب وورشتين مسجّلتين)',pct:live?O.bundles:0,until:until,link:S+'books/'+(g?'growth':'start')+'/?src=ws-ty'+(live?'&ws='+C:'')}}
function wsMsg(r,c,A,of,evn){var seg=(c&&c.segment)||r.segment||'',co=seg=='medium'||seg=='classA',nm=co?((c&&(c.name||c.company))||r.name||''):String((c&&c.name)||r.name||'').split(' ')[0],
  wn=String(evn||'').split(' · ')[0],q=A.q[0]||A.com[0]||'',why=A.key?CWHY[A.key][co?1:0]:'';
  var t=cHi(c||{segment:seg,name:r.name,company:r.company})+'\nمعاك أحمد حسن من Mind Up.\n\n'+
    (co?'شكراً إنكم كنتوا معانا في ورشة «'+wn+'»':'شكراً إنك كنت معانا في ورشة «'+wn+'»')+(A.min>=20?(co?' وقعدتوا معانا '+A.min+' دقيقة 🙏':' وقعدت معانا '+A.min+' دقيقة 🙏'):' 🙏')+'\n'+
    (q?(co?(A.q[0]?'وسؤالكم «':'وكلامكم «')+q.slice(0,90)+'» كان في محلّو تماماً':(A.q[0]?'وسؤالك «':'وكلامك «')+q.slice(0,90)+'» كان في محلّو تماماً')+(why?'، '+why.replace(/^يعني /,'لأنو بيوضح إنو '):'.')+'\n':r.goal?(co?'وقلتوا لينا إنكم عايزين تتعلموا «'+String(r.goal).slice(0,80)+'»، وده بالظبط الشغلنا عليهو.\n':'وقلت لينا إنك عايز تتعلم «'+String(r.goal).slice(0,80)+'»، وده بالظبط الشغلنا عليهو.\n'):'')+
    (A.left&&A.min<60?(co?'وعارفين إنكم اضطريتوا تطلعوا بدري، فالتسجيل والخطوات الفاتتكم بنرسلها ليكم لو حبيتوا.\n':'وعارف إنك اضطريت تطلع بدري، فلو حابب الجزء الفاتك رد بكلمة «التسجيل».\n'):'')+'\n'+
    (co?'تخيّلوا فريق المبيعات عندكم بعد 90 يوم: مسار واضح من أول سؤال لحدي الدفع، وأرقام كل أسبوع بتوريكم المشكلة قبل ما تكبر، وعملاء بيجوكم من قناة ثابتة.':seg=='small'?'تخيّل مشروعك بعد 90 يوم: عملاء بيجوك كل أسبوع من مصدر ثابت، ومتابعة ما بتضيّع ولا زبون، وإنت عارف أرقامك وعارف تكبر من وين.':'تخيّل نفسك بعد 90 يوم: عملاء بيجوك من غير ما تجري وراهم، وعرض واضح بتقفل بيهو بثقة، ودخل بيزيد كل شهر.')+'\n\n'+
    (co?'وعشان نوصّلكم ليها، حابين نعمل معاكم '+of.t.replace(/ \+.*/,'')+'، بدون أي التزام.\n'+cSlotsText(c||{segment:seg},{p:60,con:''})+(of.pct?'\nولأنكم حضرتوا الورشة، عندكم خصم '+of.pct+'% على أنظمة جذب العملاء لحدي '+of.until+'.\n':'')+'\nالتفاصيل من هنا:\n'+of.link:
      (of.pct?'وعشان حضرت، عندك هدية حضور: خصم '+of.pct+'% على '+of.t+'، لحدي '+of.until+'.\nعشان تاخد الخصم ده اضغط هنا:\n':'والخطوة الجاية المناسبة ليك: '+of.t+'.\nالتفاصيل من هنا:\n')+of.link)+
    (co?'\n\nأحمد حسن · Mind Up':'\n\nلو عندك أي سؤال، رد عليّ هنا.\nأحمد حسن');
  return{su:(co?'شكراً على حضوركم ورشة «':'شكراً إنك حضرت ورشة «')+wn+'» 🌷',body:t.replace(/\n{3,}/g,'\n\n')}}
function wsOpen(x,id,nm,after){var r=x.r,c=x.c,A=x.A,of=x.of,ms=wsMsg(r,c,A,of,nm),email=(c&&c.email)||r.email,phone=(c&&c.phone)||r.phone,co=of.k=='co',noMail=!email||x.e48||x.cap<=0;
  modal(esc(r.name||'—')+' · <span class="num">'+A.score+'</span> '+{hot:'🔥 حار',warm:'🌤 دافي',cold:'❄️ بارد'}[A.temp],
    '<div class="card" style="padding:10px 12px;font-size:13px"><b>سلوكو في الورشة</b><ul style="margin:4px 18px 6px 0;padding:0">'+A.why.map(function(w){return '<li>'+esc(w)+'</li>'}).join('')+'</ul>'+
    (A.com.length?'<b>كتب شنو</b><ul style="margin:4px 18px 6px 0;padding:0">'+A.com.slice(0,6).map(function(w){return '<li>«'+esc(w.slice(0,140))+'»</li>'}).join('')+'</ul>':'')+
    '<b>العرض المختار:</b> '+esc(of.t)+(of.pct?' · خصم '+of.pct+'%':'')+' <span class="dim">('+esc(L.seg[(c&&c.segment)||r.segment]||'بدون شريحة')+(A.key?'، نقطتو: '+esc(A.key):'')+')</span></div>'+
    (co?'<p class="chip a" style="margin:8px 0">شركة: راجعها قبل ما ترسل</p>':'')+
    '<label class="fld" style="margin-top:8px">العنوان (للإيميل)<input class="in" id="ws_su" value="'+esc(ms.su)+'"></label><label class="fld">الرسالة (عدّلها لو حابب)<textarea class="in" id="ws_b" rows="12">'+esc(ms.body)+'</textarea></label>'+
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">'+(phone?'<a class="btn pri wa" id="ws_go" target="_blank" rel="noopener" href="#">'+(noMail?'ابعت واتساب':'ابعت للاتنين (واتساب، بعدو الإيميل)')+'</a>':'')+
    (!phone&&!noMail?'<a class="btn pri" id="ws_em" target="_blank" rel="noopener" href="#">ابعت الإيميل ✉️</a>':'')+(c?'<a class="btn" href="#/contact/'+c.id+'">ملف العميل</a>':'')+'</div>'+
    (noMail&&email?'<p class="dim" style="font-size:12px;margin-top:6px">الإيميل مقفول: '+(x.e48?'اتبعت ليهو إيميل آخر 48 ساعة.':'حد إيميلات النهارده من التطبيق كمل.')+'</p>':''),function(mm,close){
    var sent=false;function log(kind){if(!c)return;DB.insert('activities',{contact_id:c.id,entity:'contact',entity_id:c.id,action:kind,summary:(kind=='email'?'✉️ ':'💬 ')+'شكر الورشة '+id+' (سكور '+A.score+'): '+$('#ws_su',mm).value+' [J:attend:d0]',actor:USER&&USER.email||'demo'}).catch(function(){})}
    function mail(a){var y={to:email,su:$('#ws_su',mm).value,body:$('#ws_b',mm).value};a.href=MOB?mailtoUrl(y):jGmail(y);if(MOB)a.removeAttribute('target');log('email');toast('اتسجّل ✓');setTimeout(function(){close();after(true)},300)}
    var g=$('#ws_go',mm);if(g)g.onclick=function(e){if(!sent){sent=true;g.href=wa(phone,$('#ws_b',mm).value);log('whatsapp');
        if(noMail){toast('اتسجّل ✓');setTimeout(function(){close();after(false)},300);return}
        setTimeout(function(){g.textContent='✉️ كمّل: ابعت الإيميل';g.classList.remove('wa');g.removeAttribute('href')},50);return}
      mail(g)};
    var em=$('#ws_em',mm);if(em)em.onclick=function(){mail(em)}})}
var WSBM={live:['الورشة بدأت هسه 🔴',function(n,nm){return 'السلام عليكم'+(n?' '+n:'')+' 🌷\nمعاك أحمد حسن من Mind Up.\n\nورشة «'+nm+'» بدأت هسه 🔴\nخش من هنا طوالي:\n'+'https://mindupagency249-rgb.github.io/mind-up/live/?src=wa-live\n\nخلّي ورقة وقلم جنبك، وأكتب سؤالك في الشات، بنرد عليهو جوه الورشة.'}],
  soon:['تذكير: بنبدأ بعد شوية',function(n,nm){return 'السلام عليكم'+(n?' '+n:'')+' 🌷\nمعاك أحمد حسن من Mind Up.\n\nتذكير: ورشة «'+nm+'» الليلة الساعة 8 بتوقيت السودان.\nده رابط الدخول، احفظو عندك:\n'+'https://mindupagency249-rgb.github.io/mind-up/live/?src=wa-remind\n\nأدخل قبل 5 دقايق عشان تلحق البداية.'}],
  miss:['فاتتك الورشة',function(n,nm){return 'السلام عليكم'+(n?' '+n:'')+' 🌷\nمعاك أحمد حسن من Mind Up.\n\nلاحظنا إنك ما قدرت تحضر ورشة «'+nm+'». عادي، بتحصل.\nلو حابب نرسل ليك التسجيل، رد بكلمة «التسجيل».'}]};
function wsBulk(L0,key,nm,done){var A=L0.filter(function(x){return x.phone}),noP=L0.length-A.length,k=key;
  modal('رسالة لـ '+A.length+' من المسجلين','<div class="ctabs" id="wbk" style="margin-bottom:10px">'+Object.keys(WSBM).map(function(z){return '<button class="ctab'+(z==k?' on':'')+'" data-k="'+z+'">'+WSBM[z][0]+'</button>'}).join('')+'</div>'+
    '<textarea class="in" id="wbt" rows="8" style="font-size:14px"></textarea><p class="dim" style="font-size:12px;margin:6px 0 10px">اسم كل زول بيتكتب براهو في رسالتو. عدّل الكلام لو داير، والتعديل بيمشي على الكل.'+(noP?' '+noP+' ما عندهم رقم واتساب، فما في القائمة.':'')+'</p>'+
    '<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn pri wa" id="wbg" target="_blank" rel="noopener">ابدأ: واتساب 1 من '+A.length+'</a><button class="btn" id="wbn">تخطّى</button></div>'+
    '<details style="margin-top:12px"><summary class="dim" style="cursor:pointer">أسرع: قائمة بث واتساب (ضغطة واحدة للكل)</summary><p class="dim" style="font-size:12px;margin:8px 0">في واتساب بزنس: قوائم البث ← قائمة جديدة ← الصق الأرقام. بعدها الصق الرسالة واضغط إرسال مرة واحدة. بتوصل بس للناس الحافظين رقم Mind Up عندهم.</p><button class="btn sm" id="wbcn">انسخ الأرقام ('+A.length+')</button> <button class="btn sm" id="wbcm">انسخ الرسالة (بدون أسماء)</button></details>',function(mm,close){
    var i=0,ta=$('#wbt',mm),g=$('#wbg',mm),base=null;
    function first(x){var n=String(x.name||'').trim();return /^(شركة|مؤسسة|مصنع|مجموعة)/.test(n)||/\d/.test(n)?'':n.split(/\s+/)[0]}
    function text(x){var t=ta.value;return x?t.replace(/^السلام عليكم( [^\n🌷]*)? 🌷/,'السلام عليكم '+first(x)+' 🌷'):t.replace(/^السلام عليكم( [^\n🌷]*)? 🌷/,'السلام عليكم 🌷')}
    function setK(z){k=z;ta.value=WSBM[k][1](A[i]?first(A[i]):'',nm);$$('#wbk .ctab',mm).forEach(function(b){b.classList.toggle('on',b.dataset.k==k)});paint()}
    function paint(){var x=A[i];if(!x){g.textContent='خلصت ✓';g.removeAttribute('href');g.onclick=function(){close();done&&done()};return}
      g.textContent='واتساب '+(i+1)+' من '+A.length+': '+(x.name||x.phone);g.href=wa(x.phone,text(x))}
    function next(){i++;paint()}
    g.onclick=function(){var x=A[i];if(!x)return;if(x.contact_id)DB.insert('activities',{contact_id:x.contact_id,entity:'contact',entity_id:x.contact_id,action:'whatsapp',summary:'💬 ورشة: '+WSBM[k][0]+' [WS:'+k+']',actor:USER&&USER.email||'demo'}).catch(function(){});setTimeout(next,300)};
    $('#wbn',mm).onclick=next;ta.oninput=paint;
    $$('#wbk .ctab',mm).forEach(function(b){b.onclick=function(){setK(b.dataset.k)}});
    function cp(v){(navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).then(function(){toast('اتنسخ ✓')},function(){toast('ما قدرت أنسخ، انسخ بإيدك',true)})}
    $('#wbcn',mm).onclick=function(){cp(A.map(function(x){return '+'+String(x.phone).replace(/\D/g,'')}).join('\n'))};
    $('#wbcm',mm).onclick=function(){cp(text(null))};
    setK(k)})}
function pEvent(m,id){return Promise.all([evRegs(),DB.list('ws_sessions',{eq:[['event_id',id]],limit:5000}).catch(function(){return []}),DB.list('ws_events',{eq:[['event_id',id]],limit:20000}).catch(function(){return []}),DB.list('contacts',{limit:10000}).catch(function(){return []}),DB.list('activities',{select:'contact_id,action,created_at,summary',gte:['created_at',new Date(Date.now()-48*36e5).toISOString()],limit:5000}).catch(function(){return []})]).then(function(Z){var E=Z[0],R=E.R.filter(function(x){return x.event_id==id}),f='all';
  var SS={},EV={},CC={},E48={},TY={},em=0,t0=new Date(today()+'T00:00:00+02:00');Z[1].forEach(function(x){SS[x.contact_id]=x});var bySid={};Z[1].forEach(function(x){bySid[x.id]=x.contact_id});Z[2].forEach(function(e){var k=bySid[e.session_id];if(k)(EV[k]=EV[k]||[]).push(e)});Z[3].forEach(function(c){CC[c.id]=c});
  Z[4].forEach(function(a){if(a.action=='email'){E48[a.contact_id]=1;if(new Date(a.created_at)>=t0)em++}if(/\[J:attend:d0\]/.test(a.summary||''))TY[a.contact_id]=1});
  var seen={};R.forEach(function(x){seen[x.contact_id]=1});Z[1].forEach(function(x){if(!seen[x.contact_id]){var c=CC[x.contact_id]||{};R.push({event_id:id,contact_id:x.contact_id,name:x.name||c.name,phone:x.phone||c.phone,email:x.email||c.email,segment:c.segment,status:'attended',registered_at:x.joined_at,goal:''})}});
  R.forEach(function(x){if(SS[x.contact_id])x.status='attended';if(x.status=='attended'){var c=CC[x.contact_id]||null;x.A=wsAnalyze(x,SS[x.contact_id],EV[x.contact_id],c);x.of=wsOffer((c&&c.segment)||x.segment,x.A);x.c=c;x.ty=TY[x.contact_id]}});
  var cap=Math.max(0,JCAP-em);
  var nm=evName(id,R),att=R.filter(function(x){return x.status=='attended'}).length;
  m.innerHTML=head(esc(nm),'التسجيل المجاني من الموقع')+'<div style="margin:-6px 0 12px">'+evLinks()+'</div>'+
    '<div class="grid g3"><div class="card kpi"><span class="l">سجّلوا</span><b class="num">'+R.length+'</b></div><div class="card kpi"><span class="l">حضروا</span><b class="num">'+att+'</b></div><div class="card kpi"><span class="l">نسبة الحضور</span><b class="num">'+(R.length?Math.round(att*100/R.length):0)+'%</b></div></div>'+
    (E.installed?'':'<div class="demo" style="margin:12px 0">جدول الورش لسه ما اتركب، فالقائمة دي من العملاء اللي جوا من صفحة الورشة. بيتصلح براهو بعد كود الإعداد في الإعدادات.</div>')+
    (R.some(function(x){return x.A})?'<div class="card" style="margin-top:12px;padding:12px"><b>الحضور:</b> <span class="dim" style="font-size:13px">كل واحد بتجيهو رسالة شكر من أحمد حسن مبنية على سلوكو في الورشة (قعد كم، كتب شنو، سأل عن شنو، ضغط على العروض)، فيها الحياة البنوفرها ليهو وهدية الحضور ورابط واحد حسب نوعو وسكورو. الزر بيفتح الواتساب، وبعدو الإيميل.</span><div style="margin-top:8px"><button class="btn sm pri" id="etq">جهّز رسايل الشكر واحد ورا التاني ('+R.filter(function(x){return x.A&&!x.ty}).length+')</button></div></div>':'')+'<div class="card" style="margin-top:12px;padding:12px"><b>رسالة للكل:</b> <span class="dim" style="font-size:13px">حدد الناس (أو «حدد الكل») واختار الرسالة: «الورشة بدأت هسه + اللينك»، تذكير، أو فاتتك الورشة.</span><div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" id="selA">حدد الكل</button><button class="btn sm pri" id="wsl">الورشة بدأت: رسالة لكل المسجلين</button><button class="btn sm" id="evcsv">تنزيل المسجلين CSV</button></div></div><div id="bulk" class="bulk hide"></div>'+
  '<div class="ctabs" id="ef" style="margin-top:12px"></div><div class="card scroll"><table class="tbl"><thead><tr><th style="width:28px"><input type="checkbox" id="selall" aria-label="حدد الكل"></th><th>الاسم</th><th class="hide-m">عايز يتعلم</th><th>الحالة</th><th class="hide-m">سجّل</th><th></th></tr></thead><tbody id="etb"></tbody></table></div>';
  setTimeout(function(){var bt=$('#evcsv',m);if(bt)bt.onclick=function(){var rows=[['name','email','phone','status','registered_at']].concat(R.map(function(x){return[x.name||'',x.email||'',x.phone||'',x.status||'',x.registered_at||'']}));var bl=new Blob(['\ufeff'+rows.map(function(r){return r.map(function(v){return '"'+String(v).replace(/"/g,'""')+'"'}).join(',')}).join('\n')],{type:'text/csv'});var a2=d.createElement('a');a2.href=URL.createObjectURL(bl);a2.download=id+'_registrants.csv';a2.click()}},0);
  var F={all:['الكل',function(){return true}],no:['سجّل وما حضر',function(x){return x.status!='attended'}],yes:['حضر',function(x){return x.status=='attended'}],ty:['حضر وما اتشكر لسه',function(x){return x.status=='attended'&&!x.ty}]};
  R.sort(function(a,b){return ((b.A||{}).score||-1)-((a.A||{}).score||-1)});
  function draw(){$('#ef').innerHTML=Object.keys(F).map(function(k){return '<button class="ctab'+(k==f?' on':'')+'" data-k="'+k+'">'+F[k][0]+' <b>'+R.filter(F[k][1]).length+'</b></button>'}).join('');
    $$('#ef .ctab').forEach(function(b){b.onclick=function(){f=b.dataset.k;draw()}});
    var msg=f=='no'?'السلام عليكم، فاتتك ورشة '+nm.split(' · ')[0]+'. عايز نرسل ليك التسجيل؟':'السلام عليكم، معاك Mind Up بخصوص ورشة '+nm.split(' · ')[0]+'.';
    $('#etb').innerHTML=R.filter(F[f][1]).map(function(x){return '<tr class="'+(x.contact_id?'click':'')+'" data-id="'+(x.contact_id||'')+'"><td onclick="event.stopPropagation()"><input type="checkbox" data-sel="'+R.indexOf(x)+'" aria-label="حدد"></td><td><b>'+esc(x.name||'—')+'</b><div class="dim num" style="font-size:12px">'+esc(x.phone||x.email||'')+'</div></td><td class="hide-m" style="font-size:13px">'+esc(x.goal||'—')+'</td>'+
      '<td><span class="chip '+(x.status=='attended'?'g':'a')+'">'+(x.status=='attended'?'حضر':'سجّل')+'</span>'+(x.A?' <span class="chip '+(x.A.temp=='hot'?'g':x.A.temp=='warm'?'a':'')+' num" title="'+esc(x.A.why.join('، '))+'">'+x.A.score+'</span>'+(x.ty?' <span class="chip b">اتشكر ✓</span>':''):'')+'</td><td class="hide-m dim">'+fdate(x.registered_at)+'</td>'+
      '<td>'+(x.A?'<button class="btn sm pri" data-ty="'+R.indexOf(x)+'">'+(x.ty?'شكر تاني':'شكر + عرض')+'</button>':x.phone?'<a class="btn sm wa" target="_blank" rel="noopener" href="'+wa(x.phone,msg)+'" onclick="event.stopPropagation()">واتساب</a>':'')+'</td></tr>'}).join('')||'<tr><td colspan="6" class="empty">لسه ما في زول هنا</td></tr>';
    $$('#etb tr.click').forEach(function(tr){tr.onclick=function(){location.hash='#/contact/'+tr.dataset.id}});
    $$('#etb [data-ty]').forEach(function(b){b.onclick=function(e){e.stopPropagation();var x=R[+b.dataset.ty];wsOpen({r:x,c:x.c,A:x.A,of:x.of,e48:E48[x.contact_id],cap:cap},id,nm,function(em2){if(em2)cap=Math.max(0,cap-1);x.ty=1;draw()})}});
    var hd=$('#selall');if(hd)hd.checked=false;
    bulkSel(m,[{label:'الورشة بدأت 🔴',cls:'pri',run:function(ix){wsBulk(ix.map(function(i){return R[+i]}),'live',nm.split(' · ')[0],draw)}},{label:'تذكير',run:function(ix){wsBulk(ix.map(function(i){return R[+i]}),'soon',nm.split(' · ')[0],draw)}},{label:'فاتتك الورشة',run:function(ix){wsBulk(ix.map(function(i){return R[+i]}),'miss',nm.split(' · ')[0],draw)}}]);
    var tq=$('#etq');if(tq)tq.onclick=function(){var Q=R.filter(function(x){return x.A&&!x.ty}),go=function(){var x=Q.shift();if(!x){toast('خلصت قائمة الشكر ✓');return}wsOpen({r:x,c:x.c,A:x.A,of:x.of,e48:E48[x.contact_id],cap:cap},id,nm,function(em2){if(em2)cap=Math.max(0,cap-1);x.ty=1;draw();go()})};go()}}
  $('#wsl').onclick=function(){wsBulk(R.slice(),'live',nm.split(' · ')[0],draw)};
  draw()})}

/* ───────── shell & router */
var NAV=[['','الرئيسية','home'],['contacts','العملاء','users'],['diagnosis','التشخيص','dx'],['closer','فرص الإغلاق','target'],['hot','فرص ساخنة','bolt'],['journey','رحلة العميل','route'],['pipeline','الصفقات','pipe'],['orders','الطلبات','cart'],['payments','المدفوعات','cash'],['workshops','الورش','cal'],['tasks','المهام','check'],['capture','إدخال سريع','bolt'],['visitors','الزوار','eye'],['activity','سجل النشاط','act'],['blog','نبض السوق','chart'],['reports','التقارير','chart'],['settings','الإعدادات','cog']];
function shell(){app.innerHTML='<div class="shell"><aside class="side"><div class="brand"><div><b>MIND UP</b><small>GROWTH OS</small></div><img src="../site/assets/img/logo-white.png" alt=""></div>'+
  NAV.map(function(n){return '<a class="nav'+(['reports','settings','tasks','capture','activity'].indexOf(n[0])>-1?' more':'')+'" href="#/'+n[0]+'" data-r="'+n[0]+'">'+ic(n[2])+'<span>'+n[1]+'</span>'+(n[0]=='orders'?'<span class="badge hide" id="bOrders"></span>':'')+'</a>'}).join('')+
  '<div class="foot"><span class="dim" id="who"></span><a href="#" id="theme">🌓 فاتح / غامق</a><a href="#" id="out">تسجيل خروج</a></div></aside><div class="mveil" id="mveil"></div><div><div class="mtop"><button class="mb" id="mbtn" aria-label="القائمة">☰</button><span class="mt" id="mtt"></span><span class="mbr">MIND UP</span></div><main id="main"></main></div></div>';
  function mClose(){$('.side').classList.remove('open');$('#mveil').classList.remove('on')}
  $('#mbtn').onclick=function(){$('.side').classList.add('open');$('#mveil').classList.add('on')};$('#mveil').onclick=mClose;$$('.side a.nav').forEach(function(a){a.addEventListener('click',mClose)});
  try{localStorage.setItem('mu_staff','1')}catch(x){}
  $('#who').textContent=DB.mode=='demo'?'وضع تجريبي':(USER&&USER.email||'');
  $('#theme').onclick=function(e){e.preventDefault();var t=d.documentElement.getAttribute('data-theme')=='light'?'dark':'light';d.documentElement.setAttribute('data-theme',t);try{localStorage.setItem('mu_theme',t)}catch(x){}};
  $('#out').onclick=function(e){e.preventDefault();if(DB.mode=='live'){stWipe();SB.auth.signOut().then(function(){location.reload()})}else{try{sessionStorage.removeItem('mu_demo')}catch(x){}location.hash='';location.reload()}};
  addEventListener('hashchange',route);route()}
function route(){var h=location.hash.replace(/^#\/?/,'').split('?')[0].split('/'),p=h[0]||'';
  $$('.side a.nav').forEach(function(a){var r=a.getAttribute('data-r'),on=r==p||(p=='contact'&&r=='contacts')||((p=='workshop'||p=='event')&&r=='workshops');a.classList.toggle('on',on);if(on&&$('#mtt'))$('#mtt').textContent=a.textContent.replace(/\d+$/,'').trim()});if(p==''&&$('#mtt'))$('#mtt').textContent='الرئيسية';
  var m=$('#main');m.innerHTML='<div class="empty"><span class="spin"></span></div>';scrollTo(0,0);
  if(p=='addmember'&&h[1]){var em=decodeURIComponent(h[1]).trim().toLowerCase(),rl=['manager','sales','finance','viewer'].indexOf(h[2])>-1?h[2]:'sales',nm=decodeURIComponent(h[3]||'');
    if(DB.mode!='live'||!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(em)){toast('ادخل بحسابك (المالك) الأول، وبعدها افتح الرابط تاني',true);location.replace('#/');return}
    /* founder 3 Dec: add a team member in one tap (owner only; RLS refuses anyone else). Emails never live in the repo, only in this link */
    DB.insert('app_members',{email:em,name:nm||null,role:rl}).catch(function(e){if(!/duplicate|23505|already/i.test(String(e&&e.message||e)))throw e}).then(function(){location.replace('#/settings');setTimeout(function(){toast(em+' اتضاف للداشبورد ✓ ('+rl+')')},600)},function(e){location.replace('#/settings');setTimeout(function(){toast('ما اتضاف: '+(e.message||e)+'. لازم تكون داخل بحساب مالك.',true)},600)});return}
  /* founder 8 Dec: direct send was saved on one device only, so «one click» did nothing on the phone. This link (made in Settings) copies it to another device */
  if(p=='maild'&&h[1]){var ok=false;try{var z=JSON.parse(atob(h[1].replace(/-/g,'+').replace(/_/g,'/')));if(/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec/.test(z.url)&&/^[0-9a-f]{20,}$/.test(z.token)){localStorage.setItem('mu_maild',JSON.stringify({url:z.url,token:z.token}));ok=true}}catch(x){}
    location.replace('#/settings');setTimeout(function(){toast(ok?'الإرسال المباشر اتفعّل في الجهاز ده ✓':'الرابط ده ما صالح. انسخو تاني من الإعدادات في الجهاز الشغال فيهو.',!ok)},600);return}
  if(p=='setlib'&&h[1]){var L1=LIB();L1.lib='https://drive.google.com/drive/folders/'+h[1].replace(/[^\w-]/g,'');try{localStorage.setItem('mu_lib',JSON.stringify(L1))}catch(x){}location.replace('#/orders');setTimeout(function(){toast('رابط المكتبة اتحفظ ✓ إيميل «طلبك جاهز» بقى بيمشي ومعاهو الرابط')},600);return}
  var fn={'':pDash,contacts:pContacts,contact:pContact,pipeline:pPipeline,orders:pOrders,payments:pPayments,workshops:pWorkshops,workshop:pWorkshop,tasks:pTasks,reports:pReports,settings:pSettings,event:pEvent,diagnosis:pDiagnosis,activity:pActivity,capture:pCapture,visitors:pVisitors,closer:pCloser,hot:pHot,journey:pJourney,blog:pBlog}[p]||pDash;
  Promise.resolve().then(function(){return fn(m,h[1])}).catch(function(e){console.error(e);m.innerHTML='<div class="card empty">حصلت مشكلة في التحميل: '+esc(e.message||e)+'<br><br><button class="btn" onclick="location.reload()">إعادة المحاولة</button></div>'});
  badge()}
function badge(){DB.list('orders',{in:['status',['pending_confirm','pending_receipt']],select:'id'}).then(function(r){var b=$('#bOrders');if(!b)return;b.textContent=r.length;b.classList.toggle('hide',!r.length)}).catch(function(){})}
function head(title,sub,actions){return (DB.mode=='demo'?'<div class="demo">⚠️ وضع تجريبي: الأرقام دي بيانات تجريبية للعرض بس، ما حقيقية، وما بتتنسخ للشيت.</div>':'')+
  '<div class="top"><div><h1>'+title+'</h1>'+(sub?'<p class="muted">'+sub+'</p>':'')+'</div><div class="act">'+(actions||'')+'</div></div>'}
function modal(title,body,onOpen){var m=d.createElement('div');m.className='modal';m.innerHTML='<div class="card reveal"><div class="hd"><h2>'+title+'</h2><button class="x" aria-label="إغلاق">×</button></div>'+body+'</div>';
  d.body.appendChild(m);var close=function(){m.remove()};$('.x',m).onclick=close;m.addEventListener('click',function(e){if(e.target==m)close()});if(onOpen)onOpen(m,close);return m}
function formData(f){var o={};$$('[name]',f).forEach(function(i){var v=i.type=='checkbox'?i.checked:i.value.trim();o[i.name]=v===''?null:v});return o}
function busy(btn,on){if(!btn)return;btn.disabled=on;if(on){btn.dataset.t=btn.innerHTML;btn.innerHTML='<span class="spin"></span>'}else if(btn.dataset.t)btn.innerHTML=btn.dataset.t}
function fail(e){console.error(e);toast('ما اتحفظ: '+(e.message||e),true)}

/* ───────── pages */
function pDash(m){return Promise.all([DB.rpc('dashboard_stats'),DB.list('orders',{in:['status',['pending_confirm','pending_receipt']],order:['created_at',false],limit:8}),
  DB.list('contacts',{select:'id,name,phone,owner,next_follow_up,do_not_contact',lte:['next_follow_up',today()],order:['next_follow_up',false],limit:40}),DB.list('tasks',{eq:[['done',false]],order:['due',true],limit:50}),DB.list('workshops',{order:['starts_at',true]}),Promise.resolve().then(function(){return DB.rpc('blog_stats')}).catch(function(){return null}),DB.list('activities',{select:'created_at',in:['action',['email','whatsapp','call','meeting']],order:['created_at',false],limit:1}).catch(function(){return []})]).then(function(r){var bs=r[5]||null,la=r[6][0]&&r[6][0].created_at,old=!la||Date.now()-new Date(la)>2*864e5;
  var s=r[0]||{},po=r[1],t=today(),fu=r[2].filter(function(c){return c.next_follow_up&&c.next_follow_up<=t&&!c.do_not_contact}).slice(0,8),tk=r[3].filter(function(x){return !x.due||x.due<=t}).slice(0,6);
  var ws=r[4].filter(function(w){return w.status=='scheduled'&&new Date(w.starts_at)>Date.now()-36e5}).slice(0,3);
  var max=Math.max.apply(null,(s.by_day||[]).map(function(x){return +x.usd}).concat([1]));
  var need=po.length+fu.length+tk.length;
  m.innerHTML=head('صباح الخير 👋','الأرقام بتوقيت الخرطوم، وكل رقم من الدفعات المؤكدة بس.<br><span style="font-size:12px'+(old?';color:var(--amber)':'')+'">آخر تواصل اتسجّل: '+(la?ftime(la):'ما في')+(old&&DB.mode=='live'?' · <a href="run-setup.html?only=refresh">شغّل التحديث التلقائي</a>':'')+'</span>','<a class="btn pri" href="#/contacts?new=1">+ عميل جديد</a><a class="btn" href="#/payments?new=1">+ دفعة</a>')+
  '<div class="card urgent reveal"><h2>محتاجك هســـي '+(need?'<span class="badge">'+need+'</span>':'')+'</h2>'+
   (need?'<div class="list">'+po.map(function(o){return '<div class="row"><span class="chip '+OCHIP[o.status]+'">'+L.ostatus[o.status]+'</span><div class="grow"><div class="t">'+esc(o.customer_name)+' · '+esc(o.product_name)+'</div><div class="sub">'+money(o.amount_usd)+' · '+esc(o.method||'')+' · '+ftime(o.created_at)+'</div></div><a class="btn sm" href="#/orders">راجع</a></div>'}).join('')+
     fu.map(function(c){return '<div class="row"><span class="chip b">متابعة</span><div class="grow"><div class="t">'+esc(c.name)+'</div><div class="sub">'+(c.next_follow_up<t?'متأخرة من '+fdate(c.next_follow_up):'النهارده')+' · '+esc(c.owner||'')+'</div></div>'+(c.phone?'<a class="btn sm wa" target="_blank" rel="noopener" href="'+wa(c.phone)+'">واتساب</a>':'')+'<a class="btn sm" href="#/contact/'+c.id+'">افتح</a></div>'}).join('')+
     tk.map(function(x){return '<div class="row"><span class="chip">مهمة</span><div class="grow"><div class="t">'+esc(x.title)+'</div><div class="sub">'+(x.due?fdate(x.due):'')+'</div></div><button class="btn sm" data-done="'+x.id+'">خلصت ✓</button></div>'}).join('')+'</div>'
    :'<p class="muted">ما في حاجة مستعجلة. وقت ممتاز تتواصل مع ليدز جديدة.</p>')+'</div>'+
  '<div class="grid g4 sec">'+[[money(s.cash_month),'كاش الشهر ده','النهارده: '+money(s.cash_today)],[money(s.pending_usd),'منتظر تأكيد',s.pending_orders+' طلب'],[s.leads_7d,'ليدز آخر 7 أيام','الكل: '+s.contacts+(bs?' · مشتركين المدونة: '+bs.total+(bs.last_7d?' (+'+bs.last_7d+')':''):'')],[money(s.pipeline_usd),'قيمة الصفقات المفتوحة',s.clients+' عميل']]
    .map(function(k,i){return '<div class="card kpi reveal" style="animation-delay:'+i*60+'ms"><span class="l">'+k[1]+'</span><span class="v num">'+k[0]+'</span><span class="s">'+k[2]+'</span></div>'}).join('')+'</div>'+
  '<div class="grid g2 sec"><div class="card"><h2>الكاش آخر 30 يوم</h2><div class="bars">'+(s.by_day||[]).map(function(x){return '<i class="'+(+x.usd?'':'z')+'" style="height:'+(+x.usd?Math.max(4,x.usd/max*100):3)+'%" data-t="'+x.d.slice(5)+' · '+money(x.usd)+'"></i>'}).join('')+'</div><p class="dim" style="font-size:12px;margin-top:6px">المجموع الكلي المؤكد: <span class="num">'+money(s.cash_total)+'</span></p></div>'+
   '<div class="card"><h2>الورش الجاية</h2><div class="list">'+(ws.length?ws.map(function(w){return '<a class="row" href="#/workshop/'+w.id+'" style="color:inherit"><div class="grow"><div class="t">'+esc(w.name)+'</div><div class="sub">'+ftime(w.starts_at)+'</div></div><span class="chip '+(+w.price_usd?'b':'g')+'">'+(+w.price_usd?money(w.price_usd):'مجانية')+'</span></a>'}).join(''):'<div class="empty">ما في ورش مجدولة</div>')+'</div></div></div>'+
  (DB.mode=='live'&&s.outbox_pending?'<p class="dim sec" style="font-size:12px">'+s.outbox_pending+' تغيير منتظر النسخ للشيت. <a href="#/settings">التفاصيل</a></p>':'');
  $$('[data-done]',m).forEach(function(b){b.onclick=function(){busy(b,true);DB.update('tasks',b.dataset.done,{done:true,done_at:new Date().toISOString()}).then(route,fail)}})})}

function contactForm(c){c=c||{};return '<form class="form" id="cf">'+
  '<label class="fld">الاسم *<input class="in" name="name" required value="'+esc(c.name)+'"></label><label class="fld">الشركة / البيزنس<input class="in" name="company" value="'+esc(c.company)+'"></label>'+
  '<label class="fld">واتساب<input class="in num" name="phone" inputmode="tel" placeholder="0912345678" value="'+esc(c.phone)+'"></label><label class="fld">الإيميل<input class="in" name="email" type="email" value="'+esc(c.email)+'"></label>'+
  '<label class="fld">الشريحة<select class="in" name="segment">'+opts(L.seg,c.segment,'—')+'</select></label><label class="fld">المصدر<select class="in" name="source">'+opts(L.src,c.source||'manual')+'</select></label>'+
  '<label class="fld">المرحلة<select class="in" name="stage">'+opts(L.stage,c.stage||'lead')+'</select></label><label class="fld">الحرارة<select class="in" name="temperature">'+opts(L.temp,c.temperature,'—')+'</select></label>'+
  '<label class="fld">القطاع<input class="in" name="sector" value="'+esc(c.sector)+'"></label><label class="fld">المسؤول<input class="in" name="owner" list="owners" value="'+esc(c.owner)+'"><datalist id="owners"><option>المؤسس<option>مدير المبيعات<option>أحمد</datalist></label>'+
  '<label class="fld">المتابعة الجاية<input class="in" type="date" name="next_follow_up" value="'+esc(c.next_follow_up)+'"></label><label class="fld" style="flex-direction:row;align-items:center;gap:8px;margin-top:22px"><input type="checkbox" name="do_not_contact"'+(c.do_not_contact?' checked':'')+'> ما نتواصل معاهو تاني</label>'+
  '<label class="fld full">ملاحظات<textarea class="in" name="notes" rows="3">'+esc(c.notes)+'</textarea></label><p class="full dim hide" id="dup"></p>'+
  '<div class="full"><button class="btn pri" type="submit">حفظ</button></div></form>'}
function openContact(c,done){modal(c?'تعديل العميل':'عميل جديد',contactForm(c),function(m,close){var f=$('#cf',m);
  $('[name=phone]',f).addEventListener('blur',function(){var p=normPhone(this.value);if(!p)return;DB.list('contacts',{eq:[['phone',p]],select:'id,name'}).then(function(r){r=r.filter(function(x){return !c||x.id!=c.id});
    var e=$('#dup',m);e.classList.toggle('hide',!r.length);if(r.length)e.innerHTML='⚠️ الرقم ده مسجّل لـ <a href="#/contact/'+r[0].id+'">'+esc(r[0].name)+'</a>'})});
  f.onsubmit=function(ev){ev.preventDefault();var o=formData(f),b=$('button[type=submit]',f);o.phone=normPhone(o.phone);o.email=o.email&&o.email.toLowerCase();busy(b,true);
    (c?DB.update('contacts',c.id,o):DB.insert('contacts',o)).then(function(x){close();toast('اتحفظ ✓');done&&done(x)},function(e){busy(b,false);fail(e)})}})}

function pContacts(m){var qs=new URLSearchParams(location.hash.split('?')[1]||'');return DB.list('contacts',{order:['created_at',false],limit:5000}).then(function(all){
  m.innerHTML=head('العملاء','كل زول اتواصل معانا: ليدز، عملاء، وشركات.','<button class="btn pri" id="nc">+ عميل جديد</button>')+
  '<div class="ctabs" id="ct"></div><div id="kbulk" style="margin:0 0 10px"></div><div class="filters"><input class="in" id="q" placeholder="ابحث بالاسم أو الرقم أو الشركة"><select class="in" id="fs">'+opts(L.stage,'','كل المراحل')+'</select><select class="in" id="fg">'+opts(L.seg,'','كل الشرائح')+'</select><select class="in" id="fo"><option value="">كل المصادر</option>'+opts(L.src)+'</select></div>'+
  '<div class="card scroll"><table class="tbl"><thead><tr><th>الاسم</th><th class="hide-m">الشريحة</th><th>المرحلة</th><th class="hide-m">المصدر</th><th class="hide-m">المتابعة</th><th class="hide-m">من الشيت</th><th></th></tr></thead><tbody id="tb"></tbody></table><div class="pager" id="pg"></div></div>';
  var CAT=[['all','الكل',function(){return true}],['lead','الليدز',function(c){return /^MM-26-/.test(c.code||'')}],['acc','الشركات (B2B)',function(c){return /^ACC-/.test(c.code||'')}],['dx','طلبات التشخيص',function(c){return /^MM-DX-/.test(c.code||'')}],['ws','الورشة',function(c){return /^WS-/.test(c.code||'')}],['cl','العملاء',function(c){return c.stage=='client'}],['new','أُضيفوا من الداشبورد',function(c){return !c.code}],['dnc','ممنوع التواصل',function(c){return c.do_not_contact}]],cat=qs.get('cat')||'all',pg=0,PS=100;
  function tabs(){$('#ct').innerHTML=CAT.map(function(k){var n=all.filter(k[2]).length;return n||k[0]=='all'?'<button class="ctab'+(k[0]==cat?' on':'')+'" data-k="'+k[0]+'">'+k[1]+' <b>'+n+'</b></button>':''}).join('');$$('#ct .ctab').forEach(function(b){b.onclick=function(){cat=b.dataset.k;pg=0;tabs();draw()}})}
  function draw(){var q=$('#q').value.trim().toLowerCase(),fs=$('#fs').value,fg=$('#fg').value,fo=$('#fo').value,qp=normPhone(q),cf=(CAT.filter(function(k){return k[0]==cat})[0]||CAT[0])[2];
    var r=all.filter(function(c){return cf(c)&&(!fs||c.stage==fs)&&(!fg||c.segment==fg)&&(!fo||c.source==fo)&&(!q||(c.name+' '+(c.company||'')+' '+(c.email||'')+' '+(c.code||'')+' '+(c.sector||'')+' '+(c.owner||'')).toLowerCase().indexOf(q)>-1||(qp&&qp.length>3&&(c.phone||'').indexOf(qp.replace(/^249/,''))>-1))});
    var np=Math.max(1,Math.ceil(r.length/PS));if(pg>=np)pg=np-1;var t=today();
    var LE=r.filter(function(c){return c.email&&!c.do_not_contact});$('#kbulk').innerHTML=LE.length?'<button class="btn sm pri" id="kbm">✉️ إيميل للقائمة دي بكليك ('+LE.length+')</button> <button class="btn sm" id="kbf">🔁 دخّلهم المتابعة</button> <span class="dim" style="font-size:12px">بيتجمّعوا حسب الاختناق والسلوك، وكل مجموعة ليها رسالتها.</span>':'';
    if($('#kbm'))$('#kbm').onclick=function(){vBulk(LE.map(function(c){return cMail(c,dg(c,'الاختناق (Constraint)'))}),'إيميل للقائمة')};bulkLeft($('#kbm'),LE.map(function(c){return {id:c.id,email:c.email}}));
    if($('#kbf'))$('#kbf').onclick=function(){vFollow(r.filter(function(c){return c.phone||c.email}).slice(0,200).map(function(c){return{id:c.id,dnc:!!c.do_not_contact}}),$('#kbf'))};
    $('#pg').innerHTML='<span class="dim">'+(r.length?(pg*PS+1)+'–'+Math.min(r.length,(pg+1)*PS)+' من '+r.length:'0')+(r.length!=all.length?' (الكل '+all.length+')':'')+'</span>'+(np>1?'<span class="pgb"><button class="btn sm" id="pp"'+(pg?'':' disabled')+'>السابق</button><b>'+(pg+1)+' / '+np+'</b><button class="btn sm" id="pn"'+(pg<np-1?'':' disabled')+'>التالي</button></span>':'');
    if($('#pp'))$('#pp').onclick=function(){pg--;draw();window.scrollTo(0,0)};if($('#pn'))$('#pn').onclick=function(){pg++;draw();window.scrollTo(0,0)};
    $('#tb').innerHTML=r.slice(pg*PS,(pg+1)*PS).map(function(c){return '<tr class="click" data-id="'+c.id+'"><td><b>'+esc(c.name)+'</b>'+(c.company?'<div class="dim" style="font-size:12px">'+esc(c.company)+'</div>':'')+'</td><td class="hide-m">'+esc(L.seg[c.segment]||'—')+'</td><td><span class="chip '+(c.stage=='client'?'g':c.stage=='lost'?'r':'b')+'">'+L.stage[c.stage]+'</span></td><td class="hide-m dim">'+esc(L.src[c.source]||c.source||'')+'</td><td class="hide-m '+(c.next_follow_up&&c.next_follow_up<=t?'':'dim')+'">'+(c.next_follow_up?fdate(c.next_follow_up):'—')+'</td><td class="hide-m dim" style="font-size:12px;max-width:260px">'+esc(dsum(c))+'</td><td>'+(c.phone&&!c.do_not_contact?'<a class="btn sm wa" target="_blank" rel="noopener" href="'+wa(c.phone)+'" onclick="event.stopPropagation()">واتساب</a>':'')+'</td></tr>'}).join('')||'<tr><td colspan="7" class="empty">ما في نتايج</td></tr>';
    $$('#tb tr.click').forEach(function(tr){tr.onclick=function(){location.hash='#/contact/'+tr.dataset.id}})}
  ['q','fs','fg','fo'].forEach(function(i){$('#'+i).addEventListener('input',function(){pg=0;draw()})});tabs();draw();
  $('#nc').onclick=function(){openContact(null,function(x){location.hash='#/contact/'+x.id})};if(qs.get('new'))$('#nc').click()})}

function cGauges(c,r,paid){var X={ord:{},paid:{},deal:{},act:{},vis:{}};
  r[2].forEach(function(o){if(/^pending/.test(o.status)&&!X.ord[c.id])X.ord[c.id]=o;if(o.status=='confirmed'||o.status=='delivered')X.paid[c.id]=1});
  r[4].forEach(function(d){if(['won','lost'].indexOf(d.stage)<0)X.deal[c.id]=d});if(r[1][0])X.act[c.id]={last:r[1][0].created_at};
  var s=cScore(c,X),en=cEntry(c),dx=isDx(c),sc=dg(c,'Score'),tp=c.temperature||(s.p>=50?'hot':s.p>=25?'warm':'cold'),la=r[1][0]&&r[1][0].created_at||dg(c,'آخر تواصل');
  var T=[['الكود',esc(c.code||'—'),''],
    ['جا من',esc(L.src[c.source]||c.source||'—'),esc(dg(c,'مصدر الـ Lead')||dg(c,'المصدر')||'')],
    ['دخل عندنا',en?esc(fdate(en)):'—',esc(cAge(en))+(en&&(Date.now()-new Date(en))/864e5>180?' · داتا قديمة':'')],
    ['التشخيص',dx?'✅ عمل':'❌ ما عمل',dx?(sc?'Score '+esc(sc):'')+(s.con?' · '+esc(s.con):''):'ابعت ليهو رابط التشخيص'],
    ['الحرارة',{hot:'🔥 حار',warm:'🌤 دافي',cold:'❄️ بارد'}[tp]||esc(L.temp[tp]||tp),c.temperature?'':'محسوبة'],
    ['احتمال القفل','<span class="num">'+s.p+'%</span>',esc(s.why.slice(1,3).join('، '))],
    ['آخر تواصل',la?esc(fdate(String(la).slice(0,10))):'ما في',la?esc(cAge(String(la).slice(0,10))):'ما اتواصلنا معاهو'],
    ['المتابعة الجاية',c.next_follow_up?esc(fdate(c.next_follow_up)):'—',c.next_follow_up&&c.next_follow_up<today()?'⚠️ متأخرة':''],
    ['دفع','<span class="num">'+money(paid)+'</span>',X.ord[c.id]?'عندو طلب ما اكتمل':'']];
  return '<div class="grid g4 sec" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">'+T.map(function(t){return '<div class="card kpi"><span class="l">'+t[0]+'</span><span class="v" style="font-size:20px">'+t[1]+'</span><span class="s">'+t[2]+'</span></div>'}).join('')+'</div>'}
function pContact(m,id){return Promise.all([DB.get('contacts',id),DB.list('activities',{eq:[['contact_id',id]],order:['created_at',false],limit:100}),DB.list('orders',{eq:[['contact_id',id]],order:['created_at',false]}),
  DB.list('payments',{eq:[['contact_id',id]],order:['paid_on',false]}),DB.list('deals',{eq:[['contact_id',id]]}),DB.list('tasks',{eq:[['contact_id',id]],order:['due',true]})]).then(function(r){
  var c=r[0];if(!c){m.innerHTML='<div class="card empty">العميل ده ما موجود.</div>';return}
  if(c.phone)DB.list('contacts',{eq:[['phone',c.phone]],select:'id,name,code'}).then(function(dup){dup=dup.filter(function(x){return x.id!=c.id});var w=$('#dupw');if(w&&dup.length)w.innerHTML='<div class="demo" style="margin:0 0 12px">⚠️ رقم الواتساب ده مكرر مع: '+dup.map(function(x){return '<a href="#/contact/'+x.id+'">'+esc(x.name)+(x.code?' ('+esc(x.code)+')':'')+'</a>'}).join('، ')+'</div>'}).catch(function(){});
  var paid=r[3].filter(function(p){return p.status=='confirmed'}).reduce(function(s,p){return s+Number(p.amount_usd)},0);
  m.innerHTML=head(esc(c.name),esc([c.company,L.seg[c.segment]].filter(Boolean).join(' · ')),(c.phone&&!c.do_not_contact?'<button class="btn wa" id="cwa">واتساب: الرسالة الأنسب ⭐</button>':'')+(/^free-booklet/.test(c.source||'')&&c.email&&!c.do_not_contact?'<button class="btn" id="fbk">ابعت الكتيب المجاني ✉️</button>':'')+'<button class="btn" id="ed">تعديل</button><button class="btn" id="nd">+ صفقة</button><button class="btn" id="np">+ دفعة</button>')+
  '<div id="dupw"></div>'+cGauges(c,r,paid)+'<div class="prof"><div class="grid"><div class="card"><dl class="kv"><dt>المرحلة</dt><dd><select class="in" id="stg">'+opts(L.stage,c.stage)+'</select></dd><dt>واتساب</dt><dd class="num">'+esc(c.phone||'—')+'</dd><dt>الإيميل</dt><dd>'+esc(c.email||'—')+'</dd><dt>المصدر</dt><dd>'+esc(L.src[c.source]||c.source||'—')+'</dd><dt>الحرارة</dt><dd>'+esc(L.temp[c.temperature]||'—')+'</dd><dt>القطاع</dt><dd>'+esc(c.sector||'—')+'</dd><dt>المسؤول</dt><dd>'+esc(c.owner||'—')+'</dd><dt>المتابعة</dt><dd><input type="date" class="in" id="fu" value="'+esc(c.next_follow_up)+'"></dd><dt>دفع لحدي هسي</dt><dd class="num"><b>'+money(paid)+'</b></dd><dt>اتسجّل</dt><dd>'+ftime(c.created_at)+'</dd></dl>'+(c.do_not_contact?'<p class="chip r" style="margin-top:10px">ما نتواصل معاهو</p>':'')+(c.notes?'<p class="muted" style="margin-top:12px;white-space:pre-wrap">'+esc(c.notes)+'</p>':'')+'</div>'+
   (dpairs(c).length?'<div class="card"><h3>كل بيانات الشيت</h3><dl class="kv" style="margin-top:8px">'+dpairs(c).map(function(x){return '<dt>'+esc(x[0])+'</dt><dd>'+dval(x[1])+'</dd>'}).join('')+'</dl></div>':'')+
   '<div class="card"><h3>ملفات العميل</h3><p class="dim" style="font-size:12px;margin:4px 0 10px">بتتحفظ في الدرايف في فولدر باسم العميل.</p><label class="btn file">📎 ارفع ملف<input type="file" id="cfile"></label></div></div>'+
   '<div class="grid"><div class="card"><h2>سجل سريع</h2><div style="display:flex;gap:8px;margin-top:8px"><input class="in" id="note" placeholder="اكتب ملاحظة أو نتيجة مكالمة…"><select class="in" id="nk" style="width:auto"><option value="note">ملاحظة</option><option value="call">مكالمة</option><option value="whatsapp">واتساب</option><option value="email">إيميل</option></select><button class="btn pri" id="addn">حفظ</button></div></div>'+
   (r[4].length?'<div class="card"><h2>الصفقات</h2><div class="list">'+r[4].map(function(x){return '<div class="row"><div class="grow"><div class="t">'+esc(x.title)+'</div><div class="sub">'+esc(x.product_id||'')+'</div></div><span class="num">'+money(x.value_usd)+'</span><span class="chip '+(x.stage=='won'?'g':x.stage=='lost'?'r':'b')+'">'+L.dstage[x.stage]+'</span></div>'}).join('')+'</div></div>':'')+
   (r[2].length?'<div class="card"><h2>الطلبات</h2><div class="list">'+r[2].map(function(o){return '<div class="row"><div class="grow"><div class="t">'+esc(o.product_name)+'</div><div class="sub">'+ftime(o.created_at)+' · '+esc(o.method||'')+'</div></div><span class="num">'+money(o.amount_usd)+'</span><span class="chip '+OCHIP[o.status]+'">'+L.ostatus[o.status]+'</span></div>'}).join('')+'</div></div>':'')+
   (r[5].length?'<div class="card"><h2>المهام</h2><div class="list">'+r[5].map(function(x){return '<div class="row"><div class="grow"><div class="t" style="'+(x.done?'text-decoration:line-through;opacity:.6':'')+'">'+esc(x.title)+'</div><div class="sub">'+(x.due?fdate(x.due):'')+'</div></div></div>'}).join('')+'</div></div>':'')+
   '<div class="card"><h2>التايملاين</h2><div class="tl" style="margin-top:10px">'+(r[1].length?r[1].map(function(a){return '<div class="e"><div>'+esc(a.summary)+'</div><small>'+ftime(a.created_at)+' · '+esc(a.actor||'')+'</small></div>'}).join(''):'<p class="dim" style="padding:0 16px">لسه ما في حركة.</p>')+'</div></div></div></div>';
  var cw=$('#cwa');if(cw)cw.onclick=function(){busy(cw,true);cBusyLoad().catch(function(){}).then(function(){busy(cw,false);var X={ord:{},paid:{},deal:{},act:{},vis:{},fu:{}};
    r[2].forEach(function(o){if(/^pending/.test(o.status)&&!X.ord[c.id])X.ord[c.id]=o;if(o.status=='confirmed'||o.status=='delivered')X.paid[c.id]=1});
    r[4].forEach(function(d){if(['won','lost'].indexOf(d.stage)<0)X.deal[c.id]=d});if(r[1][0])X.act[c.id]={last:r[1][0].created_at,email48:r[1].some(function(a){return a.action=='email'&&Date.now()-new Date(a.created_at)<48*36e5})};
    var s=cScore(c,X);cOpen({c:c,s:s,of:cOffer(c,s),fu:null,X:X},route)})};
  $('#ed').onclick=function(){openContact(c,route)};
  if($('#fbk'))$('#fbk').onclick=function(){deliver({id:'free:'+c.id,request_id:'FREE-'+c.id.slice(0,8),product_id:'free-booklet',product_name:'دليل أصحاب المشاريع (كتيب مجاني)',customer_name:c.name,customer_email:c.email})};
  $('#stg').onchange=function(){DB.update('contacts',c.id,{stage:this.value}).then(function(){toast('المرحلة اتغيرت ✓');route()},fail)};
  $('#fu').onchange=function(){DB.update('contacts',c.id,{next_follow_up:this.value||null}).then(function(){toast('المتابعة اتحفظت ✓')},fail)};
  $('#addn').onclick=function(){var v=$('#note').value.trim();if(!v)return;var b=this;busy(b,true);
    DB.insert('activities',{contact_id:c.id,entity:'contact',entity_id:c.id,action:$('#nk').value,summary:({note:'📝 ',call:'📞 ',whatsapp:'💬 ',email:'✉️ '})[$('#nk').value]+v,actor:USER&&USER.email||'demo'}).then(route,function(e){busy(b,false);fail(e)})};
  $('#nd').onclick=function(){openDeal({contact_id:c.id,title:c.name},route)};
  $('#np').onclick=function(){openPayment({contact_id:c.id},route)};
  $('#cfile').onchange=function(){var f=this.files[0];if(!f)return;if(DB.mode=='demo'){toast('رفع الملفات بيشتغل بعد ما النظام يتوصل');return}
    toast('بنرفع الملف…');uploadFile(f,'العملاء/'+c.name).then(function(url){return DB.insert('activities',{contact_id:c.id,entity:'contact',entity_id:c.id,action:'file',summary:'📎 ملف: '+f.name+' — '+url,actor:USER.email})}).then(route,fail)}})}

function openDeal(x,done){x=x||{};DB.list('products',{eq:[['active',true]]}).then(function(P){modal(x.id?'تعديل الصفقة':'صفقة جديدة','<form class="form" id="df"><label class="fld full">العنوان *<input class="in" name="title" required value="'+esc(x.title)+'"></label>'+
  '<label class="fld">العرض<select class="in" name="product_id"><option value="">—</option>'+P.map(function(p){return '<option value="'+esc(p.id)+'"'+(p.id==x.product_id?' selected':'')+'>'+esc(p.name)+'</option>'}).join('')+'</select></label>'+
  '<label class="fld">القيمة ($)<input class="in num" name="value_usd" type="number" min="0" step="any" value="'+esc(x.value_usd)+'"></label><label class="fld">المرحلة<select class="in" name="stage">'+opts(L.dstage,x.stage||'new')+'</select></label>'+
  '<label class="fld">تاريخ القفل المتوقع<input class="in" name="expected_close" type="date" value="'+esc(x.expected_close)+'"></label><label class="fld full">المسؤول<input class="in" name="owner" value="'+esc(x.owner)+'"></label>'+
  '<div class="full"><button class="btn pri">حفظ</button></div></form>',function(m,close){$('#df',m).onsubmit=function(ev){ev.preventDefault();var o=formData(this);if(!x.id)o.contact_id=x.contact_id||null;var b=$('button',this);busy(b,true);
    (x.id?DB.update('deals',x.id,o):DB.insert('deals',o)).then(function(){close();toast('اتحفظت ✓');done&&done()},function(e){busy(b,false);fail(e)})}})})}

function pPipeline(m){var ST=['new','contacted','diagnosis','proposal','negotiation','won','lost'];return Promise.all([DB.list('deals',{order:['created_at',false]}),DB.list('contacts',{select:'id,name'})]).then(function(r){
  var cn={};r[1].forEach(function(c){cn[c.id]=c.name});var D=r[0];
  m.innerHTML=head('الصفقات','اسحب الصفقة لمرحلتها الجديدة. القيمة المفتوحة: <b class="num">'+money(D.filter(function(x){return ['won','lost'].indexOf(x.stage)<0}).reduce(function(s,x){return s+Number(x.value_usd||0)},0))+'</b>','<button class="btn pri" id="nd">+ صفقة</button>')+
  '<div class="board">'+ST.map(function(s){var a=D.filter(function(x){return x.stage==s});return '<div class="col" data-s="'+s+'"><h3>'+L.dstage[s]+' <span class="dim num" style="font-size:12px">'+a.length+' · '+money(a.reduce(function(t,x){return t+Number(x.value_usd||0)},0))+'</span></h3>'+
    a.map(function(x){return '<div class="deal" draggable="true" data-id="'+x.id+'"><div class="t">'+esc(x.title)+'</div><div class="dim" style="font-size:12px">'+esc(cn[x.contact_id]||'')+'</div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px"><b class="num">'+money(x.value_usd)+'</b><select class="in" style="width:auto;padding:3px 6px;font-size:12px" data-mv="'+x.id+'">'+opts(L.dstage,x.stage)+'</select></div></div>'}).join('')+'</div>'}).join('')+'</div>';
  function move(id,s){var x=D.filter(function(y){return y.id==id})[0];if(!x||x.stage==s)return;
    if(s=='lost'){modal('ليه ضاعت الصفقة؟','<form class="form" id="lr"><label class="fld full">السبب (لازم)<textarea class="in" name="r" required rows="3" placeholder="مثلاً: السعر، التوقيت، اختاروا منافس…"></textarea></label><div class="full"><button class="btn pri">حفظ</button></div></form>',function(mm,close){
      $('#lr',mm).onsubmit=function(ev){ev.preventDefault();var r=$('#lr',mm).r.value.trim();if(!r)return;DB.update('deals',id,{stage:'lost',lost_reason:r}).then(function(){close();toast('اتسجلت ✓');route()},fail)}});route();return}
    DB.update('deals',id,{stage:s}).then(function(){toast(s=='won'?'مبروك! 🎉 سجّل الدفعة من صفحة المدفوعات':'اتنقلت ✓');route()},fail)}
  $$('[data-mv]',m).forEach(function(s){s.onclick=function(e){e.stopPropagation()};s.onchange=function(){move(s.dataset.mv,s.value)}});
  $$('.deal',m).forEach(function(c){c.ondragstart=function(e){e.dataTransfer.setData('text',c.dataset.id)};c.ondblclick=function(){openDeal(D.filter(function(y){return y.id==c.dataset.id})[0],route)}});
  $$('.col',m).forEach(function(c){c.ondragover=function(e){e.preventDefault();c.classList.add('over')};c.ondragleave=function(){c.classList.remove('over')};c.ondrop=function(e){e.preventDefault();c.classList.remove('over');move(e.dataTransfer.getData('text'),c.dataset.s)}});
  $('#nd').onclick=function(){openDeal({},route)}})}


/* ───────── receipts preview, edit/delete, product delivery by email */
function driveId(u){var m=/\/d\/([\w-]{20,})|[?&]id=([\w-]{20,})/.exec(u||'');return m&&(m[1]||m[2])}
function rcView(u){if(!u)return '<div class="empty">ما في إيصال مرفوع</div>';if(/^db:/.test(u)){var rid=u.slice(3);setTimeout(function(){var el=d.querySelector('[data-rcdb="'+rid+'"]');if(!el)return;
    DB.list('order_receipts',{eq:[['request_id',rid]],limit:1}).then(function(r){var x=r&&r[0];if(!x){el.innerHTML='<div class="empty">الإيصال ما لقيناهو</div>';return}
      el.innerHTML=/^data:application\/pdf/.test(x.data)?'<iframe src="'+x.data+'" style="width:100%;height:min(60vh,520px);border:0;border-radius:12px;background:#fff"></iframe>':'<img src="'+x.data+'" alt="الإيصال" style="width:100%;max-height:70vh;object-fit:contain;border-radius:12px;background:#fff"><p style="margin-top:8px"><a class="btn sm" download="receipt-'+esc(rid)+'.jpg" href="'+x.data+'">نزّل الإيصال</a></p>'},function(){el.innerHTML='<div class="empty">ما قدرنا نجيب الإيصال</div>'})},0);
    return '<div data-rcdb="'+esc(rid)+'"><div class="empty">بنجيب الإيصال…</div></div>'}var id=driveId(u);
  return (id?'<iframe src="https://drive.google.com/file/d/'+id+'/preview" style="width:100%;height:min(60vh,520px);border:0;border-radius:12px;background:#fff" allow="autoplay"></iframe>':
    /\.pdf(\?|$)/i.test(u)?'<iframe src="'+esc(u)+'" style="width:100%;height:min(60vh,520px);border:0;border-radius:12px;background:#fff"></iframe>':'<img src="'+esc(u)+'" alt="الإيصال" style="width:100%;max-height:60vh;object-fit:contain;border-radius:12px;background:#fff">')+
    '<p class="dim" style="font-size:12px;margin-top:6px">ما ظاهر؟ <a href="'+esc(u)+'" target="_blank" rel="noopener">افتحه في تاب جديد ↗</a> (لازم تكون فاتح حساب جوجل بتاع Mind Up).</p>'}
function showReceipt(u,title){modal(title||'الإيصال',rcView(u))}
var SITE='https://mindupagency249-rgb.github.io/mind-up/';
var DELIVER={'bundle-start':{lib:1},'bundle-growth':{lib:1},'free-booklet':{name:'دليل أصحاب المشاريع (كتيب مجاني)',link:SITE+'site/assets/free/mindup-owners-guide.pdf',free:1}};
function isBundle(o){return !!(DELIVER[o.product_id]&&DELIVER[o.product_id].lib)||/حزمة|كتيب/.test(o.product_name||'')}
/* 2 Dec 2026 security: paid delivery links are NOT in public code (repo + site are public). Saved on this device only, from Settings. */
function LIB(){try{return JSON.parse(localStorage.getItem('mu_lib')||'{}')}catch(x){return {}}}
function mailText(o){var L=LIB(),D=DELIVER[o.product_id]||{},nm=(o.customer_name||'').split(' ')[0],pn=D.name||o.product_name||'';
  var b='سلام '+nm+'،\n\n'+(D.free?'ده الكتيب المجاني اللي طلبتو: '+pn+'\n'+D.link:'اتأكدنا من التحويل، شكراً ليك. طلبك جاهز: '+pn+'\n\n'+
    (isBundle(o)?(L.lib?'ده رابط مكتبتك الخاص: كل الكتيبات، والورشتين المسجّلتين هدية مع الحزمة (اضغط وافتح أو نزّل):\n'+L.lib+(L.ws?'\n\nوالورشتين المسجّلتين (هدية مع الحزمة): '+L.ws:''):'رابط مكتبتك (كل الكتيبات، والورشتين المسجّلتين هدية مع الحزمة) بيوصلك في الواتساب هسه.')+'\n\nوأي كتيب جديد بنكتبو بيوصلك كتحديث مجاني.':
     D.link?D.link:'تفاصيل الموعد والرابط بتوصلك في الواتساب والإيميل قبل الموعد.'))+'\n\nلو عندك أي سؤال كلّمنا في الواتساب: https://wa.me/249119744949\n\nMind Up Growth Systems';
  return {to:o.customer_email,su:(D.free?'الكتيب المجاني: ':'طلبك جاهز: ')+pn,body:b}}
var MOB=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
function mailtoUrl(x){return 'mailto:'+encodeURIComponent(x.to||'').replace(/%40/g,'@')+'?subject='+encodeURIComponent(x.su)+'&body='+encodeURIComponent(x.body)}
function gmailUrl(x){return 'https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent(x.to||'')+'&su='+encodeURIComponent(x.su)+'&body='+encodeURIComponent(x.body)}
/* send the product: automatic through the Drive/Gmail link when it is connected, otherwise a ready Gmail draft (one press on Send) */
function deliver(o,after){if(!o.customer_email){toast('العميل ده ما عندو إيميل. ابعت ليهو في الواتساب.',true);return Promise.resolve(false)}
  /* founder 3 Dec: a paid bundle email must carry the library link in the SAME email. No link saved on this device → ask for it once, then continue */
  if(isBundle(o)&&!LIB().lib)return new Promise(function(res){modal('رابط المكتبة محتاجو مرة وحدة','<p style="font-size:14px">عشان إيميل «طلبك جاهز» يمشي ومعاهو رابط الكتيبات طوالي، الصق رابط مجلد المكتبة هنا (بيتحفظ في الجهاز ده بس، ما في كود الموقع).</p><input class="in" id="libQ" dir="ltr" placeholder="https://drive.google.com/drive/folders/..." style="margin-top:8px"><button class="btn pri" id="libQs" style="width:100%;justify-content:center;margin-top:10px">احفظ وكمّل</button>',function(mm,close){$('#libQs',mm).onclick=function(){var v=($('#libQ',mm).value||'').trim();if(!/^https:\/\/drive\.google\.com\//.test(v)){toast('الصق رابط درايف صحيح',true);return}var L0=LIB();L0.lib=v;try{localStorage.setItem('mu_lib',JSON.stringify(L0))}catch(x){}close();res(deliver(o,after))}})});
  var mark=function(){return o.id&&!/^free:/.test(o.id)?DB.update('orders',o.id,{status:'delivered',delivered_at:new Date().toISOString()}).catch(function(){}):Promise.resolve()};
  if(DB.mode=='live'&&C.mirrorEndpoint)return tok().then(function(tk){return fetch(C.mirrorEndpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'app_deliver',access_token:tk,request_id:o.request_id,item:o.product_id,product_name:o.product_name,name:o.customer_name,email:o.customer_email})})})
    .then(function(r){return r.json()}).then(function(j){if(!j.ok)throw new Error(j.error||'ما اتبعت');return mark().then(function(){toast('اتبعت في الإيميل ✓ لـ '+o.customer_email);after&&after();return true})})
    .catch(function(e){toast('الإرسال الآلي فشل: '+e.message+'. هفتح ليك الإيميل جاهز.',true);manual();return false});
  if(DB.mode=='live'&&C.deliveryQueue)return DB.insert('delivery_requests',{order_id:o.id&&!/^free:/.test(o.id)?o.id:null,contact_id:o.contact_id||(/^free:/.test(o.id||'')?o.id.slice(5):null),request_id:o.request_id,item:o.product_id,product_name:o.product_name,name:o.customer_name,email:o.customer_email})
    .then(function(){toast('اتحط في طابور الإرسال ✓ بيتبعت من إيميل Mind Up خلال ساعة');after&&after();return true},function(){manual();return false});
  manual();return Promise.resolve(false);
  function manual(){var x=mailText(o);modal('ابعت الطلب في الإيميل','<p style="margin-bottom:10px">الإيميل جاهز لـ <b class="num">'+esc(o.customer_email)+'</b>. اضغط الزرار، بيفتح الإيميل بالرسالة كاملة، وبعدها اضغط Send. لو ما فتح، اضغط «انسخ الرسالة» والصقها.</p>'+
    '<textarea class="in" rows="8" readonly style="font-size:13px">'+esc(x.body)+'</textarea><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">'+
    (MOB?'<a class="btn pri" id="gm" href="'+mailtoUrl(x)+'">افتح الإيميل جاهز ✉️</a><a class="btn" target="_blank" rel="noopener" href="'+gmailUrl(x)+'">Gmail ويب ↗</a>':'<a class="btn pri" id="gm" target="_blank" rel="noopener" href="'+gmailUrl(x)+'">افتح Gmail جاهز ↗</a><a class="btn" href="'+mailtoUrl(x)+'">تطبيق الإيميل</a>')+
    '<button type="button" class="btn" id="cpm">انسخ الرسالة</button>'+(o.id&&!/^free:/.test(o.id)?'<button class="btn" id="gd">بعتو ✓ علّمو اتسلّم</button>':'')+'</div>'+
    '<p class="dim" style="font-size:12px;margin-top:10px">الإرسال الآلي لسه ما اتشغل، فاضغط Send في Gmail.</p>',function(mm,close){$('#cpm',mm).onclick=function(){var s='إلى: '+(x.to||'')+'\nالعنوان: '+x.su+'\n\n'+x.body;(navigator.clipboard?navigator.clipboard.writeText(s):Promise.reject()).then(function(){toast('اتنسخت ✓ الصقها في الإيميل')},function(){var ta=$('textarea',mm);ta.select();d.execCommand('copy');toast('اتنسخت ✓')})};var g=$('#gd',mm);if(g)g.onclick=function(){busy(g,true);mark().then(function(){close();toast('اتعلّم اتسلّم ✓');after&&after()})}})}}
function editOrder(o,done){modal('تعديل الطلب','<form class="form" id="eo">'+
  '<label class="fld">الاسم<input class="in" name="customer_name" value="'+esc(o.customer_name||'')+'"></label><label class="fld">واتساب<input class="in num" name="customer_phone" value="'+esc(o.customer_phone||'')+'"></label>'+
  '<label class="fld full">الإيميل (بيترسل ليهو الطلب)<input class="in num" type="email" name="customer_email" value="'+esc(o.customer_email||'')+'"></label>'+
  '<label class="fld">المنتج<input class="in" name="product_name" value="'+esc(o.product_name||'')+'"></label><label class="fld">الحالة<select class="in" name="status">'+opts(L.ostatus,o.status)+'</select></label>'+
  '<label class="fld">المبلغ ($)<input class="in num" type="number" step="any" name="amount_usd" value="'+esc(o.amount_usd==null?'':o.amount_usd)+'"></label><label class="fld">بالجنيه<input class="in num" type="number" step="any" name="amount_sdg" value="'+esc(o.amount_sdg==null?'':o.amount_sdg)+'"></label>'+
  '<label class="fld">الطريقة<input class="in" name="method" value="'+esc(o.method||'')+'"></label><label class="fld">رابط الإيصال<input class="in num" name="receipt_url" value="'+esc(o.receipt_url||'')+'" placeholder="فاضي = ما في إيصال"></label>'+
  '<div class="full" style="display:flex;gap:8px;justify-content:space-between;flex-wrap:wrap"><button class="btn pri">حفظ</button><button type="button" class="btn" id="del" style="color:var(--red,#ff6b6b)">حذف الطلب</button></div></form>',function(mm,close){
  var f=$('#eo',mm),del=$('#del',mm);
  f.onsubmit=function(ev){ev.preventDefault();var x=formData(f),b=$('button',f);busy(b,true);DB.update('orders',o.id,x).then(function(){close();toast('اتحفظ ✓');done&&done()},function(e){busy(b,false);fail(e)})};
  del.onclick=function(){if(!del.dataset.sure){del.dataset.sure=1;del.textContent='متأكد؟ اضغط تاني للحذف';return}busy(del,true);
    DB.update('orders',o.id,{deleted_at:new Date().toISOString()}).then(function(){close();toast('الطلب اتحذف');done&&done()},function(e){busy(del,false);fail(e)})}})}
function editPayment(p,done){modal('تعديل الدفعة','<form class="form" id="ep">'+
  '<label class="fld">التاريخ<input class="in" type="date" name="paid_on" value="'+esc(p.paid_on||'')+'"></label><label class="fld">الطريقة<input class="in" name="method" value="'+esc(p.method||'')+'"></label>'+
  '<label class="fld">المبلغ<input class="in num" type="number" step="any" name="amount" required value="'+esc(p.amount)+'"></label><label class="fld">العملة<select class="in" name="currency">'+['USD','SDG','EGP','SAR','AED'].map(function(c){return '<option'+(c==p.currency?' selected':'')+'>'+c+'</option>'}).join('')+'</select></label>'+
  '<label class="fld">سعر الصرف (دولار لكل وحدة)<input class="in num" type="number" step="any" name="rate_to_usd" value="'+esc(p.rate_to_usd||1)+'"></label><label class="fld">الحالة<select class="in" name="status">'+opts({confirmed:'مؤكدة',cancelled:'اتلغت'},p.status)+'</select></label>'+
  '<label class="fld full">رابط الإيصال<input class="in num" name="receipt_url" value="'+esc(p.receipt_url||'')+'" placeholder="فاضي = ما في إيصال"></label><label class="fld full">ملاحظات<input class="in" name="notes" value="'+esc(p.notes||'')+'"></label>'+
  '<div class="full" style="display:flex;gap:8px;justify-content:space-between;flex-wrap:wrap"><button class="btn pri">حفظ</button><button type="button" class="btn" id="del" style="color:var(--red,#ff6b6b)">حذف الدفعة</button></div></form>',function(mm,close){
  var f=$('#ep',mm),del=$('#del',mm);
  f.onsubmit=function(ev){ev.preventDefault();var x=formData(f),b=$('button',f);x.amount=+x.amount;x.rate_to_usd=x.currency=='USD'?1:+x.rate_to_usd||1;x.amount_usd=Math.round(x.amount*x.rate_to_usd*100)/100;busy(b,true);
    DB.update('payments',p.id,x).then(function(){close();toast('اتحفظ ✓');done&&done()},function(e){busy(b,false);fail(e)})};
  del.onclick=function(){if(!del.dataset.sure){del.dataset.sure=1;del.textContent='متأكد؟ اضغط تاني للحذف (بتنقص من الكاش)';return}busy(del,true);
    DB.update('payments',p.id,{deleted_at:new Date().toISOString()}).then(function(){close();toast('الدفعة اتحذفت');done&&done()},function(e){busy(del,false);fail(e)})}})}

/* multi-select: row checkboxes [data-sel], header #selall, floating bar #bulk with actions {label,cls,sure,run(ids)} */
function bulkSel(m,acts){var bar=$('#bulk',m);if(!bar)return;
  function ids(){return $$('[data-sel]',m).filter(function(c){return c.checked}).map(function(c){return c.dataset.sel})}
  function paint(){var n=ids().length,all=$$('[data-sel]',m);var h=$('#selall',m);if(h){h.checked=n&&n==all.length;h.indeterminate=n>0&&n<all.length}
    bar.classList.toggle('hide',!n);if(!n)return;
    bar.innerHTML='<b class="num">'+n+'</b> محدد'+acts.map(function(a,i){return '<button class="btn sm '+(a.cls||'')+'" data-ba="'+i+'">'+a.label+'</button>'}).join('')+'<button class="btn sm" data-bx>إلغاء التحديد</button>';
    $$('[data-ba]',bar).forEach(function(b){b.onclick=function(){var a=acts[+b.dataset.ba];if(a.sure&&!b.dataset.sure){b.dataset.sure=1;b.textContent=a.sure;return}a.run(ids(),b)}});
    $('[data-bx]',bar).onclick=function(){$$('[data-sel]',m).forEach(function(c){c.checked=false});paint()}}
  $$('[data-sel]',m).forEach(function(c){c.onchange=paint});var sa=$('#selA',m);if(sa)sa.onclick=function(){var all=$$('[data-sel]',m),on=all.some(function(c){return !c.checked});all.forEach(function(c){c.checked=on});paint()};var h=$('#selall',m);if(h)h.onchange=function(){$$('[data-sel]',m).forEach(function(c){c.checked=h.checked});paint()};
  paint();return paint}
function bulkRun(ids,fn,b,ok){busy(b,true);var n=0,bad=0;return ids.reduce(function(p,id){return p.then(function(){return fn(id).then(function(){n++},function(e){bad++;console.error(e)})})},Promise.resolve())
  .then(function(){toast(ok(n)+(bad?' · '+bad+' ما اتحفظ':''),!!bad);route()})}
function pOrders(m){return Promise.all([DB.list('orders',{order:['created_at',false],limit:1000})]).then(function(r){var O=r[0];
  m.innerHTML=head('الطلبات','طلبات الموقع (بالإيصال من الدرايف) والطلبات اليدوية. أكّد الدفع من هنا، والعميل بيتحول «عميل» براهو.','<a class="btn" target="_blank" rel="noopener" href="'+esc(C.ordersSheetUrl)+'">شيت الطلبات ↗</a><button class="btn pri" id="no">+ طلب يدوي</button>')+
  '<div class="filters"><select class="in" id="fs"><option value="open">المفتوحة (لسه ما اتسلّمت)</option><option value="">الكل</option>'+opts(L.ostatus)+'</select><button class="btn sm" id="selA">حدد الكل</button><button class="btn sm" id="selp">حدد كل المنتظرة تأكيد</button></div><div id="bulk" class="bulk hide"></div><div class="card scroll"><table class="tbl cards"><thead><tr><th style="width:28px"><input type="checkbox" id="selall" aria-label="حدد الكل"></th><th>العميل</th><th>المنتج</th><th>المبلغ</th><th class="hide-m">الطريقة</th><th>الحالة</th><th class="hide-m">الوقت</th><th></th></tr></thead><tbody id="tb"></tbody></table></div>';
  function draw(){var f=$('#fs').value,a=O.filter(function(o){return f=='open'?/^pending|^confirmed$/.test(o.status):!f||o.status==f});
    $('#tb').innerHTML=a.map(function(o){return '<tr><td><input type="checkbox" data-sel="'+o.id+'" data-st="'+o.status+'" aria-label="حدد"></td><td><a href="#/contact/'+o.contact_id+'"><b>'+esc(o.customer_name)+'</b></a><div class="dim num" style="font-size:12px">'+esc(o.customer_phone||'')+'</div></td><td>'+esc(o.product_name)+'</td><td class="num">'+money(o.amount_usd)+(o.amount_sdg?'<div class="dim" style="font-size:11px">'+sdg(o.amount_sdg)+'</div>':'')+'</td><td class="hide-m">'+esc(o.method||'')+'</td><td><span class="chip '+OCHIP[o.status]+'">'+L.ostatus[o.status]+'</span></td><td class="hide-m dim">'+ftime(o.created_at)+'</td><td style="white-space:nowrap">'+
      (o.receipt_url?'<button class="btn sm" data-rc="'+o.id+'">الإيصال 👁</button> ':'')+(/^pending/.test(o.status)?'<button class="btn sm pri" data-ok="'+o.id+'">أكّد الدفع</button> ':'')+(['confirmed','delivered'].indexOf(o.status)>-1?'<button class="btn sm" data-se="'+o.id+'">'+(o.status=='delivered'?'ابعت تاني':'ابعت الطلب')+' ✉️</button> ':'')+'<button class="btn sm" data-ed="'+o.id+'">تعديل</button> '+
      (o.customer_phone?'<a class="btn sm wa" target="_blank" rel="noopener" href="'+wa(o.customer_phone,o.status=='confirmed'?'سلام '+o.customer_name.split(' ')[0]+'، استلمنا دفعتك لـ '+o.product_name+' ✓ شكراً ليك.':'')+'">واتساب</a>':'')+'</td></tr>'}).join('')||'<tr><td colspan="8" class="empty">ما في طلبات هنا</td></tr>';
    $$('[data-ok]',m).forEach(function(b){b.onclick=function(){confirmOrder(O.filter(function(o){return o.id==b.dataset.ok})[0])}});
    function byId(id){return O.filter(function(o){return o.id==id})[0]}
    $$('[data-rc]',m).forEach(function(b){b.onclick=function(){var o=byId(b.dataset.rc);showReceipt(o.receipt_url,'إيصال '+esc(o.customer_name||''))}});
    $$('[data-se]',m).forEach(function(b){b.onclick=function(){deliver(byId(b.dataset.se),route)}});
    $$('[data-ed]',m).forEach(function(b){b.onclick=function(){editOrder(byId(b.dataset.ed),route)}});
    var paint=bulkSel(m,[{label:'أكّد الدفع ✓',cls:'pri',run:function(ids){bulkConfirm(ids.map(byId))}},
      {label:'علّمها اتسلّمت',run:function(ids,b){bulkRun(ids,function(id){return DB.update('orders',id,{status:'delivered',delivered_at:new Date().toISOString()})},b,function(n){return n+' طلب اتعلّم اتسلّم ✓'})}},
      {label:'حذف 🗑',sure:'متأكد؟ اضغط تاني للحذف',run:function(ids,b){bulkRun(ids,function(id){return DB.update('orders',id,{deleted_at:new Date().toISOString()})},b,function(n){return n+' طلب اتحذف'})}}]);
    $('#selp').onclick=function(){$$('[data-sel]',m).forEach(function(c){c.checked=/^pending/.test(c.dataset.st)});paint&&paint()}}
  $('#fs').onchange=draw;draw();$('#no').onclick=function(){openOrder(route)}})}
function bulkConfirm(L0){var A=L0.filter(function(o){return o&&/^pending/.test(o.status)}),skip=L0.length-A.length;
  if(!A.length){toast('ما في طلب منتظر تأكيد في المحدد',true);return}
  var usd=A.reduce(function(s,o){return s+Number(o.amount_usd||0)},0),sd=A.filter(function(o){return o.region!='abroad'&&o.amount_sdg}).reduce(function(s,o){return s+Number(o.amount_sdg)},0),nr=A.filter(function(o){return !o.receipt_url}).length;
  modal('تأكيد الدفع لـ '+A.length+' طلب','<div class="list" style="max-height:40vh;overflow:auto;margin-bottom:12px">'+A.map(function(o){var s=o.region!='abroad'&&o.amount_sdg;return '<div class="row"><div class="grow"><div class="t">'+esc(o.customer_name)+'</div><div class="sub">'+esc(o.product_name)+' · '+esc(o.method||'')+'</div></div><span class="num">'+(s?sdg(o.amount_sdg):money(o.amount_usd))+'</span>'+(o.receipt_url?'<span class="chip g">إيصال ✓</span>':'<span class="chip a">ما في إيصال</span>')+'</div>'}).join('')+'</div>'+
    '<p style="margin-bottom:8px">الجملة: <b class="num">'+money(usd)+'</b>'+(sd?' (منها <span class="num">'+sdg(sd)+'</span> بالجنيه)':'')+'</p>'+(nr?'<p class="chip a" style="margin-bottom:8px">'+nr+' طلب ما عندو إيصال. راجعهم قبل ما تأكّد.</p>':'')+(skip?'<p class="dim" style="font-size:12px">'+skip+' من المحدد مأكّد قبل كده، فما بيتلمس.</p>':'')+
    '<p class="dim" style="font-size:12px;margin:8px 0">بيتسجل لكل طلب نفس المبلغ المكتوب فيه، بسعر الصرف بتاع الإعدادات. لو في طلب المبلغ الوصل فيه مختلف، أكّدو براهو من زرار «أكّد الدفع» في صفو.</p>'+
    '<label style="display:flex;align-items:center;gap:8px;margin-bottom:12px"><input type="checkbox" id="bsend" checked> ابعت الطلبات للعملاء في الإيميل بعد التأكيد (لو الإرسال الآلي شغال)</label><button class="btn pri" id="bgo">القروش وصلت لكل ديل ✓ أكّد</button>',function(mm,close){
    $('#bgo',mm).onclick=function(){var b=this,send=$('#bsend',mm).checked&&DB.mode=='live'&&(C.mirrorEndpoint||C.deliveryQueue);busy(b,true);var n=0,bad=0;
      A.reduce(function(p,o){var s=o.region!='abroad'&&o.amount_sdg;return p.then(function(){return DB.rpc('confirm_order',{p_order:o.id,p_amount:Number(s?o.amount_sdg:o.amount_usd),p_currency:s?'SDG':'USD',p_rate:s?1/(C.sdgPerUsd||12000):1,p_method:o.method||''})
        .then(function(){n++;o.status='confirmed';if(send&&o.customer_email)return deliver(o)},function(e){bad++;console.error(e)})})},Promise.resolve())
      .then(function(){close();toast(n+' طلب اتأكد ✓'+(bad?' · '+bad+' ما اتأكد':''),!!bad);route()})}})}
function confirmOrder(o){var s=o.region!='abroad'&&o.amount_sdg;modal('تأكيد الدفع','<p class="muted" style="margin-bottom:12px">'+esc(o.customer_name)+' · '+esc(o.product_name)+(o.customer_email?' · <span class="num">'+esc(o.customer_email)+'</span>':' · <span class="chip a">ما عندو إيميل</span>')+'</p><div style="margin-bottom:14px">'+rcView(o.receipt_url)+'</div><form class="form" id="pf">'+
  '<label class="fld">المبلغ الوصل فعلاً<input class="in num" name="amount" type="number" step="any" required value="'+esc(s?o.amount_sdg:o.amount_usd)+'"></label><label class="fld">العملة<select class="in" name="currency">'+['SDG','USD','EGP','SAR','AED'].map(function(c){return '<option'+(c==(s?'SDG':'USD')?' selected':'')+'>'+c+'</option>'}).join('')+'</select></label>'+
  '<label class="fld">سعر الصرف (دولار لكل وحدة)<input class="in num" name="rate" type="number" step="any" value="'+(1/(C.sdgPerUsd||12000))+'"></label><label class="fld">الطريقة<input class="in" name="method" value="'+esc(o.method)+'"></label>'+
  '<label class="fld full" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="send" checked style="width:auto"> ابعت الطلب للعميل في الإيميل بعد التأكيد طوالي</label>'+
  '<p class="full dim" style="font-size:12px">اتأكد إن القروش وصلت في الحساب فعلاً قبل ما تضغط. الدفعة بتتسجل باسمك وبتظهر في الكاش.</p><div class="full"><button class="btn pri">القروش وصلت ✓ أكّد</button></div></form>',function(m,close){
  var f=$('#pf',m),cur=$('[name=currency]',f),rate=$('[name=rate]',f);cur.onchange=function(){rate.value=cur.value=='USD'?1:cur.value=='SDG'?1/(C.sdgPerUsd||12000):''};cur.onchange();
  f.onsubmit=function(ev){ev.preventDefault();var x=formData(f),b=$('button',f);if(x.currency!='USD'&&!+x.rate){toast('اكتب سعر الصرف',true);return}busy(b,true);
    DB.rpc('confirm_order',{p_order:o.id,p_amount:+x.amount,p_currency:x.currency,p_rate:x.currency=='USD'?1:+x.rate,p_method:x.method}).then(function(){close();toast('الدفع اتأكد ✓');o.status='confirmed';if(x.send){setTimeout(function(){deliver(o,route)},50)}route()},function(e){busy(b,false);fail(e)})}})}
function openOrder(done){Promise.all([DB.list('products',{eq:[['active',true]]}),DB.list('contacts',{select:'id,name,phone,email',order:['name',true],limit:5000})]).then(function(r){
  modal('طلب يدوي','<form class="form" id="of"><label class="fld full">العميل<input class="in" name="cn" list="cl" required placeholder="ابدأ اكتب الاسم"><datalist id="cl">'+r[1].map(function(c){return '<option value="'+esc(c.name)+'">'}).join('')+'</datalist></label>'+
  '<label class="fld">المنتج<select class="in" name="product_id">'+r[0].map(function(p){return '<option value="'+esc(p.id)+'" data-p="'+(p.price_usd||'')+'">'+esc(p.name)+'</option>'}).join('')+'</select></label><label class="fld">المبلغ ($)<input class="in num" name="amount_usd" type="number" step="any"></label>'+
  '<label class="fld">الطريقة<input class="in" name="method" placeholder="بنكك، كاش، …"></label><label class="fld">الحالة<select class="in" name="status">'+opts({pending_confirm:L.ostatus.pending_confirm,pending_receipt:L.ostatus.pending_receipt})+'</select></label>'+
  '<div class="full"><button class="btn pri">حفظ الطلب</button></div></form>',function(m,close){var f=$('#of',m),ps=$('[name=product_id]',f),am=$('[name=amount_usd]',f);ps.onchange=function(){am.value=ps.selectedOptions[0].dataset.p};ps.onchange();
  f.onsubmit=function(ev){ev.preventDefault();var x=formData(f),c=r[1].filter(function(y){return y.name==x.cn})[0],b=$('button',f);busy(b,true);
    (c?Promise.resolve(c):DB.insert('contacts',{name:x.cn,source:'manual',stage:'lead'})).then(function(c){var p=r[0].filter(function(y){return y.id==x.product_id})[0];
      return DB.insert('orders',{request_id:'APP-'+Date.now().toString(36).toUpperCase(),contact_id:c.id,product_id:x.product_id,product_name:p&&p.name,amount_usd:x.amount_usd,amount_sdg:x.amount_usd?x.amount_usd*(C.sdgPerUsd||12000):null,method:x.method,status:x.status,source:'manual',customer_name:c.name,customer_phone:c.phone,customer_email:c.email})})
    .then(function(){close();toast('الطلب اتحفظ ✓');done&&done()},function(e){busy(b,false);fail(e)})}})})}

function openPayment(x,done){DB.list('contacts',{select:'id,name',order:['name',true],limit:5000}).then(function(cs){var cur=cs.filter(function(c){return c.id==x.contact_id})[0];
  modal('دفعة جديدة','<form class="form" id="pf"><label class="fld full">العميل<input class="in" name="cn" list="cl2" required value="'+esc(cur&&cur.name)+'"><datalist id="cl2">'+cs.map(function(c){return '<option value="'+esc(c.name)+'">'}).join('')+'</datalist></label>'+
  '<label class="fld">المبلغ<input class="in num" name="amount" type="number" step="any" required></label><label class="fld">العملة<select class="in" name="currency"><option>USD</option><option>SDG</option><option>EGP</option><option>SAR</option><option>AED</option></select></label>'+
  '<label class="fld">سعر الصرف (دولار لكل وحدة)<input class="in num" name="rate" type="number" step="any" value="1"></label><label class="fld">التاريخ<input class="in" name="paid_on" type="date" value="'+today()+'"></label>'+
  '<label class="fld">الطريقة<input class="in" name="method" placeholder="بنكك، كاش، تحويل…"></label><label class="fld">الإيصال (اختياري)<input class="in" type="file" name="f" accept="image/*,application/pdf"></label><label class="fld full">ملاحظات<input class="in" name="notes"></label>'+
  '<p class="full dim" style="font-size:12px">سجّل بس القروش الوصلت فعلاً. ده المصدر الوحيد لرقم الكاش.</p><div class="full"><button class="btn pri">حفظ الدفعة</button></div></form>',function(m,close){var f=$('#pf',m),c=$('[name=currency]',f),r=$('[name=rate]',f);
  c.onchange=function(){r.value=c.value=='USD'?1:c.value=='SDG'?1/(C.sdgPerUsd||12000):''};
  f.onsubmit=function(ev){ev.preventDefault();var o=formData(f),file=$('[name=f]',f).files[0],b=$('button',f),cc=cs.filter(function(y){return y.name==o.cn})[0];if(o.currency!='USD'&&!+o.rate){toast('اكتب سعر الصرف',true);return}busy(b,true);
    var up=file&&DB.mode=='live'&&C.mirrorEndpoint?uploadFile(file,'الإيصالات/'+o.paid_on.slice(0,7)):Promise.resolve(null);
    Promise.all([up,cc?Promise.resolve(cc):DB.insert('contacts',{name:o.cn,source:'manual',stage:'client'})]).then(function(z){
      return DB.insert('payments',{contact_id:z[1].id,deal_id:x.deal_id||null,amount:+o.amount,currency:o.currency,rate_to_usd:+o.rate||1,amount_usd:Math.round(+o.amount*(+o.rate||1)*100)/100,method:o.method,paid_on:o.paid_on,receipt_url:z[0],notes:o.notes,status:'confirmed',confirmed_by:USER&&USER.email||'demo'})})
    .then(function(){close();toast('الدفعة اتسجلت ✓');done&&done()},function(e){busy(b,false);fail(e)})}})})}

function pPayments(m){var qs=new URLSearchParams(location.hash.split('?')[1]||'');return Promise.all([DB.list('payments',{order:['paid_on',false],limit:2000}),DB.list('contacts',{select:'id,name'})]).then(function(r){
  var cn={};r[1].forEach(function(c){cn[c.id]=c.name});var P=r[0].filter(function(p){return p.status=='confirmed'}),mo=today().slice(0,7);
  m.innerHTML=head('المدفوعات','القروش الوصلت فعلاً. ده المصدر الوحيد للكاش.','<button class="btn pri" id="np">+ دفعة</button>')+
  '<div class="grid g3"><div class="card kpi"><span class="l">الشهر ده</span><span class="v num">'+money(P.filter(function(p){return p.paid_on.slice(0,7)==mo}).reduce(function(s,p){return s+Number(p.amount_usd)},0))+'</span></div><div class="card kpi"><span class="l">الكل</span><span class="v num">'+money(P.reduce(function(s,p){return s+Number(p.amount_usd)},0))+'</span></div><div class="card kpi"><span class="l">عدد الدفعات</span><span class="v num">'+P.length+'</span></div></div>'+
  '<div class="filters" style="margin-top:14px"><button class="btn sm" id="selA">حدد الكل</button></div><div id="bulk" class="bulk hide"></div><div class="card scroll sec"><table class="tbl"><thead><tr><th style="width:28px"><input type="checkbox" id="selall" aria-label="حدد الكل"></th><th>التاريخ</th><th>العميل</th><th>المبلغ</th><th>بالدولار</th><th class="hide-m">الطريقة</th><th class="hide-m">أكّدها</th><th></th></tr></thead><tbody>'+
  (r[0].map(function(p){return '<tr style="'+(p.status!='confirmed'?'opacity:.5':'')+'"><td><input type="checkbox" data-sel="'+p.id+'" aria-label="حدد"></td><td>'+fdate(p.paid_on)+'</td><td><a href="#/contact/'+p.contact_id+'">'+esc(cn[p.contact_id]||'—')+'</a></td><td class="num">'+Number(p.amount).toLocaleString('en-US')+' '+esc(p.currency)+'</td><td class="num"><b>'+money(p.amount_usd)+'</b></td><td class="hide-m">'+esc(p.method||'')+'</td><td class="hide-m dim" style="font-size:12px">'+esc(p.confirmed_by||'')+'</td><td style="white-space:nowrap">'+(p.receipt_url?'<button class="btn sm" data-rc="'+p.id+'">الإيصال 👁</button> ':'')+'<button class="btn sm" data-ed="'+p.id+'">تعديل</button></td></tr>'}).join('')||'<tr><td colspan="8" class="empty">لسه ما في دفعات</td></tr>')+'</tbody></table></div>';
  function byId(id){return r[0].filter(function(p){return p.id==id})[0]}
  $$('[data-rc]',m).forEach(function(b){b.onclick=function(){showReceipt(byId(b.dataset.rc).receipt_url)}});
  $$('[data-ed]',m).forEach(function(b){b.onclick=function(){editPayment(byId(b.dataset.ed),route)}});
  bulkSel(m,[{label:'أكّدها ✓',cls:'pri',run:function(ids,b){bulkRun(ids,function(id){return DB.update('payments',id,{status:'confirmed'})},b,function(n){return n+' دفعة اتأكدت ✓'})}},
    {label:'ألغيها',run:function(ids,b){bulkRun(ids,function(id){return DB.update('payments',id,{status:'cancelled'})},b,function(n){return n+' دفعة اتلغت'})}},
    {label:'حذف 🗑',sure:'متأكد؟ بتنقص من الكاش. اضغط تاني',run:function(ids,b){bulkRun(ids,function(id){return DB.update('payments',id,{deleted_at:new Date().toISOString()})},b,function(n){return n+' دفعة اتحذفت'})}}]);
  $('#np').onclick=function(){openPayment({},route)};if(qs.get('new'))$('#np').click()})}

function pWorkshops(m){return Promise.all([DB.list('workshops',{order:['starts_at',true]}),DB.list('registrations',{select:'id,workshop_id,paid,attended'}),evRegs()]).then(function(r){
  var EV={};Object.keys(siteFree()).forEach(function(k){EV[k]=[]});r[2].R.forEach(function(x){(EV[x.event_id]=EV[x.event_id]||[]).push(x)});
  m.innerHTML=head('الورش والكورسات','المسجلين، الدفع، والحضور لكل ورشة.','<button class="btn pri" id="nw">+ ورشة</button>')+
    (Object.keys(EV).length?'<h2 style="margin:4px 0 6px">التسجيل المجاني من الموقع</h2><div style="margin-bottom:10px">'+evLinks()+'</div>'+(r[2].installed?'':'<div class="demo" style="margin:0 0 10px">جدول تسجيل الورش لسه ما اتركب، فالأرقام هنا من العملاء اللي جوا من صفحة الورشة بس. افتح الإعدادات ← «نسخ كود الإعداد» ← الصقه في Supabase واضغط Run (قبل الثلاثاء 1 ديسمبر).</div>')+'<div class="grid g3" style="margin-bottom:18px">'+Object.keys(EV).sort().map(function(k){var a=EV[k],at=a.filter(function(x){return x.status=='attended'}).length;
      return '<a class="card kpi" style="color:inherit" href="#/event/'+k+'"><span class="l">'+esc(k)+'</span><h2>'+esc(evName(k,a))+'</h2><span class="s"><span class="chip">'+a.length+' سجّل</span> <span class="chip g">'+at+' حضر</span> <span class="chip a">'+(a.length-at)+' ما حضر</span></span></a>'}).join('')+'</div>':'')+
    '<div class="grid g3">'+r[0].map(function(w,i){var g=r[1].filter(function(x){return x.workshop_id==w.id});
    return '<a class="card kpi reveal" style="color:inherit;animation-delay:'+i*50+'ms" href="#/workshop/'+w.id+'"><span class="l">'+ftime(w.starts_at)+'</span><h2>'+esc(w.name)+'</h2><span class="s"><span class="chip '+(+w.price_usd?'b':'g')+'">'+(+w.price_usd?money(w.price_usd):'مجانية')+'</span> <span class="chip">'+g.length+' مسجل</span> <span class="chip g">'+g.filter(function(x){return x.paid}).length+' دفع</span>'+(w.status!='scheduled'?' <span class="chip">'+(w.status=='done'?'خلصت':'اتلغت')+'</span>':'')+'</span></a>'}).join('')+'</div>';
  $('#nw').onclick=function(){modal('ورشة جديدة','<form class="form" id="wf"><label class="fld full">الاسم<input class="in" name="name" required></label><label class="fld">الموعد (توقيت الخرطوم)<input class="in" name="at" type="datetime-local" required></label><label class="fld">السعر ($)<input class="in num" name="price_usd" type="number" step="any" value="0"></label><label class="fld">المقاعد<input class="in num" name="seats" type="number"></label><label class="fld">رابط Meet/Zoom<input class="in" name="link"></label><div class="full"><button class="btn pri">حفظ</button></div></form>',function(mm,close){
    $('#wf',mm).onsubmit=function(ev){ev.preventDefault();var o=formData(this);o.starts_at=o.at+':00+02:00';delete o.at;DB.insert('workshops',o).then(function(){close();route()},fail)}})}})}
function pWorkshop(m,id){return Promise.all([DB.get('workshops',id),DB.list('registrations',{eq:[['workshop_id',id]],order:['created_at',true]})]).then(function(r){var w=r[0],R=r[1];if(!w){m.innerHTML='<div class="card empty">ما لقينا الورشة.</div>';return}
  m.innerHTML=head(esc(w.name),ftime(w.starts_at)+' · '+(+w.price_usd?money(w.price_usd):'مجانية')+(w.seats?' · '+R.length+' من '+w.seats+' مقعد':''),'<button class="btn pri" id="nr">+ مسجل</button><select class="in" id="ws" style="width:auto">'+opts({scheduled:'مجدولة',done:'خلصت',cancelled:'اتلغت'},w.status)+'</select>'+(w.link?'<a class="btn" target="_blank" rel="noopener" href="'+esc(w.link)+'">رابط الورشة</a>':''))+
  '<div class="grid g3"><div class="card kpi"><span class="l">مسجلين</span><span class="v num">'+R.length+'</span></div><div class="card kpi"><span class="l">دفعوا</span><span class="v num">'+R.filter(function(x){return x.paid}).length+'</span></div><div class="card kpi"><span class="l">حضروا</span><span class="v num">'+R.filter(function(x){return x.attended}).length+'</span></div></div>'+
  '<div class="card scroll sec"><table class="tbl"><thead><tr><th>الاسم</th><th>واتساب</th><th>دفع</th><th>حضر</th><th></th></tr></thead><tbody>'+(R.map(function(x){return '<tr><td>'+(x.contact_id?'<a href="#/contact/'+x.contact_id+'">'+esc(x.name)+'</a>':esc(x.name))+'</td><td class="num">'+esc(x.phone||'')+'</td><td><input type="checkbox" data-f="paid" data-id="'+x.id+'"'+(x.paid?' checked':'')+'></td><td><input type="checkbox" data-f="attended" data-id="'+x.id+'"'+(x.attended?' checked':'')+'></td><td>'+(x.phone?'<a class="btn sm wa" target="_blank" rel="noopener" href="'+wa(x.phone,'سلام '+x.name.split(' ')[0]+'، تذكير بورشة «'+w.name+'» '+ftime(w.starts_at)+(w.link?'\nالرابط: '+w.link:''))+'">تذكير</a>':'')+'</td></tr>'}).join('')||'<tr><td colspan="5" class="empty">لسه ما في مسجلين</td></tr>')+'</tbody></table></div>';
  $('#ws').onchange=function(){DB.update('workshops',w.id,{status:this.value}).then(function(){toast('اتحفظ ✓')},fail)};
  $$('[data-f]',m).forEach(function(c){c.onchange=function(){var p={};p[c.dataset.f]=c.checked;DB.update('registrations',c.dataset.id,p).then(function(){toast('اتحفظ ✓')},fail)}});
  $('#nr').onclick=function(){DB.list('contacts',{select:'id,name,phone,email',order:['name',true],limit:5000}).then(function(cs){modal('تسجيل في الورشة','<form class="form" id="rf"><label class="fld full">الاسم<input class="in" name="name" list="cl3" required><datalist id="cl3">'+cs.map(function(c){return '<option value="'+esc(c.name)+'">'}).join('')+'</datalist></label><label class="fld">واتساب<input class="in num" name="phone"></label><label class="fld" style="flex-direction:row;align-items:center;gap:8px;margin-top:22px"><input type="checkbox" name="paid"> دفع</label><div class="full"><button class="btn pri">حفظ</button></div></form>',function(mm,close){
    $('#rf',mm).onsubmit=function(ev){ev.preventDefault();var o=formData(this),c=cs.filter(function(y){return y.name==o.name})[0];o.phone=normPhone(o.phone)||(c&&c.phone)||null;
      (c?Promise.resolve(c):DB.insert('contacts',{name:o.name,phone:o.phone,source:'workshop',stage:'lead'})).then(function(c){return DB.insert('registrations',{workshop_id:w.id,contact_id:c.id,name:o.name,phone:o.phone,paid:!!o.paid})}).then(function(){close();route()},fail)}})})}})}

function pTasks(m){return Promise.all([DB.list('tasks',{order:['due',true],limit:500}),DB.list('contacts',{select:'id,name'})]).then(function(r){var cn={};r[1].forEach(function(c){cn[c.id]=c.name});var t=today();
  var open=r[0].filter(function(x){return !x.done}),done=r[0].filter(function(x){return x.done}).slice(-15).reverse();
  m.innerHTML=head('المهام','المتابعات والحاجات الما خلصت.','')+'<div class="card"><form id="tf" style="display:flex;gap:8px;flex-wrap:wrap"><input class="in" name="title" required placeholder="مهمة جديدة…" style="flex:2;min-width:200px"><input class="in" type="date" name="due" value="'+t+'" style="width:auto"><input class="in" name="owner" placeholder="المسؤول" style="width:140px"><button class="btn pri">إضافة</button></form></div>'+
  '<div class="card sec"><div class="list">'+(open.map(function(x){return '<div class="row"><input type="checkbox" data-id="'+x.id+'"><div class="grow"><div class="t">'+esc(x.title)+'</div><div class="sub">'+(x.contact_id?'<a href="#/contact/'+x.contact_id+'">'+esc(cn[x.contact_id]||'')+'</a> · ':'')+(x.owner?esc(x.owner)+' · ':'')+'</div></div><span class="chip '+(x.due&&x.due<t?'r':x.due==t?'a':'')+'">'+(x.due?fdate(x.due):'بدون تاريخ')+'</span></div>'}).join('')||'<div class="empty">كل المهام خلصت 👏</div>')+'</div></div>'+
  (done.length?'<div class="card sec"><h3 class="muted">خلصت مؤخراً</h3><div class="list">'+done.map(function(x){return '<div class="row dim"><span>✓</span><div class="grow" style="text-decoration:line-through">'+esc(x.title)+'</div></div>'}).join('')+'</div></div>':'');
  $('#tf').onsubmit=function(ev){ev.preventDefault();DB.insert('tasks',formData(this)).then(route,fail)};
  $$('[data-id]',m).forEach(function(c){c.onchange=function(){DB.update('tasks',c.dataset.id,{done:true,done_at:new Date().toISOString()}).then(route,fail)}})})}

function pReports(m){var qs=new URLSearchParams(location.hash.split('?')[1]||''),mo=qs.get('m')||today().slice(0,7);
  return Promise.all([DB.list('payments',{limit:5000}),DB.list('orders',{limit:5000}),DB.list('contacts',{select:'id,segment,source,stage,created_at',limit:10000}),DB.list('deals',{limit:5000}),DB.list('products',{})]).then(function(r){
  var P=r[0].filter(function(p){return p.status=='confirmed'&&p.paid_on.slice(0,7)==mo}),O=r[1].filter(function(o){return kday(o.created_at).slice(0,7)==mo}),Cm=r[2].filter(function(c){return kday(c.created_at).slice(0,7)==mo});
  var pn={};r[4].forEach(function(p){pn[p.id]=p.name});var om={};r[1].forEach(function(o){om[o.id]=o});var cm={};r[2].forEach(function(c){cm[c.id]=c});
  function group(a,key,val){var g={};a.forEach(function(x){var k=key(x)||'غير محدد';g[k]=(g[k]||0)+val(x)});return Object.keys(g).map(function(k){return[k,g[k]]}).sort(function(a,b){return b[1]-a[1]})}
  function hb(rows,f){var mx=Math.max.apply(null,rows.map(function(x){return x[1]}).concat([1]));return rows.length?rows.map(function(x){return '<div class="hbar"><span class="n">'+esc(x[0])+'</span><span class="b"><i style="width:'+(x[1]/mx*100)+'%"></i></span><span class="v num">'+(f?f(x[1]):x[1])+'</span></div>'}).join(''):'<div class="empty">ما في بيانات للشهر ده</div>'}
  var cash=P.reduce(function(s,p){return s+Number(p.amount_usd)},0),paidO=O.filter(function(o){return ['confirmed','delivered'].indexOf(o.status)>-1}).length;
  var months=[];for(var i=0;i<12;i++){var x=new Date();x.setUTCDate(1);x.setUTCMonth(x.getUTCMonth()-i);months.push(x.toISOString().slice(0,7))}
  m.innerHTML=head('التقارير','تقرير الشهر من البيانات الحقيقية. الكاش = الدفعات المؤكدة بس.','<select class="in" id="mo" style="width:auto">'+months.map(function(x){return '<option'+(x==mo?' selected':'')+'>'+x+'</option>'}).join('')+'</select><button class="btn" id="csv">تنزيل CSV</button>')+
  '<div class="grid g4"><div class="card kpi"><span class="l">الكاش</span><span class="v num">'+money(cash)+'</span><span class="s">'+P.length+' دفعة</span></div><div class="card kpi"><span class="l">ليدز جديدة</span><span class="v num">'+Cm.length+'</span></div><div class="card kpi"><span class="l">طلبات</span><span class="v num">'+O.length+'</span><span class="s">'+paidO+' اتدفعت</span></div><div class="card kpi"><span class="l">تحويل الطلبات</span><span class="v num">'+(O.length?Math.round(paidO/O.length*100):0)+'%</span></div></div>'+
  '<div class="grid g2 sec"><div class="card"><h2>الكاش حسب المنتج</h2>'+hb(group(P,function(p){var o=om[p.order_id];return o?(pn[o.product_id]||o.product_name):(p.notes||'دفعات خدمات')},function(p){return +p.amount_usd}),money)+'</div>'+
  '<div class="card"><h2>الكاش حسب الشريحة</h2>'+hb(group(P,function(p){var c=cm[p.contact_id];return c&&L.seg[c.segment]},function(p){return +p.amount_usd}),money)+'</div>'+
  '<div class="card"><h2>الليدز حسب المصدر</h2>'+hb(group(Cm,function(c){return L.src[c.source]||c.source},function(){return 1}))+'</div>'+
  '<div class="card"><h2>الصفقات حسب المرحلة (الكل)</h2>'+hb(group(r[3],function(x){return L.dstage[x.stage]},function(x){return Number(x.value_usd||0)}),money)+'</div></div>'+
  (DB.mode=='live'&&!P.length&&!O.length?'<p class="demo sec">ما في دفعات أو طلبات مسجلة للشهر ده في النظام. لو في قروش وصلت، سجّلها من المدفوعات عشان التقرير يكون صاح.</p>':'');
  $('#mo').onchange=function(){location.hash='#/reports?m='+this.value};
  $('#csv').onclick=function(){var rows=[['date','client','amount','currency','usd','method','confirmed_by']].concat(P.map(function(p){return[p.paid_on,(cm[p.contact_id]||{}).id||'',p.amount,p.currency,p.amount_usd,p.method||'',p.confirmed_by||'']}));
    var b=new Blob(['﻿'+rows.map(function(r){return r.map(function(v){return '"'+String(v).replace(/"/g,'""')+'"'}).join(',')}).join('\n')],{type:'text/csv'});var a=d.createElement('a');a.href=URL.createObjectURL(b);a.download='mindup-payments-'+mo+'.csv';a.click()}})}

/* team invite: ready email (dashboard link + first-time steps), one press on Send */
function invite(em){var url=location.href.split('#')[0].split('?')[0];var x={to:em,su:'دعوة لداشبورد Mind Up',body:'سلام،\n\nاتضفت في داشبورد Mind Up (العملاء، الطلبات، الورش، المدفوعات).\n\nأول مرة بس:\n1. افتح الرابط ده: '+url+'\n2. اكتب إيميلك ده ('+em+') واختار كلمة سر جديدة.\n3. اضغط «أول مرة؟ اعمل كلمة سر».\n4. لو جاتك رسالة تأكيد في الإيميل، اضغط الرابط الفيها، وبعدها ارجع للرابط فوق وادخل بالإيميل وكلمة السر.\n\nبعد كده كل مرة: افتح الرابط وادخل بالإيميل وكلمة السر.\n\nMind Up'};
  modal('ابعت الدعوة','<p style="margin-bottom:10px">الدعوة جاهزة لـ <b class="num">'+esc(em)+'</b>. اضغط الزرار، وبعدها Send.</p><textarea class="in" rows="9" readonly style="font-size:13px">'+esc(x.body)+'</textarea><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">'+
    (MOB?'<a class="btn pri" href="'+mailtoUrl(x)+'">افتح الإيميل جاهز ✉️</a>':'<a class="btn pri" target="_blank" rel="noopener" href="'+gmailUrl(x)+'">افتح Gmail جاهز ↗</a><a class="btn" href="'+mailtoUrl(x)+'">تطبيق الإيميل</a>')+'</div>')}
document.addEventListener('click',function(e){var t=e.target&&e.target.id;
  if(t=='mdc'){MAILD_CODE(MAILD().token).then(function(c){(navigator.clipboard?navigator.clipboard.writeText(c):Promise.reject()).then(function(){toast('الكود اتنسخ ✓')},function(){modal('الكود',' <textarea class="in" rows="14" dir="ltr">'+esc(c)+'</textarea>')})},function(){toast('ما قدرنا نجيب الكود، جرّب تاني',true)})}
  if(t=='mdm'){var z0=MAILD();if(!z0.url||!z0.token)return;var lk=location.href.split('#')[0]+'#/maild/'+btoa(JSON.stringify({url:z0.url,token:z0.token})).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    (navigator.clipboard?navigator.clipboard.writeText(lk):Promise.reject()).then(function(){toast('الرابط اتنسخ ✓ افتحو في الموبايل')},function(){modal('رابط التفعيل','<textarea class="in" rows="4" dir="ltr" readonly>'+esc(lk)+'</textarea>')})}
  if(t=='mdx'){var z=MAILD();delete z.url;try{localStorage.setItem('mu_maild',JSON.stringify(z))}catch(x){}route()}
  if(t=='mds'){var u=($('#mdu').value||'').trim(),o=$('#mdo');if(!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec/.test(u)){o.textContent='الرابط لازم يبدأ بـ https://script.google.com/macros/s/ ويخلص بـ /exec';return}
    var z=MAILD();z.url=u;try{localStorage.setItem('mu_maild',JSON.stringify(z))}catch(x){}o.textContent='بنجرّب…';
    mSendDirect([{to:'mindupagency249@gmail.com',su:'تجربة الإرسال المباشر من الداشبورد',body:'شغال ✓'}]).then(function(j){var r0=(j.results||[])[0];if(r0&&!r0.sent)throw new Error(r0.why||'ما اتبعت');o.textContent='شغال ✓ اتبعت إيميل تجربة. الباقي للداشبورد النهارده: '+(j.left!=null?j.left:'—')+' (من الحد المشترك 80، والـ10 بتاعة العملاء محجوزة)';setTimeout(route,1500)},function(er){var y=MAILD();delete y.url;try{localStorage.setItem('mu_maild',JSON.stringify(y))}catch(x){}o.textContent='ما اشتغل: '+er.message+'. اتأكد إنك اخترت Anyone في Deploy، وإنك نسخت رابط /exec.'})}
  if(e.target&&e.target.id=='libS'){var v={lib:($('#libL').value||'').trim(),ws:($('#libW').value||'').trim()};try{localStorage.setItem('mu_lib',JSON.stringify(v))}catch(x){}e.target.textContent='اتحفظت ✓'}});
function pSettings(m){var live=DB.mode=='live';return (live?Promise.all([DB.list('sync_outbox',{in:['status',['pending','failed']],limit:200}),DB.list('app_members',{}),DB.list('products',{order:['kind',true]})]):Promise.all([[],[],DB.list('products',{})])).then(function(r){
  var LL=LIB(),MD=MAILD();if(!MD.token){MD.token=Array.from(crypto.getRandomValues(new Uint8Array(18))).map(function(b){return ('0'+b.toString(16)).slice(-2)}).join('');try{localStorage.setItem('mu_maild',JSON.stringify(MD))}catch(x){}}
  m.innerHTML=head('الإعدادات','')+'<div class="card sec"><h2>✉️ الإرسال المباشر (من غير ما يفتح Gmail)</h2>'+(MD.url?'<p><span class="chip g">شغال ✓</span> أي زرار «ابعت هسه» بيبعت من mindupagency249 طوالي.</p><p class="dim" style="font-size:12px;margin-top:6px">الإعداد ده محفوظ في الجهاز ده بس. عشان الكليك الواحد يشتغل في موبايلك كمان: <button class="btn sm" id="mdm" type="button">📱 انسخ رابط التفعيل لجهازك التاني</button> وافتحو هناك وإنت داخل الداشبورد. ما ترسلو لزول برّا الفريق.</p>':'<p class="dim" style="font-size:13px;margin:6px 0 10px">مرة وحدة بس، 3 دقايق، من حساب mindupagency249:</p><ol style="font-size:14px;line-height:1.9;padding-inline-start:20px"><li>اضغط «انسخ الكود» وافتح <a href="https://script.new" target="_blank" rel="noopener">script.new ↗</a> (لازم يكون فاتح بحساب mindupagency249).</li><li>امسح أي حاجة في الصفحة والصق الكود، واضغط 💾 حفظ.</li><li>فوق على اليمين: <b>Deploy ← New deployment</b> ← اختار <b>Web app</b> ← Who has access: <b>Anyone</b> ← Deploy ← Authorize ← اختار الحساب ← Advanced ← Go to… ← Allow.</li><li>انسخ الرابط اللي بيطلع (Web app URL) والصقو تحت، واضغط «احفظ وجرّب».</li></ol>')+'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn sm" id="mdc">📋 انسخ الكود</button></div><input class="in" id="mdu" dir="ltr" style="margin-top:10px" placeholder="https://script.google.com/macros/s/.../exec" value="'+esc(MD.url||'')+'"><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn sm pri" id="mds">احفظ وجرّب</button>'+(MD.url?'<button class="btn sm" id="mdx">وقّف الإرسال المباشر</button>':'')+'</div><p class="dim" id="mdo" style="font-size:12px;margin-top:6px">الرابط والمفتاح بيتحفظوا في الجهاز ده بس. التجربة بتبعت إيميل واحد لـ mindupagency249. الكود نفسو بيحرس: الحد المشترك 80 (والـ10 بتاعة العملاء محجوزة)، 15 للداشبورد قبل 2 الضهر، قائمة المنع، زول واحد مرة كل 48 ساعة، وشركة وحدة مرة في اليوم.</p></div>'+'<div class="card sec"><h2>🔒 روابط تسليم المنتجات (سرية)</h2><p class="dim" style="font-size:13px;margin:6px 0 12px">الروابط دي بتتحفظ في الجهاز ده بس، وما بتظهر في كود الموقع. بتدخل براها في إيميل «طلبك جاهز» بعد ما تأكد الدفع.</p><div class="form"><label>رابط مجلد الكتيبات<input class="in" id="libL" dir="ltr" value="'+esc(LL.lib||'')+'" placeholder="https://drive.google.com/drive/folders/..."></label><label>رابط الورش المسجّلة<input class="in" id="libW" dir="ltr" value="'+esc(LL.ws||'')+'" placeholder="https://drive.google.com/drive/folders/..."></label></div><button class="btn sm pri" id="libS" style="margin-top:10px">احفظ الروابط</button></div>'+'<div class="grid g2"><div class="card"><h2>الاتصال</h2><dl class="kv" style="margin-top:10px"><dt>قاعدة البيانات</dt><dd>'+(live?'<span class="chip g">متصلة ✓</span>':'<span class="chip a">وضع تجريبي</span>')+'</dd><dt>الشيت والدرايف</dt><dd>'+(C.mirrorEndpoint?'<span class="chip g">مربوط</span>':'<span class="chip a">لسه ما اتربط</span>')+'</dd>'+
   (live?'<dt>منتظر النسخ</dt><dd class="num">'+r[0].length+(r[0].length&&C.mirrorEndpoint?' <button class="btn sm" id="sync">انسخ هسي</button>':'')+'</dd>':'')+'</dl>'+
   '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><a class="btn sm" target="_blank" rel="noopener" href="'+esc(C.crmSheetUrl)+'">الـ CRM شيت ↗</a><a class="btn sm" target="_blank" rel="noopener" href="'+esc(C.ordersSheetUrl)+'">شيت الطلبات ↗</a><a class="btn sm" target="_blank" rel="noopener" href="'+esc(C.siteUrl)+'">الموقع ↗</a></div>'+
   (!live?'<button class="btn sm" id="reset" style="margin-top:14px">رجّع البيانات التجريبية للبداية</button>':'')+
   (live&&C.mirrorEndpoint?'<div style="margin-top:16px"><button class="btn sm blue" id="imp">استورد العملاء من الـ CRM شيت</button><p class="dim" id="impo" style="font-size:12px;margin-top:6px">بيقرأ تاب الليدز وتاب الشركات بس، وما بيغيّر أي حاجة في الشيت. تقدر تعيدو، والمكرر ما بيتكرر.</p></div>':'')+'</div>'+
   (live?'<div class="card"><h2>استيراد الـ CRM من الدرايف</h2><p class="dim" style="font-size:13px;margin:6px 0 12px">كل الليدز والشركات وطلبات التشخيص بكل أعمدة الشيت. تقدر تعيدو، المكرر ما بيتكرر.</p>'+
     '<div class="list"><div class="row"><div class="grow"><div class="t">1. كود الإعداد (أول مرة بس)</div><div class="sub">انسخو، الصقو في Supabase SQL Editor، ودوس Run</div></div><button class="btn sm" id="isq">انسخ الكود</button><a class="btn sm" target="_blank" rel="noopener" href="https://supabase.com/dashboard/project/'+esc((C.supabaseUrl.match(/https:\/\/([^.]+)\./)||[])[1]||'')+'/sql/new">افتح SQL ↗</a></div>'+
     '<div class="row"><div class="grow"><div class="t">2. ملف الـ CRM</div><div class="sub">اختار mindup-crm-data.json</div></div><label class="btn sm blue file" id="icb">اختار الملف<input type="file" id="icf" accept=".json,application/json"></label></div></div>'+
     '<p id="ico" style="font-size:13px;margin-top:10px"></p></div>':'')+
   '<div class="card"><h2>الفريق</h2><div class="list">'+(live?r[1].map(function(u){return '<div class="row"><div class="grow"><div class="t">'+esc(u.name||u.email)+'</div><div class="sub">'+esc(u.email)+'</div></div>'+(u.email!=(USER&&USER.email)?'<button class="btn sm" data-inv="'+esc(u.email)+'">ابعت دعوة ✉️</button> ':'')+'<span class="chip">'+esc(u.role)+'</span></div>'}).join('')+'<form id="addm" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><input class="in" name="email" type="email" required placeholder="إيميل العضو الجديد" style="flex:1 1 200px"><select class="in" name="role" style="flex:0 0 130px"><option value="manager">مدير</option><option value="sales">مبيعات</option><option value="finance">مالية</option><option value="viewer">مشاهدة بس</option><option value="owner">مالك</option></select><button class="btn sm pri">أضف</button></form><p class="dim" style="font-size:12px;margin-top:6px">بعد ما تضيفو بتطلع ليك دعوة جاهزة تبعتها ليهو (فيها الرابط والخطوات).</p>':'<p class="muted">المالكين: mindupagency249 و hemoking59. أي زول تاني ما بيقدر يدخل حتى لو عمل حساب.</p>')+'</div></div></div>'+
  '<div class="card sec"><h2>الكتالوج</h2><div class="scroll"><table class="tbl" style="margin-top:8px"><thead><tr><th>الكود</th><th>الاسم</th><th>النوع</th><th>السعر</th></tr></thead><tbody>'+r[2].map(function(p){return '<tr><td class="num">'+esc(p.id)+'</td><td>'+esc(p.name)+'</td><td class="dim">'+esc(p.kind)+'</td><td class="num">'+(p.price_usd?money(p.price_usd):'<span class="dim">بالواتساب</span>')+'</td></tr>'}).join('')+'</tbody></table></div><p class="dim" style="font-size:12px;margin-top:8px">أسعار الموقع بتتعدل من site/config.js. أسعار الخدمات ما بتظهر في الموقع (قرار 27 نوفمبر).</p></div>';
  var s=$('#sync');if(s)s.onclick=function(){busy(s,true);mirror().then(function(n){toast('اتنسخ '+n+' ✓');route()},function(e){busy(s,false);fail(e)})};
  var im=$('#imp');if(im)im.onclick=function(){importCRM(im,$('#impo'))};
  var iq=$('#isq');if(iq){var SQL='';fetch('import-setup.sql?v=6').then(function(r){return r.text()}).then(function(s){SQL=s});
    iq.onclick=function(){if(!SQL){toast('ثانية، الكود لسه بيتحمّل…');return}
      /* copy right inside the tap (phones refuse a copy that waits on a download), else show the code to copy by hand */
      var ta=d.createElement('textarea');ta.value=SQL;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;top:0;left:0;opacity:0;font-size:16px';d.body.appendChild(ta);ta.focus();ta.select();ta.setSelectionRange(0,SQL.length);
      var ok=false;try{ok=d.execCommand('copy')}catch(e){}ta.remove();
      if(ok){toast('الكود اتنسخ ✓ افتح SQL والصقو ودوس Run');return}
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(SQL).then(function(){toast('الكود اتنسخ ✓ افتح SQL والصقو ودوس Run')},show);else show();
      function show(){modal('كود الإعداد','<p style="margin-bottom:8px">اضغط جوه المربع، اختار «تحديد الكل» وبعدها «نسخ».</p><textarea class="in" id="sqlx" rows="10" readonly style="font-size:12px;direction:ltr">'+esc(SQL)+'</textarea>',function(mm){var x=$('#sqlx',mm);x.onfocus=function(){x.select()}})}}}
  var icf=$('#icf');if(icf)icf.onchange=function(){if(icf.files[0])importFile(icf.files[0],$('#ico'),$('#icb'))};
  $$('[data-inv]',m).forEach(function(b){b.onclick=function(){invite(b.dataset.inv)}});
  var am=$('#addm');if(am)am.onsubmit=function(ev){ev.preventDefault();var b=$('button',am);busy(b,true);
    var nem=am.email.value.trim().toLowerCase();DB.insert('app_members',{email:nem,role:am.role.value}).then(function(){toast('اتضاف ✓');route();setTimeout(function(){invite(nem)},60)},function(e){busy(b,false);toast(/duplicate|exists/i.test(e.message||'')?'الإيميل ده مضاف من قبل':/row-level|permission/i.test(e.message||'')?'الإضافة للمالكين بس':(e.message||'ما نجح'),true)})};
  var rs=$('#reset');if(rs)rs.onclick=function(){DB.reset();route()}})}

/* ───────── boot */
var SB=null;
try{var th=localStorage.getItem('mu_theme');if(th)d.documentElement.setAttribute('data-theme',th)}catch(e){}
function loginScreen(msg){var can=!!(C.supabaseUrl&&C.supabaseKey&&window.supabase);
  app.innerHTML='<div class="login"><div class="card reveal"><div class="brand"><div><b>MIND UP</b><small>GROWTH OS</small></div><img src="../site/assets/img/logo-white.png" alt=""></div><h1 style="text-align:center">نظـــام Mind Up</h1>'+
  (can?'<form id="lf" style="display:flex;flex-direction:column;gap:10px"><label class="fld">الإيميل<input class="in" name="email" type="email" required autocomplete="username"></label><label class="fld">كلمة السر<input class="in" name="pw" type="password" required minlength="8" autocomplete="current-password"></label><button class="btn pri">دخول</button><button type="button" class="btn" id="su">أول مرة؟ اعمل كلمة سر</button><a href="#" id="fp" class="dim" style="text-align:center;font-size:13px">نسيت كلمة السر</a></form>'
   :'<p class="muted" style="text-align:center">النظام جاهز، ولسه ما اتوصل بقاعدة البيانات. تقدر تتفرج عليهو هسي بالبيانات التجريبية.</p>')+
  '<p id="lm" class="dim" style="font-size:13px;text-align:center">'+(msg||'')+'</p><button class="btn" id="demo">'+(can?'تفرّج بالبيانات التجريبية':'افتح بالبيانات التجريبية')+'</button></div></div>';
  $('#demo').onclick=function(){try{sessionStorage.setItem('mu_demo','1')}catch(e){}DB=demoDB();shell()};
  if(!can)return;var f=$('#lf'),lm=$('#lm');
  f.onsubmit=function(ev){ev.preventDefault();var b=$('button',f);busy(b,true);SB.auth.signInWithPassword({email:f.email.value.trim(),password:f.pw.value}).then(function(r){busy(b,false);if(r.error){lm.textContent=r.error.message=='Invalid login credentials'?'الإيميل أو كلمة السر غلط، أو لسه ما عندك حساب.':/confirm/i.test(r.error.message)?'الحساب لسه ما اتأكد من الإيميل.':r.error.message;return}start(r.data.session)})};
  $('#su').onclick=function(){if(!f.reportValidity())return;var b=this;busy(b,true);SB.auth.signUp({email:f.email.value.trim(),password:f.pw.value,options:{emailRedirectTo:location.href.split('?')[0].split('#')[0]}}).then(function(r){busy(b,false);
    if(r.error){lm.textContent=/registered|exists/i.test(r.error.message)?'الإيميل ده عندو حساب. اضغط «دخول».':'ما نجح: '+r.error.message;return}
    if(r.data&&r.data.session){start(r.data.session);return}
    lm.textContent='الحساب اتعمل. لو جاك إيميل تأكيد افتحو واضغط الرابط، وبعدها اضغط «دخول».'})};
  $('#fp').onclick=function(e){e.preventDefault();if(!f.email.value)return lm.textContent='اكتب الإيميل أول.';SB.auth.resetPasswordForEmail(f.email.value.trim(),{redirectTo:location.href.split('#')[0]}).then(function(r){lm.textContent=r.error?r.error.message:'بعتنا ليك رابط تغيير كلمة السر.'})}}
function start(session){USER=session.user;DB=liveDB(SB);DB.rpc('dashboard_stats').then(function(s){if(s==null){SB.auth.signOut();loginScreen('الحساب ده ('+esc(USER.email||'')+') لسه ما اتضاف للداشبورد. كلّم أستاذ محمد يضيفك، وبعدها ادخل تاني بنفس الإيميل وكلمة السر.');return}DB.list('app_members',{select:'role,email'}).then(function(r){var me=(r||[]).filter(function(x){return String(x.email).toLowerCase()==String(USER.email).toLowerCase()})[0];if(me)USER.role=me.role}).catch(function(){});shell();kick()},function(e){loginScreen('مشكلة في الاتصال: '+esc(e.message||e))})}
function boot(){var demo=false;try{demo=sessionStorage.getItem('mu_demo')=='1'}catch(e){}
  if(C.supabaseUrl&&C.supabaseKey&&window.supabase){SB=window.supabase.createClient(C.supabaseUrl,C.supabaseKey,{auth:{persistSession:true,detectSessionInUrl:true}});
    SB.auth.onAuthStateChange(function(ev){if(ev=='PASSWORD_RECOVERY'){var p=prompt('اكتب كلمة السر الجديدة (8 حروف أو أكتر)');if(p&&p.length>=8)SB.auth.updateUser({password:p}).then(function(r){toast(r.error?r.error.message:'كلمة السر اتغيرت ✓',!!r.error)})}});
    try{sessionStorage.removeItem('mu_demo')}catch(e){}
    SB.auth.getSession().then(function(r){r.data.session?start(r.data.session):loginScreen()})}
  else if(demo){DB=demoDB();shell()}else loginScreen()}
window.MUApp={_db:function(){return DB}};
boot();
})();
