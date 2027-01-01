#!/usr/bin/env python3
"""Read-only, local-first asset admission and preservation checks."""
import argparse, collections, hashlib, json, pathlib, re, sys, urllib.parse

def digest(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for b in iter(lambda:f.read(1024*1024), b''): h.update(b)
    return h.hexdigest()

def uid(url):
    if not isinstance(url,str) or not url.startswith(('https://','http://')): return None
    p=urllib.parse.urlsplit(url); host=p.netloc.lower()
    m=re.search(r'/art/collection/search/(\d+)|/objects/(\d+)',p.path)
    if 'metmuseum.org' in host and m: return 'met:'+next(x for x in m.groups() if x)
    if host=='commons.wikimedia.org' and '/wiki/File:' in p.path:
        return 'commons:'+urllib.parse.unquote(p.path.split('/wiki/File:',1)[1]).replace(' ','_')
    return urllib.parse.urlunsplit(('https',host,p.path,p.query,''))

def relpath(value,manifest,rows):
    if not isinstance(value,str): return None
    s=value.removeprefix('./')
    for candidate in (s,'dist/'+s,str(manifest.parent / s)):
        if candidate in rows:return candidate
    return None

def scan(root):
    paths=[p for folder in ('dist/assets','originals') for p in (root/folder).rglob('*') if p.is_file() and not p.is_symlink()]
    rows={}
    for p in sorted(paths):
        name=p.relative_to(root).as_posix()
        rows[name]={'path':name,'sha256':digest(p),'bytes':p.stat().st_size,'kind':p.suffix.lower().lstrip('.'),'private':name.startswith(('originals/','dist/assets/keeper/')),'claims':[]}
    byhash={r['sha256']:r['path'] for r in rows.values()}
    links=[]
    def attach(path,ctx,manifest):
        if not path: return
        entry=rows[path]
        if ctx.get('source_uid') or ctx.get('rights'):
            claim={k:v for k,v in ctx.items() if v}
            claim['manifest']=manifest.as_posix()
            if claim not in entry['claims']:entry['claims'].append(claim)
    def walk(o,ctx,manifest):
        if isinstance(o,list):
            for child in o:walk(child,ctx,manifest)
        elif isinstance(o,dict):
            ctx=ctx.copy()
            for key in ('source','source_url','objectURL','catalog','api'):
                if v:=uid(o.get(key)):ctx['source_uid']=v
            rights=o.get('license') or o.get('rights') or ('Public domain claimed' if o.get('isPublicDomain') is True else None)
            if isinstance(rights,str):ctx['rights']=rights
            hit=set()
            for key in ('path','file','legacy','localPath'):
                if p:=relpath(o.get(key),manifest,rows):hit.add(p)
            for key in ('sha256','runtimeSha256','siteSha256','originalSha256'):
                if p:=byhash.get(o.get(key)):hit.add(p)
            for p in hit:attach(p,ctx,manifest)
            if original:=relpath(o.get('original'),manifest,rows):
                for p in hit:
                    if p!=original:links.append((p,original))
            for child in o.values():
                if isinstance(child,(dict,list)):walk(child,ctx,manifest)
    manifests=list((root/'dist/assets').rglob('*.json'))+list((root/'dist').glob('*.json'))
    for m in sorted(manifests):
        try:walk(json.loads(m.read_text()),{},m.relative_to(root))
        except (ValueError,UnicodeError):continue
    for p,original in links:
        rows[p]['rendition_of']=original
        for claim in rows[original]['claims']:
            if claim not in rows[p]['claims']:rows[p]['claims'].append(claim)
    for r in rows.values():
        r['source_uids']=sorted({c['source_uid'] for c in r['claims'] if c.get('source_uid')})
        r['rights_status']='existing_manifest_claim_unverified' if any(c.get('rights') for c in r['claims']) else 'not_recorded'
        r['asset_uid']='sha256:'+r['sha256']
    return {'schema':1,'scope':['dist/assets','originals'],'files':list(rows.values())}

def summarize(reg):
    rows=reg['files']; hashes=collections.Counter(r['sha256'] for r in rows)
    groups=collections.defaultdict(set)
    for r in rows:
        for u in r['source_uids']:groups[u].add(r['path'])
    return {'files':len(rows),'bytes':sum(r['bytes'] for r in rows),'exact_duplicate_groups':sum(v>1 for v in hashes.values()),'source_uid_groups_with_multiple_renditions':sum(len(v)>1 for v in groups.values()),'explicit_rendition_links':sum('rendition_of' in r for r in rows),'source_claim_linked_files':sum(bool(r['source_uids']) for r in rows),'rights_claim_status':dict(collections.Counter(r['rights_status'] for r in rows))}

def compare(old,new):
    a={r['path']:r['sha256'] for r in old['files']}; b={r['path']:r['sha256'] for r in new['files']}
    return {'missing':sorted(a.keys()-b.keys()),'changed':sorted(k for k in a.keys()&b.keys() if a[k]!=b[k]),'new':sorted(b.keys()-a.keys())}

def candidate(reg,path,source):
    h=digest(path); u=uid(source)
    same=[r['path'] for r in reg['files'] if r['sha256']==h]
    source_matches=[r['path'] for r in reg['files'] if u and u in r['source_uids']]
    return {'decision':'reuse_exact' if same else 'review_rendition' if source_matches else 'review_source_and_rights','exact':same,'same_source':source_matches,'automatic_import':False}

def main():
    p=argparse.ArgumentParser(); sub=p.add_subparsers(dest='cmd',required=True)
    s=sub.add_parser('scan'); s.add_argument('--root',type=pathlib.Path,required=True); s.add_argument('--output',type=pathlib.Path,required=True)
    s=sub.add_parser('check'); s.add_argument('--root',type=pathlib.Path,required=True); s.add_argument('--registry',type=pathlib.Path,required=True)
    s=sub.add_parser('candidate'); s.add_argument('--file',type=pathlib.Path,required=True); s.add_argument('--source',default=''); s.add_argument('--registry',type=pathlib.Path,required=True)
    a=p.parse_args()
    if a.cmd=='scan':
        r=scan(a.root); a.output.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n'); print(json.dumps(summarize(r),ensure_ascii=False))
    elif a.cmd=='check':
        result=compare(json.loads(a.registry.read_text()),scan(a.root)); print(json.dumps(result,ensure_ascii=False)); return 1 if any(result.values()) else 0
    else:print(json.dumps(candidate(json.loads(a.registry.read_text()),a.file,a.source),ensure_ascii=False))
    return 0
if __name__=='__main__':sys.exit(main())
