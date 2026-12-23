// Copyright (c) dendr000. MIT License.
// 수정 이력 창: 왼쪽에서 시각을 고르면 오른쪽에 그때의 글을 보여 주고, 그 내용으로 되돌린다.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '../../api/axiosCore';
import { waitForSaves } from '../../utils/saveQueue';
import { askConfirm } from '../../utils/askConfirm';
import Icon from '../../components/common/icons/Icon';
import { TYPE_LABEL, errorMessage, formatTime, previewText } from './snapshotText';

const reloadPage = () => window.location.reload();

const HistoryModal = ({ type, targetId, title, onClose, onRestored = reloadPage }) => {
  const [list, setList] = useState(null);
  const [selected, setSelected] = useState(null); // { entry, row }
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const open = async (id) => {
    try {
      setSelected((await api.get(`/api/history/${id}`)).data);
      setError('');
    } catch (e) {
      setError(errorMessage(e, '이력을 불러오지 못했습니다.'));
    }
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        await waitForSaves();
        const { data } = await api.get('/api/history', { params: { type, targetId } });
        if (!alive) return;
        setList(data);
        if (data.length > 0) open(data[0].id);
      } catch {
        if (alive) { setList([]); setError('이력을 불러오지 못했습니다.'); }
      }
    })();
    return () => { alive = false; };
  }, [type, targetId]);

  useEffect(() => {
    // 확인 창이 위에 떠 있으면 그 창이 Esc 를 먼저 처리한다
    const onKey = (e) => { if (e.key === 'Escape' && document.querySelectorAll('[role="dialog"]').length === 1) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const restore = async () => {
    const when = formatTime(selected.entry.createdAt);
    if (!(await askConfirm(`${when}의 내용으로 되돌릴까요?\n지금 내용도 이력에 남으므로 다시 되돌릴 수 있습니다.`, '되돌리기'))) return;
    setBusy(true);
    try {
      await api.post(`/api/history/${selected.entry.id}/restore`);
      onRestored();
    } catch (e) {
      setError(errorMessage(e, '되돌리지 못했습니다. 지금 내용은 그대로입니다.'));
      setBusy(false);
    }
  };

  const text = selected ? previewText(type, selected.row) : '';

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="수정 이력" onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999998 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: '900px', maxWidth: '94vw', height: '620px', maxHeight: '88vh', display: 'flex', flexDirection: 'column', background: 'var(--surface-color)', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 10px 40px rgba(0,0,0,0.25)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '14px 20px', borderBottom: '1px solid var(--border-color)' }}>
          <div style={{ fontWeight: 'bold', fontSize: '15px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            <Icon name="history" lead />수정 이력: {title} ({TYPE_LABEL[type]})
          </div>
          <button type="button" aria-label="닫기" onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '16px', padding: '4px' }}><Icon name="close" /></button>
        </div>

        {error && <div role="alert" style={{ padding: '10px 20px', color: '#e53e3e', fontSize: '13px', fontWeight: 'bold' }}>{error}</div>}

        {list === null && <div style={{ padding: '30px', fontSize: '13px', color: 'var(--text-secondary)' }}>불러오는 중...</div>}
        {list?.length === 0 && !error && (
          <div style={{ padding: '30px', fontSize: '13px', lineHeight: 1.7, color: 'var(--text-secondary)', wordBreak: 'keep-all' }}>
            아직 이력이 없습니다. 이 문서를 고쳐 저장하면 고치기 전 내용이 여기에 남습니다.
          </div>
        )}

        {list?.length > 0 && (
          <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
            <div style={{ width: '190px', flexShrink: 0, overflowY: 'auto', borderRight: '1px solid var(--border-color)', padding: '10px' }}>
              {list.map((h) => {
                const on = selected?.entry.id === h.id;
                return (
                  <button key={h.id} type="button" aria-pressed={on} onClick={() => open(h.id)} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 12px', marginBottom: '4px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold', whiteSpace: 'nowrap', background: on ? 'var(--table-bg-alt)' : 'transparent', color: on ? 'var(--primary-color)' : 'var(--text-primary)' }}>
                    {formatTime(h.createdAt)}
                  </button>
                );
              })}
            </div>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
              {selected && (
                <>
                  <div style={{ padding: '12px 20px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                    제목: <b style={{ color: 'var(--text-primary)' }}>{selected.entry.title}</b> / {text.length.toLocaleString()}자
                  </div>
                  <pre data-testid="history-text" style={{ flex: 1, margin: 0, padding: '4px 20px 20px', overflowY: 'auto', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', fontFamily: 'inherit', fontSize: '13.5px', lineHeight: 1.7 }}>
                    {text || '(글 없음)'}
                  </pre>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '12px 20px', borderTop: '1px solid var(--border-color)' }}>
                    <button type="button" className="wiki-btn" disabled={busy} onClick={restore} style={{ background: 'var(--primary-color)', color: 'white', padding: '9px 16px', fontSize: '13px', whiteSpace: 'nowrap' }}>
                      {busy ? '되돌리는 중...' : '이 내용으로 되돌리기'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
};

export default HistoryModal;
