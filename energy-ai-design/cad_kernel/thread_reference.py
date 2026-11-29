"""Traceable coarse-thread 6g/6H dimensional reference; not a compliance certificate."""
THREAD_SOURCE='https://assets.eu.ctfassets.net/0vp0u5uh75zd/2tYqENAuufvdsudjM8Qbrc/b3461eaa59c2203d3a8b9509ac24dacf/096_098_Metric_ISOthreads_Fastening_EN_01_2025.pdf'
MATERIAL_SOURCE='https://www.jungkum.com/en/tech/carbon-steel-property-class'
# diameter, pitch, normal engagement low/high, d min/max, d2 min/max, D2 min/max, D1 min/max
_ROWS={
'M6':(6,1,3,9,5.794,5.974,5.212,5.324,5.350,5.500,4.917,5.153),
'M8':(8,1.25,4,12,7.760,7.972,7.042,7.160,7.188,7.348,6.647,6.912),
'M10':(10,1.5,5,15,9.732,9.968,8.862,8.994,9.026,9.206,8.376,8.676),
'M12':(12,1.75,6,18,11.701,11.966,10.679,10.829,10.863,11.063,10.106,10.441),
'M14':(14,2,8,24,13.682,13.962,12.503,12.663,12.701,12.913,11.835,12.210),
'M16':(16,2,8,24,15.682,15.962,14.503,14.663,14.701,14.913,13.835,14.210),
'M20':(20,2.5,10,30,19.623,19.958,18.164,18.334,18.376,18.600,17.294,17.744),
'M24':(24,3,12,36,23.577,23.952,21.803,22.003,22.051,22.316,20.752,21.252),
}

def reference(key):
    if key not in _ROWS:raise ValueError('Supported coarse threads: '+', '.join(_ROWS))
    a=_ROWS[key]
    return {'id':key,'diameter_mm':a[0],'pitch_mm':a[1],'engagement_group_N_mm':list(a[2:4]),
            'external_class':'6g','internal_class':'6H',
            'external':{'major_diameter_mm':list(a[4:6]),'pitch_diameter_mm':list(a[6:8])},
            'internal':{'pitch_diameter_mm':list(a[8:10]),'minor_diameter_mm':list(a[10:12])},
            'basis':'Bossard 01-2025, page 97, ISO 965 coarse thread table; normal engagement; not verified against ISO 965-1:2026 revisions',
            'source':THREAD_SOURCE}


def material(grade,d):
    table={'8.8':(800,640,580) if d<=16 else (830,660,600),'10.9':(1040,940,830),'12.9':(1220,1100,970)}
    if grade not in table:raise ValueError('Supported steel classes: 8.8, 10.9, 12.9')
    rm,rp,sp=table[grade]
    return {'class':grade,'minimum_tensile_mpa':rm,'minimum_yield_mpa':rp,'proof_stress_mpa':sp,
            'basis':'Manufacturer reference to ISO 898-1:2013 Table 3; assumed conforming carbon/alloy steel product', 'source':MATERIAL_SOURCE}
