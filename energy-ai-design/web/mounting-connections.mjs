// Parametric mounting geometry, mm. Draft geometry, not a certified product library.
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function mountingFactory({plate,boltSet,clipped,newJoint,numbers,add,mul,sub,norm}){
 const unit=v=>mul(v,1/norm(v)),mm=v=>mul(v,1000),support=m=>m.support_a?mm(m.support_a):add(m.a_mm,[0,0,numbers(m.section)[0]/2]);
 function profile(id,kind,label,origin,x,z,along,length,points,material='steel'){
  return {id,kind,label,primitive:'profile',a_mm:add(origin,mul(along,-length/2)),b_mm:add(origin,mul(along,length/2)),profile_u:x,profile_v:z,profile_mm:points,material,density_kg_m3:material==='aluminum'?2700:7850,holes:[]};
 }
 function spacer(j,a,n,length,wall,d,id){j.parts.push({id:j.id+'-S'+id,kind:'sleeve',label:'각관 압궤 방지 슬리브',primitive:'cylinder',a_mm:add(a,mul(n,-(length-2*wall)/2)),b_mm:add(a,mul(n,(length-2*wall)/2)),diameter_mm:d+4,inner_mm:d});}
 return {
 through(b,rail,c){
  const [bh,bw,bt]=numbers(b.section),[rh,,,rt]=numbers(rail.section),theta=Number(rail.roll_deg||0)*Math.PI/180,n=[0,-Math.sin(theta),Math.cos(theta)],u=unit(sub(b.b_mm,b.a_mm)),x=b.a_mm[0],p=add([x,rail.a_mm[1],rail.a_mm[2]],mul(n,-rh/2+rt)),d=dot(sub(p,b.a_mm),u);
  if(d<0||d>norm(sub(b.b_mm,b.a_mm))||x<rail.a_mm[0]||x>rail.b_mm[0])return null;
  const bc=add(b.a_mm,mul(u,d)),bottom=add(bc,mul(n,-bh/2)),grip=dot(sub(p,bottom),n)+c.j2PlateT,center=add(p,mul(n,-grip/2)),j=newJoint('J2','J2-'+b.id+'-'+rail.id,[b.id,rail.id],p,'경사 C형강 하부 플랜지–각관 관통 / 하부 받침판'),bp=clipped(b,bc),rp=clipped(rail,p),pl=plate(j.id+'-PL',add(bottom,mul(n,-c.j2PlateT/2)),n,c.j2PlateWidth,c.j2PlateDepth,c.j2PlateT,'J2 경사 하부 받침판');j.parts.push(bp,rp,pl);
  const edge=c.j2Hole/2+4,available=bw-2*edge,xs=available>=2*c.j2Diameter?[-Math.min(c.j2Pitch/2,available/2),Math.min(c.j2Pitch/2,available/2)]:[0];
  for(const dx of xs){const a=add(center,[dx,0,0]);boltSet(j,a,n,c.j2Diameter,c.j2Hole,grip,[bp,rp,pl],'경사면 수직 관통 / 슬리브',grip+4);spacer(j,add(bc,[dx,0,0]),n,bh,bt,c.j2Hole,dx);}
  j.locations.push({member:b.id,from_a_mm:d,coordinate_mm:bc},{member:rail.id,coordinate_mm:p});j.bracket={family:'inclined-through',base_mm:[bh,bw,bt],plate_thickness_mm:c.j2PlateT};return j;
 },
 angle(b,rail,c){
  const bu=unit(sub(b.b_mm,b.a_mm)),rx=unit(sub(rail.b_mm,rail.a_mm)),theta=Number(rail.roll_deg||0)*Math.PI/180,v=[0,Math.cos(theta),Math.sin(theta)],n=[0,-Math.sin(theta),Math.cos(theta)],sp=support(rail),x=b.a_mm[0],ty=(sp[1]-b.a_mm[1])/(b.b_mm[1]-b.a_mm[1]);
  if(ty<0||ty>1||x<rail.a_mm[0]||x>rail.b_mm[0])return null;
  const [bh,bw,bt]=numbers(b.section),[rh,rw,,rt]=numbers(rail.section),t=c.mountAngleT,A=c.mountAngleLeg,L=c.mountAngleLength,d=c.mountAngleDiameter,hd=c.mountAngleHole;
  if(!(A>=30&&A<=100&&L>=40&&L<=200&&t>=2&&t<A/4&&hd>d&&A/2>hd/2+3&&L>hd*2+12&&A/2+hd/2<rh-rt-3))throw Error('C형강 앵글 치수·구멍 여유를 확인하세요.');
  const railPoint=[x,rail.a_mm[1],rail.a_mm[2]],webFoot=add(add(railPoint,mul(v,-rw/2)),mul(n,-rh/2)),webBolt=add(webFoot,mul(n,A/2)),baseAt=y=>add(b.a_mm,mul(bu,(y-b.a_mm[1])/bu[1])),baseCenter=baseAt(webFoot[1]),baseTop=add(baseCenter,mul([0,-bu[2],bu[1]],bh/2)),rise=dot(sub(webFoot,baseTop),n),H=A+Math.max(0,rise),origin=add(webFoot,mul(n,-rise));
  const j=newJoint('J2','J2-'+b.id+'-'+rail.id,[b.id,rail.id],webBolt,'C형강 웹–앵글 수직면 / 앵글 발판–각관 관통 볼트'),bp=clipped(b,origin,150),rp=clipped(rail,webBolt,150),br=profile(j.id+'-ANGLE','angle-bracket','C형강–각관 L형 연결 앵글',origin,v,n,rx,L,[[-A,0],[0,0],[0,H],[-t,H],[-t,t],[-A,t]]);j.parts.push(bp,rp,br);
  for(const dx of [-L/4,L/4]){const p=add(add(webBolt,mul(rx,dx)),mul(v,(rt-t)/2));boltSet(j,p,v,d,hd,rt+t,[rp,br],'C형강 웹과 앵글 수직면 관통',rt+t+2);j.locations.push({member:rail.id,coordinate_mm:p,from_rail_a_mm:norm(sub(p,rail.a_mm))});}
  const maxPitch=bw-2*(hd/2+4),xs=maxPitch>=2*d?[-Math.min(L/4,maxPitch/2),Math.min(L/4,maxPitch/2)]:[0];
  for(const dx of xs){const top=add(add(origin,mul(v,-A/2)),mul(rx,dx)),bc=baseAt(top[1]),bn=[0,-bu[2],bu[1]],grip=bh+t,center=add(top,mul(n,(t-bh)/2));boltSet(j,center,n,d,hd,grip,[bp,br],'각관 관통 / 압궤 방지 슬리브',grip+4);spacer(j,add(bc,mul(rx,dx)),bn,bh,bt,hd,dx);j.locations.push({member:b.id,coordinate_mm:center,from_a_mm:norm(sub(bc,b.a_mm))});}
  j.bracket={family:'c-rhs-angle',leg_mm:A,length_mm:L,plate_thickness_mm:t,web_height_mm:H,base_mm:[bh,bw,bt],rail_mm:[rh,rw,rt],base_bolts:xs.length};j.status='앵글·천공 형상 입력안 / 재질·절곡 R·접합 강도 미검증';if(xs.length===1)j.status+=' / 좁은 각관: 발판 볼트 1개, 회전 방지 검토 필요';return j;
 },
 clamps(r,rails,c){
  const H=c.j3Frame,t=c.clampT,L=c.clampLength,O=c.clampOverlap,clear=c.clampSideClearance,d=c.j3Diameter,hd=c.j3Hole,rows=new Map(),result=[],issues=[];
  if(!(H>=20&&H<=60&&t>=2&&t<=8&&L>=30&&L<=100&&O>=10&&O<=30&&clear>0&&clear<=3&&hd<=20&&L>hd+8&&c.j3FrameT>=.5&&c.j3FrameT<H/2))throw Error('클램프 프레임 높이·두께·길이·물림 치수를 확인하세요.');
  for(const [i,p]of r.panels.entries()){
   const pts=(p.frameBottomPoints3||p.points3).map(mm),u=unit(sub(pts[1],pts[0])),v=unit(sub(pts[3],pts[0])),n=unit(cross(u,v)),len=norm(sub(pts[3],pts[0])),w=norm(sub(pts[1],pts[0]));
   for(const ratio of [Number(c.railOffset),1-Number(c.railOffset)]){const a=add(pts[0],mul(v,len*ratio)),b=add(a,mul(u,w)),key=p.tier+'|'+a[1].toFixed(3)+'|'+a[2].toFixed(3),row=rows.get(key)||[];row.push({id:'PN'+(i+1),tier:p.tier,a,b,u,v,n,len,ratio});rows.set(key,row);}
  }
  let index=0;
  for(const row of rows.values()){
   row.sort((a,b)=>a.a[0]-b.a[0]);
   const make=(left,right)=>{
    const e=left||right,u=e.u,v=e.v,n=e.n,isMid=!!(left&&right),q=isMid?mul(add(left.b,right.a),.5):left?left.b:right.a,gap=isMid?dot(sub(right.a,left.b),u):0,rail=rails.find(m=>m.tier===e.tier&&Math.abs(support(m)[1]-q[1])<.1&&q[0]>=m.a_mm[0]-.1&&q[0]<=m.b_mm[0]+.1);
    if(!rail){issues.push(e.id+' 클램프 지지 C형강 없음');return;}
    if(isMid&&(gap-2*clear<hd+4||gap>100)){issues.push(left.id+'–'+right.id+' 패널 간격 '+gap.toFixed(1)+'mm: 미드 클램프 중앙부·구멍 여유 부족 또는 지원 범위 초과');return;}
    const id='J3-CL'+(++index),j=newJoint('J3',id,[...(left?[left.id]:[]),...(right?[right.id]:[]),rail.id],q,isMid?'미드 클램프: 인접 패널 프레임 2개를 함께 고정':'엔드 클램프: 배열 끝 프레임 고정'),rt=numbers(rail.section).at(-1),rp=clipped(rail,q,130);j.parts.push(rp);
    const sign=left?1:-1,foot=25,axis=isMid?u:mul(u,sign),stem=gap/2-clear,B=gap+2*O,poly=isMid?[[-B/2,H],[ -stem,H],[-stem,H-10],[stem,H-10],[stem,H],[B/2,H],[B/2,H+t],[-B/2,H+t]]:[[-O,H],[0,H],[0,0],[foot+t,0],[foot+t,t],[t,t],[t,H+t],[-O,H+t]],cl=profile(id+'-BODY',isMid?'mid-clamp':'end-clamp',isMid?'T형 미드 클램프':'엔드 클램프',q,axis,n,v,L,poly,'aluminum');j.parts.push(cl);
    for(const [p,which]of [[left,'L'],[right,'R']])if(p){const inward=p===left?mul(u,-1):u,edge=p===left?p.b:p.a,frame=profile(id+'-FRAME-'+which,'panel-frame','패널 프레임 C형 가정 단면',edge,inward,n,v,Math.max(150,L+20),[[0,0],[30,0],[30,c.j3FrameT],[c.j3FrameT,c.j3FrameT],[c.j3FrameT,H-c.j3FrameT],[30,H-c.j3FrameT],[30,H],[0,H]],'aluminum');j.parts.push(frame);j.locations.push({member:p.id,from_short_edge_mm:p.len*p.ratio,coordinate_mm:edge,rail:rail.id});}
    const top=isMid?H+t:t,grip=top+rt,holeXY=isMid?q:add(q,mul(axis,t+foot/2)),boltCenter=add(holeXY,mul(n,(top-rt)/2));boltSet(j,boltCenter,n,d,hd,grip,[rp,cl],'클램프와 C형강 상부 플랜지 관통 / 패널 프레임 무천공',grip+2);
    j.bracket={family:isMid?'mid-clamp':'end-clamp',frame_height_mm:H,panel_gap_mm:gap,overlap_mm:O,length_mm:L,plate_thickness_mm:t,overall_width_mm:isMid?B:O+foot+t,neck_width_mm:isMid?gap-2*clear:0,panel_count:isMid?2:1};j.status='사내 클램프 형상 초안 / 프레임 허용 체결구역·재질·강도 미검증';result.push(j);
   };
   make(null,row[0]);for(let i=1;i<row.length;i++)make(row[i-1],row[i]);make(row.at(-1),null);
  }
  return {joints:result,issues};
 }
 };
}
