import math, re, os, tempfile, time
from OCP.gp import gp_Pnt, gp_Vec
from OCP.BRepBuilderAPI import BRepBuilderAPI_MakePolygon, BRepBuilderAPI_MakeFace
from OCP.BRepPrimAPI import BRepPrimAPI_MakePrism
from OCP.BRepAlgoAPI import BRepAlgoAPI_Common, BRepAlgoAPI_Fuse
from OCP.BRepExtrema import BRepExtrema_DistShapeShape
from OCP.BRepCheck import BRepCheck_Analyzer
from OCP.BRepGProp import BRepGProp
from OCP.GProp import GProp_GProps
from OCP.STEPControl import STEPControl_Reader
from OCP.IFSelect import IFSelect_RetDone
from OCP.TopExp import TopExp_Explorer
from OCP.TopAbs import TopAbs_SOLID, TopAbs_FACE
from OCP.Interface import Interface_Static


def number(x, name, lo=-1e7, hi=1e7):
    if isinstance(x, bool) or not isinstance(x, (int, float)) or not math.isfinite(x) or not lo <= x <= hi:
        raise ValueError('Invalid '+name)
    return float(x)


def interval(x, name):
    if not isinstance(x, list) or len(x) != 2:
        raise ValueError(name+' requires [minimum, maximum] in mm')
    a, b = [number(v, name, 0, 1e5) for v in x]
    if a > b: raise ValueError('Reversed '+name)
    return a, b


def dimension_checks(data):
    output = {}
    if data.get('fit'):
        f = data['fit']; h = interval(f['hole_mm'], 'hole'); b = interval(f['shaft_mm'], 'shaft')
        pos = number(f.get('relative_position_error_mm', 0), 'relative position error', 0, 1000)
        required = number(f.get('required_radial_clearance_mm', 0), 'required radial clearance', 0, 1000)
        gap = (h[0]-b[1])/2-pos
        output['fit'] = {'minimum_radial_clearance_mm': gap, 'required_radial_clearance_mm': required,
                         'status': 'pass' if gap >= required else 'fail',
                         'scope': 'Worst-case diameter intervals and relative radial axis error only; form, tilt and deformation excluded.'}
    if data.get('stack'):
        s = data['stack']; available = interval(s['available_mm'], 'available')
        terms = s['terms_mm']
        if not isinstance(terms, list) or not 1 <= len(terms) <= 30: raise ValueError('Stack requires 1..30 terms')
        spans = [interval(t, 'stack term') for t in terms]
        gap = [available[0]-sum(t[1] for t in spans), available[1]-sum(t[0] for t in spans)]
        required = number(s.get('required_mm', 0), 'required stack clearance', 0, 1000)
        output['stack'] = {'clearance_mm': gap, 'status': 'pass' if gap[0] >= required else 'fail',
                           'scope': 'One-dimensional independent worst-case stack; no GD&T or statistical analysis.'}
    if data.get('thread'):
        t = data['thread']; ext = t['external']; internal = t['internal']
        ep = number(ext['pitch_mm'], 'external pitch', .1, 20); ip = number(internal['pitch_mm'], 'internal pitch', .1, 20)
        for item in [ext, internal]:
            if item.get('hand') not in ['RH', 'LH']: raise ValueError('Thread hand must be RH or LH')
            if item.get('starts', 1) != 1: raise ValueError('Only single-start threads supported')
        ed = interval(ext['pitch_diameter_mm'], 'external pitch diameter'); ind = interval(internal['pitch_diameter_mm'], 'internal pitch diameter')
        length = interval(t['effective_engagement_mm'], 'effective engagement')
        required = number(t['required_engagement_mm'], 'required engagement', .01, 1000)
        checks = {'pitch_matches': abs(ep-ip) <= 1e-9, 'hand_matches': ext['hand'] == internal['hand'],
                  'pitch_diameter_clearance': ind[0] >= ed[1], 'engagement_sufficient': length[0] >= required}
        output['thread'] = {'checks': checks, 'status': 'pass' if all(checks.values()) else 'fail',
                            'minimum_pitch_diameter_clearance_mm': ind[0]-ed[1],
                            'minimum_effective_turns': length[0]/ep,
                            'not_checked': ['major/minor diameters', 'flank angle', 'helix profile interference unless supplied in STEP',
                                            'ISO tolerance class derivation', 'stripping/load strength', 'surface finish'],
                            'scope': 'User-supplied dimensional limits only. Not a complete thread acceptance test.'}
    return output


def vector(value, name):
    if not isinstance(value, list) or len(value) != 3: raise ValueError(name+' requires xyz')
    return [number(v, name) for v in value]


def member_shape(p):
    a = vector(p['a_mm'], 'a'); b = vector(p['b_mm'], 'b')
    axis = [b[i]-a[i] for i in range(3)]; length = math.sqrt(sum(v*v for v in axis))
    if length < .001: raise ValueError('Zero-length member')
    z = [v/length for v in axis]; ref = [0, 1, 0] if abs(z[2]) > .9 else [0, 0, 1]
    cross = lambda a,b: [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]
    u = cross(ref,z); un = math.sqrt(sum(v*v for v in u)); u = [v/un for v in u]; v = cross(z,u)
    roll = math.radians(number(p.get('roll_deg',0), 'roll', -3600, 3600)); co, si = math.cos(roll), math.sin(roll)
    u,v = ([co*u[i]+si*v[i] for i in range(3)], [co*v[i]-si*u[i] for i in range(3)])
    text = p['section']; nums = [float(n) for n in re.findall(r'\d+(?:\.\d+)?',text)]
    if len(nums) not in [3,4]: raise ValueError('Unsupported section '+text)
    h,w = nums[:2]; t=nums[-1]
    if not 0 < t < min(h,w)/2 or max(h,w)>3000: raise ValueError('Invalid section dimensions')
    if text.startswith('C-') and len(nums)==4:
        lip=nums[2]
        if not t < lip < h/2: raise ValueError('Invalid lip')
        rects=[(-w/2,-h/2,t,h),(-w/2,-h/2,w,t),(-w/2,h/2-t,w,t),(w/2-t,-h/2,t,lip),(w/2-t,h/2-lip,t,lip)]
    elif text.startswith('H') and len(nums)==4:
        web=nums[2]
        if not 0 < web < w: raise ValueError('Invalid web')
        rects=[(-web/2,-h/2,web,h),(-w/2,-h/2,w,t),(-w/2,h/2-t,w,t)]
    elif '각관' in text and len(nums)==3:
        rects=[(-w/2,-h/2,t,h),(w/2-t,-h/2,t,h),(-w/2,-h/2,w,t),(-w/2,h/2-t,w,t)]
    else: raise ValueError('Unsupported section '+text)
    shape=None
    for x,y,ww,hh in rects:
        poly=BRepBuilderAPI_MakePolygon()
        for xx,yy in [(x,y),(x+ww,y),(x+ww,y+hh),(x,y+hh)]:
            poly.Add(gp_Pnt(*[a[i]+xx*u[i]+yy*v[i] for i in range(3)]))
        poly.Close(); block=BRepPrimAPI_MakePrism(BRepBuilderAPI_MakeFace(poly.Wire()).Face(),gp_Vec(*axis)).Shape()
        if shape is None: shape=block
        else:
            fuse=BRepAlgoAPI_Fuse(shape,block); fuse.Build()
            if not fuse.IsDone(): raise ValueError('Section union failed')
            shape=fuse.Shape()
    return shape


def step_shape(text):
    if not isinstance(text,str) or len(text)>2_000_000 or not text.lstrip().startswith('ISO-10303-21;'):
        raise ValueError('ASCII STEP required (max 2 MB per part)')
    path=None
    try:
        with tempfile.NamedTemporaryFile(suffix='.step',delete=False) as f:
            f.write(text.encode('utf-8'));path=f.name
        Interface_Static.SetCVal_s('xstep.cascade.unit','MM')
        reader=STEPControl_Reader()
        if reader.ReadFile(path)!=IFSelect_RetDone: raise ValueError('STEP parse failed')
        reader.SetSystemLengthUnit(1.0)
        if reader.TransferRoots()<1: raise ValueError('STEP has no roots')
        return reader.OneShape()
    finally:
        if path: os.unlink(path)


def run(data):
    if not isinstance(data,dict): raise ValueError('JSON object required')
    if data.get('operation') == 'thread-analysis':
        from .thread_engineering import analyze
        return dict(engine='OpenCASCADE/OCP', **analyze(data))
    if data.get('operation') == 'thread-model':
        from .thread_geometry import generate
        return generate(data)
    if data.get('operation') == 'connection-model':
        from .connections import generate
        return generate(data)
    if data.get('operation') not in [None, 'inspect']:raise ValueError('Unsupported operation')
    tol=number(data.get('kernel_tolerance_mm', .001),'kernel tolerance', .000001,.1)
    clearance=number(data.get('required_clearance_mm',0),'required clearance',0,100)
    result={'engine':'OpenCASCADE/OCP','units':'mm','kernel_tolerance_mm':tol,
            'dimensional_checks':dimension_checks(data),'parts':[], 'pairs':[], 'complete':True,
            'scope':'Nominal solid geometry. Intended contacts and bolt/nut engagement require interpretation. No manufacturing certification.'}
    parts=data.get('parts',[])
    if not isinstance(parts,list) or len(parts)>32: raise ValueError('At most 32 parts per request')
    if len(parts)==1: raise ValueError('At least two parts needed for interference check')
    started=time.monotonic();shapes=[];seen=set()
    for p in parts:
        name=p.get('id')
        if not isinstance(name,str) or not 1<=len(name)<=120 or name in seen: raise ValueError('Unique part ID required')
        seen.add(name)
        shape=step_shape(p['step']) if 'step' in p else member_shape(p)
        valid=BRepCheck_Analyzer(shape).IsValid(); solids=TopExp_Explorer(shape,TopAbs_SOLID)
        faces=TopExp_Explorer(shape,TopAbs_FACE); count=0
        while faces.More(): count+=1;faces.Next()
        if count>2000: raise ValueError('Too many faces; split into smaller assemblies')
        if not valid or not solids.More(): raise ValueError('Invalid or non-solid part: '+name)
        shapes.append((name,shape));result['parts'].append({'id':name,'valid':True,'faces':count})
    total=len(shapes)*(len(shapes)-1)//2;result['total_pairs']=total
    for i,(a,sa) in enumerate(shapes):
        for b,sb in shapes[i+1:]:
            if time.monotonic()-started>45:
                result['complete']=False;result['reason']='45 second computation budget reached';return result
            distance=BRepExtrema_DistShapeShape(sa,sb);distance.Perform()
            if not distance.IsDone(): raise RuntimeError('Distance calculation failed')
            gap=distance.Value();volume=0
            if gap<=tol:
                common=BRepAlgoAPI_Common(sa,sb);common.SetFuzzyValue(tol);common.Build()
                if not common.IsDone(): raise RuntimeError('Boolean operation failed')
                props=GProp_GProps();BRepGProp.VolumeProperties_s(common.Shape(),props);volume=abs(props.Mass())
            threshold=max(tol**3,1e-9)
            status='interference' if volume>threshold else 'contact' if gap<=tol else 'clearance-shortfall' if gap<clearance else 'clear'
            result['pairs'].append({'parts':[a,b],'status':status,'minimum_gap_mm':gap,'intersection_mm3':volume})
    return result
