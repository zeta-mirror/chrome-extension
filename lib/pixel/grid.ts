// 작은 픽셀 캔버스: 색 격자에 사각형·타원을 칠하고, 외곽선을 두르고, SVG로 내보낸다.
export type Grid = (string | null)[][];

export function createGrid(width: number, height: number): Grid {
  return Array.from({ length: height }, () => Array<string | null>(width).fill(null));
}

export function px(g: Grid, x: number, y: number, color: string | null): void {
  if (y >= 0 && y < g.length && x >= 0 && x < g[0]!.length) g[y]![x] = color;
}

export function rect(g: Grid, x: number, y: number, w: number, h: number, color: string | null): void {
  for (let j = y; j < y + h; j += 1) for (let i = x; i < x + w; i += 1) px(g, i, j, color);
}

/** 중심(cx, cy)과 반지름으로 타원을 칠한다. clip(x, y)가 false인 칸은 건너뛴다. */
export function ellipse(
  g: Grid, cx: number, cy: number, rx: number, ry: number, color: string,
  clip: (x: number, y: number) => boolean = () => true,
): void {
  for (let y = 0; y < g.length; y += 1)
    for (let x = 0; x < g[0]!.length; x += 1) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1 && clip(x, y)) g[y]![x] = color;
    }
}

/** 칠해진 칸 바로 옆(상하좌우)의 빈 칸에 외곽선을 두른다. */
export function outline(g: Grid, color: string): void {
  const h = g.length;
  const w = g[0]!.length;
  const marks: [number, number][] = [];
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1) {
      if (g[y]![x]) continue;
      const near = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].some(
        ([i, j]) => j! >= 0 && j! < h && i! >= 0 && i! < w && g[j!]![i!] && g[j!]![i!] !== color,
      );
      if (near) marks.push([x, y]);
    }
  for (const [x, y] of marks) g[y]![x] = color;
}

/** 같은 색이 가로로 이어진 칸을 하나의 rect로 합쳐 SVG를 만든다. */
export function gridSvg(g: Grid, label = ''): string {
  const h = g.length;
  const w = g[0]!.length;
  const parts: string[] = [];
  for (let y = 0; y < h; y += 1) {
    let x = 0;
    while (x < w) {
      const c = g[y]![x];
      let run = 1;
      while (x + run < w && g[y]![x + run] === c) run += 1;
      if (c) parts.push(`<rect x="${x}" y="${y}" width="${run}" height="1" fill="${c}"/>`);
      x += run;
    }
  }
  const aria = label ? ` role="img" aria-label="${escapeXml(label)}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges"${aria}>${parts.join('')}</svg>`;
}

export const svgDataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

export const escapeXml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!);

export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
