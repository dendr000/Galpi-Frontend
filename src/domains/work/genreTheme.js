// 파일 위치: src/domains/work/genreTheme.js
// 작품 분류(genre) 문자열을 보고, 순환 가능한 테마 후보 목록을 만들고 최종 적용 테마를 판별한다.
// 테마는 CSS에서 [data-genre-theme="..."] 속성 선택자로 소비된다.
// 작가가 GNB 팔레트 버튼으로 직접 고른 테마(themeOverride)가 있으면 장르 자동 추천보다 우선한다.
import api from '../../api/axiosCore';
import { extractMeta, buildMetaStr } from '../../utils/markdownParser';

// 분류 키워드 그룹 → 그 키워드가 하나라도 있으면 순환 후보에 들어가는 테마 값 목록.
// 새 테마를 실제로 구현하면 여기 themes 배열에 한 줄만 추가하면 팔레트 순환에 자동으로 들어간다.
export const GENRE_THEME_GROUPS = [
  { keywords: ['무협', '무림', '강호'], themes: ['wuxia-brush', 'wuxia', 'wuxia-ink', 'wuxia-blood', 'wuxia-ascend'] },
  { keywords: ['사이버펑크', '사펑', 'SF'], themes: ['cyberpunk-neon', 'cyberpunk-terminal', 'cyberpunk-graffiti'] },
  { keywords: ['아포칼립스', '포스트아포칼립스', '좀비', '생존'], themes: ['apocalypse-rad', 'apocalypse-infect', 'apocalypse-camp'] },
  { keywords: ['히어로', '영웅'], themes: ['hero-comic', 'hero-hud', 'hero-urban'] },
  { keywords: ['헌터', '초능력', '이능력', '현대판타지'], themes: ['hunter-gate', 'hunter-hologram'] },
  // 괴담은 아직 뺐다 — 더 무서운 전용 변형을 나중에 따로 만들 예정이라 일부러 보류.
  { keywords: ['요괴', '주술', '퇴마', '동양판타지', '귀신'], themes: ['joseon-talisman', 'joseon-shrine', 'joseon-lantern'] },
  { keywords: ['괴담', '이상현상', '괴이'], themes: ['horror-archive', 'horror-store', 'horror-corridor'] },
  // 아카데미(학원) 판타지 — 첫 테마(마법)가 자동 추천이다. 기사·쌍탑·이종족·이능은 팔레트 버튼으로 고른다.
  { keywords: ['아카데미', '마법학원', '마법학교', '학원판타지'], themes: ['academy-magic', 'academy-knight', 'academy-twin', 'academy-species', 'academy-ability', 'academy-drill', 'academy-atlas'] },
  // 닌자(시노비) — 월영 하나로 시작. 분류에 '닌자'가 들어가면 자동 추천된다.
  { keywords: ['닌자', '시노비', '쿠노이치', '인술'], themes: ['ninja-moon'] },
  // 미션·퀘스트 — 눈앞에 뜨는 시스템창. 분류에 '미션'이나 '퀘스트' 등이 들어가면 자동 추천된다.
  { keywords: ['미션', '퀘스트', '의뢰', '업적', '시스템', '시스템물'], themes: ['mission-system'] },
];

export const THEME_LABELS = {
  auto: '자동(분류 추천)',
  wuxia: '무협 · 묵향',
  'wuxia-ink': '무협 · 묵화',
  'wuxia-blood': '무협 · 혈로',
  'wuxia-ascend': '무협 · 등선',
  'wuxia-brush': '무협 · 먹물 붓그림',
  'cyberpunk-neon': '사이버펑크 · 네온 메가시티',
  'cyberpunk-terminal': '사이버펑크 · 터미널 해커',
  'cyberpunk-graffiti': '사이버펑크 · 크롬 그래피티',
  'apocalypse-rad': '아포칼립스 · 핵진',
  'apocalypse-infect': '아포칼립스 · 역병',
  'apocalypse-camp': '아포칼립스 · 잔불',
  'hero-comic': '히어로 · 코믹스 팝아트',
  'hero-hud': '히어로 · 홀로그래픽 파워슈트',
  'hero-urban': '히어로 · 도심의 히어로',
  'hunter-gate': '헌터 · 게이트 시스템',
  'hunter-hologram': '헌터 · 라이트 홀로그램',
  'joseon-talisman': '조선 무속 · 부적당',
  'joseon-shrine': '조선 무속 · 성황당',
  'joseon-lantern': '조선 무속 · 저승길',
  'horror-archive': '괴담 · 채록실',
  'horror-store': '괴담 · 자정의 편의점',
  'horror-corridor': '괴담 · 이면의 복도',
  'academy-magic': '아카데미 · 별빛 서가',
  'academy-knight': '아카데미 · 철익 기사원',
  'academy-twin': '아카데미 · 쌍탑 연합',
  'academy-species': '아카데미 · 다종 공존',
  'academy-ability': '아카데미 · 이능 발현',
  'academy-drill': '아카데미 · 철익 훈련록',
  'academy-atlas': '아카데미 · 성도서원',
  'ninja-moon': '닌자 · 월영',
  'mission-system': '미션 · 시스템창',
};

// 이 작품 분류에서 순환 가능한 테마 값 목록 ('auto' 포함, 매칭 없으면 빈 배열)
export const getThemeCycle = (genreString) => {
  if (!genreString) return [];
  const tags = genreString.split(',').map(g => g.trim()).filter(Boolean);
  const matched = [];
  GENRE_THEME_GROUPS.forEach(group => {
    if (tags.some(tag => group.keywords.includes(tag))) matched.push(...group.themes);
  });
  if (matched.length === 0) return [];
  return ['auto', ...matched];
};

// 장르만으로 자동 추천되는 테마 (그룹의 첫 번째 테마)
export const detectGenreTheme = (genreString) => {
  const cycle = getThemeCycle(genreString);
  return cycle.length > 1 ? cycle[1] : null;
};

// 최종적으로 적용할 테마: 수동 지정(override)이 있으면 그걸 쓰고, 없거나 'auto'면 장르 추천값을 쓴다.
export const resolveGenreTheme = (genreString, override) => {
  if (override && override !== 'auto') return override;
  return detectGenreTheme(genreString);
};

// 작품의 테마를 지정한 값으로 바꾸고 서버에 저장한다('auto' 면 수동 지정을 지운다).
export const setWorkTheme = async (work, theme) => {
  const parsed = extractMeta(work.description || '');
  const newMeta = { ...parsed.meta };
  if (!theme || theme === 'auto') delete newMeta.themeOverride;
  else newMeta.themeOverride = theme;
  const newDescription = buildMetaStr(parsed.clean, newMeta);

  await api.put(`/api/works/${work.id}`, { ...work, description: newDescription });
  return { theme: theme || 'auto', description: newDescription };
};

// 현재 작품에 수동 지정된 테마('auto' 면 지정 없음)
export const getCurrentThemeOverride = (work) => extractMeta(work.description || '').meta.themeOverride || 'auto';

// 상단 메뉴의 "작품 테마 바꾸기"가 쓰던 순환: 현재 work의 분류에서 순환 가능한 다음 테마로 넘기고 저장한다.
// 순환 후보가 없으면 null을 반환(호출 측에서 "이 작품엔 테마가 없음" 안내용으로 사용).
export const cycleWorkTheme = async (work) => {
  const cycle = getThemeCycle(work.genre);
  if (cycle.length === 0) return null;

  const current = getCurrentThemeOverride(work);
  const idx = cycle.indexOf(current);
  const next = cycle[(idx === -1 ? 0 : idx + 1) % cycle.length];
  return setWorkTheme(work, next);
};
