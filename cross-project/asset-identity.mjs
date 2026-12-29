import {createHash} from 'node:crypto';
export function stableAssetId(path){
 if(typeof path!=='string'||!/^assets\/[a-zA-Z0-9/_-]+\.(jpg|jpeg|png|webp)$/i.test(path)||path.includes('..'))throw Error('Invalid asset path');
 return 'ARC-'+createHash('sha256').update(path.normalize('NFC')).digest('hex').slice(0,16).toUpperCase();
}
export function compareAssetVersions(previous,current){
 const before=new Map(previous.map(x=>[x.id,x]));
 const after=new Map(current.map(x=>[x.id,x]));
 return {added:current.filter(x=>!before.has(x.id)),removed:previous.filter(x=>!after.has(x.id)),modified:current.filter(x=>before.has(x.id)&&before.get(x.id).sha256!==x.sha256)};
}
