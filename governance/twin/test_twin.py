import copy, json, pathlib, subprocess, sys, unittest
from twin import Twin
ROOT=pathlib.Path(sys.argv[1]).resolve() if len(sys.argv)>1 else None
if ROOT:sys.argv.pop(1)
class Contract(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if not ROOT:raise RuntimeError('Pass the actual Site dist path')
        cls.raw=json.loads(subprocess.check_output(['node',str(pathlib.Path(__file__).with_name('export-fixture.cjs')),str(ROOT)],text=True))
    def setUp(self):self.t=Twin()
    def submit(self,x=None,rev=0):return self.t.api('PUT','/v1/snapshot',self.raw if x is None else x,rev)
    def test_forward_reverse(self):
        self.assertEqual(self.submit()[0],201)
        st,s=self.t.api('GET','/v1/session/event-synthetic')
        self.assertEqual(st,200);self.assertEqual([r['position'] for r in s['records']],[0,1])
        for r in s['records']:
            st,x=self.t.api('GET','/v1/record/'+r['record_key'])
            self.assertEqual(st,200);self.assertEqual(x['reverse']['session'],s['session']['id'])
            self.assertEqual(x['record'],r)
        st,x=self.t.api('GET','/v1/timeline?from=2026-12-31&to=2027-01-01')
        self.assertEqual(len(x['records']),3);self.assertEqual(x['letter_days'],[{'date':'2027-01-01'}])
        self.assertNotIn('SYNTHETIC_ONLY',json.dumps(x))
    def test_idempotent_and_revision(self):
        self.assertEqual(self.submit()[0],201)
        self.assertTrue(self.submit()[1]['reused'])
        a=copy.deepcopy(self.raw);a['exported']='2027-01-02T00:00:00Z'
        self.assertTrue(self.submit(a)[1]['reused'])
        a['letters']['2027-01-02']={'text':'SYNTHETIC_ONLY'}
        self.assertEqual(self.submit(a)[0],409)
        self.assertEqual(self.submit(a,1)[0],201)
        self.assertEqual(self.t.meta()['revision'],2)
    def test_orphan_and_rollback(self):
        self.submit(); a=copy.deepcopy(self.raw);a['ledger']['sessions']={}
        self.assertEqual(self.submit(a,1),(422,{'code':'ORPHAN_SESSION'}))
        self.assertEqual(self.t.meta()['revision'],1)
        self.assertEqual(self.t.api('GET','/v1/state')[1]['counts']['reveal'],3)
    def test_duplicate_and_invalid_positions(self):
        a=copy.deepcopy(self.raw);a['ledger']['entries']['event-synthetic:1']['cardId']=1
        self.assertEqual(self.submit(a),(422,{'code':'DUPLICATE_CARD_IN_SESSION'}))
        a=copy.deepcopy(self.raw);a['ledger']['sessions']['event-synthetic']['total']=1
        self.assertEqual(self.submit(a),(422,{'code':'POSITION'}))
    def test_complete_vs_interrupted(self):
        a=copy.deepcopy(self.raw);del a['ledger']['entries']['event-synthetic:1']
        self.assertEqual(self.submit(a),(422,{'code':'INCOMPLETE_SESSION'}))
        a['ledger']['sessions']['event-synthetic']['status']='interrupted'
        self.assertEqual(self.submit(a)[0],201)
    def test_conflict_variant_and_privacy(self):
        a=copy.deepcopy(self.raw);a['variants']=[{'kind':'letter','key':'2027-01-01','value':{'text':'CONFLICT_SYNTHETIC'}}]
        self.assertEqual(self.submit(a)[0],201)
        self.assertEqual(self.t.api('GET','/v1/state')[1]['counts']['variant'],1)
        for p in ('/v1/state','/v1/record/daily:2026-12-31','/v1/session/event-synthetic','/v1/timeline?from=2026-12-31&to=2027-01-01'):
            self.assertNotIn('SYNTHETIC',json.dumps(self.t.api('GET',p)))
    def test_invalid_query_and_not_found(self):
        self.assertEqual(self.t.api('GET','/v1/timeline?from=2027-02-30&to=2027-03-01')[0],400)
        self.assertEqual(self.t.api('GET','/v1/record/missing')[0],404)
        self.assertEqual(self.t.api('DELETE','/v1/snapshot')[0],405)
    def test_db_transaction_rollback(self):
        self.submit();a=copy.deepcopy(self.raw);a['letters']['2027-01-02']={'text':'SYNTHETIC_ONLY'}
        self.t.db.execute("CREATE TRIGGER fail_write BEFORE INSERT ON letter_day BEGIN SELECT RAISE(ABORT,'synthetic failure'); END")
        self.assertEqual(self.submit(a,1),(503,{'code':'STORAGE_FAILURE'}))
        self.assertEqual(self.t.meta()['revision'],1)
        self.assertEqual(self.t.api('GET','/v1/state')[1]['counts']['reveal'],3)
if __name__=='__main__':unittest.main(verbosity=2)
