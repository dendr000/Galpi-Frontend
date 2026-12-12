// Copyright (c) dendr000. MIT License.
// 파일 위치: src/domains/work/themeCatalog.js
// 테마 갤러리용 분류표: 테마를 계열(장르)로 묶고, 분위기 태그를 붙이고, 추천 순서를 만든다.
// 새 테마를 만들면 genreTheme.js 의 그룹·라벨과 함께 여기 THEME_MOODS 에도 한 줄 추가한다.
import { GENRE_THEME_GROUPS, THEME_LABELS, getThemeCycle } from './genreTheme';

export const MOOD_TAGS = ['차분', '강렬', '동양', '서양', '현대', '미래', '공포'];

// 테마 값 -> 분위기 태그
export const THEME_MOODS = {
  wuxia: ['동양', '강렬'], 'wuxia-ink': ['동양', '차분'], 'wuxia-blood': ['동양', '강렬', '공포'],
  'wuxia-ascend': ['동양', '강렬'], 'wuxia-brush': ['동양', '차분'],
  'cyberpunk-neon': ['미래', '강렬'], 'cyberpunk-terminal': ['미래', '차분'], 'cyberpunk-graffiti': ['현대', '강렬'],
  'apocalypse-rad': ['현대', '강렬', '공포'], 'apocalypse-infect': ['현대', '공포'], 'apocalypse-camp': ['현대', '차분'],
  'hero-comic': ['현대', '강렬'], 'hero-hud': ['미래', '강렬'], 'hero-urban': ['현대', '차분'],
  'hunter-gate': ['현대', '미래', '강렬'], 'hunter-hologram': ['미래', '차분'],
  'joseon-talisman': ['동양', '강렬'], 'joseon-shrine': ['동양', '차분'], 'joseon-lantern': ['동양', '공포'],
  'horror-archive': ['현대', '공포', '차분'], 'horror-store': ['현대', '공포'], 'horror-corridor': ['현대', '공포'],
  'academy-magic': ['서양', '차분'], 'academy-knight': ['서양', '차분'], 'academy-twin': ['서양', '차분'],
  'academy-species': ['서양', '강렬'], 'academy-ability': ['현대', '강렬'], 'academy-drill': ['서양', '차분'],
  'academy-atlas': ['서양', '차분'],
  'ninja-moon': ['동양', '차분'],
  'mission-system': ['현대', '미래', '차분'],
};

// 계열 이름은 테마 라벨의 " · " 앞부분("무협", "아카데미" ...)을 쓴다.
export const getFamilyName = (theme) => (THEME_LABELS[theme] || '').split(' · ')[0] || '기타';
export const getThemeTitle = (theme) => (THEME_LABELS[theme] || theme).split(' · ').slice(1).join(' · ') || THEME_LABELS[theme] || theme;

// 구현된 모든 테마(자동 제외), 그룹 정의 순서대로
export const getAllThemes = () => GENRE_THEME_GROUPS.flatMap((g) => g.themes);

// 이 작품 분류와 맞는 테마(추천) 와, 나머지(다른 장르) 로 나눈다.
export const splitThemes = (genreString) => {
  const recommended = getThemeCycle(genreString).filter((t) => t !== 'auto');
  const set = new Set(recommended);
  return { recommended, others: getAllThemes().filter((t) => !set.has(t)) };
};

// 선택한 분위기 태그를 모두 가진 테마만 남긴다(선택이 없으면 그대로).
export const filterByMoods = (themes, moods) => {
  if (!moods || moods.length === 0) return themes;
  return themes.filter((t) => moods.every((m) => (THEME_MOODS[t] || []).includes(m)));
};

// 다른 장르 테마를 계열별로 묶는다 -> [{ family, themes }]
export const groupByFamily = (themes) => {
  const map = new Map();
  themes.forEach((t) => {
    const f = getFamilyName(t);
    if (!map.has(f)) map.set(f, []);
    map.get(f).push(t);
  });
  return [...map.entries()].map(([family, list]) => ({ family, themes: list }));
};

// "아무거나 추천": 후보에서 현재 테마를 뺀 뒤 무작위 n개(중복 없음). rand 는 시험용으로 바꿀 수 있다.
export const pickRandom = (themes, current, n = 3, rand = Math.random) => {
  const pool = themes.filter((t) => t !== current);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n);
};
