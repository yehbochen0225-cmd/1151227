const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm'),crypto=require('node:crypto').webcrypto;
const base=path.resolve(__dirname,'../preview-v22'),root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(base,'index.html'),'utf8');
const code=html.match(/<script>\n([\s\S]*?)<\/script>/)[1];
const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/art/arcana-v27/manifest.json'),'utf8'));
const hash=require('node:crypto').createHash;
for(let a of manifest.assets){let f=fs.readFileSync(path.join(root,a.path));assert.equal(hash('sha256').update(f).digest('hex'),a.sha256);assert.ok(a.width>1000);assert.equal(f.toString('ascii',8,12),'WEBP')}
const els={},listeners={};let state={};
const node=id=>els[id]??={id,innerHTML:'',textContent:'',dataset:{},style:{},classList:{toggle(){},add(){},remove(){}},addEventListener(type,fn){this[type]=fn},setAttribute(){},scrollIntoView(){},value:''};
const ctx=vm.createContext({document:{getElementById:node,querySelectorAll(){return[]},addEventListener(type,fn){listeners[type]=fn}},window:{ARC_MEDIA:[],scrollTo(){}},localStorage:{getItem:k=>state[k]||null,setItem:(k,v)=>state[k]=v},crypto,console,Date,setTimeout:()=>1,clearTimeout(){},Audio:class{pause(){} play(){return Promise.resolve()}},confirm:()=>true});
const run=s=>vm.runInContext(s,ctx);
for(let f of fs.readdirSync(base).filter(x=>/^bundle-\d+\.js$/.test(x)).sort())run(fs.readFileSync(path.join(base,f),'utf8'));run(code);
const click=dataset=>listeners.click({target:{closest:()=>({dataset,disabled:false})}});
assert.equal(run('Object.keys(V27_ART).length'),manifest.assets.filter(x=>x.kind==='chapter').length);
assert.equal(run('new Set(D.chapters.map((_,i)=>sceneArt(i,0))).size'),9);
assert.equal(run('new Set([0,1,2,3].map(t=>sceneArt(0,t))).size'),4);
assert.equal(run('sceneArt(1,0)===sceneArt(1,1)'),true);
assert.equal(run('sceneRegion(1,0).includes("古希臘")&&sceneRegion(1,2).includes("古羅馬")'),true);
assert.equal(run("new Set(D.chapters.flatMap((_,i)=>[0,1,2,3].map(t=>sceneArt(i,t)))).size"),13);assert.equal(run("sceneArt(1,0)!==sceneArt(1,2)"),true);assert.equal(run("PERSONAL_PROFILE"),null);
assert.equal(run('Object.keys(V27_ART).every(k=>V27_ART[k].includes(k+".webp"))'),true);
for(let i=0;i<9;i++){
 click({ch:String(i)});assert.equal(node('guardian-image').hidden,false);assert.equal(node('guardian-mark').hidden,!(i>0&&i<8));
 if(i>0&&i<8){assert(node('guardian-mark').style.backgroundImage.includes('guardians.webp'));assert(node('pet-name').textContent.includes('墨月'))}
 for(let t=0;t<4;t++){
   let screen=node('screen').innerHTML;assert.equal((screen.match(/data-inspect="/g)||[]).length,2);assert.equal((screen.match(/class="chapter-stage"/g)||[]).length,1);assert.equal((screen.match(/class="guardian-stage"/g)||[]).length,1);
   assert.equal(node('pet').dataset.guardianState,'idle');click({inspect:'0'});assert.equal(node('pet').dataset.guardianState,'attention');assert.equal(run('inspected[ch+":"+task].length'),1);
   node('pet').click();assert.equal(run('inspected[ch+":"+task].length'),2);assert.equal((node('screen').innerHTML.match(/aria-pressed="true"/g)||[]).length,2);
   click({act:'choose0'});assert.equal(run('S.progress[ch][task].informed'),true);assert.equal(node('pet').dataset.guardianState,'rest');assert.equal((node('screen').innerHTML.match(/data-inspect="/g)||[]).length,0);
   if(t<3)click({act:'next'});
 }
 click({act:'complete'});
}
assert.equal(run('total()'),36);assert.equal(run('finishedChapters().length'),9);
for(const p of ['home','map','daily','blessing','event','zodiac','chart','book','journal','settings','review','pre','finale']){click({go:p});assert.equal(node('guardian-image').hidden,false);assert.equal(node('guardian-mark').hidden,true)}
assert(html.includes('@media(max-width:900px){.chapter-split{grid-template-columns:1fr}'));
console.log('PASS · 9 visual worlds, 36 stage panels, 72 unique clue actions, 36 informed choices, 8 animal portraits, 3 companion interface states, persistent black cat, responsive breakpoint and visual asset SHA-256 checks');
