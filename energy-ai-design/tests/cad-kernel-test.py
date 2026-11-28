import os,sys,tempfile,unittest
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from cad_kernel.service import run,dimension_checks
from OCP.BRepPrimAPI import BRepPrimAPI_MakeBox
from OCP.STEPControl import STEPControl_Writer,STEPControl_AsIs
from OCP.gp import gp_Pnt


def step_box(x):
    writer=STEPControl_Writer();writer.Transfer(BRepPrimAPI_MakeBox(gp_Pnt(x,0,0),10,10,10).Shape(),STEPControl_AsIs)
    fd,path=tempfile.mkstemp(suffix='.step');os.close(fd)
    try:
        writer.Write(path)
        with open(path) as f:return f.read()
    finally:os.unlink(path)

class KernelTests(unittest.TestCase):
    def pair(self,x,gap=0):
        return run({'parts':[{'id':'a','step':step_box(0)},{'id':'b','step':step_box(x)}], 'required_clearance_mm':gap})['pairs'][0]
    def test_interference_and_volume(self):
        p=self.pair(5);self.assertEqual(p['status'],'interference');self.assertAlmostEqual(p['intersection_mm3'],500,places=5)
    def test_contact(self):self.assertEqual(self.pair(10)['status'],'contact')
    def test_gap(self):
        p=self.pair(12,3);self.assertEqual(p['status'],'clearance-shortfall');self.assertAlmostEqual(p['minimum_gap_mm'],2)
        self.assertEqual(self.pair(12,1)['status'],'clear')
    def test_member_sections(self):
        for section in ['각관 100 × 100 × 3.2T','C-100 × 50 × 20 × 2.3T','H 100 × 100 × 6 × 8']:
            r=run({'parts':[{'id':'a','a_mm':[0,0,0],'b_mm':[20,30,100],'roll_deg':25,'section':section},{'id':'b','a_mm':[1000,0,0],'b_mm':[1020,30,100],'section':section}]})
            self.assertEqual(r['pairs'][0]['status'],'clear');self.assertTrue(r['complete'])
    def test_worst_case_fit(self):
        f={'hole_mm':[13.8,14.2],'shaft_mm':[11.8,12.2],'relative_position_error_mm':.5,'required_radial_clearance_mm':.2}
        self.assertEqual(dimension_checks({'fit':f})['fit']['status'],'pass')
        f['relative_position_error_mm']=1;self.assertEqual(dimension_checks({'fit':f})['fit']['status'],'fail')
    def test_stack(self):
        d=dimension_checks({'stack':{'available_mm':[59.8,60.2],'terms_mm':[[9.8,10.2],[9.8,10.2]],'required_mm':40}})['stack']
        self.assertEqual(d['status'],'fail');self.assertAlmostEqual(d['clearance_mm'][0],39.4)
    def test_thread(self):
        t={'external':{'pitch_mm':1.75,'hand':'RH','pitch_diameter_mm':[10.7,10.8]},'internal':{'pitch_mm':1.75,'hand':'RH','pitch_diameter_mm':[10.9,11.0]},'effective_engagement_mm':[12,13],'required_engagement_mm':12}
        self.assertEqual(dimension_checks({'thread':t})['thread']['status'],'pass')
        for key,value in [('pitch_mm',1.5),('hand','LH'),('pitch_diameter_mm',[10.6,10.7])]:
            old=t['internal'][key];t['internal'][key]=value
            self.assertEqual(dimension_checks({'thread':t})['thread']['status'],'fail');t['internal'][key]=old
        t['effective_engagement_mm']=[5,6];self.assertEqual(dimension_checks({'thread':t})['thread']['status'],'fail')
    def test_invalid_inputs(self):
        for x in [{'kernel_tolerance_mm':float('nan')},{'parts':[{}]*33},{'fit':{'hole_mm':[14,13],'shaft_mm':[12,12]}},{'parts':[{'id':'a','step':'/etc/passwd'},{'id':'b','step':'x'}]}]:
            with self.assertRaises((ValueError,KeyError)):run(x)

if __name__=='__main__':unittest.main()
