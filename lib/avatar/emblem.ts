// ZBTI 캐릭터 얼굴 아바타 (SVG). 외부 전송 없음, 같은 입력이면 같은 얼굴.
// 규칙: 관심×태도 → 배경·머리색, 전개(L/F) → 머리 모양(뻗친 머리/단발), 태도(S/K) → 눈·입(다정한 눈웃음/새침한 눈과 비스듬한 입),
//      관심(E/P) → 볼터치/동그란 안경, 표현(R/T) → 반짝임/말풍선. 이름·성격 → 피부톤·옷 무늬.
import type { AvatarProfile } from '@/lib/contract/model';

const PALETTE: Record<string, { bg: [string, string]; hair: string; shirt: string }> = {
  ES: { bg: ['#f9a8d4', '#fdba74'], hair: '#6b3f2a', shirt: '#f472b6' },
  EK: { bg: ['#db2777', '#7c3aed'], hair: '#2e1f47', shirt: '#9333ea' },
  PS: { bg: ['#5eead4', '#38bdf8'], hair: '#8a5a3b', shirt: '#0ea5e9' },
  PK: { bg: ['#4f46e5', '#f59e0b'], hair: '#1f2433', shirt: '#4338ca' },
};
const SKIN = ['#ffe3cc', '#f8d2b3', '#efc09a', '#e2a97f'];

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

const escapeXml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!);

export function emblemSvg(code: string, profile: Pick<AvatarProfile, 'name' | 'personality'>): string {
  const [drive = 'F', focus = 'E', expression = 'T', attitude = 'S'] = code.toUpperCase().split('');
  const p = PALETTE[`${focus}${attitude}`] ?? PALETTE.ES!;
  const seed = hash(`${profile.name}|${profile.personality.join(',')}`);
  const skin = SKIN[seed % SKIN.length]!;
  const stripe = seed % 2 === 0;

  const body =
    `<path d="M22 128 Q24 98 64 94 Q104 98 106 128 Z" fill="${p.shirt}"/>` +
    (stripe ? `<path d="M30 112 H98 M27 120 H101" stroke="#ffffff55" stroke-width="3"/>` : `<circle cx="64" cy="112" r="4" fill="#ffffff88"/>`) +
    `<rect x="57" y="82" width="14" height="14" rx="5" fill="${skin}"/>`;

  const backHair =
    drive === 'L'
      ? `<path d="M30 60 Q30 26 64 24 Q98 26 98 60 L96 74 L32 74 Z" fill="${p.hair}"/>`
      : `<path d="M28 62 Q28 24 64 22 Q100 24 100 62 L100 88 Q90 92 86 80 L42 80 Q38 92 28 88 Z" fill="${p.hair}"/>`;

  const face = `<ellipse cx="64" cy="60" rx="27" ry="29" fill="${skin}"/>`;

  // 앞머리: 주도형은 위로 뻗친 머리, 동행형은 가지런한 앞머리
  const fringe =
    drive === 'L'
      ? `<path d="M36 48 L40 26 L50 38 L56 18 L64 34 L72 16 L78 36 L88 24 L92 48 Q78 36 64 38 Q50 36 36 48 Z" fill="${p.hair}"/>`
      : `<path d="M36 52 Q38 30 64 30 Q90 30 92 52 Q84 42 74 44 Q70 36 64 44 Q56 36 50 44 Q42 42 36 52 Z" fill="${p.hair}"/>`;

  // 눈과 눈썹: 다정형은 눈웃음, 장난형은 새침한 눈과 한쪽 올린 눈썹
  const eyes =
    attitude === 'S'
      ? `<path d="M48 62 Q53 56 58 62" stroke="#3b2a22" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M70 62 Q75 56 80 62" stroke="#3b2a22" stroke-width="3" fill="none" stroke-linecap="round"/>` +
        `<path d="M47 52 Q53 49 59 52 M69 52 Q75 49 81 52" stroke="${p.hair}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`
      : `<ellipse cx="53" cy="62" rx="4" ry="5" fill="#2a1f1a"/><ellipse cx="75" cy="62" rx="4" ry="5" fill="#2a1f1a"/><circle cx="54.5" cy="60.5" r="1.4" fill="#fff"/><circle cx="76.5" cy="60.5" r="1.4" fill="#fff"/>` +
        `<path d="M46 53 L59 55 M69 52 Q75 47 82 50" stroke="${p.hair}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;

  const mouth =
    attitude === 'S'
      ? `<path d="M56 73 Q64 80 72 73" stroke="#b4544a" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
      : `<path d="M57 75 Q66 77 72 71" stroke="#b4544a" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;

  // 관심: 감정형은 볼터치, 서사형은 동그란 안경
  const focusMark =
    focus === 'E'
      ? `<ellipse cx="46" cy="70" rx="5" ry="3" fill="#f472b6" opacity="0.45"/><ellipse cx="82" cy="70" rx="5" ry="3" fill="#f472b6" opacity="0.45"/>`
      : `<circle cx="53" cy="62" r="8" fill="none" stroke="#2a1f1a" stroke-width="2"/><circle cx="75" cy="62" r="8" fill="none" stroke="#2a1f1a" stroke-width="2"/><path d="M61 62 H67" stroke="#2a1f1a" stroke-width="2"/>`;

  // 표현: 롤플형은 반짝임, 대화형은 말풍선
  const accent =
    expression === 'R'
      ? `<path d="M104 18 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#fff"/><path d="M18 30 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#fff" opacity="0.85"/>`
      : `<path d="M94 10 h24 a6 6 0 0 1 6 6 v12 a6 6 0 0 1 -6 6 h-14 l-6 6 v-6 h-4 a6 6 0 0 1 -6 -6 v-12 a6 6 0 0 1 6 -6z" fill="#fff"/><circle cx="100" cy="22" r="2" fill="${p.shirt}"/><circle cx="106" cy="22" r="2" fill="${p.shirt}"/><circle cx="112" cy="22" r="2" fill="${p.shirt}"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" role="img" aria-label="${escapeXml(profile.name)} 아바타">`
    + `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.bg[0]}"/><stop offset="1" stop-color="${p.bg[1]}"/></linearGradient></defs>`
    + `<rect width="128" height="128" rx="28" fill="url(#g)"/>`
    + backHair + body + face + fringe + eyes + focusMark + mouth + accent
    + `<rect x="44" y="110" width="40" height="13" rx="6.5" fill="#00000040"/>`
    + `<text x="64" y="120" text-anchor="middle" font-family="system-ui, sans-serif" font-size="9" font-weight="700" letter-spacing="2" fill="#fff">${escapeXml(code)}</text>`
    + '</svg>';
}

export function emblemDataUrl(code: string, profile: Pick<AvatarProfile, 'name' | 'personality'>): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(emblemSvg(code, profile))}`;
}
