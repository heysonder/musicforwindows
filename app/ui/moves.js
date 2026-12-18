'use strict';
// Icons that act out what they do, frame by frame. Everything runs from the clock and draws onto whatever button is on
// screen right now, so the page can redraw halfway through and nothing starts over.
const Moves={
  list:new Map(),busy:false,was:null,quiet:matchMedia('(prefers-reduced-motion:reduce)'),
  run(name,sel,ms,frame){if(this.quiet.matches)return;this.list.set(name,{at:performance.now(),sel,ms,frame});if(!this.busy){this.busy=true;requestAnimationFrame(()=>this.tick())}},
  tick(){for(const[n,m]of this.list){const p=Math.min(1,(performance.now()-m.at)/m.ms);document.querySelectorAll(m.sel).forEach(e=>m.frame(e,p));if(p>=1)this.list.delete(n)}
    if(this.list.size)requestAnimationFrame(()=>this.tick());else this.busy=false},
  // play and pause: the triangle splits down the middle into two bars
  halves:{big:{play:[[[72,40],[152,84],[152,172],[72,216]],[[152,84],[232,128],[232,128],[152,172]]],pause:[[[56,48],[96,48],[96,208],[56,208]],[[160,48],[200,48],[200,208],[160,208]]]},
    small:{play:[[[2,1],[6.6,3.5],[6.6,8.5],[2,11]],[[6.6,3.5],[11.4,6],[11.4,6],[6.6,8.5]]],pause:[[[1,1],[4,1],[4,11],[1,11]],[[7,1],[10,1],[10,11],[7,11]]]}},
  between(size,k){const h=this.halves[size];return h.play.map((s,i)=>s.map(([x,y],j)=>[x+(h.pause[i][j][0]-x)*k,y+(h.pause[i][j][1]-y)*k]))},
  smooth(k){return this.between('big',k).map(s=>`<path d="M${s.map(q=>q.map(v=>v.toFixed(1)).join(' ')).join('L')}z" stroke="currentColor" stroke-width="16" stroke-linejoin="round"/>`).join('')},
  blocks(k){const polys=this.between('small',k),inside=(q,x,y)=>{let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const[a,b]=q[i],[d,e]=q[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c};
    const on=(x,y)=>polys.some(q=>inside(q,x+.5,y+.5));return drawPixels(Array.from({length:12},(_,y)=>Array.from({length:12},(_,x)=>!on(x,y)?'.':!on(x-1,y)&&y<7||!on(x,y-1)?'o':!on(x,y+1)?'x':'#').join('')))},
  toggle(){const to=S.playing?1:0;this.run('toggle','[data-act=toggle] svg',260,(e,p)=>{const g=1-(1-p)**3,k=to?g:1-g;if(S.style==='pixel')put(e,p>=1?PIXELS[to?'pause':'play'][1]:this.blocks([.15,.4,.65,.88][Math.min(3,Math.floor(p*4))]*(to?1:-1)+(to?0:1)));else put(e,p>=1?ICONS[to?'pause':'play']:this.smooth(k))})},
  // the heart fills from the bottom and pops
  heart(on,sel='[data-act=like] svg'){const full=VIEW.heartf,line=VIEW.heart,sparks=[[-1,-.9],[1,-.9],[-1.25,.1],[1.25,.1],[0,-1.3]];
    this.run('heart',sel,on?560:240,(e,p)=>{e.style.overflow='visible';if(p>=1){put(e,S.style==='pixel'?PIXELS[on?'heartf':'heart'][1]:ICONS[on?'heartf':'heart']);e.style.transform='';return}
      if(!on){e.style.transform=`scale(${(1-.22*Math.sin(p*Math.PI)).toFixed(3)})`;return}
      const fill=Math.min(1,p/.45),late=Math.max(0,(p-.4)/.6);
      if(S.style==='pixel'){const rows=Math.round(fill*9),art=line.map((r,y)=>y>=10-rows?full[y]:r).map(r=>[...r]);const d=late>0?Math.min(2,Math.floor(late*3)):-1;
        const bits=d<0||late>.9?'':sparks.map(([x,y])=>`<rect x="${Math.round(5.5+x*(5+d))}" y="${Math.round(5+y*(4.5+d))}" width="1" height="1" fill="${d%2?'#fff3c4':'currentColor'}"/>`).join('');put(e,drawPixels(art.map(r=>r.join('')))+bits);e.style.transform=late>0&&late<.45?'translateY(-2px)':'';return}
      const y=224-fill*200,pop=late>0?1+.34*Math.sin(Math.min(1,late*1.5)*Math.PI)*(1-late*.4):1;
      put(e,`${ICONS.heart}<svg y="${y.toFixed(0)}" width="256" height="256" viewBox="0 ${y.toFixed(0)} 256 256" style="width:256px;height:256px;overflow:hidden">${ICONS.heartf}</svg>${late>0?sparks.map(([x,y])=>`<circle cx="${(128+x*(96+late*70)).toFixed(0)}" cy="${(124+y*(92+late*60)).toFixed(0)}" r="${(13*(1-late)).toFixed(1)}"/>`).join(''):''}`);e.style.transform=`scale(${pop.toFixed(3)})`})},
  // the buttons above an album or playlist: play darts forward, shuffle's arrows cross over, plus spins, the heart beats
  btn(act){const sel=`.btn[data-act="${act}"] svg`,px=S.style==='pixel',step=v=>px?Math.round(v/2)*2:+v.toFixed(2),rest=(e,p)=>p>=1&&(e.style.transform='',true);
    if(act==='playall')this.run('btn',sel,420,(e,p)=>{if(rest(e,p))return;const k=p<.35?p/.35:1-(p-.35)/.65,back=Math.sin(Math.min(1,p*1.6)*Math.PI);e.style.transform=`translateX(${step(Math.sin(k*Math.PI/2)*6-back*1.5)}px)${px?'':` scale(${(1+.12*Math.sin(p*Math.PI)).toFixed(3)})`}`});
    else if(act==='shufall')this.run('btn',sel,520,(e,p)=>{if(rest(e,p))return;const c=Math.cos(p*Math.PI*2);e.style.transform=px?`scaleY(${Math.floor(p*4)%2?-1:1})`:`scaleY(${c.toFixed(3)}) rotate(${(Math.sin(p*Math.PI)*-8).toFixed(1)}deg)`});
    else if(act==='favbring')this.run('btn',sel,560,(e,p)=>{if(rest(e,p))return;const b=Math.max(0,Math.sin(p*Math.PI*4))*(p<.5?.3:.16);e.style.transform=`scale(${px?(b>.1?1.25:1):(1+b).toFixed(3)})`});
    else this.run('btn',sel,460,(e,p)=>{if(rest(e,p))return;const g=1-(1-p)**3;e.style.transform=px?`scale(${Math.floor(p*4)%2?1:1.25})`:`rotate(${(g*180).toFixed(1)}deg) scale(${(1+.2*Math.sin(p*Math.PI)).toFixed(3)})`})},
  // sidebar and tab icons answer a click
  nav(what){const sel=`.nav[data-v="${what}"]>svg`,px=S.style==='pixel',done=(e,p)=>p>=1&&(e.style.transform='',true);
    if(what==='albums')this.run('nav',sel,620,(e,p)=>{if(px){put(e,p>=1?PIXELS.albums[1]:RECORD[Math.floor(p*8)%4]);return}if(!done(e,p))e.style.transform=`rotate(${((1-(1-p)**3)*360).toFixed(1)}deg)`});
    if(what==='settings')this.run('nav',sel,520,(e,p)=>{if(px){put(e,p>=1||Math.floor(p*6)%2===0?PIXELS.gear[1]:GEAR_TURNED);return}if(!done(e,p))e.style.transform=`rotate(${((1-(1-p)**3)*120).toFixed(1)}deg)`});
    if(what==='songs')this.run('nav',sel,480,(e,p)=>{if(done(e,p))return;const h=Math.abs(Math.sin(p*Math.PI*2))*(p<.5?5:2.5);e.style.transform=`translateY(${px?-Math.round(h/2)*2:-h.toFixed(1)}px) rotate(${px?0:(Math.sin(p*Math.PI*2)*9).toFixed(1)}deg)`});
    if(what==='favs')this.run('nav',sel,620,(e,p)=>{if(done(e,p))return;const b=Math.max(0,Math.sin(p*Math.PI*4))*(p<.5?.24:.14);e.style.transform=`scale(${px?(b>.1?1.17:1):(1+b).toFixed(3)})`})}
};
ICONS.play=Moves.smooth(0);ICONS.pause=Moves.smooth(1);
const VIEW={heart:pixelRows('heart'),heartf:pixelRows('heartf')};
// the record's shine walks around it
const RECORD=[0,1,2,3].map(n=>{const r=pixelRows('albums').map(x=>[...x]);const flat=r.map(q=>q.map(c=>c==='o'||c==='x'?'#':c));const turn=(x,y)=>{for(let i=0;i<n;i++)[x,y]=[11-y,x];return[x,y]};r.forEach((q,y)=>q.forEach((c,x)=>{if(c==='o'||c==='x'){const[a,b]=turn(x,y);flat[b][a]=c}}));return drawPixels(flat.map(q=>q.join('')))});
const GEAR_TURNED=drawPixels(['............','....o..#....','...o#####...','..o#######..','.o###..####.','..##....##..','..##....##..','.####..###x.','..#######x..','...#####x...','....#..x....','............']);
