import assert from 'node:assert/strict';
import {stableAssetId,compareAssetVersions} from './asset-identity.mjs';
const a=stableAssetId('assets/v2/keeper-original.jpeg');
assert.equal(a,stableAssetId('assets/v2/keeper-original.jpeg'));
assert.notEqual(a,stableAssetId('assets/v2/profile.jpeg'));
assert.throws(()=>stableAssetId('../secret.jpg'));
const diff=compareAssetVersions([{id:a,sha256:'old'}],[{id:a,sha256:'new'}]);
assert.equal(diff.modified.length,1);assert.equal(diff.added.length,0);
console.log('Stable asset identity and version diff checks passed');
