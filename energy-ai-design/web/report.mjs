export function boundaryMeasurements(polygons) {
  const edges = [];
  let area = 0;
  for (const [part, polygon] of polygons.entries()) {
    for (const [ringIndex, ring] of polygon.entries()) {
      const [originX, originY] = ring[0];
      let doubledArea = 0;
      for (let index = 1; index < ring.length; index++) {
        const [ax, ay] = ring[index - 1];
        const [bx, by] = ring[index];
        doubledArea += (ax - originX) * (by - originY) - (bx - originX) * (ay - originY);
        edges.push([part + 1, ringIndex + 1, index, Math.hypot(bx - ax, by - ay)]);
      }
      area += (ringIndex === 0 ? 1 : -1) * Math.abs(doubledArea) / 2;
    }
  }
  return {area, perimeter:edges.reduce((sum, edge) => sum + edge[3], 0), edges};
}

export function sectionRows(lines, direction = 'both') {
  return lines.filter(({axis}) => direction === 'both' || axis === Number(direction))
    .map(({parcel, axis, a, b}) => [parcel + 1, axis === 0 ? '남북' : '동서',
      a[axis].toFixed(2), a[1-axis].toFixed(3), b[1-axis].toFixed(3),
      Math.abs(b[1-axis] - a[1-axis]).toFixed(2)]);
}

export function reportTable(headers, rows) {
  const wrapper = document.createElement('div');
  wrapper.className = 'table-wrap';
  const table = document.createElement('table');
  const header = table.createTHead().insertRow();
  for (const label of headers) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = label;
    header.append(cell);
  }
  const body = table.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    for (const value of row) tr.insertCell().textContent = value;
  }
  wrapper.append(table);
  return wrapper;
}
