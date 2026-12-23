// Copyright (c) dendr000. MIT License.
// window.confirm() 대신 쓰는 앱 안의 확인 창. 사용: askConfirm(메시지, 버튼 글자) -> Promise<boolean>
import { useState, useEffect, useRef } from 'react';

const buttonStyle = { padding: '8px 16px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', whiteSpace: 'nowrap' };

const ConfirmModal = () => {
  const [state, setState] = useState(null); // { message, confirmLabel } | null
  const resolverRef = useRef(null);

  useEffect(() => {
    window.openConfirmModal = (message, confirmLabel) => {
      resolverRef.current?.(false); // 이미 열린 창은 취소로 닫는다
      setState({ message, confirmLabel });
      return new Promise((resolve) => { resolverRef.current = resolve; });
    };
    return () => { delete window.openConfirmModal; };
  }, []);

  if (!state) return null;

  const finish = (result) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setState(null);
    resolve?.(result);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={() => finish(false)}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); finish(false); } }}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000001 }}
    >
      <div onClick={(e) => e.stopPropagation()} style={{ background: 'var(--surface-color)', color: 'var(--text-primary)', padding: '24px', borderRadius: '12px', width: '400px', maxWidth: '90vw', boxSizing: 'border-box', boxShadow: '0 10px 25px rgba(0,0,0,0.2)', border: '1px solid var(--border-color)' }}>
        <div style={{ fontSize: '14px', lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'keep-all', overflowWrap: 'anywhere' }}>{state.message}</div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '20px' }}>
          <button type="button" onClick={() => finish(false)} style={{ ...buttonStyle, background: 'transparent', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}>취소</button>
          <button type="button" autoFocus onClick={() => finish(true)} style={{ ...buttonStyle, background: 'var(--primary-color)', color: 'white', border: 'none' }}>{state.confirmLabel}</button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
