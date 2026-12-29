import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const p=join(root,'cross-project/asset-manifest.generated.json');
if(!existsSync(p))throw Error('Generate asset manifest first');
const data=JSON.parse(readFileSync(p,'utf8'));
const findings=[];
for(const a of data.assets){
 const f=join(root,a.path);
 const digest=existsSync(f)?createHash('sha256').update(readFileSync(f)).digest('hex'):null;
 if(digest!==a.sha256)findings.push({id:a.id,path:a.path,issue:'hash_mismatch_or_missing'});
 if(a.licenseStatus!=='verified')findings.push({id:a.id,path:a.path,issue:'license_pending'});
}
const report={schemaVersion:1,assetCount:data.assets.length,hashMismatchCount:findings.filter(x=>x.issue==='hash_mismatch_or_missing').length,licensePendingCount:findings.filter(x=>x.issue==='license_pending').length,findings};
writeFileSync(join(root,'cross-project/asset-verification.generated.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({assetCount:report.assetCount,hashMismatchCount:report.hashMismatchCount,licensePendingCount:report.licensePendingCount}));
if(report.assetCount!==15||report.hashMismatchCount)process.exitCode=1;
// Licensing remains a human approval gate; do not treat pending as verified.
