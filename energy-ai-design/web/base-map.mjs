import {arrayOverlay} from './array-overlay.mjs';
import {detectObstacleCandidates} from './roof-obstacles.mjs';
import {detectRoofCandidates} from './roof-detect.mjs';
import {visibleBoundaryLayers} from './boundary-layers.mjs';
import {request} from './parcel.mjs';
import {createGpsStabilizer,haversineMeters} from './gps-stabilizer.mjs';

const minZoom = 6, maxTileZoom = 19, maxZoom = 21;
const clampZoom = value => Math.max(minZoom,Math.min(maxZoom,value));
const degrees = Math.PI / 180;
const eccentricity = 0.00669438002290;
const a = 6378137;
const scale = 0.9996;
const e4 = eccentricity ** 2;
const e6 = eccentricity ** 3;
const normalizer = 1 - eccentricity/4 - 3*e4/64 - 5*e6/256;
const second = eccentricity / (1 - eccentricity);
const foot = (1 - Math.sqrt(1-eccentricity)) / (1 + Math.sqrt(1-eccentricity));

// Hit-test in the viewport, not SVG click targets: pointer capture and redraws
// replace those targets while a mouse gesture is in progress.
export function buildingAtPixel(rings,point,project,tolerance=6){
  for(let index=rings.length-1;index>=0;index--){
    const ring=rings[index].map(project);let inside=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const a=ring[j],b=ring[i],dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy;
      const t=length?Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dy)/length)):0;
      if(Math.hypot(point[0]-a[0]-t*dx,point[1]-a[1]-t*dy)<=tolerance)return index;
      if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
    }
    if(inside)return index;
  }
  return -1;
}

export function isOutlineDoubleTap(previous,current){
  return !!previous&&previous.type===current.type&&current.time-previous.time<=450&&
    Math.hypot(current.x-previous.x,current.y-previous.y)<=(current.type==='touch'?18:6);
}

function meridian(latitude) {
  return a * (normalizer*latitude
    - (3*eccentricity/8 + 3*e4/32 + 45*e6/1024)*Math.sin(2*latitude)
    + (15*e4/256 + 45*e6/1024)*Math.sin(4*latitude)
    - 35*e6/3072*Math.sin(6*latitude));
}

// Inverse GRS80 Transverse Mercator for Korea 2000 / Unified CS (EPSG:5179).
export function geographic([east,north]) {
  const mu = (meridian(38*degrees) + (north-2000000)/scale) / (a*normalizer);
  const latitude = mu + (3*foot/2-27*foot**3/32)*Math.sin(2*mu)
    + (21*foot**2/16-55*foot**4/32)*Math.sin(4*mu)
    + 151*foot**3/96*Math.sin(6*mu) + 1097*foot**4/512*Math.sin(8*mu);
  const sine = Math.sin(latitude);
  const cosine = Math.cos(latitude);
  const tangent = Math.tan(latitude);
  const t = tangent**2;
  const c = second*cosine**2;
  const n = a/Math.sqrt(1-eccentricity*sine**2);
  const r = a*(1-eccentricity)/(1-eccentricity*sine**2)**1.5;
  const d = (east-1000000)/(n*scale);
  const lat = latitude - n*tangent/r *
    (d**2/2-(5+3*t+10*c-4*c*c-9*second)*d**4/24+(61+90*t+298*c+45*t*t-252*second-3*c*c)*d**6/720);
  const lon = 127.5*degrees +
    (d-(1+2*t+c)*d**3/6+(5-2*c+28*t-3*c*c+8*second+24*t*t)*d**5/120)/cosine;
  return [lon/degrees,lat/degrees];
}

function world(point) {
  return worldFromGeographic(...geographic(point));
}

function worldFromGeographic(lon,lat) {
  return [(lon+180)/360,(1-Math.asinh(Math.tan(lat*degrees))/Math.PI)/2];
}

export function projectedFromWorld(point){const lon=point[0]*360-180,lat=Math.atan(Math.sinh(Math.PI*(1-2*point[1])))/degrees;let x=1000000,y=2000000;for(let i=0;i<8;i++){const g=geographic([x,y]),gx=geographic([x+1,y]),gy=geographic([x,y+1]),a=gx[0]-g[0],b=gy[0]-g[0],c=gx[1]-g[1],d=gy[1]-g[1],det=a*d-b*c,dx=lon-g[0],dy=lat-g[1];x+=(dx*d-b*dy)/det;y+=(a*dy-dx*c)/det;}return [x,y];}
export function attachBaseMap({panel,viewport,layerSelect,outlines,workLayers,status,zoomIn,zoomOut,fit,locate,target,gpsStatus,precision,precisionStatus,colors}) {
  const tilesLayer = viewport.querySelector('.background-tiles');
  viewport.style.setProperty('--precise-point-cursor',"url(\"data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'32'%20height%3D'32'%3E%3Cpath%20d%3D'M16%202V12M16%2020V30M2%2016H12M20%2016H30'%20stroke%3D'white'%20stroke-width%3D'3'%2F%3E%3Cpath%20d%3D'M16%202V12M16%2020V30M2%2016H12M20%2016H30'%20stroke%3D'%23132637'%20stroke-width%3D'1'%2F%3E%3Ccircle%20cx%3D'16'%20cy%3D'16'%20r%3D'1'%20fill%3D'%23e83143'%20stroke%3D'white'%20stroke-width%3D'.5'%2F%3E%3C%2Fsvg%3E\") 16 16, crosshair");
  const cursorStyle=document.createElement('style');cursorStyle.textContent="#baseMapViewport.map-point-picking,#baseMapViewport.map-point-picking:active,#baseMapViewport.roof-picking,#baseMapViewport.roof-picking:active,#baseMapViewport.map-control-hover,#baseMapViewport.map-control-drag,#baseMapViewport.map-control-drag:active{cursor:var(--precise-point-cursor)!important}";document.head.append(cursorStyle);
  const boundary = viewport.querySelector('svg');
  const gpsLayer = viewport.querySelector('.gps-overlay');
  let watchId = null, gps, gpsSession = 0;
  let precisionTimer = null, precisionStarted = 0, samples = [];
  const stabilizer = createGpsStabilizer();
  let freshnessTimer = null, fixMessage = '';
  function resetPrecision() {
    clearInterval(precisionTimer); precisionTimer = null;
    precisionStarted = 0; samples = [];
    precision.textContent = '정밀 확인 · 30초';
    precisionStatus.textContent = '';
  }
  function finishPrecision() {
    clearInterval(precisionTimer); precisionTimer = null; precisionStarted = 0;
    precision.textContent = '정밀 확인 · 30초';
    if (samples.length < 5 || samples.at(-1).time-samples[0].time < 15000) {
      precisionStatus.textContent = '새 위치 수신이 부족합니다. 하늘이 열린 곳에서 다시 확인하세요.';
      return;
    }
    const lat = samples.reduce((sum,p) => sum+p.lat,0)/samples.length;
    const lon = samples.reduce((sum,p) => sum+p.lon,0)/samples.length;
    const spread = Math.max(...samples.map(p => Math.hypot((p.lon-lon)*degrees*6371008.8*Math.cos(lat*degrees),(p.lat-lat)*degrees*6371008.8)));
    const accuracy = Math.max(spread,...samples.map(p => p.accuracy));
    precisionStatus.textContent = '30초 평균 확인 완료 · '+samples.length+'회 수신 · 관측 흔들림 반경 '+spread.toFixed(1)+'m · 수신 오차 최대 ±'+Math.ceil(accuracy)+'m. 실시간 위치 표시는 계속 갱신됩니다. 평균화는 실제 정확도 향상을 보장하지 않습니다.';
    drawGps(); describeGps();
  }
  precision.onclick = () => {
    if (precisionTimer !== null) {
      resetPrecision(); precisionStatus.textContent = '정밀 확인을 취소했습니다.'; return;
    }
    if (watchId === null) locate.onclick();
    if (watchId === null) return;
    samples = []; precisionStarted = Date.now();
    precision.textContent = '정밀 확인 취소';
    precisionStatus.textContent = '움직이지 말고 기다리세요 · 30초 남음';
    precisionTimer = setInterval(() => {
      const remaining = Math.max(0,Math.ceil((precisionStarted+30000-Date.now())/1000));
      precisionStatus.textContent = '움직이지 말고 기다리세요 · '+remaining+'초 남음 · '+samples.length+'회 수신';
      if (!remaining) finishPrecision();
    },1000);
  };
  const cache = new Map();
  const pointers = new Map();
  let pinch;
  let features = [], workLines = [], workPoints = [], zoom = 18, center = [0,0], version = 0, pan, pending, fitted = false;

  function fitFeatures(width = viewport.clientWidth, height = viewport.clientHeight) {
    if (!features.length) return;
    let left=Infinity, top=Infinity, right=-Infinity, bottom=-Infinity;
    for (const {polygons} of features) for (const polygon of polygons) for (const ring of polygon) for (const [x,y] of ring) {
      left=Math.min(left,x); right=Math.max(right,x); top=Math.min(top,y); bottom=Math.max(bottom,y);
    }
    center = [(left+right)/2,(top+bottom)/2];
    zoom = Math.max(6,Math.min(19,Math.floor(Math.log2(Math.min(
      Math.max(100,width-48)/(Math.max(right-left,1e-8)*256),
      Math.max(100,height-48)/(Math.max(bottom-top,1e-8)*256))))));
    fitted = true;
    draw();
  }

  let buildingLines=true;window.addEventListener('site-boundary-visibility',({detail})=>{outlines.checked=detail.land;buildingLines=detail.building;draw();});
  let mapTapTimer;
  let solarLayout={panels:[],buildings:[],mode:'off'},roofPicking=false,crosshairMode=false,outlinePicking=false,immediatePicking=false,lastOutlineTap=null;window.addEventListener('site-roof-picking',({detail})=>{roofPicking=typeof detail==='object'?detail.on:detail;crosshairMode=!!detail?.crosshair;outlinePicking=!!detail?.finishOnDoubleTap;immediatePicking=!!detail?.immediate;lastOutlineTap=null;clearTimeout(mapTapTimer);viewport.classList.toggle('map-point-picking',!!roofPicking);emitCursor();});
  function emitCursor(){if(features.length)window.dispatchEvent(new CustomEvent('site-map-cursor',{detail:projectedFromWorld(center)}));}
  window.addEventListener('site-map-manual-fit',()=>fitFeatures());window.addEventListener('site-map-center-request',emitCursor);window.addEventListener('site-map-center',({detail})=>{center=world(detail);draw();});window.addEventListener('site-map-nudge',({detail})=>{if(!features.length)return;const p=projectedFromWorld(center);center=world([p[0]+detail[0],p[1]+detail[1]]);draw();});
  let electricalOverlay=null;window.addEventListener('electrical-overlay',({detail})=>{electricalOverlay=detail;draw();});
  window.addEventListener('solar-layout',({detail})=>{solarLayout=detail;electricalOverlay=null;draw();});
  function draw() {
    if (!panel.open || !features.length) return;
    const frame = ++version;
    clearTimeout(pending);
    const width=viewport.clientWidth, height=viewport.clientHeight, size=256*2**zoom;
    if (!width || !height) return;
    const left=center[0]*size-width/2, top=center[1]*size-height/2;
    zoomIn.disabled=zoom===maxZoom;
    zoomOut.disabled=zoom===minZoom;
    boundary.setAttribute('viewBox','0 0 '+width+' '+height);
    setBoundaryVisibility();
    const project = pixelProjection(size,left,top);
    const visible=visibleBoundaryLayers(solarLayout,{land:outlines.checked,building:buildingLines});
    const paths = visible.land?boundaryPaths(size,left,top):[];
    if (workLayers.checked && solarLayout.mode === 'off') {
      for (const {axis,d} of projectGrid(project)) {
        paths.push(svgElement('path',{d,fill:'none',stroke:gridColor(axis),'stroke-width':'.65'}));
      }
    }
    const halos = paths.filter(path => path.hasAttribute('fill-rule')).map(path =>
      svgElement('path',{d:path.getAttribute('d'),fill:'none',stroke:'#fff','stroke-width':6,'stroke-opacity':'.9'}));
    const dots = (visible.land?workPoints:[]).map(({point}) => {
      const [cx,cy] = project(point);
      return svgElement('circle',{cx,cy,r:2.8,fill:'#b92e35',stroke:'#fff','stroke-width':'.9'});
    });
    const solar=[],array=arrayOverlay(solarLayout,electricalOverlay);
    for(const [items,fill,stroke] of [[solarLayout.buildings,'#f2dfb9','#a16a22'],[solarLayout.panels,'#163d68','#a9c8e7']])for(const [index,p] of items.entries()){
      const corners=(p.points||[[p.x,p.y],[p.x+p.w,p.y],[p.x+p.w,p.y+p.h],[p.x,p.y+p.h]]).map(point=>project(world(point)));
      const color=items===solarLayout.panels?array?.panelColors[index]:null;solar.push(svgElement('path',{d:corners.map((p,i)=>(i?'L':'M')+p.join(',')).join(' ')+' Z',fill:color||fill,stroke:color?'#fff':stroke,'fill-opacity':color?'.7':solarLayout.opacity??.45,'stroke-width':'.7'}));
    }
    if(array){for(const s of array.strings){const pts=s.points.map(p=>project(world(p)));solar.push(svgElement('polyline',{points:pts.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#fff','stroke-width':3,'pointer-events':'none'}),svgElement('polyline',{points:pts.map(p=>p.join(',')).join(' '),fill:'none',stroke:s.color,'stroke-width':1.7,'stroke-dasharray':'4 2','pointer-events':'none'}));const [x,y]=pts[0],label=svgElement('text',{x,y:y-5,fill:'white',stroke:'#182a32','stroke-width':3,'paint-order':'stroke','font-size':11,'pointer-events':'none'});label.textContent=s.id+' / I'+s.inverter+' M'+s.mppt;solar.push(label);}for(const p of array.unassigned){const [cx,cy]=project(world(p));solar.push(svgElement('circle',{cx,cy,r:4,fill:'#d32f2f',stroke:'white','pointer-events':'none'}));}}
    for(const ring of [...visible.regions,...(visible.draft.length?[visible.draft]:[])]){
      const editing=ring===visible.draft||solarLayout.outlineEditing===true;
      const pts=ring.map(p=>project(world(p)));solar.push(svgElement('polyline',{points:[...pts,...(ring.length>2?[pts[0]]:[])].map(p=>p.join(',')).join(' '),fill:'none',stroke:editing?'#ff546b':'#ffffff','stroke-width':editing?2:1.5}));if(editing)for(const [cx,cy]of pts)solar.push(svgElement('circle',{cx,cy,r:4,fill:'#ff546b',stroke:'white'}));}
    if(solarLayout.mode==='roof')for(const [ri,ring]of visible.regions.entries())for(let j=0;j<ring.length;j++){const a=ring[j],b=ring[(j+1)%ring.length],p=project(world([(a[0]+b[0])/2,(a[1]+b[1])/2])),m=solarLayout.measurements?.[ri*4+j],value=m?.slope??Math.hypot(a[0]-b[0],a[1]-b[1]);const label=svgElement('text',{x:p[0],y:p[1]-6,fill:'#ffffff',stroke:'#12362f','stroke-width':3,'paint-order':'stroke','text-anchor':'middle','font-size':13});label.textContent=value.toFixed(2)+'m';solar.push(label);}
    for(const [index,ring] of visible.candidates.entries()){const pts=ring.map(p=>project(world(p)));solar.push(svgElement('polygon',{points:pts.map(p=>p.join(',')).join(' '),fill:'transparent',stroke:'#ffd157','stroke-width':2,'stroke-dasharray':'5 4','pointer-events':'none','aria-label':'건물 '+(index+1)+' 선택'}));}
    for(const o of solarLayout.obstacles||[]){const pts=o.points.map(p=>project(world(p)));solar.push(svgElement('polygon',{'data-obstacle':o.confirmed?'confirmed':'candidate',points:pts.map(p=>p.join(',')).join(' '),fill:o.confirmed?'#e65445':'#ffc34c','fill-opacity':'.35',stroke:o.confirmed?'#b82917':'#d58b00','stroke-width':2,'stroke-dasharray':o.confirmed?'':'5 3','pointer-events':'none'}));}
    for(const ring of solarLayout.inset50mm||[]){const pts=ring.map(p=>project(world(p)));solar.push(svgElement('polygon',{points:pts.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#39e8ff','stroke-width':2,'stroke-dasharray':'3 3'}));}
    if(buildingLines)for(const ring of solarLayout.insets||[]){const pts=ring.map(p=>project(world(p)));solar.push(svgElement('polygon',{points:pts.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#ffffff','stroke-width':2,'stroke-dasharray':'6 4'}));}
    for(const ring of visible.ridges){const pts=ring.map(p=>project(world(p)));solar.push(svgElement('polyline',{points:pts.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#ffe051','stroke-width':3}));}
    if(buildingLines&&solarLayout.correction)for(const [name,ring,color,dash]of [['building',solarLayout.correction.points,'#ffffff',''],['setback',solarLayout.correction.inset,'#ffab31','7 5']]){if(!ring?.length)continue;const pts=ring.map(p=>project(world(p)));solar.push(svgElement('polygon',{'data-correction-outline':name,points:pts.map(p=>p.join(',')).join(' '),fill:'none',stroke:color,'stroke-width':3,'stroke-dasharray':dash,'pointer-events':'none'}));}
    for(const [i,p]of visible.controlPoints.entries()){
      const [cx,cy]=project(world(p)),selected=i===selectedRoofPoint,highlight=selected||i===hoverRoofPoint;
      if(highlight)solar.push(svgElement('circle',{cx,cy,r:17,fill:'#ffd65a','fill-opacity':'.3',stroke:'#ffd65a','stroke-width':2,'pointer-events':'none'}));
      solar.push(svgElement('circle',{cx,cy,r:highlight?10:7,fill:highlight?'#ffd65a':'#ff344e',stroke:'white','stroke-width':2,'data-roof-control':i,'aria-label':'처마선 모서리 '+(i+1)}));
      if(highlight){const label=svgElement('text',{x:cx+15,y:cy-15,fill:'#fff',stroke:'#142e31','stroke-width':4,'paint-order':'stroke','font-size':15,'pointer-events':'none'});label.textContent=(i+1)+'번 점 · 끌어서 이동';solar.push(label);}
    }
    // Draft vertices are projected metres. Only label segments the user has drawn.
    for(let i=1;i<visible.draft.length;i++){
      const a=visible.draft[i-1],b=visible.draft[i];
      const metres=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(!Number.isFinite(metres)||!metres)continue;
      const [ax,ay]=project(world(a)),[bx,by]=project(world(b));
      const vertical=Math.abs(by-ay)>Math.abs(bx-ax);
      const last=i===visible.draft.length-1;
      const x=(ax+bx)/2,y=(ay+by)/2;
      const label=svgElement('text',{
        x:vertical?x+(x+75<width?12:-12):x,y:y+(vertical?5:y<27?22:-10),
        'text-anchor':vertical?(x+75<width?'start':'end'):'middle',
        'font-size':last?16:14,'font-weight':700,fill:last?'#fff49e':'#fff',
        stroke:'#122b30','stroke-width':4,'stroke-linejoin':'round','paint-order':'stroke',
        'pointer-events':'none','data-draft-length':i
      });
      label.textContent=metres.toFixed(2)+' m';
      solar.push(label);
    }
    if(solarLayout.structure)for(const block of solarLayout.structure.blocks){const points=block.shadowWorld.map(q=>project(world(q)));solar.unshift(svgElement('polygon',{points:points.map(q=>q.join(',')).join(' '),fill:'#8564bc','fill-opacity':'.2',stroke:'#8564bc','stroke-width':1,'pointer-events':'none'}));}
    boundary.replaceChildren(...halos,...paths,...solar,...dots);emitCursor();
    drawGps();
    const layer=layerSelect.value, z=Math.min(maxTileZoom,Math.floor(zoom));
    const tileSize=size/2**z;
    const missing=[];
    const fragment=document.createDocumentFragment();
    for(let y=Math.max(0,Math.floor(top/tileSize));y<=Math.min(2**z-1,Math.floor((top+height)/tileSize));y++) {
      for(let x=Math.max(0,Math.floor(left/tileSize));x<=Math.min(2**z-1,Math.floor((left+width)/tileSize));x++) {
        const key=layer+'/'+z+'/'+x+'/'+y;
        if (!cache.has(key)) {
          missing.push([x,y]);
          continue;
        }
        const image=Object.assign(document.createElement('img'),{src:cache.get(key),alt:'',draggable:false});
        image.style.width=image.style.height=tileSize+'px';
        image.style.left=(x*tileSize-left)+'px';
        image.style.top=(y*tileSize-top)+'px';
        fragment.append(image);
      }
    }
    tilesLayer.replaceChildren(fragment);
    if (!missing.length) {
      status.textContent='';
      return;
    }
    status.textContent='브이월드 배경지도를 불러오는 중입니다.';
    pending=setTimeout(async () => {
      try {
        const batches=[];
        for(let i=0;i<missing.length;i+=16) batches.push(missing.slice(i,i+16));
        const images=(await Promise.all(batches.map(tiles => request('tiles',{layer,z,tiles})))).flat();
        for (const {x,y,image} of images) {
          cache.set(layer+'/'+z+'/'+x+'/'+y,image);
          if (cache.size>180) cache.delete(cache.keys().next().value);
        }
        if (frame!==version) return;
        if (images.length===missing.length) draw();
        else {
          for (const {x,y,image} of images) {
            const tile=Object.assign(document.createElement('img'),{src:image,alt:'',draggable:false});
            tile.style.width=tile.style.height=tileSize+'px';
            tile.style.left=(x*tileSize-left)+'px'; tile.style.top=(y*tileSize-top)+'px';
            tilesLayer.append(tile);
          }
          status.textContent='일부 배경지도를 불러오지 못했습니다. 지도를 이동하거나 종류를 바꿔 다시 시도하세요.';
        }
      } catch (error) {
        if (frame===version) status.textContent=error.message;
      }
    },120);
  }

  function svgElement(name,attributes) {
    const element = document.createElementNS('http://www.w3.org/2000/svg',name);
    for (const [key,value] of Object.entries(attributes)) element.setAttribute(key,value);
    return element;
  }

  const gridColor = axis => axis === 0 ? '#9deaf8' : '#dcf59c';
  const pixelProjection = (size,left,top) => point => [point[0]*size-left, point[1]*size-top];
  function projectGrid(project) {
    return workLines.map((segments,axis) => ({
      axis,d:segments.map(([a,b]) => 'M'+project(a).join(' ')+'L'+project(b).join(' ')).join(' ')
    }));
  }

  function boundaryPaths(size,left,top) {
    return features.map(({polygons,color}) => {
      const path = document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d',polygons.map(polygon => polygon.map(ring => ring.map(([x,y],i) =>
        (i ? 'L' : 'M')+(x*size-left).toFixed(2)+' '+(y*size-top).toFixed(2)).join(' ')+'Z').join(' ')).join(' '));
      path.setAttribute('fill',color);
      path.setAttribute('fill-opacity','.13');
      path.setAttribute('fill-rule','evenodd');
      path.setAttribute('stroke',color);
      path.setAttribute('stroke-width','3');
      return path;
    });
  }

  async function reportMaps({detect=false,proposal=false,obstacles=null,roofPoints=null,vision=false}={}) {
    if (!features.length) return null;
    // Report framing is independent of the phone viewport and live GPS pan.
    const width = detect?2000:1000, height = detect?1520:760;
    let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
    const roofProposal=proposal&&solarLayout.mode==='roof';
    const selectedRoof=detect&&!obstacles?(roofPoints?.length?roofPoints:solarLayout.correction?.points?.length?solarLayout.correction.points:null):null;
    if(detect&&!obstacles&&!selectedRoof)throw Error('분석할 건물을 먼저 선택하세요. 필지 경계를 처마선으로 사용하지 않습니다.');
    const frame=selectedRoof?[selectedRoof.map(world)]:obstacles?[obstacles.map(world)]:roofProposal&&solarLayout.regions?.length?solarLayout.regions.map(r=>r.map(world)):features.flatMap(f=>f.polygons.flat());
    for (const ring of frame) for (const [x,y] of ring) {
      minX=Math.min(minX,x); maxX=Math.max(maxX,x);
      minY=Math.min(minY,y); maxY=Math.max(maxY,y);
    }
    const reportCenter = [(minX+maxX)/2,(minY+maxY)/2];
    const reportZoom = Math.max(6,Math.min(21,Math.log2(Math.min(
      (width-100)/(256*Math.max(maxX-minX,1e-8)),
      (height-100)/(256*Math.max(maxY-minY,1e-8))))));
    const layer = detect||proposal?'Satellite':layerSelect.value;
    const z = Math.min(maxTileZoom,Math.floor(reportZoom)), size = 256*2**reportZoom;
    const tileSize = size/2**z;
    const left = reportCenter[0]*size-width/2, top = reportCenter[1]*size-height/2;
    const visible=visibleBoundaryLayers(solarLayout,{land:proposal?false:outlines.checked,building:proposal?true:buildingLines});
    const paths = visible.land?boundaryPaths(size,left,top):[];
    const project = pixelProjection(size,left,top);
    const lines = proposal?[]:projectGrid(project);
    const points = (visible.land?workPoints:[]).map(({point,label}) => {
      const [x,y] = project(point);
      return {x,y,label};
    });
    const tiles = [];
    for (let y=Math.max(0,Math.floor(top/tileSize)); y<=Math.min(2**z-1,Math.ceil((top+height)/tileSize)-1); y++) {
      for (let x=Math.max(0,Math.floor(left/tileSize)); x<=Math.min(2**z-1,Math.ceil((left+width)/tileSize)-1); x++) {
        tiles.push([x,y]);
      }
    }
    const key = (x,y) => layer+'/'+z+'/'+x+'/'+y;
    const missing = tiles.filter(([x,y]) => !cache.has(key(x,y)));
    const batches = [];
    for (let i=0;i<missing.length;i+=16) batches.push(missing.slice(i,i+16));
    const sources = new Map(tiles.map(([x,y]) => [key(x,y),cache.get(key(x,y))]));
    for (const {x,y,image} of (await Promise.all(batches.map(batch => request('tiles',{layer,z,tiles:batch})))).flat()) {
      sources.set(key(x,y),image);
    }
    if (!tiles.length || tiles.some(([x,y]) => !sources.get(key(x,y)))) throw Error('배경지도 일부를 불러오지 못했습니다.');
    const canvas = document.createElement('canvas');
    canvas.width = width*(detect?1:2);
    canvas.height = height*(detect?1:2);
    const ctx = canvas.getContext('2d');
    ctx.scale(detect?1:2,detect?1:2);
    await Promise.all(tiles.map(async ([x,y]) => {
      const tile = new Image();
      tile.src = sources.get(key(x,y));
      await tile.decode();
      ctx.drawImage(tile,Math.round(x*tileSize-left),Math.round(y*tileSize-top),tileSize,tileSize);
    }));
    if(detect){
      const sample=document.createElement('canvas');sample.width=width;sample.height=height;const sc=sample.getContext('2d');sc.drawImage(canvas,0,0,width,height);
      const maskCanvas=document.createElement('canvas');maskCanvas.width=width;maskCanvas.height=height;const mc=maskCanvas.getContext('2d');mc.fillStyle='white';
      const targetRing=selectedRoof?.map(p=>{const [x,y]=world(p);return [x*size-left,y*size-top]});
      for(const feature of (obstacles?[{polygons:[[obstacles.map(world)]]}]:selectedRoof?[{polygons:[[selectedRoof.map(world)]]}]:features))for(const polygon of feature.polygons){mc.beginPath();for(const ring of polygon){ring.forEach(([x,y],i)=>{const px=x*size-left,py=y*size-top;i?mc.lineTo(px,py):mc.moveTo(px,py)});mc.closePath()}mc.fill('evenodd');if(selectedRoof&&!obstacles){const near=projectedFromWorld([(left+1)/size,top/size]),origin=projectedFromWorld([left/size,top/size]),mpp=Math.hypot(near[0]-origin[0],near[1]-origin[1]);mc.strokeStyle='white';mc.lineJoin='round';mc.lineWidth=6/mpp;mc.stroke();}}
      const md=mc.getImageData(0,0,width,height).data,mask=new Uint8Array(width*height);for(let i=0;i<mask.length;i++)mask[i]=md[i*4+3]?1:0;
      const pixels=sc.getImageData(0,0,width,height);const p0=projectedFromWorld([left/size,top/size]),p1=projectedFromWorld([(left+1)/size,top/size]),metresPerPixel=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);let detected;if(typeof Worker==='undefined')detected=obstacles?detectObstacleCandidates(pixels,{mask,metresPerPixel}):detectRoofCandidates(pixels,{mask,minArea:100,targetRing});else detected=await new Promise((resolve,reject)=>{const worker=new Worker('/roof-detect-worker.mjs',{type:'module'}),timer=setTimeout(()=>{worker.terminate();reject(Error('사진 분석 시간이 초과됐습니다. 다시 시도하세요.'))},45000);worker.onmessage=({data})=>{clearTimeout(timer);worker.terminate();data.error?reject(Error(data.error)):resolve(data.proposals)};worker.onerror=()=>{clearTimeout(timer);worker.terminate();reject(Error('사진 분석을 시작하지 못했습니다. 새로고침 후 다시 시도하세요.'))};worker.postMessage({image:{data:pixels.data,width,height},mask,obstacles:!!obstacles,metresPerPixel,targetRing},[pixels.data.buffer,mask.buffer])});const proposals=detected.map(candidate=>({...candidate,points:candidate.points.map(([x,y])=>projectedFromWorld([(left+x)/size,(top+y)/size]))}));
      const result={proposals,source:obstacles?'선택 지붕 항공영상 대비 분석':'항공영상 색상·외곽 분석',zoom:z,metresPerPixel};
      if(vision&&targetRing){
       try{
        const thumb=document.createElement('canvas');thumb.width=1200;thumb.height=Math.round(height*1200/width);thumb.getContext('2d').drawImage(sample,0,0,thumb.width,thumb.height);
        const norm=ring=>ring.map(([x,y])=>[x/width,y/height]);const candidates=detected.slice(0,6);
        const response=await fetch('/api/roof-vision',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({consent:true,image:thumb.toDataURL('image/jpeg',.75),reference:norm(targetRing),candidates:candidates.map(c=>norm(c.points))}),signal:AbortSignal.timeout(30000)});
        const body=await response.json();if(!response.ok)throw Error(body.error||'영상 AI 연결 실패');
        const {validateVision}=await import('./roof-analysis.mjs');const r=validateVision(body.result,candidates.length);
        result.vision={...r,ridge:r.ridge.map(([x,y])=>projectedFromWorld([(left+x*width)/size,(top+y*height)/size]))};
       }catch(e){result.visionError=e.message||'영상 AI 연결 실패';}
      }
      return result;
    }
    function snapshot() {
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.font = '12px sans-serif';
      const credit = '지도·영상 © 브이월드';
      ctx.textBaseline = "alphabetic";
      const creditWidth = ctx.measureText(credit).width;
      ctx.fillStyle = '#fff';
      ctx.fillRect(width-creditWidth-14,height-23,creditWidth+10,19);
      ctx.fillStyle = '#16352e';
      ctx.fillText(credit,width-creditWidth-9,height-9);
      ctx.restore();
      return canvas.toDataURL('image/jpeg',.9);
    }
    const background = ctx.getImageData(0,0,canvas.width,canvas.height);
    const original = snapshot();
    ctx.putImageData(background,0,0);
    for (const path of paths) {
      const shape = new Path2D(path.getAttribute('d'));
      const color = path.getAttribute('stroke');
      ctx.fillStyle = color;
      ctx.globalAlpha = .13;
      ctx.fill(shape,'evenodd');
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 6;
      ctx.stroke(shape);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.stroke(shape);
    }
    const overlayPixels = ctx.getImageData(0,0,canvas.width,canvas.height);
    const overlay = snapshot();
    ctx.putImageData(overlayPixels,0,0);
    ctx.lineWidth = .65;
    for (const {axis,d} of lines) {
      ctx.strokeStyle = gridColor(axis);
      ctx.stroke(new Path2D(d));
    }
    ctx.font = '700 9px sans-serif';
    for (const {x,y,label} of points) {
      ctx.beginPath();
      ctx.arc(x,y,2.8,0,Math.PI*2);
      ctx.fillStyle = '#b92e35';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = .9;
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeText(label,x+4,y-4);
      ctx.fillStyle = '#782029';
      ctx.fillText(label,x+4,y-4);
    }
    for(const ring of visible.regions){const pts=ring.map(p=>project(world(p)));ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.strokeStyle='#ff546b';ctx.lineWidth=2;ctx.stroke();}
    for(const p of solarLayout.panels){const pts=(p.points||[[p.x,p.y],[p.x+p.w,p.y],[p.x+p.w,p.y+p.h],[p.x,p.y+p.h]]).map(p=>project(world(p)));ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.globalAlpha=solarLayout.opacity??.45;ctx.fillStyle='#20466e';ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle='#b9ddff';ctx.lineWidth=.65;ctx.stroke();}
    for(const ring of solarLayout.inset50mm||[]){const pts=ring.map(p=>project(world(p)));ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.strokeStyle='#39e8ff';ctx.lineWidth=2;ctx.setLineDash([3,3]);ctx.stroke();ctx.setLineDash([]);}
    if(buildingLines)for(const ring of solarLayout.insets||[]){const pts=ring.map(p=>project(world(p)));ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.strokeStyle='#ffffff';ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.stroke();ctx.setLineDash([]);}
    for(const ridge of visible.ridges){const p=ridge.map(q=>project(world(q)));ctx.beginPath();ctx.moveTo(...p[0]);ctx.lineTo(...p[1]);ctx.strokeStyle='#ffe051';ctx.lineWidth=3;ctx.stroke();}
    if(proposal)for(const ring of solarLayout.regions||[])for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],q=project(world([(a[0]+b[0])/2,(a[1]+b[1])/2]));ctx.save();ctx.font='bold 15px sans-serif';ctx.textAlign='center';ctx.strokeStyle='#12352f';ctx.lineWidth=4;const text=Math.hypot(b[0]-a[0],b[1]-a[1]).toFixed(2)+'m';ctx.strokeText(text,q[0],q[1]-9);ctx.fillStyle='white';ctx.fillText(text,q[0],q[1]-9);ctx.restore();}
    ctx.font='bold 20px sans-serif';ctx.fillStyle='white';ctx.fillRect(10,10,650,38);ctx.fillStyle='#16352e';ctx.fillText((solarLayout.mode==='roof'?'건물형':'토지형')+' · '+solarLayout.panels.length+'장 · '+(solarLayout.kw||0).toFixed(2)+'kW · 북쪽 위',20,36);
    return {title:layer === 'Satellite'  ? '항공지도' : '일반지도',original,overlay,work:snapshot()};
  }

  function setBoundaryVisibility() {
    boundary.removeAttribute('hidden');
  }

  function selectedPoint() {
    return target.value === '' ? undefined : workPoints[Number(target.value)];
  }

  function drawGps() {
    gpsLayer.replaceChildren();
    const width = viewport.clientWidth, height = viewport.clientHeight;
    if (!width || !height) return;
    const size = 256*2**zoom;
    const project = pixelProjection(size, center[0]*size-width/2, center[1]*size-height/2);
    gpsLayer.setAttribute('viewBox','0 0 '+width+' '+height);
    const selected = selectedPoint();
    if (gps) {
      const [cx,cy] = project(gps.point);
      const metersPerPixel = Math.cos(gps.lat*degrees)*2*Math.PI*a/size;
      gpsLayer.append(svgElement('circle',{cx,cy,r:gps.accuracy/metersPerPixel,fill:'#2b80ff',
        'fill-opacity':'.2',stroke:'#70b1ff','stroke-width':1}));
    }
    if (selected && outlines.checked) {
      const [cx,cy] = project(selected.point);
      gpsLayer.append(svgElement('circle',{cx,cy,r:7,fill:'none',stroke:'#ffdf52','stroke-width':3}));
    }
    if (gps) {
      const [cx,cy] = project(gps.point);
      if (selected) {
        const [tx,ty] = project(selected.point);
        gpsLayer.append(svgElement('line',{x1:cx,y1:cy,x2:tx,y2:ty,stroke:'#2678ee','stroke-width':3,'stroke-dasharray':'6 5'}));
      }
      gpsLayer.append(svgElement('circle',{cx,cy,r:5,fill:'#2678ee',stroke:'#fff','stroke-width':2}));
      const labelX = Math.max(6,Math.min(width-90,cx+12));
      const labelY = Math.max(20,Math.min(height-28,cy-12));
      const accuracyText = svgElement('text',{x:labelX,y:labelY,fill:'#c51623',
        'font-size':14,'font-weight':800,'font-family':'sans-serif',
        stroke:'#fff','stroke-width':2,'paint-order':'stroke'});
      accuracyText.textContent = '±'+Math.ceil(gps.accuracy)+'m';
      gpsLayer.append(accuracyText);
      if (selected) {
        const [lon,lat] = selected.geographic;
        const east = (lon-gps.lon)*degrees*6371008.8*Math.cos((lat+gps.lat)*degrees/2);
        const north = (lat-gps.lat)*degrees*6371008.8;
        const distanceText = svgElement('text',{x:labelX,y:labelY+19,fill:'#145c4a',
          'font-size':13,'font-weight':700,'font-family':'sans-serif',
          stroke:'#fff','stroke-width':2,'paint-order':'stroke'});
        distanceText.textContent = Math.hypot(east,north).toFixed(1)+'m';
        gpsLayer.append(distanceText);
      }

    }
  }

  function describeGps() {
    const selected = selectedPoint();
    const age = gps ? Math.max(0,Math.floor((Date.now()-gps.timestamp)/1000)) : 0;
    const freshness = gps ? (age >= 10 ? '새 위치 수신 지연 · '+age+'초 전 위치입니다. ' : '')+fixMessage : fixMessage;
    if (!gps) {
      gpsStatus.textContent = watchId !== null ? '현재 위치를 찾는 중입니다… '+freshness :
        selected ? '경계점을 선택했습니다. 내 위치를 켜면 거리를 확인할 수 있습니다.' :
          '빨간 점을 누르고 내 위치를 켜면 거리를 확인할 수 있습니다.';
      return;
    }
    const accuracy = document.createElement('strong');
    accuracy.className = 'gps-accuracy';
    accuracy.textContent = '±'+Math.ceil(gps.accuracy)+'m';
    if (!selected) {
      gpsStatus.replaceChildren(freshness+'휴대폰 위치 오차 반경 약 ',accuracy,' · 거리를 보려면 빨간 점을 선택하세요.');
      return;
    }
    const [lon,lat] = selected.geographic;
    const east = (lon-gps.lon)*degrees*6371008.8*Math.cos((lat+gps.lat)*degrees/2);
    const north = (lat-gps.lat)*degrees*6371008.8;
    const distance = Math.hypot(east,north);
    const direction = (value,positive,negative) => (value >= 0 ? positive : negative)+'쪽 '+Math.abs(value).toFixed(1)+'m';
    gpsStatus.replaceChildren(freshness+'목표 경계점 '+selected.label+' · 남은 거리 약 '+distance.toFixed(1)+'m\n'+
      direction(east,'동','서')+' · '+direction(north,'북','남')+' (지도 위쪽이 북쪽)\n'+
      '휴대폰 위치 오차 반경 약 ',accuracy,' · 마지막 수신 '+new Date(gps.receivedAt).toLocaleTimeString('ko-KR')+'\n'+
      (distance <= gps.accuracy ? '목표점이 GPS 오차 범위 안에 있습니다. 정확한 도착 여부를 판단할 수 없습니다.\n' : '')+
      '표시가 0에 가까워져도 실제 경계 확정을 뜻하지 않습니다. 말뚝 설치 전 공식 경계측량으로 확인하세요.');

  }

  function stopGps() {
    resetPrecision(); stabilizer.reset(); fixMessage = '';
    clearInterval(freshnessTimer); freshnessTimer = null;
    gpsSession++;
    if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    watchId = null;
    gps = undefined;
    locate.setAttribute('aria-pressed','false');
    locate.textContent = '내 위치 켜기';
    drawGps();
    describeGps();
  }

  locate.onclick = () => {
    if (watchId !== null) { stopGps(); return; }
    if (!navigator.geolocation) {
      gpsStatus.textContent = '이 브라우저에서 위치를 사용할 수 없습니다.';
      return;
    }
    const session = ++gpsSession;
    watchId = navigator.geolocation.watchPosition(({coords,timestamp}) => {
      if (session !== gpsSession) return;
      const {latitude:lat,longitude:lon,accuracy} = coords;
      const first = !gps;
      const selected=selectedPoint();
      const distanceToTarget=selected ? haversineMeters(lat,lon,selected.geographic[1],selected.geographic[0]) : Infinity;
      const result=stabilizer.processFix({lat,lng:lon,accuracy,timestamp,distanceToTarget});
      if (!result.accepted) {
        fixMessage=result.reason==='LOW_ACCURACY' ? '수신 오차가 커서 새 좌표를 보류했습니다. ' :
          result.reason==='SPEED_SPIKE' ? '급격한 위치 변화 확인 중입니다. ' : '새 위치 수신을 기다리는 중입니다. ';
        describeGps(); return;
      }
      fixMessage='';
      if (precisionStarted && timestamp >= precisionStarted && (!samples.length || timestamp > samples.at(-1).time)) {
        samples.push({lat,lon,accuracy,time:timestamp});
      }
      const position=result.position;
      gps = {lat:position.lat,lon:position.lng,accuracy,timestamp,receivedAt:Date.now(),point:worldFromGeographic(position.lng,position.lat)};
      describeGps();
      if (first) {
        center = [...gps.point];
        draw();
      } else drawGps();
    },error => {
      if (session !== gpsSession) return;
      resetPrecision();
      precisionStatus.textContent = '위치 수신 오류로 정밀 확인을 중단했습니다.';
      if (error.code === 1) stopGps();
      gpsStatus.textContent = error.code === 1 ? '브라우저에서 위치 권한을 허용해 주세요.' :
        '현재 위치를 가져오지 못했습니다. 휴대폰 위치 설정을 확인해 주세요.';
    },{enableHighAccuracy:true,timeout:15000,maximumAge:0});
    freshnessTimer = setInterval(describeGps,1000);
    locate.setAttribute('aria-pressed','true');
    locate.textContent = '내 위치 끄기';
    describeGps();
  };
  target.onchange = () => { drawGps(); describeGps(); };
  window.addEventListener('pagehide',stopGps);

  window.addEventListener('site-map-zoom200',()=>{if(features.length){fitFeatures();changeZoom(1)}});
  function changeZoom(step) {
    const next=clampZoom(zoom+step);
    if (next===zoom) return;
    zoom=next;
    draw();
  }
  panel.ontoggle=() => { if (panel.open) fitted ? draw() : fitFeatures(); };
  layerSelect.onchange=draw;
  outlines.onchange=() => {
    window.dispatchEvent(new CustomEvent('site-land-visibility',{detail:outlines.checked}));
    draw();
  };
  workLayers.onchange=() => {
    draw();
  };
  zoomIn.onclick=() => changeZoom(1);
  zoomOut.onclick=() => changeZoom(-1);
  fit.onclick=() => fitFeatures();
  function pinchGeometry() {
    const [first,second] = pointers.values();
    const box = viewport.getBoundingClientRect();
    return {
      distance: Math.max(1,Math.hypot(second.x-first.x,second.y-first.y)),
      x: (first.x+second.x)/2-box.left-viewport.clientLeft-viewport.clientWidth/2,
      y: (first.y+second.y)/2-box.top-viewport.clientTop-viewport.clientHeight/2
    };
  }

  let roofDrag=null,selectedRoofPoint=-1,hoverRoofPoint=-1;
  const pointerCoordinate=e=>{const box=viewport.getBoundingClientRect(),size=256*2**zoom;return projectedFromWorld([center[0]+(e.clientX-box.left-viewport.clientLeft-viewport.clientWidth/2)/size,center[1]+(e.clientY-box.top-viewport.clientTop-viewport.clientHeight/2)/size])};
  // A gesture belongs only to the image surface where it started.
  const inImage=event=>{const b=viewport.getBoundingClientRect();return event.clientX>=b.left&&event.clientX<=b.right&&event.clientY>=b.top&&event.clientY<=b.bottom};
  const mapControl=target=>!!target.closest?.('button,input,select,textarea,label,summary,a,#baseMapControls,#mapOptions');
  function cancelMapGesture(){viewport.classList.remove('map-control-drag');roofDrag=null;pan=null;pinch=null;for(const id of pointers.keys())if(viewport.hasPointerCapture?.(id))viewport.releasePointerCapture(id);pointers.clear();}
  viewport.tabIndex=0;
  viewport.setAttribute('aria-label','설계 지도. 드래그로 이동, 휠 또는 더하기 빼기 키로 확대 축소, 방향키로 이동');
  viewport.addEventListener('wheel',event=>{
    if(mapControl(event.target))return;
    event.preventDefault();clearTimeout(mapTapTimer);cancelMapGesture();
    const box=viewport.getBoundingClientRect(),x=event.clientX-box.left-viewport.clientLeft-viewport.clientWidth/2,y=event.clientY-box.top-viewport.clientTop-viewport.clientHeight/2;
    const size=256*2**zoom,anchor=[center[0]+x/size,center[1]+y/size];
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?viewport.clientHeight:1);
    zoom=clampZoom(zoom-Math.max(-1,Math.min(1,delta*0.003)));
    const nextSize=256*2**zoom;center=[anchor[0]-x/nextSize,anchor[1]-y/nextSize];draw();
  },{passive:false});
  viewport.addEventListener('keydown',event=>{
    if(event.target!==viewport)return;
    const moves={ArrowLeft:[-60,0],ArrowRight:[60,0],ArrowUp:[0,-60],ArrowDown:[0,60]};
    if(moves[event.key]){event.preventDefault();cancelMapGesture();const size=256*2**zoom,[x,y]=moves[event.key];center=[center[0]+x/size,center[1]+y/size];draw()}
    else if(['+','=','-'].includes(event.key)){event.preventDefault();cancelMapGesture();zoom=clampZoom(zoom+(event.key==='-'?-0.5:0.5));draw()}
  });
  document.addEventListener('pointerdown',event=>{if(!viewport.contains(event.target)||mapControl(event.target))cancelMapGesture();},true);
  window.addEventListener('blur',cancelMapGesture);
  window.addEventListener('scroll',cancelMapGesture,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelMapGesture()});

  function roofControlAt(event){
    if(solarLayout.editableRoof!==true||solarLayout.mode!=='roof'||!buildingLines||mapControl(event.target))return -1;
    const box=viewport.getBoundingClientRect(),size=256*2**zoom,proj=pixelProjection(size,center[0]*size-viewport.clientWidth/2,center[1]*size-viewport.clientHeight/2);
    let nearest=event.pointerType==='touch'?30:22,index=-1;
    (solarLayout.controlPoints||[]).forEach((p,i)=>{const q=proj(world(p)),distance=Math.hypot(q[0]-(event.clientX-box.left-viewport.clientLeft),q[1]-(event.clientY-box.top-viewport.clientTop));if(distance<nearest){nearest=distance;index=i;}});
    return index;
  }
  viewport.onpointerleave=()=>{viewport.classList.remove('map-control-hover');if(hoverRoofPoint!==-1){hoverRoofPoint=-1;draw();}};
  viewport.onpointerdown=event => {
    delete viewport.dataset.outlineFinished;
    clearTimeout(mapTapTimer);
    if (!inImage(event)||mapControl(event.target)) return;
    if (event.button!==0 || pointers.size>=2 || (pointers.size && event.pointerType!=='touch')) return;
    const {pointerId:id,clientX:x,clientY:y} = event;
    if(!roofPicking&&!pointers.size){const hit=roofControlAt(event);if(hit>=0){window.dispatchEvent(new CustomEvent('site-roof-control-start'));selectedRoofPoint=hit;const point=solarLayout.controlPoints[hit],at=pointerCoordinate(event);roofDrag={id,index:hit,offset:[point[0]-at[0],point[1]-at[1]]};draw();viewport.classList.add('map-control-drag');viewport.setPointerCapture?.(id);event.preventDefault();return}}
    pointers.set(id,{x,y});
    viewport.setPointerCapture?.(id);
    if (pointers.size===1) {
      pan={id,x,y,center:[...center],canTap:true};
      return;
    }
    const gesture=pinchGeometry(), size=256*2**zoom;
    pinch={distance:gesture.distance,zoom,anchor:[center[0]+gesture.x/size,center[1]+gesture.y/size]};
    pan=null;
  };
  viewport.onpointermove=event => {
    if(!inImage(event)){cancelMapGesture();return;}
    if(event.pointerType==='mouse'&&event.buttons===0){cancelMapGesture();const hit=roofControlAt(event);viewport.classList.toggle('map-control-hover',hit>=0);if(hit!==hoverRoofPoint){hoverRoofPoint=hit;draw();}return;}
    if(roofDrag?.id===event.pointerId){window.dispatchEvent(new CustomEvent('site-roof-control-move',{detail:{index:roofDrag.index,point:pointerCoordinate(event).map((v,i)=>v+roofDrag.offset[i]),final:false}}));return}
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if (pinch) {
      const gesture=pinchGeometry();
      zoom=clampZoom(pinch.zoom+Math.log2(gesture.distance/pinch.distance));
      const size=256*2**zoom;
      center=[pinch.anchor[0]-gesture.x/size,pinch.anchor[1]-gesture.y/size];
    } else if (pan) {
      // Once dragged, returning to the start must not become a building click.
      if(Math.hypot(event.clientX-pan.x,event.clientY-pan.y)>=(roofPicking?16:8))pan.canTap=false;
      const size=256*2**zoom;
      center=[pan.center[0]-(event.clientX-pan.x)/size,pan.center[1]-(event.clientY-pan.y)/size];
    }
    draw();
  };
  function finishPointer(event,allowTap) {
    if (!pointers.delete(event.pointerId)) return false;
    if (pinch) {
      pinch=null;
      const remaining=[...pointers];if(remaining.length){const [id,{x,y}]=remaining[0];pan={id,x,y,center:[...center],canTap:false};}else pan=null;
      return false;
    }
    const tapped=allowTap && pan?.canTap && Math.hypot(event.clientX-pan.x,event.clientY-pan.y)<(roofPicking?16:8);
    if (tapped) center=pan.center;
    pan=null;
    return tapped;
  }
  window.addEventListener('workspace-surface-doubleclick',()=>clearTimeout(mapTapTimer));
  viewport.onpointerup=event => {
    if(roofDrag?.id===event.pointerId){const drag=roofDrag;roofDrag=null;viewport.classList.remove('map-control-drag');if(inImage(event))window.dispatchEvent(new CustomEvent('site-roof-control-move',{detail:{index:drag.index,point:pointerCoordinate(event).map((v,i)=>v+drag.offset[i]),final:true}}));return}
    const tapped=finishPointer(event,true);
    if(!tapped){lastOutlineTap=null;return;}
    clearTimeout(mapTapTimer);
    if(outlinePicking){
      const tap={x:event.clientX,y:event.clientY,time:performance.now(),type:event.pointerType};
      if(isOutlineDoubleTap(lastOutlineTap,tap)){
        lastOutlineTap=null;
        viewport.dataset.outlineFinished='true';
        window.dispatchEvent(new Event('site-map-outline-finish'));
      }else{
        lastOutlineTap=tap;
        handleMapTap(event);
      }
      return;
    }
    if(immediatePicking){handleMapTap(event);return;}
    const tapEvent={clientX:event.clientX,clientY:event.clientY};mapTapTimer=setTimeout(()=>handleMapTap(tapEvent),450);
  };
  function handleMapTap(event){
    const tapped=true;
    if(tapped&&roofPicking&&crosshairMode)return;
    if(tapped&&roofPicking){const box=viewport.getBoundingClientRect(),size=256*2**zoom,x=event.clientX-box.left-viewport.clientLeft,y=event.clientY-box.top-viewport.clientTop;window.dispatchEvent(new CustomEvent('site-map-point',{detail:projectedFromWorld([center[0]+(x-viewport.clientWidth/2)/size,center[1]+(y-viewport.clientHeight/2)/size])}));return;}
    if(tapped&&buildingLines){
      const box=viewport.getBoundingClientRect(),size=256*2**zoom;
      const project=pixelProjection(size,center[0]*size-viewport.clientWidth/2,center[1]*size-viewport.clientHeight/2);
      const index=buildingAtPixel(solarLayout.candidates||[],[event.clientX-box.left-viewport.clientLeft,event.clientY-box.top-viewport.clientTop],p=>project(world(p)));
      if(index>=0){window.dispatchEvent(new CustomEvent('site-building-select',{detail:index}));return;}
    }
    if (!tapped || !outlines.checked) return;
    const box = viewport.getBoundingClientRect();
    const size = 256*2**zoom;
    const project = pixelProjection(size,center[0]*size-viewport.clientWidth/2,center[1]*size-viewport.clientHeight/2);
    const x = event.clientX-box.left-viewport.clientLeft, y = event.clientY-box.top-viewport.clientTop;
    let nearest = 16;
    workPoints.forEach(({point},i) => {
      const [px,py] = project(point);
      const distance = Math.hypot(x-px,y-py);
      if (distance >= nearest) return;
      nearest = distance;
      target.value = String(i);
    });
    describeGps();
    draw();
  }
  viewport.onpointercancel=viewport.onlostpointercapture=event => {
    if(roofDrag?.id===event.pointerId){roofDrag=null;viewport.classList.remove('map-control-drag');}
    finishPointer(event,false);
  };
  if (typeof ResizeObserver==='function') new ResizeObserver(draw).observe(viewport);

  function update(data, grid = [], boundaryPoints = []) {
    clearTimeout(mapTapTimer);
    features=[];
    fitted=false;
    target.replaceChildren(new Option('선택 안 함',''));
    stopGps();
    panel.hidden=!data || data.testData===true;
    if (panel.hidden) {
      version++;
      clearTimeout(pending);
      return;
    }
    workLines = [0,1].map(axis => grid.filter(line => line.axis === axis).map(({a,b}) => [world(a),world(b)]));
    workPoints = boundaryPoints.map(({x,y,reference}) => ({point:world([x,y]),geographic:geographic([x,y]),label:reference}));
    target.append(...workPoints.map(({label},i) => new Option(label,String(i))));
    const pnus=[...new Set(data.features.map(feature => feature.pnu))];
    features=data.features.map(({geometry,pnu}) => ({
      color:colors[pnus.indexOf(pnu)%colors.length],
      polygons:(geometry.type==='Polygon' ? [geometry.coordinates] : geometry.coordinates)
        .map(polygon => polygon.map(ring => ring.map(world)))
    }));
    if (panel.open) fitFeatures();
  }
  let preparedRoofPhoto=null,photoRevision=0;
  window.addEventListener('parcel-plan',()=>{preparedRoofPhoto=null;photoRevision++});
  window.addEventListener('parcel-plan-clear',()=>{preparedRoofPhoto=null;photoRevision++});
  window.addEventListener('site-photo-edit',async({detail})=>{const revision=++photoRevision;preparedRoofPhoto=null;try{const points=solarLayout.correction?.points,referenceKey=JSON.stringify(points);if(points?.length){const ring=points.map(world),xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]),w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys);center=[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2];zoom=clampZoom(Math.log2(Math.min(Math.max(100,viewport.clientWidth-80)/(256*Math.max(w,1e-8)),Math.max(100,viewport.clientHeight-80)/(256*Math.max(h,1e-8)))));draw();}else fitFeatures();changeZoom(1);const result=await reportMaps({detect:true});if(revision!==photoRevision)return;if(referenceKey!==JSON.stringify(solarLayout.correction?.points))throw Error('분석 중 선택 건물이 바뀌었습니다. 선택 건물의 확대 사진을 다시 준비하세요.');preparedRoofPhoto={...result,referenceKey};window.dispatchEvent(new CustomEvent('site-photo-ready',{detail:{revision:detail.revision,ok:true,width:2000,height:1520}}))}catch(error){if(revision!==photoRevision)return;window.dispatchEvent(new CustomEvent('site-photo-ready',{detail:{revision:detail.revision,error:error.message||'확대 사진 합성 실패'}}))}});
  window.addEventListener('site-roof-detect',({detail})=>{window.dispatchEvent(new CustomEvent('site-roof-proposals',{detail:{...(preparedRoofPhoto?.referenceKey===JSON.stringify(solarLayout.correction?.points)?preparedRoofPhoto:{error:'선택 건물의 확대 사진을 다시 준비하세요.'}),revision:detail.revision}}))});
  window.addEventListener('site-roof-analysis',async({detail})=>{try{const result=await reportMaps({detect:true,roofPoints:detail.points,vision:!!detail.vision});window.dispatchEvent(new CustomEvent('site-roof-analysis-result',{detail:{...result,revision:detail.revision}}));}catch(e){window.dispatchEvent(new CustomEvent('site-roof-analysis-result',{detail:{error:e.message,revision:detail.revision}}));}});
  window.addEventListener('site-obstacle-detect',async({detail})=>{try{const result=await reportMaps({detect:true,obstacles:detail.points});window.dispatchEvent(new CustomEvent('site-obstacle-result',{detail:{...result,revision:detail.revision}}))}catch(e){window.dispatchEvent(new CustomEvent('site-obstacle-result',{detail:{error:e.message,revision:detail.revision}}))}});
  return {update,reportMaps};
}
