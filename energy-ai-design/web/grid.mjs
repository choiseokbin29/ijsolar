export const SPACING = 1.3;

export function sections(polygon, axis, at) {
  const other = 1 - axis;
  const ringSections=ring=>{
    const crossings=[];
    for(let index=1;index<ring.length;index++){
      const a=ring[index-1],b=ring[index];
      if((a[axis]>at)===(b[axis]>at))continue;
      crossings.push(a[other]+(at-a[axis])/(b[axis]-a[axis])*(b[other]-a[other]));
    }
    crossings.sort((a,b)=>a-b);
    const result=[];
    for(let i=1;i<crossings.length;i+=2)if(crossings[i]-crossings[i-1]>1e-7)result.push([crossings[i-1],crossings[i]]);
    return result;
  };
  // Exclusions are subtracted as a union, not XOR: overlapping holes and
  // cross-ridge strips must never turn an excluded/outside region into usable roof.
  let segments=polygon.length?ringSections(polygon[0]):[];
  for(const ring of polygon.slice(1))for(const [lo,hi] of ringSections(ring)){
    segments=segments.flatMap(([a,b])=>hi<=a||lo>=b?[[a,b]]:[[a,Math.min(b,lo)],[Math.max(a,hi),b]].filter(([x,y])=>y-x>1e-7));
  }
  return segments;
}

export function makeGrid(polygons, options = {}) {
  const spacingX = options.spacingX ?? SPACING;
  const spacingY = options.spacingY ?? SPACING;
  const axes = options.axes ?? [0, 1];
  if (![spacingX, spacingY].every(value => Number.isFinite(value) && value >= 0.1 && value <= 100) ||
      !Array.isArray(axes) || axes.some(axis => axis !== 0 && axis !== 1)) {
    throw new Error('기준선 간격은 0.10~100m로 입력하세요.');
  }
  const lines = [];
  for (const [parcel, polygon] of polygons.entries()) {
    for (const axis of [...new Set(axes)]) {
      const spacing = axis === 0 ? spacingX : spacingY;
      let min = Infinity, max = -Infinity;
      for (const vertex of polygon[0]) {
        min = Math.min(min, vertex[axis]);
        max = Math.max(max, vertex[axis]);
      }
      const first = Math.floor(min / spacing) + 1;
      const last = Math.ceil(max / spacing) - 1;
      if ((last - first + 1) * polygon.reduce((sum, ring) => sum + ring.length, 0) > 5_000_000 || lines.length >= 12000) {
        throw new Error('도형이 너무 큽니다. 작은 작업구역으로 나눠 확인하세요.');
      }
      for (let index = first; index <= last; index++) {
        const at = Math.round(index * spacing * 1e8) / 1e8;
        for (const [low,high] of sections(polygon, axis, at)) {
          if (lines.length >= 12000) throw new Error('작업선이 너무 많습니다. 작은 작업구역으로 나눠 확인하세요.');
          lines.push({ parcel, axis, a: axis === 0 ? [at,low] : [low,at], b: axis === 0 ? [at,high] : [high,at] });
        }
      }
    }
  }
  return lines;
}

export function contains(polygon, x, y) {
  return sections(polygon, 1, y).some(([left,right]) => x >= left && x <= right);
}
