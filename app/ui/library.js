'use strict';
// The signed-in side: your Apple Music library, search, playlists, and full songs.
const NONE={i:-1,title:'Nothing playing',artist:'Pick a song to start',dur:0,al:{title:'',artist:'',art:''}};
const NOART='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#4a505b"/><path d="M16 27V13l12-2v13" fill="none" stroke="#a3abb7" stroke-width="2"/><circle cx="13.500" cy="27" r="3" fill="#a3abb7"/><circle cx="25.500" cy="24" r="3" fill="#a3abb7"/></svg>');
const artUrl=(u,z)=>u?u.replace('{w}',z).replace('{h}',z).replace('{c}','bb').replace('{f}','jpg'):NOART;

// Main color of a cover: the strongest hue, not the average, so it doesn't turn to mud.
const rgbOf=o=>{if(!o.rgb&&!o.looking&&o.art){o.looking=true;const im=new Image();im.crossOrigin='anonymous';
    im.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.drawImage(im,0,0,32,32);const d=g.getImageData(0,0,32,32).data,b={};let all=[0,0,0];
      for(let i=0;i<d.length;i+=4){const p=[d[i],d[i+1],d[i+2]],mx=Math.max(...p),w=mx-Math.min(...p);p.forEach((v,k)=>all[k]+=v/1024);if(!mx)continue;
        const h=w?Math.round(((mx===p[0]?(p[1]-p[2])/w+6:mx===p[1]?(p[2]-p[0])/w+2:(p[0]-p[1])/w+4)%6)*2)%12:0,e=b[h]||(b[h]=[0,0,0,0]);p.forEach((v,k)=>e[k]+=v*w);e[3]+=w}
      const e=Object.values(b).sort((x,y)=>y[3]-x[3])[0];o.rgb=e&&e[3]>6000?e.slice(0,3).map(v=>Math.round(v/e[3])):all.map(Math.round);draw()}catch(x){console.error('cover color',x)}};
    im.src=artUrl(o.art,64)}
  return o.rgb};

// A first guess at an icon from a playlist's name. You can change it by right-clicking the playlist.
const GUESS=[['gym',/gym|work ?out|lift|run|cardio|fitness/i],['moon',/night|late|drive|sleep|midnight|moon/i],['sun',/sun|summer|beach|morning|clean/i],['cloud',/rain|sad|cry|cloud|winter|chill/i],['cup',/coffee|cafe|caf\u00e9|study|focus|work/i],['pad',/game|gaming|boss/i],['heartf',/love|heart|crush|favou?rite/i],['fire',/fire|hype|party|banger|rage|hot|lit/i],['star',/star|best|top|hits|mix/i]];
const guess=n=>(GUESS.find(([,r])=>r.test(n))||['songs'])[0];

const Lib={
  on:false,boot:false,bootFailed:false,listsReady:false,
  // Two separate libraries: the real one, and one that never leaves this app. albums and songs point at whichever is in use.
  apple:{albums:[],songs:[],state:''},mine:{albums:[],songs:[],state:'ok'},albums:[],songs:[],get state(){return(this.local?this.mine:this.apple).state},get local(){return S.plMode==='local'},
  // whose favorites the heart changes: Apple Music's, or the ones that only live here
  get both(){return !this.local||!!S.favBoth},get looking(){return !!this.favBusy},trackAt:new Map(),albumAt:new Map(),found:new Map(),
  api(path,params,body,method){return Apple.kit.api.music(path,params,body!==undefined||method?{fetchOptions:{method:method||'POST',...(body?{body:JSON.stringify(body)}:{})}}:undefined).then(r=>r.data)},
  get store(){return Apple.kit.storefrontCountryCode||Apple.kit.storefrontId||'us'},
  // every page of a list, in order, a few at a time
  async all(path,params,each){
    const page=o=>this.api(path,{...params,limit:100,offset:o}).catch(e=>{if((e.status||e.httpStatus||e.data?.status)===404||/not.?found/i.test(`${e.errorCode||''} ${e.message||''}`))return{data:[]};throw e});
    const first=await page(0);each(first.data||[]);const total=first.meta?.total;
    if(total==null){let n=first,o=100;while(n.next){n=await page(o);each(n.data||[]);o+=100}return}
    for(let o=100;o<total;o+=400)(await Promise.all([0,100,200,300].filter(k=>o+k<total).map(k=>page(o+k)))).forEach(p=>each(p.data||[]))},

  album(r,song){const a=r.attributes,title=song?a.albumName||'Unknown album':a.name,art=a.artwork?.url||'';
    const key=title.toLowerCase()+'|'+(art?art.split('/').slice(-2,-1)[0]:a.artistName);let i=this.albumAt.get(key);
    if(i==null){i=ALBUMS.length;ALBUMS.push({ix:i,title,artist:a.artistName||'',year:'',art,ids:null});this.albumAt.set(key,i)}
    const al=ALBUMS[i];if(!song){al.artist=a.artistName||al.artist;al.year=(a.releaseDate||'').slice(0,4)||al.year;if(r.type==='library-albums'){al.libId=r.id;al.catId=al.catId||a.playParams?.catalogId}else al.catId=r.id}
    return al},
  track(r,al){const a=r.attributes;if(!a||!/songs$/.test(r.type))return null;
    const lib=r.type==='library-songs',twin=r.relationships?.catalog?.data?.[0],cat=lib?a.playParams?.catalogId||twin?.id||null:r.id,key=cat||r.id;
    // songs that sit in a playlist but not in your library come half empty; Apple's main copy fills in the rest
    if(twin?.attributes){a.durationInMillis=a.durationInMillis||twin.attributes.durationInMillis;a.artwork=a.artwork||twin.attributes.artwork;a.albumName=a.albumName||twin.attributes.albumName;a.playParams=a.playParams||twin.attributes.playParams}let i=this.trackAt.get(key);
    if(i==null){i=TRACKS.length;TRACKS.push({i,title:a.name,artist:a.artistName,dur:(a.durationInMillis||0)/1000,catId:cat,off:!a.playParams,al:al||this.album(r,true)});this.trackAt.set(key,i)}
    const t=TRACKS[i];if(lib)t.libId=r.id;if(!t.dur&&a.durationInMillis)t.dur=a.durationInMillis/1000;return i},
  tracks(list,al){return list.map(r=>this.track(r,al)).filter(i=>i!=null)},

  // Signed in last time: wait for the library, showing the song you left off on
  prepare(){this.boot=true;TRACKS.length=ALBUMS.length=LISTS.length=0;S.queue=[];S.qi=0;S.loaded=null;S.liked=new Set();
    try{const m=JSON.parse(localStorage.getItem('place')||'null');if(m?.songs?.length){S.queue=m.songs.map(x=>this.unpackSong(x)).filter(i=>i!=null);S.qi=Math.min(m.at,S.queue.length-1);S.pos=m.pos||0}}catch(e){console.error('last song',e)}},
  keepPlace(){const a=Math.max(0,S.qi-5);try{localStorage.setItem('place',JSON.stringify({songs:S.queue.slice(a,a+60).map(i=>this.packSong(i)),at:S.qi-a,pos:S.pos}))}catch(e){console.error('could not save your place',e)}},
  async start(){if(this.on)return;const back=this.boot,go=back&&S.playing;this.boot=false;
    if(!back){Player.pause();TRACKS.length=ALBUMS.length=LISTS.length=0;S.queue=[];S.qi=0;S.pos=0;S.loaded=null;S.liked=new Set()}S.playing=false;S.panel=null;if(S.tab==='lyrics')S.tab='queue';
    if(['album','list','artist'].includes(S.view.t))S.view={t:'albums'};S.back=[];S.open=S.lib=S.plist=null;
    this.on=true;Player=ApplePlayer;Player.attach(Apple.kit);wire();
    const s=Store.load(),m=s.mineLib||{};this.mine.albums=(m.albums||[]).map(a=>this.unpackAlbum(a));this.mine.songs=(m.songs||[]).map(x=>this.unpackSong(x));this.mine.liked=new Set((s.mineLiked||[]).map(x=>this.unpackSong(x)));this.apple.liked=new Set();
    this.use();if(go)toggle(),draw()},
  // show the library for the current setting, loading the Apple Music one the first time it's needed
  use(){const at=this.local?this.mine:this.apple;this.albums=at.albums;this.songs=at.songs;S.liked=(this.both?this.apple:this.mine).liked;S.n=120;this.found.clear();TRACKS.forEach(t=>t.asked=false);
    this.lists();if(!this.local&&!['loading','ok'].includes(at.state))this.loadApple();draw()},
  async loadApple(){const at=this.apple;at.state='loading';at.albums.length=at.songs.length=0;const show=()=>{if(!this.local)draw()};
    try{await this.all('/v1/me/library/albums',{},p=>{const first=!at.albums.length;p.filter(r=>r.attributes).forEach(r=>at.albums.push(this.album(r).ix));if(first)S.arrive=true;show()});
      await this.all('/v1/me/library/songs',{},p=>{at.songs.push(...this.tracks(p));if(S.view.t==='songs'||at.songs.length<=100)show()});at.state='ok'}
    catch(e){console.error('library',e);at.state='error'}draw()},
  blank(){if(this.boot&&this.bootFailed)return empty('Couldn\u2019t reach Apple Music',`${esc(S.authMsg)}<br><button class="btn pri" style="margin-top:16px" data-act="retry" data-v="">Try again</button>`);return this.boot||this.state==='loading'?(S.view.t==='songs'?loadRows:loadGrid):this.state==='error'?empty('Couldn\u2019t load your library','Check your internet, then close the app and open it again.'):empty('Nothing here yet','Search for music, then right-click it and choose Add to library.')},

  // songs inside an album or playlist
  need(o){return o.busy||(o.busy=(async()=>{try{let ids=[];
      const own=o.libId&&!(this.local&&o.catId);
      if(o.libId||o.catId){if(own)await this.all(`/v1/me/library/albums/${o.libId}/tracks`,{},p=>ids.push(...this.tracks(p,o)));
        if(!ids.length&&o.catId){const r=await this.api(`/v1/catalog/${this.store}/albums/${o.catId}`);ids=this.tracks(r.data[0].relationships.tracks.data,o)}}
      else{const path=`/v1/me/library/playlists/${o.id}/tracks`;try{await this.all(path,{include:'catalog'},p=>ids.push(...this.tracks(p)))}catch(e){Trouble.note('playlist with catalog',e);ids=[];await this.all(path,{},p=>ids.push(...this.tracks(p)))}}
      o.ids=ids;o.err=false;S.arrive=true;if(o.ix!=null)this.popular(o)}catch(e){console.error('songs',e);o.err=true}
    o.busy=null;draw();if(o.err)setTimeout(()=>{o.err=false},1500)})())},
  // Stars the album's most popular songs: the best three that are also among the artist's top songs
  async popular(al){try{const first=al.ids.map(i=>TRACKS[i]).find(t=>t.catId);if(!first||al.ids.length<4)return;
      const key=(al.artist||first.artist).toLowerCase(),plain=n=>n.toLowerCase().replace(/\s*[([](feat|with)\b.*$/,'').trim();let top=this.tops.get(key);
      if(!top){const s=await this.api(`/v1/catalog/${this.store}/songs/${first.catId}`,{include:'artists'}),id=s.data[0].relationships.artists.data[0]?.id;if(!id)return;
        top=(await this.api(`/v1/catalog/${this.store}/artists/${id}/view/top-songs`,{limit:50})).data.map(x=>({id:x.id,name:plain(x.attributes.name)}));this.tops.set(key,top)}
      const rank=t=>top.findIndex(x=>x.id===t.catId||x.name===plain(t.title));
      al.hot=new Set(al.ids.map(i=>[i,rank(TRACKS[i])]).filter(x=>x[1]>=0).sort((a,b)=>a[1]-b[1]).slice(0,3).map(x=>x[0]));draw()}catch(e){console.error('popular songs',e)}},
  tops:new Map(),
  // Artist pages. The artist comes from Apple's own link on the song, or the closest name when the song has none.
  artists:new Map(),artistOf:new Map(),
  async artistFor(t){const name=by(t).split(/,| & | feat\.? /i)[0].trim(),key=t.catId||name.toLowerCase();let id=this.artistOf.get(key);
    if(!id&&t.catId)id=(await this.api(`/v1/catalog/${this.store}/songs/${t.catId}/artists`).catch(()=>null))?.data?.[0]?.id;
    if(!id)id=(await this.api(`/v1/catalog/${this.store}/search`,{term:name,types:'artists',limit:1})).results?.artists?.data?.[0]?.id;
    if(!id)throw new Error('no artist');this.artistOf.set(key,id);
    if(!this.artists.has(id))this.artists.set(id,{id,name,art:'',songs:null,albums:[],singles:[]});return this.artists.get(id)},
  async artist(a){if(a.busy||a.songs||a.err)return;a.busy=true;
    try{const r=(await this.api(`/v1/catalog/${this.store}/artists/${a.id}`,{views:'top-songs,full-albums,singles'})).data[0],v=k=>r.views?.[k]?.data||[];
      a.name=r.attributes.name;a.art=r.attributes.artwork?.url||'';a.genre=r.attributes.genreNames?.[0]||'';a.albums=v('full-albums').map(x=>this.album(x));a.singles=v('singles').map(x=>this.album(x)).filter(x=>!a.albums.includes(x));a.songs=this.tracks(v('top-songs'));S.arrive=true}
    catch(e){console.error('artist',e);a.err=true;setTimeout(()=>{a.err=false},4000)}
    a.busy=false;draw()},
  async findAlbum(t){const al=t.al;if(al.libId||al.catId||al.ids)return;
    const r=await this.api(t.catId?`/v1/catalog/${this.store}/songs/${t.catId}/albums`:`/v1/me/library/songs/${t.libId}/albums`);const f=r.data[0];
    if(f.type==='library-albums')al.libId=f.id;else al.catId=f.id;al.artist=f.attributes?.artistName||al.artist;al.year=(f.attributes?.releaseDate||'').slice(0,4)},

  // another way to play a song that Apple just refused: its main copy, the same recording elsewhere, or the closest match
  async another(t){const tried=t.tried=t.tried||new Set([ApplePlayer.name(t)]),ok=x=>x&&!tried.has(x),get=p=>this.api(...p).then(r=>r.data||r.results?.songs?.data||[]).catch(()=>[]);let id=null;
    if(t.libId&&t.libId.startsWith('i.'))id=(await get([`/v1/me/library/songs/${t.libId}/catalog`]))[0]?.id;
    if(!ok(id)&&t.catId)id=(await get([`/v1/catalog/${this.store}/songs`,{'filter[equivalents]':t.catId}])).map(x=>x.id).find(ok);
    if(!ok(id)){const plain=s=>s.toLowerCase().replace(/\s*[([](feat|with)\b.*$/,'').trim(),r=await get([`/v1/catalog/${this.store}/search`,{term:`${t.title} ${by(t)}`,types:'songs',limit:10}]);
      id=r.find(x=>ok(x.id)&&x.attributes.playParams&&plain(x.attributes.name)===plain(t.title)&&x.attributes.artistName.toLowerCase().includes(by(t).toLowerCase().split(/,| & /)[0])&&(!t.dur||Math.abs(x.attributes.durationInMillis/1000-t.dur)<4))?.id}
    if(!ok(id)&&t.catId&&t.libId?.startsWith('i.')&&ok(t.libId))id=t.libId;
    if(!ok(id))return false;tried.add(id);t.alt=id;Trouble.note(`trying another copy of "${t.title}"`);return true},

  // search: yours first, then all of Apple Music
  find(text){const q=text.trim().toLowerCase(),hit=this.found.get(q);if(hit)return hit;clearTimeout(this.wait);this.wait=setTimeout(()=>this.search(q),250);
    // still typing the same thing: keep showing the last results, faded, instead of blanking the page
    const w=this.last&&(q.startsWith(this.last.q)||this.last.q.startsWith(q))?this.last.out:null;return{busy:true,was:!!w,albums:w?w.albums:[],songs:w?w.songs:[]}},
  async search(q){let out;try{const r=(await this.api(`/v1/catalog/${this.store}/search`,{term:q,types:'songs,albums',limit:25})).results||{},mine=this.songs.filter(i=>(TRACKS[i].title+' '+by(TRACKS[i])).toLowerCase().includes(q)).slice(0,5);
      out={albums:(r.albums?.data||[]).map(a=>this.album(a)),songs:[...new Set([...mine,...this.tracks(r.songs?.data||[])])]}}
    catch(e){console.error('search',e);out={err:true,albums:[],songs:[]};setTimeout(()=>this.found.delete(q),3000)}
    if(this.found.size>60)this.found.clear();this.found.set(q,out);const blank=!this.last;this.last=out.err?null:{q,out};
    if(S.dir==='compact'&&$('#lib')&&S.q.trim().toLowerCase()===q)put($('#lib'),libList());else if([S.q,S.addq].some(t=>t.trim().toLowerCase()===q)){if(blank||!$('#main .stale'))S.arrive=true;draw()}},

  // playlists: Apple's, or ones that only live in this app
  async lists(){LISTS.length=0;this.listsReady=false;const mode=S.plMode;
    if(mode==='local'){(Store.load().linked||[]).forEach(p=>LISTS.push({...p,icon:S.icons[p.id]||guess(p.name),linked:true,ids:null}));(Store.load().mine||[]).forEach(p=>LISTS.push(this.unpack(p)));this.listsReady=true;draw();return}
    draw();try{await this.all('/v1/me/library/playlists',{},p=>{if(S.plMode!==mode)return;p.filter(r=>r.attributes).forEach(r=>{const a=r.attributes;LISTS.push(this.appleList(r))});draw()});this.listsReady=true}
    catch(e){console.error('playlists',e);toast('Couldn\u2019t load your playlists.')}},
  appleList(r){const a=r.attributes;return{id:r.id,name:a.name||'Untitled',icon:S.icons[r.id]||guess(a.name||''),art:a.artwork?.url||'',canEdit:!!a.canEdit,ids:null}},
  // bringing an Apple Music playlist into the fresh library: shared by both, or a separate copy
  async choices(){const out=[];await this.all('/v1/me/library/playlists',{},p=>p.filter(r=>r.attributes).forEach(r=>out.push(this.appleList(r))));return out.filter(p=>!LISTS.some(l=>l.id===p.id))},
  async bring(p,share){if(share){LISTS.unshift({...p,linked:true});return 0}
    await this.need(p);if(!p.ids)throw new Error('no songs');LISTS.push({id:'here-'+Date.now(),name:p.name,icon:p.icon,local:true,canEdit:true,ids:[...p.ids]});return LISTS.length-1},
  packSong(i){const t=TRACKS[i],a=t.al;return{title:t.title,artist:t.artist,dur:t.dur,catId:t.catId,libId:t.libId,album:a.title,by:a.artist,art:a.art}},
  unpackSong(s){return this.track({id:s.catId||s.libId,type:s.catId?'songs':'library-songs',attributes:{name:s.title,artistName:s.artist,durationInMillis:s.dur*1000,albumName:s.album,artwork:{url:s.art},playParams:{catalogId:s.catId}}})},
  packAlbum(i){const a=ALBUMS[i];return{title:a.title,artist:a.artist,year:a.year,art:a.art,catId:a.catId}},
  unpackAlbum(a){return this.album({id:a.catId,type:'albums',attributes:{name:a.title,artistName:a.artist,releaseDate:a.year,artwork:{url:a.art}}}).ix},
  pack:p=>({id:p.id,name:p.name,icon:p.icon,songs:p.ids.map(i=>Lib.packSong(i))}),
  unpack(p){return{id:p.id,name:p.name,icon:p.icon,local:true,canEdit:true,ids:p.songs.map(s=>this.unpackSong(s)).filter(i=>i!=null)}},
  // what gets remembered for the library that only lives here
  saved(){return{mineLib:{albums:this.mine.albums.map(i=>this.packAlbum(i)),songs:this.mine.songs.map(i=>this.packSong(i))},mineLiked:[...this.mine.liked].map(i=>this.packSong(i)),...(this.local&&this.listsReady?{mine:LISTS.filter(p=>p.local).map(this.pack),linked:LISTS.filter(p=>p.linked).map(({id,name,art,canEdit})=>({id,name,art,canEdit}))}:{})}},
  ref:t=>t.catId?{id:t.catId,type:'songs'}:{id:t.libId,type:'library-songs'},
  async newList(p){if(S.plMode==='local')return{...p,id:'here-'+Date.now(),local:true,canEdit:true};
    const r=await this.api('/v1/me/library/playlists',{},{attributes:{name:p.name},relationships:{tracks:{data:p.ids.map(i=>this.ref(TRACKS[i]))}}});const id=r.data[0].id;S.icons[id]=p.icon;return{...p,id,art:'',canEdit:true}},
  addTo(p,i){this.api(`/v1/me/library/playlists/${p.id}/tracks`,{},{data:[this.ref(TRACKS[i])]}).catch(e=>{console.error('add to playlist',e);if(p.ids)p.ids=p.ids.filter(x=>x!==i);draw();toast(`Couldn\u2019t add it to ${p.name}. Try again.`)})},
  async keep(kind,o){try{if(!this.local)await this.api('/v1/me/library',{[`ids[${kind}]`]:o.catId},undefined,'POST');
      const into=this.local?this.mine:this.apple,add=(l,x)=>{if(!l.includes(x))l.unshift(x)};
      if(kind==='songs')add(into.songs,o.i);else{add(into.albums,o.ix);if(!o.ids)await this.need(o);[...(o.ids||[])].reverse().forEach(i=>add(into.songs,i))}
      draw();save();toast('Added to your library')}
    catch(e){console.error('add to library',e);toast('Couldn\u2019t add it. Try again.')}},
  // only the library that lives here can remove things; Apple doesn't let other apps do that
  drop(kind,o){const cut=(l,x)=>{const i=l.indexOf(x);if(i>=0)l.splice(i,1)};if(kind==='songs')cut(this.mine.songs,o.i);else{cut(this.mine.albums,o.ix);(o.ids||[]).forEach(i=>cut(this.mine.songs,i))}toast('Removed from your library')},

  // hearts, and the artist's picture for Discord, looked up once per song
  // Apple only says whether a given song is a favorite, so ask about the whole library once, a hundred at a time
  favorites(force){if(this.looked||!force&&(!this.both||this.wait>Date.now()))return Promise.resolve();return this.favBusy||(this.favBusy=this.scan().finally(()=>{this.favBusy=null}))},
  async scan(){
    try{if(this.apple.state!=='ok'){if(!this.local||this.apple.state==='loading')return;await this.loadApple();if(this.apple.state!=='ok')throw new Error('library')}
      const ids=this.apple.songs.filter(i=>TRACKS[i].catId);for(let k=0;k<ids.length;k+=100){const part=ids.slice(k,k+100);
        const r=await this.api('/v1/me/ratings/songs',{ids:part.map(i=>TRACKS[i].catId).join(',')}).catch(e=>{if((e.status||e.data?.status)===404||/not.?found/i.test(`${e.errorCode||''} ${e.message||''}`))return null;throw e});
        const yes=new Set((r?.data||[]).filter(x=>x.attributes?.value===1).map(x=>x.id)),had=this.apple.liked.size;part.forEach(i=>{if(yes.has(TRACKS[i].catId))this.apple.liked.add(i)});if(this.apple.liked.size!==had&&this.both)draw()}
      this.looked=true}catch(e){console.error('favorites',e);this.wait=Date.now()+5000}
    setTimeout(draw)},
  // Bringing Apple Music favorites into the library that lives here. A copy goes its own way: the heart only changes
  // this app. Kept in both, the heart is the Apple Music favorite, and hearts made here join it.
  async favBring(share){await this.favorites(true);if(!this.looked)throw new Error('favorites');const theirs=this.apple.liked,mine=this.mine.liked;
    if(!share){const had=mine.size;[...theirs].forEach(i=>mine.add(i));return mine.size-had}
    const news=[...mine].filter(i=>!theirs.has(i));news.forEach(i=>theirs.add(i));S.favBoth=true;S.liked=theirs;news.forEach(i=>this.rate(TRACKS[i],true));return theirs.size},
  favStop(){this.apple.liked.forEach(i=>this.mine.liked.add(i));S.favBoth=false;S.liked=this.mine.liked},
  rate(t,on){if(!this.both)return;const p=t.catId?`/v1/me/ratings/songs/${t.catId}`:`/v1/me/ratings/library-songs/${t.libId}`;
    this.api(p,{},on?{type:'rating',attributes:{value:1}}:undefined,on?'PUT':'DELETE').catch(e=>{console.error('favorite',e);const l=this.apple.liked;on?l.delete(t.i):l.add(t.i);draw();toast('Couldn\u2019t save that. Try again.')})},
  // waits until you settle on a song, so skipping around doesn't flood Apple
  about(t){clearTimeout(this.later);if(!t.asked&&t.catId)this.later=setTimeout(()=>{if(cur()===t)this.lookUp(t)},1200)},
  lookUp(t){t.asked=true;
    if(this.both)this.api(`/v1/me/ratings/songs/${t.catId}`).then(r=>{if(r.data?.[0]?.attributes?.value===1){this.apple.liked.add(t.i);if(cur()===t)draw()}}).catch(()=>{});
    this.api(`/v1/catalog/${this.store}/songs/${t.catId}`,{include:'artists'}).then(r=>{const u=r.data?.[0]?.relationships?.artists?.data?.[0]?.attributes?.artwork?.url;if(u){t.face=artUrl(u,256);if(cur()===t){announce();if(S.view.t==='settings'||S.tab==='settings')draw()}}}).catch(e=>console.error('artist picture',e))}
};

// Full songs. The app's own queue is the truth; Apple's player gets the next 25 so songs flow without gaps.
const ApplePlayer={
  kit:null,turn:0,busy:false,dirty:true,end:0,chain:Promise.resolve(),
  onTime(){},onEnd(){},onError(){},onChange(){},
  attach(kit){this.kit=kit;const on=(n,f)=>kit.addEventListener(n,f),free=()=>!this.busy&&!this.dirty;
    on('playbackTimeDidChange',()=>{if(!free())return;const t=cur(),d=kit.currentPlaybackDuration;
      // Apple leaves the length off some library songs; the player knows it once the song is loaded
      if(t!==NONE&&!t.dur&&d>0&&this.is(kit.nowPlayingItem,t)){t.dur=d;this.onChange()}
      this.onTime(kit.currentPlaybackTime);});
    on('nowPlayingItemDidChange',()=>this.sync());on('queueItemsDidChange',()=>this.absorb());
    on('mediaPlaybackError',e=>{if(free())this.refused(e)});
    on('playbackStateDidChange',e=>{const P=MusicKit.PlaybackStates;if(!free())return;
      if(e.state===P.waiting||e.state===P.stalled){if(S.playing)Wait.set(true)}else if(e.state===P.completed)this.onEnd();else if(e.state===P.playing&&!S.playing||e.state===P.paused&&S.playing){S.playing=e.state===P.playing;if(!S.playing)Wait.set(false);this.onChange()}})},
  // only the newest request matters, so mashing Next never piles up
  run(fn){const my=++this.turn;this.busy=true;
    this.chain=this.chain.then(()=>my===this.turn?fn():0).catch(e=>{if(my===this.turn)this.refused(e)}).then(()=>{if(my===this.turn){this.busy=false;this.sync()}})},
  name:t=>t.alt||t.catId||t.libId,
  is(item,t){return!!item&&[item.id,item.attributes?.playParams?.catalogId,item.attributes?.playParams?.id].some(x=>x&&(x===t.catId||x===t.libId||x===t.alt))},
  // Not every error is the end: sometimes the song starts anyway, and sometimes another copy of it plays fine
  async refused(e){const t=cur(),at=this.kit.currentPlaybackTime;Trouble.note(`"${t.title}" (${t.alt?'other copy':t.catId?'main':'library only'})`,e);
    if(!navigator.onLine){this.onError(e);return}
    await new Promise(r=>setTimeout(r,1200));if(cur()!==t)return;
    if(this.kit.isPlaying&&this.kit.currentPlaybackTime!==at&&this.is(this.kit.nowPlayingItem,t)){Trouble.note('it played after all');S.playing=true;this.onChange();return}
    if((t.fails=(t.fails||0)+1)<4&&await Lib.another(t)&&cur()===t){this.dirty=true;S.playing=true;this.play();return}
    if(cur()===t){t.fails=0;this.dirty=true;this.onError(e)}},
  from:0,load(){this.dirty=true;this.from=0},
  play(){this.run(async()=>{const k=this.kit;
    if(this.dirty){const next=k.queue?.items?.[k.nowPlayingItemIndex+1];
      if(next&&this.is(next,cur()))await k.skipToNextItem();
      else{this.end=S.qi+25;k.autoplayEnabled=false;const line=S.queue.slice(S.qi,this.end).map(i=>this.name(TRACKS[i]));
        const startTime=this.from||undefined;this.from=0;
        try{await k.setQueue({songs:line,startTime})}catch(e){if(line.length<2)throw e;Trouble.note('line-up',e);await k.setQueue({songs:line.slice(0,1),startTime});await k.playNext({songs:line.slice(1)}).catch(x=>Trouble.note('rest of line-up',x))}
        // Apple quietly leaves out songs it can't find; don't let the next one start under this one's name
        if(!this.is(k.queue.items[0],cur()))throw new Error('Apple left this song out')}
      this.dirty=false;this.auto()}
    if(!k.isPlaying)await k.play()})},
  pause(){if(this.kit)this.run(()=>this.kit.pause())},
  seek(s){if(!this.dirty)this.chain=this.chain.then(()=>this.kit.seekToTime(s)).catch(e=>console.error('seek',e))},
  volume(v){if(this.kit)this.kit.volume=loud(v)*ease()},
  // songs after this one changed: swap out what Apple has lined up
  // AutoPlay is Apple's own. It only starts once the player holds the end of our queue.
  auto(){const on=S.autoplay&&!S.repeat&&this.end>=S.queue.length;if(this.kit.autoplayEnabled!==on)this.kit.autoplayEnabled=on},
  // songs AutoPlay lined up join our queue, so they show in Up next
  absorb(){if(this.dirty||this.busy||!this.kit.autoplayEnabled)return;const ahead=S.queue.slice(S.qi+1).map(i=>TRACKS[i]);let n=0;
    for(const it of this.kit.queue.items.slice(this.kit.nowPlayingItemIndex+1)){if(!it.attributes?.name||ahead.some(t=>this.is(it,t)))continue;const i=Lib.track({id:it.id,type:'songs',attributes:{...it.attributes,playParams:it.attributes.playParams||{}}});if(i==null)continue;if(S.autoFrom==null)S.autoFrom=S.queue.length;S.queue.push(i);ahead.push(TRACKS[i]);n++}
    if(n){this.end=S.queue.length;draw()}},
  requeue(){if(this.dirty)return;this.kit.autoplayEnabled=false;const rest=S.queue.slice(S.qi+1,S.qi+26);this.end=S.qi+1+rest.length;if(rest.length)this.chain=this.chain.then(()=>this.kit.playNext({songs:rest.map(i=>this.name(TRACKS[i]))},true)).catch(e=>console.error('queue',e));this.chain=this.chain.then(()=>this.auto())},
  // Apple moved to the next song by itself: catch up
  sync(){if(this.busy||this.dirty)return;const it=this.kit.nowPlayingItem;if(!it)return;
    if(!this.is(it,cur())){let n=S.queue.findIndex((i,k)=>k>S.qi&&this.is(it,TRACKS[i]));if(n<0)n=S.queue.findIndex(i=>this.is(it,TRACKS[i]));if(n>=0){S.qi=n;S.pos=0;S.loaded=cur().i;this.onChange()}}
    if(this.end<S.queue.length&&S.qi>=this.end-3){const more=S.queue.slice(this.end,this.end+25);this.end+=25;this.chain=this.chain.then(()=>this.kit.playLater({songs:more.map(i=>this.name(TRACKS[i]))})).then(()=>this.auto()).catch(e=>console.error('queue',e))}this.absorb()},
  get length(){return cur().dur}
};

// Lyrics come from LRCLIB, a free community library. It gets the song's name, artist, album and length, nothing about you.
const Words={
  // Timed lines, with backing vocals split off. LRCLIB marks them with (parentheses) and only times whole lines, so a
  // backing part inside a line is placed by where it sits in the words; one on its own line keeps its real time.
  // Nothing says when each word is sung, so it's worked out: syllables per word, at the speed this song's own lines go by.
  beats(w){const s=w.normalize('NFD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');if(!s)return .3;if(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u1100-\u11ff]/.test(s))return Math.max(1,[...w.replace(/[^\p{L}\p{N}]/gu,'')].length);
    if(!/[a-z]/.test(s))return Math.max(1,s.length/2.5);return Math.max(1,(s.replace(/([^aeiouyl])e$/,'$1').match(/[aeiouy]+/g)||[]).length)},
  rest:w=>/[,;:.?!\u2026\u2014]['"\u2019\u201d]?$/.test(w)?.6:0,
  length(w){return w.split(/\s+/).filter(Boolean).reduce((a,x)=>a+this.beats(x)+this.rest(x),0)||1},
  timed(raw,dur){const L=raw.split('\n').map(x=>x.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/)).filter(Boolean).map(m=>({t:+m[1]*60+ +m[2],text:m[3].trim()})).sort((a,b)=>a.t-b.t);
    const speeds=L.slice(0,-1).map((x,i)=>[L[i+1].t-x.t,this.length(x.text),x.text]).filter(([g,n,w])=>w&&n>=3&&g>.4).map(([g,n])=>g/n).sort((a,b)=>a-b);
    const speed=speeds.length<5?.3:Math.max(.1,Math.min(.8,speeds[Math.floor(speeds.length*.45)]));
    // a line that nearly fills its time is stretched to fit; one with a long gap after it ends when the singing would
    const sung=(w,room)=>{const d=this.length(w)*speed;return Math.max(.35,Math.min(room*.95,room<d*1.5?Math.max(d,room*.85):d))};
    L.forEach((x,i)=>{x.echo=i>0&&/^\(.+\)$/.test(x.text)&&!/\).+\(/.test(x.text)});
    return L.map((x,i)=>{const next=L[i+1]?.t??(dur||x.t+6),lead=x.echo?next:L.slice(i+1).find(y=>!y.echo)?.t??(dur||x.t+6);const o={...x,end:Math.max(x.echo?next:lead,x.t+.3)};
      if(x.echo)o.text=x.text.slice(1,-1);
      else{const inside=[...x.text.matchAll(/\(([^()]+)\)/g)];if(inside.length){const rest=x.text.replace(/\s*\([^()]+\)/g,'').trim();if(rest){const all=sung(x.text,next-x.t),at=x.t+all*inside[0].index/x.text.length,w=inside.map(m=>m[1]).join(' ');o.back={text:w,t:at,end:o.end,sung:sung(w,Math.max(.5,next-at))};o.text=rest}}}
      o.sung=sung(o.text,next-x.t);return o})},
  of(t){if(!t.ly){t.ly={busy:true};this.load(t)}return t.ly},
  async load(t){const get=async(p,q)=>{const r=await fetch(`https://lrclib.net/api/${p}?`+new URLSearchParams(q),{headers:{'Lrclib-Client':`cmf music v${VERSION}`}});if(r.status===404)return null;if(!r.ok)throw new Error('HTTP '+r.status);return r.json()};
    const name=t.title.replace(/\s*[([](feat|with)\b.*$/i,''),who=by(t);
    try{let l=await get('get',{track_name:name,artist_name:who,album_name:t.al.title,duration:Math.round(t.dur)});
      if(!l||!l.plainLyrics&&!l.instrumental)l=((await get('search',{track_name:name,artist_name:who.split(/,| & /)[0]}))||[]).find(x=>(x.plainLyrics||x.instrumental)&&Math.abs(x.duration-t.dur)<5);
      const lines=this.timed(l?.syncedLyrics||'',t.dur);
      t.ly=l?.plainLyrics?{text:l.plainLyrics.trim(),lines:lines.length>3?lines:null}:{none:true,instrumental:!!l?.instrumental}}
    catch(e){console.error('lyrics',e);t.ly={err:true};setTimeout(()=>{if(t.ly.err)t.ly=null},4000)}
    if(cur()===t)draw()}
};

// What went wrong lately, so it can be copied from Settings. Names of songs and errors only, never the sign-in.
const Trouble={log:[],note(what,e){const m=`${new Date().toLocaleTimeString('en-GB')}  ${what}${e?': '+[e.name,e.errorCode||e.reason,e.message,e.status].filter((x,i,a)=>x&&a.indexOf(x)===i).join(' / '):''}`.replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g,'[token]');this.log.push(m);if(this.log.length>150)this.log.shift();if(e)console.warn(m)},
  report(){return[`cmf music ${VERSION}, ${S.style}, ${S.dir}, ${Lib.on?(Lib.local?'fresh library':'Apple library'):'signed out'}`,navigator.userAgent,...this.log].join('\n')}};
