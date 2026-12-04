import { describe, it, expect } from 'vitest';
import {
  MODES, arrowHead, commit, deletePage, dispSize, duplicatePage, endGesture, fieldDefaults, fieldEdits, fit, fromDrag, hit, hitTest,
  history, insertBlank, isIdentity, linesOf, movePage, moveBy, onHandle, pathOf, penFromPoints, penPoints, placeAt, redo, resizeBy,
  resizeTo, rotatePage, screenDelta, screenToView, startDoc, summary, toPercent, toPlan, trimBox, undo, userMatrix, viewToUser,
  whiteToAlpha, type Doc, type FieldInfo, type Measure, type Obj,
} from './logic';

const A4 = { width: 595, height: 842 };
const obj = (o: Partial<Obj>): Obj => ({ id: 1, page: 1, kind: 'rect', x: 10, y: 20, w: 100, h: 50, color: '#000000', width: 2, ...o });
const counter = (start = 100) => { let n = start; return () => n++; };
// Fake font: every character is half the font size wide.
const measure: Measure = (s, size) => s.length * size * 0.5;

describe('screenToView', () => {
  it('maps the unturned page by proportion', () => {
    expect(screenToView(0, 0, 300, 400, A4, 0)).toEqual({ x: 0, y: 0 });
    expect(screenToView(150, 200, 300, 400, A4, 0)).toEqual({ x: 297.5, y: 421 });
  });
  it('undoes a quarter turn clockwise: the screen top-left is the page bottom-left', () => {
    // Displayed 842 wide, 595 tall.
    expect(screenToView(0, 0, 842, 595, A4, 90)).toEqual({ x: 0, y: 842 });
    expect(screenToView(842, 0, 842, 595, A4, 90)).toEqual({ x: 0, y: 0 });
    expect(screenToView(842, 595, 842, 595, A4, 90)).toEqual({ x: 595, y: 0 });
  });
  it('handles 180 and 270 (and -90)', () => {
    expect(screenToView(0, 0, 595, 842, A4, 180)).toEqual({ x: 595, y: 842 });
    expect(screenToView(0, 0, 842, 595, A4, 270)).toEqual({ x: 595, y: 0 });
    expect(screenToView(0, 0, 842, 595, A4, -90)).toEqual({ x: 595, y: 0 });
  });
  it('a zero-size box does not give NaN', () => {
    expect(screenToView(5, 5, 0, 0, A4, 0)).toEqual({ x: 0, y: 0 });
  });
});

describe('screenDelta', () => {
  it('turns arrow-key moves with the page', () => {
    expect(screenDelta(1, 0, 0)).toEqual({ x: 1, y: 0 });
    expect(screenDelta(1, 0, 90)).toEqual({ x: 0, y: -1 }); // right on screen = up the unturned page
    expect(screenDelta(0, 1, 90)).toEqual({ x: 1, y: 0 });
    expect(screenDelta(1, 2, 180)).toEqual({ x: -1, y: -2 });
    expect(screenDelta(1, 0, 270)).toEqual({ x: 0, y: 1 });
  });
});

describe('userMatrix / viewToUser', () => {
  const crop = { x: 0, y: 0, width: 612, height: 792 };
  it('unrotated: y flips', () => {
    expect(userMatrix(crop, 0)).toEqual([1, 0, 0, 1, 0, 0]);
    expect(viewToUser(0, 0, crop, 0)).toEqual({ x: 0, y: 792 });
    expect(viewToUser(612, 792, crop, 0)).toEqual({ x: 612, y: 0 });
  });
  it('/Rotate 90: the displayed top-left is user (0, 0), the displayed top-right is user (0, height)', () => {
    // Displayed 792 wide, 612 tall.
    expect(viewToUser(0, 0, crop, 90)).toEqual({ x: 0, y: 0 });
    expect(viewToUser(792, 0, crop, 90)).toEqual({ x: 0, y: 792 });
    expect(viewToUser(0, 612, crop, 90)).toEqual({ x: 612, y: 0 });
  });
  it('/Rotate 180 and 270', () => {
    expect(viewToUser(0, 0, crop, 180)).toEqual({ x: 612, y: 0 });
    expect(viewToUser(0, 0, crop, 270)).toEqual({ x: 612, y: 792 });
    expect(viewToUser(792, 612, crop, 270)).toEqual({ x: 0, y: 0 });
  });
  it('honours a crop box that does not start at 0', () => {
    const c = { x: 50, y: 30, width: 500, height: 700 };
    expect(viewToUser(0, 0, c, 0)).toEqual({ x: 50, y: 730 });
    expect(viewToUser(0, 0, c, 90)).toEqual({ x: 50, y: 30 });
  });
  it('dispSize swaps for quarter turns', () => {
    expect(dispSize(A4, 90)).toEqual({ width: 842, height: 595 });
    expect(dispSize(A4, 180)).toBe(A4);
  });
  it('toPercent', () => {
    expect(toPercent({ x: 0, y: 421, w: 297.5, h: 84.2 }, A4)).toEqual({ left: '0%', top: '50%', width: '50%', height: '10%' });
  });
});

describe('creating objects', () => {
  it('fromDrag normalises boxes but keeps line direction', () => {
    expect(fromDrag('rect', 100, 100, 40, 60)).toEqual({ x: 40, y: 60, w: 60, h: 40 });
    expect(fromDrag('arrow', 100, 100, 40, 60)).toEqual({ x: 100, y: 100, w: -60, h: -40 });
    expect(fromDrag('highlight', 0, 0, 50, 1)).toEqual({ x: 0, y: 0, w: 50, h: 4 }); // at least MIN tall
    expect(fromDrag('rect', 10, 10, 11, 12)).toBeNull(); // a click
  });
  it('placeAt centres a default box', () => {
    expect(placeAt('rect', 100, 100)).toEqual({ x: 40, y: 70, w: 120, h: 60 });
    expect(placeAt('line', 100, 100)).toEqual({ x: 50, y: 100, w: 100, h: 0 });
    expect(placeAt('signature', 100, 100, 0.25)).toEqual({ x: 20, y: 80, w: 160, h: 40 });
    expect(placeAt('image', 0, 0, NaN).h).toBe(160);
  });
  it('freehand points are stored relative to their box', () => {
    const p = penFromPoints([10, 10, 30, 20, 50, 10]);
    expect(p).toEqual({ x: 10, y: 10, w: 40, h: 10, pts: [0, 0, 0.5, 1, 1, 0] });
    expect(penPoints(p)).toEqual([10, 10, 30, 20, 50, 10]);
    expect(penPoints({ ...p, x: 0, w: 80 })).toEqual([0, 10, 40, 20, 80, 10]); // moved and stretched
    expect(penFromPoints([5, 5])).toEqual({ x: 5, y: 5, w: 0, h: 0, pts: [0.5, 0.5] }); // a dot, no NaN
  });
});

describe('hit-testing', () => {
  const objs = [obj({ id: 1 }), obj({ id: 2, x: 50, y: 40, w: 100, h: 100 }), obj({ id: 3, page: 2 })];
  it('topmost object on the page wins', () => {
    expect(hitTest(objs, 1, 60, 50, 2)).toBe(2);
    expect(hitTest(objs, 1, 15, 25, 2)).toBe(1);
    expect(hitTest(objs, 1, 400, 400, 2)).toBe(-1);
    expect(hitTest(objs, 2, 15, 25, 2)).toBe(3);
  });
  it('tolerance extends boxes', () => {
    expect(hit(obj({}), 8, 20, 3)).toBe(true);
    expect(hit(obj({}), 5, 20, 3)).toBe(false);
  });
  it('lines only count near the line', () => {
    const l = obj({ kind: 'line', x: 0, y: 0, w: 100, h: 100, width: 2 });
    expect(hit(l, 50, 50, 2)).toBe(true);
    expect(hit(l, 50, 60, 2)).toBe(false);
  });
  it('freehand counts near the stroke', () => {
    const p = obj({ kind: 'pen', ...penFromPoints([0, 0, 100, 0]), width: 2 });
    expect(hit(p, 50, 2, 2)).toBe(true);
    expect(hit(p, 50, 10, 2)).toBe(false);
  });
  it('handle is the box corner or the line end', () => {
    expect(onHandle(obj({}), 110, 70, 3)).toBe(true);
    expect(onHandle(obj({ kind: 'line', x: 0, y: 0, w: -20, h: 5 }), -20, 5, 1)).toBe(true);
  });
});

describe('move and resize', () => {
  it('moveBy', () => expect(moveBy(obj({}), 5, -5)).toMatchObject({ x: 15, y: 15, w: 100, h: 50 }));
  it('boxes stay at least MIN', () => expect(resizeTo(obj({}), 0, 0)).toMatchObject({ w: 4, h: 4 }));
  it('images keep their aspect ratio', () => expect(resizeTo(obj({ kind: 'signature', w: 100, h: 25 }), 210, 0)).toMatchObject({ w: 200, h: 50 }));
  it('lines move their end freely', () => expect(resizeTo(obj({ kind: 'arrow', x: 0, y: 0 }), -10, 30)).toMatchObject({ w: -10, h: 30 }));
  it('text scales its font with the height', () => {
    const t = obj({ kind: 'text', size: 10, h: 12 });
    expect(resizeTo(t, 0, t.y + 24).size).toBe(20);
    expect(resizeBy(t, 0, 1).size).toBe(11); // one key press = one point
    expect(resizeTo(t, 0, -1000).size).toBeGreaterThanOrEqual(3);
  });
});

describe('text layout', () => {
  it('fit measures text boxes', () => {
    const t = fit(obj({ kind: 'text', text: 'Hello\nab', size: 10 }), measure);
    expect(t.w).toBe(25);
    expect(t.h).toBeCloseTo(24);
  });
  it('notes wrap inside the box and grow to fit', () => {
    const n = obj({ kind: 'note', text: 'aaaa bbbb cccc', size: 10, w: 2 * 6 + 40, h: 10 });
    expect(linesOf(n, measure)).toEqual(['aaaa', 'bbbb', 'cccc']);
    expect(fit(n, measure).h).toBeCloseTo(3 * 12 + 12);
  });
  it('empty text keeps a box', () => {
    const t = fit(obj({ kind: 'text', text: '', size: 10 }), measure);
    expect(t.w).toBe(4);
    expect(t.h).toBe(12);
  });
});

describe('paths', () => {
  it('pathOf', () => {
    expect(pathOf([0, 0, 10, 5])).toBe('M 0 0 L 10 5');
    expect(pathOf([1, 2])).toBe('M 1 2 L 1.01 2');
    expect(pathOf([])).toBe('');
  });
  it('arrow head points back along the line', () => {
    const [x, y, x1, y1, x2, y2] = arrowHead(0, 0, 100, 0, 2);
    expect([x, y]).toEqual([100, 0]);
    expect(x1).toBeLessThan(100);
    expect(y1).toBeCloseTo(-y2);
    expect(x2).toBeCloseTo(x1);
  });
});

describe('pages', () => {
  const start = () => startDoc([A4, A4, { width: 842, height: 595 }], counter(1));
  it('startDoc numbers source pages', () => {
    const d = start();
    expect(d.pages.map((p) => [p.id, p.src])).toEqual([[1, 1], [2, 2], [3, 3]]);
    expect(isIdentity(d.pages, 3)).toBe(true);
  });
  it('rotate, move, delete', () => {
    let d = rotatePage(start(), 2, -90);
    expect(d.pages[1].rotate).toBe(270);
    d = movePage(d, 1, 1);
    expect(d.pages.map((p) => p.src)).toEqual([2, 1, 3]);
    expect(movePage(d, 2, -1)).toBe(d); // already first
    expect(isIdentity(d.pages, 3)).toBe(false);
    d = { ...d, objs: [obj({ page: 3 })] };
    d = deletePage(d, 3);
    expect(d.pages).toHaveLength(2);
    expect(d.objs).toEqual([]);
  });
  it('keeps the last page', () => {
    const one = startDoc([A4], counter(1));
    expect(deletePage(one, 1)).toBe(one);
  });
  it('duplicate copies the page and its objects with new ids', () => {
    const d0: Doc = { ...start(), objs: [obj({ id: 50, page: 2 })] };
    const d = duplicatePage(d0, 2, counter(10));
    expect(d.pages.map((p) => p.src)).toEqual([1, 2, 2, 3]);
    expect(d.pages[2].id).toBe(10);
    expect(d.objs.map((o) => [o.id, o.page])).toEqual([[50, 2], [11, 10]]);
  });
  it('blank pages take the displayed size of the page before', () => {
    const d = insertBlank(rotatePage(start(), 1, 90), 1, counter(9));
    expect(d.pages[1]).toEqual({ id: 9, src: null, rotate: 0, size: { width: 842, height: 595 } });
  });
  it('toPlan feeds B13 buildFromPlan', () => {
    const d = insertBlank(rotatePage(start(), 2, 90), 3, counter(9));
    expect(toPlan(d.pages)).toEqual([
      { page: 0, rotate: 0 }, { page: 1, rotate: 90 }, { page: 2, rotate: 0 }, { page: null, rotate: 0, size: [842, 595] },
    ]);
  });
  it('summary counts objects on pages that still exist', () => {
    const d: Doc = { ...start(), objs: [obj({ page: 1 }), obj({ id: 2, page: 1 }), obj({ id: 3, page: 3 }), obj({ id: 4, page: 99 })] };
    expect(summary(d, 'edit')).toBe('3 edits on 2 pages');
    expect(summary({ ...d, objs: [obj({})] }, 'annotation')).toBe('1 annotation on 1 page');
    expect(summary({ ...d, objs: [] }, 'edit')).toBe('No edits');
  });
});

describe('history', () => {
  it('undo and redo', () => {
    let h = history(0);
    h = commit(h, 1);
    h = commit(h, 2);
    h = undo(h);
    expect(h.present).toBe(1);
    h = redo(h);
    expect(h.present).toBe(2);
    expect(redo(h)).toBe(h);
    expect(undo(history(0)).present).toBe(0);
  });
  it('a gesture is one step; a new edit clears redo', () => {
    let h = history('a');
    h = commit(h, 'b', 'drag');
    h = commit(h, 'c', 'drag');
    h = endGesture(h);
    h = commit(h, 'd', 'drag');
    expect(h.past).toEqual(['a', 'c']);
    h = undo(h);
    h = commit(h, 'e');
    expect(h.future).toEqual([]);
  });
  it('is capped', () => {
    let h = history(0);
    for (let i = 1; i <= 150; i++) h = commit(h, i);
    expect(h.past).toHaveLength(100);
    expect(h.past[0]).toBe(50);
  });
});

describe('signature trimming', () => {
  const img = (w: number, h: number, ink: [number, number][]) => {
    const d = new Uint8ClampedArray(w * h * 4);
    for (const [x, y] of ink) d[(y * w + x) * 4 + 3] = 255;
    return d;
  };
  it('finds the ink box, padded and clamped', () => {
    expect(trimBox(img(10, 10, [[3, 4], [6, 5]]), 10, 10)).toEqual({ x: 1, y: 2, w: 8, h: 6 });
    expect(trimBox(img(10, 10, [[0, 0]]), 10, 10, 16, 2)).toEqual({ x: 0, y: 0, w: 3, h: 3 });
    expect(trimBox(img(10, 10, [[9, 9]]), 10, 10, 16, 0)).toEqual({ x: 9, y: 9, w: 1, h: 1 });
  });
  it('empty or faint means nothing', () => {
    expect(trimBox(img(4, 4, []), 4, 4)).toBeNull();
    const faint = new Uint8ClampedArray(16 * 4).fill(10);
    expect(trimBox(faint, 4, 4)).toBeNull();
  });
  it('whiteToAlpha fades white, keeps ink', () => {
    const d = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255, 230, 230, 230, 255]);
    whiteToAlpha(d, 200);
    expect([d[3], d[7]]).toEqual([0, 255]);
    expect(d[11]).toBe(Math.round(255 * (25 / 55)));
  });
});

describe('form fields', () => {
  const fields: FieldInfo[] = [
    { name: 'name', kind: 'text', value: 'Old', options: [], readOnly: false, multiline: false, maxLength: 5 },
    { name: 'notes', kind: 'text', value: '', options: [], readOnly: false, multiline: true },
    { name: 'agree', kind: 'check', value: false, options: [], readOnly: false, multiline: false },
    { name: 'size', kind: 'choice', value: 'M', options: ['S', 'M', 'L'], readOnly: false, multiline: false },
    { name: 'pay', kind: 'radio', value: '', options: ['card', 'cash'], readOnly: false, multiline: false },
    { name: 'id', kind: 'text', value: 'X1', options: [], readOnly: true, multiline: false },
  ];
  it('defaults mirror the file', () => {
    expect(fieldDefaults(fields)).toEqual({ name: 'Old', notes: '', agree: false, size: 'M', pay: '', id: 'X1' });
  });
  it('unchanged values give no edits', () => expect(fieldEdits(fields, fieldDefaults(fields))).toEqual([]));
  it('maps changed values and enforces the field rules', () => {
    const edits = fieldEdits(fields, { name: 'Ada Lovelace', notes: 'a\nb', agree: true, size: 'XL', pay: 'cash', id: 'hack' });
    expect(edits).toEqual([
      { name: 'name', kind: 'text', value: 'Ada L' },  // cut to maxLength 5
      { name: 'notes', kind: 'text', value: 'a\nb' },  // multiline keeps breaks
      { name: 'agree', kind: 'check', value: true },
      { name: 'pay', kind: 'radio', value: 'cash' },
      // size 'XL' is not an option; id is read-only
    ]);
  });
  it('single-line text loses line breaks; a list can be cleared', () => {
    const edits = fieldEdits(fields, { name: 'a\nb', size: '' });
    expect(edits).toEqual([{ name: 'name', kind: 'text', value: 'a b' }, { name: 'size', kind: 'choice', value: '' }]);
  });
});

describe('modes', () => {
  it('each mode starts on one of its tools', () => {
    for (const m of Object.values(MODES)) expect(m.tools).toContain(m.first);
  });
  it('studio has every tool once', () => {
    expect(new Set(MODES.studio.tools).size).toBe(MODES.studio.tools.length);
    expect(MODES.studio.tools).toHaveLength(13);
  });
});
