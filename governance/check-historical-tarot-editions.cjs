'use strict';
// Candidate-only release gate. Run: node governance/check-historical-tarot-editions.cjs
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const data=JSON.parse(fs.readFileSync(path.join(__dirname,'historical-tarot-editions-candidate.json'),'utf8'));
assert.equal(data.mapping_policy.slots,78);
assert.equal(data.collections.length,2);
assert.deepEqual(data.collections.map(x=>x.key),['visconti_sforza','sola_busca']);
assert.equal(new Set(data.collections.map(x=>x.key)).size,2);
assert.equal(data.mapping_policy.no_placeholder_art_activation,true);
assert.equal(data.mapping_policy.join_policy,'no inferred one_to_one artwork mapping');
for(const collection of data.collections){
 assert.equal(collection.artwork_status,'not_imported');
 assert.notEqual(collection.rights_status,'approved');
}
for(const evidence of data.research_evidence){
 assert.ok(data.collections.some(c=>c.key===evidence.collection));
 assert.match(evidence.url,/^https:\/\//);
 assert.equal(evidence.image_rights,'not_verified');
}
assert.equal(data.baseline.canonical_ids,'unverified_against_current_site');
assert.ok(data.gates.includes('authoritative_site_source_read'));
assert.ok(data.gates.includes('object_level_rights_verified'));
assert.ok(data.gates.includes('asset_hash_and_visual_dedup'));
console.log('PASS: candidate schema, distinct collections, provenance and fail-closed activation gates');
console.log('NOT VERIFIED: live 78 IDs, image rights, hashes, artwork imports or deployed UI');
