import type { MeasuredStroke } from './layout';

const SVG_NS = 'http://www.w3.org/2000/svg';
/** Sample spacing in the 100 × 100 box: about 2 px once a shape is fitted to an iPad. */
const STEP = 0.25;

let measurer: SVGPathElement | undefined;
const measured = new Map<string, MeasuredStroke>();

/** One hidden path element, kept in the document so every browser measures it. */
function measuringPath(): SVGPathElement {
  if (measurer?.isConnected) return measurer;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.cssText =
    'position:absolute;left:0;top:0;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none';
  measurer = document.createElementNS(SVG_NS, 'path');
  svg.appendChild(measurer);
  document.body.appendChild(svg);
  return measurer;
}

/**
 * Samples each stroke's path once with `getPointAtLength`: evenly spaced points along it, about
 * every 0.25 units of its 100 × 100 box. The geometry works on these points from then on.
 */
export function measureStrokes(strokes: readonly string[]): MeasuredStroke[] {
  return strokes.map((d) => {
    let stroke = measured.get(d);
    if (!stroke) {
      const path = measuringPath();
      path.setAttribute('d', d);
      const length = path.getTotalLength();
      const count = Math.max(1, Math.ceil(length / STEP));
      const points = Array.from({ length: count + 1 }, (_, i) => {
        const p = path.getPointAtLength((length * i) / count);
        return { x: p.x, y: p.y };
      });
      stroke = { length, points };
      measured.set(d, stroke);
    }
    return stroke;
  });
}
