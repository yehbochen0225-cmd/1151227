import pathlib,tempfile,unittest
from release_gate import fingerprint,check_cache,read_cache,write_cache,treeparts
class GateTests(unittest.TestCase):
    def test_content_change_invalidates_only_dependent_suite(self):
        a={'journal':'a','merge':'b'}; b={'css':'c'}
        self.assertNotEqual(fingerprint(a,{}),fingerprint({**a,'journal':'x'},{}))
        self.assertEqual(fingerprint(b,{}),fingerprint({'css':'c'},{}))
    def test_reuse_force_and_failure(self):
        cache={}; calls=[]
        def ok():calls.append(1);return {'exit_code':0},1
        self.assertEqual(check_cache(cache,'twin','A',False,ok)['status'],'executed')
        self.assertEqual(check_cache(cache,'twin','A',False,ok)['status'],'reused')
        self.assertEqual(len(calls),1)
        self.assertEqual(check_cache(cache,'twin','A',True,ok)['status'],'executed')
        self.assertEqual(len(calls),2)
        def broken():raise RuntimeError('failed')
        with self.assertRaises(RuntimeError):check_cache(cache,'twin','B',False,broken)
        self.assertNotIn('twin',cache)
    def test_corrupt_cache_reexecutes(self):
        with tempfile.TemporaryDirectory() as d:
            p=pathlib.Path(d)/'cache.json';p.write_text('{broken')
            self.assertEqual(read_cache(p),{})
            write_cache(p,{'x':{'status':'pass'}})
            self.assertEqual(read_cache(p),{'x':{'status':'pass'}})
    def test_tree_symlink_fails_closed(self):
        with tempfile.TemporaryDirectory() as d:
            root=pathlib.Path(d);(root/'file').write_text('x');(root/'alias').symlink_to(root/'file')
            with self.assertRaises(RuntimeError):treeparts(root)
if __name__=='__main__':unittest.main()
