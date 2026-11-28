"""Inspect STEP solids in mm. Geometric results, not manufacturing certification."""
import json, sys
import cadquery as cq
from OCP.BRepAlgoAPI import BRepAlgoAPI_Common
from OCP.BRepCheck import BRepCheck_Analyzer

def inspect(parts, kernel_tolerance_mm, fabrication_clearance_mm):
    if not 0 < kernel_tolerance_mm <= .1:
        raise ValueError('kernel_tolerance_mm must be >0 and <=0.1')
    if fabrication_clearance_mm < 0:
        raise ValueError('fabrication_clearance_mm must be >=0')
    results=[]
    for name,shape in parts:
        if not BRepCheck_Analyzer(shape.wrapped).IsValid() or not shape.Solids():
            raise ValueError('Invalid or non-solid shape: '+name)
    for i,(name,a) in enumerate(parts):
        for other,b in parts[i+1:]:
            op=BRepAlgoAPI_Common(a.wrapped,b.wrapped)
            op.SetFuzzyValue(kernel_tolerance_mm)
            op.Build()
            if not op.IsDone():
                raise RuntimeError('Boolean operation failed')
            volume=cq.Shape.cast(op.Shape()).Volume()
            gap=a.distance(b)
            status='interference' if volume>kernel_tolerance_mm**3 else 'contact' if gap<=kernel_tolerance_mm else 'clearance-shortfall' if gap<fabrication_clearance_mm else 'clear'
            results.append(dict(parts=[name,other],status=status,intersection_mm3=volume,minimum_gap_mm=gap))
    return dict(engine='CadQuery/OpenCASCADE',kernel_tolerance_mm=kernel_tolerance_mm,fabrication_clearance_mm=fabrication_clearance_mm,results=results,scope='Nominal STEP geometry; clearance threshold is not a tolerance-stack analysis. Thread engagement requires modeled thread geometry.')

if __name__=='__main__':
    request=json.load(sys.stdin)
    parts=[(p['id'],cq.importers.importStep(p['step_path']).val()) for p in request['parts']]
    print(json.dumps(inspect(parts,request['kernel_tolerance_mm'],request['fabrication_clearance_mm']),ensure_ascii=False))
