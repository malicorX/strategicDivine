/** Odd-r offset coordinates (col, row) for a rectangular map. */

export type OffsetCoord = { readonly col: number; readonly row: number };

export function oddrToAxial(col: number, row: number): { q: number; r: number } {
  const q = col - (row - (row & 1)) / 2;
  const r = row;
  return { q, r };
}

export function axialToOddr(q: number, r: number): OffsetCoord {
  const col = q + (r - (r & 1)) / 2;
  const row = r;
  return { col, row };
}

export function hexDistance(a: OffsetCoord, b: OffsetCoord): number {
  const A = oddrToAxial(a.col, a.row);
  const B = oddrToAxial(b.col, b.row);
  return (
    (Math.abs(A.q - B.q) + Math.abs(A.r - B.r) + Math.abs(A.q + A.r - B.q - B.r)) / 2
  );
}

const AXIAL_DIRS: ReadonlyArray<{ dq: number; dr: number }> = [
  { dq: 1, dr: 0 },
  { dq: 1, dr: -1 },
  { dq: 0, dr: -1 },
  { dq: -1, dr: 0 },
  { dq: -1, dr: 1 },
  { dq: 0, dr: 1 },
];

export function neighborsOddR(c: OffsetCoord): OffsetCoord[] {
  const { q, r } = oddrToAxial(c.col, c.row);
  const out: OffsetCoord[] = [];
  for (const { dq, dr } of AXIAL_DIRS) {
    const nc = axialToOddr(q + dq, r + dr);
    out.push(nc);
  }
  return out;
}

export function inBounds(c: OffsetCoord, cols: number, rows: number): boolean {
  return c.col >= 0 && c.col < cols && c.row >= 0 && c.row < rows;
}
