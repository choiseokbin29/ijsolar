import {descriptorFaces} from './member-solids.mjs';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Orthographic outline/hidden-line reference, not a fabrication projection.
export function connectionDrawing(j){
 if(!j)return '';
 const views=[['정면 X–Z',0,2],['측면 Y–Z',1,2],['평면 X–Y',0,1]];
 let out='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 450" role="img" aria-label="연결부 정면 측면 평면 2D"><rect width="1200" height="450" fill="white"/>';
 for(const [idx,[title,x,y]]of views.entries()){
 const parts=j.parts.filter(p=>!['bolt','head','nut','washer','sleeve'].includes(p.kind)),faces=parts.flatMap(p=>descriptorFaces(p).map(f=>({p,f:f.map(q=>q.map(v=>v*1000))}))),pts=faces.flatMap(x=>x.f),lo=[x,y].map(i=>Math.min(...pts.map(p=>p[i]))),hi=[x,y].map(i=>Math.max(...pts.map(p=>p[i]))),scale=Math.min(340/Math.max(1,hi[0]-lo[0]),270/Math.max(1,hi[1]-lo[1])),cx=idx*400+200,to=p=>[cx+(p[x]-(lo[0]+hi[0])/2)*scale,185-(p[y]-(lo[1]+hi[1])/2)*scale];
 out+=`<text x="${idx*400+20}" y="28" font-size="18">${title}</text>`;
 for(const {p,f}of faces)out+=`<polygon points="${f.map(a=>to(a).join(',')).join(' ')}" fill="none" stroke="${p.kind==='connector-shell'||p.kind==='plate'?'#a36729':'#607b83'}" stroke-width=".8"/>`;
 for(const f of j.fasteners){const a=to(f.center_mm),axis=f.axis,rr=Math.max(3,f.hole_mm/2*scale);if(Math.abs(axis[x])+Math.abs(axis[y])<.01)out+=`<circle cx="${a[0]}" cy="${a[1]}" r="${rr}" fill="none" stroke="#bb4b37"/>`;else {const z=f.center_mm.map((v,i)=>v+axis[i]*f.grip_mm/2),b=f.center_mm.map((v,i)=>v-axis[i]*f.grip_mm/2);out+=`<line x1="${to(z)[0]}" y1="${to(z)[1]}" x2="${to(b)[0]}" y2="${to(b)[1]}" stroke="#bb4b37" stroke-dasharray="5 3"/>`;}}
 out+=`<text x="${idx*400+20}" y="355" font-size="14">표시 범위 ${Math.round(hi[0]-lo[0])} × ${Math.round(hi[1]-lo[1])} mm</text>`;
 }
 out+=`<text x="20" y="395" font-size="15">${esc(j.id)} / 볼트 ${j.fasteners.length}개 / 단위 mm / 축선·외곽 참고도</text><text x="20" y="427" font-size="14">형상·천공 위치 입력안 · 실제 구멍 절삭은 CAD 생성 실행 · 절개·용접·공차·강도 미검증</text></svg>`;return out;
}
