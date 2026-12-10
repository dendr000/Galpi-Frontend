// Copyright (c) dendr000. MIT License.
import { describe, it, expect } from 'vitest';
import { THEME_LABELS } from './genreTheme';
import {
  MOOD_TAGS, THEME_MOODS, getAllThemes, splitThemes, filterByMoods, groupByFamily, pickRandom, getFamilyName, getThemeTitle,
} from './themeCatalog';

describe('themeCatalog', () => {
  it('구현된 모든 테마에 라벨과 분위기 태그가 있다', () => {
    getAllThemes().forEach((t) => {
      expect(THEME_LABELS[t], t).toBeTruthy();
      expect(THEME_MOODS[t]?.length, t).toBeGreaterThan(0);
      THEME_MOODS[t].forEach((m) => expect(MOOD_TAGS).toContain(m));
    });
  });

  it('테마 값은 중복되지 않는다', () => {
    const all = getAllThemes();
    expect(new Set(all).size).toBe(all.length);
  });

  it('분류가 맞는 테마와 다른 장르 테마로 나눈다', () => {
    const { recommended, others } = splitThemes('무협');
    expect(recommended[0]).toBe('wuxia-brush');
    expect(others).not.toContain('wuxia');
    expect(recommended.length + others.length).toBe(getAllThemes().length);
  });

  it('분류가 없거나 모르는 분류면 전부 다른 장르다', () => {
    expect(splitThemes('').recommended).toEqual([]);
    expect(splitThemes('로맨스').others.length).toBe(getAllThemes().length);
  });

  it('분위기 태그를 모두 가진 테마만 남긴다', () => {
    const r = filterByMoods(getAllThemes(), ['동양', '차분']);
    expect(r.length).toBeGreaterThan(0);
    r.forEach((t) => { expect(THEME_MOODS[t]).toEqual(expect.arrayContaining(['동양', '차분'])); });
    expect(filterByMoods(['a'], [])).toEqual(['a']);
    expect(filterByMoods(getAllThemes(), ['동양', '미래'])).toEqual([]);
  });

  it('계열별로 묶는다', () => {
    const g = groupByFamily(['wuxia', 'academy-magic', 'wuxia-ink']);
    expect(g).toEqual([{ family: '무협', themes: ['wuxia', 'wuxia-ink'] }, { family: '아카데미', themes: ['academy-magic'] }]);
    expect(getFamilyName('academy-atlas')).toBe('아카데미');
    expect(getThemeTitle('academy-atlas')).toBe('성도서원');
  });

  it('무작위 추천은 현재 테마를 빼고 중복 없이 n개를 뽑는다', () => {
    const r = pickRandom(getAllThemes(), 'wuxia', 3, () => 0.3);
    expect(r).toHaveLength(3);
    expect(new Set(r).size).toBe(3);
    expect(r).not.toContain('wuxia');
    expect(pickRandom(['a', 'b'], 'a', 3)).toEqual(['b']);
  });
});
