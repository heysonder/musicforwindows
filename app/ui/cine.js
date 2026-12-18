'use strict';
// The big view: click the cover in the play bar. Each style sets its own scene behind the same controls.
const Cine={
  timer:0,city:null,
  html(){const t=cur(),s=S.style,l=S.cineLyrics&&t!==NONE,art=`<img class="cart pa" decoding="sync" src="${esc(s==='pixel'?cover(t.al,42):sharp(t.al,1000))}" alt="">`;
    const scene=s==='pixel'?'<canvas id="city" width="240" height="135" aria-hidden="true"></canvas>':s==='marble'?`<div class="cstone" aria-hidden="true"></div><div class="cglow" aria-hidden="true"></div>${l?'':`<div class="cdavid">${david()}</div>`}`:`<div class="cwash" aria-hidden="true"><img src="${esc(sharp(t.al,80))}" alt=""><img src="${esc(sharp(t.al,80))}" alt=""></div>`;
    return `${scene}<div class="cbody${l?' two':''}"><div class="cmain">${art}<div class="cname"><button class="tt cut" data-act="malbum" data-v="${t.i}">${esc(t.title)}</button><p class="cut">${t===NONE||!Lib.on?esc(by(t)):`<button class="tt ar" data-act="martist" data-v="${t.i}">${esc(by(t))}</button>`}</p></div></div>${l?`<div class="clyr panel">${lyrics()}</div>`:''}</div>
      <div class="chud"><span id="cel" class="num"></span>${range('cseek',0,len(),'Position in song','seekbar')}<span class="num">${len()?time(len()):''}</span><div class="cbtn"><div>${ib('cinelyrics','lyrics','Lyrics',S.cineLyrics)}</div>${trio(playB())}<div>${like()}${ib('cine','close','Close')}</div></div></div>`},
  draw(){const c=$('#cine');c.hidden=!S.cine;if(!S.cine){c.shown='';c.innerHTML='';return}
    c.style.setProperty('--tint',tint(rgbOf(cur().al)));if(put(c,this.html())){if(S.cineLyrics)follow(true);tick()}},
  async toggle(on){if(on===!!S.cine)return;const go=()=>{S.cine=on;draw()};document.documentElement.classList.add('morph');
    const still=matchMedia('(prefers-reduced-motion:reduce)').matches;if(document.startViewTransition&&!still)await document.startViewTransition(go).finished.catch(()=>{});else go();
    document.documentElement.classList.remove('morph');call('window_action',{action:on?'fullscreen':'windowed'});this.wake()},
  wake(){const c=$('#cine');c.classList.remove('idle');clearTimeout(this.timer);if(S.cine)this.timer=setTimeout(()=>{if(S.cine&&S.playing&&!c.querySelector(':focus-visible'))c.classList.add('idle')},2800)},

  // a small city, one screen pixel per block; the buildings are the equalizer
  frame(t){if(!S.cine)return;const g=$('#cine .cglow'),n=Beat.nod;if(g)g.style.transform=`scale(${(1+n*.22).toFixed(3)})`;const cv=$('#city');if(!cv)return;
    const c=cv.getContext('2d'),W=240,H=135,[r,gr,b]=(rgbOf(cur().al)||[110,90,170]).map(v=>v),mx=Math.max(r,gr,b,60),sh=(k,w=0)=>`rgb(${[r,gr,b].map(v=>Math.min(255,Math.round(v/mx*255*k+w))).join()})`;
    if(!this.city){let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647;this.city={stars:Array.from({length:70},()=>[Math.floor(rnd()*W),Math.floor(rnd()*80),rnd()*6]),far:Array.from({length:30},(_,i)=>[i*8,24+Math.floor(rnd()*26)]),near:Array.from({length:20},(_,i)=>({x:i*12,h:16+Math.floor(rnd()*18),a:rnd()*6.3,f:3+rnd()*6,y:0,lit:Array.from({length:60},()=>rnd()>.42)}))}}
    const bands=[.1,.16,.24,.34,.46];bands.forEach((k,i)=>{c.fillStyle=sh(k);c.fillRect(0,i*27,W,27);c.fillStyle=sh(bands[Math.max(0,i-1)]);if(i)for(let x=0;x<W;x+=2)c.fillRect(x,i*27,1,1)});
    this.city.stars.forEach(([x,y,p])=>{const on=Math.sin(t/900+p);if(on>-.4){c.fillStyle=on>.75?'#fff':sh(.8,60);c.fillRect(x,y,1,1)}});
    const ox=196,oy=26;for(let y=-11;y<=11;y++)for(let x=-11;x<=11;x++)if(x*x+y*y<=118&&(x-5)**2+(y+4)**2>80){c.fillStyle=x+y<-7?'#fffbe6':'#ffe9a8';c.fillRect(ox+x,oy+y,1,1)}
    c.fillStyle=sh(.2);this.city.far.forEach(([x,h])=>c.fillRect(x,H-8-h,8,h));
    const l=S.playing?Beat.now:0;this.city.near.forEach((d,i)=>{const want=l*(40+26*Math.sin(t/1000*d.f+d.a));d.y+=(want-d.y)*(want>d.y?.4:.12);const h=Math.round(d.h+Math.max(0,d.y)),y=H-8-h;c.fillStyle=sh(.1);c.fillRect(d.x,y,11,h);c.fillStyle=sh(.62);c.fillRect(d.x,y,11,1);c.fillRect(d.x,y,1,h);
      for(let wy=y+3,k=0;wy<H-11;wy+=4,k++)for(let wx=0;wx<3;wx++)if(d.lit[(k*3+wx+i)%60]){c.fillStyle=k<2&&l>.5?'#fff3c4':'#ffcf6b';c.fillRect(d.x+2+wx*3,wy,1,2)}});
    c.fillStyle='#08080e';c.fillRect(0,H-8,W,8);c.fillStyle='#ffcf6b';const off=Math.floor(t/60)%16;for(let x=-off;x<W;x+=16)c.fillRect(x,H-4,8,1)}
};
document.addEventListener('mousemove',()=>{if(S.cine)Cine.wake()});
// leaving the app for any reason brings the pointer back
const showPointer=()=>{clearTimeout(Cine.timer);$('#cine').classList.remove('idle')};
addEventListener('blur',showPointer);document.addEventListener('visibilitychange',showPointer);
