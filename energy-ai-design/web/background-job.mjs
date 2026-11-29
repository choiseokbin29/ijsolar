// One worker per job: terminating it cancels CPU work, including synchronous WASM.
export function backgroundJob(task,payload,{signal,onProgress=()=>{},workerFactory=()=>new Worker(new URL('./design-worker.mjs',import.meta.url),{type:'module'})}={}){
 return new Promise((resolve,reject)=>{
  let worker,done=false;
  const finish=(error,result)=>{if(done)return;done=true;signal?.removeEventListener('abort',abort);worker?.terminate();error?reject(error):resolve(result);};
  const abort=()=>finish(new DOMException('작업을 취소했습니다.','AbortError'));
  if(signal?.aborted){abort();return;}
  try{worker=workerFactory();signal?.addEventListener('abort',abort,{once:true});worker.onmessage=({data})=>{if(done)return;if(data.progress)onProgress(data.progress);else if(data.error)finish(new Error(data.error));else finish(null,data.result);};worker.onerror=e=>finish(new Error(e.message||'백그라운드 작업 실패'));worker.onmessageerror=()=>finish(new Error('작업 결과 전송 실패'));worker.postMessage({task,payload});}catch(e){finish(e);}
 });
}
export async function jobCheckpoint(signal){signal?.throwIfAborted();await new Promise(resolve=>setTimeout(resolve,0));signal?.throwIfAborted();}
