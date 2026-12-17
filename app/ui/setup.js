'use strict';
// First launch: theme, layout, Apple Music, Discord. Every choice applies right away.
const STEPS={look:'Pick your look',layout:'Pick a layout',apple:'Sign in to Apple Music',lists:'Your library',discord:'Show it on Discord'};
// the playlists question only makes sense once you're signed in
const steps_=()=>Object.keys(STEPS).filter(k=>k!=='lists'||S.auth==='ok');
const pickCard=(act,v,on,art,name,about)=>`<button class="card" data-act="${act}" data-v="${v}" aria-pressed="${on}"><span class="cardart art-${v}">${art}</span><b class="name-${v}">${name}</b><span class="dim">${about}</span></button>`;
// little drawings of each layout
const box=(x,y,w,h,o=.28)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="currentColor" opacity="${o}"/>`;
const tiles=(x,y,c,r,z,g)=>Array.from({length:c*r},(_,i)=>box(x+i%c*(z+g),y+Math.floor(i/c)*(z+g),z,z)).join('');
const sketch={
  sidebar:`<svg viewBox="0 0 160 100">${box(0,0,160,100,.07)}${box(6,8,30,5)}${box(6,18,24,4,.18)}${box(6,26,27,4,.18)}${box(6,34,20,4,.18)}<g>${tiles(46,8,4,2,23,5)}</g><rect x="58" y="82" width="84" height="11" rx="4" fill="var(--accent)"/></svg>`,
  covers:`<svg viewBox="0 0 160 100">${box(0,0,160,100,.07)}${box(8,6,24,4,.18)}${box(54,5,52,6)}${tiles(8,18,6,1,20,4.8)}<rect y="44" width="160" height="40" fill="var(--accent)"/>${tiles(8,44,0,0,0,0)}${box(0,88,160,12,.2)}</svg>`,
  compact:`<svg viewBox="0 0 160 100">${box(52,0,56,100,.07)}${box(58,6,44,44)}${box(58,55,26,4)}<circle cx="80" cy="70" r="6" fill="var(--accent)"/>${box(58,82,44,4,.18)}${box(58,90,44,4,.18)}</svg>`};
const seg=(act,val,opts,label)=>`<div class="seg" role="group" aria-label="${label}">${opts.map(([v,n])=>`<button data-act="${act}" data-v="${v}" aria-pressed="${val===v}">${n}</button>`).join('')}</div>`;
const swatches=()=>`<div class="sw" role="group" aria-label="Accent color">${Object.keys(ACC).map(k=>`<button data-act="setacc" data-v="${k}" style="--c:${ACC[k][+(S.theme==='dark')]}" aria-label="${k}" title="${k}" aria-pressed="${S.acc===k}"></button>`).join('')}</div>`;
const at=()=>steps_()[Math.min(S.setup,steps_().length-1)];
const stepArt=()=>S.style==='marble'?`<div class="sart">${statue(at()==='apple'?'apollo':'discus')}</div>`:`<div class="sart framed">${plArt({icon:at()==='apple'?'songs':'pad'})}</div>`;
const signBox=()=>S.auth==='ok'?`<p class="okay">${ic('check')}You\u2019re signed in.</p>`:`<button class="btn pri big" data-act="signin" data-v=""${S.auth==='busy'?' disabled':''}>${S.auth==='busy'?'Waiting for Apple\u2026':'Sign in'}</button>${S.auth==='busy'?'<p class="dim">Finish in the window Apple opened. It can take a minute after you click Allow.</p>':''}${S.authMsg?`<p class="bad" role="alert">${esc(S.authMsg)}</p>`:''}`;
// the same choices show up in setup and in Settings
const styleCards=()=>`${pickCard('style','clean',S.style==='clean','<img src="playlists/sun.jpg" alt="">','Clean','Simple and quiet')}${pickCard('style','pixel',S.style==='pixel',`<img src="${SCENE('sun')}" alt="">`,'Pixel','Everything in pixel art')}${MARBLE?pickCard('style','marble',S.style==='marble',david(),'Marble','Greek statues everywhere'):''}`;
const layoutCards=act=>[['sidebar','Sidebar','Library on the left'],['covers','Covers','A wall of albums'],['compact','Compact','A small window']].map(([v,n,d])=>pickCard(act,v,S.dir===v,sketch[v],n,d)).join('');
const libraryCards=()=>`${pickCard('plmode','apple',S.plMode==='apple',`<span class="stack">${['moon','gym','sun','heartf'].map(i=>plArt({icon:i})).join('')}</span>`,'Bring mine in','Your Apple Music library, kept in sync')}${pickCard('plmode','local',S.plMode==='local',`<span class="fresh">${ic('plus')}</span>`,'Start fresh','An empty library that only lives in this app')}`;
const screens={
  look:()=>`<div class="cards${MARBLE?"":" two"}">${styleCards()}</div>
    <div class="srow">${seg('settheme',S.theme,[['light','Light'],['dark','Dark']],'Appearance')}${swatches()}</div>`,
  layout:()=>`<div class="cards">${layoutCards('pickdir')}</div>`,
  apple:()=>`<div class="split"><div><p class="lead">Sign in with the Apple Account that has your Apple Music subscription. Apple handles your password, so this app never sees it.</p>${signBox()}</div>${stepArt()}</div>`,
  lists:()=>`<div class="cards two">${libraryCards()}</div><p class="dim">You can switch anytime in Settings. Nothing gets deleted either way.</p>`,
  discord:()=>`<div class="split"><div><p class="lead">Your friends see the song on your Discord profile while it plays, and it goes away when you pause.</p><div class="set"><span>Show what I\u2019m playing</span>${sw('rpc',S.rpc,'Show what I\u2019m playing on Discord')}</div>${discord()}</div>${stepArt()}</div>`};
const drawSetup=()=>{const all=steps_(),n=Math.min(S.setup,all.length-1),last=n===all.length-1;
  $('#setup').innerHTML=`<div class="sin"><header><h1>${STEPS[all[n]]}</h1></header><div class="sbody">${screens[all[n]]()}</div>
    <footer>${n?'<button class="btn" data-act="sback" data-v="">Back</button>':'<span></span>'}<span class="dots" role="img" aria-label="Step ${n+1} of ${all.length}">${all.map((_,i)=>`<i class="${i===n?'on':''}"></i>`).join('')}</span><button class="btn pri" data-act="snext" data-v="">${last?'Start listening':all[n]==='apple'&&S.auth!=='ok'?'Skip for now':'Continue'}</button></footer></div>`};
const signIn=async()=>{S.auth='busy';S.authMsg='';draw();
  try{await Apple.signIn();S.auth='ok';S.signed=true;save();Lib.start()}catch(e){S.auth='';S.authMsg=e.message}
  draw();save()};
