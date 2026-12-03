// My House (UC-05): AI가 추천한 테마로 꾸며진 픽셀 방. 가구·추억 소품·캐릭터를 옮기고, 더하고, 치운다.
import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import type { AppError } from '@/lib/contract/messages';
import { request } from '@/lib/contract/messages';
import { ROOM, ROOM_THEMES, type AvatarState, type HouseState, type MemoryItem, type PlacedObject, type RoomTheme } from '@/lib/contract/model';
import { spriteDataUrl } from '@/lib/avatar/emblem';
import { FURNITURE, FURNITURE_BY_ID, THEME_NAMES, layoutError, objectAt, objectSize } from '@/lib/house/catalog';
import { THEME_LOOKS, furnitureDataUrl, memoryBaseDataUrl, roomDataUrl } from '@/lib/pixel/room';
import { ErrorBanner } from '../ui';

type Selection =
  | { kind: 'object'; id: string }
  | { kind: 'avatar' }
  | { kind: 'new-furniture'; ref: string }
  | { kind: 'new-memory'; ref: string };

const pct = (value: number, total: number) => `${(value / total) * 100}%`;

export function HouseView({ avatar, code, onGoZbti }: { avatar: AvatarState | null; code: string; onGoZbti: () => void }) {
  const [house, setHouse] = useState<HouseState | null>(null);
  const [sel, setSel] = useState<Selection | null>(null);
  const [hint, setHint] = useState('');
  const [error, setError] = useState<AppError | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<'memory' | 'furniture'>('memory');
  const [pickTheme, setPickTheme] = useState<RoomTheme | ''>('');

  useEffect(() => {
    void request('house/get', undefined).then((res) => {
      if (res.ok) setHouse(res.data);
      setLoaded(true);
    });
  }, [avatar?.updatedAt]);

  const sprite = useMemo(() => (avatar ? spriteDataUrl(code, avatar.current) : ''), [avatar, code]);

  if (loaded && (!house || !avatar)) {
    return (
      <section>
        <p className="empty">ZBTI 분석을 받으면 AI가 채팅 분위기에 맞춰 방을 꾸미고, 기억에 남는 장면을 추억 소품으로 놓아 줘요.</p>
        <button className="primary wide" onClick={onGoZbti}>
          ZBTI 분석하러 가기
        </button>
      </section>
    );
  }
  if (!house || !avatar) return null;

  const items = new Map(house.items.map((i) => [i.id, i]));
  const placedMemories = new Set(house.objects.filter((o) => o.kind === 'memory').map((o) => o.ref));
  const selectedObject = sel?.kind === 'object' ? house.objects.find((o) => o.id === sel.id) : undefined;
  const selectedMemory: MemoryItem | undefined =
    selectedObject?.kind === 'memory' ? items.get(selectedObject.ref) : sel?.kind === 'new-memory' ? items.get(sel.ref) : undefined;
  const look = THEME_LOOKS[house.theme];

  const save = async (objects: PlacedObject[], nextAvatar = house.avatar) => {
    setError(null);
    const res = await request('house/save', { objects, avatar: nextAvatar });
    if (!res.ok) return setError(res.error);
    setHouse(res.data);
  };

  const apply = (objects: PlacedObject[], nextAvatar = house.avatar, done = true) => {
    const problem = layoutError(objects, nextAvatar, house.items);
    if (problem) return setHint(problem);
    setHint('');
    if (done) setSel(null);
    void save(objects, nextAvatar);
  };

  const placeAt = (x: number, y: number) => {
    if (!sel) return;
    if (sel.kind === 'avatar') return apply(house.objects, { x, y });
    const fit = (o: PlacedObject) => {
      const s = objectSize(o);
      return { ...o, x: Math.min(x, ROOM.width - s.w), y: Math.min(y, ROOM.height - s.h) };
    };
    if (sel.kind === 'object') return apply(house.objects.map((o) => (o.id === sel.id ? fit(o) : o)));
    const kind = sel.kind === 'new-furniture' ? 'furniture' : 'memory';
    const id = kind === 'memory' ? `m-${sel.ref}` : `u${Date.now().toString(36)}`;
    apply([...house.objects, fit({ id, kind, ref: sel.ref, x, y })]);
  };

  const onRoomClick = (e: MouseEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - box.left) / box.width) * ROOM.width);
    const y = Math.floor(((e.clientY - box.top) / box.height) * ROOM.height);
    if (x < 0 || y < 0 || x >= ROOM.width || y >= ROOM.height) return;
    const hit = objectAt(house, x, y);
    const hitObj = hit && hit !== 'avatar' ? hit : null;
    const isRug = hitObj ? objectSize(hitObj).layer === 'rug' : false;
    const self = sel?.kind === 'object' && hitObj?.id === sel.id;
    if (sel && self && !isRug) return setSel(null); // 고른 것을 다시 누르면 선택 해제
    // 옮기거나 놓을 것이 골라져 있으면 빈 곳(러그 위 포함)에 놓는다
    if (sel && (!hit || isRug || self)) return placeAt(x, y);
    setHint('');
    if (hit === 'avatar') return setSel(sel?.kind === 'avatar' ? null : { kind: 'avatar' });
    if (hit) return setSel(sel?.kind === 'object' && sel.id === hit.id ? null : { kind: 'object', id: hit.id });
    setSel(null);
  };

  const removeSelected = () => {
    if (sel?.kind !== 'object') return;
    apply(house.objects.filter((o) => o.id !== sel.id));
  };

  const pickMemory = (item: MemoryItem) => {
    const placed = house.objects.find((o) => o.kind === 'memory' && o.ref === item.id);
    setHint('');
    setSel(placed ? { kind: 'object', id: placed.id } : { kind: 'new-memory', ref: item.id });
  };

  const reset = async (theme: RoomTheme) => {
    setError(null);
    setSel(null);
    const res = await request('house/reset', { theme });
    if (!res.ok) return setError(res.error);
    setHouse(res.data);
    setPickTheme('');
  };

  // 그리는 순서: 러그 → 벽 장식 → 바닥 가구와 캐릭터(아래쪽이 앞)
  const layers = [
    ...house.objects.map((o) => {
      const s = objectSize(o);
      return { key: o.id, o, s, order: s.layer === 'rug' ? 0 : s.layer === 'wall' ? 1 : 2, depth: o.y + s.h };
    }),
    { key: 'avatar', o: null, s: { w: 1, h: 1, layer: 'floor' as const }, order: 2, depth: house.avatar.y + 1.01 },
  ].sort((a, b) => a.order - b.order || a.depth - b.depth);

  const selBox = selectedObject ? { ...selectedObject, ...objectSize(selectedObject) } : sel?.kind === 'avatar' ? { ...house.avatar, w: 1, h: 1 } : null;
  const selName =
    sel?.kind === 'avatar' ? avatar.current.name
      : selectedObject?.kind === 'furniture' ? FURNITURE_BY_ID.get(selectedObject.ref)?.name
      : sel?.kind === 'new-furniture' ? FURNITURE_BY_ID.get(sel.ref)?.name
      : selectedMemory?.name;
  const furnitureList = [...FURNITURE].sort((a, b) => Number(b.themes.includes(house.theme)) - Number(a.themes.includes(house.theme)));

  return (
    <section className="house">
      <div className="house-head">
        <h3>
          {avatar.current.name}의 {THEME_NAMES[house.theme]}
        </h3>
        <span className="chip">{house.themeReason ? `AI 추천 · ${THEME_NAMES[house.recommended]}` : '기본 테마'}</span>
      </div>
      {house.themeReason ? (
        <p className="muted small">“{house.themeReason}”</p>
      ) : (
        <p className="hint">이전 버전에서 만든 방이라 AI 추천 테마가 없어요. ZBTI 탭에서 다시 분석하면 채팅 분위기에 맞는 방으로 꾸며져요.</p>
      )}

      <div className="house-stage" style={{ background: `linear-gradient(160deg, ${look.stage[0]}, ${look.stage[1]})` }}>
        <div className="room-px" onClick={onRoomClick} role="application" aria-label={`${THEME_NAMES[house.theme]} 방. 가구를 눌러 고르고, 빈 곳을 눌러 옮겨요.`}>
          <img className="pixel room-bg" src={roomDataUrl(house.theme)} alt="" />
          {layers.map(({ key, o, s }) => {
            if (!o) {
              return (
                <img
                  key={key}
                  className={`pixel obj avatar-obj ${sel?.kind === 'avatar' ? 'lift' : ''}`}
                  src={sprite}
                  alt={`${avatar.current.name} 캐릭터`}
                  style={{ left: pct(house.avatar.x, ROOM.width), top: pct(house.avatar.y - 0.5, ROOM.height), width: pct(1, ROOM.width), height: pct(1.5, ROOM.height) }}
                />
              );
            }
            const style = { left: pct(o.x, ROOM.width), top: pct(o.y, ROOM.height), width: pct(s.w, ROOM.width), height: pct(s.h, ROOM.height) };
            if (o.kind === 'memory') {
              const item = items.get(o.ref);
              return (
                <div key={key} className={`obj memory-obj ${s.layer}`} style={style} title={item?.name}>
                  <img className="pixel" src={memoryBaseDataUrl(s.layer === 'wall' ? 'wall' : 'floor')} alt="" />
                  <span className="emoji">{item?.emoji}</span>
                </div>
              );
            }
            return <img key={key} className="pixel obj" src={furnitureDataUrl(o.ref)} alt={FURNITURE_BY_ID.get(o.ref)?.name ?? ''} style={style} />;
          })}
          {selBox && (
            <div className="sel-box" style={{ left: pct(selBox.x, ROOM.width), top: pct(selBox.y, ROOM.height), width: pct(selBox.w, ROOM.width), height: pct(selBox.h, ROOM.height) }} />
          )}
        </div>
      </div>

      <div className="house-toolbar">
        {sel ? (
          <>
            <span className="small">
              <b>{selName}</b> {sel.kind.startsWith('new') ? '— 놓을 곳을 눌러 주세요' : '— 옮길 곳을 눌러 주세요'}
            </span>
            <span className="row">
              {sel.kind === 'object' && (
                <button className="ghost small danger" onClick={removeSelected}>
                  치우기
                </button>
              )}
              <button className="ghost small" onClick={() => { setSel(null); setHint(''); }}>
                취소
              </button>
            </span>
          </>
        ) : (
          <span className="muted small">가구나 캐릭터를 눌러 고른 뒤, 빈 곳을 누르면 옮겨져요. 아래 카탈로그에서 새로 놓을 수도 있어요.</span>
        )}
      </div>
      {hint && <p className="hint-warn">{hint}</p>}

      {selectedMemory && (
        <div className="card memory-card">
          <b>
            {selectedMemory.emoji} {selectedMemory.name}
          </b>
          <p className="small">{selectedMemory.description}</p>
          <q className="small">{selectedMemory.quote}</q>
        </div>
      )}

      <div className="tabs mini">
        <button className={tab === 'memory' ? 'active' : ''} onClick={() => setTab('memory')}>
          추억 소품 {house.items.length}
        </button>
        <button className={tab === 'furniture' ? 'active' : ''} onClick={() => setTab('furniture')}>
          가구
        </button>
      </div>

      {tab === 'memory' && (
        <>
          {house.items.length === 0 && <p className="empty">이번 분석에서는 추억 소품이 나오지 않았어요.</p>}
          <div className="catalog">
            {house.items.map((item) => (
              <button key={item.id} className={`tile ${placedMemories.has(item.id) ? 'placed' : ''}`} onClick={() => pickMemory(item)} title={item.description}>
                <span className="emoji">{item.emoji}</span>
                <span className="label">{item.name}</span>
                {placedMemories.has(item.id) && <span className="badge">놓임</span>}
              </button>
            ))}
          </div>
        </>
      )}
      {tab === 'furniture' && (
        <div className="catalog">
          {furnitureList.map((f) => (
            <button
              key={f.id}
              className={`tile ${sel?.kind === 'new-furniture' && sel.ref === f.id ? 'picked' : ''}`}
              onClick={() => { setHint(''); setSel({ kind: 'new-furniture', ref: f.id }); }}
            >
              <img className="pixel tile-img" src={furnitureDataUrl(f.id)} alt="" />
              <span className="label">{f.name}</span>
              <span className="muted tiny">{f.layer === 'wall' ? '벽' : '바닥'}</span>
            </button>
          ))}
        </div>
      )}

      <div className="theme-row">
        <select value={pickTheme} onChange={(e) => setPickTheme(e.target.value as RoomTheme)} aria-label="방 테마">
          <option value="">다른 테마로 꾸미기…</option>
          {ROOM_THEMES.map((t) => (
            <option key={t} value={t}>
              {THEME_NAMES[t]}
              {house.themeReason && t === house.recommended ? ' (AI 추천)' : ''}
            </option>
          ))}
        </select>
        <button className="ghost small" disabled={!pickTheme} onClick={() => pickTheme && void reset(pickTheme)}>
          이 테마로 꾸미기
        </button>
        <button className="ghost small" onClick={() => void reset(house.recommended)}>
          {house.themeReason ? 'AI 추천 배치로' : '기본 배치로'}
        </button>
      </div>
      <ErrorBanner error={error} />
    </section>
  );
}
