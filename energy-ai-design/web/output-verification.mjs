// Verify serialized deliverables, not just the pre-export object.
export async function verifyBundle(r,entries,{skpLines,expectedDxfLines,pdfLib}){
 const entry=name=>{const f=entries.find(x=>x.name===name);if(!f||!f.blob.size)throw Error('출력 파일 누락: '+name);return f.blob;};
 const json=async name=>JSON.parse(await entry(name).text()),check=(test,name)=>{if(!test)throw Error('출력 대조 실패: '+name);};
 const design=await json('04_design.json'),members=await json('07_member_schedule.json'),joints=await json('08_connections.json'),details=await json('10_member_dimension_details.json'),cut=await json('12_cutting_procurement.json');
 const count=r.structure.posts.length+r.structure.members.length,ids=new Set(members.map(m=>m.id)),jointIds=new Set(joints.joints.map(j=>j.id));
 check(design.panels.length===r.panels.length&&design.designRevision===r.designRevision,'설계 파일 패널·버전');
 check(design.posts.length+design.members.length===count&&members.length===count&&ids.size===count,'부재 수·ID');
 check(details.members.length===count&&details.members.every(m=>ids.has(m.id)&&m.joint_ids.every(id=>jointIds.has(id))),'부재 상세·체결 참조');
 check(cut.pieces.length===count&&cut.pieces.every(m=>ids.has(m.id))&&cut.procurement.allocated_members+cut.procurement.unresolved_members===count,'절단표 수량 보존');
 check(joints.joints.length===jointIds.size&&cut.pieces.every(m=>m.joint_ids.every(id=>jointIds.has(id))),'체결 ID 일치');
 const qty=await entry('05_quantities.csv').text(),qtyRows=qty.trim().split(/\r?\n/).slice(1),qtyCount=qtyRows.reduce((n,row)=>n+Number(row.match(/,([^,]+),[^,]+$/)?.[1]),0);check(qtyCount===count,'물량 CSV 수량');
 const dxf=await entry('01_dimensioned_views.dxf').text(),lines=(dxf.match(/(?:^|\n)0\nLINE\n/g)||[]).length;check(lines===expectedDxfLines&&lines>0&&!/\n(?:NaN|Infinity|undefined)\n/.test(dxf),'DXF LINE 엔티티·수치');
 check(skpLines>0,'SKP 실제 파일 읽기');
 const pdf=await pdfLib.PDFDocument.load(await entry('03_drawings_and_quantities.pdf').arrayBuffer()),pdfPages=pdf.getPageCount();check(pdfPages>0,'도면 PDF 페이지');
 const bytes=new Uint8Array(await entry('02_structure.skp').arrayBuffer());check(bytes.length>100,'SKP 바이트');
 check((await entry('13_cutting_layout.svg').text()).includes('<svg'),'절단도 SVG');
 return {schema:'energy-export-verification/1',designRevision:r.designRevision,panels:r.panels.length,kw:r.kw,posts:r.structure.posts.length,members:count,joints:joints.joints.length,fasteners:joints.joints.reduce((n,j)=>n+j.fasteners.length,0),quantityCsvCount:qtyCount,cutAllocated:cut.procurement.allocated_members,cutUnresolved:cut.procurement.unresolved_members,stockBars:cut.groups.reduce((n,g)=>n+g.stock_count,0),dxfLines:lines,skpReadLines:skpLines,skpBytes:bytes.length,pdfPages,files:entries.map(e=>({name:e.name,bytes:e.blob.size})),scope:'실제 직렬화 파일·수량·기본 형식 대조. SketchUp 외부 앱 호환, 구조 강도, 전체 체결 CAD 전수검사 아님'};
}
