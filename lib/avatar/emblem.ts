// ZBTI 픽셀 아바타. 직접 그린 원본 픽셀 아트이며 외부 전송이 없다. 같은 입력이면 같은 그림.
// 규칙: 관심×태도 → 배경·머리·옷 색, 전개 → 머리 모양(L: 뻗친 머리/넘긴 머리, F: 단발/긴 머리),
//      태도 → 눈매·입(S: 순한 눈·미소, K: 나른한 눈·한쪽 올린 눈썹·비스듬한 웃음),
//      관심 → E 볼터치 / P 안경, 표현 → R 반짝임 / T 말풍선. 이름·성격 → 피부톤, 머리 변형, 옷 무늬.
import type { AvatarProfile } from '@/lib/contract/model';
import { createGrid, ellipse, gridSvg, hash, outline, px, rect, svgDataUrl, type Grid } from '@/lib/pixel/grid';

interface Look {
  drive: string; focus: string; expression: string; attitude: string;
  bg: [string, string]; hair: [string, string, string]; shirt: [string, string, string];
  skin: [string, string]; eye: string; variant: number; stripe: boolean;
}

const PALETTE: Record<string, { bg: [string, string]; hair: [string, string, string]; shirt: [string, string, string]; eye: string }> = {
  ES: { bg: ['#fcd5e5', '#f9b9cf'], hair: ['#8a4b2d', '#a9653d', '#6b3820'], shirt: ['#f472b6', '#f9a8d4', '#db2777'], eye: '#5b3a29' },
  EK: { bg: ['#4c1d95', '#6d28d9'], hair: ['#1f1530', '#3b2a5c', '#120c1f'], shirt: ['#be185d', '#ec4899', '#831843'], eye: '#7c2d5b' },
  PS: { bg: ['#bfe9e3', '#9dd8ec'], hair: ['#c58b4c', '#e0ad6a', '#9a6634'], shirt: ['#0ea5e9', '#7dd3fc', '#0369a1'], eye: '#2f5d50' },
  PK: { bg: ['#312e81', '#4338ca'], hair: ['#20242f', '#3a4152', '#12151c'], shirt: ['#1e3a8a', '#3b5bdb', '#172554'], eye: '#3a2f6b' },
};
const SKINS: [string, string][] = [['#ffe1cc', '#f3bfa1'], ['#f9d3b4', '#e9b08c'], ['#eebd94', '#d69c70'], ['#d9a07a', '#bb7f5a']];
const LINE = '#3a2433';

export function avatarLook(code: string, profile: Pick<AvatarProfile, 'name' | 'personality'>): Look {
  const [drive = 'F', focus = 'E', expression = 'T', attitude = 'S'] = code.toUpperCase().split('');
  const p = PALETTE[`${focus}${attitude}`] ?? PALETTE.ES!;
  const seed = hash(`${profile.name}|${profile.personality.join(',')}`);
  return { drive, focus, expression, attitude, ...p, skin: SKINS[seed % SKINS.length]!, variant: (seed >> 3) % 2, stripe: (seed >> 5) % 2 === 0 };
}

function backHair(g: Grid, l: Look): void {
  const [, , dark] = l.hair;
  if (l.drive === 'L') ellipse(g, 16, 14, 9.2, 9, dark, (_x, y) => y <= 17);
  else {
    ellipse(g, 16, 15, 9.6, 10, dark, (_x, y) => y <= 23);
    if (l.variant === 1) { rect(g, 6, 15, 4, 14, dark); rect(g, 22, 15, 4, 14, dark); }
  }
}

function frontHair(g: Grid, l: Look): void {
  const [base, light] = l.hair;
  if (l.drive === 'L') {
    ellipse(g, 16, 13, 8.6, 7, base, (_x, y) => y <= 11);
    if (l.variant === 0) {
      // 뻗친 머리: 위로 솟은 삐침 + 들쭉날쭉한 앞머리
      for (const [sx, top] of [[9, 4], [12, 2], [16, 1], [20, 2], [23, 5]] as const)
        for (let d = 0; d < 4; d += 1) rect(g, sx - Math.floor(d / 2), top + d, 1 + Math.floor(d / 2) * 2, 1, base);
      for (const [fx, len] of [[8, 3], [9, 2], [11, 1], [13, 2], [18, 1], [19, 2], [21, 1], [22, 3], [23, 3]] as const)
        rect(g, fx, 12, 1, len, base);
    } else {
      // 넘긴 머리: 한쪽으로 쓸어 넘긴 앞머리
      for (let y = 12; y <= 14; y += 1) rect(g, 8, y, 15 - (y - 12) * 5, 1, base);
      rect(g, 22, 12, 2, 4, base);
      rect(g, 9, 5, 9, 2, base);
    }
  } else if (l.variant === 0) {
    // 단발: 일자 앞머리 + 얼굴을 감싸는 옆머리
    ellipse(g, 16, 13, 8.8, 7.5, base, (_x, y) => y <= 12);
    rect(g, 8, 13, 16, 1, base);
    px(g, 12, 13, null); px(g, 19, 13, null);
    rect(g, 7, 12, 2, 11, base); rect(g, 23, 12, 2, 11, base);
  } else {
    // 긴 머리: 가르마 + 커튼 앞머리
    ellipse(g, 16, 13, 8.8, 7.5, base, (_x, y) => y <= 10);
    for (let y = 11; y <= 13; y += 1) { rect(g, 8, y, 6 - (y - 11) * 2, 1, base); rect(g, 18 + (y - 11) * 2, y, 6 - (y - 11) * 2, 1, base); }
    rect(g, 7, 11, 2, 14, base); rect(g, 23, 11, 2, 14, base);
  }
  // 윤기
  rect(g, 11, 7, 3, 1, light); px(g, 10, 8, light); rect(g, 18, 8, 2, 1, light);
}

export function emblemGrid(code: string, profile: Pick<AvatarProfile, 'name' | 'personality'>): Grid {
  const l = avatarLook(code, profile);
  const g = createGrid(32, 32);
  const [skin, skinShade] = l.skin;
  const [shirt, shirtLight, shirtDark] = l.shirt;

  // 몸과 머리 실루엣
  ellipse(g, 16, 34, 13, 8.5, shirt);
  rect(g, 13, 22, 6, 5, skinShade);
  backHair(g, l);
  ellipse(g, 16, 16, 7.6, 8.4, skin);
  rect(g, 7, 15, 1, 3, skin); rect(g, 24, 15, 1, 3, skin);
  frontHair(g, l);
  outline(g, LINE);

  // 음영
  for (let y = 9; y <= 23; y += 1) for (let x = 20; x <= 23; x += 1)
    if (g[y]![x] === skin && g[y]![x + 1] !== skin) g[y]![x] = skinShade;
  for (let y = 26; y < 32; y += 1) for (let x = 0; x < 32; x += 1) {
    if (g[y]![x] === shirt && x >= 22) g[y]![x] = shirtDark;
  }
  // 옷깃과 무늬
  rect(g, 14, 26, 4, 1, skinShade); rect(g, 15, 27, 2, 1, skinShade);
  rect(g, 11, 26, 3, 1, shirtLight); rect(g, 18, 26, 3, 1, shirtLight);
  if (l.stripe) for (let x = 4; x < 28; x += 1) if (g[29]![x] === shirt) g[29]![x] = shirtLight;

  // 눈썹·눈
  const brow = l.hair[2];
  if (l.attitude === 'S') {
    rect(g, 10, 14, 3, 1, brow); rect(g, 19, 14, 3, 1, brow);
    for (const ex of [11, 19]) {
      rect(g, ex, 16, 2, 1, '#2b2340');
      px(g, ex, 17, '#ffffff'); px(g, ex + 1, 17, l.eye);
      rect(g, ex, 18, 2, 1, l.eye);
    }
    px(g, 10, 16, '#2b2340'); px(g, 21, 16, '#2b2340');
  } else {
    rect(g, 10, 14, 3, 1, brow); px(g, 19, 14, brow); rect(g, 20, 13, 2, 1, brow);
    for (const ex of [11, 19]) {
      rect(g, ex, 17, 2, 1, '#2b2340');
      px(g, ex, 18, l.eye); px(g, ex + 1, 18, '#ffffff');
    }
    px(g, 10, 17, '#2b2340'); px(g, 21, 17, '#2b2340');
  }
  // 코·입
  px(g, 16, 19, skinShade);
  if (l.attitude === 'S') { px(g, 14, 21, '#9b3b3b'); rect(g, 15, 22, 2, 1, '#9b3b3b'); px(g, 17, 21, '#9b3b3b'); }
  else { rect(g, 14, 22, 3, 1, '#9b3b3b'); px(g, 17, 21, '#9b3b3b'); }
  // 관심: 볼터치 / 안경
  if (l.focus === 'E') { rect(g, 9, 19, 2, 1, '#f29bb0'); rect(g, 21, 19, 2, 1, '#f29bb0'); }
  else {
    for (const gx of [9, 17]) { rect(g, gx, 15, 6, 1, '#2b2340'); rect(g, gx, 19, 6, 1, '#2b2340'); rect(g, gx, 15, 1, 5, '#2b2340'); rect(g, gx + 5, 15, 1, 5, '#2b2340'); }
    rect(g, 15, 16, 2, 1, '#2b2340');
  }

  // 배경
  for (let y = 0; y < 32; y += 1) for (let x = 0; x < 32; x += 1)
    if (!g[y]![x]) g[y]![x] = y < 15 || (y === 15 && x % 2 === 0) ? l.bg[0] : l.bg[1];
  // 표현: 반짝임 / 말풍선
  if (l.expression === 'R') {
    for (const [sx, sy] of [[4, 5], [27, 9], [5, 24]] as const) {
      if (g[sy]![sx] !== l.bg[0] && g[sy]![sx] !== l.bg[1]) continue;
      px(g, sx, sy, '#ffffff'); px(g, sx - 1, sy, '#fff6c2'); px(g, sx + 1, sy, '#fff6c2'); px(g, sx, sy - 1, '#fff6c2'); px(g, sx, sy + 1, '#fff6c2');
    }
  } else {
    rect(g, 25, 1, 6, 5, '#ffffff'); px(g, 26, 6, '#ffffff');
    px(g, 26, 3, shirt); px(g, 28, 3, shirt); px(g, 30, 3, shirt);
  }
  return g;
}

export function emblemSvg(code: string, profile: Pick<AvatarProfile, 'name' | 'personality'>): string {
  return gridSvg(emblemGrid(code, profile), `${profile.name} 아바타`);
}

export function emblemDataUrl(code: string, profile: Pick<AvatarProfile, 'name' | 'personality'>): string {
  return svgDataUrl(emblemSvg(code, profile));
}

/** My House용 전신 캐릭터 (16×24) */
export function spriteSvg(code: string, profile: Pick<AvatarProfile, 'name' | 'personality'>): string {
  const l = avatarLook(code, profile);
  const g = createGrid(16, 24);
  const [skin, skinShade] = l.skin;
  const [hair, hairLight, hairDark] = l.hair;
  const [shirt, shirtLight, shirtDark] = l.shirt;
  // 몸
  rect(g, 5, 12, 6, 6, shirt); rect(g, 4, 12, 1, 5, shirtDark); rect(g, 11, 12, 1, 5, shirtDark);
  px(g, 4, 17, skin); px(g, 11, 17, skin);
  rect(g, 5, 18, 6, 1, '#3b4a6b'); rect(g, 5, 19, 2, 3, '#3b4a6b'); rect(g, 9, 19, 2, 3, '#3b4a6b');
  rect(g, 4, 22, 3, 1, '#2a1f1a'); rect(g, 9, 22, 3, 1, '#2a1f1a');
  // 머리
  if (l.drive === 'L') ellipse(g, 8, 6, 5, 5, hairDark, (_x, y) => y <= 8);
  else { ellipse(g, 8, 6.5, 5.2, 5.5, hairDark, (_x, y) => y <= 11); if (l.variant === 1) { rect(g, 2, 7, 2, 8, hairDark); rect(g, 12, 7, 2, 8, hairDark); } }
  ellipse(g, 8, 7.5, 4.2, 4.4, skin);
  ellipse(g, 8, 5.5, 4.6, 4, hair, (_x, y) => y <= 5);
  if (l.drive === 'L') { px(g, 5, 1, hair); px(g, 8, 0, hair); px(g, 11, 1, hair); rect(g, 4, 6, 2, 1, hair); rect(g, 10, 6, 2, 1, hair); }
  else { rect(g, 4, 6, 8, 1, hair); rect(g, 3, 6, 1, 5, hair); rect(g, 12, 6, 1, 5, hair); }
  px(g, 6, 3, hairLight);
  outline(g, LINE);
  rect(g, 5, 13, 6, 1, shirtLight);
  // 얼굴
  if (l.attitude === 'S') { rect(g, 6, 8, 1, 2, '#2b2340'); rect(g, 9, 8, 1, 2, '#2b2340'); px(g, 7, 10, '#9b3b3b'); px(g, 8, 10, '#9b3b3b'); }
  else { px(g, 6, 9, '#2b2340'); px(g, 9, 9, '#2b2340'); px(g, 9, 8, hairDark); px(g, 8, 10, '#9b3b3b'); }
  if (l.focus === 'E') { px(g, 5, 10, '#f29bb0'); px(g, 10, 10, '#f29bb0'); }
  else { rect(g, 5, 8, 3, 1, '#2b2340'); rect(g, 8, 8, 3, 1, '#2b2340'); }
  px(g, 11, 8, skinShade);
  return gridSvg(g, `${profile.name} 캐릭터`);
}

export const spriteDataUrl = (code: string, profile: Pick<AvatarProfile, 'name' | 'personality'>) => svgDataUrl(spriteSvg(code, profile));
