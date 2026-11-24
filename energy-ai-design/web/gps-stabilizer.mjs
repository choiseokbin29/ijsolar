// Display smoothing only: this cannot increase the receiver's physical accuracy.
export function haversineMeters(lat1,lng1,lat2,lng2) {
  const rad=Math.PI/180, dLat=(lat2-lat1)*rad, dLng=(lng2-lng1)*rad;
  const h=Math.sin(dLat/2)**2+Math.cos(lat1*rad)*Math.cos(lat2*rad)*Math.sin(dLng/2)**2;
  return 12742000*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))));
}
export function createGpsStabilizer(options={}) {
  const cfg={maxAccuracyMeters:80,maxSpeedMps:12,minJumpFilterMeters:25,baseAlpha:.45,...options};
  let last=null, smooth=null, candidate=null;
  function reset() { last=smooth=candidate=null; }
  function processFix(raw,now=Date.now()) {
    const {lat,lng,accuracy,timestamp}=raw??{};
    const reject=reason=>({accepted:false,reason,position:smooth});
    if (![lat,lng,accuracy,timestamp].every(Number.isFinite)||Math.abs(lat)>90||Math.abs(lng)>180||accuracy<0) return reject('INVALID_FIX');
    if (timestamp>now+5000||now-timestamp>15000) return reject('STALE_FIX');
    if (last&&timestamp<=last.timestamp) return reject('OLD_FIX');
    if (accuracy>cfg.maxAccuracyMeters) return reject('LOW_ACCURACY');
    let relocated=false;
    if (last) {
      const distance=haversineMeters(last.lat,last.lng,lat,lng);
      const seconds=(timestamp-last.timestamp)/1000;
      if (distance>cfg.minJumpFilterMeters&&distance/seconds>cfg.maxSpeedMps) {
        // Require three new, mutually consistent fixes; rejected accuracy never advances this count.
        if (candidate&&timestamp<=candidate.timestamp) return reject('OLD_FIX');
        const consistent=candidate&&haversineMeters(candidate.lat,candidate.lng,lat,lng)<=Math.max(10,accuracy,candidate.accuracy);
        candidate={...raw,count:consistent?candidate.count+1:1};
        if (candidate.count<3) return reject('SPEED_SPIKE');
        relocated=true;
      }
    }
    const gap=last ? timestamp-last.timestamp : Infinity;
    last={lat,lng,accuracy,timestamp}; candidate=null;
    if (!smooth||relocated||gap>15000) smooth={...last};
    else {
      // No dead band or target snapping, including inside three metres.
      const near=Number.isFinite(raw.distanceToTarget)&&raw.distanceToTarget<=15;
      const base=near?.8:Math.max(.15,Math.min(.8,cfg.baseAlpha* Math.max(.3,Math.min(1,20/Math.max(5,accuracy)))));
      const alpha=1-(1-base)**Math.min(5,gap/1000);
      const delta=((lng-smooth.lng+540)%360)-180;
      const nextLng=((smooth.lng+delta*alpha+540)%360)-180;
      smooth={lat:smooth.lat+(lat-smooth.lat)*alpha,lng:nextLng,accuracy,timestamp};
    }
    return {accepted:true,reason:'OK',position:{...smooth},raw:{...last}};
  }
  return {processFix,reset};
}
