/* Mind Up site analytics: pages, clicks, time on page, scroll depth, path → dashboard «الزوار» (Supabase rpc track).
   No cookies, no third parties. Off for team members (set by the dashboard), test runs (?test=1) and until the setup SQL is run. */
/* Referral links (founder 3 Dec): ?r=CODE on any page keeps the referrer's code for 30 days (first referrer wins).
   Pay page and diagnosis add «ref:CODE» to the order/lead source so the post-purchase task can credit the commission. */
(function(){try{var w=window,ls=w.localStorage,c=(new URLSearchParams(location.search).get('r')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,12),now=Date.now(),o=null,D=30*864e5;
  try{o=JSON.parse(ls.getItem('mu_ref')||'null')}catch(e){}
  if(o&&now-o.t>D){o=null;ls.removeItem('mu_ref')}
  if(c.length>=4&&!o){o={c:c,t:now};ls.setItem('mu_ref',JSON.stringify(o))}
  w.MUref=function(){try{var x=JSON.parse(ls.getItem('mu_ref')||'null');return x&&Date.now()-x.t<=D?x.c:''}catch(e){return ''}}}catch(e){window.MUref=function(){return ''}}})();
(function(){
  try{
    var U='https://owvqqozvqutlolcguxyd.supabase.co/rest/v1/rpc/track', K='sb_publishable_toavUqXyGEMZ41KVp9byHQ_M0u36g1p';
    var w=window,d=document,L=location,ls=w.localStorage,ss=w.sessionStorage;
    if(/[?&]test=1/.test(L.search)||ls.getItem('mu_staff')||ss.getItem('mu_trk_off')||/bot|crawl|spider|headless/i.test(navigator.userAgent))return;
    function id(){return Date.now().toString(36)+Math.random().toString(36).slice(2,10)}
    var vid=ls.getItem('mu_vid');if(!vid){vid=id();ls.setItem('mu_vid',vid)}
    var now=Date.now(),last=+ss.getItem('mu_sid_t')||0,sid=ss.getItem('mu_sid');
    if(!sid||now-last>30*60e3){sid=id();ss.setItem('mu_sid',sid)}ss.setItem('mu_sid_t',now);
    var q=new URLSearchParams(L.search),src=q.get('src')||q.get('utm_source')||q.get('s')||(q.get('r')?'ref-'+q.get('r').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,12):'');
    var ref='';try{ref=d.referrer&&new URL(d.referrer).host!=L.host?new URL(d.referrer).host:''}catch(e){}
    var dev=/iPad|Tablet/i.test(navigator.userAgent)?'tablet':/Mobi|Android|iPhone/i.test(navigator.userAgent)?'mobile':'desktop';
    var path=L.pathname.replace(/^\/mind-up/,'')||'/', Q=[], active=0, since=d.hidden?0:Date.now(), maxs=0, hb=0, dead=false;
    function add(e){if(dead)return;e.path=e.path||path;Q.push(e);if(Q.length>=20)send()}
    function send(keep){if(dead||!Q.length)return;var b=JSON.stringify({p:{vid:vid,sid:sid,ref:ref,src:src.slice(0,60),device:dev,e:Q.splice(0,30)}});
      try{fetch(U,{method:'POST',keepalive:!!keep,headers:{'Content-Type':'application/json',apikey:K},body:b}).then(function(r){if(r.status==404){dead=true;ss.setItem('mu_trk_off','1')}}).catch(function(){})}catch(e){}}
    function secs(){return Math.round((active+(since?Date.now()-since:0))/1000)}
    add({type:'view',title:(d.title||'').slice(0,120)});
    w.addEventListener('scroll',function(){var h=d.documentElement,s=Math.round((h.scrollTop+w.innerHeight)/Math.max(h.scrollHeight,1)*100);if(s>maxs)maxs=Math.min(100,s)},{passive:true});
    var taps=0;
    d.addEventListener('click',function(ev){var de=d.documentElement,dh=Math.max(de.scrollHeight,1),py=ev.pageY!=null?ev.pageY:(ev.clientY||0)+(w.scrollY||0),
        xy={x:Math.round((ev.clientX||0)/Math.max(w.innerWidth,1)*1000),y:Math.round(py),yf:Math.round(py/dh*1000)};
      var a=ev.target.closest&&ev.target.closest('a,button,[role=button],input[type=submit]');
      if(!a){if(ev.target.closest&&ev.target.closest('input,textarea,select,label,option'))return; /* typing in a form field is not a dead tap */
        if(taps++<25){var tx=((ev.target&&(ev.target.innerText||ev.target.alt||ev.target.tagName))||'').replace(/\s+/g,' ').trim().slice(0,40);add({type:'click',label:tx,meta:{k:'tap',x:xy.x,y:xy.y,yf:xy.yf}})}return}
      var h=a.getAttribute('href')||'',k=/wa\.me|whatsapp/.test(h)?'whatsapp':/^tel:/.test(h)?'call':/^mailto:/.test(h)?'email':/\/pay\//.test(h)?'pay':a.tagName=='BUTTON'||a.type=='submit'?'button':'link';
      add({type:'click',label:((a.innerText||a.value||a.getAttribute('aria-label')||'').replace(/\s+/g,' ').trim()||k).slice(0,80),meta:{k:k,to:h.slice(0,120),x:xy.x,y:xy.y,yf:xy.yf}})},true);
    /* a form that reaches the dashboard (intake_*) links this visitor to the lead */
    var F=w.fetch;if(F)w.fetch=function(u,o){try{var s=String(u&&u.url||u);if(/\/rpc\/intake_/.test(s)&&o&&o.body){var p=JSON.parse(o.body);p=p.p||p;
      add({type:'lead',label:s.split('/rpc/')[1].slice(0,40),meta:{name:String(p.name||'').slice(0,60),phone:String(p.phone||p.whatsapp||'').slice(0,20),email:String(p.email||'').slice(0,80)}});send()}}catch(e){}return F.apply(this,arguments)};
    var t=setInterval(function(){if(!d.hidden&&hb<20){hb++;add({type:'hb',dur:secs(),scroll:maxs})}send()},30000);
    function leave(){if(since){active+=Date.now()-since;since=0}add({type:'leave',dur:secs(),scroll:maxs});send(true)}
    d.addEventListener('visibilitychange',function(){if(d.hidden)leave();else since=Date.now()});
    w.addEventListener('pagehide',function(){if(!d.hidden)leave()});
    setTimeout(send,1500);setTimeout(function(){if(!d.hidden){add({type:'hb',dur:secs(),scroll:maxs});send()}},10000);
  }catch(e){}
})();
