// Copyright (c) dendr000. MIT License.
// 설정 > 백업 탭: 마지막 DB 백업 시각과 저장 위치를 보여 주고 지금 백업할 수 있다.
import { useEffect, useState } from 'react';
import api from '../../api/axiosCore';

const formatTime = (iso) => iso.slice(0, 16).replace('T', ' ');

const BackupPanel = () => {
  const [status, setStatus] = useState(null);
  const [failed, setFailed] = useState(false);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    api.get('/api/backup').then((res) => setStatus(res.data)).catch(() => setFailed(true));
  }, []);

  const runBackup = async () => {
    setRunning(true);
    setFailed(false);
    try {
      setStatus((await api.post('/api/backup')).data);
    } catch (e) {
      // 백업 자체가 실패하면 서버가 이유를 담은 상태를 함께 보낸다
      if (e.response?.data?.dirs) setStatus(e.response.data);
      else setFailed(true);
    } finally {
      setRunning(false);
    }
  };

  const subText = { wordBreak: 'keep-all', fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.6 };
  const warnText = { fontSize: '13px', color: '#e53e3e', fontWeight: 'bold', lineHeight: 1.6 };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div style={subText}>
        갈피를 쓰는 날마다 작품, 캐릭터, 하위 문서, 메모, 사전을 자동으로 백업합니다. 최근 14일치와 최근 12달치를 남깁니다.
      </div>

      <div style={{ padding: '16px 18px', background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <div>
          <div style={{ fontWeight: 'bold', fontSize: '13.5px', color: 'var(--text-primary)' }}>마지막 백업</div>
          <div data-testid="last-backup" style={{ fontSize: '14px', color: 'var(--primary-color)', fontWeight: 'bold', marginTop: '4px' }}>
            {status ? (status.lastAt ? `${formatTime(status.lastAt)} (보관 ${status.count}개)` : '아직 없음') : failed ? '확인하지 못함' : '불러오는 중...'}
          </div>
        </div>
        <button className="wiki-btn" onClick={runBackup} disabled={running} style={{ background: 'var(--primary-color)', color: 'white', padding: '9px 16px', fontSize: '13px', whiteSpace: 'nowrap', flexShrink: 0 }}>
          {running ? '백업 중...' : '지금 백업'}
        </button>
      </div>

      {failed && <div role="alert" style={warnText}>백업 상태를 받지 못했습니다. 잠시 뒤 다시 시도하세요.</div>}
      {status?.lastError && <div role="alert" style={{ ...warnText, wordBreak: 'break-all' }}>{status.lastError}</div>}

      {status && (
        <div style={subText}>
          저장 위치
          {status.dirs.map((d) => <div key={d} style={{ color: 'var(--text-primary)', wordBreak: 'break-all' }}>{d}</div>)}
        </div>
      )}

      <div style={subText}>
        이미지 파일과 이 브라우저에만 저장되는 화면 설정(즐겨찾기, 메모 폴더 등)은 백업에 들어가지 않습니다.
      </div>
    </div>
  );
};

export default BackupPanel;
