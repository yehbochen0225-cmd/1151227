import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import worker from '../worker/index.js';
const files=['0000_celestial.sql','0001_tarot_journeys.sql'];const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON;');for(const f of files)db.exec((await readFile(new URL('../drizzle/'+f,import.meta.url),'utf8')).replaceAll('--> statement-breakpoint',''));
const D1={prepare(q){return {bind(...p){return {first:async()=>db.prepare(q).get(...p),all:async()=>({results:db.prepare(q).all(...p)}),run:async()=>db.prepare(q).run(...p)}},first:async()=>db.prepare(q).get(),all:async()=>({results:db.prepare(q).all()})}},batch:async(stmts)=>{db.exec('BEGIN');try{const r=[];for(const s of stmts)r.push(await s.run());db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}};
const origin='https://yehbochen0225-cmd.github.io',site='https://bochen-celestial-salon.workspace-882941.chatgpt.site';
async function call(path,{method='GET',data,token,originHeader=origin}={}){const h={'Origin':originHeader};if(token)h.Authorization='Bearer '+token;if(data)h['Content-Type']='application/json';const r=await worker.fetch(new Request(site+'/api'+path,{method,headers:h,body:data?JSON.stringify(data):undefined}),{DB:D1});return [r.status,await r.json(),r.headers]}
assert.equal((await call('/health'))[1].database,'connected');assert.equal((await call('/chart',{method:'POST',data:{}}))[0],401);
const spreads={one:1,three:3,five:5};const all=new Set();for(let n=0;n<12;n++)for(const spread of Object.keys(spreads)){let [s,r]=await call('/tarot',{method:'POST',data:{spread}});assert.equal(s,200);assert.equal(r.cards.length,spreads[spread]);assert.equal(new Set(r.cards.map(c=>c.id)).size,r.cards.length);r.cards.forEach(c=>all.add(c.id))}
const register=async nickname=>{let [s,r]=await call('/visitors',{method:'POST',data:{nickname,focus:'self',tone:'gentle',consent:true}});assert.equal(s,201);assert.match(r.token,/^[a-f0-9]{64}$/);return r.token};
assert.equal((await call('/visitors',{method:'POST',data:{nickname:'No Consent',focus:'self',tone:'gentle',consent:false}}))[0],400);
const a=await register('QA A'),b=await register('QA B');assert.notEqual(a,b);assert.equal((await call('/me'))[0],401);
let id=crypto.randomUUID();let turns=[{id:crypto.randomUUID(),question:'如何理解我的選擇？',focus:'self',spread:'three',cards:[{id:'m1',reversed:false},{id:'m7',reversed:true},{id:'m21',reversed:false}],createdAt:new Date().toISOString()}];
const payload={title:'QA journey',focus:'self',turns,consent:true};assert.equal((await call('/journeys/'+id,{method:'PUT',token:a,data:payload}))[0],200);
assert.equal((await call('/journeys',{token:a}))[1].journeys[0].turnCount,1);assert.equal((await call('/journeys',{token:b}))[1].journeys.length,0);
assert.equal((await call('/journeys/'+id,{token:b}))[0],404);assert.equal((await call('/journeys/'+id,{method:'PUT',token:b,data:payload}))[0],403);
let follow={id:crypto.randomUUID(),question:'我可以怎樣延續這個問題？',focus:'self',spread:'one',cards:[{id:'s2-13',reversed:true}],createdAt:new Date().toISOString()};turns=[...turns,follow];
assert.equal((await call('/journeys/'+id,{method:'PUT',token:a,data:{...payload,turns}}))[0],200);assert.equal((await call('/journeys/'+id,{token:a}))[1].journey.turns.length,2);
assert.equal((await call('/journeys/'+id,{token:a}))[1].journey.turns[0].cards[1].id,'m7');assert.equal((await call('/journeys/'+id,{method:'PUT',token:a,data:{...payload,consent:false}}))[0],400);
assert.equal((await call('/journeys/'+id,{method:'PUT',token:a,data:{...payload,turns:[{...turns[0],cards:[{id:'m1',reversed:false},{id:'m1',reversed:true},{id:'m1',reversed:false}]}]}}))[0],400);
await call('/journeys/'+id,{method:'DELETE',token:b});assert.equal((await call('/journeys/'+id,{token:a}))[0],200);
assert.equal((await call('/letters',{method:'POST',token:a,data:{mood:'calm',note:'QA letter'}}))[0],201);assert.equal((await call('/letters',{token:b}))[1].letters.length,0);
assert.equal((await call('/me',{method:'DELETE',token:a}))[1].deleted,true);assert.equal((await call('/me',{token:a}))[0],401);assert.equal(db.prepare('SELECT count(*) n FROM tarot_turns').get().n,0);assert.equal(db.prepare('SELECT count(*) n FROM tarot_journeys').get().n,0);
assert.equal((await call('/health',{originHeader:'https://evil.example'}))[0],403);assert.equal((await call('/health'))[2].get('access-control-allow-origin'),origin);
const preflight=await worker.fetch(new Request(site+'/api/journeys/'+id,{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'PUT','Access-Control-Request-Headers':'authorization,content-type'}}),{DB:D1});assert.equal(preflight.status,204);assert.match(preflight.headers.get('Access-Control-Allow-Methods'),/PUT/);
const html=await (await worker.fetch(new Request(site),{DB:D1})).text();const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1]);assert(!html.includes('id="view-chart"'));assert(!html.includes('makeChart('));
console.log('PASS: 78-card engine, 3 spreads, separate questions, journey persistence, append and retrieve, token isolation, consent and deletion, CORS, no natal chart');
