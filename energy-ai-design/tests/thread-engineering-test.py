import os,sys,unittest,math,base64
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from cad_kernel.bootstrap import prepare
prepare()
from cad_kernel.thread_engineering import analyze
from cad_kernel.thread_geometry import build_pair,valid_solid,volume,step_base64,mesh
from cad_kernel.service import run,step_shape
from cad_kernel.thread_reference import reference


def measured():return {'spec':'M12','engagement_mm':12,'finish':'uncoated','measured_external':{'major_diameter_mm':11.83,'pitch_diameter_mm':10.75},'measured_internal':{'pitch_diameter_mm':10.95,'minor_diameter_mm':10.25}}
def loaded():
    r=measured();r['strength']={'grade':'8.8','bolt_count':4,'tension_kn':8,'shear_kn':2,'preload_min_kn':10,'preload_max_kn':12,'stiffness_fraction':.2,'safety_factor':1.25,'shear_area_mm2':50,'thread_capacity_kn':40,'thread_capacity_source':'TEST fixture: matching product and engagement','thread_capacity_spec':'M12','thread_capacity_engagement_mm':12};return r

class EngineeringTests(unittest.TestCase):
    def test_reference_boundary(self):
        d=measured();d['measured_external']['major_diameter_mm']=11.966
        self.assertEqual(analyze(d)['grade_assessment']['status'],'within')
        d['measured_external']['major_diameter_mm']=11.967
        self.assertEqual(analyze(d)['grade_assessment']['status'],'outside')
    def test_uncertainty_and_missing(self):
        d=measured();d['measured_external']['major_diameter_mm']=11.965;d['measured_external']['uncertainty_mm']=.005
        self.assertEqual(analyze(d)['grade_assessment']['status'],'indeterminate')
        d=measured();del d['measured_internal']['minor_diameter_mm'];self.assertEqual(analyze(d)['grade_assessment']['status'],'incomplete')
    def test_unsupported_conditions(self):
        for change in [{'finish':'coated'},{'engagement_mm':20},{'external_class':'6h'}]:
            self.assertEqual(analyze({**measured(),**change})['grade_assessment']['status'],'unsupported')
        with self.assertRaises(ValueError):analyze({'spec':'M18'})
    def test_static_strength(self):
        d=analyze(loaded())['strength'];self.assertEqual(d['status'],'screen-pass');self.assertAlmostEqual(d['stress_area_mm2'],84.27,delta=.02);self.assertAlmostEqual(d['maximum_bolt_force_kn'],12.4);self.assertAlmostEqual(d['remaining_clamp_kn'],8.4)
    def test_missing_strength_never_passes(self):
        for missing in ['thread_capacity_kn','thread_capacity_source','thread_capacity_spec','thread_capacity_engagement_mm','shear_area_mm2']:
            d=loaded();d['strength'].pop(missing)
            self.assertEqual(analyze(d)['strength']['status'],'incomplete',missing)
        d=loaded();d['strength']['thread_capacity_engagement_mm']=14;self.assertEqual(analyze(d)['strength']['status'],'incomplete')
    def test_overload_and_separation(self):
        d=loaded();d['strength']['tension_kn']=500
        s=analyze(d)['strength'];self.assertEqual(s['status'],'fail');self.assertFalse(s['checks']['clamp_retained']);self.assertFalse(s['checks']['proof'])
    def test_invalid_values(self):
        for k,v in [('bolt_count',1.5),('safety_factor',0),('stiffness_fraction',1.2),('preload_min_kn',13),('tension_kn',float('nan'))]:
            d=loaded();d['strength'][k]=v
            with self.assertRaises(ValueError):analyze(d)
    def test_material_size_rule(self):
        d=loaded();d['spec']='M20';d['strength']['thread_capacity_spec']='M20'
        self.assertEqual(analyze(d)['strength']['material']['proof_stress_mpa'],600)
    def test_api_operation_dispatch(self):
        self.assertEqual(run({'operation':'thread-analysis',**measured()})['grade_assessment']['status'],'within')
        with self.assertRaises(ValueError):run({'operation':'arbitrary-code'})

class GeometryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):cls.ref,cls.bolt,cls.nut,cls.checks=build_pair('M12',7,'RH')
    def test_real_helix_volume_and_assembly(self):
        self.assertEqual(self.checks['turns'],4);self.assertLess(self.checks['assembly_overlap_mm3'],1e-4)
        # A true profiled part differs from a plain cylinder/bore, and retains its core.
        major=sum(self.ref['external']['major_diameter_mm'])/4
        self.assertGreater(volume(self.bolt),500);self.assertLess(volume(self.bolt),math.pi*major**2*7)
        valid_solid(self.bolt);valid_solid(self.nut)
    def test_step_round_trip_and_mesh(self):
        for shape in [self.bolt,self.nut]:
            reread=step_shape(base64.b64decode(step_base64(shape)).decode());valid_solid(reread)
            self.assertAlmostEqual(volume(shape),volume(reread),delta=.01);self.assertGreater(len(mesh(shape)),100)
    def test_left_hand_and_other_diameters(self):
        for key,hand in [('M6','LH'),('M24','RH')]:
            r,b,n,c=build_pair(key,reference(key)['pitch_mm']*2,hand)
            self.assertLess(c['assembly_overlap_mm3'],1e-4);valid_solid(b);valid_solid(n)
    def test_invalid_generation(self):
        for h,hand in [(0,'RH'),(100,'RH'),(7,'invalid')]:
            with self.assertRaises(ValueError):build_pair('M12',h,hand)

if __name__=='__main__':unittest.main()
