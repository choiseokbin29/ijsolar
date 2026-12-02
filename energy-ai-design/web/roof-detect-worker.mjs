import {detectObstacleCandidates} from './roof-obstacles.mjs';
import {detectRoofCandidates} from './roof-detect.mjs';
self.onmessage=({data:{image,mask,obstacles,metresPerPixel,targetRing}})=>{try{self.postMessage({proposals:obstacles?detectObstacleCandidates(image,{mask,metresPerPixel}):detectRoofCandidates(image,{mask,minArea:100,targetRing})})}catch(error){self.postMessage({error:error.message})}};
