// 파일 위치: src/pages/Editor/hooks/useEditorSave.js
import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../../api/axiosCore';
import { enqueueSave, waitForSaves } from '../../../utils/saveQueue';
import { extractMeta } from '../../../utils/markdownParser';
import { carryOverCharacterSystemProps } from '../../../domains/character/characterOrder';
import { applyRatingMeta } from '../../../domains/character/ratings';
import { applyMultiGroupMeta } from '../../../domains/character/characterGroups';
import { applyGroupHideMeta } from '../../../domains/character/groupHide';

export const useEditorSave = ({
  docType, docAction, targetId, targetWorkId, searchParams,
  title, rawText, overviewText, workMeta, charProps,
  themeColor, cardLabels, workContext, isHidden, setSaveStatus, pendingSaveRef
}) => {
  const navigate = useNavigate();
  const leaveAnywayRef = useRef(null);

  // 저장하지 못한 편집이 있으면 저장을 마치고 나간다. 실패하면 머무르고, 같은 상태에서 한 번 더 누르면 나간다.
  const handleGoBack = async () => {
    if (pendingSaveRef?.current) {
      await waitForSaves();
      const pending = pendingSaveRef.current;
      if (pending && pending === leaveAnywayRef.current) {
        pendingSaveRef.current = null; // 저장하지 않고 나가기로 했으므로 화면이 사라질 때도 저장하지 않는다
      } else if (pending && !(await pending())) {
        leaveAnywayRef.current = pending;
        setSaveStatus('leave-blocked');
        return;
      }
    }
    goBack();
  };

  const goBack = () => {
    if (targetWorkId && targetWorkId !== 'null') {
      if (docType === 'page' && targetId) navigate(`/work/${targetWorkId}?pageId=${targetId}`);
      else navigate(`/work/${targetWorkId}`);
    } else if (targetId && docType === 'work') {
      navigate(`/work/${targetId}`);
    } else {
      navigate(-1);
    }
  };

  // 저장에 성공하면 true
  const handleSave = async (isAutoSave = false) => {
    if (!title.trim()) {
        if (!isAutoSave) alert("제목을 입력해주세요.");
        return false;
    }

    setSaveStatus('saving');
    const pending = pendingSaveRef?.current;
    // 저장하는 사이 새로 편집한 내용이 있으면 pendingSaveRef 가 바뀌어 있으므로 비우지 않는다
    const markSaved = () => { if (pending && pendingSaveRef.current === pending) pendingSaveRef.current = null; };
    return enqueueSave(() => runSave(isAutoSave, markSaved));
  };

  const runSave = async (isAutoSave, markSaved) => {
    try {
      if (docType === 'work') {
        const meta = applyGroupHideMeta(applyMultiGroupMeta(applyRatingMeta({
          ...workMeta.originalMeta,
          alias: workMeta.alias, charExt: workMeta.charExt || 'png', coverExt: workMeta.coverExt, overview: overviewText,
        }, workMeta), workMeta), workMeta);

        const validVariants = workMeta.imgVariants.filter(v => v.trim() !== '');
        if (validVariants.length > 0) meta.imgVariants = validVariants; else delete meta.imgVariants;

        const goObj = {};
        workMeta.groupOrderStr.split('\n').forEach(line => {
          const parts = line.split(':');
          if (parts.length >= 2) {
            const k = parts[0].trim();
            const vals = parts[1].split(',').map(v => v.trim()).filter(v => v !== "");
            if (k && vals.length > 0) goObj[k] = vals;
          }
        });
        if (Object.keys(goObj).length > 0) meta._groupOrder = goObj; else delete meta._groupOrder;

        const finalDesc = `[META_DATA:${JSON.stringify(meta)}]\n${rawText}`;
        const payload = {
          title, description: finalDesc, creator: workMeta.creator, genre: workMeta.genre, status: workMeta.status,
          checkDate: new Date().toLocaleDateString('ko-KR')
        };

        if (docAction === 'edit') {
          await api.put(`/api/works/${targetId}`, { ...payload, id: targetId });
          markSaved();
          if (!isAutoSave) navigate(`/work/${targetId}`);
        } else if (!isAutoSave) {
          const res = await api.post('/api/works', payload);
          navigate(`/work/${res.data.id}`);
        }
      }
      else if (docType === 'page') {
        const payload = { title, content: rawText, workId: parseInt(targetWorkId) };

        if (docAction === 'edit') {
          // 서버는 받은 parentId 로 덮어쓴다. 빠뜨리면 하위 문서가 맨 위로 올라가므로 현재 값을 실어 보낸다.
          const current = await api.get(`/api/wikipages/${targetId}`);
          payload.parentId = current.data.parentId ?? null;
          await api.put(`/api/wikipages/${targetId}`, { ...payload, id: targetId });
          markSaved();
          if (!isAutoSave) navigate(`/work/${targetWorkId}?pageId=${targetId}`);
        } else if (!isAutoSave) {
          const pId = searchParams.get('parentId');
          if (pId && pId !== 'null') payload.parentId = parseInt(pId);
          const res = await api.post('/api/wikipages', payload);
          navigate(`/work/${targetWorkId}?pageId=${res.data.id}`);
        }
      }
      else if (docType === 'char') {
        let dp = {
          pageBody: { rawText }, themeColor, _cardLabel1: cardLabels.label1, _cardLabel2: cardLabels.label2,
        };
        let originalChar = {};
        try {
          if (docAction === 'edit' && targetId) {
            const res = await api.get(`/api/characters?workId=${targetWorkId}`);
            const char = res.data.find(c => String(c.id) === String(targetId));
            if (char && char.dynamicProperties) {
              originalChar = JSON.parse(char.dynamicProperties);
              carryOverCharacterSystemProps(dp, originalChar);
            }
          }
        } catch (e) {
          console.warn("[useEditorSave] 원본 시스템 속성 파싱 실패:", e);
        }

        const payload = { workId: targetWorkId, name: title };
        const pOrder = [];

        charProps.forEach(p => {
          if (!p.key.trim() || !p.val.trim()) return;
          let val = p.val.trim();
          if (p.key === '나이' && /^\d+(\.\d+)?$/.test(val)) val += '세';

          if (p.key === '나이') payload.age = val;
          if (p.key === '생일') payload.birthday = val;
          if (p.key === '성별') payload.gender = val;
          if (p.key === '종족') payload.species = val;

          dp[p.key] = val;
          pOrder.push(p.key);
        });

        pOrder.push("작품명", "제작자");
        dp["작품명"] = workContext ? workContext.title : "";
        dp["제작자"] = workContext ? (workContext.creator || "미상") : "미상";
        dp._propOrder = pOrder;

        const cExt = workContext ? (extractMeta(workContext.description).meta.charExt || 'png') : 'png';
        payload.imageCode = `${workContext?.title || '불명'}_${title}.${cExt}`;
        dp._isHidden = isHidden;
        payload.dynamicProperties = JSON.stringify(dp);

        if (docAction === 'edit') {
          await api.put(`/api/characters/${targetId}`, { ...payload, id: targetId });
          markSaved();
          if (!isAutoSave) navigate(`/work/${targetWorkId}`);
        } else if (!isAutoSave) {
          await api.post('/api/characters', payload);
          navigate(`/work/${targetWorkId}`);
        }
      }

      if (isAutoSave) {
          setSaveStatus('saved');
          setTimeout(() => setSaveStatus((s) => (s === 'saved' ? '' : s)), 2500);
      }
      return true;

    } catch (err) {
      setSaveStatus('error');
      if (!isAutoSave) alert("저장 처리에 실패했습니다.");
      return false;
    }
  };

  return { handleGoBack, handleSave };
};