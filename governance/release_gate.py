#!/usr/bin/env python3
"""Content-addressed local acceptance gate. No network or deployment."""
import argparse, datetime, hashlib, json, os, pathlib, subprocess, sys, tempfile, time
from asset_registry import digest, scan, compare
G=pathlib.Path(__file__).resolve().parent

def fingerprint(parts, metadata):
    h=hashlib.sha256()
    for name,value in sorted(parts.items()):
        h.update(json.dumps([name,value],ensure_ascii=False,separators=(',',':')).encode()+b'\n')
    h.update(json.dumps(metadata,sort_keys=True).encode())
    return h.hexdigest()

def fileparts(root,paths):
    result={}
    for rel in paths:
        p=root/rel
        if not p.is_file():raise FileNotFoundError(str(p))
        result[rel]=digest(p)
    return result

def treeparts(root,skip=()):
    result={}
    for p in root.rglob('*'):
        rel=p.relative_to(root).as_posix()
        if any(rel==s or rel.startswith(s+'/') for s in skip):continue
        if p.is_symlink():raise RuntimeError('unexpected symlink in test inputs')
        if p.is_file():
            rel=p.relative_to(root).as_posix()
            if not any(rel==s or rel.startswith(s+'/') for s in skip):result[rel]=digest(p)
    return result

def run_test(cmd,cwd,validate=None):
    t=time.monotonic()
    p=subprocess.run(cmd,cwd=cwd,capture_output=True,text=True,timeout=180,env={**os.environ,'TZ':'Asia/Taipei'})
    if p.returncode!=0:raise RuntimeError('test failed: '+cmd[-1]+'\n'+p.stderr[-2000:])
    evidence=validate(p.stdout) if validate else {'exit_code':0}
    return evidence,round(time.monotonic()-t,3)

def ui_evidence(stdout):
    x=json.loads(stdout)
    if not isinstance(x.get('passed'),int) or x['passed']<549 or len(x.get('checks',[]))!=x['passed']:raise ValueError('UI baseline check count mismatch')
    return {'checks':x['passed'],'scope':'simulated DOM, localStorage and audio; not real browser'}

def read_cache(path):
    try:
        x=json.loads(path.read_text())
        if x.get('version')==1 and isinstance(x.get('passed'),dict):return x['passed']
    except (ValueError,OSError,AttributeError):pass
    return {}

def write_cache(path,cache):
    path.parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(dir=path.parent,prefix='.gate-')
    try:
        with os.fdopen(fd,'w') as f:json.dump({'version':1,'passed':cache},f,indent=2)
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)

def check_cache(cache,name,key,force,execute):
    old=cache.get(name)
    if not force and isinstance(old,dict) and old.get('fingerprint')==key and old.get('status')=='pass' and isinstance(old.get('evidence'),dict):
        return {'suite':name,'status':'reused','evidence':old['evidence'],'seconds':0}
    # Remove previous passing result before execution: a failed test must not retain stale evidence.
    cache.pop(name,None)
    evidence,seconds=execute()
    cache[name]={'fingerprint':key,'status':'pass','evidence':evidence}
    return {'suite':name,'status':'executed','evidence':evidence,'seconds':seconds}

def main():
    p=argparse.ArgumentParser();p.add_argument('--site',type=pathlib.Path,required=True);p.add_argument('--baseline',type=pathlib.Path,required=True);p.add_argument('--registry',type=pathlib.Path,required=True);p.add_argument('--cache',type=pathlib.Path,required=True);p.add_argument('--force',action='store_true')
    a=p.parse_args(); started=time.monotonic(); site=a.site.resolve();stage=site/'dist';base=a.baseline.resolve(); cache=read_cache(a.cache)
    report={'scope':'local candidate acceptance; no deployment','suites':[]}
    try:
        t=time.monotonic()
        if any(p.is_symlink() for root in (stage/'assets',site/'originals') for p in [root,*root.rglob('*')]):raise RuntimeError('unexpected symlink in source asset root')
        current=scan(site); changes=compare(json.loads(a.registry.read_text()),current)
        report['suites'].append({'suite':'asset-preservation','status':'executed','files':len(current['files']),'seconds':round(time.monotonic()-t,3),'differences':{k:len(v) for k,v in changes.items()}})
        if any(changes.values()):raise RuntimeError('asset preservation gate blocked; review private inventory, do not overwrite baseline')
        runtime={'python':sys.version,'node':subprocess.check_output(['node','--version'],text=True).strip(),'day':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).date().isoformat(),'gate':digest(pathlib.Path(__file__))}
        specs=[
          ('governance',fileparts(G,['asset_registry.py','test_registry.py','test_release_gate.py','work-ledger.json']),[sys.executable,'-m','unittest','-v','test_registry','test_release_gate'],G,None),
          ('twin',{**fileparts(G,['twin/schema.sql','twin/twin.py','twin/export-fixture.cjs','twin/test_twin.py']),**fileparts(stage,['arcana-journal.js','arcana-local-merge.js'])},[sys.executable,str(G/'twin/test_twin.py'),str(stage)],G,None),
        ]
        # All stage bytes, including assets, are accounted for. Baseline may reference stage assets;
        # in that case preservation is independently enforced by the private content-hash registry.
        assetparts={r['path'].removeprefix('dist/'):r['sha256'] for r in current['files'] if r['path'].startswith('dist/assets/')}
        stageparts={**treeparts(stage,('assets',)),**assetparts}
        alias=(base/'assets').resolve()==(stage/'assets').resolve()
        report['baseline_asset_alias']=alias
        baseparts={**treeparts(base,('assets',)),**({'assets/'+k:v for k,v in treeparts(base/'assets').items()} if not alias else assetparts)}
        check=site/'public-review-l54-check.cjs'
        specs.append(('ui-regression',{**{'stage/'+k:v for k,v in stageparts.items()},**{'baseline/'+k:v for k,v in baseparts.items()},'test':digest(check),'asset_alias':str(alias)},['node',str(check),str(base),str(stage)],site,ui_evidence))
        for name,parts,cmd,cwd,validator in specs:
            k=fingerprint(parts,runtime)
            try:report['suites'].append(check_cache(cache,name,k,a.force,lambda:run_test(cmd,cwd,validator)))
            except Exception:
                write_cache(a.cache,cache);raise
        write_cache(a.cache,cache);report['status']='pass'
    except Exception as e:
        report['status']='blocked';report['reason']=str(e)
    report['seconds']=round(time.monotonic()-started,3)
    print(json.dumps(report,ensure_ascii=False,indent=2))
    return 0 if report['status']=='pass' else 1
if __name__=='__main__':sys.exit(main())
