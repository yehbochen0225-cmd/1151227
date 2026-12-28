const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto').webcrypto;
(async()=>{
 const root=path.resolve(__dirname,'..'),dir=path.join(root,'preview-v22'),html=fs.readFileSync(path.join(dir,'index.html'),'utf8'),els={},listeners={},instances=[],timers=new Map();let sequence=0,failNext=false;
 const el=id=>els[id]??={id,innerHTML:'',textContent:'',dataset:{},style:{},classList:{toggle(){},add(){},remove(){}},addEventListener(){},setAttribute(k,v){this[k]=v},scrollIntoView(){}};
 class FakeAudio{constructor(src){this.src=src;this.paused=true;this.volume=1;instances.push(this)}play(){if(failNext){failNext=false;return Promise.reject(Error('autoplay'))}this.paused=false;return Promise.resolve()}pause(){this.paused=true}}
 const ctx=vm.createContext({window:{ARC_MEDIA:[],scrollTo(){}},document:{getElementById:el,querySelectorAll:()=>[],addEventListener(k,f){listeners[k]=f}},localStorage:{getItem:()=>null,setItem(){}},crypto,console,Audio:FakeAudio,setTimeout:()=>1,clearTimeout(){},setInterval(fn){const id=++sequence;timers.set(id,fn);return id},clearInterval(id){timers.delete(id)},confirm:()=>true});
 for(const m of html.matchAll(/<script src="([^"]+)"/g))vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),ctx);
 vm.runInContext(html.match(/<script>\n([\s\S]*?)<\/script>/)[1],ctx);const run=s=>vm.runInContext(s,ctx);
 const go=p=>run('go('+JSON.stringify(p)+')'),flush=async()=>{await Promise.resolve();await Promise.resolve()},tick=()=>{for(const f of [...timers.values()])f()},finishFade=()=>{for(let i=0;i<20;i++)tick()};
 const active=()=>instances.filter(x=>!x.paused);
 assert.equal(instances.length,0,'no auto playback before user gesture');
 assert.equal(run('CHAPTER_AUDIO.length'),9);
 assert.equal(run('new Set(CHAPTER_AUDIO.map(x=>x[1])).size'),9);
 assert.equal(run('new Set([D.theme,...CHAPTER_AUDIO.map(x=>x[1]),...Object.values(CULTURE_AUDIO),...Object.values(LEGACY_AUDIO)]).size'),16);
 for(let i=0;i<9;i++){run('enter('+i+')');assert.equal(run('audioTrack()[0]'),['forest','stone','rose','lantern','tea','ink','moon','expedition','celestial'][i])}
 const routes={home:'main',map:'map',pre:'pre',daily:'daily',blessing:'daily',zodiac:'zodiac',chart:'celestial',event:'event',book:'book',journal:'book',finale:'main'};
 for(const [page,key] of Object.entries(routes)){go(page);assert.equal(run('audioTrack()[0]'),key,page)}
 run("S.blessings={[day()]:3};go('blessing')");assert.equal(run('audioTrack()[0]'),'lantern');
 go('home');run("action('sound')");await flush();assert.equal(active().length,1);assert.equal(run('track'),'main');assert.equal(el('music-control')['aria-pressed'],'true');
 run('enter(3)');await flush();assert.equal(run('track'),'lantern');assert.equal(active().length,2);assert.equal(run('FADE_MS'),1600);assert.equal(timers.size,1);for(let i=0;i<10;i++)tick();assert(active().every(x=>x.volume>=0&&x.volume<=run('S.volume')));finishFade();assert.equal(active().length,1);assert.equal(timers.size,0);
 go('settings');await flush();assert.equal(run('track'),'lantern');assert.equal(active().length,1);go('review');await flush();assert.equal(run('track'),'lantern');run('enter(4)');await flush();run('enter(6)');await flush();assert(active().length<=2);finishFade();assert.equal(active().length,1);assert.equal(run('track'),'moon');
 run("action('sound')");await flush();assert.equal(active().length,0);assert.equal(timers.size,0);assert.equal(el('music-control')['aria-pressed'],'false');
 go('home');failNext=true;run("action('sound')");await flush();await flush();assert.equal(run('S.sound'),false);assert.equal(active().length,0);
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/audio/arcana-v26/manifest.json'),'utf8'));assert.equal(manifest.length,9);
 for(const m of manifest){const b=fs.readFileSync(path.join(root,'assets/audio/arcana-v26',m.file));assert.equal(b.length,m.bytes);assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),m.sha256)}
 console.log('PASS · 16 distinct instrumental files, 9 unique chapter routes, all UI routes assigned, one-gesture audio, controlled 1.6s transition, fast navigation, mute and autoplay rejection, audio file hashes');
})().catch(e=>{console.error(e);process.exitCode=1});
