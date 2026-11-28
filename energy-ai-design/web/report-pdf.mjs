export function encodePdf(images, width, height) {
  const encoder = new TextEncoder();
  const chunks = [];
  const offsets = [0];
  let bytes = 0;
  function append(data) {
    const chunk = typeof data === 'string' ? encoder.encode(data) : data;
    chunks.push(chunk);
    bytes += chunk.length;
  }
  function object(id, ...data) {
    offsets[id] = bytes;
    append(id + ' 0 obj\n');
    for (const chunk of data) append(chunk);
    append('\nendobj\n');
  }
  append('%PDF-1.4\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  const ids = images.map((_, index) => index * 3 + 3);
  object(2, '<< /Type /Pages /Count ' + ids.length + ' /Kids [' + ids.map(id => id + ' 0 R').join(' ') + '] >>');
  for (const [index, image] of images.entries()) {
    const id = ids[index];
    object(id, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Report ' +
      (id+1) + ' 0 R >> >> /Contents ' + (id+2) + ' 0 R >>');
    object(id+1, '<< /Type /XObject /Subtype /Image /Width ' + width + ' /Height ' + height +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + image.length + ' >>\nstream\n',
      image, '\nendstream');
    const drawing = 'q 595 0 0 842 0 0 cm /Report Do Q\n';
    object(id+2, '<< /Length ' + drawing.length + ' >>\nstream\n' + drawing + 'endstream');
  }
  const xref = bytes;
  append('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n' +
    offsets.slice(1).map(offset => String(offset).padStart(10,'0') + ' 00000 n \n').join('') +
    'trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
  return new Blob(chunks,{type:'application/pdf'});
}

export async function reportPdf(report) {
  const margin = 64;
  const canvas = document.createElement('canvas');
  canvas.width = 1190;
  canvas.height = 1684;
  const ctx = canvas.getContext('2d');
  const width = canvas.width - margin * 2;
  const bottom = canvas.height - margin;
  const pages = [];
  let y;
  function clear() {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    y = margin;
  }
  function savePage() {
    const jpeg = atob(canvas.toDataURL('image/jpeg',.92).split(',')[1]);
    pages.push(Uint8Array.from(jpeg, character => character.charCodeAt(0)));
  }
  function reserve(height) {
    if (y + height <= bottom) return false;
    if (pages.length >= 149) throw Error('보고서가 너무 깁니다.');
    savePage();
    clear();
    return true;
  }
  function text(value, size, bold = false) {
    ctx.font = (bold ? '700 ' : '400 ') + size + 'px sans-serif';
    let line = '';
    const step = size * 1.45;
    const draw = () => {
      reserve(step);
      ctx.fillStyle = '#16352e';
      ctx.fillText(line,margin,y+size);
      y += step;
    };
    for (const character of value) {
      if (line && ctx.measureText(line + character).width > width) {
        draw();
        line = '';
      }
      line += character;
    }
    if (line) draw();
    y += 10;
  }
  async function diagram(element) {
    const drawing = element.cloneNode(true);
    const box = element.viewBox.baseVal;
    const height = Math.min(bottom-margin-80,Math.max(300,width*box.height/box.width));
    drawing.setAttribute('width',String(width));
    drawing.setAttribute('height',String(height));
    for (const label of drawing.querySelectorAll('.boundary-label')) {
      label.setAttribute('fill','#932323');
    }
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(drawing)],{type:'image/svg+xml'}));
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      reserve(height+20);
      ctx.fillStyle = '#f1f7f4';
      ctx.fillRect(margin,y,width,height);
      ctx.drawImage(image,margin,y,width,height);
      y += height+20;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  function table(element) {
    const head = element.tHead?.rows[0];
    if (!head) return;
    const columnWidth = width/head.cells.length;
    const rowHeight = 36;
    const drawRow = (row, header = false) => {
      if (header) {
        ctx.fillStyle = '#edf3f1';
        ctx.fillRect(margin,y,width,rowHeight);
      }
      ctx.fillStyle = '#16352e';
      ctx.font = (header ? '700 ' : '') + '22px sans-serif';
      for (const [index, cell] of Array.from(row.cells).entries()) {
        ctx.fillText(cell.textContent,margin+8+index*columnWidth,y+25,columnWidth-16);
      }
      ctx.fillStyle = '#d9e4df';
      ctx.fillRect(margin,y+rowHeight-1,width,1);
      y += rowHeight;
    };
    reserve(rowHeight*2);
    drawRow(head,true);
    for (const body of element.tBodies) for (const row of body.rows) {
      if (reserve(rowHeight*2)) drawRow(head,true);
      drawRow(row);
    }
    y += 12;
  }
  clear();
  const blocks = report.querySelectorAll('h2,h3,p,svg,table,img[data-report-map]');
  for (const element of blocks) {
    switch (element.localName) {
      case 'img': {
        await element.decode();
        const height = Math.min(bottom-margin-130,width*element.naturalHeight/element.naturalWidth);
        const imageWidth = height*element.naturalWidth/element.naturalHeight;
        reserve(height+72);
        text(element.alt,23,true);
        ctx.drawImage(element,margin+(width-imageWidth)/2,y,imageWidth,height);
        y += height+20;
        break;
      }
      case 'svg': await diagram(element); break;
      case 'table': table(element); break;
      case 'h2': text(element.textContent,38,true); break;
      case 'h3': reserve(100); text(element.textContent,30,true); break;
      default: if (!element.hasAttribute('data-report-map-caption')) text(element.textContent,23);
    }
  }
  savePage();
  return encodePdf(pages,canvas.width,canvas.height);
}
