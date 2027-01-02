// Candidate-only validation; does not modify site data or activate artwork.
'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const data = JSON.parse(fs.readFileSync(path.join(__dirname,'hermetic-24-sector-candidate.json'),'utf8'));
const rows = data.sectors;
assert.equal(rows.length,24,'Exactly 24 custom sectors');
const signs=['白羊','金牛','雙子','巨蟹','獅子','處女','天秤','天蠍','射手','摩羯','水瓶','雙魚'];
assert.equal(new Set(rows.map(x=>x.id)).size,24,'Unique stable sector IDs');
for(let i=0;i<24;i++){
 const x=rows[i];
 assert.equal(x.id,'ARC-SECTOR-'+String(i+1).padStart(2,'0'));
 assert.equal(x.sign,signs[Math.floor(i/2)]);
 assert.equal(x.sector_in_sign,i%2+1);
 assert.equal(x.start_degree,i*15);
 assert.equal(x.end_degree,(i+1)*15);
 assert.equal(x.classification,'project_specific_15_degree_sector');
 assert.equal(x.mapping_status,i<6?'source_example_unverified':'pending');
 if(i<6){for(const key of ['palace','hero','tarot_label','upright','reversed'])assert.equal(typeof x[key],'string');}
 else for(const key of ['palace','hero','tarot_label','upright','reversed'])assert.equal(Object.hasOwn(x,key),false,'Do not invent missing source mappings');
}
function sectorAt(degrees){
 if(typeof degrees!=='number'||!Number.isFinite(degrees))throw new TypeError('Finite longitude required');
 const normalized=((degrees%360)+360)%360;
 return rows[Math.floor(normalized/15)];
}
for(const [input,expected] of [[0,0],[14.999,0],[15,1],[359.999,23],[360,0],[-1,23],[-360,0],[720,0]])assert.equal(sectorAt(input).id,rows[expected].id);
for(const bad of [NaN,Infinity,-Infinity,'15',null])assert.throws(()=>sectorAt(bad),TypeError);
console.log('PASS: 24 records, unique IDs, contiguous 360-degree coverage, 6 source examples, 18 pending, wraparound and invalid inputs');
