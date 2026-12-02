// My Avatar 편집 (UC-02, S5). 제타에서 캐릭터를 만들 때처럼 자유롭게 다듬는다.
import { useState } from 'react';
import type { AppError } from '@/lib/contract/messages';
import { request } from '@/lib/contract/messages';
import { AVATAR_LIMITS, type AvatarProfile, type AvatarState } from '@/lib/contract/model';
import { emblemDataUrl } from '@/lib/avatar/emblem';
import { toAvatarDataUrl } from '../image';
import { ErrorBanner } from '../ui';

type Field = 'name' | 'personality' | 'tone' | 'basics' | 'appearance' | 'relationship' | 'setting';

const FIELDS: { key: Field; label: string; limit: number; multiline?: boolean; hint?: string }[] = [
  { key: 'name', label: '이름', limit: AVATAR_LIMITS.name },
  { key: 'personality', label: '성격 키워드', limit: AVATAR_LIMITS.personalityItem, hint: `쉼표로 구분, 최대 ${AVATAR_LIMITS.personalityCount}개` },
  { key: 'tone', label: '말투', limit: AVATAR_LIMITS.tone, multiline: true },
  { key: 'basics', label: '기본 정보', limit: AVATAR_LIMITS.basics, hint: '연령, 종족 등' },
  { key: 'appearance', label: '외모', limit: AVATAR_LIMITS.appearance, multiline: true },
  { key: 'relationship', label: '나와의 관계 · 상황', limit: AVATAR_LIMITS.relationship, multiline: true },
  { key: 'setting', label: '환경 (세계관)', limit: AVATAR_LIMITS.setting, multiline: true },
];

const toForm = (p: AvatarProfile): Record<Field, string> => ({
  name: p.name,
  personality: p.personality.join(', '),
  tone: p.tone,
  basics: p.basics ?? '',
  appearance: p.appearance ?? '',
  relationship: p.relationship ?? '',
  setting: p.setting ?? '',
});

export function AvatarEditor({ avatar, code, onSaved, onClose }: { avatar: AvatarState; code: string; onSaved: (a: AvatarState) => void; onClose: () => void }) {
  const [form, setForm] = useState(() => toForm(avatar.current));
  const generated = toForm(avatar.generated);
  const [error, setError] = useState<AppError | null>(null);
  const [saved, setSaved] = useState(false);
  const [image, setImage] = useState(avatar.image);

  const setPhoto = async (file: File | null) => {
    setError(null);
    try {
      const dataUrl = file ? await toAvatarDataUrl(file) : null;
      const res = await request('avatar/setImage', { image: dataUrl });
      if (!res.ok) return setError(res.error);
      setImage(res.data.image);
      onSaved(res.data);
    } catch (e) {
      setError({ code: 'INVALID_INPUT', message: (e as Error).message });
    }
  };

  const save = async () => {
    setError(null);
    const profile: AvatarProfile = {
      name: form.name,
      personality: form.personality.split(',').map((s) => s.trim()).filter(Boolean),
      tone: form.tone,
      basics: form.basics,
      appearance: form.appearance,
      relationship: form.relationship,
      setting: form.setting,
    };
    const res = await request('avatar/save', { profile });
    if (!res.ok) return setError(res.error);
    setSaved(true);
    onSaved(res.data);
  };

  return (
    <section>
      <div className="avatar-row">
        <img
          className="avatar-img"
          src={image ?? emblemDataUrl(code, { name: form.name || '?', personality: form.personality.split(',').map((p) => p.trim()).filter(Boolean) })}
          alt="아바타 미리보기"
        />
        <div>
          <h3>My Avatar 다듬기</h3>
          <div className="row">
            <label className="button-like">
              프로필 사진 올리기
              <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => void setPhoto(e.target.files?.[0] ?? null)} />
            </label>
            {image && (
              <button className="ghost small" onClick={() => void setPhoto(null)}>
                캐릭터 얼굴로
              </button>
            )}
          </div>
          <p className="muted small">사진은 이 브라우저에만 저장되고 AI로 보내지 않아요.</p>
        </div>
      </div>
      <p className="hint">AI가 만든 아바타는 출발점이에요. 원하는 모습으로 자유롭게 고쳐 보세요.</p>
      {FIELDS.map((f) => {
        const value = form[f.key];
        const length = f.key === 'personality' ? Math.max(0, ...value.split(',').map((s) => s.trim().length)) : value.length;
        return (
          <label key={f.key} className="field">
            <span className="field-head">
              {f.label}
              {f.hint && <span className="muted small"> {f.hint}</span>}
              {value !== generated[f.key] && (
                <button type="button" className="link small" onClick={() => setForm({ ...form, [f.key]: generated[f.key] })}>
                  되돌리기
                </button>
              )}
            </span>
            {f.multiline ? (
              <textarea value={value} rows={3} onChange={(e) => { setSaved(false); setForm({ ...form, [f.key]: e.target.value }); }} />
            ) : (
              <input value={value} onChange={(e) => { setSaved(false); setForm({ ...form, [f.key]: e.target.value }); }} />
            )}
            <span className={`muted small ${length > f.limit ? 'over' : ''}`}>
              {length}/{f.limit}
            </span>
          </label>
        );
      })}
      <ErrorBanner error={error} />
      {saved && <div className="banner ok">저장했어요. 다음 대화부터 반영돼요.</div>}
      <div className="row">
        <button className="ghost" onClick={onClose}>
          닫기
        </button>
        <button className="primary" onClick={save}>
          저장
        </button>
      </div>
    </section>
  );
}
