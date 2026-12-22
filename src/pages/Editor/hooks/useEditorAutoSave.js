// 파일 위치: src/pages/Editor/hooks/useEditorAutoSave.js
import { useEffect, useRef } from 'react';
import useSettingStore from '../../../store/useSettingStore';
import { getAutoSaveDelayMs } from './autoSaveDelay';

// pendingSaveRef: 아직 저장되지 않은 편집을 저장하는 함수. 저장에 성공하면 useEditorSave 가 비운다.
export const useEditorAutoSave = ({
  docAction, loading, title, rawText, overviewText,
  workMeta, charProps, themeColor, cardLabels, isHidden,
  handleSave, setSaveStatus, pendingSaveRef
}) => {
  const autoSaveTimerRef = useRef(null);
  const autoSaveInterval = useSettingStore((s) => s.autoSaveInterval);
  const isLoadedRef = useRef(false);

  useEffect(() => {
    if (loading) {
      isLoadedRef.current = false;
      return;
    }
    // 불러온 내용이 처음 채워진 것은 편집이 아니므로 저장하지 않는다
    if (!isLoadedRef.current) {
      isLoadedRef.current = true;
      return;
    }

    // 신규 작성 시 최초 1회 POST 전까지는 자동 저장(PUT) 방지
    if (docAction === 'new') return;
    if (!title.trim()) return;

    setSaveStatus('saving');
    const save = () => handleSave(true);
    pendingSaveRef.current = save;
    autoSaveTimerRef.current = setTimeout(save, getAutoSaveDelayMs(autoSaveInterval));

    return () => clearTimeout(autoSaveTimerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, title, rawText, overviewText, workMeta, charProps, themeColor, cardLabels, isHidden]);

  // 편집기를 떠날 때(메뉴, 링크, 뒤로 가기) 기다리던 저장을 바로 실행한다
  useEffect(() => () => { pendingSaveRef.current?.(); }, [pendingSaveRef]);
};
