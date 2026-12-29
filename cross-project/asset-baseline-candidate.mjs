import {readFileSync,writeFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const manifest=JSON.parse(readFileSync(join(root,'cross-project/asset-manifest.generated.json'),'utf8'));
const candidate={schemaVersion:1,status:'candidate_not_approved',source:'current working branch, not a historical archive',generatedAt:new Date().toISOString(),assets:manifest.assets.map(({id,legacyId,path,sha256})=>({id,legacyId,path,sha256}))};
writeFileSync(join(root,'cross-project/asset-baseline-candidate.generated.json'),JSON.stringify(candidate,null,2)+'\n');
console.log('Generated candidate only; not an approved historical baseline.');
