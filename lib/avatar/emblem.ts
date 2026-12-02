// ZBTI 그림 아바타: ZBTI 코드와 아바타 프로필로 SVG를 만든다. 외부 전송 없음, 같은 입력이면 같은 그림.
// 규칙: 관심(E/P)×태도(S/K) → 색, 전개(L/F) → 거울 틀 모양, 표현(R/T) → 장식(반짝임/말풍선), 이름·성격 → 무늬 배치.
import type { AvatarProfile } from '@/lib/contract/model';

const PALETTE: Record<string, [string, string]> = {
  ES: ['#f472b6', '#fdba74'],
  EK: ['#db2777', '#7c3aed'],
  PS: ['#14b8a6', '#38bdf8'],
  PK: ['#4f46e5', '#f59e0b'],
};

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function rng(seed: number) {
  let s = seed || 1;
  return () => {
    s = Math.imul(s ^ (s >>> 15), 1 | s);
    s ^= s + Math.imul(s ^ (s >>> 7), 61 | s);
    return ((s ^ (s >>> 14)) >>> 0) / 4294967296;
  };
}

const escapeXml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!);

export function emblemSvg(code: string, profile: Pick<AvatarProfile, 'name' | 'personality'>): string {
  const [drive = 'F', focus = 'E', expression = 'T', attitude = 'S'] = code.toUpperCase().split('');
  const [c1, c2] = PALETTE[`${focus}${attitude}`] ?? PALETTE.ES!;
  const random = rng(hash(`${code}|${profile.name}|${profile.personality.join(',')}`));
  const initial = escapeXml(Array.from(profile.name.trim())[0] ?? '?');

  const dots = Array.from({ length: 14 }, () => {
    const x = (8 + random() * 112).toFixed(1);
    const y = (8 + random() * 112).toFixed(1);
    const r = (1.2 + random() * 2.6).toFixed(1);
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${(0.15 + random() * 0.25).toFixed(2)}"/>`;
  }).join('');

  // 전개: 주도형은 위가 뾰족한 아치(무대), 동행형은 둥근 타원
  const frame =
    drive === 'L'
      ? '<path d="M64 14 L92 34 V96 Q64 112 36 96 V34 Z" fill="#ffffff22" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>'
      : '<ellipse cx="64" cy="62" rx="30" ry="40" fill="#ffffff22" stroke="#fff" stroke-width="5"/>';

  // 표현: 롤플형은 반짝임(행동 묘사), 대화형은 말풍선
  const accent =
    expression === 'R'
      ? '<path d="M102 22 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#fff"/><path d="M24 92 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#fff" opacity="0.8"/>'
      : '<path d="M92 14 h24 a6 6 0 0 1 6 6 v12 a6 6 0 0 1 -6 6 h-14 l-6 6 v-6 h-4 a6 6 0 0 1 -6 -6 v-12 a6 6 0 0 1 6 -6z" fill="#fff"/><circle cx="98" cy="26" r="2" fill="' + c1 + '"/><circle cx="104" cy="26" r="2" fill="' + c1 + '"/><circle cx="110" cy="26" r="2" fill="' + c1 + '"/>';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" role="img" aria-label="${escapeXml(profile.name)} 아바타">`
    + `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>`
    + `<rect width="128" height="128" rx="28" fill="url(#g)"/>${dots}${frame}`
    + `<text x="64" y="${drive === 'L' ? 74 : 76}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="34" font-weight="800" fill="#fff">${initial}</text>`
    + `${accent}<rect x="40" y="106" width="48" height="16" rx="8" fill="#00000033"/>`
    + `<text x="64" y="118" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" font-weight="700" letter-spacing="2" fill="#fff">${escapeXml(code)}</text>`
    + '</svg>';
}

export function emblemDataUrl(code: string, profile: Pick<AvatarProfile, 'name' | 'personality'>): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(emblemSvg(code, profile))}`;
}
