// A fresh public copy: no token, nobody signed in, and no Marble folder.
const {chromium}=require('playwright-core'),fs=require('fs'),http=require('http'),path=require('path');
const UI=path.join(__dirname,'../app/ui'),OUT=process.env.OUT||fs.mkdtempSync(require('os').tmpdir()+'/cmf-');
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];fs.readFile(path.join(UI,u==='/'?'index.html':u),(e,b)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(u)]||'text/html'});r.end(b)})}).listen(4399);
(async()=>{let bad=0;const ok=(n,v)=>{if(!v)bad++;console.log(v?'ok  ':'BAD ',n)};
const b=await chromium.launch(),p=await b.newPage({viewport:{width:1200,height:780}}),asked=[],media=[],errs=[];p.on('request',r=>/itunes\.apple|mzstatic/.test(r.url())&&media.push(r.url()));
p.on('request',r=>/marble|private/i.test(r.url())&&asked.push(r.url()));p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>r.status()===404&&r.url().includes('localhost')&&!r.url().includes('favicon')&&errs.push('404 '+r.url()));
await p.goto('http://localhost:4399');await p.waitForTimeout(600);await p.screenshot({path:path.join(OUT,'setup.png')});
ok('setup offers Clean and Pixel only',(await p.locator('[data-act=style]').evaluateAll(e=>e.map(x=>x.dataset.v))).join()==='clean,pixel');
await p.evaluate(()=>{localStorage.setItem('music',JSON.stringify({style:'marble',setup:99,dir:'sidebar'}))});await p.reload();await p.waitForTimeout(600);
ok('a saved Marble choice becomes Clean',await p.evaluate(()=>S.style==='clean'&&document.documentElement.dataset.style!=='marble'));
await p.evaluate(()=>{S.setup=null;S.tabS='look';S.view={t:'settings'};shell()});await p.waitForTimeout(600);await p.screenshot({path:path.join(OUT,'look.png')});
ok('no Marble anywhere on the page',!/marble/i.test(await p.evaluate(()=>document.body.innerText)));
ok('look page shows both styles',await p.locator('[data-act=style]').count()===2);
for(const dir of ['sidebar','covers','compact'])for(const token of ['','x']){await p.evaluate(([d,t])=>{Apple.token=t;S.dir=d;S.view={t:'albums'};S.tab='library';shell()},[dir,token]);await p.waitForTimeout(200);
  const x=await p.textContent('#main');ok(`${dir}, ${token?'token':'no token'}: says what to do`,token?x.includes('Sign in to Apple Music')&&await p.isVisible('#main [data-act=signin]'):x.includes('isn\u2019t set up yet'));await p.screenshot({path:path.join(OUT,`out-${dir}${token}.png`)})}
await p.evaluate(()=>{S.dir='sidebar';shell();for(const t of ['songs','favs','albums']){S.view={t};draw()}S.q='daft';draw();S.q='';for(const k of ['toggle','next','prev','like'])document.querySelector(`[data-act=${k}]`)?.click();S.panel='queue';draw();S.panel='lyrics';draw();Cine.toggle(true)});await p.waitForTimeout(700);await p.evaluate(()=>Cine.toggle(false));await p.waitForTimeout(500);
await p.evaluate(()=>{localStorage.setItem('music',JSON.stringify({setup:null,dir:'sidebar',lists:[{name:'Old',icon:'sun',ids:[1,2]}],liked:[3]}))});await p.reload();await p.waitForTimeout(500);ok('old sample playlists and hearts are ignored',await p.evaluate(()=>!LISTS.length&&!S.liked.size));
ok('no preview links or Apple covers',!media.length&&!fs.readdirSync(UI).some(f=>/\.js$/.test(f)&&/audio-ssl|mzaf_/.test(fs.readFileSync(path.join(UI,f),'utf8'))));
ok('no Marble files in the app',!fs.readdirSync(UI,{recursive:true}).some(f=>/marble/i.test(f)));ok('never asks for Marble files',!asked.length);ok('no errors '+errs.join(' | '),!errs.length);
console.log(bad?bad+' FAILED':'all good',OUT);await b.close();srv.close();process.exit(bad?1:0)})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
