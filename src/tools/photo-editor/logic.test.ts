import { describe, it, expect } from 'vitest';
import {
  blankDoc, oriented, outSize, toSource, toSourcePt, rotateDoc, flipDoc, hit, hitTest, bbox, distSeg, moveObj, resizeObj,
  shapeAt, pixelSteps, history, commit, undo, redo, endGesture, LIMIT, exportFormat, summary, type Doc, type Obj,
} from './logic';
import { applySteps } from './pixels';
import * as op from '../image-effects/ops';

const obj = (o: Partial<Obj>): Obj => ({ id: 1, kind: 'rect', pts: [0, 0, 10, 10], color: '#ff0000', width: 2, fill: false, text: '', size: 20, font: 'sans', ...o });
const doc = (o: Partial<Doc> = {}): Doc => ({ ...blankDoc(), ...o });

/** Independent forward map (source → oriented): flip, then quarter turns clockwise, (x, y) → (h − y, x). */
function forward(x: number, y: number, W: number, H: number, g: Pick<Doc, 'rot' | 'flipH' | 'flipV'>): [number, number] {
  if (g.flipH) x = W - x;
  if (g.flipV) y = H - y;
  let w = W, h = H;
  for (let i = 0; i < g.rot / 90; i++) { [x, y] = [h - y, x]; [w, h] = [h, w]; }
  return [x, y];
}

describe('geometry', () => {
  it('oriented and output size', () => {
    expect(oriented(400, 300, 0)).toEqual({ w: 400, h: 300 });
    expect(oriented(400, 300, 90)).toEqual({ w: 300, h: 400 });
    expect(oriented(400, 300, 270)).toEqual({ w: 300, h: 400 });
    expect(oriented(400, 300, -90)).toEqual({ w: 300, h: 400 });
    expect(outSize(doc({ rot: 90 }), 400, 300)).toEqual({ w: 300, h: 400 });
    expect(outSize(doc({ crop: { x: 5, y: 5, w: 120, h: 80 } }), 400, 300)).toEqual({ w: 120, h: 80 });
  });
  it('crop back to the source: known answer', () => {
    // 4 × 2 source turned 90° clockwise: its left column becomes the top row.
    expect(toSource({ x: 0, y: 0, w: 2, h: 1 }, 4, 2, { rot: 90, flipH: false, flipV: false })).toEqual({ x: 0, y: 0, w: 1, h: 2 });
    expect(toSource({ x: 0, y: 0, w: 1, h: 1 }, 4, 2, { rot: 180, flipH: false, flipV: false })).toEqual({ x: 3, y: 1, w: 1, h: 1 });
    expect(toSource({ x: 0, y: 0, w: 1, h: 2 }, 4, 2, { rot: 0, flipH: true, flipV: false })).toEqual({ x: 3, y: 0, w: 1, h: 2 });
  });
  it('toSourcePt inverts the forward transform for every rotation and flip', () => {
    for (const rot of [0, 90, 180, 270]) for (const flipH of [false, true]) for (const flipV of [false, true]) {
      const g = { rot, flipH, flipV };
      for (const [x, y] of [[0, 0], [7, 3], [12, 5], [3.5, 1.25]]) {
        const [ox, oy] = forward(x, y, 12, 5, g);
        const [sx, sy] = toSourcePt(ox, oy, 12, 5, g);
        expect([sx, sy]).toEqual([x, y]);
      }
    }
  });
  it('rotating the document turns the crop and annotations with it', () => {
    const d = doc({ crop: { x: 10, y: 20, w: 30, h: 40 }, objects: [obj({ pts: [10, 20, 40, 60] })] });
    const r = rotateDoc(d, 100, 80, 1); // oriented 100 × 80 → 80 × 100; (x, y) → (80 − y, x)
    expect(r.rot).toBe(90);
    expect(r.crop).toEqual({ x: 20, y: 10, w: 40, h: 30 });
    expect(r.objects[0].pts).toEqual([60, 10, 20, 40]);
    // The cropped part of the source stays the same part.
    expect(toSource(r.crop!, 100, 80, r)).toEqual(toSource(d.crop!, 100, 80, d));
    // Four turns (or one each way) are the identity.
    expect(rotateDoc(rotateDoc(d, 100, 80, 1), 100, 80, -1)).toEqual(d);
    let x = d;
    for (let i = 0; i < 4; i++) x = rotateDoc(x, 100, 80, 1);
    expect(x).toEqual({ ...d, rot: 0 });
    expect(rotateDoc(d, 100, 80, -1).rot).toBe(270);
  });
  it('a visible flip on a turned photo flips the other source axis and keeps the cropped part', () => {
    const d = doc({ rot: 90, crop: { x: 10, y: 0, w: 20, h: 50 } }); // oriented 80 × 100
    const f = flipDoc(d, 100, 80, 'h');
    expect([f.flipH, f.flipV]).toEqual([false, true]);
    expect(f.crop).toEqual({ x: 50, y: 0, w: 20, h: 50 });
    expect(toSource(f.crop!, 100, 80, f)).toEqual(toSource(d.crop!, 100, 80, d));
    const v = flipDoc(doc(), 100, 80, 'v');
    expect([v.flipH, v.flipV]).toEqual([false, true]);
    expect(flipDoc(flipDoc(d, 100, 80, 'v'), 100, 80, 'v')).toEqual(d);
  });
});

describe('objects', () => {
  it('distance to a segment', () => {
    expect(distSeg(5, 3, 0, 0, 10, 0)).toBe(3);
    expect(distSeg(-4, 3, 0, 0, 10, 0)).toBe(5);
    expect(distSeg(3, 4, 0, 0, 0, 0)).toBe(5);
  });
  it('outlined rectangle hits on the edge only; filled anywhere inside', () => {
    const r = obj({ pts: [10, 10, 110, 60], width: 4 });
    expect(hit(r, 10, 30, 2)).toBe(true);
    expect(hit(r, 113, 30, 2)).toBe(true);  // 3 px outside: within width/2 + tol = 4
    expect(hit(r, 116, 30, 2)).toBe(false);
    expect(hit(r, 60, 35, 2)).toBe(false);
    expect(hit({ ...r, fill: true }, 60, 35, 2)).toBe(true);
    expect(hit(obj({ pts: [110, 60, 10, 10] }), 10, 30, 2)).toBe(true); // drawn backwards
  });
  it('ellipse, line, arrow, pen and text', () => {
    const e = obj({ kind: 'ellipse', pts: [0, 0, 100, 50], width: 2 });
    expect(hit(e, 100, 25, 1)).toBe(true);
    expect(hit(e, 50, 25, 1)).toBe(false);
    expect(hit({ ...e, fill: true }, 50, 25, 1)).toBe(true);
    expect(hit(obj({ kind: 'ellipse', pts: [0, 10, 100, 10] }), 50, 11, 1)).toBe(true); // flat: acts as a line
    expect(hit(obj({ kind: 'line', pts: [0, 0, 100, 0], width: 4 }), 50, 3, 1)).toBe(true);
    expect(hit(obj({ kind: 'arrow', pts: [0, 0, 100, 0], width: 4 }), 50, 4, 1)).toBe(false);
    const pen = obj({ kind: 'pen', pts: [0, 0, 50, 0, 50, 50], width: 2 });
    expect(hit(pen, 51, 30, 1)).toBe(true);
    expect(hit(pen, 20, 30, 1)).toBe(false);
    expect(hit(obj({ kind: 'pen', pts: [5, 5] }), 6, 6, 1)).toBe(true);
    const t = obj({ kind: 'text', pts: [100, 100], text: 'Hello', size: 20 }); // ≈ 60 × 24 box
    expect(bbox(t)).toEqual({ x: 70, y: 88, w: 60, h: 24 });
    expect(hit(t, 125, 105, 0)).toBe(true);
    expect(hit(t, 140, 105, 0)).toBe(false);
  });
  it('hitTest picks the topmost', () => {
    const list = [obj({ id: 1, fill: true, pts: [0, 0, 100, 100] }), obj({ id: 2, fill: true, pts: [50, 50, 150, 150] })];
    expect(hitTest(list, 75, 75, 0)).toBe(1);
    expect(hitTest(list, 25, 25, 0)).toBe(0);
    expect(hitTest(list, 200, 200, 0)).toBe(-1);
    expect(hitTest([], 0, 0, 5)).toBe(-1);
  });
  it('move, resize and new shapes', () => {
    expect(moveObj(obj({ pts: [1, 2, 3, 4] }), 10, -1).pts).toEqual([11, 1, 13, 3]);
    expect(resizeObj(obj({ pts: [1, 2, 3, 4] }), 5, 5).pts).toEqual([1, 2, 8, 9]);
    expect(resizeObj(obj({ kind: 'text', size: 5 }), 0, -10).size).toBe(4);
    const pen = obj({ kind: 'pen' });
    expect(resizeObj(pen, 3, 3)).toBe(pen);
    expect(shapeAt('rect', 50, 50, 20)).toEqual([40, 42.5, 60, 57.5]);
    expect(shapeAt('arrow', 50, 50, 20)).toEqual([40, 50, 60, 50]);
    expect(shapeAt('text', 5, 6, 20)).toEqual([5, 6]);
    expect(bbox(obj({ kind: 'line', pts: [0, 0, 10, 0], width: 2 }))).toEqual({ x: -1, y: -1, w: 12, h: 2 });
  });
});

describe('pixel pipeline', () => {
  it('no edits, no steps', () => expect(pixelSteps(blankDoc())).toEqual([]));
  it('runs light, then colour, then the filter, then the vignette', () => {
    const d = doc({ filter: 'sepia', adj: { exposure: 50, brightness: 25, contrast: -100, highlights: 0, shadows: 40, saturation: 10, temperature: 20, tint: -30, vignette: 60 } });
    expect(pixelSteps(d).map((s) => s.op)).toEqual(['exposure', 'brightness', 'contrast', 'tones', 'saturation', 'temperature', 'tint', 'effect', 'vignette']);
    const s = pixelSteps(d);
    expect(s[0]).toEqual({ op: 'exposure', v: 1 });
    expect(s[1]).toEqual({ op: 'brightness', v: 0.1 });
    expect(s[2]).toEqual({ op: 'contrast', v: -0.5 });
    expect(s[3]).toEqual({ op: 'tones', shadows: 0.4, highlights: 0 });
    expect(s[8]).toEqual({ op: 'vignette', v: 0.6 });
  });
  it('clamps junk and skips a zero-strength filter', () => {
    const d = doc({ filter: 'sepia', strength: 0, adj: { ...blankDoc().adj, brightness: Number.NaN, contrast: 500 } });
    expect(pixelSteps(d)).toEqual([{ op: 'contrast', v: 0.5 }]);
  });
  it('applies steps to pixels: +1 stop on mid-grey, then brightness', () => {
    const grey = op.img(2, 1, [128, 128, 128, 255]);
    const out = applySteps(grey, [{ op: 'exposure', v: 1 }]);
    expect(out.data[0]).toBeGreaterThan(170); // linear ×2 ≈ 175
    expect(out.data[0]).toBeLessThan(180);
    expect(out.data[3]).toBe(255);
    expect(applySteps(grey, [{ op: 'brightness', v: 0.1 }]).data[0]).toBe(154); // 128 + 25.5 → 153.5 → 154
    const same = applySteps(grey, []);
    expect(same).not.toBe(grey);
    expect([...same.data]).toEqual([...grey.data]);
    expect(applySteps(grey, [{ op: 'effect', id: 'invert', params: {}, strength: 100 }]).data[0]).toBe(127);
  });
});

describe('undo and redo', () => {
  const a = doc(), b = doc({ rot: 90 }), c = doc({ rot: 180 });
  it('commit, undo, redo', () => {
    let h = commit(commit(history(a), b), c);
    expect(h.past).toEqual([a, b]);
    h = undo(h);
    expect(h.present).toBe(b);
    h = undo(h);
    expect(h.present).toBe(a);
    expect(undo(h)).toBe(h); // nothing left
    h = redo(h);
    expect(h.present).toBe(b);
    h = commit(h, c);
    expect(h.future).toEqual([]); // a new edit drops the redo branch
    expect(redo(h)).toBe(h);
  });
  it('same key merges (one slider drag), a new gesture does not', () => {
    let h = history(a);
    h = commit(h, doc({ adj: { ...a.adj, brightness: 10 } }), 'brightness');
    h = commit(h, doc({ adj: { ...a.adj, brightness: 20 } }), 'brightness');
    expect(h.past.length).toBe(1);
    expect(h.present.adj.brightness).toBe(20);
    h = commit(endGesture(h), doc({ adj: { ...a.adj, brightness: 30 } }), 'brightness');
    expect(h.past.length).toBe(2);
    expect(undo(h).present.adj.brightness).toBe(20);
    expect(undo(undo(h)).present).toBe(a);
    expect(commit(h, h.present)).toBe(h);
  });
  it('keeps at most LIMIT steps', () => {
    let h = history(a);
    for (let i = 1; i <= LIMIT + 20; i++) h = commit(h, doc({ strength: i }));
    expect(h.past.length).toBe(LIMIT);
    expect(h.past[0].strength).toBe(20);
  });
});

describe('export', () => {
  it('format', () => {
    expect(exportFormat('auto', 'jpeg')).toBe('jpeg');
    expect(exportFormat('auto', 'gif')).toBe('png');
    expect(exportFormat('auto', 'svg')).toBe('png');
    expect(exportFormat('webp', 'png')).toBe('webp');
    expect(exportFormat('junk', 'jpeg')).toBe('png');
  });
  it('summary lists the edits in plain words', () => {
    expect(summary(blankDoc(), 96, 64)).toEqual([]);
    const d = doc({
      rot: 90, flipH: true, crop: { x: 0, y: 0, w: 40, h: 30 }, filter: 'sepia', strength: 50,
      adj: { ...blankDoc().adj, brightness: 40, contrast: -20 },
      objects: [obj({}), obj({ id: 2 }), obj({ id: 3, kind: 'text' })],
    });
    expect(summary(d, 96, 64, 'Sepia')).toEqual(['Rotated 90°', 'Flipped horizontally', 'Cropped to 40 × 30', 'Brightness +40', 'Contrast -20', 'Sepia 50 %', '2 rectangles', '1 text']);
    expect(summary(doc({ crop: { x: 0, y: 0, w: 96, h: 64 } }), 96, 64)).toEqual([]); // full-frame crop is no crop
  });
});
