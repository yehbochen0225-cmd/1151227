import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const fn=source.slice(source.indexOf('function renderMedia()'),source.indexOf("$$('[data-media-filter]')",source.indexOf('function renderMedia()')));
assert.ok(fn.includes("x.image || (GALLERY + x.name + '.jpg')"),'explicit image path must take precedence');
const expected=['keeper-original.jpeg','sculpture.jpeg','training.jpeg','city.jpeg','temple.jpeg','festival.jpeg','profile.jpeg','sunlight.jpeg'];
for(const name of expected)assert.ok(source.includes(name),'missing V2 photo catalog entry: '+name);
assert.ok(source.includes('assets/v2/'),'V2 path convention missing');
console.log('Arcana media render source regression passed (not an image load test).');
