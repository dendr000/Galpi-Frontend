// Copyright (c) dendr000. MIT License.
// 미션 · 시스템창 테마: 글자 대비, 버튼 다섯 상태, 어두운 고정 방침, 조각 파일 존재를 확인한다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { loadTheme, contrast, composite } from './themeContrast';

const MIN = 4.5;
const NAME = 'mission-system';
const SEL = `[data-genre-theme="${NAME}"]`;
const DIR = path.dirname(fileURLToPath(import.meta.url));
const t = loadTheme(NAME, 'light'); // 어두운 고정 테마라 라이트·다크가 같다
const v = (name) => t.color(t.vars[`--sy-${name}`]);

// 글자 색 / 바탕 색 짝 (실제 화면에서 글자가 놓이는 조합)
const PAIRS = [
  ['ink', 'bg'], ['ink', 'shell'], ['ink', 'surface'], ['ink', 'raised'], ['ink', 'quote-bg'],
  ['soft', 'bg'], ['soft', 'shell'], ['soft', 'surface'],
  ['accent', 'bg'], ['accent', 'surface'], ['accent', 'raised'],
  ['accent2', 'surface'], ['success', 'surface'], ['failure', 'surface'], ['warning', 'surface'],
  ['on-accent', 'accent'], ['on-accent', 'focus'],
  ['ink', 'btn'], ['ink', 'btn-hover'], ['accent', 'btn-press'], ['dis-ink', 'dis-bg'],
];

describe('미션 · 시스템창 글자 대비', () => {
  for (const [fg, bg] of PAIRS) {
    it(`${fg} 글자가 ${bg} 바탕 위에서 ${MIN} 이상`, () => {
      expect(v(fg), fg).not.toBeNull();
      expect(v(bg), bg).not.toBeNull();
      expect(contrast(v(fg), v(bg))).toBeGreaterThanOrEqual(MIN);
    });
  }

  it('태그(청색 반투명 바탕 위 청색 글자)와 삭제 버튼 호버(붉은 반투명 바탕 위 붉은 글자)도 기준 이상', () => {
    const surface = v('surface');
    const tag = t.style(`${SEL} .gt-tag`);
    expect(contrast(t.color(tag.color), composite(t.color(tag.background), surface))).toBeGreaterThanOrEqual(MIN);
    const del = t.style(`${SEL} .gt-btn-del:hover`);
    const delBase = t.style(`${SEL} .gt-btn-del`);
    expect(contrast(t.color(delBase.color), composite(t.color(del.background), surface))).toBeGreaterThanOrEqual(MIN);
  });

  it('macro-accent-bg 글자는 기준 이상', () => {
    const s = t.style(`${SEL} .gt-macro-accent-bg`);
    expect(contrast(t.color(s.color), t.color(s.background))).toBeGreaterThanOrEqual(MIN);
  });
});

describe('미션 · 시스템창 버튼 다섯 상태', () => {
  const nav = `${SEL} .gt-quicknav-btn`;
  it('기본·호버·눌림·비활성이 서로 다른 배경을 쓴다', () => {
    const bgs = [nav, `${nav}:hover`, `${nav}:active`, `${nav}:disabled`].map((s) => t.style(s).background);
    expect(bgs.every(Boolean)).toBe(true);
    expect(new Set(bgs).size).toBe(4);
  });
  it('포커스 상태는 밝은 외곽선을 둔다', () => {
    const f = t.style(`${nav}:focus-visible`);
    expect(f.outline).toContain('var(--sy-focus)');
  });
});

describe('미션 · 시스템창 방침', () => {
  const css = fs.readFileSync(path.join(DIR, `${NAME}.css`), 'utf8');
  it('어두운 고정 테마라 [data-theme="dark"] 덮어쓰기를 두지 않는다', () => {
    expect(css.includes('[data-theme="dark"]')).toBe(false);
  });
  it('CSS 가 불러오는 조각 SVG 가 모두 실제로 있다', () => {
    const urls = [...css.matchAll(/url\("\.\.\/\.\.\/\.\.\/assets\/genre\/mission-system\/([\w-]+\.svg)"\)/g)].map((m) => m[1]);
    expect(urls.length).toBeGreaterThan(0);
    for (const f of new Set(urls)) {
      expect(fs.existsSync(path.join(DIR, '../../../assets/genre/mission-system', f)), f).toBe(true);
    }
  });
});
