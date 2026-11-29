import math
from .thread_reference import reference,material

def finite(value,name,lo=0,hi=1e7):
    if isinstance(value,bool) or not isinstance(value,(int,float)) or not math.isfinite(value) or not lo<=value<=hi:raise ValueError('Invalid '+name)
    return float(value)


def grade_check(ref,request):
    engagement=request.get('engagement_mm');finish=request.get('finish','uncoated')
    if finish!='uncoated':return {'status':'unsupported','reason':'Only uncoated 6g/6H reference is supported; plated/hot-dip threads need their applicable specification.'}
    if engagement is None:return {'status':'incomplete','reason':'Effective engagement length is required.'}
    e=finite(engagement,'engagement',.01,1000)
    lo,hi=ref['engagement_group_N_mm']
    if not lo<=e<=hi:return {'status':'unsupported','reason':f'Table only supports engagement group N: {lo}..{hi} mm.'}
    if request.get('external_class','6g')!='6g' or request.get('internal_class','6H')!='6H':return {'status':'unsupported','reason':'Only 6g external / 6H internal dimensional reference is loaded.'}
    output={};missing=[]
    for side in ['external','internal']:
        measures=request.get('measured_'+side,{})
        uncertainty=finite(measures.get('uncertainty_mm',0),side+' uncertainty',0,1)
        for name,limits in ref[side].items():
            key=side+'.'+name
            if name not in measures:missing.append(key);continue
            x=finite(measures[name],key,.001,1000);low,high=x-uncertainty,x+uncertainty
            output[key]={'measured_mm':x,'uncertainty_mm':uncertainty,'limits_mm':limits,
                         'status':'outside' if high<limits[0]-1e-9 or low>limits[1]+1e-9 else 'within' if low>=limits[0]-1e-9 and high<=limits[1]+1e-9 else 'indeterminate'}
    status='outside' if any(x['status']=='outside' for x in output.values()) else 'incomplete' if missing else 'indeterminate' if any(x['status']=='indeterminate' for x in output.values()) else 'within'
    return {'status':status,'checks':output,'missing':missing,'scope':'Listed diameters only; pitch/lead/flank/form error, root radius and gauge acceptance not checked. No unique grade inference or ISO conformity certification.'}


def strength_check(ref,request,engagement_mm=None):
    if not request:return {'status':'incomplete','missing':['loads and confirmed preload range']}
    required=['grade','bolt_count','tension_kn','shear_kn','preload_min_kn','preload_max_kn','stiffness_fraction','safety_factor']
    missing=[x for x in required if request.get(x) is None]
    if missing:return {'status':'incomplete','missing':missing}
    d,p=ref['diameter_mm'],ref['pitch_mm'];m=material(request['grade'],d)
    count=finite(request['bolt_count'],'bolt count',1,128)
    if count!=int(count):raise ValueError('Bolt count must be integer')
    tension=finite(request['tension_kn'],'total axial tension',0,1e5)*1000/count
    shear=finite(request['shear_kn'],'total transverse force',0,1e5)*1000/count
    fmin=finite(request['preload_min_kn'],'minimum retained preload',0,1e4)*1000
    fmax=finite(request['preload_max_kn'],'maximum preload',0,1e4)*1000
    if fmin>fmax:raise ValueError('Preload minimum exceeds maximum')
    c=finite(request['stiffness_fraction'],'stiffness/load introduction fraction',0,1)
    gamma=finite(request['safety_factor'],'safety factor',1,10)
    area=math.pi/4*(d-.938194*p)**2
    # Lower retained preload governs separation; upper preload governs bolt stress.
    residual=fmin-(1-c)*tension;fbolt=max(fmax+c*tension,tension)
    sigma=fbolt/area
    out={'material':m,'stress_area_mm2':area,'per_bolt_tension_kn':tension/1000,'maximum_bolt_force_kn':fbolt/1000,
         'remaining_clamp_kn':residual/1000,'axial_stress_mpa':sigma,'safety_factor':gamma,
         'checks':{'proof':sigma<=m['proof_stress_mpa']/gamma,'axial_ultimate':sigma<=m['minimum_tensile_mpa']/gamma,
                   'clamp_retained':residual>0},'missing':[],
         'scope':'Static, concentric, equal load sharing, axial stress + average shear elastic screen. Not ISO16224/VDI2230 or building-code verification.',
         'excluded':['bolt-group eccentricity/prying','bending','fatigue','tightening torsion','slip','plate bearing/tearout','weld/base/anchors','thermal and embedment losses beyond supplied retained preload','thread stripping prediction without verified capacity']}
    if shear>0:
        if request.get('shear_area_mm2') is None:out['missing'].append('verified effective shear area per bolt (including all shear planes)')
        else:
            av=finite(request['shear_area_mm2'],'effective shear area',.01,1e5)
            if av>2*math.pi*d*d/4:raise ValueError('Shear area exceeds supported double-shear shank area')
            tau=shear/av;equivalent=math.sqrt(sigma*sigma+3*tau*tau)
            out.update(shear_stress_mpa=tau,equivalent_stress_mpa=equivalent)
            out['checks']['elastic_combined']=equivalent<=m['minimum_yield_mpa']/gamma
    else:out['checks']['elastic_combined']=sigma<=m['minimum_yield_mpa']/gamma
    if request.get('thread_capacity_kn') is None:out['missing'].append('verified limiting pullout/stripping capacity per bolt for actual nut/tap and engagement')
    else:
        cap=finite(request['thread_capacity_kn'],'verified thread capacity',.001,1e5)
        if not isinstance(request.get('thread_capacity_source'),str) or not request['thread_capacity_source'].strip():out['missing'].append('thread capacity test/calculation source')
        out['thread_allowable_kn']=cap/gamma;out['checks']['thread_capacity']=fbolt/1000<=cap/gamma
        basis_engagement=request.get('thread_capacity_engagement_mm')
        if request.get('thread_capacity_spec')!=ref['id'] or engagement_mm is None or basis_engagement is None:
            out['missing'].append('matching thread size and effective engagement for supplied capacity')
        elif abs(finite(basis_engagement,'capacity engagement',.01,1000)-finite(engagement_mm,'actual engagement',.01,1000))>1e-6:
            out['missing'].append('capacity engagement differs from actual engagement; no extrapolation allowed')
    out['status']='fail' if not all(out['checks'].values()) else 'incomplete' if out['missing'] else 'screen-pass'
    return out


def analyze(data):
    key=data.get('spec','M12');ref=reference(key)
    return {'reference':ref,'grade_assessment':grade_check(ref,data),'strength':strength_check(ref,data.get('strength'),data.get('engagement_mm')),
            'generated_geometry_is_not_a_measurement':True}
