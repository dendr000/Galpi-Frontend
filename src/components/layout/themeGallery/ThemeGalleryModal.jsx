// Copyright (c) dendr000. MIT License.
// 파일 위치: src/components/layout/themeGallery/ThemeGalleryModal.jsx
// 테마 갤러리 창: 테마마다 축소 견본을 보여 주고, 누르면 이 작품에 바로 적용한다.
// 분류가 맞는 테마를 위에 묶고, 분위기 태그로 거르고, 다른 장르의 테마도 열어 볼 수 있다.
import { useCallback, useEffect, useState } from 'react';
import api from '../../../api/axiosCore';
import ModalOverlay from '../../common/ModalOverlay';
import { THEME_LABELS, setWorkTheme, getCurrentThemeOverride, resolveGenreTheme } from '../../../domains/work/genreTheme';
import { extractMeta } from '../../../utils/markdownParser';
import {
  MOOD_TAGS, THEME_MOODS, splitThemes, filterByMoods, groupByFamily, pickRandom, getAllThemes,
} from '../../../domains/work/themeCatalog';
import { OPEN_THEME_GALLERY_EVENT } from '../menuBar/menuActions';
import ThemePreview from './ThemePreview';
import styles from './ThemeGallery.module.css';

const ThemeCard = ({ theme, isCurrent, onPick }) => (
  <button type="button" className={`${styles.card} ${isCurrent ? styles.cardCurrent : ''}`} onClick={() => onPick(theme)} aria-pressed={isCurrent}>
    <ThemePreview theme={theme} />
    <div className={styles.cardHead}>
      <span className={styles.cardName}>{THEME_LABELS[theme] || theme}</span>
      {isCurrent && <span className={styles.badge}>사용 중</span>}
    </div>
    <div className={styles.moods}>
      {(THEME_MOODS[theme] || []).map((m) => <span key={m} className={styles.mood}>{m}</span>)}
    </div>
  </button>
);

const ThemeGalleryModal = () => {
  const [workId, setWorkId] = useState(null);
  const [loaded, setLoaded] = useState(null);
  const [moods, setMoods] = useState([]);
  const [randoms, setRandoms] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const onOpen = (e) => { setWorkId(e.detail?.workId || null); setMoods([]); setRandoms([]); setError(''); };
    window.addEventListener(OPEN_THEME_GALLERY_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_THEME_GALLERY_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!workId) return undefined;
    let alive = true;
    api.get(`/api/works/${workId}`)
      .then(({ data }) => { if (alive) setLoaded(data); })
      .catch(() => { if (alive) setError('작품 정보를 불러오지 못했어요.'); });
    return () => { alive = false; };
  }, [workId]);

  const close = useCallback(() => setWorkId(null), []);
  useEffect(() => {
    if (!workId) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [workId, close]);

  const apply = async (theme) => {
    if (!work) return;
    try {
      const result = await setWorkTheme(work, theme);
      setLoaded((prev) => prev && ({ ...prev, description: result.description }));
      window.dispatchEvent(new CustomEvent('galpi-theme-cycled', { detail: { workId, ...result } }));
      setError('');
    } catch {
      setError('테마를 저장하지 못했어요. 잠시 뒤에 다시 눌러 주세요.');
    }
  };

  if (!workId) return null;
  // 다른 작품의 정보가 남아 있으면 쓰지 않는다(창을 닫았다가 다른 작품에서 열 때)
  const work = loaded && String(loaded.id) === String(workId) ? loaded : null;

  const current = work ? getCurrentThemeOverride(work) : 'auto';
  const effective = work ? resolveGenreTheme(work.genre, extractMeta(work.description || '').meta.themeOverride) : null;
  const { recommended, others } = splitThemes(work?.genre);
  const shownRecommended = filterByMoods(recommended, moods);
  const shownOthers = filterByMoods(others, moods);
  const toggleMood = (m) => setMoods((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));

  return (
    <ModalOverlay title="작품 테마 고르기" onClose={close} width="1080px">
      <div className={styles.toolbar}>
        {MOOD_TAGS.map((m) => (
          <button key={m} type="button" className={`${styles.chip} ${moods.includes(m) ? styles.chipOn : ''}`} onClick={() => toggleMood(m)} aria-pressed={moods.includes(m)}>{m}</button>
        ))}
        <span className={styles.spacer} />
        <button type="button" className={styles.chip} onClick={() => setRandoms(pickRandom(filterByMoods(getAllThemes(), moods), effective, 3))}>아무거나 추천</button>
      </div>
      {error && <div className={styles.empty} role="alert">{error}</div>}

      {randoms.length > 0 && (
        <>
          <h4 className={styles.sectionTitle}>이런 건 어때요</h4>
          <div className={styles.grid}>
            {randoms.map((t) => <ThemeCard key={t} theme={t} isCurrent={current === t} onPick={apply} />)}
          </div>
        </>
      )}

      <button type="button" className={`${styles.card} ${styles.autoCard} ${current === 'auto' ? styles.cardCurrent : ''}`} onClick={() => apply('auto')} aria-pressed={current === 'auto'}>
        <span className={styles.cardName}>{THEME_LABELS.auto}</span>
        <span className={styles.sectionNote}>{current === 'auto' ? '사용 중' : '분류에 맞는 첫 테마로 되돌립니다'}</span>
      </button>

      <h4 className={styles.sectionTitle}>이 작품 분류와 맞는 테마 <span className={styles.sectionNote}>{work?.genre || '분류 없음'}</span></h4>
      {shownRecommended.length > 0 ? (
        <div className={styles.grid}>
          {shownRecommended.map((t) => <ThemeCard key={t} theme={t} isCurrent={current === t} onPick={apply} />)}
        </div>
      ) : (
        <div className={styles.empty}>{recommended.length === 0 ? '이 분류에 맞는 테마가 아직 없어요. 아래 다른 장르에서 골라 보세요.' : '고른 분위기와 맞는 테마가 없어요.'}</div>
      )}

      <h4 className={styles.sectionTitle}>다른 장르 테마</h4>
      {groupByFamily(shownOthers).length === 0 && <div className={styles.empty}>고른 분위기와 맞는 테마가 없어요.</div>}
      {groupByFamily(shownOthers).map(({ family, themes }) => (
        <details key={family} className={styles.details} open={moods.length > 0}>
          <summary>{family} ({themes.length})</summary>
          <div className={styles.grid} style={{ marginTop: 8 }}>
            {themes.map((t) => <ThemeCard key={t} theme={t} isCurrent={current === t} onPick={apply} />)}
          </div>
        </details>
      ))}
    </ModalOverlay>
  );
};

export default ThemeGalleryModal;
