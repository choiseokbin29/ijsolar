import unittest,json,sys,copy,base64
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from cad_kernel.service import run,step_shape
from cad_kernel.connections import primitive
from cad_kernel.thread_geometry import volume
class Connections(unittest.TestCase):
 @classmethod
 def setUpClass(cls):cls.requests=json.loads((Path(__file__).parent/'fixtures/connection-requests.json').read_text())
 def test_real_drilled_connections(self):
  for req in self.requests:
   with self.subTest(joint=req['joint_id']):
    r=run(req);self.assertTrue(all(p['valid'] for p in r['parts']));self.assertGreater(len(r['step_base64']),1000)
    assembly=step_shape(base64.b64decode(r['step_base64']).decode());self.assertGreater(volume(assembly),0)
    for source,result in zip(req['parts'],r['parts']):
     self.assertEqual(len(source.get('holes',[])),len(result['holes']))
     if result['holes']:
      self.assertLess(result['volume_mm3'],volume(primitive(source)))
      self.assertTrue(all(h['removed_mm3']>0 for h in result['holes']))
 def test_missed_hole_rejected(self):
  req=copy.deepcopy(self.requests[0]);h=req['parts'][1]['holes'][0]
  for k in ['a_mm','b_mm']:h[k]=[p+10000 for p in h[k]]
  with self.assertRaisesRegex(ValueError,'does not intersect'):run(req)
if __name__=='__main__':unittest.main()
