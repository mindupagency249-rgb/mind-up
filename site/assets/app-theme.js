/* Mind Up app shell for the diagnosis form and the tools: site header (real logo), aurora background, night/day toggle shared with the site. */
(function(){var d=document,h=d.documentElement,s=d.currentScript,base=s.src.replace(/app-theme\.js.*$/,''),site=base.replace(/assets\/$/,'');
  try{h.setAttribute('data-theme',localStorage.getItem('mu_theme')==='light'?'light':'dark')}catch(e){h.setAttribute('data-theme','dark')}
  function go(){var b=d.body;if(!b||d.querySelector('.mu-top'))return;
    var a=d.createElement('div');a.className='mu-amb';a.innerHTML='<i></i><i></i>';b.insertBefore(a,b.firstChild);
    var t=d.createElement('div');t.className='mu-top';
    t.innerHTML='<a class="l" href="'+site+'" aria-label="Mind Up"><img class="lg-d" src="'+base+'img/lockup-light-text.png" alt="Mind Up"><img class="lg-l" src="'+base+'img/lockup-dark-text.png" alt="Mind Up"></a><div class="r"><a href="'+site+'">الموقع</a><button type="button" aria-label="الوضع الليلي أو النهاري"></button></div>';
    b.insertBefore(t,a.nextSibling);
    var bt=t.querySelector('button'),moon='<svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',sun='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    function paint(){bt.innerHTML=h.getAttribute('data-theme')=='light'?moon:sun}paint();
    bt.addEventListener('click',function(){var l=h.getAttribute('data-theme')!='light';h.setAttribute('data-theme',l?'light':'dark');try{localStorage.setItem('mu_theme',l?'light':'dark')}catch(e){}paint()});
    var m=d.querySelector('meta[name=theme-color]');if(m)m.content='#060818';
    var ic=d.querySelector('link[rel=icon]');if(ic)ic.href=base+'img/icon.png'}
  if(d.readyState=='loading')d.addEventListener('DOMContentLoaded',go);else go()})();
