'use strict';
if(/Mac/.test(navigator.platform))document.documentElement.classList.add('mac');
// Everything that isn't drawing: sound, Windows, Discord, and remembering settings.
const VERSION='0.2.10';
// Marble is a private style. It isn't part of the app: main.rs says where its files are when this PC has them.
const MARBLE=window.MARBLE||'';
if(MARBLE){const l=document.createElement('link');l.rel='stylesheet';l.href=MARBLE+'marble.css';document.querySelector('link[href="app.css"]').before(l)}
const ask=(cmd,args)=>window.__TAURI__?window.__TAURI__.core.invoke(cmd,args):Promise.resolve('');
const call=(cmd,args)=>window.__TAURI__?window.__TAURI__.core.invoke(cmd,args).catch(e=>console.error(cmd,e)):Promise.resolve();

const Store={
  load(){try{return JSON.parse(localStorage.getItem('music')||'{}')}catch{return{}}},
  save(o){try{localStorage.setItem('music',JSON.stringify(o))}catch(e){console.error('could not save',e)}}
};

// Plays 30-second previews of the sample library, for when nobody is signed in.
// ApplePlayer in library.js has the same shape and takes over after sign-in.
// Ears hear loudness on a curve, so the slider does too: halfway should sound half as loud.
const loud=v=>(v/100)**3;
let Player={
  audio:new Audio(),onTime(){},onEnd(){},onError(){},
  load(track){this.audio.src=track.preview||'';this.audio.currentTime=0},
  play(){return this.audio.play().catch(e=>{if(e.name!=='AbortError')this.onError(e)})},
  pause(){this.audio.pause()},
  seek(s){this.audio.currentTime=s},
  requeue(){},
  volume(v){this.audio.volume=loud(v)*ease()},
  get length(){return Number.isFinite(this.audio.duration)?this.audio.duration:30}
};
Player.audio.preload='auto';
Player.audio.addEventListener('timeupdate',()=>Player.onTime(Player.audio.currentTime));
Player.audio.addEventListener('ended',()=>Player.onEnd());

// Apple Music sign-in. The token comes from token.txt next to the app, handed over by main.rs.
const Apple={
  token:window.DEV_TOKEN||'',kit:null,
  within:(p,ms,msg)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error(msg)),ms))]),
  async connect(){
    if(this.kit)return this.kit;
    if(!this.token)throw new Error('This copy of the app isn\u2019t set up for Apple Music yet.');
    if(!window.MusicKit)await this.within(new Promise((ok,no)=>{document.addEventListener('musickitloaded',ok,{once:true});
      const s=document.createElement('script');s.src='https://js-cdn.music.apple.com/musickit/v3/musickit.js';s.onerror=()=>no(new Error('Couldn\u2019t reach Apple Music. Check your internet and try again.'));document.head.append(s)}),30000,'Apple Music took too long to answer. Try again.');
    return this.kit=await MusicKit.configure({developerToken:this.token,app:{name:'cmf music',build:VERSION}})},
  async signIn(){const k=await this.connect();
    try{await this.within(k.authorize(),150000,'Apple didn\u2019t finish signing you in. Try again.')}
    catch(e){console.error('sign-in',e);throw new Error(/AUTHORIZATION_ERROR|unauthorized/i.test(`${e.name} ${e.errorCode} ${e.message}`)?'Apple turned down the sign-in. Try again.':e.message||'Sign-in didn\u2019t work. Try again.')}
    if(!k.isAuthorized)throw new Error('The sign-in window closed before it finished. Try again.')},
  async signedIn(){return(await this.connect()).isAuthorized},
  async signOut(){await(await this.connect()).unauthorize()}
};

// Apple's sign-in page names the app after its web address ("localhost"). Give it our real name.
const openWindow=window.open.bind(window);
window.open=(u,...rest)=>{try{const x=new URL(u);if(x.hostname==='authorize.music.apple.com')for(const[k,v]of[...x.searchParams]){
  let o;try{o=JSON.parse(atob(v))}catch{continue}
  if(o&&'thirdPartyName'in o){o.thirdPartyName='cmf music';x.searchParams.set(k,btoa(JSON.stringify(o)));u=x.href}}}catch(e){console.error(e)}
  return openWindow(u,...rest)};
