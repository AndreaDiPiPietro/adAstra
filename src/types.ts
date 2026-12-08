/** Punto normalizzato nell'intervallo [0, 1] rispetto alla superficie di disegno. */
export type Point = [x: number, y: number];

export type Stroke = {
  color: string;
  width: number;
  points: Point[];
};

export type ContributionKind = "drawing" | "message";
