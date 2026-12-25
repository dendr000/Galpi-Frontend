// 파일 위치: src/domains/character/CharacterInfobox.jsx
// 기능 요약: 우측 정보 박스 렌더링 및 이중인격 스위칭 기믹 지원 (로컬 스토리지 상태 영구 보존 연동)
// 버전: v1.2.0

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axiosCore';
import styles from '../../pages/WorkDetail/WorkDetail.module.css';
import { sanitizeFilenameTitle } from '../../utils/filenameSanitizer';
import AffiliationLinks from './AffiliationLinks';
import RatingBadges from './RatingBadges';
import { getRatings } from './ratings';
import ClassifiedStamp from './ClassifiedStamp';
import { NO_CLASSIFIED } from './classified';
import { resolveFormSwitch } from './characterGroups';
import Icon from '../../components/common/icons/Icon';
import HistoryButton from '../history/HistoryButton';
import { askConfirm } from '../../utils/askConfirm';
import { showAlert } from '../../utils/showAlert';

const CharacterInfobox = ({ char, workId, workTitle, charExt, imgVariants = [], setCharacters, setActiveCharId, characters, cardVariants, setCardVariants, formSwaps, setFormSwaps, wikiPages = [], onOpenPage, ratingAxes = [], ratingScale = [], classified = NO_CLASSIFIED, onClose }) => {
  const navigate = useNavigate();
  const [variantIdx, setVariantIdx] = useState(0);
  const [existingVariants, setExistingVariants] = useState(null); // null = 아직 확인 전

  const fullVariants = ["", ...imgVariants.filter(v => v.trim() !== "")];

  useEffect(() => {
    // 폼 스위칭 시 바리에이션 인덱스 초기화 방지 로직 (현재 캐릭터의 바리에이션 상태를 유지)
    if (char && cardVariants[char.id]) {
      setVariantIdx(cardVariants[char.id]);
    } else {
      setVariantIdx(0);
    }
  }, [char?.id, cardVariants]);

  // ★ 작품 전체에 등록된 바리에이션(예: 사복/전투복)을 캐릭터마다 다 가지고 있는 건 아니다.
  // 실제로 업로드된 이미지가 있는 바리에이션만 미리 확인해서, 없는 바리에이션은 쉬프트+클릭으로
  // 아예 순환되지 않도록 한다(이미지가 하나도 없으면 클릭해도 무반응).
  useEffect(() => {
    if (!char) { setExistingVariants([]); return; }
    const toCheck = imgVariants.filter(v => v.trim() !== "");
    if (toCheck.length === 0) { setExistingVariants([]); return; }
    let cancelled = false;
    setExistingVariants(null);
    Promise.all(toCheck.map(v => new Promise(resolve => {
      const probe = new Image();
      const name = `${sanitizeFilenameTitle(workTitle)}_${sanitizeFilenameTitle(char.name)}_${v}.${charExt.replace(/^\./, '')}`;
      probe.onload = () => resolve(v);
      probe.onerror = () => resolve(null);
      probe.src = `/img/character/${encodeURIComponent(name)}`;
    }))).then(results => {
      if (!cancelled) setExistingVariants(results.filter(Boolean));
    });
    return () => { cancelled = true; };
  }, [char?.id, char?.name, workTitle, charExt, imgVariants.join(',')]);

  // Esc 로 닫기(입력 칸에 글자를 쓰는 중이거나 다른 창이 열려 있으면 건드리지 않는다)
  useEffect(() => {
    if (!onClose) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (document.querySelector('[role="dialog"], [aria-modal="true"]')) return;
      onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!char) return null;

  const handleDelete = async () => {
    if (await askConfirm(`"${char.name}" 캐릭터를 삭제할까요?\n환경 설정의 휴지통에서 되살릴 수 있습니다.`, '삭제')) {
      try {
        await api.delete(`/api/characters/${char.id}`);
        setCharacters(prev => prev.filter(c => c.id !== char.id));
        setActiveCharId(null);
      } catch (e) {
        showAlert("삭제 중 오류가 발생했습니다.");
      }
    }
  };

  const getPreviewText = () => {
    let raw = "";
    if (char.pageBody?.rawText) raw = char.pageBody.rawText;
    else if (char.pageBodyRaw) raw = char.pageBodyRaw;
    else if (char._rawDynamic) {
        try { 
            let d = JSON.parse(char._rawDynamic); 
            if (typeof d === 'string') d = JSON.parse(d);
            if (d.pageBody?.rawText) raw = d.pageBody.rawText; 
        } catch(e) {}
    }
    
    if (!raw) return '';
    const plain = raw.replace(/[#*`>~_-]/g, '').replace(/\[.*?\]\(.*?\)/g, '').replace(/\n+/g, ' ').trim();
    return plain.length > 80 ? plain.substring(0, 80) + '...' : plain;
  };

  const previewText = getPreviewText();
  
  let dp = {};
  try {
    const rawDynamic = char.dynamicProperties || char._rawDynamic;
    if (rawDynamic) {
      let parsed = JSON.parse(rawDynamic);
      if (typeof parsed === 'string') parsed = JSON.parse(parsed);
      dp = parsed || {};
    }
  } catch (e) {}

  const themeColor = dp.themeColor || char.themeColor || 'var(--primary-color)';
  const cardImgX = dp.cardImgX !== undefined ? dp.cardImgX : (char.cardImgX !== undefined ? char.cardImgX : 50);
  const cardImgY = dp.cardImgY !== undefined ? dp.cardImgY : (char.cardImgY !== undefined ? char.cardImgY : 50);
  const cardImgScale = dp.cardImgScale !== undefined ? dp.cardImgScale : (char.cardImgScale !== undefined ? char.cardImgScale : 1);

  const handleImageClick = async (e) => {
    if (e.shiftKey) {
      e.preventDefault();
      // 폼 전환(이중인격, 진화 체인): 본체 자리를 기준으로 다음 폼으로 한 칸 이동, 체인 끝에서는 본체로 복귀
      const sw = resolveFormSwitch(char, characters, formSwaps);
      if (sw) {
        setFormSwaps(sw.swaps);
        setActiveCharId(sw.activeId);
        return;
      }

      // 스위칭 대상이 없는 일반 캐릭터라면 기존 바리에이션 순환 로직 수행
      // ★ 작품에 등록된 바리에이션 중 이 캐릭터가 실제로 이미지를 가진 것만 순환 대상으로 삼는다
      // (existingVariants가 아직 확인 전이면 안전하게 기본 이미지만 있는 것으로 취급한다).
      const cyclableIndices = fullVariants.reduce((acc, v, i) => {
        if (v === "" || (existingVariants && existingVariants.includes(v))) acc.push(i);
        return acc;
      }, []);
      if (cyclableIndices.length <= 1) return; // 실제 존재하는 바리에이션이 없으면 아무 것도 안 함
      const curPos = cyclableIndices.indexOf(variantIdx);
      const nextIdx = cyclableIndices[((curPos === -1 ? 0 : curPos) + 1) % cyclableIndices.length];
      setVariantIdx(nextIdx);
      // 그리드와 상태를 동기화하기 위해 상위 훅의 cardVariants 상태 업데이트
      setCardVariants(prev => ({ ...prev, [char.id]: nextIdx }));
    }
  };

  const currentVariant = fullVariants[variantIdx];
  const suffix = currentVariant ? `_${currentVariant}` : "";
  const safeWorkTitle = sanitizeFilenameTitle(workTitle);
  const safeCharName = sanitizeFilenameTitle(char.name);
  const imgName = `${safeWorkTitle}_${safeCharName}${suffix}.${charExt.replace(/^\./, '')}`;
  const imgSrc = `/img/character/${encodeURIComponent(imgName)}`;
  const baseImgSrc = `/img/character/${encodeURIComponent(`${safeWorkTitle}_${safeCharName}.${charExt.replace(/^\./, '')}`)}`;

  // ★ 쉬프트+클릭으로 순환한 바리에이션(예: "전투") 이미지 파일이 실제로는 업로드된 적 없어서
  // 404가 나면, 그냥 빈칸(하얀 화면)으로 방치되던 버그 — 그 상태가 cardVariants에 그대로
  // 저장돼 있어서 다시 들어와도 계속 빈칸이었다. 이제는 실패하면 기본(바리에이션 없음) 이미지로
  // 즉시 되돌리고, 다음에도 안 헤매도록 저장된 바리에이션 인덱스도 0으로 리셋한다.
  const handleImageError = (e) => {
    if (suffix === "") { e.target.style.display = 'none'; return; } // 기본 이미지조차 없으면 그냥 빈칸
    e.target.onerror = () => { e.target.style.display = 'none'; }; // 기본 이미지마저 없을 경우의 최종 방어선
    e.target.src = baseImgSrc;
    setVariantIdx(0);
    setCardVariants(prev => ({ ...prev, [char.id]: 0 }));
  };

  const propOrder = dp._propOrder || [];
  const mergedProps = { ...char, ...dp };
  if (char.age) mergedProps["나이"] = char.age;
  if (char.birthday) mergedProps["생일"] = char.birthday;
  if (char.gender) mergedProps["성별"] = char.gender;
  if (char.species) mergedProps["종족"] = char.species;

  const keysToRender = [];
  propOrder.forEach(k => { if (mergedProps[k] !== undefined && !keysToRender.includes(k)) keysToRender.push(k); });
  for (let k in mergedProps) { if (!keysToRender.includes(k)) keysToRender.push(k); }

  const exclude = [
      "id", "name", "imageCode", "pageBody", "themeColor", "cardImgX", "cardImgY", "cardImgScale", "age", "birthday",
      "gender", "species", "_rawDynamic", "_propOrder", "작품명", "제작자", "sortOrder", 
      "_cardLabel1", "_cardLabel2", "_sortOrder", "_sortOrderNum", "workId", "부제목", 
      "pageBodyRaw", "isTrash", "dynamicProperties", "_switchTarget", "_isHidden", "_baseCharId"
  ];
  
  const validKeys = keysToRender.filter(k => !exclude.includes(k) && !k.startsWith('_') && mergedProps[k] && mergedProps[k] !== "불명" && mergedProps[k] !== "미상" && mergedProps[k] !== "undefined");

  const isSecret = classified.isClassified(mergedProps);
  const concealed = classified.isConcealed(char);
  const blurStyle = concealed ? { filter: 'blur(9px)', userSelect: 'none', pointerEvents: 'none' } : undefined;

  return (
    <div className={`${styles.wikiInfobox} gt-infobox`} style={{ borderTop: `4px solid ${themeColor}` }}>
      <h3 className={`${styles.infoboxTitle} gt-infobox-title`} style={{ backgroundColor: themeColor }}>
        <div style={{ fontSize: '20px', fontWeight: 900 }}>{char.name}</div>
        {mergedProps["부제목"] && <div style={{ fontSize: '13px', fontWeight: 500, opacity: 0.85, marginTop: '5px' }}>{mergedProps["부제목"]}</div>}
        {isSecret && <ClassifiedStamp style={{ marginTop: '6px' }} />}
        {onClose && (
          <button type="button" className="gt-infobox-close" onClick={onClose} title="정보 상자 닫기 (Esc)" aria-label="정보 상자 닫기"
            style={{ position: 'absolute', top: '8px', right: '8px', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, border: 'none', borderRadius: '50%', background: 'rgba(0,0,0,0.25)', color: '#fff', cursor: 'pointer' }}>
            <Icon name="close" size={14} />
          </button>
        )}
      </h3>
      
      <div className={`${styles.infoboxImage} gt-infobox-image`} style={{ overflow: 'hidden' }}>
        <img 
          src={imgSrc} 
          style={{ 
            objectPosition: `${cardImgX}% ${cardImgY}%`,
            transform: `scale(${cardImgScale})`,
            transition: 'transform 0.2s ease, object-position 0.2s ease',
            cursor: 'default', // 마우스 커서를 뾰족한 화살표(기본 상태)로 강제 고정
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            ...blurStyle
          }} 
          data-concealed={concealed ? '' : undefined}
          onClick={(e) => {
            console.log(`[CharacterInfobox] 이미지 클릭 이벤트 감지. 대상: ${char.name}`);
            handleImageClick(e);
          }}
          onError={handleImageError}
          alt={char.name}
        />
        {concealed && (
          <button
            type="button"
            onClick={() => classified.reveal(char.id)}
            style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', padding: '8px 18px', borderRadius: '6px', border: '2px solid #c92a2a', background: 'rgba(255,255,255,0.95)', color: '#c92a2a', fontWeight: 900, cursor: 'pointer' }}
          >
            기밀 열람
          </button>
        )}
      </div>

      {/* 상자가 화면보다 길어지면 속성 표와 설명만 스크롤한다. 이름란, 사진은 위에, 수정/삭제 버튼 줄은 맨 아래에 고정한다 */}
      <div className={styles.infoboxScroll}>
      <div data-concealed={concealed ? '' : undefined} style={blurStyle}>
      <RatingBadges ratings={getRatings(mergedProps, ratingAxes, ratingScale)} style={{ padding: '10px 10px 0 10px' }} />
      <table className={`${styles.infoboxTable} gt-infobox-table`}>
        <tbody>
          {validKeys.map(k => (
            <tr key={k}>
              <th>{k}</th>
              <td style={{ fontWeight: '600' }}>
                {k === '소속' && onOpenPage
                  ? <AffiliationLinks value={mergedProps[k]} wikiPages={concealed ? [] : wikiPages} onOpenPage={onOpenPage} />
                  : String(mergedProps[k]).split(',').map(s => s.trim().replace(/^\*/, '')).join(', ')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="gt-infobox-desc" style={{ padding: '15px', marginTop: '15px', borderTop: '1px dashed var(--border-color)', fontSize: '13px', lineHeight: 1.5, color: 'var(--text-secondary)', background: 'var(--surface-color)', borderRadius: '0 0 8px 8px', wordBreak: 'keep-all' }}>
        {previewText ? <div>{previewText}</div> : <div style={{ textAlign: 'center', opacity: 0.6, fontSize: '12px', padding: '10px 0' }}>등록된 상세 설정이 없습니다.</div>}
      </div>
      </div>
      </div>
      <div id="btn-container" style={{ display: 'flex', flexShrink: 0, gap: '8px', padding: '15px', borderTop: '1px solid var(--border-color)' }}>
        <button className={`${styles.actionBtnEdit} gt-btn-edit`} style={{ borderColor: themeColor, color: themeColor }} onClick={() => navigate(`/edit?type=char&action=edit&workId=${workId}&id=${char.id}`)}>수정</button>
        <HistoryButton key={char.id} type="CHARACTER" targetId={char.id} title={char.name} className={`${styles.actionBtnEdit} gt-btn-edit`} style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} />
        <button className={`${styles.actionBtnDel} gt-btn-del`} onClick={handleDelete}>삭제</button>
      </div>
    </div>
  );
};

export default CharacterInfobox;