/* Saba Looalian · shared behaviour: menu, header state, reveal, chapter scroll-spy,
   reading progress, lightbox. No dependencies. Respects prefers-reduced-motion. */
(function(){
  var doc=document.documentElement;
  doc.classList.add('js');
  var R=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $=function(s,c){return (c||document).querySelector(s)};
  var $$=function(s,c){return [].slice.call((c||document).querySelectorAll(s))};

  /* ---- mobile menu */
  var hdr=$('.hdr'),mb=$('.menu-btn');
  if(hdr&&mb){
    var setMenu=function(on){hdr.classList.toggle('menu-open',on);mb.setAttribute('aria-expanded',on);mb.setAttribute('aria-label',on?'Close menu':'Open menu')};
    mb.addEventListener('click',function(){setMenu(!hdr.classList.contains('menu-open'))});
    $$('.menu a',hdr).forEach(function(a){a.addEventListener('click',function(){setMenu(false)})});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&hdr.classList.contains('menu-open')){setMenu(false);mb.focus()}});
  }

  /* ---- reveal on scroll */
  var rv=$$('.rv');
  if(!R&&'IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});
    rv.forEach(function(e){io.observe(e)});
  } else rv.forEach(function(e){e.classList.add('in')});

  /* ---- header shadow, chapter scroll-spy, reading progress */
  var bar=$('.read-prog b'),links=$$('.chap-nav a'),nav=$('.chap-nav');
  var chaps=links.map(function(a){return document.getElementById(a.getAttribute('href').slice(1))});
  var article=$('.case-body'),cur=-1,ticking=false;
  function frame(){
    ticking=false;
    var y=scrollY;
    if(hdr)hdr.classList.toggle('scrolled',y>8);
    if(bar&&article){
      var r=article.getBoundingClientRect(),total=r.height-innerHeight*.6,p=total>0?Math.min(1,Math.max(0,-r.top/total)):0;
      bar.style.transform='scaleX('+p.toFixed(4)+')';
    }
    if(links.length){
      var k=-1;
      chaps.forEach(function(c,i){if(c&&c.getBoundingClientRect().top<innerHeight*.35)k=i});
      if(k!==cur){
        cur=k;
        links.forEach(function(a,i){a.classList.toggle('on',i===k);if(i===k)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
        if(k>-1&&nav){var a=links[k],l=a.offsetLeft-nav.offsetLeft,target=l-(nav.clientWidth-a.offsetWidth)/2;nav.scrollTo({left:Math.max(0,target),behavior:R?'auto':'smooth'})}
      }
    }
  }
  addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(frame)}},{passive:true});
  addEventListener('resize',frame);
  frame();

  /* ---- lightbox */
  var zooms=$$('.zoom');
  if(zooms.length){
    var lb=document.createElement('div');
    lb.className='lb';lb.setAttribute('role','dialog');lb.setAttribute('aria-modal','true');lb.setAttribute('aria-label','Enlarged image');
    var ic=function(d){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>'};
    lb.innerHTML='<span class="count label" aria-live="polite"></span><img alt=""><p></p>'+
      '<button class="x" type="button" aria-label="Close">'+ic('M6 6l12 12M18 6L6 18')+'</button>'+
      '<button class="pv" type="button" aria-label="Previous image">'+ic('M15 5l-7 7 7 7')+'</button>'+
      '<button class="nx" type="button" aria-label="Next image">'+ic('M9 5l7 7-7 7')+'</button>';
    document.body.appendChild(lb);
    var li=$('img',lb),lc=$('p',lb),cnt=$('.count',lb),idx=0,last=null;
    function show(i){
      idx=(i+zooms.length)%zooms.length;
      var z=zooms[idx],im=$('img',z);
      li.src=im.currentSrc||im.src;li.alt=im.alt;
      lc.textContent=z.getAttribute('data-cap')||'';
      cnt.textContent=zooms.length>1?(idx+1)+' / '+zooms.length:'';
    }
    function open(z){last=z;show(zooms.indexOf(z));lb.classList.add('open');doc.classList.add('lb-lock');$('.x',lb).focus()}
    function close(){lb.classList.remove('open');doc.classList.remove('lb-lock');if(last)last.focus()}
    var multi=zooms.length>1;$('.pv',lb).hidden=!multi;$('.nx',lb).hidden=!multi;
    zooms.forEach(function(z){z.addEventListener('click',function(){open(z)})});
    $('.x',lb).addEventListener('click',close);
    $('.pv',lb).addEventListener('click',function(e){e.stopPropagation();show(idx-1)});
    $('.nx',lb).addEventListener('click',function(e){e.stopPropagation();show(idx+1)});
    lb.addEventListener('click',function(e){if(e.target===lb)close()});
    document.addEventListener('keydown',function(e){
      if(!lb.classList.contains('open'))return;
      if(e.key==='Escape')close();
      else if(e.key==='ArrowRight'&&multi)show(idx+1);
      else if(e.key==='ArrowLeft'&&multi)show(idx-1);
      else if(e.key==='Tab'){ // keep focus inside the dialog
        var f=$$('button:not([hidden])',lb),a=f[0],b=f[f.length-1];
        if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus()}
        else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus()}
      }
    });
  }
})();
