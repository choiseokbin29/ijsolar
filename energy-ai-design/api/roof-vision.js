// Preview-only paid vision endpoint. No map keys or credentials in browser.
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'POST only'});
 if(process.env.VERCEL_ENV!=='preview'||process.env.ROOF_VISION_ALLOW_IMAGERY!=='1'||!process.env.OPENAI_API_KEY)return res.status(503).json({error:'영상 AI 미설정 · 에너지설계 preview 전용 키 및 영상 이용권 확인 필요'});
 const origin=req.headers.origin,host=req.headers.host;if(!host||origin!=='https://'+host)return res.status(403).json({error:'동일 시험 앱에서만 요청하세요.'});
 try{
 const b=typeof req.body==='string'?JSON.parse(req.body):req.body;
 const point=p=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=1);
 const ring=r=>Array.isArray(r)&&r.length>=3&&r.length<=100&&r.every(point);
 if(b?.consent!==true||typeof b.image!=='string'||b.image.length>1800000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.image)||!ring(b.reference)||!Array.isArray(b.candidates)||b.candidates.length>6||!b.candidates.every(ring))return res.status(400).json({error:'영상 또는 후보 입력 확인'});
 const schema={type:'object',additionalProperties:false,properties:{type:{type:'string',enum:['gable','mono','slab','unknown']},candidateIndex:{type:'integer'},ridge:{type:'array',items:{type:'array',items:{type:'number'}}},reason:{type:'string'}},required:['type','candidateIndex','ridge','reason']};
 const prompt='항공사진의 지정 건물만 검토. 좌표는 이미지 좌상단 원점 0~1 정규화. reference는 원본 건물선, candidates는 영상 외곽 후보(1부터), 0은 원본 유지. 주변 건물이나 지붕 일부를 선택하지 말 것. 실제 보이는 용마루가 명확할 때만 두 점 ridge를 반환, 아니면 빈 배열. 지붕 유형 불명확하면 unknown. 그림자만으로 경사각이나 실측 치수를 추정하지 말 것. 사유는 한국어 400자 이내. 후보와 원본: '+JSON.stringify({reference:b.reference,candidates:b.candidates});
 const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.ROOF_VISION_MODEL||'gpt-4.1-mini',store:false,max_output_tokens:700,input:[{role:'user',content:[{type:'input_text',text:prompt},{type:'input_image',image_url:b.image,detail:'high'}]}],text:{format:{type:'json_schema',name:'roof_review',strict:true,schema}}}),signal:AbortSignal.timeout(22000)});
 if(!response.ok)return res.status(502).json({error:'영상 AI 응답 오류 '+response.status});
 const d=await response.json();const raw=d.output?.flatMap(o=>o.content||[]).find(c=>c.type==='output_text')?.text;if(!raw||d.status!=='completed')throw Error('영상 AI 분석 미완료');
 const r=JSON.parse(raw);if(!['gable','mono','slab','unknown'].includes(r.type)||!Number.isInteger(r.candidateIndex)||r.candidateIndex<0||r.candidateIndex>b.candidates.length||!Array.isArray(r.ridge)||![0,2].includes(r.ridge.length)||!r.ridge.every(point)||typeof r.reason!=='string'||r.reason.length>600)throw Error('영상 AI 결과 검증 실패');
 return res.status(200).json({result:r,source:'OpenAI vision candidate'});
 }catch(e){return res.status(502).json({error:'영상 AI 분석 실패 · '+(e.name==='TimeoutError'?'시간 초과':'응답 확인 필요')});}
}
