// Copyright (c) dendr000. MIT License.
import { describe, it, expect } from 'vitest';
import { loadTheme, contrast } from './themeContrast';

const MIN = 4.5;

// 테마마다 "글자 색 변수 / 바탕 색 변수" 짝. 실제 화면에서 글자가 놓이는 조합만 적는다.
const PAIRS = {
  'academy-magic': ['--am', [['ink', 'bg'], ['ink', 'bg2'], ['soft', 'bg'], ['soft', 'bg2'], ['accent', 'bg'], ['accent', 'bg2'], ['accent-ink', 'accent']]],
  'academy-knight': ['--ak', [['ink', 'bg'], ['ink', 'panel'], ['soft', 'bg'], ['soft', 'panel'], ['gold-text', 'panel'], ['navy-ink', 'navy']]],
  'academy-twin': ['--at', [['ink', 'bg'], ['ink', 'panel'], ['soft', 'panel'], ['teal', 'panel'], ['rose', 'panel'], ['ink', 'teal-soft'], ['ink', 'rose-soft'], ['dark-ink', 'dark']]],
  'academy-species': ['--as', [['ink', 'bg'], ['ink', 'panel'], ['soft', 'panel'], ['soft', 'sage-soft'], ['sage', 'panel'], ['elf', 'panel'], ['beast', 'panel'], ['dwarf', 'panel'], ['dragon', 'panel'], ['other', 'panel'], ['head-ink', 'sage']]],
  'academy-drill': ['--dr', [['ink', 'bg'], ['ink', 'panel'], ['soft', 'bg'], ['soft', 'panel'], ['teal', 'bg'], ['teal', 'panel'], ['hero-ink', 'hero'], ['lime-ink', 'lime']]],
  'academy-atlas': ['--at2', [['ink', 'bg'], ['ink', 'panel'], ['ink', 'alt'], ['soft', 'bg'], ['soft', 'panel'], ['soft', 'alt'], ['primary', 'bg'], ['primary', 'panel'], ['primary', 'alt'], ['primary-ink', 'primary']]],
  'ninja-moon': ['--nj', [['ink', 'bg'], ['ink', 'surface'], ['ink', 'subtle'], ['ink', 'thead'], ['ink', 'stripe'], ['ink', 'chip'], ['ink', 'btn'], ['ink', 'btn-hover'], ['soft', 'bg'], ['soft', 'surface'], ['soft', 'subtle'], ['muted', 'surface'], ['primary', 'surface'], ['primary', 'subtle'], ['accent', 'surface'], ['header-ink', 'header'], ['primary-ink', 'primary']]],
  'academy-ability': ['--ab', [['ink', 'bg'], ['ink', 'panel'], ['soft', 'panel'], ['soft', 'bg'], ['accent', 'panel'], ['ink', 'accent-soft'], ['accent-ink', 'accent']]],
};

describe('아카데미 테마 5종 글자 대비', () => {
  for (const [name, [prefix, pairs]] of Object.entries(PAIRS)) {
    for (const mode of ['light', 'dark']) {
      const t = loadTheme(name, mode);
      for (const [fg, bg] of pairs) {
        it(`${name} ${mode}: ${fg} 글자가 ${bg} 바탕 위에서 ${MIN} 이상`, () => {
          const a = t.color(t.vars[`${prefix}-${fg}`]);
          const b = t.color(t.vars[`${prefix}-${bg}`]);
          expect(a, `${prefix}-${fg}`).not.toBeNull();
          expect(b, `${prefix}-${bg}`).not.toBeNull();
          expect(contrast(a, b)).toBeGreaterThanOrEqual(MIN);
        });
      }
    }
  }
});

describe('아카데미 테마 macro-accent-bg 글자 대비', () => {
  for (const name of Object.keys(PAIRS)) {
    for (const mode of ['light', 'dark']) {
      it(`${name} ${mode}: 강조 바탕 위 글자는 ${MIN} 이상`, () => {
        const t = loadTheme(name, mode);
        const sel = `[data-genre-theme="${name}"] .gt-macro-accent-bg`;
        const s = t.style(sel);
        const fg = t.color(s.color);
        const bg = t.color(s.background);
        expect(fg, `${sel} color`).not.toBeNull();
        expect(bg, `${sel} background`).not.toBeNull();
        expect(contrast(fg, bg)).toBeGreaterThanOrEqual(MIN);
      });
    }
  }
});

describe('아카데미 테마 모드 방침', () => {
  it('다섯 테마 모두 다크 모드 변수 덮어쓰기를 가진다(양쪽 대응)', () => {
    for (const name of Object.keys(PAIRS)) {
      const light = loadTheme(name, 'light').vars;
      const dark = loadTheme(name, 'dark').vars;
      const prefix = PAIRS[name][0];
      expect(dark[`${prefix}-bg`], name).not.toBe(light[`${prefix}-bg`]);
    }
  });
});
