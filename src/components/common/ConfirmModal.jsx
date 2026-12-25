// Copyright (c) dendr000. MIT License.
// window.confirm(), window.alert() 대신 쓰는 앱 안의 창.
// 사용: askConfirm(메시지, 버튼 글자) -> Promise<boolean> / showAlert(메시지) -> Promise
import { useState, useEffect, useRef } from 'react';
import { rememberFocus } from '../../utils/rememberFocus';

const buttonStyle = { padding: '8px 16px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', whiteSpace: 'nowrap' };

const DialogBox = ({ item, onFinish }) => {
  const boxRef = useRef(null);
  const enterPressedHere = useRef(false);

  const handleKeyDown = (e) => {
    e.stopPropagation(); // 창이 떠 있는 동안 뒤 화면의 단축키가 눌리지 않게
    if (e.key === 'Escape') onFinish(false);
    if (e.key === 'Enter') {
      if (e.repeat) e.preventDefault();
      else enterPressedHere.current = true;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const buttons = [...boxRef.current.querySelectorAll('button')];
      const step = e.shiftKey ? buttons.length - 1 : 1;
      buttons[(buttons.indexOf(document.activeElement) + step) % buttons.length].focus();
    }
  };

  // 창을 띄운 Enter(검색 등)가 이어서 확인 버튼까지 누르지 않게, 여기서 새로 누른 Enter 만 받는다
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !enterPressedHere.current) e.preventDefault();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onFinish(false); }}
      onMouseDown={(e) => { e.stopPropagation(); if (!e.target.closest('button')) e.preventDefault(); }} // 빈 곳을 눌러도 버튼의 포커스를 잃지 않게
      onKeyDown={handleKeyDown}
      onKeyPress={handleKeyPress}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000001 }}
    >
      <div ref={boxRef} style={{ background: 'var(--surface-color)', color: 'var(--text-primary)', padding: '24px', borderRadius: '12px', width: '400px', maxWidth: '90vw', boxSizing: 'border-box', boxShadow: '0 10px 25px rgba(0,0,0,0.2)', border: '1px solid var(--border-color)' }}>
        <div style={{ fontSize: '14px', lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'keep-all', overflowWrap: 'anywhere', maxHeight: '60vh', overflowY: 'auto' }}>{item.message}</div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '20px' }}>
          {!item.alertOnly && (
            <button type="button" onClick={() => onFinish(false)} style={{ ...buttonStyle, background: 'transparent', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}>취소</button>
          )}
          <button type="button" autoFocus onClick={() => onFinish(true)} style={{ ...buttonStyle, background: 'var(--primary-color)', color: 'white', border: 'none' }}>{item.confirmLabel}</button>
        </div>
      </div>
    </div>
  );
};

let lastId = 0;

const ConfirmModal = () => {
  const [queue, setQueue] = useState([]); // 맨 앞의 것만 보여 준다
  const restoreFocusRef = useRef(null);

  useEffect(() => {
    const open = (item) => new Promise((resolve) => {
      if (!restoreFocusRef.current) restoreFocusRef.current = rememberFocus();
      lastId += 1;
      setQueue((prev) => [...prev, { ...item, id: lastId, resolve }]);
    });
    window.openConfirmModal = (message, confirmLabel) => open({ message, confirmLabel });
    window.openAlertModal = (message) => open({ message, confirmLabel: '확인', alertOnly: true });
    return () => {
      delete window.openConfirmModal;
      delete window.openAlertModal;
    };
  }, []);

  const current = queue[0];
  if (!current) return null;

  const finish = (result) => {
    if (queue.length === 1) {
      restoreFocusRef.current?.();
      restoreFocusRef.current = null;
    }
    setQueue((prev) => prev.filter((item) => item.id !== current.id));
    current.resolve(result);
  };

  return <DialogBox key={current.id} item={current} onFinish={finish} />;
};

export default ConfirmModal;
