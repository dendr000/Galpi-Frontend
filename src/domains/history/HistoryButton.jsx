// Copyright (c) dendr000. MIT License.
// 누르면 그 문서의 수정 이력 창을 여는 버튼.
import { useCallback, useState } from 'react';
import HistoryModal from './HistoryModal';

const HistoryButton = ({ type, targetId, title, className, style }) => {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button type="button" className={className} style={{ whiteSpace: 'nowrap', ...style }} onClick={() => setOpen(true)}>이력</button>
      {open && <HistoryModal type={type} targetId={targetId} title={title} onClose={close} />}
    </>
  );
};

export default HistoryButton;
