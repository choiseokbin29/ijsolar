const numeric = /^\d{2,4}(?:[.,]\d)?$/;

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width);
  canvas.height = Math.ceil(height);
  return canvas;
}

function drawRegion(image, x, y, width, height, rotated = false, scale = 1) {
  const pad = 10;
  const canvas = makeCanvas((rotated ? height : width) * scale + pad * 2,
    (rotated ? width : height) * scale + pad * 2);
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.translate(rotated ? height * scale + pad : pad, pad);
  if (rotated) context.rotate(Math.PI / 2);
  context.drawImage(image, x, y, width, height, 0, 0, width * scale, height * scale);
  return canvas;
}

function linesIn(pixels, width, height, vertical) {
  const length = vertical ? height : width;
  const axes = vertical ? width : height;
  const minLength = Math.max(55, Math.round(length * .059));
  const lines = [];
  for (let axis = 0; axis < axes; axis++) {
    let start = -1;
    let previous = -8;
    let ink = 0;
    for (let pos = 0; pos <= length; pos++) {
      const offset = (vertical ? pos * width + axis : axis * width + pos) * 4;
      const isDark = pos < length && pixels[offset] < 215 && pixels[offset + 1] < 215 && pixels[offset + 2] < 215;
      if (isDark && pos - previous <= 6) {
        previous = pos;
        ink++;
        continue;
      }
      if (pos - previous > 6 || pos === length) {
        if (start >= 0 && previous - start >= minLength && ink >= .82 * (previous - start)) {
          let duplicate = false;
          for (let index = lines.length - 1; index >= 0 && axis - lines[index].axis <= 3; index--) {
            const line = lines[index];
            if (Math.abs(line.start - start) <= 5 && Math.abs(line.end - previous) <= 5) {
              duplicate = true;
              break;
            }
          }
          if (!duplicate) lines.push({axis, start, end: previous, vertical});
        }
        start = isDark ? pos : -1;
        previous = isDark ? pos : -8;
        ink = isDark ? 1 : 0;
      }
    }
  }
  return lines;
}

function crosses(line, arms) {
  return [line.start, line.end].every(pos => arms.some(arm =>
    Math.abs(arm.axis - pos) <= 4 && arm.start <= line.axis + 4 && arm.end >= line.axis + 8));
}

function guidesFor(image) {
  const pixels = image.getContext('2d').getImageData(0, 0, image.width, image.height).data;
  const vertical = linesIn(pixels, image.width, image.height, true);
  const horizontal = linesIn(pixels, image.width, image.height, false);
  const lengths = line => line.end - line.start;
  const select = (lines, arms) => lines.filter(line => crosses(line, arms))
    .sort((a, b) => lengths(b) - lengths(a));
  return {vertical: select(vertical, horizontal), horizontal};
}

function wordsOf(blocks) {
  return (blocks ?? []).flatMap(block => block.paragraphs.flatMap(paragraph =>
    paragraph.lines.flatMap(line => line.words)));
}

async function readGuide(image, guide, recognize) {
  const {axis, start, end, vertical} = guide;
  const midpoint = (start + end) / 2;
  const font = Math.max(12, Math.min(36, Math.round(image.width * .022)));
  const readings = [];
  for (const [breadth, range, offset] of [[.9, 2.8, 0], [.76, 2.1, 0], [1, 3.5, 0], [.95, 2.4, -2], [.78, 2.6, 2], [1.15, 3.2, 2]]) {
    const along = Math.round(font * range);
    const across = Math.round(font * breadth);
    const x = Math.max(0, Math.floor(vertical ? axis - across + offset : midpoint - along / 2));
    const y = Math.max(0, Math.floor(vertical ? midpoint - along / 2 : axis - across + offset));
    const width = Math.min(vertical ? across : along, image.width - x);
    const height = Math.min(vertical ? along : across, image.height - y);
    const area = drawRegion(image, x, y, width, height, vertical, 4);
    const data = await recognize(area, '7', true);
    const text = data.text.trim().replace(/\s/g, '');
    if (!numeric.test(text)) continue;
    const value = Number(text.replace(',', '.'));
    const existing = readings.find(reading => reading.value === value);
    if (existing) {
      existing.votes++;
      existing.confidence = Math.max(existing.confidence, data.confidence);
    } else {
      readings.push({text, value, box:{x, y, width, height}, guide, votes:1, confidence:data.confidence});
    }
    if (data.confidence >= 88 && existing) break;
  }
  return readings;
}

function findFrame({vertical, horizontal}, imageWidth) {
  // A family of nested dimension lines shares a midpoint and sits outside the frame.
  for (const outer of vertical.slice(0, 22)) {
    const height = outer.end - outer.start;
    if (height < 95) continue;
    const middle = (outer.start + outer.end) / 2;
    const inner = vertical.filter(line => line.axis > outer.axis + 7 &&
      line.axis < outer.axis + Math.min(imageWidth * .16, height * .21) &&
      Math.abs((line.start + line.end) / 2 - middle) < height * .024 &&
      line.end - line.start > height * .12 && line.end - line.start < height * .85);
    if (!inner.length) continue;
    const spans = horizontal.filter(line => line.axis < outer.start - 12 &&
      line.axis > outer.start - Math.min(160, height * .19) &&
      line.start > Math.max(...inner.map(guide => guide.axis)) + 6 &&
      (line.end - line.start) / height > .24 && (line.end - line.start) / height < 1.25);
    const span = spans.find(line => spans.some(other => other.axis > line.axis + 8 &&
      Math.abs(other.start - line.start) <= 7 && Math.abs(other.end - line.end) <= 7));
    if (span) return {outer, span, inner};
  }
  return null;
}

function fitGuides(frame, readings) {
  const observations = readings.filter(reading =>
    reading.guide === frame.outer || reading.confidence >= 75 || reading.votes >= 2);
  const ratioOf = entry => entry.value / (entry.guide.end - entry.guide.start);
  const compatible = (a, b) => Math.abs(a / b - 1) < .075;
  const best = observations.map(entry => {
    const scale = ratioOf(entry);
    return [...new Map(observations.filter(other => compatible(ratioOf(other), scale))
      .sort((a, b) => Math.abs(ratioOf(b) - scale) - Math.abs(ratioOf(a) - scale))
      .map(other => [other.guide, other])).values()];
  }).sort((a, b) => b.length - a.length)[0] ?? [];
  if (best.length < 2 || !best.some(entry => entry.guide.vertical)) return null;
  const outer = best.find(entry => entry.guide === frame.outer);
  const width = best.find(entry => entry.guide === frame.span);
  const scale = best.map(ratioOf).sort((a, b) => a - b)[Math.floor(best.length / 2)];
  return {width: width?.value, height: outer?.value, scale, matches:best, guides: best.filter(entry =>
    frame.inner.includes(entry.guide))};
}

export async function analyzeDrawing(image, recognize) {
  const frame = findFrame(guidesFor(image), image.width);
  const readings = [];
  if (frame) {
    for (const guide of [frame.span, frame.outer, ...frame.inner.slice(0, 5)]) {
      readings.push(...await readGuide(image, guide, recognize));
    }
  }
  const fit = frame && fitGuides(frame, readings);
  const words = [];
  for (const rotated of [false, true]) {
    const canvas = drawRegion(image, 0, 0, image.width, image.height, rotated);
    const data = await recognize(canvas, '11', false);
    for (const word of wordsOf(data.blocks)) {
      if (!numeric.test(word.text) || word.confidence < 45) continue;
      const {x0, x1, y0, y1} = word.bbox;
      const box = rotated
        ? {x:y0 - 10, y:image.height + 10 - x1, width:y1 - y0, height:x1 - x0}
        : {x:x0 - 10, y:y0 - 10, width:x1 - x0, height:y1 - y0};
      if (frame && (box.x < frame.outer.axis - image.width * .09 ||
        box.x > frame.span.end + image.width * .21 ||
        box.y < frame.span.axis - image.width * .1 || box.y > frame.outer.end ||
        (box.x > frame.span.start && box.x + box.width < frame.span.end &&
          box.y >= frame.outer.start))) continue;
      words.push({text:word.text, box});
    }
  }

  const candidates = [];
  if (fit) {
    for (const reading of fit.guides) {
      for (const y of [reading.guide.start, reading.guide.end]) {
        const fromTop = fit.height
          ? Math.round((fit.height + (y === reading.guide.start ? -1 : 1) * reading.value) / 2)
          : null;
        if (fromTop !== null && (fromTop <= 0 || fromTop >= fit.height)) continue;
        if (candidates.some(candidate => Math.abs(candidate.y - y) < 4)) continue;
        candidates.push({y, fromTop, span:reading.value, left:frame.span.start, right:frame.span.end});
      }
    }
  }
  return {
    width:fit?.width,
    height:fit?.height,
    candidates:candidates.sort((a, b) => a.y - b.y),
    unresolved:frame ? frame.inner.length - (fit?.guides.length ?? 0) : 0,
    words:[...(fit?.matches ?? []), ...words],
  };
}
