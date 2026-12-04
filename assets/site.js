/* Saba Looalian · shared behaviour: menu, header state, reveal, chapter scroll-spy,
   reading progress, lightbox, and the play layer (seats, scenes, ticket stubs, Fix the line,
   curtain call, backstage). No dependencies. Respects prefers-reduced-motion.
   Play state lives in localStorage "sl-play" on the visitor's own device only. */
(function(){
  var doc=document.documentElement;
  doc.classList.add('js');
  var R=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $=function(s,c){return (c||document).querySelector(s)};
  var $$=function(s,c){return [].slice.call((c||document).querySelectorAll(s))};
  var ic=function(d){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>'};
  var esc=function(t){var d=document.createElement('div');d.textContent=t==null?'':String(t);return d.innerHTML};

  /* ================================================================ play state */
  var KEY='sl-play',S={};
  try{S=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){S={}}
  ['stubs','scenes','eggs','seen'].forEach(function(k){if(!S[k]||typeof S[k]!=='object')S[k]={}});
  function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
  var PD=$('#play-data'),DATA={cases:[]},BASE='';
  if(PD){try{DATA=JSON.parse(PD.textContent)||DATA}catch(e){}BASE=PD.getAttribute('data-base')||''}
  var EGGS=[
    {id:'lines',title:'Script doctor',hint:'Fix every line on the home page.'},
    {id:'backstage',title:'Backstage pass',hint:'There is a stage door. Try a key, or hold my photo.'},
    {id:'curtain',title:'Curtain call',hint:'Stay to the very end of a page and take a bow.'}
  ];
  var TOTAL=DATA.cases.length+EGGS.length;
  function owned(){return Object.keys(S.stubs).filter(function(k){return S.stubs[k]}).length+Object.keys(S.eggs).filter(function(k){return S.eggs[k]}).length}
  function role(){return S.role||'curious'}
  function playing(){return role()!=='recruiter'}

  /* narrator line (toast + polite live region) */
  var sayEl=$('.g-say'),sayT;
  function say(html,ms){
    if(!sayEl)return;
    sayEl.innerHTML=html;sayEl.classList.add('on');
    clearTimeout(sayT);sayT=setTimeout(function(){sayEl.classList.remove('on')},ms||3600);
  }

  /* ================================================================ roles + recruiter switch */
  var modeBtn=$('.mode-btn'),stubsBtn=$('.stubs-btn');
  function applyRole(){
    var r=role();
    doc.classList.remove('game','recruiter','lead','curious');
    if(r==='recruiter')doc.classList.add('recruiter');else doc.classList.add('game',r);
    if(modeBtn)modeBtn.setAttribute('aria-pressed',r==='recruiter');
    $$('.seat').forEach(function(b){b.setAttribute('aria-pressed',S.role===b.getAttribute('data-role'))});
    var seats=$('.seats'),seated=$('.seats .seated');
    if(seats&&seated){
      var picked=S.role==='lead'||S.role==='curious';
      seats.classList.toggle('done',picked);
      seated.hidden=!picked;
      if(picked)seated.innerHTML=(S.role==='lead'?'Your seat: the deep dive. Scenes and ticket stubs are on. The small surprises are off.':'Your seat: the whole play. Ticket stubs, small surprises, all of it.')+' <button type="button" class="change">Change seat</button>';
    }
    setRead();
    updateCount();
  }
  function setRole(r,announce){
    if(r!=='recruiter')S.prev=r;
    S.role=r;save();applyRole();
    if(!announce)return;
    if(r==='recruiter')say('Recruiter mode is on. No game, just the work. The switch is top right if you change your mind.');
    else if(r==='lead')say('Deep dive. Finish a project or a concept and its <b>ticket stub</b> is yours.');
    else say('The whole play. Collect <b>ticket stubs</b>, and keep an eye out for the stage door.');
  }
  if(modeBtn)modeBtn.addEventListener('click',function(){setRole(role()==='recruiter'?(S.prev||'curious'):'recruiter',true)});
  $$('.seat').forEach(function(b){b.addEventListener('click',function(){
    setRole(b.getAttribute('data-role'),true);
    if(b.getAttribute('data-role')==='recruiter'){var w=$('#work');if(w)w.scrollIntoView({behavior:R?'auto':'smooth'})}
    else{var c=$('.seats .change');if(c)c.focus()}
  })});
  document.addEventListener('click',function(e){
    var c=e.target.closest&&e.target.closest('.seats .change');
    if(c){delete S.role;save();applyRole();var f=$('.seat');if(f)f.focus()}
  });

  /* ================================================================ mobile menu */
  var hdr=$('.hdr'),mb=$('.menu-btn');
  if(hdr&&mb){
    var setMenu=function(on){hdr.classList.toggle('menu-open',on);mb.setAttribute('aria-expanded',on);mb.setAttribute('aria-label',on?'Close menu':'Open menu')};
    mb.addEventListener('click',function(){setMenu(!hdr.classList.contains('menu-open'))});
    $$('.menu a',hdr).forEach(function(a){a.addEventListener('click',function(){setMenu(false)})});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&hdr.classList.contains('menu-open')){setMenu(false);mb.focus()}});
  }

  /* ================================================================ reveal on scroll */
  var rv=$$('.rv');
  if(!R&&'IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});
    rv.forEach(function(e){io.observe(e)});
  } else rv.forEach(function(e){e.classList.add('in')});

  /* ================================================================ case: TL;DR / Full story */
  var seg=$('.tldr .seg'),readMode=null;
  function setRead(){
    if(!seg)return;
    var m=readMode||(role()==='recruiter'?'short':'full');
    doc.classList.toggle('short',m==='short');
    $$('button',seg).forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-read')===m)});
  }
  if(seg){
    $$('button',seg).forEach(function(b){b.addEventListener('click',function(){readMode=b.getAttribute('data-read');setRead();frame()})});
    var go=$('[data-read-go]');
    if(go)go.addEventListener('click',function(e){e.preventDefault();readMode='full';setRead();var f=$('.chapter');if(f){f.scrollIntoView({behavior:R?'auto':'smooth'})}frame()});
  }

  /* ================================================================ case: chapters, scenes, progress */
  var slug=document.body.getAttribute('data-slug');
  var bar=$('.read-prog b'),nav=$('.chap-nav'),more=$('.chap-more');
  var links=$$('.chap-nav a, .chap-more .pop a');
  var chaps=links.map(function(a){return document.getElementById(a.getAttribute('href').slice(1))});
  var allChaps=$$('.chapter');
  var article=$('.case-body'),cur=-1,ticking=false;
  var meter=$('.scene-meter b');
  if(slug){S.seen[slug]=1;save()}
  var got=slug?(S.scenes[slug]||[]):[];
  allChaps.forEach(function(c){if(got.indexOf(c.id)>-1)c.classList.add('got')});
  if(meter)meter.textContent=got.length;
  function reachScene(c){
    if(!slug||got.indexOf(c.id)>-1)return;
    got.push(c.id);S.scenes[slug]=got;save();
    c.classList.add('got');
    if(playing()&&!R){c.classList.add('got-now');setTimeout(function(){c.classList.remove('got-now')},800)}
    if(meter)meter.textContent=got.length;
  }
  function frame(){
    ticking=false;
    var y=scrollY;
    if(hdr)hdr.classList.toggle('scrolled',y>8);
    if(bar&&article){
      var r=article.getBoundingClientRect(),total=r.height-innerHeight*.6,p=total>0?Math.min(1,Math.max(0,-r.top/total)):0;
      bar.style.transform='scaleX('+p.toFixed(4)+')';
    }
    if(doc.classList.contains('short'))return;
    allChaps.forEach(function(c){if(c.getBoundingClientRect().top<innerHeight*.6)reachScene(c)});
    if(links.length){
      var k=-1;
      chaps.forEach(function(c,i){if(c&&c.getBoundingClientRect().top<innerHeight*.35)k=i});
      if(k!==cur){
        cur=k;
        links.forEach(function(a,i){a.classList.toggle('on',i===k);if(i===k)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
        var a=links[k],inMore=a&&more&&more.contains(a);
        if(more){var sm=$('summary',more),lb=$('.lbl',more);sm.classList.toggle('on',!!inMore);lb.textContent=inMore?a.textContent:'More'}
        if(a&&!inMore&&nav){var l=a.offsetLeft-nav.offsetLeft,target=l-(nav.clientWidth-a.offsetWidth)/2;nav.scrollTo({left:Math.max(0,target),behavior:R?'auto':'smooth'})}
      }
    }
  }
  addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(frame)}},{passive:true});
  addEventListener('resize',frame);
  if(more){
    $$('.pop a',more).forEach(function(a){a.addEventListener('click',function(){more.open=false})});
    document.addEventListener('click',function(e){if(more.open&&!more.contains(e.target))more.open=false});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&more.open){more.open=false;$('summary',more).focus()}});
  }

  /* ================================================================ ticket stubs */
  function caseBy(s){for(var i=0;i<DATA.cases.length;i++)if(DATA.cases[i].slug===s)return DATA.cases[i];return null}
  function stubHTML(c,tag){
    var t=tag||'div',href=t==='a'?' href="'+BASE+'work/'+esc(c.slug)+'/index.html"':'';
    return '<'+t+' class="stub"'+href+' style="--stub:'+esc(c.tile)+'"><span class="main"><small>'+esc(c.act)+'</small><strong>'+esc(c.title)+'</strong>'+
      (t==='a'?'<span>'+(c.project?'Project':'Concept')+'</span>':'')+'</span><span class="side">Admit one</span></'+t+'>';
  }
  function updateCount(){
    if(stubsBtn){var n=$('.n',stubsBtn);if(n)n.textContent=owned();stubsBtn.setAttribute('aria-label','Ticket stubs: '+owned()+' of '+TOTAL+' collected')}
    $$('.pcard[data-slug]').forEach(function(p){p.classList.toggle('is-seen',!!S.seen[p.getAttribute('data-slug')])});
    var pr=$('.sec-head .progress');
    if(pr){
      var seen=DATA.cases.filter(function(c){return S.seen[c.slug]}).length;
      pr.textContent=seen?('You’ve opened '+seen+' of '+DATA.cases.length+' · '+owned()+' of '+TOTAL+' ticket stubs'):'Finish a project or concept to earn its ticket stub';
    }
  }
  function award(kind,id,msg){
    var bag=kind==='egg'?S.eggs:S.stubs;
    if(bag[id])return false;
    bag[id]=1;save();updateCount();
    if(stubsBtn&&!R){stubsBtn.classList.remove('pop');void stubsBtn.offsetWidth;stubsBtn.classList.add('pop')}
    if(playing()&&msg)say(msg+' <b>'+owned()+' of '+TOTAL+'</b>',4200);
    return true;
  }
  /* end-of-act card: reaching it tears off the stub */
  var end=$('.endcard');
  if(end&&slug){
    var me=caseBy(slug),slot=$('.stub-slot',end),sc=$('.scenes',end);
    var fill=function(fresh){
      if(!me)return;
      slot.innerHTML=stubHTML(me);
      if(fresh&&!R)$('.stub',slot).classList.add('fresh');
      var n=(S.scenes[slug]||[]).length;
      sc.textContent='You saw '+n+' of '+me.scenes+' scenes. This stub is yours.';
    };
    if(S.stubs[slug])fill(false);
    else if('IntersectionObserver' in window){
      var eo=new IntersectionObserver(function(es){es.forEach(function(e){
        if(e.isIntersecting&&playing()){eo.disconnect();award('stub',slug,'Ticket stub: '+esc(me?me.title:slug)+'.');fill(true)}
      })},{threshold:.5});
      eo.observe(end);
    }
    var os=$('.open-stubs',end);if(os)os.addEventListener('click',function(){openDrawer(os)});
  }

  /* the drawer */
  var drawer=null,lastFocus=null;
  function buildDrawer(){
    drawer=document.createElement('div');
    drawer.className='drawer';drawer.id='stubs';
    drawer.innerHTML='<div class="panel" role="dialog" aria-modal="true" aria-labelledby="stubs-h">'+
      '<div class="hd"><div><p class="label mute">Your pocket</p><h2 class="headline-m" id="stubs-h">Ticket stubs</h2></div>'+
      '<button class="x" type="button" aria-label="Close">'+ic('M6 6l12 12M18 6L6 18')+'</button></div>'+
      '<p class="body-m mute sum"></p><div class="grid"></div>'+
      '<div class="foot-row"><p class="body-m mute">Saved in this browser only.</p><button class="reset" type="button">Start over</button></div></div>';
    document.body.appendChild(drawer);
    $('.x',drawer).addEventListener('click',closeDrawer);
    drawer.addEventListener('click',function(e){if(e.target===drawer)closeDrawer()});
    $('.reset',drawer).addEventListener('click',function(){S.stubs={};S.scenes={};S.eggs={};S.seen={};save();fillDrawer();updateCount();say('Fresh seats. The play starts again.')});
    drawer.addEventListener('keydown',function(e){
      if(e.key==='Escape')closeDrawer();
      else if(e.key==='Tab'){var f=$$('button, a[href]',drawer),a=f[0],b=f[f.length-1];
        if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus()}
        else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus()}}
    });
  }
  function fillDrawer(){
    var g=$('.grid',drawer),h='',rot=[-2,1.5,-1,2,-1.5,1];
    DATA.cases.forEach(function(c,i){
      if(S.stubs[c.slug])h+=stubHTML(c,'a').replace('style="','style="--r:'+rot[i%6]+'deg;');
      else h+='<div class="stub ghost"><span class="main"><small>'+esc(c.act)+'</small><strong>'+esc(c.title)+'</strong><span>Reach the end of it.</span></span><span class="side">Not yet</span></div>';
    });
    EGGS.forEach(function(e,i){
      if(S.eggs[e.id])h+='<div class="stub" style="--stub:#C6EF4E;--r:'+rot[(i+3)%6]+'deg"><span class="main"><small>Extra</small><strong>'+esc(e.title)+'</strong></span><span class="side">Admit one</span></div>';
      else h+='<div class="stub ghost"><span class="main"><small>Extra</small><strong>?</strong><span>'+esc(e.hint)+'</span></span><span class="side">Hidden</span></div>';
    });
    g.innerHTML=h;
    $('.sum',drawer).textContent=owned()+' of '+TOTAL+'. One stub for each project and concept you finish, and three extras hidden around the site.';
  }
  function openDrawer(from){
    if(!drawer)buildDrawer();
    fillDrawer();lastFocus=from||document.activeElement;
    drawer.classList.add('open');doc.classList.add('lb-lock');
    if(stubsBtn)stubsBtn.setAttribute('aria-expanded','true');
    setTimeout(function(){$('.x',drawer).focus()},30);
  }
  function closeDrawer(){
    drawer.classList.remove('open');doc.classList.remove('lb-lock');
    if(stubsBtn)stubsBtn.setAttribute('aria-expanded','false');
    if(lastFocus)lastFocus.focus();
  }
  if(stubsBtn)stubsBtn.addEventListener('click',function(){openDrawer(stubsBtn)});

  /* ================================================================ home: spotlight */
  var hero=$('.hero'),spot=$('.hero .spot');
  if(hero&&spot&&!R&&matchMedia('(hover:hover)').matches){
    hero.addEventListener('pointermove',function(e){
      if(!doc.classList.contains('curious'))return;
      var r=hero.getBoundingClientRect();
      spot.style.setProperty('--x',(e.clientX-r.left)+'px');spot.style.setProperty('--y',(e.clientY-r.top)+'px');
    });
  }

  /* ================================================================ home: Fix the line */
  var ftl=$('#ftl'),ftlData=[];
  try{var fd=$('#ftl-data');if(fd)ftlData=JSON.parse(fd.textContent)||[]}catch(e){}
  if(ftl&&ftlData.length){
    var at=0,done=0;
    var dots=function(){var h='';for(var i=0;i<ftlData.length;i++)h+='<i class="'+(i<at||(i===at&&done)?'on':'')+'"></i>';return h};
    var render=function(){
      ftl.classList.remove('end');
      var it=ftlData[at];
      ftl.style.setProperty('--tile',it.tile);
      ftl.innerHTML=
        '<div class="top"><p class="count">Line '+(at+1)+' of '+ftlData.length+'</p><div class="dots" aria-hidden="true">'+dots()+'</div></div>'+
        '<div class="left"><span class="ctx">'+esc(it.title)+' · '+esc(it.context)+'</span>'+
        '<p class="label mute">The line to fix</p><p class="bad"><q>'+esc(it.before)+'</q></p>'+
        '<label for="ftl-in">Your version (optional, it stays on your screen)</label>'+
        '<textarea id="ftl-in" rows="3" spellcheck="true"></textarea>'+
        '<div class="acts"><button type="button" class="btn btn-filled show">Show my version</button></div></div>'+
        '<div class="right"><div class="placeholder">My version shows up here, with the reason for it.</div>'+
        '<div class="reveal" hidden aria-live="polite"></div></div>';
      $('.show',ftl).addEventListener('click',reveal);
    };
    var reveal=function(){
      var it=ftlData[at],v=$('#ftl-in',ftl).value.trim(),rv=$('.reveal',ftl);
      done=1;
      $('.placeholder',ftl).remove();
      rv.innerHTML='<p class="k">What I wrote</p><p class="mine"><span>'+esc(it.after)+'</span></p>'+
        (it.why?'<p class="why body-m">'+esc(it.why)+'</p>':'')+
        (v?'<p class="yours"><b>Yours:</b> '+esc(v)+'</p>':'')+
        '<a class="tlink from" href="work/'+esc(it.slug)+'/index.html"><span>See it in '+esc(it.title)+', '+(it.project?'a project':'a concept')+'</span>'+ic('M5 12h14M13 6l6 6-6 6')+'</a>';
      rv.hidden=false;if(!R)rv.classList.add('in');
      $('.dots',ftl).innerHTML=dots();
      var acts=$('.acts',ftl),last=at===ftlData.length-1;
      acts.innerHTML='<button type="button" class="btn btn-filled nextline">'+(last?'Finish':'Next line')+' '+ic('M5 12h14M13 6l6 6-6 6')+'</button>';
      var nb=$('.nextline',acts);nb.focus();
      nb.addEventListener('click',function(){
        if(last){finish();return}
        at++;done=0;render();$('#ftl-in',ftl).focus();
      });
    };
    var finish=function(){
      ftl.classList.add('end');
      ftl.innerHTML='<div class="left"><p class="count">All '+ftlData.length+' lines</p>'+
        '<h3 class="headline-m">That’s the whole scene.</h3>'+
        '<p class="body-l mute">Every line comes from a design of mine, where it sits on a screen next to the rest of the flow. Open any project or concept to see them in place.</p>'+
        '<div class="acts"><button type="button" class="btn btn-outlined again">Play the lines again</button></div></div>';
      award('egg','lines','You fixed every line. Extra stub: <b>Script doctor</b>.');
      $('.again',ftl).addEventListener('click',function(){at=0;done=0;render();$('#ftl-in',ftl).focus()});
    };
    render();
  }

  /* ================================================================ curtain call (footer) */
  var curtain=$('.curtain');
  $$('.bow').forEach(function(b){b.addEventListener('click',function(){
    if(curtain&&!R&&doc.classList.contains('curious')){curtain.classList.remove('play');void curtain.offsetWidth;curtain.classList.add('play');setTimeout(function(){curtain.classList.remove('play')},2500)}
    if(!award('egg','curtain','Curtain call. Thank you for staying to the end. Extra stub: <b>Curtain call</b>.'))say('You already took a bow. Once is plenty.');
  })});

  /* ================================================================ backstage (press S, or hold the portrait) */
  var stage=null,stageLast=null;
  function openStage(){
    if(!playing())return;
    if(!stage){
      stage=document.createElement('div');stage.className='backstage';
      stage.innerHTML='<div class="card" role="dialog" aria-modal="true" aria-labelledby="bs-h">'+
        '<button class="x" type="button" aria-label="Close">'+ic('M6 6l12 12M18 6L6 18')+'</button>'+
        '<p class="label">Backstage</p><h2 class="headline-m" id="bs-h">You found the stage door.</h2>'+
        '<p class="body-l">Before I designed screens, I wrote and directed plays. These are three of them.</p>'+
        '<ul><li>752 <span>2022 · Tehran</span></li><li>Carrier <span>2022 · Tajrobe Festival</span></li><li>The Island <span>2016 · Lahijan, street theatre</span></li></ul>'+
        '<p class="body-m">The full list is on the <a href="'+BASE+'about.html">About page</a>.</p></div>';
      document.body.appendChild(stage);
      $('.x',stage).addEventListener('click',closeStage);
      stage.addEventListener('click',function(e){if(e.target===stage)closeStage()});
      stage.addEventListener('keydown',function(e){
        if(e.key==='Escape')closeStage();
        else if(e.key==='Tab'){var f=$$('button, a[href]',stage),a=f[0],b=f[f.length-1];
          if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus()}
          else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus()}}
      });
    }
    stageLast=document.activeElement;
    stage.classList.add('open');doc.classList.add('lb-lock');
    setTimeout(function(){$('.x',stage).focus()},30);
    award('egg','backstage','Extra stub: <b>Backstage pass</b>.');
  }
  function closeStage(){stage.classList.remove('open');doc.classList.remove('lb-lock');if(stageLast&&stageLast.focus)stageLast.focus()}
  document.addEventListener('keydown',function(e){
    if(e.key!=='s'&&e.key!=='S')return;
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    var t=e.target,tag=(t.tagName||'').toLowerCase();
    if(tag==='input'||tag==='textarea'||tag==='select'||t.isContentEditable)return;
    if($('.lb.open')||(drawer&&drawer.classList.contains('open')))return;
    openStage();
  });
  $$('.portrait img').forEach(function(img){
    var t=null;
    img.addEventListener('pointerdown',function(){t=setTimeout(openStage,700)});
    ['pointerup','pointerleave','pointercancel','pointermove'].forEach(function(ev){img.addEventListener(ev,function(e){if(ev==='pointermove'&&e.pointerType==='mouse')return;clearTimeout(t)})});
    img.addEventListener('contextmenu',function(e){if(playing())e.preventDefault()});
  });

  /* ================================================================ lightbox */
  var zooms=$$('.zoom');
  if(zooms.length){
    var lb=document.createElement('div');
    lb.className='lb';lb.setAttribute('role','dialog');lb.setAttribute('aria-modal','true');lb.setAttribute('aria-label','Enlarged image');
    lb.innerHTML='<span class="count label" aria-live="polite"></span><img alt=""><p></p>'+
      '<button class="x" type="button" aria-label="Close">'+ic('M6 6l12 12M18 6L6 18')+'</button>'+
      '<button class="pv" type="button" aria-label="Previous image">'+ic('M15 5l-7 7 7 7')+'</button>'+
      '<button class="nx" type="button" aria-label="Next image">'+ic('M9 5l7 7-7 7')+'</button>';
    document.body.appendChild(lb);
    var li=$('img',lb),lc=$('p',lb),cnt=$('.count',lb),idx=0,last=null;
    var show=function(i){
      idx=(i+zooms.length)%zooms.length;
      var z=zooms[idx],im=$('img',z);
      li.src=im.currentSrc||im.src;li.alt=im.alt;
      lc.textContent=z.getAttribute('data-cap')||'';
      cnt.textContent=zooms.length>1?(idx+1)+' / '+zooms.length:'';
    };
    var open=function(z){last=z;show(zooms.indexOf(z));lb.classList.add('open');doc.classList.add('lb-lock');$('.x',lb).focus()};
    var close=function(){lb.classList.remove('open');doc.classList.remove('lb-lock');if(last)last.focus()};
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
      else if(e.key==='Tab'){
        var f=$$('button:not([hidden])',lb),a=f[0],b=f[f.length-1];
        if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus()}
        else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus()}
      }
    });
  }

  applyRole();
  frame();
})();
