'use strict';
const $=s=>document.querySelector(s), esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const TRACKS=[],ALBUMS=[];
const by=t=>t.artist||t.al.artist;
// playlists in the library you're using
const LISTS=[];
const ACC={Pink:['#d4246b','#ff6a9c'],Blue:['#0a64c8','#62b1ff'],Violet:['#6a45d8','#b39bff'],Green:['#0b7a55','#4fd6a2']};
const S={setup:0,autoplay:true,fade:false,match:true,tray:true,tabS:'look',cine:false,cineLyrics:false,sync:false,words:false,favBoth:false,plMode:'apple',icons:{},n:120,signed:false,auth:'',authMsg:'',style:'clean',pxArt:true,rpc:false,dir:'sidebar',theme:'dark',acc:'Pink',view:{t:'albums'},back:[],q:'',open:null,queue:[],qi:0,pos:0,playing:false,panel:null,tab:'queue',lib:null,plist:null,adding:false,addq:'',mini:false,shuffle:false,repeat:false,vol:70,liked:new Set()};
const KEEP=['style','pxArt','rpc','dir','theme','acc','vol','shuffle','repeat','signed','setup','plMode','icons','sync','words','favBoth','autoplay','fade','match','cineLyrics','tray'];
const saved=Store.load();
KEEP.forEach(k=>{if(saved[k]!==undefined)S[k]=saved[k]});
if(!['sidebar','covers','compact'].includes(S.dir))S.dir='sidebar';
if(!['clean','pixel',...(MARBLE?['marble']:[])].includes(S.style))S.style='clean';
if(!ACC[S.acc])S.acc='Pink';
const save=()=>Store.save({...Store.load(),...Object.fromEntries(KEEP.map(k=>[k,S[k]])),...(Lib.on?Lib.saved():{})});

const CAP={min:'<path d="M2 12h20"/>',max:'<rect x="3" y="3" width="18" height="18" rx="2"/>',x:'<path d="M3 3l18 18M21 3L3 21"/>'};
// Next and previous are three arrows, one of them waiting at size zero, so skipping can pass them along like a conveyor
const arrowAt=(x,s)=>`translate(${(x+42*(1-s)).toFixed(1)} 128) scale(${Math.max(0,s).toFixed(3)})`,REST=[[36,0],[36,1],[132,1]];
const arrows=REST.map(a=>`<path class="arrow" transform="${arrowAt(...a)}" d="M0-50V50L80 0z" stroke="currentColor" stroke-width="16" stroke-linejoin="round"/>`).join('');
ICONS.next=arrows;ICONS.prev=`<g transform="translate(256 0) scale(-1 1)">${arrows}</g>`;
const px=n=>`<svg class="px" viewBox="0 0 ${PIXELS[n][0]} ${PIXELS[n][0]}" shape-rendering="crispEdges" aria-hidden="true">${PIXELS[n][1]}</svg>`;
// playlist icons; in Marble each playlist shows its statue instead
const pic=n=>S.style==='marble'?`<img class="st" src="${MARBLE}${n}.jpg" alt="">`:ic(n);
// page title; in Marble a statue stands in front of it
const statue=n=>`<img class="cut-${n}" src="${MARBLE}cut/${n}.webp" alt="">`;
const title=(t,sub,who)=>S.style==='marble'?`<div class="banner"><div><h1>${t}</h1><p>${sub}</p></div>${statue(who)}</div>`:`<h1>${t}</h1>`;
const ic=n=>S.style==='pixel'?px(n):ICONS[n]?`<svg viewBox="0 0 256 256" aria-hidden="true">${ICONS[n]}</svg>`:`<svg class="s" viewBox="0 0 24 24" aria-hidden="true">${CAP[n]}</svg>`;
const time=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
// z is how many pixels the Pixel style shows; everyone else gets a sharp picture to match
const cover=(a,z=20)=>artUrl(a.art,S.style==='pixel'&&S.pxArt?z:z>20?600:120);
const sharp=(a,z)=>artUrl(a.art,z);
const cur=()=>TRACKS[S.queue[S.qi]]||NONE;
const libAlbums=()=>Lib.albums.map(i=>ALBUMS[i]);
const favs=()=>[...S.liked].reverse();
const libSongs=()=>Lib.songs;
// not signed in, and not about to be
const out=()=>!Lib.on&&!Lib.boot;
const len=()=>cur().dur;
// Cover color, darkened until white text is readable on it.
const tint=([r,g,b]=[84,88,98])=>{const k=Math.min(1,78/(.3*r+.59*g+.11*b));return `rgb(${[r,g,b].map(v=>Math.round(v*k))})`};
const ib=(act,icon,label,on,v='')=>`<button class="ib" data-act="${act}" data-v="${v}" aria-label="${label}" title="${label}"${on==null?'':` aria-pressed="${!!on}"`}>${ic(icon)}</button>`;
const cap=()=>`${S.dir==='sidebar'||S.setup!=null?'':`<div class="gear">${ib('settings','gear','Settings')}</div>`}<div class="cap">${[['minimize','min','Minimize'],['maximize','max','Maximize'],['close','x','Close']].map(([v,i,n])=>`<button class="wb ${v}" data-act="win" data-v="${v}" aria-label="${n}" title="${n}"><i>${ic(i)}</i></button>`).join('')}</div>`;
const find=()=>`<label class="find">${ic('search')}<input id="q" type="search" placeholder="Search" aria-label="Search" value="${esc(S.q)}" autocomplete="off"></label>`;
const empty=(a,b,who='warrior')=>`<div class="empty">${S.style==='marble'?statue(who):''}<b>${a}</b>${b}</div>`;

/* rows: src says which list the song plays from */
// moving bars on the song that's playing; they rest while it's paused
const bars=()=>`<span class="eq${S.playing?' go':''}" role="img" aria-label="${S.playing?'Playing':'Paused'}"><i></i><i></i><i></i><i></i></span>`;
const row=(id,src,kind,n)=>{const t=TRACKS[id],on=id===S.queue[S.qi]&&src!=='queue';
  const hot=src[0]==='a'&&ALBUMS[src.slice(2)].hot?.has(id)?`<span class="hot" role="img" aria-label="Popular" title="Popular">${ic('star')}</span>`:'';
  const num=`<span class="n num">${hot}<span class="i">${on?bars():n}</span><span class="p">${ic(on&&S.playing?'pause':'play')}</span></span>`;
  const a=`class="row ${kind} ${on?'on':''}" data-act="song" data-v="${src}|${id}${src==='queue'?'|'+n:''}"`;
  if(kind==='art')return `<button ${a}><img src="${cover(t.al)}" alt=""><span><span class="ttl cut" style="display:block">${esc(t.title)}</span><span class="dim cut" style="display:block">${esc(by(t))}</span></span><span class="t num">${t.dur?time(t.dur):''}</span></button>`;
  if(kind==='wide')return `<button ${a}>${num}<span class="ttl cut">${esc(t.title)}</span><span class="dim cut">${esc(by(t))}</span><span class="dim cut al">${esc(t.al.title)}</span><span class="t num">${t.dur?time(t.dur):''}</span></button>`;
  return `<button ${a}>${num}<span class="ttl cut">${esc(t.title)}</span><span class="t num">${t.dur?time(t.dur):''}</span></button>`};
const idsOf=src=>{const [k,v]=src.split(':');return(k==='a'?ALBUMS[v].ids:k==='p'?LISTS[v].ids:k==='q'?hits().songs:k==='f'?favs():k==='r'?Lib.artists.get(v)?.songs:libSongs())||[]};
const hits=()=>{if(Lib.boot)return{busy:true,albums:[],songs:[]};return Lib.on?Lib.find(S.q):{albums:[],songs:[]}};
const acts=(src,more='')=>`<div class="acts"><button class="btn pri" data-act="playall" data-v="${src}">${ic('play')}Play</button><button class="btn" data-act="shufall" data-v="${src}">${ic('shuffle')}Shuffle</button>${more}</div>`;
const keepBtn=a=>!Lib.on||!a.catId?'':!Lib.albums.includes(a.ix)?`<button class="btn" data-act="keepalbum" data-v="${a.ix}">${ic('plus')}Add to library</button>`:Lib.local?`<button class="btn" data-act="dropalbum" data-v="${a.ix}">Remove from library</button>`:'';
// grey shapes where things are about to be
const ghost=(k,n)=>Array.from({length:n},(_,i)=>k==='alb'?`<div class="gh" style="--i:${i}"><i class="sq"></i><i class="ln"></i><i class="ln s"></i></div>`:`<div class="gh line${k==='art'?' art':''}" style="--i:${i}">${k==='art'?'<i class="sq"></i>':''}<i class="ln" style="width:${[34,22,41,28,37,25][i%6]}%"></i><i class="ln e"></i></div>`).join('');
const waiting=(h,label='Loading')=>`<div role="status" aria-label="${label}">${h}</div>`;
const loading=waiting(ghost('art',5));
// lyrics wait as verses, not as songs
const loadLyrics=waiting(`<div class="lyr">${[[62,78,55,70],[48,84,66,52],[74,58,80,44]].map((v,k)=>`<p>${v.map((w,i)=>`<span class="gh" style="--i:${k*4+i}"><i style="width:${w}%"></i></span>`).join('')}</p>`).join('')}</div>`,'Loading lyrics');
const loadRows=waiting(ghost('row',9)),loadGrid=waiting(`<div class="grid">${ghost('alb',10)}</div>`);
// songs of an album or playlist, fetched the first time you open it
const songs=(o,src,k)=>{if(o.ids)return rows(o.ids,src,k);if(o.err)return empty('Couldn\u2019t load this',"Check your internet, then open it again.");Lib.need(o);return k==='art'?loading:loadRows};
const credit=a=>[esc(a.artist),a.year].filter(Boolean).join(', ');
const album=a=>{const open=S.dir==='covers'&&S.open===a.ix;
  return `<button class="alb" data-act="album" data-v="${a.ix}"${S.dir==='covers'?` aria-expanded="${open}"`:''}><img src="${cover(a,42)}" alt=""><b class="cut">${esc(a.title)}</b><span class="dim cut">${esc(a.artist)}</span></button>`+(open?opened(a):'')};
const opened=a=>`<section class="open${S.match?'':' plain'}" style="--tint:${tint(rgbOf(a))}" aria-label="${esc(a.title)}"><header><div><h1>${esc(a.title)}</h1><p class="dim">${credit(a)}</p></div>${acts('a:'+a.ix,keepBtn(a))}</header><div class="list">${songs(a,'a:'+a.ix,'')}</div></section>`;
const grid=l=>`<div class="grid">${l.map(album).join('')}</div>`;
const rows=(ids,src,k)=>ids.map((id,i)=>row(id,src,k,i+1)).join('');

const sw=(act,on,name)=>`<button class="tog" role="switch" aria-checked="${on}" aria-label="${name}" data-act="${act}" data-v=""><i></i></button>`;
const clock=t=>time(t).padStart(5,'0');
const discord=()=>{const t=cur();return `<div class="rcard"><div class="rh">Listening to Apple Music<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></div>
  <div class="rb"><div class="ra"><img src="${esc(sharp(t.al,160))}" alt=""><span><img ${t.face?'class="face" ':''}src="${esc(t.face||sharp(t.al,160))}" alt=""></span></div><div class="ri"><b>${esc(t.title)}</b><span>${esc(by(t))}</span><span>${esc(t.al.title)}</span><div class="rt"><span id="rel">${clock(S.pos)}</span><i id="rbar" style="--p:${S.pos/len()*100}%"></i><span>${clock(len())}</span></div></div></div></div>`};
const item=(name,about,control)=>`<div class="set"><span>${name}${about?`<small>${about}</small>`:''}</span>${control}</div>`;
const PAGES={look:'Look',library:'Library',playback:'Playback',discord:'Discord',app:'App'};
const pages={
  look:()=>`<section><h2>Style</h2><div class="cards${MARBLE?"":" two"}">${styleCards()}</div></section><section><h2>Layout</h2><div class="cards">${layoutCards('setdir')}</div></section>
    <section class="box">${item('Appearance','',seg('settheme',S.theme,[['light','Light'],['dark','Dark']],'Appearance'))}${item('Accent color','',swatches())}${item('Match the album cover','Albums and playlists take on the color of their cover.',sw('match',S.match,'Match the album cover'))}${S.style==='pixel'?item('Pixelated album covers','',sw('pxart',S.pxArt,'Pixelated album covers')):''}</section>`,
  library:()=>`${Lib.on?`<section><h2>Which library to use</h2><div class="cards two">${libraryCards()}</div></section>`:''}<section class="box">${item('Apple Music',S.authMsg?esc(S.authMsg):S.auth==='ok'?'You\u2019re signed in.':'Sign in to play full songs and see your library.',S.auth==='ok'?'<button class="btn" data-act="signout" data-v="">Sign out</button>':`<button class="btn pri" data-act="signin" data-v=""${S.auth==='busy'?' disabled':''}>${S.auth==='busy'?(S.signed?'Connecting\u2026':'Waiting for Apple\u2026'):'Sign in'}</button>`)}</section>`,
  playback:()=>`<section class="box">${Lib.on?item('AutoPlay','Similar songs play when your queue ends.',sw('autoplay',S.autoplay,'AutoPlay')):''}${item('Fade between songs','Each song eases out, and the next one eases in.',sw('fade',S.fade,'Fade between songs'))}${item('Lyrics follow the song','Apple\u2019s rules may not allow this, so it starts off.',sw('sync',S.sync,'Lyrics follow the song'))}${S.sync?item('Light up word by word','The timing inside each line is a guess, so it can drift.',sw('words',S.words,'Light up word by word')):''}</section>`,
  discord:()=>`<section class="box">${item('Show what I\u2019m playing','Friends see this on your profile while a song plays.',sw('rpc',S.rpc,'Show what I\u2019m playing on Discord'))}</section>${S.rpc?`<section><h2>What friends see</h2>${discord()}</section>`:''}`,
  app:()=>`<section class="box">${item(`Version ${VERSION}`,S.upMsg||'Updates download by themselves.',S.update?'<button class="btn pri" data-act="update" data-v="">Restart to update</button>':'<button class="btn" data-act="checkup" data-v="">Check for updates</button>')}${item('Setup','Pick your look and library again.','<button class="btn" data-act="again" data-v="">Run setup again</button>')}${item('Keep playing when closed','X hides the app by the clock. Right-click its icon there to quit.',sw('tray',S.tray,'Keep playing when closed'))}${item('Something not working?','Copies a list of recent problems. It never includes your sign-in.','<button class="btn" data-act="copylog" data-v="">Copy report</button>')}</section>`};
const settings=()=>{const wide=S.tabS==='look'||S.tabS==='library';return `${S.style==='marble'&&S.dir!=='compact'&&!wide?`<div class="guard">${statue('ares')}</div>`:''}<h1>Settings</h1><div class="stabs" role="tablist">${Object.entries(PAGES).map(([k,n])=>`<button role="tab" data-act="setpage" data-v="${k}" aria-selected="${S.tabS===k}">${n}${k==='app'&&S.update?' \u2022':''}</button>`).join('')}</div><div class="spage${wide?' wide':''}">${pages[S.tabS]()}</div>`};

const count=p=>!p.ids?'Playlist':p.ids.length===1?'1 song':p.ids.length+' songs';
const mins=p=>{const m=Math.round(p.ids.reduce((t,id)=>t+TRACKS[id].dur,0)/60);return m===1?'1 minute':m+' minutes'};
// Playlist cover: a photo in Clean, a drawn scene in Pixel, a statue in Marble.
// A playlist with its own Apple Music cover keeps it, unless you picked an icon or you're in Marble.
const ownArt=p=>p.art&&S.style!=='marble'&&!S.icons[p.id]&&(S.style!=='pixel'||p.art.includes('{w}'));
const iconArt=p=>S.style==='pixel'?SCENE(p.icon):(S.style==='marble'?MARBLE:'playlists/')+p.icon+'.jpg';
const plArt=p=>ownArt(p)?`<img src="${esc(cover(p,42))}" data-alt="${iconArt(p)}" alt="">`:`<img src="${iconArt(p)}" alt="">`;
const plRgb=p=>ownArt(p)&&p.art.includes('{w}')?rgbOf(p):S.style==='pixel'?SCENE_RGB(p.icon):PL_RGB[S.style][p.icon];
// Album and playlist pages take their color from the cover.
const pageRgb=()=>S.match&&S.dir!=='compact'&&!S.q.trim()?S.view.t==='album'?rgbOf(ALBUMS[S.view.id]):S.view.t==='list'?plRgb(LISTS[S.view.id]):null:null;
// The headband is drawn twice: once behind his head, and once in front up to the crown.
const strap=d=>`<g fill="none"><path d="${d}" stroke="#101013" stroke-width="60"/><path d="${d}" stroke="var(--accent)" stroke-width="46"/><path d="${d}" stroke="#fff" stroke-opacity=".35" stroke-width="9" transform="translate(-11 -11)"/></g>`;
const band=d=>`<svg viewBox="0 0 1024 1024" aria-hidden="true">${strap(d)}</svg>`;
const david=()=>`<div class="david${S.playing?' nod':''}">${band('M400 250C420 90 500 -8 590 -8C670 -8 722 40 742 120')}<img src="${MARBLE}david.png" alt=""><svg viewBox="0 0 1024 1024" aria-hidden="true"><defs><linearGradient id="dv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient></defs>${strap('M392 300C372 130 462 -8 590 -8')}<g transform="rotate(-7 405 385)"><rect x="318" y="262" width="186" height="250" rx="84" fill="#17171a"/><rect x="304" y="274" width="164" height="226" rx="76" fill="var(--accent)"/><rect x="304" y="274" width="164" height="226" rx="76" fill="url(#dv)"/><rect x="338" y="318" width="96" height="138" rx="46" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="8"/></g></svg></div>`;
// Songs to add: one from each album until you search.
const addList=l=>{const p=LISTS[l],q=S.addq.trim().toLowerCase(),free=t=>!p.ids.includes(t.i);
  const got=Lib.on&&q?Lib.find(S.addq):null;if(got&&got.busy&&!got.was)return loading;
  const found=got?got.songs.map(i=>TRACKS[i]).filter(free).slice(0,20):Lib.on?Lib.songs.filter((_,k)=>k%Math.max(1,Math.floor(Lib.songs.length/12))===0).map(i=>TRACKS[i]).filter(free).slice(0,8):[];
  if(!q&&!found.length)return '<p class="wait">Search above to find songs.</p>';
  return found.length?found.map(t=>`<button class="row art add" data-act="addto" data-v="${l}|${t.i}" aria-label="Add ${esc(t.title)} by ${esc(by(t))}"><img src="${cover(t.al)}" alt=""><span><span class="cut" style="display:block">${esc(t.title)}</span><span class="dim cut" style="display:block">${esc(by(t))}</span></span><span class="plus">${ic('plus')}</span></button>`).join(''):empty('Nothing found','Check the spelling, or try an artist name.')};
const addBox=l=>`<section class="addbox" data-l="${l}"><h2>Add songs</h2><label class="find">${ic('search')}<input id="addq" type="search" placeholder="Find a song or artist" aria-label="Find songs to add" value="${esc(S.addq)}" autocomplete="off"></label><div id="addl" class="addl">${addList(l)}</div></section>`;

// Back lives on the page it leaves, and says where it goes
const placeName=b=>b.q&&b.q.trim()?'Results':b.view.t==='album'?ALBUMS[b.view.id]?.title:b.view.t==='list'?LISTS[b.view.id]?.name:b.view.t==='artist'?Lib.artists.get(b.view.id)?.name:{albums:'Albums',songs:'Songs',favs:'Favorites',settings:'Settings'}[b.view.t];
const backLink=()=>{const b=S.back.at(-1),n=b&&placeName(b);return n?`<button class="backlink" data-act="back" data-v="">${ic('back')}<span class="cut">${esc(n)}</span></button>`:''};
// in the library that lives here, favorites can come over from Apple Music the same two ways playlists do
const favFrom=()=>!Lib.on||!Lib.local?'':S.favBoth?`<div class="acts favb"><span class="dim">Also in Apple Music</span><button class="btn" data-act="favstop" data-v="">Stop keeping in both</button></div>`:`<div class="acts favb"><button class="btn" data-act="favbring" data-v="">${ic('heartf')}Bring in from Apple Music</button></div>`;
const noFavs=()=>empty('No favorites yet','Click the heart while a song plays, or right-click any song.');
// what every page shows until you sign in
const welcome=()=>Apple.token?empty('Sign in to Apple Music',`Your library, playlists and full songs show up here.${S.authMsg?`<br><span class="bad" role="alert">${esc(S.authMsg)}</span>`:''}<br><button class="btn pri" style="margin-top:16px" data-act="signin" data-v=""${S.auth==='busy'?' disabled':''}>${S.auth==='busy'?'Waiting for Apple\u2026':'Sign in'}</button>`,'apollo')
  :empty('This copy isn\u2019t set up yet','It needs an Apple Music developer token. The README on GitHub explains how to add one.');
function main(){
  const v=S.view;
  if(out()&&v.t!=='settings')return welcome();
  if(S.q.trim()){const h=hits();
    if(h.busy&&!h.was)return `${backLink()}<h1>Results</h1>`+waiting(`<div class="grid">${ghost('alb',5)}</div><div style="height:24px"></div>${ghost('row',6)}`,'Searching');if(h.err)return empty('Search didn\u2019t work','Check your internet, then try again.');
    if(!h.albums.length&&!h.songs.length)return empty('Nothing found',`Check the spelling of “${esc(S.q)}”, or try an artist name.`);
    return `${backLink()}<h1>Results</h1><div class="${h.busy?'stale':''}">${h.albums.length?grid(h.albums.slice(0,6))+'<div style="height:24px"></div>':''}${rows(h.songs,'q:','wide')}</div>`}
  if(v.t==='settings')return settings();
  if(v.t==='songs'){const l=libSongs();return title('Songs',l.length+' songs','discus')+(l.length?rows(l.slice(0,S.n),'s:','wide'):Lib.blank())}
  if(v.t==='favs'){if(Lib.on)Lib.favorites();const l=favs(),busy=Lib.on&&Lib.looking;return title('Favorites',l.length===1?'1 song':l.length+' songs','antinous')+favFrom()+(l.length?rows(l.slice(0,S.n),'f:','wide'):busy?loadRows:noFavs())}
  if(v.t==='artist'){const a=Lib.artists.get(v.id);if(!a)return empty('Nothing here','Go back and try again.');Lib.artist(a);const src='r:'+a.id;
    if(a.err)return backLink()+empty('Couldn\u2019t load this artist','Check your internet, then open them again.');
    return `${backLink()}<div class="hero artist">${a.art?`<img src="${esc(artUrl(a.art,S.style==='pixel'&&S.pxArt?42:600))}" alt="">`:'<span class="noface"></span>'}<div><h1>${esc(a.name)}</h1><p class="dim">${esc(a.genre||'Artist')}</p>${a.songs?.length?acts(src):''}</div></div>${!a.songs?loadRows:(a.songs.length?`<h2 class="sec">Top songs</h2>${rows(a.songs,src,'wide')}`:'')+(a.albums.length?`<h2 class="sec">Albums</h2>${grid(a.albums)}`:'')+(a.singles.length?`<h2 class="sec">Singles and EPs</h2>${grid(a.singles)}`:'')+(a.songs.length||a.albums.length||a.singles.length?'':empty('Nothing to play','Apple Music has no songs for this artist here.'))}`}
  if(v.t==='album'){const a=ALBUMS[v.id];return `${backLink()}<div class="hero"><img src="${cover(a,42)}" alt=""><div><h1>${esc(a.title)}</h1><p class="dim">${credit(a)}</p>${acts('a:'+v.id,keepBtn(a))}</div></div>${songs(a,'a:'+v.id,'')}`}
  if(v.t==='list'){const p=LISTS[v.id],src='p:'+v.id;
    const n=p.ids&&p.ids.length,add=p.canEdit!==false;
    return `${backLink()}<div class="hero">${plArt(p)}<div><h1>${esc(p.name)}</h1><p class="dim">${n?count(p)+', '+mins(p):p.ids?'New playlist':'Playlist'}${p.linked?'. Also in Apple Music':''}</p>
      ${n||!p.ids?acts(src,add?`<button class="btn" data-act="adding" data-v="" aria-expanded="${S.adding}">${ic('plus')}Add songs</button>`:''):''}</div></div>
      ${p.ids?rows(p.ids.slice(0,S.n),src,'wide'):songs(p,src,'wide')}${p.ids&&add&&(S.adding||!n)?addBox(v.id):''}`}
  return (S.dir==='covers'&&S.style!=='marble'?'':title('Albums',libAlbums().length+' albums','perseus'))+(libAlbums().length?grid(libAlbums().slice(0,S.n)):Lib.blank())}

const autoRow=()=>Lib.on?`<div class="autop">${ic('auto')}<span><b>AutoPlay</b><small>${S.autoplay?'Similar songs will play':'Music stops after the last song'}</small></span>${sw('autoplay',S.autoplay,'AutoPlay')}</div>`:'';
const queue=()=>{const at=S.autoFrom??1e9,up=S.queue.map((id,i)=>[id,i]).slice(S.qi+1,S.qi+61),line=x=>x.map(([id,i])=>row(id,'queue','art',i)).join(''),mine=up.filter(x=>x[1]<at);
  return(mine.length?line(mine):up.length?'':empty('Nothing up next','Right-click a song and choose Add to queue.','hercules'))+autoRow()+line(up.filter(x=>x[1]>=at))};
const ptop=n=>`<div class="ptop"><h2>${n}</h2>${ib('panel','close','Close '+n,null,S.panel)}</div>`;
// Lyrics you scroll yourself, or ones that follow the song if you turn that on in Settings.
const lyrics=()=>{const t=cur(),l=t===NONE?null:Words.of(t);
  if(!l)return empty('Nothing playing','Play a song to see its lyrics.','apollo');if(l.busy)return loadLyrics;if(l.err)return empty('Couldn\u2019t load the lyrics','Check your internet, then open them again.','apollo');
  if(l.none)return empty(l.instrumental?'No words in this one':'No lyrics for this song',l.instrumental?'It\u2019s an instrumental.':'Nobody has added them yet.','apollo');
  const words=(w,k)=>w.split(' ').map(x=>`<i>${esc(x)}</i>`).join(' ');
  if(S.sync&&l.lines)return `<div class="lyr timed${S.words?' words':''}">${l.lines.map((x,i)=>`<button class="${x.echo?'echo':''}" data-act="line" data-v="${x.t}" data-i="${i}">${x.text?words(x.text):`<i class="rest" role="img" aria-label="Music">${ic('songs')}</i>`}</button>${x.back?`<button class="echo" data-act="line" data-v="${x.back.t}" data-i="${i}" data-back="1">${words(x.back.text)}</button>`:''}`).join('')}<p class="src">Lyrics from LRCLIB</p></div>`;
  return `<div class="lyr">${l.text.split(/\n\s*\n/).map(v=>`<p>${esc(v.trim()).replace(/\n/g,'<br>').replace(/\([^()]+\)/g,'<small>$&</small>')}</p>`).join('')}<p class="src">Lyrics from LRCLIB</p></div>`};

let rested=0;
// The song's position right now. It runs by itself between the player's few updates a second, and leans gently toward
// each one, so it never stops or jumps unless the song does.
const Clock={p:0,t:0,heard:0,seen:null,whole:0,go:false,
  now(){const n=performance.now(),go=S.playing&&!Wait.on&&!S.drag;
    if(S.pos!==this.seen){this.p=this.seen=S.pos;this.heard=n;this.whole=0}
    else if(go&&this.go&&n-this.heard<1500)this.p+=Math.max(0,n-this.t)/1000;
    this.t=n;this.go=go;return this.p},
  hear(s){const p=this.now(),n=performance.now(),old=this.seen;this.seen=S.pos=s;
    // several whole seconds in a row means they're being rounded: the real time is only known when the number changes
    this.whole=Number.isInteger(s)?this.whole+(s!==old):0;if(this.whole>2){if(s===old)return;s=Math.max(0,s-.4)}
    this.heard=n;const off=s-p;this.p=Math.abs(off)>.4?s:p+Math.max(-.02,Math.min(.06,off*.2))}
};
const follow=jump=>{const root=S.cine?$('#cine'):$('#win'),b=root.querySelectorAll('.lyr.timed button'),l=cur().ly?.lines;if(!b.length||!l)return;const p=Clock.now()+.08;let main=null;
  b.forEach(e=>{const x=l[e.dataset.i],o=e.dataset.back?x.back:x,on=p>=(S.words?o:x).t&&p<o.end;if(on&&!x.echo&&!e.dataset.back)main=e;
    if(on!==e.classList.contains('on')){e.classList.toggle('on',on);if(!on)e.querySelectorAll('i').forEach(w=>w.style.removeProperty('--f'))}if(!on||!S.words)return;
    // words light up one after another, each for as long as it takes to sing
    if(!e.words){let n=0;e.words=[...e.querySelectorAll('i')].map(w=>{const k=Words.beats(w.textContent),r={w,at:n,k};n+=k+Words.rest(w.textContent);return r});e.beats=n||1}
    const at=(p-o.t)/o.sung*e.beats;for(const {w,at:from,k} of e.words){const v=(Math.max(0,Math.min(1,(at-from)/k))*100).toFixed(1)+'%';if(w.style.getPropertyValue('--f')!==v)w.style.setProperty('--f',v)}});
  if(!main)return;const box=main.closest('.panel,.main');if(box.at===main&&!jump)return;box.at=main;
  // if you scrolled to read something, wait before taking over again
  if(performance.now()-rested<3500&&!jump)return;const o=main.getBoundingClientRect(),q=box.getBoundingClientRect();box.scrollTo({top:box.scrollTop+o.top-q.top-q.height*.35,behavior:jump||matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
const range=(id,val,max,label,cls='')=>`<input type="range" class="${cls}" id="${id}" min="0" max="${max}" value="${val}" aria-label="${label}" style="--p:${val/(max||1)*100}%">`;
const seek=(cls='')=>range('seek',S.pos,len(),'Position in song','seekbar '+cls);
const playB=()=>`<button class="play" data-act="toggle" data-v="" aria-label="${S.playing?'Pause':'Play'}">${ic(S.playing?'pause':'play')}</button>`;
// Shuffle and repeat live in the ... menu; they only show in the bar while they're on.
const modes=()=>(S.shuffle?ib('shuffle','shuffle','Shuffle',true):'')+(S.repeat?ib('repeat','repeat','Repeat',true):'');
const trio=play=>`<div class="ctl">${ib('prev','prev','Previous')}${play}${ib('next','next','Next')}</div>`;
const ctl=()=>`<div class="ctl">${ib('shuffle','shuffle','Shuffle',S.shuffle)}${ib('prev','prev','Previous')}${playB()}${ib('next','next','Next')}${ib('repeat','repeat','Repeat',S.repeat)}</div>`;
const like=()=>{const on=S.liked.has(cur().i);return ib('like',on?'heartf':'heart','Favorite',on)};
const scrub=()=>`<div class="scrub num"><span id="el">${time(S.pos)}</span>${seek()}<span>${time(len())}</span></div>`;
const cov=img=>S.mini&&S.dir==='compact'?img:`<button class="cov" data-act="cine" data-v="" aria-label="Open the big view" title="Open the big view">${img}</button>`;
const tt=t=>t===NONE?`<b class="cut" style="display:block">${esc(t.title)}</b>`:`<button class="tt cut" data-act="malbum" data-v="${t.i}" title="Go to album">${esc(t.title)}</button>`;
const now=()=>{const t=cur();return `<div class="now">${cov(`<img class="pa" decoding="sync" src="${esc(cover(t.al))}" alt="">`)}<div>${tt(t)}<span class="dim cut" style="display:block">${esc(by(t))}</span></div></div>`};
const right=()=>`<div class="right">${modes()}${like()}${ib('more','more','More',S.panel!=null)}<div class="vol"><div class="vslide"><div>${range('vol',S.vol,100,'Volume')}</div></div>${ib('mute',volIcon(),S.vol?'Mute':'Unmute')}</div></div>`;
const showVol=()=>{const v=$('#vol'),b=$('[data-act=mute]');if(!v||!b)return;v.value=S.vol;v.style.setProperty('--p',S.vol+'%');put(b,ic(volIcon()));b.title=S.vol?'Mute':'Unmute';b.setAttribute('aria-label',b.title)};
const volIcon=()=>!S.vol?'mute':S.vol<40?'vollow':'vol';

function player(){const t=cur();
  if(S.dir==='sidebar')return trio(`<button class="ib go" data-act="toggle" data-v="" aria-label="${S.playing?'Pause':'Play'}">${ic(S.playing?'pause':'play')}</button>`)+`
    <div class="np">${cov(`<img class="pa" decoding="sync" src="${esc(cover(t.al))}" alt="">`)}<div><p><span class="cut">${t===NONE?`<b>${esc(t.title)}</b>`:`<button class="tt" data-act="malbum" data-v="${t.i}" title="Go to album">${esc(t.title)}</button>`} ${t===NONE||!Lib.on?`<span class="dim">${esc(by(t))}</span>`:`<button class="tt ar dim" data-act="martist" data-v="${t.i}" title="Go to artist">${esc(by(t))}</button>`}</span><span class="tm num"><span id="el">${time(S.pos)}</span>${len()?' / '+time(len()):''}</span></p>${seek()}</div></div>`+right();
  if(S.dir==='covers')return seek('edge')+now()+trio(playB())+right();
  return `${cov(`<img class="big pa" decoding="sync" src="${esc(cover(t.al,42))}" alt="">`)}<div class="meta"><div>${tt(t)}<span class="dim cut" style="display:block">${esc(by(t))}</span></div>${like()}</div>${scrub()}${ctl()}`}

function compactMain(){
  if(S.tab==='settings')return settings();
  if(out())return welcome();
  if(S.tab==='queue')return `<div style="height:8px"></div>`+queue();
  if(S.tab==='lyrics')return lyrics();
  if(S.plist==='favs'){if(Lib.on)Lib.favorites();return `<div class="sub">${ib('libback','back','Back to library')}<span class="cut">Favorites</span></div>${favFrom()}${favs().length?rows(favs().slice(0,S.n),'f:','art'):Lib.on&&Lib.looking?loading:noFavs()}`}
  if(S.plist!=null){const p=LISTS[S.plist];return `<div class="sub">${ib('libback','back','Back to library')}<span class="cut">${esc(p.name)}</span></div>${songs(p,'p:'+S.plist,'art')}${p.ids&&p.canEdit!==false?addBox(S.plist):''}`}
  if(S.lib!=null){const a=ALBUMS[S.lib];return `<div class="sub">${ib('libback','back','Back to library')}<span class="cut">${esc(a.title)}</span></div>${songs(a,'a:'+a.ix,'')}`}
  return find()+`<div id="lib">${libList()}</div>`}
const libList=()=>{const h=S.q.trim()?hits():{albums:libAlbums().slice(0,S.n),songs:[]};
  if(h.busy&&!h.was)return loading;
  if(S.q.trim()&&!h.albums.length&&!h.songs.length)return empty('Nothing found','Check the spelling, or try an artist name.');
  const lists=S.q.trim()?'':`<button class="row art" data-act="plist" data-v="favs"><span class="pi">${ic('heartf')}</span><span>Favorites</span></button><button class="row art" data-act="newlist" data-v=""><span class="pi">${ic('plus')}</span><span>New playlist</span></button>`+LISTS.map((p,i)=>`<button class="row art" data-act="plist" data-v="${i}"><span class="pi">${pic(p.icon)}</span><span><span class="cut" style="display:block">${esc(p.name)}</span><span class="dim">${count(p)}</span></span></button>`).join('');
  return lists+h.albums.map(a=>`<button class="row art" data-act="lib" data-v="${a.ix}"><img src="${cover(a)}" alt=""><span><span class="cut" style="display:block">${esc(a.title)}</span><span class="dim cut" style="display:block">${esc(a.artist)}</span></span></button>`).join('')+rows(h.songs,'q:','art')};

let shape='';
const fit=()=>{const l=S.setup==null&&S.dir==='compact'?(S.mini?'mini':'compact'):'big';if(l!==shape){if(shape||l!=='big')call('set_layout',{layout:l});shape=l}};
function shell(){fit();
  if(S.setup!=null){$('#win').className='win setup';$('#win').innerHTML=`<div class="tb" data-tauri-drag-region>${cap()}</div><main id="setup"></main>`;draw(true);return}
  const w=$('#win');w.className='win '+S.dir+(S.dir==='compact'&&S.mini?' mini':'');
  if(S.dir==='sidebar')w.innerHTML=`<div class="tb" data-tauri-drag-region>${S.style==='pixel'?`<span class="appi">${px('tape').replace('</svg>','<rect class="reel" x="4" y="7" width="1" height="1" fill="#fff"/><rect class="reel" x="11" y="7" width="1" height="1" fill="#fff"/></svg>')}</span>`:''}${cap()}</div><div class="body"><nav class="side" id="side"></nav><main class="main" id="main"></main><aside class="panel" id="panel"></aside></div><footer class="pl" id="pl"></footer>`;
  else if(S.dir==='covers')w.innerHTML=`<div class="tb" data-tauri-drag-region><nav id="side" data-tauri-drag-region></nav>${find()}<div class="tbr" data-tauri-drag-region>${cap()}</div></div><div class="body"><main class="main" id="main"></main><aside class="panel" id="panel"></aside></div><footer class="pl" id="pl"></footer>`;
  else if(S.mini)w.innerHTML=`<div class="minip" id="pl" data-tauri-drag-region></div>`;
  else w.innerHTML=`<div class="tb" data-tauri-drag-region>${ib('mini','mini','Mini player')}${cap()}</div><section class="pl" id="pl"></section><div class="seg" id="side"></div><main class="main" id="main"></main>`;
  if(S.dir==='sidebar')$('#side').innerHTML=find()+'<div id="navs"></div>';
  draw(true)}

function nav(){const v=S.view,c=(t,id)=>!S.q.trim()&&v.t===t&&(id==null||v.id===id)?' aria-current="page"':'';
  const b=(t,icon,name,id)=>`<button class="nav" data-act="go" data-v="${t}${id==null?'':':'+id}"${c(t,id)} title="${name}">${(t==='list'?pic:ic)(icon)}<span class="cut">${name}</span></button>`;
  if(S.dir==='sidebar')$('#navs').innerHTML=b('albums','albums','Albums')+b('songs','songs','Songs')+b('favs','heartf','Favorites')+(out()?'':`<div class="ph"><h2>Playlists</h2>${ib('newlist','plus','New playlist')}</div>`)+`<div class="pls">${LISTS.map((p,i)=>b('list',p.icon,esc(p.name),i)).join('')}</div>`+`<div class="gap">${S.style==='marble'?david():''}</div>`+b('settings','gear',S.update?'Update ready':'Settings');
  else if(S.dir==='covers')$('#side').innerHTML=`<button class="tab" data-act="go" data-v="albums"${c('albums')}>Albums</button><button class="tab" data-act="go" data-v="songs"${c('songs')}>Songs</button><button class="tab" data-act="go" data-v="favs"${c('favs')}>Favorites</button>${out()?'':`<button class="tab" data-act="lists" data-v="" aria-haspopup="menu"${c('list')}>Playlists${ic('down')}</button>`}`;
  else $('#side').innerHTML=[['queue','Up next'],['lyrics','Lyrics'],['library','Library']].map(([k,n])=>`<button data-act="tab" data-v="${k}" aria-pressed="${S.tab===k}">${n}</button>`).join('')}

// Only touch the page when something actually changed, so animations never start over for nothing
const put=(el,html)=>{if(el.shown===html&&el.firstChild)return false;el.innerHTML=html;el.shown=html;return true};
function draw(reset){
  const f=document.activeElement,typing=f&&f.id==='addq'?[f.selectionStart,f.selectionEnd]:null,key=f&&f.dataset&&f.dataset.act?[f.dataset.act,f.dataset.v]:null;
  document.documentElement.dataset.theme=S.theme;document.documentElement.dataset.style=S.style;
  const dk=S.theme==='dark',r=document.documentElement.style;r.setProperty('--accent',ACC[S.acc][+dk]);r.setProperty('--accent-deep',ACC[S.acc][0]);r.setProperty('--on',dk?'#10131a':'#fff');
  if(S.setup!=null)drawSetup();
  else if(S.dir==='compact'&&S.mini){$('#pl').innerHTML=now()+ib('prev','prev','Previous')+playB()+ib('next','next','Next')+ib('mini','mini','Full player')+seek()}
  else{const ov=$('.vol'),same=ov&&ov.dataset.s===S.style+S.dir;$('#pl').innerHTML=player();const nv=$('.vol');if(nv){if(same)nv.replaceWith(ov);$('.vol').dataset.s=S.style+S.dir;showVol()}const ps=$('.pls'),py0=ps?ps.scrollTop:0;nav();if(ps)$('.pls').scrollTop=py0;
    const m=$('#main'),y=m.scrollTop;const html=S.dir==='compact'?compactMain():main();if(m.shown!==html)m.classList.toggle('arrive',!!S.arrive);S.arrive=false;const fresh=put(m,html);
    // an album opens once: redrawing it, like when a song starts, picks the animation up where it was
    const o=$('#main .open');if(!o)m.opened=null;else if(m.opened!==S.open){m.opened=S.open;m.openedAt=performance.now()}else if(fresh)o.style.animationDelay=m.openedAt-performance.now()+'ms';
    if(fresh||reset)m.scrollTop=reset?0:y;
    const rgb=pageRgb();m.classList.toggle('tinted',!!rgb);if(rgb)m.style.setProperty('--tint',tint(rgb));
    const p=$('#panel');if(p){const py=p.scrollTop;p.hidden=!S.panel;p.innerHTML=S.panel?(S.panel==='queue'?ptop('Up next')+queue():ptop('Lyrics')+lyrics()+(S.style==='marble'&&cur().ly?.text?`<div class="sing">${statue('apollo')}</div>`:'')):'';p.scrollTop=S.panel==='lyrics'&&S.lyFor!==cur().i?0:py;S.lyFor=cur().i;if(S.panel==='lyrics')follow(true)}}
  Cine.draw();if(Moves.was!==null&&Moves.was!==S.playing)Moves.toggle();Moves.was=S.playing;
  if(typing){const a=$('#addq');if(a){a.focus({preventScroll:true});a.setSelectionRange(...typing)}}
  if(key){const el=[...document.querySelectorAll(`[data-act="${key[0]}"]`)].find(e=>e.dataset.v===key[1]);if(el)el.focus({preventScroll:true})}}

const tick=()=>{document.querySelectorAll('.seekbar').forEach(s=>{s.max=len();s.value=S.pos;s.style.setProperty('--p',S.pos/(len()||1)*100+'%')});for(const e of [$('#el'),$('#cel')])if(e)e.textContent=time(S.pos);const re=$('#rel');if(re){re.textContent=clock(S.pos);$('#rbar').style.setProperty('--p',S.pos/(len()||1)*100+'%')}follow()};
const play=(ids,i)=>{const at=ids[i];ids=ids.filter(x=>!TRACKS[x].off);i=Math.max(0,ids.indexOf(at));if(!ids.length){toast('Apple Music can\u2019t play this here.');return}
  S.queue=[...ids];S.autoFrom=null;if(S.shuffle&&!S.keep)S.queue=[ids[i],...mix(ids.filter((_,k)=>k!==i))],i=0;S.qi=i;S.autoFrom=null;start()};
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const ahead=()=>S.queue.slice(S.qi,S.qi+4).forEach(i=>{new Image().src=cover(TRACKS[i].al,S.dir==='compact'?42:20)});
const load=()=>{ahead();S.pos=0;S.loaded=cur().i;Player.load(cur())};
// Between pressing play and hearing something. Quick starts never show it.
const Wait={on:false,timer:0,set(on){if(on===this.on)return;this.on=on;clearTimeout(this.timer);const c=document.documentElement.classList;if(on)this.timer=setTimeout(()=>c.add('starting'),180);else c.remove('starting')}};
const start=()=>{load();S.playing=true;Wait.set(true);Player.play();announce()};
// Skipping, drawn frame by frame. It works from the clock, so the bar can redraw halfway and it never starts over.
const Skip={dir:0,at:-1e9,busy:false,long:400,go(d){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;this.dir=d;this.at=performance.now();if(!this.busy){this.busy=true;requestAnimationFrame(()=>this.frame())}},
  frame(){const p=Math.min(1,(performance.now()-this.at)/this.long),d=this.dir,k=d>0?'next':'prev',e=1-(1-p)**3;
    document.querySelectorAll(`[data-act=${k}] svg`).forEach(v=>{if(S.style==='pixel'){put(v,SKIPS[k][Math.min(5,Math.floor(p*6))]);return}const t=p<1?[[36,e],[36+96*e,1],[132+40*e,1-e]]:REST;v.querySelectorAll('.arrow').forEach((a,i)=>a.setAttribute('transform',arrowAt(...t[i])))});
    document.querySelectorAll('.pa').forEach(c=>{c.style.transform=p<1?`translateX(${(d*14*(1-e)).toFixed(1)}px)`:'';c.style.opacity=p<1?(.25+.75*e).toFixed(2):''});
    if(p<1)requestAnimationFrame(()=>this.frame());else this.busy=false}};
const step=d=>{Skip.go(d);if(d<0&&S.pos>3){seekTo(0);return}const n=S.qi+d,on=S.playing;if(n>=S.queue.length){S.qi=0;if(!S.repeat){load();S.playing=false;Wait.set(false);Player.pause();announce();return}}else S.qi=Math.max(0,n);if(on)start();else load()};
const seekTo=s=>{S.pos=s;if(S.loaded!==cur().i){load();S.pos=s;if(Lib.on)Player.from=s}Player.seek(s);announce()};
const toggle=()=>{if(Lib.boot){S.playing=!S.playing;Wait.set(S.playing);return}if(cur()===NONE){if(libSongs().length)play(libSongs(),0);return}
  if(S.loaded!==cur().i){const p=S.pos;load();if(p){S.pos=p;Lib.on?Player.from=p:Player.seek(p)}}S.playing=!S.playing;Wait.set(S.playing);S.playing?Player.play():Player.pause();announce()};
// tell Windows' media controls and Discord what's on
// With fades on, the last three seconds ease out and the first one and a half ease in
const ease=()=>{const d=len();if(!S.fade||!d||d<12||!S.playing)return 1;return Math.max(.02,Math.min(1,(S.pos+.15)/1.5,(d-S.pos)/3))};
const announce=()=>{const t=cur();if(t===NONE)return;ahead();if(Lib.on)Lib.about(t);
  if('mediaSession'in navigator){navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:by(t),album:t.al.title,artwork:[{src:new URL(sharp(t.al,512),location.href).href,sizes:'512x512',type:'image/jpeg'}]});navigator.mediaSession.playbackState=S.playing?'playing':'paused'}
  if(S.rpc&&S.playing&&len())call('show_playing',{song:{title:t.title,artist:by(t),album:t.al.title,art:artUrl(t.al.art,512),face:t.face||'',position:S.pos,duration:len()}});else call('clear_playing')};
// Back goes to exactly where you were: the page, the search, and how far you'd scrolled
const here=()=>({view:S.view,q:S.q,open:S.open,n:S.n,y:$('#main')?$('#main').scrollTop:0});
const goBack=()=>{const b=S.back.pop();if(!b)return;Object.assign(S,{view:b.view,q:b.q,open:b.open,n:b.n,adding:false,addq:''});const q=$('#q');if(q)q.value=b.q;draw(true);const m=$('#main');if(m)m.scrollTop=b.y};
const go=v=>{if(S.q.trim()||S.view.t!==v.t||S.view.id!==v.id)S.back.push(here());S.n=120;S.adding=false;S.addq='';S.view=v;S.q='';S.open=null;const q=$('#q');if(q)q.value=''};

const PICK=['songs','heartf','star','fire','moon','sun','cloud','gym','cup','pad'];
let draft=null,toastT;
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2200)};
const openMenu=(items,x,y,up)=>{const m=$('#menu');m.innerHTML=items.map(([a,v,n,i,on])=>`<button role="menuitem" data-act="${a}" data-v="${v}">${i?(a==='addto'||a==='go'?pic:ic)(i):''}<span class="cut">${esc(n)}</span>${on?`<span class="ck">${ic('check')}</span>`:''}</button>`).join('');
  m.hidden=false;if(up)y-=m.offsetHeight+8;m.style.left=Math.max(8,Math.min(x,innerWidth-m.offsetWidth-8))+'px';m.style.top=Math.max(8,Math.min(y,innerHeight-m.offsetHeight-8))+'px';m.firstChild.focus()};
const listMenu=(id,x,y,up)=>openMenu([['newlist',id,'New playlist','plus'],...LISTS.map((p,i)=>['addto',i+'|'+id,p.name,p.icon,,p]).filter(m=>m[5].canEdit!==false)],x,y,up);
// One dialog for making a playlist and changing one. Apple can't rename its own, so those only get the icon.
const listDialog=(o,song,edit)=>{draft={icon:o.icon,song,edit};const d=$('#dlg'),named=edit==null||!Lib.on||o.local;
  d.innerHTML=`${S.style==='marble'?statue('antinous'):''}<form id="mk"><h1 id="dlgT">${edit==null?'New playlist':esc(o.name)}</h1>${song!=null?`<p class="dim cut">Starts with ${esc(TRACKS[song].title)}</p>`:''}
    ${named?`<label>Name<input id="plName" maxlength="60" autocomplete="off" required value="${esc(o.name)}"></label>`:''}
    <fieldset><legend>Icon</legend><div class="picks">${PICK.map(k=>`<button type="button" data-act="icon" data-v="${k}" aria-label="${k}" aria-pressed="${k===draft.icon}">${pic(k)}</button>`).join('')}</div></fieldset>
    <div class="acts"><button type="button" class="btn" data-act="cancel" data-v="">Cancel</button><button class="btn pri">${edit==null?'Create':'Save'}</button></div>${edit==null&&song==null&&Lib.on&&Lib.local?'<button type="button" class="link" data-act="bring" data-v="">Or bring one in from Apple Music</button>':''}</form>`;
  d.showModal();if(named)$('#plName').select()};
const newList=id=>listDialog({icon:'songs',name:''},id===''?null:+id);
// Picking an icon leaves the cursor in the name box, so Enter still creates the playlist.
document.addEventListener('pointerdown',e=>{if(e.target.closest('.picks button'))e.preventDefault()});
document.addEventListener('submit',async e=>{e.preventDefault();if(draft&&'list'in draft)return;const f=$('#plName'),name=f?f.value.trim():'',d=draft;if(f&&!name)return;$('#dlg').close();
  if(d.del!=null){LISTS.splice(d.del,1);S.back=[];S.plist=null;S.view={t:'albums'};draw(true);save();toast('Playlist deleted');return}
  if(d.edit!=null){const p=LISTS[d.edit];if(name)p.name=name;p.icon=d.icon;if(p.id)S.icons[p.id]=d.icon;draw();save();return}
  let p={name,icon:d.icon,ids:d.song!=null?[d.song]:[]};
  if(Lib.on){try{p=await Lib.newList(p)}catch(err){console.error(err);toast('Couldn\u2019t make the playlist. Try again.');return}}
  LISTS.push(p);const i=LISTS.length-1;
  if(d.song==null){if(S.dir==='compact'){S.tab='library';S.plist=i}else go({t:'list',id:i})}
  draw(d.song==null);toast(`Created ${name}`);save()});

// Play can be pressed before the songs have loaded
const withSongs=async(v,fn)=>{const [k,n]=v.split(':'),o=k==='a'?ALBUMS[n]:k==='p'?LISTS[n]:null;if(o&&!o.ids)await Lib.need(o);if(idsOf(v).length)fn(idsOf(v));draw();save()};

// New versions download quietly, then wait for you to restart
const checkUpdate=async asked=>{if(S.update)return;if(asked){S.upMsg='Checking\u2026';draw()}
  const v=await ask('check_update').catch(e=>{console.error('update',e);return null});
  if(typeof v==='string'&&v){S.update=v;S.upMsg=`Version ${esc(v)} is ready.`;toast(`Version ${v} is ready. Restart from Settings.`)}else S.upMsg=asked?(v===null?'Couldn\u2019t check right now. Try again later.':'You have the newest version.'):'';
  if(S.setup==null)draw()};

const bringDialog=()=>{const d=$('#dlg'),l=draft.list;d.innerHTML=`<form id="mk"><h1 id="dlgT">Bring in a playlist</h1>${!l?loading:!l.length?'<p class="wait">There\u2019s nothing left to bring in.</p>':`<div class="choose" role="radiogroup" aria-label="Your Apple Music playlists">${l.map((p,i)=>`<button type="button" role="radio" aria-checked="${draft.pick===i}" data-act="choose" data-v="${i}">${pic(p.icon)}<span class="cut">${esc(p.name)}</span></button>`).join('')}</div>
    <p class="dim hint">Keep in both: changes show up in Apple Music too.<br>Make a copy: it lives here and goes its own way.</p>`}
    <div class="acts"><button type="button" class="btn" data-act="cancel" data-v="">Cancel</button>${l&&l.length?`<button type="button" class="btn" data-act="dobring" data-v="copy"${draft.pick==null?' disabled':''}>Make a copy</button><button type="button" class="btn pri" data-act="dobring" data-v="share"${draft.pick==null?' disabled':''}>Keep in both</button>`:''}</div></form>`};

const A={
  bring(){const mine=draft={list:null,pick:null};bringDialog();Lib.choices().then(l=>{if(draft===mine){draft.list=l;bringDialog()}}).catch(e=>{console.error(e);$('#dlg').close();toast('Couldn\u2019t load your playlists.')});return 1},
  choose(v){const y=$('.choose').scrollTop;draft.pick=+v;bringDialog();$('.choose').scrollTop=y;$(`.choose [data-v="${v}"]`).focus({preventScroll:true});return 1},
  dobring(v){const p=draft.list[draft.pick];$('#dlg').close();if(v==='copy')toast(`Copying ${p.name}\u2026`);
    Lib.bring(p,v==='share').then(i=>{if(S.dir==='compact'){S.tab='library';S.plist=i}else go({t:'list',id:i});draw(true);save();toast(v==='share'?`${p.name} is in both now`:`Copied ${p.name}`)}).catch(e=>{console.error(e);toast('Couldn\u2019t bring it in. Try again.')});return 1},
  favbring(){draft={list:null,fav:true};const d=$('#dlg');d.innerHTML=`<form id="mk"><h1 id="dlgT">Bring in your favorites</h1><p class="dim hint">Keep in both: the heart here is your Apple Music favorite, both ways.<br>Make a copy: they\u2019re copied here once. After that the heart only changes this app.</p>
    <div class="acts"><button type="button" class="btn" data-act="cancel" data-v="">Cancel</button><button type="button" class="btn" data-act="dofav" data-v="copy">Make a copy</button><button type="button" class="btn pri" data-act="dofav" data-v="share">Keep in both</button></div></form>`;d.showModal();return 1},
  dofav(v){$('#dlg').close();toast('Looking through your Apple Music favorites\u2026');
    Lib.favBring(v==='share').then(n=>{draw();save();toast(v==='share'?'Favorites are in both now':n?`Copied ${n} favorite${n===1?'':'s'}`:'Nothing new to copy')}).catch(e=>{console.error(e);draw();toast('Couldn\u2019t bring them in. Try again.')});draw();return 1},
  favstop(){Lib.favStop();toast('Favorites only change here now')},
  unshare(v){const [p]=LISTS.splice(v,1);S.view={t:'albums'};S.back=[];S.plist=null;toast(`${p.name} is only in Apple Music now`)},
  checkup(){checkUpdate(true);return 1},update(){S.upMsg='Updating\u2026';draw();ask('install_update').catch(e=>{console.error(e);S.upMsg='The update didn\u2019t install. Try again.';draw()});return 1},
  newlist(v){newList(v);return 1},cancel(){$('#dlg').close();return 1},
  icon(v){draft.icon=v;document.querySelectorAll('.picks button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));return 1},
  pickl(v){const r=$('#menu');listMenu(v,parseFloat(r.style.left),parseFloat(r.style.top));return 1},
  addcur(){const r=$('[data-act=more]').getBoundingClientRect();listMenu(cur().i,r.right-180,r.top,true);return 1},
  mute(){if(S.vol){S.was=S.vol;S.vol=0}else S.vol=S.was||70;Player.volume(S.vol);showVol();return 1},
  cine(){Cine.toggle(!S.cine);return 1},cinelyrics(){S.cineLyrics=!S.cineLyrics},setpage(v){S.tabS=v;draw(true);return 1},
  copylog(){navigator.clipboard.writeText(Trouble.report()).then(()=>toast('Report copied'),()=>toast('Couldn\u2019t copy it.'));return 1},match(){S.match=!S.match},tray(){S.tray=!S.tray;call('stay_in_background',{on:S.tray})},retry(){location.reload();return 1},fade(){S.fade=!S.fade;Player.volume(S.vol)},
  autoplay(){S.autoplay=!S.autoplay;if(!S.autoplay&&S.autoFrom>S.qi)S.queue.length=S.autoFrom;S.autoFrom=null;Player.requeue()},
  lists(){const r=$('[data-act=lists]').getBoundingClientRect();openMenu([...LISTS.map((p,i)=>['go','list:'+i,p.name,p.icon,S.view.t==='list'&&S.view.id===i]),['newlist','','New playlist','plus']],r.left,r.bottom+6);return 1},
  setdir(v){S.dir=v;S.mini=false;S.open=null;if(v==='compact')S.tab='settings';else S.view={t:'settings'};shell();return 1},
  more(){const r=$('[data-act=more]').getBoundingClientRect();openMenu([['panel','lyrics','Lyrics','lyrics',S.panel==='lyrics'],['panel','queue','Up next','queue',S.panel==='queue'],['addcur','','Add to playlist…','plus'],['shuffle','','Shuffle','shuffle',S.shuffle],['repeat','','Repeat','repeat',S.repeat]],r.right-180,r.top,true);return 1},
  addto(v){const [l,id]=v.split('|').map(Number),p=LISTS[l];if(p.ids&&p.ids.includes(id))toast(`Already in ${p.name}`);else{if(p.ids)p.ids.push(id);if(Lib.on&&!p.local)Lib.addTo(p,id);if($('.addbox'))S.adding=true;toast(`Added to ${p.name}`)}},
  plmode(v){if(S.plMode===v)return;save();S.plMode=v;if(S.view.t==='list')S.view={t:'albums'};S.back=S.back.filter(b=>b.view.t!=='list'&&!b.q);S.open=S.plist=S.lib=null;Lib.use()},
  editlist(v){listDialog(LISTS[v],null,+v);return 1},
  dellist(v){draft={del:+v};const d=$('#dlg');d.innerHTML=`<form id="mk"><h1 id="dlgT">Delete ${esc(LISTS[v].name)}?</h1><p class="dim" style="margin-top:8px">The songs stay in Apple Music. You can\u2019t undo this.</p><div class="acts"><button type="button" class="btn" data-act="cancel" data-v="">Keep it</button><button class="btn pri">Delete</button></div></form>`;d.showModal();return 1},
  unlist(v){const [l,id]=v.split('|').map(Number),p=LISTS[l];p.ids=p.ids.filter(x=>x!==id)},
  keepsong(v){Lib.keep('songs',TRACKS[v])},keepalbum(v){Lib.keep('albums',ALBUMS[v])},dropsong(v){Lib.drop('songs',TRACKS[v])},dropalbum(v){Lib.drop('albums',ALBUMS[v])},
  snext(){if(S.setup>=steps_().length-1){S.setup=null;S.view={t:'albums'};S.back=[]}else S.setup++;if(steps_()[S.setup]==='apple'&&Apple.token)Apple.connect().catch(e=>console.error(e));shell();return 1},sback(){S.setup--;shell();return 1},
  pickdir(v){S.dir=v},signin(){if(S.auth!=='busy')signIn();return 1},
  signout(){S.auth='';S.signed=false;save();Apple.signOut().catch(console.error).then(()=>location.reload());return 1},again(){S.setup=0;S.panel=null;shell();return 1},
  win(v){call('window_action',{action:v});return 1},
  style(v){S.style=v;shell();return 1},
  acc(v){S.acc=v},setacc(v){S.acc=v},settheme(v){S.theme=v},pxart(){S.pxArt=!S.pxArt},rpc(){S.rpc=!S.rpc;announce()},
  settings(){if(S.dir==='compact')S.tab=S.tab==='settings'?'queue':'settings';else if(S.view.t!=='settings')go({t:'settings'});draw(true);return 1},theme(){S.theme=S.theme==='dark'?'light':'dark'},
  go(v){const [t,id]=v.split(':');go({t,id:id&&+id});draw(true);Moves.nav(v);return 1},
  back(){goBack();return 1},
  album(v){if(S.dir==='covers'){S.open=S.open===+v?null:+v;draw();const o=$('.open');if(o)o.scrollIntoView({block:'nearest'})}else{go({t:'album',id:+v});draw(true)}return 1},
  song(v){const [src,id,n]=v.split('|');if(src==='queue'){S.qi=+n;start()}else if(+id===cur().i)toggle();else{const l=idsOf(src);play(l,l.indexOf(+id))}},
  playall(v){withSongs(v,ids=>play(ids,0));return 1},shufall(v){withSongs(v,ids=>{S.shuffle=true;S.keep=true;play(mix(ids),0);S.keep=false});return 1},
  toggle(){toggle()},next(){step(1)},prev(){step(-1)},
  shuffle(){S.shuffle=!S.shuffle;if(S.shuffle)S.queue=[...S.queue.slice(0,S.qi+1),...mix(S.queue.slice(S.qi+1))];Player.requeue()},
  repeat(){S.repeat=!S.repeat;Player.requeue()},heart(v){const t=TRACKS[v],on=!S.liked.has(t.i);on?S.liked.add(t.i):S.liked.delete(t.i);if(Lib.on)Lib.rate(t,on);toast(on?'Added to Favorites':'Removed from Favorites')},like(){const t=cur(),i=t.i;if(t===NONE)return;S.liked.has(i)?S.liked.delete(i):S.liked.add(i);Moves.heart(S.liked.has(i));if(Lib.on)Lib.rate(t,S.liked.has(i))},
  panel(v){S.panel=S.panel===v?null:v},line(v){rested=0;seekTo(+v);tick()},sync(){S.sync=!S.sync},words(){S.words=!S.words},
  tab(v){S.tab=v;S.q='';draw(true);return 1},lib(v){S.lib=+v;draw(true);return 1},adding(){S.adding=!S.adding;draw();if(S.adding){$('.addbox').scrollIntoView({block:'nearest'});$('#addq').focus({preventScroll:true})}return 1},plist(v){S.addq='';S.plist=v==='favs'?v:+v;draw(true);return 1},libback(){S.lib=S.plist=null;draw(true);return 1},
  mini(){S.mini=!S.mini;shell();return 1},
  mnext(v){S.queue.splice(S.qi+1,0,+v);if(S.autoFrom!=null)S.autoFrom++;Player.requeue();toast('Playing next')},madd(v){if(S.autoFrom!=null&&S.autoFrom>S.qi)S.queue.splice(S.autoFrom++,0,+v);else S.queue.push(+v);Player.requeue();toast('Added to queue')},
  async martist(v){const t=TRACKS[v];if(!t||!Lib.on)return 1;if(S.cine)await Cine.toggle(false);
    try{const a=await Lib.artistFor(t);if(S.dir==='compact'){S.dir='sidebar';shell()}go({t:'artist',id:a.id});draw(true)}catch(e){console.error('artist',e);toast('Couldn\u2019t open that artist.')}return 1},
  async malbum(v){if(S.cine)await Cine.toggle(false);if(Lib.on)try{await Lib.findAlbum(TRACKS[v])}catch(e){console.error(e);toast('Couldn\u2019t open that album.');return 1}const a=TRACKS[v].al.ix;if(S.dir==='covers'){go({t:'albums'});S.open=a;draw();$('.open').scrollIntoView({block:'nearest'})}else if(S.dir==='compact'){S.tab='library';S.plist=null;S.lib=a;draw(true)}else{go({t:'album',id:a});draw(true)}return 1}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');$('#menu').hidden=true;if(b){const btn=b.classList.contains('btn')&&b.querySelector('svg')?b.dataset.act:null;if(!A[b.dataset.act](b.dataset.v))draw();save();if(btn)Moves.btn(btn)}});
document.addEventListener('contextmenu',e=>{const l=e.target.closest('[data-act=go][data-v^="list:"],[data-act=plist]:not([data-v=favs])');
  if(l){e.preventDefault();const i=l.dataset.v.replace('list:',''),p=LISTS[i],own=!Lib.on||p.local;openMenu([['editlist',i,own?'Edit name and icon':'Change icon'],...(own?[['dellist',i,'Delete playlist']]:p.linked?[['unshare',i,'Stop keeping in both']]:[])],e.clientX,e.clientY);return}
  const b=e.target.closest('[data-act=song]');if(!b)return;e.preventDefault();const [src,id]=b.dataset.v.split('|'),r=b.getBoundingClientRect(),t=TRACKS[id],pl=src.startsWith('p:')?src.slice(2):null;
  openMenu([['mnext',id,'Play next'],['madd',id,'Add to queue'],['pickl',id,'Add to playlist…'],['heart',id,S.liked.has(+id)?'Remove from Favorites':'Add to Favorites'],...(pl!=null&&(!Lib.on||LISTS[pl].local)?[['unlist',pl+'|'+id,'Remove from playlist']]:[]),...(Lib.on&&t.catId&&!Lib.songs.includes(+id)?[['keepsong',id,'Add to library']]:Lib.on&&Lib.local&&Lib.songs.includes(+id)?[['dropsong',id,'Remove from library']]:[]),['malbum',id,'Go to album'],...(Lib.on&&S.dir!=='compact'?[['martist',id,'Go to artist']]:[])],e.clientX||r.left+60,e.clientY||r.bottom)});
document.addEventListener('input',e=>{const t=e.target;
  if(t.classList.contains('seekbar')){S.drag=true;S.pos=+t.value;tick()}
  else if(t.id==='vol'){S.vol=+t.value;Player.volume(S.vol);showVol()}
  else if(t.id==='addq'){S.addq=t.value;put($('#addl'),addList(+t.closest('.addbox').dataset.l))}
  else if(t.id==='q'){const was=S.q.trim(),now=t.value.trim();if(S.dir!=='compact'){if(!was&&now)S.back.push({...here(),search:true});else if(was&&!now&&S.back.at(-1)?.search)S.back.pop()}S.q=t.value;S.n=120;S.open=null;if(S.dir==='compact')put($('#lib'),libList());else draw(true)}});
document.addEventListener('keydown',e=>{
  if($('#dlg').open||S.setup!=null)return;
  if(S.cine&&e.key==='Escape'){Cine.toggle(false);return}if(S.cine)Cine.wake();
  if(e.key==='Escape'){$('#menu').hidden=true;if(S.q&&S.back.at(-1)?.search)goBack();else if(S.q){S.q='';const q=$('#q');if(q)q.value='';draw(true)}else if(S.open!=null){S.open=null;draw()}}
  else if((e.ctrlKey||e.metaKey)&&e.key==='f'){const q=$('#q');if(q){e.preventDefault();q.focus()}}
  else if(e.key===' '&&!e.target.closest('input,button')){e.preventDefault();toggle();draw()}});
document.addEventListener('change',e=>{if(e.target.classList?.contains('seekbar')){S.drag=false;seekTo(+e.target.value)}save()});
const wire=()=>{
  let heard=-1;Player.onTime=s=>{if(s!==heard){if(s>0)Wait.set(false);heard=s}if(!S.drag){Clock.hear(s);tick()}if(S.fade)Player.volume(S.vol)};
  Player.onEnd=()=>{step(1);draw()};
  Player.onError=()=>{Wait.set(false);S.playing=false;announce();draw();toast(navigator.onLine?'This song won\u2019t play. Try another one.':'You\u2019re offline. Connect to play music.')};
  Player.onChange=()=>{announce();draw()};
  Player.volume(S.vol)};
// the back button on a mouse, and Alt+Left
document.addEventListener('mouseup',e=>{if(e.button===3&&S.setup==null){e.preventDefault();goBack()}});
document.addEventListener('keydown',e=>{if(e.altKey&&e.key==='ArrowLeft'&&S.setup==null){e.preventDefault();goBack()}});
document.addEventListener('wheel',e=>{if(e.target.closest('.lyr'))rested=performance.now()},{passive:true});
// scrolling over the volume turns it up and down
document.addEventListener('wheel',e=>{const v=e.target.closest('.vol')&&$('#vol');if(!v)return;e.preventDefault();v.value=S.vol-Math.sign(e.deltaY)*4;v.dispatchEvent(new Event('input',{bubbles:true}));save()},{passive:false});
// long lists fill in as you scroll
document.addEventListener('scroll',e=>{const m=e.target;if(m.id==='main'&&m.scrollHeight-m.scrollTop-m.clientHeight<1200&&S.n<Math.max(libSongs().length,S.liked.size,LISTS[S.view.id]?.ids?.length||0)){S.n+=120;draw()}},true);
if('mediaSession'in navigator)for(const[k,f]of[['play',()=>S.playing||toggle()],['pause',()=>S.playing&&toggle()],['nexttrack',()=>step(1)],['previoustrack',()=>step(-1)]])navigator.mediaSession.setActionHandler(k,()=>{f();draw()});
document.addEventListener('contextmenu',e=>{if(!e.target.closest('input'))e.preventDefault()});
wire();
// what the tray icon's menu calls
const fromTray=k=>{k==='play'?toggle():step(k==='next'?1:-1);draw()};
call('stay_in_background',{on:S.tray});
const remember=()=>{if(Lib.on&&cur()!==NONE)Lib.keepPlace()};
setInterval(()=>{if(S.playing)remember()},4000);addEventListener('pagehide',remember);
if(S.signed&&Apple.token){Lib.prepare();S.auth='busy';Apple.signedIn().then(ok=>{S.auth=ok?'ok':'';S.signed=ok;save();if(ok)Lib.start();else location.reload()}).catch(e=>{console.error(e);S.auth='';S.authMsg=e.message;S.playing=false;Wait.set(false);Lib.bootFailed=true;draw()})}
shell();
// a cover that won't load shouldn't leave a broken picture
document.addEventListener('error',e=>{const i=e.target;if(i.tagName==='IMG'&&!i.dataset.gone){i.dataset.gone=1;i.src=i.dataset.alt||NOART}},true);
setInterval(()=>{if(S.fade&&S.playing)Player.volume(S.vol)},60);
setTimeout(checkUpdate,5000);setInterval(checkUpdate,6*3600e3);

// The bars and David follow the music. Windows tells us how loud the app is; until it does, they just sway.
const Beat={level:null,at:0,top:.15,now:0,bars:[0,0,0,0],nod:0,on:false,
  hear(v){v=v/Math.max(.02,loud(S.vol)*ease());this.top=Math.max(.08,v,this.top*.997);this.level=Math.min(1,v/this.top);this.at=performance.now()},
  listen(){const on=S.playing;if(on===this.on||!window.__TAURI__)return;this.on=on;const c=new window.__TAURI__.core.Channel();c.onmessage=v=>this.hear(v);call('watch_level',{on,levels:c})},
  frame(t){requestAnimationFrame(n=>this.frame(n));this.listen();if(S.sync&&S.playing&&(S.cineLyrics||S.panel==='lyrics'||S.tab==='lyrics'))follow();const eq=document.querySelectorAll('.eq i'),ds=document.querySelectorAll('.david');const tape=$('.appi');if(!eq.length&&!ds.length&&!S.cine&&!tape)return;
    const real=this.level!=null&&t-this.at<400,x=t/1000,l=!S.playing?0:real?this.level**1.6:.5+.2*Math.sin(x*5.1)+.16*Math.sin(x*8.3+1);
    // each bar answers at its own speed, so one loudness still looks like four voices
    this.bars=this.bars.map((b,i)=>{const want=Wait.on?.34+.26*Math.sin(x*6.5-i*1.1):S.playing?Math.min(1,Math.max(.14,l*(.78+.34*Math.sin(x*[6.1,9.7,7.9,11.3][i]+i*1.7)))):.14;return b+(want-b)*(want>b?[.5,.34,.42,.28][i]:[.14,.2,.12,.17][i])});
    const cell=S.style==='pixel'?8:0;eq.forEach((e,i)=>{const h=this.bars[i%4];e.style.transform=`scaleY(${cell?Math.max(1,Math.round(h*cell))/cell:h.toFixed(3)})`});
    this.now=l;this.nod+=((S.playing?l:0)-this.nod)*.16;ds.forEach(d=>d.style.transform=`rotate(${(-1.4+this.nod*4.4).toFixed(2)}deg)`);if(tape)this.tape(tape,t);Cine.frame(t)},
  // the cassette: reels turn while a song plays, and it hops on the loud parts, one pixel at a time
  turn:0,tape(e,t){if(S.playing&&!Wait.on)this.turn+=.13;const k=Math.floor(this.turn)%8,x=[0,1,1,1,0,-1,-1,-1][k],y=[-1,-1,0,1,1,1,0,-1][k];
    if(e.k!==k||!e.set){e.k=k;e.set=true;e.querySelectorAll('.reel').forEach((d,i)=>{d.setAttribute('x',(i?11:4)+x);d.setAttribute('y',8+y)})}
    const hop=S.playing&&!Wait.on&&this.now>.62?-2:0;if(e.hop!==hop){e.hop=hop;e.style.transform=`translateY(${hop}px)`}}
};
if(!matchMedia('(prefers-reduced-motion:reduce)').matches)requestAnimationFrame(t=>Beat.frame(t));
