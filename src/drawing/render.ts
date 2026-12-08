import type { Stroke } from "../types";

type RenderOptions = {
  /** Intensità del bagliore attorno ai tratti (0 = nessuno). */
  glow?: number;
  /** Raggio dei tratti composti da un solo punto (default: metà dello spessore). */
  dotRadius?: number;
};

/** Disegna tratti con coordinate normalizzate su un'area di width × height. */
export function renderStrokes(
  ctx: CanvasRenderingContext2D,
  strokes: Stroke[],
  width: number,
  height: number,
  { glow = 0, dotRadius }: RenderOptions = {},
) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const { color, width: lineWidth, points } of strokes) {
    const [first, ...rest] = points;
    if (!first) continue;

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth;
    if (glow) {
      ctx.shadowColor = color;
      ctx.shadowBlur = glow;
    }

    ctx.beginPath();
    if (!rest.length) {
      const radius = dotRadius ?? lineWidth / 2;
      ctx.arc(first[0] * width, first[1] * height, radius, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.moveTo(first[0] * width, first[1] * height);
    for (const [x, y] of rest) ctx.lineTo(x * width, y * height);
    ctx.stroke();
  }
}
