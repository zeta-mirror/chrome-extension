// My House (UC-05): 추억 아이템을 3×3 방에 놓아 꾸민다. 가운데 칸은 내 아바타.
import { useEffect, useState } from 'react';
import type { AppError } from '@/lib/contract/messages';
import { request } from '@/lib/contract/messages';
import { HOUSE_CENTER, type AvatarState, type HouseState, type MemoryItem } from '@/lib/contract/model';
import { AvatarImage, ErrorBanner } from '../ui';

export function HouseView({ avatar, code, onGoZbti }: { avatar: AvatarState | null; code: string; onGoZbti: () => void }) {
  const [house, setHouse] = useState<HouseState | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [error, setError] = useState<AppError | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void request('house/get', undefined).then((res) => {
      if (res.ok) setHouse(res.data);
      setLoaded(true);
    });
  }, [avatar?.updatedAt]);

  if (loaded && (!house || !avatar)) {
    return (
      <section>
        <p className="empty">ZBTI 분석을 받으면 채팅 속 기억에 남는 장면이 추억 아이템이 되어 방에 놓여요.</p>
        <button className="primary wide" onClick={onGoZbti}>
          ZBTI 분석하러 가기
        </button>
      </section>
    );
  }
  if (!house || !avatar) return null;

  const byId = new Map(house.items.map((i) => [i.id, i]));
  const placed = new Set(house.slots.filter(Boolean));
  const unplaced = house.items.filter((i) => !placed.has(i.id));
  const selectedItem: MemoryItem | undefined = selected !== null ? byId.get(house.slots[selected] ?? '') : undefined;

  const save = async (slots: (string | null)[]) => {
    setError(null);
    const res = await request('house/save', { slots });
    if (!res.ok) return setError(res.error);
    setHouse(res.data);
  };

  const place = (itemId: string) => {
    if (selected === null || selected === HOUSE_CENTER) return;
    const slots = house.slots.map((s) => (s === itemId ? null : s));
    slots[selected] = itemId;
    void save(slots);
  };

  const remove = () => {
    if (selected === null) return;
    const slots = [...house.slots];
    slots[selected] = null;
    void save(slots);
  };

  return (
    <section>
      <h3>{avatar.current.name}의 방</h3>
      <p className="hint">빈 자리를 누르고 아래 카탈로그에서 추억 아이템을 골라 놓아 보세요. 윗줄은 벽 장식, 가운데 줄은 선반, 아랫줄은 바닥이에요.</p>
      <div className="room">
        <div className="room-wall" />
        <div className="room-shelf" />
        <div className="room-floor" />
        <div className="room-grid">
          {house.slots.map((slot, index) => {
            const item = slot ? byId.get(slot) : undefined;
            const row = Math.floor(index / 3); // 0 벽, 1 선반, 2 바닥
            if (index === HOUSE_CENTER) {
              return (
                <div key={index} className="spot avatar-spot">
                  <AvatarImage avatar={avatar} code={code} className="room-avatar" />
                </div>
              );
            }
            return (
              <button
                key={index}
                className={`spot r${row} ${selected === index ? 'selected' : ''} ${item ? 'filled' : ''}`}
                onClick={() => setSelected(index)}
                aria-label={item ? item.name : '빈 자리'}
              >
                {item ? (
                  <span className="furniture">
                    <span className="emoji">{item.emoji}</span>
                    <span className="label">{item.name}</span>
                  </span>
                ) : (
                  <span className="plus">+</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {selectedItem && (
        <div className="card">
          <b>
            {selectedItem.emoji} {selectedItem.name}
          </b>
          <p className="small">{selectedItem.description}</p>
          <q className="small">{selectedItem.quote}</q>
          <div className="row">
            <button className="ghost danger" onClick={remove}>
              방에서 빼기
            </button>
          </div>
        </div>
      )}

      <h3>
        추억 카탈로그 <span className="muted">{house.items.length}개</span>
      </h3>
      {house.items.length === 0 && <p className="empty">이번 분석에서는 추억 아이템이 나오지 않았어요.</p>}
      <div className="catalog">
        {house.items.map((item) => (
          <button
            key={item.id}
            className={`tile ${placed.has(item.id) ? 'placed' : ''}`}
            disabled={selected === null || selected === HOUSE_CENTER || placed.has(item.id)}
            onClick={() => place(item.id)}
            title={item.description}
          >
            <span className="emoji">{item.emoji}</span>
            <span className="label">{item.name}</span>
            {placed.has(item.id) && <span className="badge">놓임</span>}
          </button>
        ))}
      </div>
      {selected === null && house.items.length > 0 && <p className="muted small">먼저 방에서 놓을 자리를 눌러 주세요.</p>}
      {selected !== null && unplaced.length === 0 && house.items.length > 0 && <p className="muted small">모든 아이템이 방에 놓여 있어요. 다른 칸의 아이템을 빼면 옮길 수 있어요.</p>}
      <ErrorBanner error={error} />
    </section>
  );
}
