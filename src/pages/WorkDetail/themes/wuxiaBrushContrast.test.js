// Copyright (c) dendr000. MIT License.
import { describe, it, expect } from 'vitest';
import { loadTheme, contrast } from './themeContrast';

const MIN = 4.5;
const NAME = 'wuxia-brush';
const PAIRS = [['ink', 'paper'], ['ink', 'panel'], ['soft', 'paper'], ['soft', 'panel'], ['accent', 'paper'], ['accent', 'panel'], ['accent-ink', 'accent']];

describe('무협 먹물 붓그림 글자 대비', () => {
  for (const mode of ['light', 'dark']) {
    const t = loadTheme(NAME, mode);
    for (const [fg, bg] of PAIRS) {
      it(`${mode}: ${fg} 글자가 ${bg} 바탕 위에서 ${MIN} 이상`, () => {
        const a = t.color(t.vars[`--mb-${fg}`]);
        const b = t.color(t.vars[`--mb-${bg}`]);
        expect(a, `--mb-${fg}`).not.toBeNull();
        expect(b, `--mb-${bg}`).not.toBeNull();
        expect(contrast(a, b)).toBeGreaterThanOrEqual(MIN);
      });
    }
    it(`${mode}: 강조 바탕 위 글자(gt-macro-accent-bg)는 ${MIN} 이상`, () => {
      const s = t.style(`[data-genre-theme="${NAME}"] .gt-macro-accent-bg`);
      const fg = t.color(s.color);
      const bg = t.color(s.background);
      expect(fg).not.toBeNull();
      expect(bg).not.toBeNull();
      expect(contrast(fg, bg)).toBeGreaterThanOrEqual(MIN);
    });
  }
});
