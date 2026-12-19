// 절대 경로: src/pages/Editor/components/WorkMetaPanel.jsx
// 기능 요약: 작품 문서(work) 작성 시 필요한 상세 속성(제작자, 장르, 연재 상태, 이미지 변환 등)을 설정하는 UI 컴포넌트 v1.0.0

import { useState, useEffect, useRef } from 'react';
import styles from '../EditorPage.module.css';
import { IconGear, IconShirt, IconX } from './EditorIcons';
import api from '../../../api/axiosCore';
import { pickMostUsedExt } from '../creatorExt';

const WorkMetaPanel = ({ workMeta, setWorkMeta }) => {
  console.log("[WorkMetaPanel] 컴포넌트 렌더링 됨");

  // 기능: 이미 등록된 다른 작품들이 쓴 제작자 명의를 모아서, 입력 칸에 타이핑할 때
  // 브라우저 자동완성 목록(datalist)으로 띄워준다 — 홈 화면의 "작가" 필터 검색어 힌트와
  // 같은 방식(고유값 Set 추출)이다.
  const [creatorSuggestions, setCreatorSuggestions] = useState([]);
  useEffect(() => {
    api.get('/api/works/summary')
      .then(({ data: works }) => {
        const names = new Set();
        works.forEach(w => { if (w.creator?.trim()) names.add(w.creator.trim()); });
        setCreatorSuggestions(Array.from(names));
      })
      .catch(err => console.warn('[WorkMetaPanel] 제작자 명의 목록 조회 실패:', err));
  }, []);

  // 기능: 제작자 명의 입력 후 Tab으로 빠져나갈 때, 같은 제작자의 다른 작품들을 뒤져서
  // 가장 많이 쓴 캐릭터 확장자와 대문(커버) 확장자를 자동으로 채워준다.
  // 캐릭터 확장자는 항상 그 값으로 맞추고, 대문 확장자는 아직 "없음"일 때만 채운다
  // (이미 골라 둔 대문 확장자를 Tab 한 번으로 덮어쓰지 않도록).
  // 입력칸에 들어갈 때의 값. Tab 이 아니라 마우스로 다른 곳을 눌러 빠져나가도(목록에서 고른 뒤 등)
  // 값이 바뀌었으면 자동 적용하기 위해 기억한다. 값이 그대로면(그냥 눌렀다 나옴) 건드리지 않는다.
  const creatorAtFocus = useRef(null);

  const applyCreatorExt = async () => {
    const creatorName = workMeta.creator.trim();
    creatorAtFocus.current = workMeta.creator;
    if (!creatorName) return;

    try {
      const { data: works } = await api.get('/api/works/summary');
      const bestChar = pickMostUsedExt(works, creatorName, 'charExt');
      const bestCover = pickMostUsedExt(works, creatorName, 'coverExt');
      if (!bestChar && !bestCover) return;

      console.log(`[WorkMetaPanel] 제작자 "${creatorName}"의 최다 사용 확장자 - 캐릭터: ${bestChar || '-'}, 대문: ${bestCover || '-'}`);
      setWorkMeta(prev => ({
        ...prev,
        ...(bestChar ? { charExt: bestChar } : {}),
        ...(bestCover && !prev.coverExt ? { coverExt: bestCover } : {}),
      }));
    } catch (err) {
      console.warn('[WorkMetaPanel] 제작자 기반 확장자 조회 실패:', err);
    }
  };

  const handleCreatorTab = (e) => {
    if (e.key === 'Tab') applyCreatorExt();
  };

  const handleCreatorBlur = () => {
    if (creatorAtFocus.current === null || creatorAtFocus.current === workMeta.creator) return;
    applyCreatorExt();
  };

  // 기능: 새로운 이미지 변환(바리에이션) 입력 칸을 추가합니다.
  const handleAddVariant = () => {
    console.log("[WorkMetaPanel] 복장/변신 칸 추가 호출됨");
    setWorkMeta(prev => ({ ...prev, imgVariants: [...prev.imgVariants, ''] }));
  };

  // 기능: 특정 인덱스의 이미지 변환 텍스트를 수정합니다.
  const handleVariantChange = (index, value) => {
    console.log(`[WorkMetaPanel] 바리에이션 수정 - 인덱스: ${index}, 값: ${value}`);
    const newVariants = [...workMeta.imgVariants];
    newVariants[index] = value;
    setWorkMeta(prev => ({ ...prev, imgVariants: newVariants }));
  };

  // 기능: 특정 인덱스의 이미지 변환 칸을 삭제합니다. 모든 칸이 지워지면 빈 칸 하나를 남깁니다.
  const handleRemoveVariant = (index) => {
    console.log(`[WorkMetaPanel] 바리에이션 삭제 - 인덱스: ${index}`);
    const newVariants = [...workMeta.imgVariants];
    newVariants.splice(index, 1);
    setWorkMeta(prev => ({ ...prev, imgVariants: newVariants.length > 0 ? newVariants : [''] }));
  };

  return (
    <details className={styles.metaDetails} open>
      <summary style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <IconGear /> 상세 속성 설정 (클릭하여 펴기/접기)
      </summary>
      <div className={styles.metaGrid}>
        {/* 제작자 명의 입력 영역 */}
        <div className={styles.propRow}>
          <label>제작자 명의</label>
          <input
            value={workMeta.creator}
            onChange={e => {
              console.log(`[WorkMetaPanel] 제작자 명의 변경: ${e.target.value}`);
              setWorkMeta({...workMeta, creator: e.target.value});
            }}
            onKeyDown={handleCreatorTab}
            onFocus={() => { creatorAtFocus.current = workMeta.creator; }}
            onBlur={handleCreatorBlur}
            placeholder="미상"
            list="creator-suggestions"
            autoComplete="off"
          />
          <datalist id="creator-suggestions">
            {creatorSuggestions.map((name, i) => <option key={i} value={name} />)}
          </datalist>
        </div>
        
        {/* 장르 태그 입력 영역 */}
        <div className={styles.propRow}>
          <label>장르 태그</label>
          <input 
            value={workMeta.genre} 
            onChange={e => {
              console.log(`[WorkMetaPanel] 장르 태그 변경: ${e.target.value}`);
              setWorkMeta({...workMeta, genre: e.target.value});
            }} 
            placeholder="판타지, 로맨스 등 (쉼표 구분)" 
          />
        </div>
        
        {/* 검색 약칭 입력 영역 */}
        <div className={styles.propRow}>
          <label>검색 약칭</label>
          <input 
            value={workMeta.alias} 
            onChange={e => {
              console.log(`[WorkMetaPanel] 검색 약칭 변경: ${e.target.value}`);
              setWorkMeta({...workMeta, alias: e.target.value});
            }} 
            placeholder="대문 검색용 별명" 
          />
        </div>
        
        {/* 연재 상태 선택 영역 */}
        <div className={styles.propRow}>
          <label>연재 상태</label>
          <select 
            value={workMeta.status} 
            onChange={e => {
              console.log(`[WorkMetaPanel] 연재 상태 변경: ${e.target.value}`);
              setWorkMeta({...workMeta, status: e.target.value});
            }}
          >
            <option value="진행 전">진행 전</option>
            <option value="진행 중">진행 중</option>
            <option value="완료">완료</option>
          </select>
        </div>
        
        {/* 대문 확장자 선택 영역 */}
        <div className={styles.propRow}>
          <label>대문 확장자</label>
          <select 
            value={workMeta.coverExt} 
            onChange={e => {
              console.log(`[WorkMetaPanel] 대문 확장자 변경: ${e.target.value}`);
              setWorkMeta({...workMeta, coverExt: e.target.value});
            }}
          >
            <option value="">없음</option>
            <option value="png">png</option>
            <option value="jpg">jpg</option>
            <option value="webp">webp</option>
            <option value="avif">avif</option>
            <option value="gif">gif</option>
          </select>
        </div>
        
        {/* 캐릭터 확장자 선택 영역 */}
        <div className={styles.propRow}>
          <label>캐릭터 확장자</label>
          <select 
            value={workMeta.charExt} 
            onChange={e => {
              console.log(`[WorkMetaPanel] 캐릭터 확장자 변경: ${e.target.value}`);
              setWorkMeta({...workMeta, charExt: e.target.value});
            }}
          >
            <option value="png">png</option>
            <option value="jpg">jpg</option>
            <option value="webp">webp</option>
            <option value="avif">avif</option>
            <option value="gif">gif</option>
          </select>
        </div>
        
        {/* 그룹 정렬 순서 입력 영역 */}
        <div className={styles.propRow} style={{ gridColumn: '1 / -1', alignItems: 'flex-start' }}>
          <label>그룹 정렬 순서<br/><span style={{fontSize:'10px', color:'var(--primary-color)'}}>속성명: 값1, 값2...</span></label>
          <textarea 
            rows="3" 
            value={workMeta.groupOrderStr} 
            onChange={e => {
              console.log("[WorkMetaPanel] 그룹 정렬 순서 변경됨");
              setWorkMeta({...workMeta, groupOrderStr: e.target.value});
            }} 
            placeholder="등급: S급, A급, B급..." 
          />
        </div>

        {/* 그룹으로 만들지 않을 값: 소속이 너무 세분화돼 여러 값을 가진 캐릭터가 여러 번 보일 때 쓴다 */}
        <div className={styles.propRow} style={{ gridColumn: '1 / -1', alignItems: 'flex-start' }}>
          <label>그룹에서 숨길 값<br/><span style={{fontSize:'10px', color:'var(--primary-color)'}}>속성명: 값1, 값2... (한 줄에 하나)</span></label>
          <textarea
            rows="2"
            aria-label="그룹에서 숨길 값"
            value={workMeta.groupHideStr || ''}
            onChange={e => setWorkMeta({...workMeta, groupHideStr: e.target.value})}
            placeholder={"소속: 1조, 2조\n등급: D급"}
          />
        </div>

        {/* 값이 여러 개인 캐릭터(소속 "A, B" 등)를 작품 페이지 그룹에 어떻게 보일지 */}
        <div className={styles.propRow} style={{ gridColumn: '1 / -1' }}>
          <label>여러 값일 때 그룹 표시<br/><span style={{fontSize:'10px', color:'var(--primary-color)'}}>쉼표로 값을 여러 개 쓴 캐릭터</span></label>
          <select
            aria-label="여러 값일 때 그룹 표시"
            value={workMeta.multiGroupMode || 'all'}
            onChange={e => setWorkMeta({...workMeta, multiGroupMode: e.target.value})}
          >
            <option value="all">모든 값의 그룹에 표시</option>
            <option value="first">첫 번째 값의 그룹에만 표시</option>
            <option value="last">마지막 값의 그룹에만 표시</option>
          </select>
        </div>

        {/* 등급 배지 설정: 판정 축(속성이름:약칭)과 등급 기준표(등급:명칭:기준) */}
        <div className={styles.propRow} style={{ gridColumn: '1 / -1', alignItems: 'flex-start' }}>
          <label>등급 판정 축<br/><span style={{fontSize:'10px', color:'var(--primary-color)'}}>속성이름:약칭 (한 줄에 하나)</span></label>
          <textarea
            rows="3"
            aria-label="등급 판정 축"
            value={workMeta.ratingAxesStr || ''}
            onChange={e => setWorkMeta({...workMeta, ratingAxesStr: e.target.value})}
            placeholder={"위험도:R\n유용성:U\n희귀도:S"}
          />
        </div>
        <div className={styles.propRow} style={{ gridColumn: '1 / -1', alignItems: 'flex-start' }}>
          <label>등급 기준표<br/><span style={{fontSize:'10px', color:'var(--primary-color)'}}>등급:명칭:기준 (한 줄에 하나)</span></label>
          <textarea
            rows="4"
            aria-label="등급 기준표"
            value={workMeta.ratingScaleStr || ''}
            onChange={e => setWorkMeta({...workMeta, ratingScaleStr: e.target.value})}
            placeholder={"0:무해:오컬트성 확인 불가\n1:미미:관찰자 1인 이내\n2:경미:소규모 집단 영향"}
          />
        </div>

        {/* 이미지 변환(바리에이션) 동적 리스트 영역 */}
        <div className={styles.propRow} style={{ gridColumn: '1 / -1', alignItems: 'flex-start', paddingTop: '15px', borderTop: '1px dashed var(--border-color)' }}>
          <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <IconShirt /> 이미지 변환
            </span>
            <span style={{fontSize:'10px', color:'var(--primary-color)'}}>(Shift+좌클릭용)</span>
          </label>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {workMeta.imgVariants.map((variant, vIdx) => (
              <div key={vIdx} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input 
                  type="text" 
                  placeholder="바리에이션 명칭 (예: 사복, 전투복)" 
                  value={variant} 
                  onChange={e => handleVariantChange(vIdx, e.target.value)} 
                />
                <button 
                  type="button" 
                  style={{ border: 'none', background: 'transparent', color: '#e53e3e', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '4px' }} 
                  onClick={() => handleRemoveVariant(vIdx)}
                >
                  <IconX />
                </button>
              </div>
            ))}
            <button 
              type="button" 
              className="wiki-btn" 
              style={{ alignSelf: 'flex-start', padding: '4px 10px', fontSize: '12px', borderColor: 'var(--primary-color)', color: 'var(--primary-color)', background: 'transparent' }} 
              onClick={handleAddVariant}
            >
              + 복장/변신 칸 추가
            </button>
          </div>
        </div>
      </div>
    </details>
  );
};

export default WorkMetaPanel;