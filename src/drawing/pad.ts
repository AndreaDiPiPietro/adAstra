import { BRUSH, LIMITS } from "../config";
import type { Point, Stroke } from "../types";
import { renderStrokes } from "./render";

export type DrawingPad = {
  setColor(color: string): void;
  clear(): void;
  isEmpty(): boolean;
  getStrokes(): Stroke[];
  destroy(): void;
};

/** Superficie di disegno touch/mouse che registra tratti normalizzati. */
export function createDrawingPad(canvas: HTMLCanvasElement, initialColor: string): DrawingPad {
  const ctx = canvas.getContext("2d")!;
  let strokes: Stroke[] = [];
  let activeStroke: Stroke | null = null;
  let pointCount = 0;
  let color = initialColor;

  const redraw = () => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    renderStrokes(ctx, strokes, rect.width, rect.height);
  };

  const toPoint = (e: PointerEvent): Point => {
    const r = canvas.getBoundingClientRect();
    const clamp = (v: number) => Math.max(0, Math.min(1, v));
    return [clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height)];
  };

  const canAddPoint = () => pointCount < LIMITS.drawingPoints;

  canvas.addEventListener("pointerdown", (e) => {
    if (!canAddPoint()) return;
    e.preventDefault();
    activeStroke = { color, width: BRUSH.width, points: [toPoint(e)] };
    strokes.push(activeStroke);
    pointCount++;
    canvas.setPointerCapture(e.pointerId);
    redraw();
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!activeStroke || !canAddPoint()) return;
    e.preventDefault();
    activeStroke.points.push(toPoint(e));
    pointCount++;
    redraw();
  });

  const endStroke = () => (activeStroke = null);
  canvas.addEventListener("pointerup", endStroke);
  canvas.addEventListener("pointercancel", endStroke);

  const resizeObserver = new ResizeObserver(redraw);
  resizeObserver.observe(canvas);
  redraw();

  return {
    setColor: (next) => (color = next),
    clear() {
      strokes = [];
      activeStroke = null;
      pointCount = 0;
      redraw();
    },
    isEmpty: () => strokes.length === 0,
    getStrokes: () => strokes,
    destroy: () => resizeObserver.disconnect(),
  };
}
