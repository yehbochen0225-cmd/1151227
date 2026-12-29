import {readFileSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const html=readFileSync(join(root,'index.html'),'utf8');
// Catalog has seven explicit image fields and eight V2 filenames in the push array.
// Avoid matching unrelated realm image names, preloads, and path-prefix strings.
const catalogStart=html.indexOf('const MEDIA_CATALOG=');
const catalogEnd=html.indexOf('/* Gothic Chronicles:',catalogStart);
if(catalogStart<0||catalogEnd<0)throw new Error('Media catalog boundaries not found');
const catalog=html.slice(catalogStart,catalogEnd);
const originals=[...catalog.matchAll(/"image":\s*"([^"]+)"/g)].map(m=>m[1]);
const v2=[...catalog.matchAll(/\['([^']+\.(?:jpeg|jpg|png|webp))','/g)].map(m=>'assets/v2/'+m[1]);
const all=[...originals,...v2];
const unique=[...new Set(all)];
const invalid=unique.filter(p=>!p.startsWith('assets/')||p.includes('..')||p.startsWith('/'));
const missing=unique.filter(p=>!existsSync(join(root,p)));
const result={originals:originals.length,v2:v2.length,total:all.length,duplicatePaths:all.length-unique.length,invalid,missing};
console.log(JSON.stringify(result,null,2));
if(originals.length!==7||v2.length!==8||invalid.length||missing.length||result.duplicatePaths)process.exitCode=1;
