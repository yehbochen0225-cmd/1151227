const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto').webcrypto,path=require('node:path');
const root=path.resolve(__dirname,'../preview-v22');
const base=fs.existsSync(root)?root:path.resolve(__dirname,'../publish-v22');
const online=fs.readFileSync(path.join(base,'index.html'),'utf8');
const pack=fs.readdirSync(base).filter(x=>/^bundle-\d+\.js$/.test(x)).sort().map(x=>fs.readFileSync(path.join(base,x),'utf8'));
const code=online.match(/<script>\n([\s\S]*?)<\/script>/)[1];
let stored={},clock=Date.parse('2026-12-28T15:30:00Z');
class TestDate extends Date{constructor(...a){super(...(a.length?a:[clock]))}static now(){return clock}}
function boot(){
 const els={},listeners={};
 const node=id=>els[id]??={id,innerHTML:'',textContent:'',dataset:{},style:{},classList:{toggle(){},add(){},remove(){}},addEventListener(type,fn){this[type]=fn},scrollIntoView(){},value:''};
 const ctx={document:{getElementById:node,querySelectorAll(){return[]},addEventListener(type,fn){listeners[type]=fn}},window:{ARC_MEDIA:[],scrollTo(){}},localStorage:{getItem:k=>stored[k]||null,setItem:(k,v)=>stored[k]=v},crypto,console,Date:TestDate,setTimeout:()=>1,clearTimeout(){},Audio:class{pause(){} play(){return Promise.resolve()}},confirm:()=>true};
 vm.createContext(ctx);const run=s=>vm.runInContext(s,ctx);
 for(let s of pack)run(s);run(code);
 return {run,node,click:dataset=>listeners.click({target:{closest:()=>({dataset,disabled:false})}}),submit:q=>{node('question').value=q;listeners.submit({target:{id:'oracle-question'},preventDefault(){}})},changeSpread:k=>listeners.change({target:{id:'spread-choice',value:k,closest:()=>null}})};
}
let app=boot(),r=app.run;
assert.equal(r('D.deck.length'),78);
assert.equal(r('new Set(D.deck.map(x=>x.id)).size'),78);
assert.equal(r('CARD_VOICES.length'),78);
assert.equal(r('new Set(CARD_VOICES.flat()).size'),156);
assert.equal(r('CARD_VOICES.every(x=>x.length===2&&x.every(v=>v.length>=10))'),true);
for(let i=0;i<78;i++)for(let rev of [true,false])assert(r('interp({id:'+i+',rev:'+rev+'}).includes(cardVoice({id:'+i+',rev:'+rev+'}))'));
assert.equal(r('D.chapters.length'),9);
assert.equal(r('DETAIL.flat().length'),36);
assert.equal(r('A.forest.length'),4);
assert.equal(r('day()'),'2026-12-28');
app.click({go:'daily'});app.click({act:'dailyDraw'});const daily=r('JSON.stringify(S.daily[day()])');app.click({go:'home'});app.click({go:'daily'});app.click({act:'dailyDraw'});assert.equal(r('JSON.stringify(S.daily[day()])'),daily);
app.click({go:'blessing'});app.click({act:'blessingDraw'});let blessing=r('S.blessings[day()]');app.click({act:'blessingDraw'});assert.equal(r('S.blessings[day()]'),blessing);
app.click({go:'event'});app.submit('');assert.equal(r('S.openEvent'),null);
app.submit('我的工作 UNIQUE_PRIVATE <script>alert(1)</script>');
assert.equal(r('S.openEvent.topic'),'事業');
assert(!JSON.stringify(stored).includes('UNIQUE_PRIVATE'));
assert(app.node('screen').innerHTML.includes('&lt;script&gt;'));
assert.equal(r('new Set(S.openEvent.cards.map(c=>c.id)).size'),3);
const cards=r('JSON.stringify(S.openEvent.cards)');
app.click({act:'eventReveal1'});app.click({act:'eventReveal1'});assert.equal(r('S.openEvent.revealed.length'),1);
app.click({act:'eventSave'});assert.equal(r('S.history.filter(h=>h.kind==="event").length'),0);
app.click({go:'home'});app.click({go:'event'});assert.equal(r('JSON.stringify(S.openEvent.cards)'),cards);
app=boot();r=app.run;app.click({go:'event'});assert.equal(r('JSON.stringify(S.openEvent.cards)'),cards);assert.equal(r('privateQuestion'),'');assert.equal(r('S.openEvent.revealed.length'),1);
app.click({act:'eventReveal0'});app.click({act:'eventReveal2'});assert.equal(r('S.openEvent.flipped'),true);
assert(app.node('screen').innerHTML.includes('三牌之間'));app.click({act:'eventSave'});
assert.equal(r('S.history.filter(h=>h.kind==="event").length'),1);
assert(!JSON.stringify(stored).includes('UNIQUE_PRIVATE'));
app.click({go:'journal'});assert(app.node('screen').innerHTML.includes('重閱三牌'));assert(app.node('screen').innerHTML.includes('每日塔羅'));assert(app.node('screen').innerHTML.includes('文明卡'));
app.click({go:'event'});app.click({topic:'2'});app.click({act:'eventClose'});assert.equal(r('S.openEvent'),null);assert.equal(r('S.history.filter(h=>h.kind==="event").length'),1);
assert.equal(r('new Set(D.zodiac.map((_,i)=>starReading(day(),i).join("|"))).size'),12);
app.click({go:'zodiac'});app.click({sign:'10'});const star=r('starText(day(),10)');assert.equal(r('Object.keys(S.starHistory).length'),1);app.click({sign:'10'});assert.equal(r('Object.keys(S.starHistory).length'),1);
clock+=3600*1000;assert.equal(r('day()'),'2026-12-29');app.click({go:'home'});app.click({go:'zodiac'});assert.equal(r('Object.keys(S.starHistory).length'),2);assert.notEqual(r('starText(day(),10)'),star);
app.click({go:'daily'});assert.equal(r('S.daily[day()]'),undefined);app.click({act:'dailyDraw'});assert.equal(r('Object.keys(S.daily).length'),2);
for(let i=0;i<9;i++){app.click({ch:String(i)});for(let j=0;j<4;j++){app.click({act:'choose'+(j%2)});if(j<3)app.click({act:'next'})}app.click({act:'complete'})}
assert.equal(r('total()'),36);assert.equal(r('finishedChapters().length'),9);assert.equal(r('finaleReady()'),true);
app.click({go:'finale'});assert(app.node('screen').innerHTML.includes('最後一頁'));
app.click({ch:'0'});app.click({act:'replay'});app.click({act:'choose1'});assert.equal(r('count(0)'),1);assert.equal(r('finaleReady()'),false);assert.equal(r('S.history.some(x=>x.kind==="complete"&&x.ch===0)'),true);
for(const page of ['home','map','book','settings','journal','daily','event','zodiac','chart','review','pre','finale','blessing']){app.click({go:page});assert(app.node('screen').innerHTML.length>30,page)}
app.click({go:'book'});for(let i=0;i<5;i++)app.click({act:'turn'});assert.equal(r('bookFace'),0);
const key=r('KEY');let old=JSON.parse(stored[key]);old.history.push({kind:'event',topic:'感情 OLD_PRIVATE',day:'2026-12-28',cards:[{id:0,rev:false},{id:1,rev:true},{id:2,rev:false}],seq:++old.seq});old.openEvent={topic:'薪水 OLD_PRIVATE',cards:[{id:0,rev:false},{id:1,rev:true},{id:2,rev:false}],flipped:false};stored[key]=JSON.stringify(old);app=boot();r=app.run;assert(stored[key].includes('OLD_PRIVATE'));assert.equal(r('S.openEvent.topic'),'薪水 OLD_PRIVATE');app.click({go:'event'});app.click({act:'eventReveal0'});app.click({act:'eventReveal1'});app.click({act:'eventReveal2'});app.click({act:'eventSave'});assert.equal(r('S.history.at(-1).topic'),'財務');
app.click({go:'settings'});app.click({act:'reset'});assert.equal(r('Object.keys(S.daily).length'),0);assert.equal(r('S.history.length'),0);assert.equal(r('privateQuestion'),'');

app.click({go:'event'});
assert.equal(r('Object.keys(SPREADS).length'),7);
for(const [key,n] of [['one',1],['three',3],['decision',4],['relationship',4],['five',5],['seven',7],['ten',10]]){
 app.changeSpread(key);app.click({topic:'2'});assert.equal(r('S.openEvent.cards.length'),n);assert.equal(r('new Set(S.openEvent.cards.map(x=>x.id)).size'),n);
 const snapshot=r('JSON.stringify(S.openEvent.cards)');app.click({act:'eventReveal0'});app.click({act:'eventReveal0'});assert.equal(r('S.openEvent.revealed.length'),1);
 if(n>1){assert.equal(r('S.openEvent.flipped'),false);app.click({act:'eventSave'});assert(r('S.openEvent'))}
 app.click({go:'home'});app.click({go:'event'});assert.equal(r('JSON.stringify(S.openEvent.cards)'),snapshot);
 for(let i=1;i<n;i++)app.click({act:'eventReveal'+i});
 assert.equal(r('S.openEvent.flipped'),true);app.click({act:'eventSave'});assert.equal(r('S.history.at(-1).spread'),key);assert.equal(r('S.history.at(-1).cards.length'),n);
 app.click({go:'event'});
}
app.click({go:'journal'});assert(app.node('screen').innerHTML.includes('重閱牌陣'));assert.equal(r('S.history.filter(h=>h.kind==="event").length'),7);
for (let i=0;i<78;i++){
 const h=r('tarot({id:'+i+',rev:false})');
 assert(h.includes('cardpic'));
 assert(!h.includes('概念牌面'));
}
assert.equal(r('new Set([0,1,2,3].map(x=>legacyTile(22+x*14).pos)).size'),4)
const checks=[['home','main'],['pre','pre'],['daily','daily'],['event','event'],['zodiac','zodiac'],['book','book']];
for(const [pg,key] of checks){app.click({go:pg});assert.equal(r('audioTrack()[0]'),key)}app.click({ch:'0'});assert.equal(r('audioTrack()[0]'),'forest');
console.log('PASS · 7 spreads (34 card positions), all unique draws and save/review · 78 cards with illustration references · 7 audio scene assignments');
console.log('PASS · 78 cards/156 unique reflections · 9 chapters/36 scenes · same-day daily and blessing · independent three-card flip · question privacy and escaping · reload continuation · journal · 12 zodiac readings and Taipei midnight rollover · 9 chapter finale, divergent replay · 13 views · 5 book faces · legacy history preservation · reset');
