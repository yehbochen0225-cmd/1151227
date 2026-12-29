import {readFileSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const load=name=>JSON.parse(readFileSync(join(root,'cross-project',name),'utf8'));
const manifest=load('asset-manifest.generated.json'),verify=load('asset-verification.generated.json'),diff=load('asset-diff.generated.json');
const findings=[];
if(manifest.assets.length!==15)findings.push('catalog_count_mismatch');
if(verify.hashMismatchCount) findings.push('hash_mismatch');
if(manifest.duplicateContent.length)findings.push('duplicate_content');
if(!diff.baselineAvailable)findings.push('historical_baseline_missing');
if(diff.removed.length||diff.modified.length)findings.push('historical_asset_change_requires_review');
if(verify.licensePendingCount)findings.push('licenses_pending');
const report={technicalIntegrityPassed:!findings.some(x=>['catalog_count_mismatch','hash_mismatch','duplicate_content'].includes(x)),releaseApproved:findings.length===0,findings};
console.log(JSON.stringify(report,null,2));
// Technical CI passes if current bytes are intact. Release is a separate manual gate.
if(!report.technicalIntegrityPassed)process.exitCode=1;
