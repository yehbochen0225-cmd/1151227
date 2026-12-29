import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const core=readFileSync(new URL('./arcana-ux-core.js',import.meta.url),'utf8');
const required=['MEDIA_CATALOG','renderMedia','diaryDrafts','storyState','function go('];
for(const token of required) assert.ok(html.includes(token),'Missing original feature: '+token);
assert.match(html,/assets\/v2\//,'Original photo paths must remain');
assert.match(core,/unknown_route/,'Unknown navigation must be rejected');
console.log('Arcana source-contract checks passed; runtime and image availability not verified.');
