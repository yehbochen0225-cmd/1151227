import json, pathlib, tempfile, unittest
from asset_registry import scan, summarize, compare, candidate, uid
class RegistryTest(unittest.TestCase):
    def test_canonical_source(self):
        self.assertEqual(uid('https://www.metmuseum.org/art/collection/search/123?x=1'),'met:123')
        self.assertEqual(uid('https://commons.wikimedia.org/wiki/File:Foo%20Bar.jpg'),'commons:Foo_Bar.jpg')
    def test_preservation_and_candidate(self):
        with tempfile.TemporaryDirectory() as d:
            root=pathlib.Path(d); folder=root/'dist/assets'; folder.mkdir(parents=True)
            a=folder/'a.jpg'; a.write_bytes(b'a')
            b=folder/'b.jpg'; b.write_bytes(b'b')
            (folder/'sources.json').write_text(json.dumps([{'file':'a.jpg','objectURL':'https://www.metmuseum.org/art/collection/search/123','license':'CC0'},{'file':'b.jpg','objectURL':'https://www.metmuseum.org/art/collection/search/123','license':'CC0'}]))
            old=scan(root)
            self.assertEqual(summarize(old)['source_uid_groups_with_multiple_renditions'],1)
            self.assertEqual(candidate(old,a,'')['decision'],'reuse_exact')
            c=root/'candidate.jpg'; c.write_bytes(b'c')
            self.assertEqual(candidate(old,c,'https://www.metmuseum.org/art/collection/search/123')['decision'],'review_rendition')
            self.assertEqual(candidate(old,c,'')['decision'],'review_source_and_rights')
            self.assertFalse(candidate(old,c,'')['automatic_import'])
            a.write_bytes(b'new'); b.unlink(); (folder/'c.jpg').write_bytes(b'c')
            self.assertEqual(compare(old,scan(root)),{'missing':['dist/assets/b.jpg'],'changed':['dist/assets/a.jpg'],'new':['dist/assets/c.jpg']})
    def test_duplicate_detection(self):
        with tempfile.TemporaryDirectory() as d:
            root=pathlib.Path(d); folder=root/'dist/assets'; folder.mkdir(parents=True)
            (folder/'a').write_bytes(b'x'); (folder/'b').write_bytes(b'x')
            self.assertEqual(summarize(scan(root))['exact_duplicate_groups'],1)
    def test_ledger(self):
        rows=json.loads(pathlib.Path(__file__).with_name('work-ledger.json').read_text())['tasks']
        self.assertEqual(len(rows),len({r['id'] for r in rows}))
        self.assertEqual(len(rows),len({r['key'] for r in rows}))
if __name__=='__main__':unittest.main()
