const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;

// scroll progress bar
const bar=$('.bar');
const onScroll=()=>{
  const h=document.documentElement,max=h.scrollHeight-h.clientHeight;
  if(bar)bar.style.transform=`scaleX(${max>0?h.scrollTop/max:0})`;
  const tl=$('.tl');
  if(tl){const r=tl.getBoundingClientRect(),v=innerHeight*.65;tl.style.setProperty('--p',Math.max(0,Math.min(1,(v-r.top)/r.height)));}
  if(!reduce)$$('[data-par]').forEach(el=>{const r=el.getBoundingClientRect();el.style.transform=`translateY(${(r.top+r.height/2-innerHeight/2)*(+el.dataset.par)}px)`;});
};
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);onScroll();

// mobile menu
const mb=$('.menu'),nav=$('.top nav');
mb&&mb.addEventListener('click',()=>{const o=nav.classList.toggle('open');mb.setAttribute('aria-expanded',o);});
nav&&nav.addEventListener('click',e=>{if(e.target.closest('a'))nav.classList.remove('open'),mb.setAttribute('aria-expanded',false);});

// headline word-by-word entrance
$$('.split-words').forEach(h=>{let i=0;h.innerHTML=h.textContent.trim().split(/\s+/).map(w=>`<span class="w" style="--i:${i++}">${w}</span>`).join(' ');});

// reveal on scroll (+ stagger inside groups)
$$('[data-stagger]').forEach(g=>$$(':scope > .rv',g).forEach((c,i)=>c.style.setProperty('--d',i*.1+'s')));
const rio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');rio.unobserve(e.target);}}),{threshold:.15,rootMargin:'0px 0px -6% 0px'});
$$('.rv').forEach(el=>rio.observe(el));

// count-up numbers
const cio=new IntersectionObserver(es=>es.forEach(e=>{
  if(!e.isIntersecting)return;cio.unobserve(e.target);
  const el=e.target,end=+el.dataset.count,suf=el.dataset.suf||'',t0=performance.now(),d=1600;
  if(reduce){el.textContent=end+suf;return;}
  (function f(t){const p=Math.min(1,(t-t0)/d),k=1-Math.pow(1-p,3);el.textContent=Math.round(end*k)+suf;if(p<1)requestAnimationFrame(f);})(t0);
}),{threshold:.6});
$$('[data-count]').forEach(el=>cio.observe(el));

// opening clip: captions follow the cuts; falls back to a timed caption cycle if the clip is missing
const hero=$('#hero');
if(hero){
  const caps=$$('.stage figcaption span'),replay=$('.replay');
  const stage=$('.stage'),shots=$$('.show img',stage);
  const show=t=>{const cur=caps.filter(c=>t>=+c.dataset.t).pop();caps.forEach(c=>c.classList.toggle('on',c===cur));shots.forEach((m,i)=>m.classList.toggle('on',i===caps.indexOf(cur)));};
  let timer;
  const cycle=()=>{stage.classList.add('nov');let i=0;clearInterval(timer);show(0);replay.hidden=true;timer=setInterval(()=>{i++;if(i>=caps.length){clearInterval(timer);replay.hidden=false;return;}show(+caps[i].dataset.t);},2600);};
  hero.addEventListener('timeupdate',()=>show(hero.currentTime));
  hero.addEventListener('ended',()=>{replay.hidden=false;});
  hero.addEventListener('error',cycle);
  replay.addEventListener('click',()=>{replay.hidden=true;if(hero.error||hero.networkState===3){cycle();return;}hero.currentTime=0;hero.play().catch(cycle);});
  hero.play().catch(()=>{if(hero.error||hero.networkState===3)cycle();else replay.hidden=false;});
  setTimeout(()=>{if(hero.networkState===3||hero.error)cycle();},1200);
}

// reel cards: silent loop while on screen, tap opens the full reel with sound
const seen=new IntersectionObserver(es=>es.forEach(({target,isIntersecting})=>{
  let v=target.querySelector('video');
  if(isIntersecting&&!v){v=Object.assign(document.createElement('video'),{src:target.dataset.loop,muted:true,loop:true,playsInline:true});target.prepend(v);}
  if(v)isIntersecting?v.play().catch(()=>{}):v.pause();
}),{threshold:.4});
$$('.reel').forEach(r=>seen.observe(r));
const player=$('#player');
if(player){
  const full=$('video',player),fb=$('.fb',player),fbi=$('.fbi',fb),fbt=$('.fbt',fb);
  let tm;
  const stopFb=()=>{clearInterval(tm);fb.hidden=true;fbi.innerHTML='';};
  const playFb=r=>{
    full.pause();full.style.display='none';fb.hidden=false;
    fbi.innerHTML=r.dataset.ph.split(',').map(n=>`<img src="images/${n}.webp" alt="">`).join('');
    fbt.textContent=$('span',r).textContent;
    const im=$$('img',fbi);let i=0;im[0].classList.add('on');
    clearInterval(tm);tm=setInterval(()=>{im[i].classList.remove('on');i=(i+1)%im.length;im[i].classList.add('on');},2600);
  };
  document.addEventListener('click',e=>{
    const r=e.target.closest('.reel');if(!r)return;
    stopFb();full.style.display='';
    full.onerror=()=>playFb(r);
    full.src=r.dataset.src;player.showModal();
    full.play().catch(()=>{if(full.error)playFb(r);});
    setTimeout(()=>{if(full.error||full.networkState===3)playFb(r);},700);
  });
  const shut=()=>{full.pause();stopFb();player.close();};
  $('.close',player).addEventListener('click',shut);
  player.addEventListener('click',e=>{if(e.target===player)shut();});
  player.addEventListener('close',()=>{full.pause();stopFb();});
}

// photo lightbox
const lb=$('#lb');
if(lb){
  const im=$('img',lb);
  $$('.mas figure').forEach(f=>f.addEventListener('click',()=>{im.src=$('img',f).src;im.alt=$('img',f).alt;lb.showModal();}));
  $('.close',lb).addEventListener('click',()=>lb.close());
  lb.addEventListener('click',e=>{if(e.target===lb)lb.close();});
}

// tilt on photo cards
if(!reduce&&matchMedia('(hover:hover)').matches)$$('.reel,.pc').forEach(c=>{
  c.addEventListener('mousemove',e=>{const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transform=`perspective(700px) rotateY(${x*8}deg) rotateX(${-y*8}deg) translateY(-6px)`;});
  c.addEventListener('mouseleave',()=>c.style.transform='');
});

// enquiry -> WhatsApp
const form=$('#enquiry');
form&&form.addEventListener('submit',e=>{
  e.preventDefault();
  const f=new FormData(form),date=new Date(f.get('date')).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'});
  const text=`Hello Jhumo Nacho, I'm ${f.get('name')}. Wedding on ${date} in ${f.get('city')}. Looking for: ${f.get('what')}.`;
  window.open(`https://wa.me/918860803449?text=${encodeURIComponent(text)}`,'_blank','noopener');
});

// soft fade between pages
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href$=".html"]');
  if(!a||a.target||a.closest('.dock')||e.metaKey||e.ctrlKey||reduce)return;
  e.preventDefault();document.body.classList.add('leaving');setTimeout(()=>location.href=a.href,230);
});
addEventListener('pageshow',e=>{if(e.persisted)document.body.classList.remove('leaving');});

// bottom dock: mark current page
(()=>{const cur=location.pathname.split('/').pop()||'index.html';$$('.dock a').forEach(a=>a.classList.toggle('on',a.dataset.p===cur));})();

// hero video: sound toggle
(()=>{const v=$('#heroclip'),b=$('#snd');if(!v)return;
  b.addEventListener('click',()=>{v.muted=!v.muted;v.play().catch(()=>{});b.textContent=v.muted?'Sound on':'Sound off';});
  $$('.reel').forEach(r=>r.addEventListener('click',()=>{v.muted=true;v.pause();b.textContent='Sound on';}));
  $('#player')?.addEventListener('close',()=>v.play().catch(()=>{}));
})();
