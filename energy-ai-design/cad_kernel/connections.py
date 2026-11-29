"""Generate selected connection geometry from explicit mm descriptors, including cuts.
This is dimensional geometry only; no structural strength or connection approval.
"""
import math,time
from OCP.gp import gp_Pnt,gp_Vec,gp_Dir,gp_Ax2
from OCP.BRepPrimAPI import BRepPrimAPI_MakeCylinder,BRepPrimAPI_MakePrism
from OCP.BRepBuilderAPI import BRepBuilderAPI_MakePolygon,BRepBuilderAPI_MakeFace
from OCP.BRepAlgoAPI import BRepAlgoAPI_Cut
from OCP.TopoDS import TopoDS_Compound
from OCP.BRep import BRep_Builder
from .service import number,vector,member_shape
from .thread_geometry import valid_solid,volume,mesh,step_base64

def sub(a,b):return [a[i]-b[i] for i in range(3)]
def add(a,b):return [a[i]+b[i] for i in range(3)]
def mul(a,n):return [x*n for x in a]
def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def frame(a,b):
    axis=sub(b,a);L=math.hypot(*axis)
    if not .01<=L<=3000:raise ValueError('Connection part length must be .01..3000mm')
    n=mul(axis,1/L);u=cross([0,1,0] if abs(n[2])>.9 else [0,0,1],n);u=mul(u,1/math.hypot(*u));v=cross(n,u)
    return n,u,v,L

def cyl(a,b,d):
    n,u,v,L=frame(a,b)
    return BRepPrimAPI_MakeCylinder(gp_Ax2(gp_Pnt(*a),gp_Dir(*n)),d/2,L).Shape()

def cut(shape,cutter):
    op=BRepAlgoAPI_Cut(shape,cutter);op.Build()
    if not op.IsDone():raise ValueError('Connection hole cut failed')
    return valid_solid(op.Shape())

def primitive(p):
    a=vector(p['a_mm'],'part a');b=vector(p['b_mm'],'part b');n,u,v,L=frame(a,b)
    if p.get('section'):return member_shape(p)
    if p.get('primitive')=='profile':
        pu=vector(p.get('profile_u'),'profile u');pv=vector(p.get('profile_v'),'profile v');points=p.get('profile_mm')
        if not isinstance(points,list) or not 3<=len(points)<=24:raise ValueError('Profile requires 3..24 vertices')
        dot=lambda x,y:sum(x[i]*y[i] for i in range(3))
        if any(abs(x)>1e-6 for x in [math.hypot(*pu)-1,math.hypot(*pv)-1,dot(pu,pv),dot(pu,n),dot(pv,n)]):raise ValueError('Profile axes must be orthonormal to extrusion')
        poly=BRepBuilderAPI_MakePolygon()
        for point in points:
            if not isinstance(point,list) or len(point)!=2:raise ValueError('Profile vertex requires xy')
            x=number(point[0],'profile x',-1000,1000);y=number(point[1],'profile y',-1000,1000)
            poly.Add(gp_Pnt(*add(a,add(mul(pu,x),mul(pv,y)))))
        poly.Close();face=BRepBuilderAPI_MakeFace(poly.Wire())
        if not face.IsDone():raise ValueError('Invalid profile face')
        return valid_solid(BRepPrimAPI_MakePrism(face.Face(),gp_Vec(*sub(b,a))).Shape())
    kind=p.get('primitive')
    if kind=='cylinder':s=cyl(a,b,number(p['diameter_mm'],'diameter',.1,500))
    else:
        poly=BRepBuilderAPI_MakePolygon()
        if kind=='box':
            w=number(p['width_mm'],'plate width',1,1000);h=number(p['height_mm'],'plate height',1,1000);coords=[(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)]
        elif kind=='hex':
            r=number(p['diameter_mm'],'hex diameter',1,500)/2;coords=[(r*math.cos(i*math.pi/3),r*math.sin(i*math.pi/3)) for i in range(6)]
        else:raise ValueError('Unsupported connection primitive')
        for x,y in coords:poly.Add(gp_Pnt(*add(a,add(mul(u,x),mul(v,y)))))
        poly.Close();s=BRepPrimAPI_MakePrism(BRepBuilderAPI_MakeFace(poly.Wire()).Face(),gp_Vec(*sub(b,a))).Shape()
    if p.get('inner_mm'):
        inner=number(p['inner_mm'],'bore',.1,float(p['diameter_mm'])-.01);s=cut(s,cyl(add(a,mul(n,-1)),add(b,mul(n,1)),inner))
    return valid_solid(s)

def generate(data):
    started=time.monotonic();parts=data.get('parts')
    if not isinstance(parts,list) or not 1<=len(parts)<=64:raise ValueError('Selected connection requires 1..64 parts')
    out=[];compound=TopoDS_Compound();builder=BRep_Builder();builder.MakeCompound(compound);seen=set()
    for p in parts:
        if time.monotonic()-started>42:raise ValueError('Connection model time budget exceeded')
        ident=p.get('id')
        if not isinstance(ident,str) or not 1<=len(ident)<=120 or ident in seen:raise ValueError('Unique part IDs required')
        seen.add(ident);shape=primitive(p);cuts=[];holes=p.get('holes',[])
        if not isinstance(holes,list) or len(holes)>8:raise ValueError('At most eight holes per connection part')
        for h in holes:
            a=vector(h['a_mm'],'hole a');b=vector(h['b_mm'],'hole b');d=number(h['diameter_mm'],'hole diameter',.1,100)
            if p.get('primitive')=='box':
                pa=vector(p['a_mm'],'plate a');pb=vector(p['b_mm'],'plate b');pn,pu,pv,pl=frame(pa,pb);q=sub(mul(add(a,b),.5),mul(add(pa,pb),.5))
                for axis,span in [(pu,p['width_mm']),(pv,p['height_mm'])]:
                    if abs(sum(q[i]*axis[i] for i in range(3)))+d/2>float(span)/2-1e-5:raise ValueError(ident+' hole exceeds plate edge')
            before=volume(shape);shape=cut(shape,cyl(a,b,d));removed=before-volume(shape)
            if removed<.001:raise ValueError(ident+' hole does not intersect target material')
            cuts.append({'diameter_mm':d,'removed_mm3':round(removed,4),'a_mm':a,'b_mm':b})
        builder.Add(compound,shape);out.append({'id':ident,'kind':p.get('kind'),'label':p.get('label',ident),'volume_mm3':round(volume(shape),4),'valid':True,'holes':cuts,'mesh':mesh(shape)})
    return {'engine':'OpenCASCADE/OCP','operation':'connection-model','joint_id':str(data.get('joint_id',''))[:120],'units':'mm','parts':out,'step_base64':step_base64(compound),'scope':'Selected joint dimensional solids with actual hole cuts. Bolt shanks have no threads; welds, strength, tolerance chains and full-assembly fit are not verified.'}
