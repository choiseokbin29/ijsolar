"""Helical thread coupons with straight 60-degree flanks and truncated flat roots.
These are not complete ISO product profiles (root radii/runouts/chamfers omitted).
"""
import math,time,base64,tempfile,os
from OCP.gp import gp_Pnt,gp_Ax3,gp_Dir,gp_Pnt2d,gp_Dir2d,gp_Trsf,gp_Ax1
from OCP.Geom import Geom_CylindricalSurface
from OCP.Geom2d import Geom2d_Line
from OCP.GCE2d import GCE2d_MakeSegment
from OCP.BRepBuilderAPI import BRepBuilderAPI_MakePolygon,BRepBuilderAPI_MakeEdge,BRepBuilderAPI_MakeWire,BRepBuilderAPI_Transform
from OCP.BRepOffsetAPI import BRepOffsetAPI_MakePipeShell
from OCP.BRepLib import BRepLib
from OCP.BRepPrimAPI import BRepPrimAPI_MakeCylinder
from OCP.BRepAlgoAPI import BRepAlgoAPI_Fuse,BRepAlgoAPI_Common,BRepAlgoAPI_Cut
from OCP.BRepCheck import BRepCheck_Analyzer
from OCP.BRepGProp import BRepGProp
from OCP.GProp import GProp_GProps
from OCP.TopExp import TopExp_Explorer
from OCP.TopAbs import TopAbs_SOLID,TopAbs_FACE,TopAbs_REVERSED
from OCP.TopoDS import TopoDS
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.BRep import BRep_Tool
from OCP.TopLoc import TopLoc_Location
from OCP.STEPControl import STEPControl_Writer,STEPControl_AsIs
from OCP.IFSelect import IFSelect_RetDone
from OCP.Interface import Interface_Static
from .thread_reference import reference
from .thread_engineering import finite


def volume(shape):
    p=GProp_GProps();BRepGProp.VolumeProperties_s(shape,p);return abs(p.Mass())


def valid_solid(shape):
    e=TopExp_Explorer(shape,TopAbs_SOLID);count=0
    while e.More():count+=1;e.Next()
    if count!=1 or not BRepCheck_Analyzer(shape).IsValid() or volume(shape)<1e-5:raise ValueError('Thread generation did not produce one valid solid')
    return shape


def boolean(cls,a,b):
    op=cls(a,b);op.SetFuzzyValue(1e-6);op.Build()
    if not op.IsDone():raise ValueError('Thread boolean failed')
    return op.Shape()


def cylinder(r,h):
    s=BRepPrimAPI_MakeCylinder(r,h).Shape();t=gp_Trsf();t.SetRotation(gp_Ax1(gp_Pnt(0,0,0),gp_Dir(0,0,1)),.137)
    return BRepBuilderAPI_Transform(s,t,True).Shape()


def ribbon(pitch,height,pitch_radius,inner,outer,hand):
    # One edge per turn avoids unreliable periodic multi-wrap Boolean classification.
    builder=BRepBuilderAPI_MakeWire()
    for j in range(math.ceil(height/pitch)+2):
        surface=Geom_CylindricalSurface(gp_Ax3(gp_Pnt(0,0,(j-1)*pitch),gp_Dir(0,0,1)),pitch_radius)
        line=Geom2d_Line(gp_Pnt2d(0,0),gp_Dir2d((-1 if hand=='LH' else 1)*2*math.pi,pitch))
        segment=GCE2d_MakeSegment(line.Value(0),line.Value(math.hypot(2*math.pi,pitch))).Value()
        edge=BRepBuilderAPI_MakeEdge(segment,surface).Edge();BRepLib.BuildCurves3d_s(edge,1e-6);builder.Add(edge)
    wi=pitch/2+2*(pitch_radius-inner)/math.sqrt(3);wo=pitch/2-2*(outer-pitch_radius)/math.sqrt(3)
    if not 0<wo<wi<pitch:raise ValueError('Invalid truncated thread profile')
    poly=BRepBuilderAPI_MakePolygon()
    for r,z in [(inner,-wi/2),(outer,-wo/2),(outer,wo/2),(inner,wi/2)]:poly.Add(gp_Pnt(r,0,z-pitch))
    poly.Close();pipe=BRepOffsetAPI_MakePipeShell(builder.Wire());pipe.SetMode(True);pipe.Add(poly.Wire());pipe.Build()
    if not pipe.IsDone() or not pipe.MakeSolid():raise ValueError('Helical sweep failed')
    return valid_solid(pipe.Shape())


def build_pair(key,height,hand):
    ref=reference(key);p=ref['pitch_mm'];height=finite(height,'model length',p,6*p)
    if hand not in ['RH','LH']:raise ValueError('Thread hand must be RH or LH')
    started=time.monotonic();d=ref['diameter_mm'];mean=lambda x:sum(x)/2
    major=mean(ref['external']['major_diameter_mm'])/2;pitch=mean(ref['external']['pitch_diameter_mm'])/2
    root=major-.6134345*p
    external_ribbon=ribbon(p,height,pitch,root-.03,major,hand)
    bolt=boolean(BRepAlgoAPI_Fuse,cylinder(root,height),external_ribbon)
    bolt=valid_solid(boolean(BRepAlgoAPI_Common,bolt,cylinder(major+.005,height)))
    vb=volume(bolt)
    if not math.pi*root*root*height<vb<math.pi*major*major*height:raise ValueError('External thread volume sanity check failed')
    if time.monotonic()-started>30:raise ValueError('Generation budget exceeded; reduce model length')
    bore=mean(ref['internal']['minor_diameter_mm'])/2;internal_pitch=mean(ref['internal']['pitch_diameter_mm'])/2
    groove_outer=(d+.1*p)/2;outer=.8*d
    groove=ribbon(p,height,internal_pitch,bore-.03,groove_outer,hand)
    blank=boolean(BRepAlgoAPI_Cut,cylinder(outer,height),cylinder(bore,height))
    nut=valid_solid(boolean(BRepAlgoAPI_Cut,blank,groove));vn=volume(nut)
    if not math.pi*(outer**2-groove_outer**2)*height<vn<volume(blank):raise ValueError('Internal thread volume sanity check failed')
    if time.monotonic()-started>45:raise ValueError('Generation budget exceeded; reduce model length')
    overlap=volume(boolean(BRepAlgoAPI_Common,bolt,nut))
    if overlap>1e-4:raise ValueError('Generated mating pair unexpectedly interferes; no model exported')
    return ref,bolt,nut,{'bolt_volume_mm3':vb,'nut_volume_mm3':vn,'assembly_overlap_mm3':overlap,
                         'elapsed_s':time.monotonic()-started,'turns':height/p}


def step_base64(shape):
    path=None
    try:
        f=tempfile.NamedTemporaryFile(suffix='.step',delete=False);path=f.name;f.close()
        writer=STEPControl_Writer();Interface_Static.SetCVal_s('write.step.unit','MM');writer.Transfer(shape,STEPControl_AsIs)
        if writer.Write(path)!=IFSelect_RetDone:raise ValueError('STEP export failed')
        with open(path,'rb') as file:raw=file.read()
        if len(raw)>1_200_000:raise ValueError('STEP response limit exceeded; reduce length')
        return base64.b64encode(raw).decode()
    finally:
        if path:os.unlink(path)


def mesh(shape):
    BRepMesh_IncrementalMesh(shape,.15,False,.45,False).Perform();exp=TopExp_Explorer(shape,TopAbs_FACE);triangles=[]
    while exp.More():
        face=TopoDS.Face_s(exp.Current());loc=TopLoc_Location();tri=BRep_Tool.Triangulation_s(face,loc)
        if tri:
            for i in range(1,tri.NbTriangles()+1):
                a,b,c=tri.Triangle(i).Get()
                if face.Orientation()==TopAbs_REVERSED:b,c=c,b
                pts=[]
                for index in (a,b,c):
                    p=tri.Node(index).Transformed(loc.Transformation());pts.append([round(p.X(),4),round(p.Y(),4),round(p.Z(),4)])
                triangles.append(pts)
        exp.Next()
    if len(triangles)>18000:raise ValueError('Preview mesh exceeds budget; reduce length')
    return triangles


def generate(data):
    key=data.get('spec','M12');ref=reference(key);height=data.get('model_length_mm',ref['pitch_mm']*4);hand=data.get('hand','RH')
    ref,bolt,nut,checks=build_pair(key,height,hand)
    models=[{'name':'external-thread-coupon','step_base64':step_base64(bolt),'mesh':mesh(bolt)},
            {'name':'internal-thread-coupon','step_base64':step_base64(nut),'mesh':mesh(nut)}]
    return {'engine':'OpenCASCADE/OCP','units':'mm','reference':ref,'models':models,'geometry_checks':checks,
            'parameters':{'spec':key,'hand':hand,'model_length_mm':height},
            'scope':'Continuous single-start helical coupons at reference mid-diameters. Straight 60-degree flanks, flat roots. Root radii, runout, lead-in, head and ISO nut outer shape omitted. Not manufacturing-ready or an ISO profile acceptance test.',
            'generation_does_not_verify_real_product_dimensions':True}
