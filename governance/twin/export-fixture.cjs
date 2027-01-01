// Generate synthetic cross-year fixture via the actual published ledger and local-merge modules.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const dir=process.argv[2];let ctx=vm.createContext({window:{}});
for(const file of ['arcana-journal.js','arcana-local-merge.js'])vm.runInContext(fs.readFileSync(path.join(dir,file),'utf8'),ctx);
const fixture=vm.runInContext(`(()=>{
 const J=window.ARCANA_LEDGER,V=window.ARCANA_VAULT;
 const state={letters:{'2027-01-01':{text:'SYNTHETIC_ONLY',seq:1}}},l=J.ensure(state,'2026-12-31','2026-12-31T12:00:00Z');
 J.session(l,{id:'event-synthetic',started:'2026-12-31',total:2,status:'complete'});
 J.add(l,{key:'daily:2026-12-31',kind:'daily',date:'2026-12-31',cardId:0,rev:false});
 J.add(l,{key:'event-synthetic:0',kind:'event',sessionId:'event-synthetic',index:0,date:'2026-12-31',cardId:1,rev:false});
 J.add(l,{key:'event-synthetic:1',kind:'event',sessionId:'event-synthetic',index:1,date:'2027-01-01',cardId:2,rev:true});
 return V.validate(J.backup(l,state.letters));
})()`,ctx);
assert.equal(Object.keys(fixture.ledger.entries).length,3);
console.log(JSON.stringify(fixture));
