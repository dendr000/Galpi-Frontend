// Copyright (c) dendr000. MIT License.
// 설정 > 휴지통 탭: 지운 작품, 캐릭터, 하위 문서를 되살리거나 완전히 지운다.
import { useEffect, useState } from 'react';
import api from '../../api/axiosCore';
import { askConfirm } from '../../utils/askConfirm';
import { TYPE_LABEL, errorMessage, formatTime } from './snapshotText';

const smallButton = { background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-primary)', padding: '6px 10px', fontSize: '12px', whiteSpace: 'nowrap', flexShrink: 0 };
const danger = { ...smallButton, color: '#e53e3e', border: '1px solid #e53e3e' };

const TrashPanel = () => {
  const [items, setItems] = useState(null);
  const [message, setMessage] = useState(null); // { text, error, workId }
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/api/trash').then((r) => setItems(r.data)).catch(() => setMessage({ text: '휴지통을 불러오지 못했습니다.', error: true }));
  }, []);

  const run = async (action, fallback) => {
    setBusy(true);
    setMessage(null);
    try {
      setMessage(await action());
    } catch (e) {
      setMessage({ text: errorMessage(e, fallback), error: true });
    } finally {
      setBusy(false);
    }
  };

  const restore = (item) => run(async () => {
    const { data } = await api.post(`/api/trash/${item.id}/restore`);
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    return { text: `"${item.title}"을(를) 되살렸습니다.`, workId: data.workId };
  }, '되살리지 못했습니다. 휴지통에는 그대로 있습니다.');

  const purge = async (item) => {
    if (!(await askConfirm(`"${item.title}"을(를) 완전히 지울까요?\n다시 되살릴 수 없습니다.`, '완전히 삭제'))) return;
    run(async () => {
      await api.delete(`/api/trash/${item.id}`);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      return null;
    }, '지우지 못했습니다.');
  };

  const purgeAll = async () => {
    if (!(await askConfirm(`휴지통에 있는 ${items.length}개를 모두 완전히 지울까요?\n다시 되살릴 수 없습니다.`, '모두 삭제'))) return;
    run(async () => {
      await api.delete('/api/trash');
      setItems([]);
      return null;
    }, '휴지통을 비우지 못했습니다.');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.6, wordBreak: 'keep-all' }}>
          지운 작품, 캐릭터, 하위 문서가 여기에 남습니다. 직접 비우기 전에는 사라지지 않습니다.
        </div>
        {items?.length > 0 && <button type="button" className="wiki-btn" style={danger} disabled={busy} onClick={purgeAll}>휴지통 비우기</button>}
      </div>

      {message && (
        <div role={message.error ? 'alert' : 'status'} style={{ fontSize: '13px', fontWeight: 'bold', color: message.error ? '#e53e3e' : 'var(--primary-color)', display: 'flex', alignItems: 'center', gap: '10px' }}>
          {message.text}
          {message.workId && <button type="button" className="wiki-btn" style={smallButton} onClick={() => window.location.assign(`/work/${message.workId}`)}>작품 열기</button>}
        </div>
      )}

      {items === null && !message && <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>불러오는 중...</div>}
      {items?.length === 0 && <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>휴지통이 비어 있습니다.</div>}

      {items?.map((item) => (
        <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 14px', background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div title={item.title} style={{ fontWeight: 'bold', fontSize: '13.5px', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>
              {[TYPE_LABEL[item.type], formatTime(item.createdAt), item.summary].filter(Boolean).join(' / ')}
            </div>
          </div>
          <button type="button" className="wiki-btn" style={smallButton} disabled={busy} onClick={() => restore(item)}>되살리기</button>
          <button type="button" className="wiki-btn" style={danger} disabled={busy} onClick={() => purge(item)}>완전히 삭제</button>
        </div>
      ))}
    </div>
  );
};

export default TrashPanel;
