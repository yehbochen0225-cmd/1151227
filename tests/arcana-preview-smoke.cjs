const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'..'),dir=path.join(root,'preview-v22'),html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const ctx=vm.createContext({window:{ARC_MEDIA:[]}});
for(const m of html.matchAll(/<script src="([^"]+)"/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),ctx,{filename:m[1]});}
const pack=JSON.parse(ctx.window.ARC_MEDIA.join(''));
assert.equal(pack.d.chapters.length,9);assert.equal(pack.d.deck.length,78);assert.equal(new Set(pack.d.deck.map(x=>x.id)).size,78);assert.equal(pack.d.zodiac.length,12);
for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(m[1].trim())new vm.Script(m[1]);
for(const name of ['keeper.webp','traveler.webp','noctis.webp'])assert.ok(fs.statSync(path.join(root,'assets/gothic',name)).size>0);
for(const name of ['tarot/major-a.webp','tarot/major-b.webp','tarot/suits.webp','audio/nocturne-new-beginnings.mp3','audio/quiet-constellation.mp3','audio/veil-of-the-moon.mp3','audio/a-place-for-you.mp3','audio/the-quiet-archive.mp3'])assert.ok(fs.statSync(path.join(root,'assets',name)).size>0,name);
console.log('PASS: asset references, bundle JSON, 9 chapters, 78 unique cards, 12 signs, inline JavaScript syntax');

require('./arcana-ritual-runtime.cjs');

require('./arcana-audio-runtime.cjs');

require('./arcana-art-runtime.cjs');

require('./arcana-archive-runtime.cjs');

require('./arcana-twin-runtime.cjs');

require('./arcana-fusion-runtime.cjs');
