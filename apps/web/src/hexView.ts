/** Pixel placement for odd-r offset layouts (pointy-top hexes). */

const R = 24;

export function hexCenter(col: number, row: number): { x: number; y: number } {
  const x = R * Math.sqrt(3) * (col + 0.5 * (row & 1));
  const y = R * 1.5 * row;
  return { x, y };
}

export function hexPolygonPoints(col: number, row: number): string {
  const { x: cx, y: cy } = hexCenter(col, row);
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (-90 + 60 * i);
    const x = cx + R * Math.cos(a);
    const y = cy + R * Math.sin(a);
    pts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return pts.join(" ");
}

export function mapSizePx(cols: number, rows: number): { w: number; h: number } {
  const last = hexCenter(cols - 1, rows - 1);
  const pad = R * 2;
  return { w: last.x + pad * 2, h: last.y + pad * 2 };
}
