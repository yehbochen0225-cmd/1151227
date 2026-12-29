import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {stableAssetId} from './asset-identity.mjs';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const html=readFileSync(join(root,'index.html'),'utf8');
const start=html.indexOf('const MEDIA_CATALOG='),end=html.indexOf('/* Gothic Chronicles:',start);
if(start<0||end<0)throw Error('Catalog boundaries missing');
const catalog=html.slice(start,end);
const paths=[...catalog.matchAll(/"image":\s*"([^"]+)"/g)].map(x=>x[1]).concat([...catalog.matchAll(/\['([^']+\.(?:jpeg|jpg|png|webp))','/g)].map(x=>'assets/v2/'+x[1]));
const assets=paths.map((path,i)=>{
 const full=join(root,path),exists=existsSync(full);
 const sha256=exists?createHash('sha256').update(readFileSync(full)).digest('hex'):null;
 return {id:stableAssetId(path),legacyId:'ARC-MEDIA-'+String(i+1).padStart(3,'0'),path,sha256,exists,source:i<7?'catalog Instagram post URL; verify per item':'author-supplied; license confirmation pending',licenseStatus:'unverified',faceModification:'prohibited'};
});
const byHash=new Map(),duplicates=[];
for(const a of assets)if(a.sha256){if(byHash.has(a.sha256))duplicates.push([byHash.get(a.sha256),a.id]);else byHash.set(a.sha256,a.id)}
const manifest={schemaVersion:1,generatedAt:new Date().toISOString(),assets,duplicateContent:duplicates};
writeFileSync(join(root,'cross-project/asset-manifest.generated.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({total:assets.length,missing:assets.filter(a=>!a.exists).map(a=>a.path),duplicateContent:duplicates},null,2));
if(assets.length!==15||assets.some(a=>!a.exists)||duplicates.length)process.exitCode=1;
