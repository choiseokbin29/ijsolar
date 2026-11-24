import {detectRoofCandidates} from './roof-detect.mjs';
self.onmessage=({data:{image,mask}})=>{try{self.postMessage({proposals:detectRoofCandidates(image,{mask,minArea:100})})}catch(error){self.postMessage({error:error.message})}};
