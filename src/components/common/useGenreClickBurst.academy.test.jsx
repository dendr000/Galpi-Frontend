// Copyright (c) dendr000. MIT License.
// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useGenreClickBurst } from './useGenreClickBurst';

// 아카데미 5종 커서의 클릭 반응: 종류마다 정해진 요소가 body 에 생기고 시간이 지나면 스스로 사라진다.
const EXPECTED = {
  starlit: { selector: '.gt-burst-star-ring', total: 6 },
  knightmark: { selector: '.gt-burst-knight-stamp', total: 3 },
  ninjamark: { selector: '.gt-burst-knight-stamp.ninja', total: 3 },
  sysmark: { selector: '.gt-burst-knight-stamp.sys', total: 3 },
  atlasmark: { selector: '.gt-burst-knight-stamp.atlas', total: 3 },
  drillmark: { selector: '.gt-burst-knight-stamp.drill', total: 3 },
  twinring: { selector: '.gt-burst-twin-ring', total: 2 },
  sprout: { selector: '.gt-burst-leaf', total: 5 },
  spectrum: { selector: '.gt-burst-spec-dot', total: 6 },
  inkbrush: { selector: '.gt-burst-inkblot', total: 1 },
};

const burstCount = () => document.body.querySelectorAll('[class*="gt-burst"]').length;

describe('useGenreClickBurst - 아카데미 계열', () => {
  let zone;
  beforeEach(() => {
    vi.useFakeTimers();
    zone = document.createElement('div');
    zone.id = 'zone-test';
    document.body.appendChild(zone);
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  for (const [kind, { selector, total }] of Object.entries(EXPECTED)) {
    it(`${kind}: 클릭하면 ${selector} 를 포함해 ${total}개가 생기고 1초 안에 모두 사라진다`, () => {
      renderHook(() => useGenreClickBurst({ kind, zoneId: 'zone-test' }));
      zone.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 120, clientY: 80 }));
      expect(document.body.querySelector(selector)).not.toBeNull();
      expect(burstCount()).toBe(total);
      vi.advanceTimersByTime(1000);
      expect(burstCount()).toBe(0);
    });
  }

  it('sprout: 잎마다 회전 값(--rot)이 사용자 지정 속성으로 들어간다', () => {
    renderHook(() => useGenreClickBurst({ kind: 'sprout', zoneId: 'zone-test' }));
    zone.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 10, clientY: 10 }));
    const leaves = [...document.body.querySelectorAll('.gt-burst-leaf')];
    expect(leaves).toHaveLength(5);
    leaves.forEach((leaf) => {
      expect(leaf.style.getPropertyValue('--rot')).toMatch(/deg$/);
      expect(leaf.style.getPropertyValue('--tx')).toMatch(/px$/);
    });
  });

  it('spectrum: 여섯 점의 배경색이 서로 모두 다르다', () => {
    renderHook(() => useGenreClickBurst({ kind: 'spectrum', zoneId: 'zone-test' }));
    zone.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 10, clientY: 10 }));
    const colors = [...document.body.querySelectorAll('.gt-burst-spec-dot')].map((d) => d.style.background);
    expect(new Set(colors).size).toBe(6);
  });

  it('영역을 벗어난 곳을 누르거나 모르는 종류면 아무것도 만들지 않는다', () => {
    renderHook(() => useGenreClickBurst({ kind: 'nothing', zoneId: 'zone-test' }));
    zone.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(burstCount()).toBe(0);
  });

  it('훅이 사라지면(언마운트) 더 이상 클릭에 반응하지 않는다', () => {
    const { unmount } = renderHook(() => useGenreClickBurst({ kind: 'twinring', zoneId: 'zone-test' }));
    unmount();
    zone.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(burstCount()).toBe(0);
  });
});
