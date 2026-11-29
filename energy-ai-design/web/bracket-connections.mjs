// Parametric fabricated bracket inputs, in mm. Product certification and strength are separate.
export const sectionCatalog={post:['각관 100 × 100 × 2.8T','각관 150 × 150 × 2.8T','각관 200 × 200 × 2.8T'],base:['각관 100 × 100 × 2.8T','각관 100 × 50 × 2.8T','각관 60 × 30 × 2.8T'],rail:['C-75 × 45 × 15 × 2.8T','C-60 × 30 × 10 × 2.8T']};
export const connectorCatalog={connectorJ1:[['socket','U형 소켓·양측판 브래킷 (자동 치수)'],['cleat','기존 용접 측판']],connectorJ2:[['through','각관 관통 볼트·하부 받침판'],['angle','C형강 웹–각관 앵글 브래킷']],connectorJ4:[['socket-l','L형 각관 감싸기 조인트'],['socket-t','T형 각관 감싸기 조인트'],['angle','L형 브래킷'],['cover','T형 상부 연결판'],['weld','끝단 용접']],foundationMode:[['auto','기부판·앵커 자동 치수 (입력안)'],['none','기부 생성 안 함']]};
export function bracketFactory({plate,boltSet,clipped,newJoint,numbers,add,mul,sub,norm}){
 const span=p=>norm(sub(p.b_mm,p.a_mm));
 const sleeve=(j,id,q,axis,L,h)=>j.parts.push({id:j.id+id,kind:'sleeve',label:'각관 압궤방지 슬리브',primitive:'cylinder',a_mm:add(q,mul(axis,-L/2)),b_mm:add(q,mul(axis,L/2)),diameter_mm:h+4,inner_mm:h});
 return {
 socket(p,b,c){const [ph,pw,pt]=numbers(p.section),[bh,bw,bt]=numbers(b.section),q=p.b_mm,t=c.j1PlateT,g=c.bracketClearance??1,depth=Math.min(Number(c.connectorInsertion??Math.max(120,ph)),span(p)-20);if(depth<60)throw Error('소켓 삽입 길이를 확보할 기둥 길이가 부족합니다.');const j=newJoint('J1','J1-'+p.id,[p.id,b.id],q,'각관별 소켓 + 경사 베이스 양측판 볼트 브래킷'),pp=clipped(p,q),bp=clipped(b,q),forward=q[1]>(b.a_mm[1]+b.b_mm[1])/2?-1:1;
 // Cap replaces the top t mm of the column; base geometry stays in its original seat.
 pp.b_mm=[...q];pp.b_mm[2]-=t;j.parts.push(pp,bp);
 const cap=plate(j.id+'-CAP',[q[0],q[1],q[2]-t/2],[0,0,1],Math.max(pw,bw)+2*(t+g),Math.max(ph,100)+2*(t+g),t,'기둥 상부 받침판');j.parts.push(cap);
 const lower=[-1,1].map((s,i)=>plate(j.id+'-SOCKET-X'+i,[q[0]+s*(pw/2+g+t/2),q[1],q[2]-t-depth/2],[1,0,0],ph+2*g,depth,t,'소켓 측면판'));j.parts.push(...lower);
 for(const [i,sign]of [-1,1].entries())j.parts.push(plate(j.id+'-SOCKET-Y'+i,[q[0],q[1]+sign*(ph/2+g+t/2),q[2]-t-depth/2],[0,1,0],pw+2*(g+t),depth,t,'소켓 전후판'));
 const y0=q[1]+forward*60,z0=b.a_mm[2]+(y0-b.a_mm[1])/(b.b_mm[1]-b.a_mm[1])*(b.b_mm[2]-b.a_mm[2]),H=Math.max(bh+80,z0-q[2]+bh/2+30),cheeks=[-1,1].map((sign,i)=>plate(j.id+'-CHEEK'+i,[q[0]+sign*(bw/2+g+t/2),q[1]+forward*45,q[2]+(H-t)/2],[1,0,0],Math.max(150,ph),H+t,t,'베이스 양측 고정판'));j.parts.push(...cheeks);
 for(const d of [35,75]){const y=q[1]+forward*d,k=(y-b.a_mm[1])/(b.b_mm[1]-b.a_mm[1]),a=[q[0],y,b.a_mm[2]+k*(b.b_mm[2]-b.a_mm[2])];boltSet(j,a,[1,0,0],c.j1Diameter,c.j1Hole,bw+2*(g+t),[bp,...cheeks],'소켓 상부 베이스 관통');sleeve(j,'-BS'+d,a,[1,0,0],bw-2*bt,c.j1Hole);j.locations.push({member:b.id,from_end_mm:Math.min(k,1-k)*span(b),coordinate_mm:a});}
 const a=[q[0],q[1],q[2]-t-depth/2];boltSet(j,a,[1,0,0],c.j1Diameter,c.j1Hole,pw+2*(g+t),[pp,...lower],'소켓 하부 기둥 관통');sleeve(j,'-PS',a,[1,0,0],pw-2*pt,c.j1Hole);
 j.bracket={family:'socket',post_mm:[ph,pw,pt],base_mm:[bh,bw,bt],clearance_mm:g,insertion_mm:depth,plate_thickness_mm:t};j.status='제작 브래킷 치수 입력안 · 기성품/강도 검증 전';return j;},

 socketTie(b,target,end,c){
 const q=end==='a'?b.a_mm:b.b_mm,sign=end==='a'?1:-1,[bh,bw,bt]=numbers(b.section),[th,tw,tt]=numbers(target.section),t=c.j2PlateT,g=c.bracketClearance??1,L=c.connectorInsertion??140;
 if(!(L>=80&&L<=400&&g>0&&g<=10))throw Error('조인트 삽입 80~400mm, 편측 여유 0 초과~10mm를 입력하세요.');
 const j=newJoint('J4',`J4-${b.id}-${end}`,[b.id,target.id],q,'각관 감싸기 '+(c.connectorJ4==='socket-t'?'T형':'L형')+' 제작 조인트'),bp=clipped(b,q,L+60),tp=clipped(target,q,L+60);j.parts.push(bp,tp);
 const axis=m=>{const d=sub(m.b_mm,m.a_mm);return mul(d,1/norm(d))},u=axis(target),v=axis(b),len=norm(sub(target.b_mm,target.a_mm)),at=Math.max(0,Math.min(len,(q[1]-target.a_mm[1])/(target.b_mm[1]-target.a_mm[1])*len)),both=c.connectorJ4==='socket-t';
 const range=both?[Math.max(0,at-L),Math.min(len,at+L)]:at<len/2?[at,Math.min(len,at+L)]:[Math.max(0,at-L),at];
 const shell=(id,m,a,z,h,w)=>({id:j.id+id,kind:'connector-shell',label:id==='-MAIN'?'주 베이스 감싸기 소켓':'가로 각관 감싸기 소켓',section:`각관 ${h+2*(g+t)} × ${w+2*(g+t)} × ${t}T`,a_mm:a,b_mm:z,holes:[]});
 const main=shell('-MAIN',target,add(target.a_mm,mul(u,range[0])),add(target.a_mm,mul(u,range[1])),th,tw),branch=shell('-BRANCH',b,add(q,mul(v,sign*0)),add(q,mul(v,sign*Math.min(L,span(b)))),bh,bw);j.parts.push(main,branch);
 const drill=(member,sh,a,n,w,wall,id)=>{boltSet(j,a,n,c.j2Diameter,c.j2Hole,w+2*(g+t),[member,sh],'감싸기 소켓 관통 / 분기부 절개·접합 제작 상세 미확정');sleeve(j,id,a,n,w-2*wall,c.j2Hole);j.locations.push({member:member.id,coordinate_mm:a,from_a_mm:norm(sub(a,member.a_mm))});};
 for(const d of [L*.3,L*.7]){if(d>=span(b)-10)continue;drill(bp,branch,add(q,mul(v,sign*d)),[0,1,0],bw,bt,'-BS'+d);}
 const intervals=both?[[range[0],at],[at,range[1]]]:[range];for(const [a,z]of intervals){if(z-a<80)continue;for(const f of [.3,.7])drill(tp,main,add(target.a_mm,mul(u,a+(z-a)*f)),[1,0,0],tw,tt,'-MS'+(a+(z-a)*f));}
 j.bracket={family:c.connectorJ4,base_mm:[th,tw,tt],branch_mm:[bh,bw,bt],clearance_mm:g,insertion_mm:L,plate_thickness_mm:t,main_length_mm:range[1]-range[0],branch_length_mm:Math.min(L,span(b)),active_main_arms:intervals.filter(([a,z])=>z-a>=80).length};if(both&&j.bracket.active_main_arms<2){j.bracket.requested_family='socket-t';j.bracket.family='socket-l';j.description='끝단 연결: T형 요청 → L형 감싸기 적용 (주 부재가 한쪽에만 있음)';}j.status='형상·천공 입력안 / 분기부 절개·용접·강도·공구 접근 미검증';return j;
 },
 tie(b,target,end,c){const q=end==='a'?b.a_mm:b.b_mm,[bh,bw]=numbers(b.section),[th,tw]=numbers(target.section),sign=end==='a'?1:-1,t=c.j2PlateT,L=Math.max(140,tw+100),j=newJoint('J4',`J4-${b.id}-${end}`,[b.id,target.id],q,c.connectorJ4==='cover'?'상부 연결판 관통 볼트':'L형 브래킷 관통 볼트'),bp=clipped(b,q,180),tp=clipped(target,q,180);j.parts.push(bp,tp);
 if(c.connectorJ4==='cover'){const z=q[2]+Math.max(bh,th)/2+t/2,main=plate(j.id+'-T-HEAD',[target.a_mm[0],q[1],z],[0,0,1],tw,Math.max(bw,tw)+80,t,'T형 연결판 가로부'),stem=plate(j.id+'-T-STEM',[q[0]+sign*60,q[1],z],[0,0,1],120,bw,t,'T형 연결판 세로부');j.parts.push(main,stem);for(const [m,xx,pl]of [[tp,target.a_mm[0],main],[bp,q[0]+sign*60,stem]]){const h=m===tp?th:bh,a=[xx,q[1],q[2]+(Math.max(bh,th)-h+t)/2];boltSet(j,a,[0,0,1],c.j2Diameter,c.j2Hole,h+t,[m,pl],'T형 연결판 관통');sleeve(j,'-S'+m.id,[xx,q[1],q[2]],[0,0,1],h-2*numbers(m.section).at(-1),c.j2Hole);}}

 else {const cornerX=target.a_mm[0]+sign*tw/2,forward=q[1]>(target.a_mm[1]+target.b_mm[1])/2?-1:1,sideY=bw/2+1;
 const pa=plate(j.id+'-LA',[cornerX+sign*50,q[1]+forward*(sideY+t/2),q[2]],[0,1,0],100,bh,t,'L型 가로 연결재 날개'),pv=plate(j.id+'-LB',[cornerX+sign*t/2,q[1]+forward*(sideY+t+35),q[2]],[1,0,0],70,th,t,'L型 베이스 직각 날개');j.parts.push(pa,pv);
 const a=[q[0]+sign*50,q[1]+forward*(1+t)/2,q[2]];boltSet(j,a,[0,1,0],c.j2Diameter,c.j2Hole,bw+1+t,[bp,pa],'가로 연결재 L 브래킷');sleeve(j,'-TS',[a[0],q[1],q[2]],[0,1,0],bw-2*numbers(b.section).at(-1),c.j2Hole);
 const yy=q[1]+forward*(sideY+t+35),k=(yy-target.a_mm[1])/(target.b_mm[1]-target.a_mm[1]),zz=target.a_mm[2]+k*(target.b_mm[2]-target.a_mm[2]),a2=[target.a_mm[0]+sign*t/2,yy,zz];pv.a_mm[2]+=zz-q[2];pv.b_mm[2]+=zz-q[2];boltSet(j,a2,[1,0,0],c.j2Diameter,c.j2Hole,tw+t,[tp,pv],'주 베이스–직각 날개 관통');sleeve(j,'-MS',[target.a_mm[0],yy,zz],[1,0,0],tw-2*numbers(target.section).at(-1),c.j2Hole);}

 j.locations.push({member:b.id,from_end_mm:0,coordinate_mm:q},{member:target.id,from_a_mm:norm(sub(q,target.a_mm))});j.bracket={family:c.connectorJ4,plate_thickness_mm:t};return j;},
 foundation(p,c){const q=p.a_mm,[h,w]=numbers(p.section),t=Math.max(10,Math.ceil(Math.max(h,w)/20)),W=w+140,H=h+140,d=16,hd=18,e=30,j=newJoint('J0','J0-'+p.id,[p.id,'기존 지붕·기초 확인 필요'],q,'기둥 기부판 + 앵커 4개 자동 치수 입력안'),pp=clipped(p,q,160),pl=plate(j.id+'-PL',[q[0],q[1],q[2]-t/2],[0,0,1],W,H,t,'자동 기부판');j.parts.push(pp,pl);
 for(const x of [-W/2+e,W/2-e])for(const y of [-H/2+e,H/2-e]){const a=[q[0]+x,q[1]+y,q[2]-t/2],n=[0,0,1],id=j.id+'-A'+(j.fasteners.length+1),L=180;pl.holes.push({a_mm:[a[0],a[1],q[2]-t-1],b_mm:[a[0],a[1],q[2]+1],diameter_mm:hd});j.parts.push({id:id+'-rod',kind:'anchor',label:'앵커 M16 형상 가정',primitive:'cylinder',a_mm:[a[0],a[1],q[2]-150],b_mm:[a[0],a[1],q[2]+30],diameter_mm:d},{id:id+'-washer',kind:'washer',label:'앵커 와셔',primitive:'cylinder',a_mm:[a[0],a[1],q[2]],b_mm:[a[0],a[1],q[2]+3],diameter_mm:32,inner_mm:17},{id:id+'-nut',kind:'nut',label:'앵커 너트',primitive:'hex',a_mm:[a[0],a[1],q[2]+3],b_mm:[a[0],a[1],q[2]+16],diameter_mm:28.8,inner_mm:16});j.fasteners.push({id,kind:'anchor',diameter_mm:d,length_mm:L,hole_mm:hd,axis:n,center_mm:a,grip_mm:t,nuts:1,washers:1,note:'매입 150mm는 형상 가정. 지붕·기초 재료/앵커 제품 미선정'});}
 j.locations.push({member:p.id,from_end_mm:0,coordinate_mm:q});j.bracket={family:'foundation',width_mm:W,depth_mm:H,thickness_mm:t,anchor_edge_mm:e,embedment_assumed_mm:150};j.status='기부 자동 배치안 · 지붕/기초/앵커 강도 미검증';return j;}
 };
}
