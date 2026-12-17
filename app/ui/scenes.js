// Playlist covers, drawn on a 47x47 grid and shown at 4px per cell so they match the pixelated album art.
(()=>{
const N=47,cache={};
const pen=()=>{
  const cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d');
  const px=(x,y,c)=>{if(c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),1,1)}};
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  // each cell inside f(x,y) gets the color f returns
  const each=f=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++)px(x,y,f(x,y))};
  // color bands, with a checkered row where two meet
  const sky=(cs,h=N)=>{const s=h/cs.length;for(let y=0;y<h;y++)for(let x=0;x<N;x++){const i=Math.min(cs.length-1,Math.floor(y/s)),into=y-i*s;px(x,y,cs[into<1&&i&&(x+y)%2?i-1:into>=s-1&&i<cs.length-1&&(x+y)%2?i+1:i])}};
  // ball lit from the top left: [light, main, dark]
  const ball=(cx,cy,r,[a,b,c])=>each((x,y)=>{const dx=x-cx,dy=y-cy;if(dx*dx+dy*dy>r*r+r*.6)return;const l=(dx+dy)/r;return l<-.75?a:l>.62?c:b});
  const poly=(pts,c)=>each((x,y)=>{let k=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const[a,b]=pts[i],[d,e]=pts[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)k=!k}return k&&(typeof c==='function'?c(x,y):c)});
  const spark=(x,y,c,big)=>{px(x,y,c);if(big){px(x-1,y,c);px(x+1,y,c);px(x,y-1,c);px(x,y+1,c)}};
  return{cv,px,box,each,sky,ball,poly,spark}};
const D={
sun(p){p.sky(['#4f93d6','#6aaae3','#8cc2ec','#b4daf2'],36);
  const[cx,cy]=[31,13];for(let a=0;a<12;a++){const t=a*Math.PI/6,l=a%2?13:14;for(let r=11.5;r<=l;r++)p.px(cx+Math.cos(t)*r,cy+Math.sin(t)*r,'#ffe9a3')}
  p.ball(cx,cy,8.4,['#fff6cf','#ffd95e','#f5a742']);
  const cl=(x,y,s)=>{[[0,0,3],[4,-2,4],[9,0,3]].forEach(([a,b,r])=>p.each((i,j)=>{const dx=i-x-a*s,dy=j-y-b*s;return dx*dx+dy*dy<=r*r*s*s&&j<=y+2?(j>y?'#d3e6f4':'#fff'):null}))};cl(5,12,1);cl(33,27,.8);
  p.each((x,y)=>{const h=31+Math.round(3*Math.sin((x+6)/8));return y>=h?(y===h?'#8fd07a':'#62b15f'):null});
  p.each((x,y)=>{const h=38+Math.round(2.5*Math.sin((x-9)/6));return y>=h?(y===h?'#62b15f':(x*7+y*13)%23===0?'#5aa757':'#3f8a4e'):null});
  [[8,42],[14,44],[30,43],[39,41]].forEach(([x,y],i)=>{p.px(x,y,i%2?'#ffd95e':'#fff');p.px(x,y+1,'#2f6e3e')})},
moon(p){p.sky(['#171a3d','#20245085','#2c3169','#40407f','#5c4f8f'].map(c=>c.slice(0,7)),42);
  [[5,5,1],[12,12],[20,4],[40,6],[36,21],[4,22],[43,16,1],[27,24],[9,18],[24,10]].forEach(([x,y,b])=>p.spark(x,y,b?'#fff3c4':'#aeb2e6',b));
  p.each((x,y)=>{const a=(x-29)**2+(y-13)**2,b=(x-33)**2+(y-10)**2;if(a>74||b<=52)return;const l=x-29+y-13;return l<-8?'#fff6cf':l>5?'#d9a648':'#f7d774'});
  [[0,30,7],[6,25,6],[12,32,5],[17,22,7],[24,29,6],[30,26,5],[35,33,5],[40,27,7]].forEach(([x,y,w],i)=>{p.box(x,y,w,N-y,i%2?'#141632':'#1b1e42');p.box(x,y,1,N-y,'#2c3169');for(let b=y+2;b<40;b+=3)for(let a=x+2;a<x+w-1;a+=2)if((a*5+b*3+i)%4<2)p.px(a,b,(a+b)%5?'#f7d774':'#f59a4a')});
  p.box(0,41,N,6,'#0f1026');p.box(0,41,N,1,'#34376b');for(let x=1;x<N;x+=7)p.box(x,44,4,1,'#f7d774')},
fire(p){p.sky(['#1c1430','#2a1838','#40203c','#5a2a38'],37);
  [[6,7],[14,4],[38,6],[42,15],[4,18],[33,3]].forEach(([x,y])=>p.px(x,y,'#8d6f93'));
  p.box(0,36,N,11,'#2a1a26');p.each((x,y)=>{const d=((x-23)/19)**2+((y-39)/5)**2;return d<1?(d<.5?'#7a3b2c':'#50283000'.slice(0,7)):null});
  const f=(w,h,b,c)=>p.each((x,y)=>{const t=(b-y)/h;if(t<0||t>1)return;const s=w*Math.sqrt(Math.max(0,1-t))*(.72+.5*Math.sin(Math.min(1,t*1.5+.25)*Math.PI)),m=23+Math.sin(t*5)*2.2*t;return Math.abs(x-m)<=s?c:null});
  f(9,29,38,'#e0483a');f(7.4,23,38,'#f5803e');f(5.2,17,38,'#fbb84c');f(3,10,38,'#fff0b0');
  p.poly([[11,30],[14,22],[16,31],[15,36],[12,36]],'#e0483a');p.poly([[31,36],[31,29],[34,24],[35,31],[34,36]],'#e0483a');
  const log=(x1,y1,x2,y2)=>{for(let i=0;i<=24;i++){const x=x1+(x2-x1)*i/24,y=y1+(y2-y1)*i/24;p.px(x,y-1,'#a8683f');p.px(x,y,'#7d4a30');p.px(x,y+1,'#7d4a30');p.px(x,y+2,'#4d2c22')}};log(11,41,34,36);log(12,36,35,41);
  [[12,14],[32,12],[28,6],[17,9],[36,18]].forEach(([x,y],i)=>p.px(x,y,i%2?'#fbb84c':'#f5803e'))},
heartf(p){p.sky(['#5a2148','#742a55','#913561','#b0446d']);
  const heart=(cx,cy,s,c)=>p.each((x,y)=>{const a=(x-cx)/s,b=-(y-cy)/s,v=(a*a+b*b-1)**3-a*a*b*b*b;return v<=0?c(a,b):null});
  [[5,6,2.4],[42,6,2.4],[41,38,3.2],[6,37,2.6]].forEach(([x,y,s])=>heart(x,y,s,()=>'#d8648c'));
  heart(24,26,14,()=>'#4a1a3c');heart(23,24,14,(a,b)=>a-b>.95?'#c9315f':a-b>.6&&a>.2?'#e2477a':'#ff6a9c');
  p.each((x,y)=>((x-14)/3.2)**2+((y-16.500)/2.4)**2<=1?'#ffd0de':null);p.px(12,21,'#ffd0de');p.px(12,22,'#ffd0de')},
star(p){p.sky(['#241c4d','#33276a','#473584','#62479c']);
  [[6,8,1],[40,7],[42,20,1],[4,27],[10,40,1],[38,41],[20,4],[31,44],[3,16],[44,32]].forEach(([x,y,b])=>p.spark(x,y,b?'#fff3c4':'#b7a4e8',b));
  const pts=(cx,cy,R)=>Array.from({length:10},(_,i)=>{const r=i%2?R*.46:R,t=-Math.PI/2+i*Math.PI/5;return[cx+r*Math.cos(t),cy+r*Math.sin(t)]});
  p.poly(pts(24.5,26.5,18),'#1d1640');p.poly(pts(23,24.5,18),(x,y)=>{const t=(Math.atan2(y-24.5,x-23)+Math.PI/2+Math.PI*2)%(Math.PI*2)/(Math.PI/5);return['#ffd95e','#f3b53f','#f9c94e','#d98f35','#f3b53f','#d98f35','#ffd95e','#f3b53f','#fff0b0','#ffd95e'][Math.floor(t)%10]})},
cloud(p){p.sky(['#3a4a66','#4a5e7e','#5d7596','#7890ad'],41);
  for(let i=0;i<30;i++){const x=(i*17+5)%N,y=24+(i*11)%18;p.px(x,y,'#bcdcf5');p.px(x-1,y+1,'#8fbbe0');p.px(x-1,y+2,'#8fbbe0')}
  const blob=(cs,a,b,c,base)=>p.each((x,y)=>{if(y>base)return;let k=0;for(const[cx,cy,r]of cs){const dx=x-cx,dy=y-cy;if(dx*dx+dy*dy<=r*r)k=Math.max(k,dy<-r*.35?3:dy<r*.35?2:1)}return k&&(y>base-3?c:[0,c,b,a][k])});
  blob([[34,9,5],[40,10,5],[45,12,5]],'#a9b7cc','#93a3bb','#7c8da8',14);
  blob([[11,20,6],[19,14,8],[28,15,8],[36,20,6],[18,20,6],[24,20,6],[30,20,6]],'#ffffff','#e4ebf4','#b4c2d6',25);
  p.box(0,41,N,6,'#2c3a52');[[6,43,9],[24,44,12],[35,42,7]].forEach(([x,y,w])=>p.box(x,y,w,1,'#7890ad'))},
gym(p){p.sky(['#233154','#2b3c66','#344878'],33);for(let x=5;x<N;x+=12)p.box(x,0,1,33,'#1d2946');
  p.box(0,33,N,14,'#1a2238');p.box(0,33,N,1,'#4b629a');for(let x=2;x<N;x+=4)for(let y=36;y<N;y+=4)p.px(x+(y%8?2:0),y,'#2b3654');
  p.each((x,y)=>((x-23)/21)**2+((y-38)/2.6)**2<=1?'#111828':null);
  const plate=(x,y,w,h,a,b,c)=>{p.box(x,y+1,w,h-2,b);p.box(x+1,y,w-2,h,b);p.box(x+1,y,w-2,1,a);p.box(x,y+1,1,h-2,a);p.box(x+w-1,y+2,1,h-3,c);p.box(x+1,y+h-1,w-2,1,c)};
  p.box(3,24,41,4,'#b9bcc8');p.box(3,24,41,1,'#eef0f6');p.box(3,27,41,1,'#7d8090');for(let x=18;x<29;x+=2)p.box(x,25,1,2,'#7d8090');
  plate(5,17,4,18,'#8fb9f5','#4f82cf','#2f5596');plate(9,13,6,26,'#a9ccff','#669be6','#3a66ad');plate(32,13,6,26,'#a9ccff','#669be6','#3a66ad');plate(38,17,4,18,'#8fb9f5','#4f82cf','#2f5596')},
cup(p){p.box(0,0,N,N,'#6b4636');p.box(5,0,37,29,'#8a5d45');p.box(7,0,33,27,'#f3c98b');p.each((x,y)=>x>=7&&x<40&&y<27?(y<9?'#f7dba6':y<18?'#f3c98b':'#eab072'):null);p.box(23,0,1,27,'#8a5d45');p.box(7,12,33,1,'#8a5d45');
  p.box(0,35,N,12,'#4a2e26');p.box(0,35,N,1,'#93644b');for(let x=3;x<N;x+=11)p.box(x,40,6,1,'#3a231d');
  p.each((x,y)=>((x-22)/15)**2+((y-41)/2.6)**2<=1?(y<41?'#e6e9f1':'#b3b8c8'):null);
  p.each((x,y)=>{const d=(x-33)**2/1.1+(y-31)**2;return d<=30&&d>=11?'#dfe3ec':null});
  p.each((x,y)=>{if(y<23||y>40)return;const w=11-Math.max(0,y-35)*.9;const d=x-22;return Math.abs(d)<=w?(d<-w+3?'#fff':d>w-4?'#b3b8c8':'#eef0f6'):null});
  p.each((x,y)=>((x-22)/11)**2+((y-23)/2.4)**2<=1?'#fff':null);p.each((x,y)=>((x-22)/9.2)**2+((y-23)/1.5)**2<=1?'#5b3424':null);
  p.box(18,30,2,1,'#ff6a9c');p.box(21,30,2,1,'#ff6a9c');p.box(17,31,7,2,'#ff6a9c');p.box(18,33,5,1,'#ff6a9c');p.box(19,34,3,1,'#ff6a9c');p.px(20,35,'#ff6a9c');
  [16,22,28].forEach((x,i)=>{for(let y=6+i%2*3;y<19;y++)p.px(x+Math.sin(y/2.2+i)*1.6,y,'#fffaf0')})},
pad(p){p.sky(['#173a38','#1f4c47','#2a6058','#38776a']);for(let i=0;i<14;i++)p.box((i*19+3)%44,(i*13+2)%44,2,2,i%3?'#2f6b60':'#4f9382');
  const shape=(x,y,o)=>{const a=x-o-23,b=y-o;return(Math.abs(a)<=15&&b>=15&&b<=29)||((Math.abs(a)-13)**2/46+(b-26)**2/118<=1&&b>=15)};
  p.each((x,y)=>shape(x,y,2)?'#123230':null);p.each((x,y)=>{if(!shape(x,y,0))return;return!shape(x,y-1,0)||!shape(x-1,y,0)?'#fff':!shape(x,y+2,0)||!shape(x+2,y,0)?'#8f95aa':'#d5d9e6'});
  p.box(17,12,0,0,'#fff');p.box(8,13,9,2,'#8f95aa');p.box(30,13,9,2,'#8f95aa');
  p.box(11,18,3,9,'#343a4f');p.box(8,21,9,3,'#343a4f');p.box(11,18,3,1,'#565e7a');
  [[34,18,'#ffd95e'],[34,25,'#4fd6a2'],[30,21.5,'#62b1ff'],[38,21.5,'#ff6a9c']].forEach(([x,y,c])=>p.each((i,j)=>(i-x)**2+(j-y)**2<=2.6?c:null));
  p.box(20,20,3,1,'#6a708a');p.box(24,20,3,1,'#6a708a');p.box(22,24,3,2,'#ff6a9c')},
songs(p){p.sky(['#4d1c3c','#68264b','#85315a','#a4406a']);for(let y=10;y<40;y+=6)p.box(0,y,N,1,'#93396200'.slice(0,7));
  const note=(o,a,b,c)=>{p.poly([[15+o,9+o],[36+o,5+o],[36+o,12+o],[15+o,16+o]],b);p.box(15+o,10+o,3,25,b);p.box(33+o,7+o,3,25,b);
    [[12.5,35],[30.5,32]].forEach(([x,y])=>p.each((i,j)=>{const dx=i-x-o,dy=j-y-o,u=dx*.94-dy*.34,v=dx*.34+dy*.94;if((u/5.8)**2+(v/4.2)**2>1)return;return u+v<-3.6?a:u+v>3.4?c:b}))};
  note(2,'#3a1430','#3a1430','#3a1430');note(0,'#ffd0de','#ff6a9c','#c9315f');
  for(let x=15;x<36;x++)p.px(x,Math.round(9-(x-15)*4/21)+(x===15?1:0),'#ffd0de');p.box(15,17,1,14,'#ffb3c8');p.box(33,13,1,15,'#ffb3c8');
  [[6,6],[42,24],[5,24],[41,42],[24,42]].forEach(([x,y],i)=>p.spark(x,y,'#ffb3c8',i%2===0))}};
window.SCENE=n=>cache[n]||(cache[n]=(()=>{const p=pen();D[n](p);return p.cv.toDataURL()})());
// main color of a scene, for tinting the playlist page
const main={};window.SCENE_RGB=n=>main[n]||(main[n]=(()=>{const p=pen();D[n](p);const d=p.cv.getContext('2d').getImageData(0,0,N,N).data,b={};
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],l=d[i+2],mx=Math.max(r,g,l),w=mx-Math.min(r,g,l),k=[r,g,l].map(v=>Math.round(v/mx*3)).join();const e=b[k]||(b[k]=[0,0,0,0]);e[0]+=r*w;e[1]+=g*w;e[2]+=l*w;e[3]+=w}
  const e=Object.values(b).sort((a,c)=>c[3]-a[3])[0];return e.slice(0,3).map(v=>Math.round(v/e[3]))})());
window.SCENES=Object.keys(D);
})();
