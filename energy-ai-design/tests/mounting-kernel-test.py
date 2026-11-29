"""Run after: node tests/mounting-connections.test.mjs /tmp/mounting-cases.json"""
import json,sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from cad_kernel.service import run
from cad_kernel.connections import primitive,cut,cyl
from cad_kernel.thread_geometry import volume
from OCP.BRepAlgoAPI import BRepAlgoAPI_Common
class Mountings(unittest.TestCase):
 def test_drilled_shapes_and_no_clamp_frame_overlap(self):
  for req in json.loads(Path(sys.argv[1]).read_text()):
   with self.subTest(joint=req['joint_id']):
    result=run(req)
    self.assertTrue(all(p['valid'] for p in result['parts']))
    self.assertTrue(all(h['removed_mm3']>0 for p in result['parts'] for h in p['holes']))
    body=next((p for p in req['parts'] if p.get('kind') in ['end-clamp','mid-clamp']),None)
    if body:
     shape=primitive(body)
     for h in body['holes']:shape=cut(shape,cyl(h['a_mm'],h['b_mm'],h['diameter_mm']))
     for p in req['parts']:
      if p.get('kind')=='panel-frame':
       common=BRepAlgoAPI_Common(shape,primitive(p));common.Build();self.assertLess(volume(common.Shape()),.001)
    print('PASS',req['joint_id'],len(result['parts']),'solids',sum(len(p['holes']) for p in result['parts']),'holes',flush=True)
if __name__=='__main__':
 suite=unittest.defaultTestLoader.loadTestsFromTestCase(Mountings)
 result=unittest.TextTestRunner(verbosity=2).run(suite)
 sys.exit(0 if result.wasSuccessful() else 1)
