"""Local-only relational mirror and transport-neutral API. No listening socket or cloud sync."""
import datetime, hashlib, json, pathlib, re, sqlite3
from urllib.parse import urlsplit, parse_qs, unquote

def canonical(x): return json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False)
def hash_of(x): return hashlib.sha256(canonical(x).encode()).hexdigest()
def date(x):
    try: return isinstance(x,str) and datetime.date.fromisoformat(x).isoformat()==x
    except ValueError:return False
def safe(x): return isinstance(x,str) and bool(re.fullmatch(r'[A-Za-z0-9:_-]{1,120}',x)) and x not in ('__proto__','constructor','prototype')
def integer(x,a,b): return type(x) is int and a<=x<=b

class Invalid(ValueError): pass
def validate(raw):
    """Strict rehearsal gate. Invalid legacy relationships are not silently repaired."""
    if not isinstance(raw,dict) or raw.get('format')!='arcana-journal-v1':raise Invalid('FORMAT')
    ledger=raw.get('ledger')
    if not isinstance(ledger,dict) or ledger.get('version')!=1:raise Invalid('LEDGER_VERSION')
    sessions, entries, letters, variants=ledger.get('sessions'),ledger.get('entries'),raw.get('letters',{}),raw.get('variants',[])
    if not all(isinstance(a,dict) for a in (sessions,entries,letters)) or not isinstance(variants,list):raise Invalid('SHAPE')
    if len(sessions)>10000 or len(entries)>20000 or len(letters)>10000 or len(variants)>20000:raise Invalid('LIMIT')
    for k,s in sessions.items():
        if not safe(k) or not isinstance(s,dict) or s.get('id')!=k or not date(s.get('started')) or not integer(s.get('total'),1,10) or s.get('status') not in ('open','complete','closed','interrupted'):raise Invalid('SESSION')
    def record(k,r):
        if not safe(k) or not isinstance(r,dict) or r.get('key')!=k or not date(r.get('date')):raise Invalid('ENTRY')
        kind=r.get('kind')
        if kind not in ('daily','event','blessing') or not integer(r.get('cardId'),0,26 if kind=='blessing' else 77) or type(r.get('rev')) is not bool:raise Invalid('CARD')
        if kind=='event':
            sid,idx=r.get('sessionId'),r.get('index')
            if not safe(sid) or sid not in sessions:raise Invalid('ORPHAN_SESSION')
            if not integer(idx,0,sessions[sid]['total']-1) or k!=f'{sid}:{idx}':raise Invalid('POSITION')
            if r['date']<sessions[sid]['started']:raise Invalid('BEFORE_SESSION')
        elif k!=f"{kind}:{r['date']}" or (kind=='blessing' and r['rev']):raise Invalid('RITUAL_KEY')
    seen={}
    for k,r in entries.items():
        record(k,r)
        if r['kind']=='event':
            cards=seen.setdefault(r['sessionId'],set())
            if r['cardId'] in cards:raise Invalid('DUPLICATE_CARD_IN_SESSION')
            cards.add(r['cardId'])
    for k,s in sessions.items():
        if s['status']=='complete' and len(seen.get(k,set()))!=s['total']:raise Invalid('INCOMPLETE_SESSION')
    for k,v in letters.items():
        if not date(k) or not isinstance(v,dict) or not isinstance(v.get('text'),str) or len(v['text'])>1000:raise Invalid('LETTER')
    for v in variants:
        if not isinstance(v,dict) or v.get('kind') not in ('entry','letter'):raise Invalid('VARIANT')
        k,x=v.get('key'),v.get('value')
        if v['kind']=='entry':record(k,x)
        elif not date(k) or not isinstance(x,dict) or not isinstance(x.get('text'),str) or len(x['text'])>1000:raise Invalid('VARIANT_LETTER')
    return sessions,entries,letters,variants

class Twin:
    def __init__(self,db=':memory:'):
        self.db=sqlite3.connect(db,isolation_level=None)
        self.db.row_factory=sqlite3.Row
        self.db.executescript(pathlib.Path(__file__).with_name('schema.sql').read_text())
    def meta(self):
        r=self.db.execute('SELECT revision,etag FROM snapshot WHERE singleton=1').fetchone()
        return dict(r) if r else {'revision':0,'etag':None}
    def submit(self,raw,expected):
        try:
            if len(canonical(raw).encode())>16*1024*1024:raise Invalid('LIMIT')
            sessions,entries,letters,variants=validate(raw)
            # Export time is metadata; changing only export time does not create a new revision.
            etag=hash_of({k:v for k,v in raw.items() if k!='exported'})
        except (Invalid,ValueError,TypeError,RecursionError) as e:return 422,{'code':str(e) if isinstance(e,Invalid) else 'INVALID_PAYLOAD'}
        self.db.execute('BEGIN IMMEDIATE')
        try:
            old=self.meta()
            if old['etag']==etag:
                self.db.execute('COMMIT');return 200,{**old,'reused':True}
            if type(expected) is not int or expected!=old['revision']:
                self.db.execute('ROLLBACK');return 409,{'code':'STALE_REVISION',**old}
            for t in ('reveal','session','letter_day','variant'):self.db.execute('DELETE FROM '+t)
            self.db.executemany('INSERT INTO session VALUES (?,?,?,?)',[(k,s['started'],s['total'],s['status']) for k,s in sessions.items()])
            self.db.executemany('INSERT INTO reveal VALUES (?,?,?,?,?,?,?)',[(k,r['kind'],r['date'],r['cardId'],int(r['rev']),r.get('sessionId') if r['kind']=='event' else None,r.get('index') if r['kind']=='event' else None) for k,r in entries.items()])
            self.db.executemany('INSERT INTO letter_day VALUES (?)',[(k,) for k in letters])
            self.db.executemany('INSERT OR IGNORE INTO variant VALUES (?,?,?)',[(hash_of(v),v['kind'],v['key']) for v in variants])
            rev=old['revision']+1
            # Only synthetic test snapshots are supported; never connect public diary data.
            self.db.execute('INSERT OR REPLACE INTO snapshot VALUES (1,?,?,?)',(rev,etag,canonical(raw)))
            self.db.execute('COMMIT');return 201,{'revision':rev,'etag':etag,'reused':False}
        except Exception:
            self.db.execute('ROLLBACK');raise
    def rows(self,sql,args=()):return [dict(r) for r in self.db.execute(sql,args)]
    def api(self,method,path,body=None,expected=None):
        """HTTP-style contracts, callable in-process; responses exclude journal text."""
        u=urlsplit(path)
        if path=='/v1/snapshot' and method=='PUT':
            try:return self.submit(body,expected)
            except sqlite3.Error:return 503,{'code':'STORAGE_FAILURE'}
        if method!='GET':return 405,{'code':'METHOD'}
        if u.path=='/v1/state':
            return 200,{**self.meta(),'counts':{t:self.db.execute('SELECT COUNT(*) FROM '+t).fetchone()[0] for t in ('session','reveal','letter_day','variant')}}
        if u.path.startswith('/v1/record/'):
            key=unquote(u.path[len('/v1/record/'):]); r=self.rows('SELECT * FROM reveal WHERE record_key=?',(key,))
            return (200,{'record':r[0],'reverse':{'date':r[0]['date'],'card':r[0]['card_id'],'session':r[0]['session_id']}}) if r else (404,{'code':'NOT_FOUND'})
        if u.path.startswith('/v1/session/'):
            key=unquote(u.path[len('/v1/session/'):]); s=self.rows('SELECT * FROM session WHERE id=?',(key,))
            return (200,{'session':s[0],'records':self.rows('SELECT * FROM reveal WHERE session_id=? ORDER BY position',(key,))}) if s else (404,{'code':'NOT_FOUND'})
        if u.path=='/v1/timeline':
            q=parse_qs(u.query); a=q.get('from',[''])[0]; b=q.get('to',[''])[0]
            if not date(a) or not date(b) or a>b:return 400,{'code':'DATE_RANGE'}
            return 200,{'records':self.rows('SELECT * FROM reveal WHERE date BETWEEN ? AND ? ORDER BY date,record_key',(a,b)),'letter_days':self.rows('SELECT date FROM letter_day WHERE date BETWEEN ? AND ? ORDER BY date',(a,b))}
        return 404,{'code':'NOT_FOUND'}
