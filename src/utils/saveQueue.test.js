// Copyright (c) dendr000. MIT License.
import { describe, it, expect } from 'vitest';
import { enqueueSave, waitForSaves } from './saveQueue';

const later = (ms, fn) => () => new Promise((r) => { setTimeout(() => { fn(); r(); }, ms); });

describe('saveQueue', () => {
  it('먼저 넣은 저장이 느려도 넣은 순서대로 끝난다', async () => {
    const log = [];
    enqueueSave(later(20, () => log.push('옛 글')));
    enqueueSave(later(0, () => log.push('새 글')));
    await waitForSaves();
    expect(log).toEqual(['옛 글', '새 글']);
  });

  it('앞 저장이 실패해도 다음 저장은 실행된다', async () => {
    const failed = enqueueSave(async () => { throw new Error('실패'); });
    await expect(failed).rejects.toThrow('실패');
    await expect(enqueueSave(async () => '성공')).resolves.toBe('성공');
  });

  it('저장이 끝나지 않으면 정한 시간까지만 기다린다', async () => {
    let finish;
    enqueueSave(() => new Promise((r) => { finish = r; }));
    await waitForSaves(10);
    finish();
    await waitForSaves();
  });
});
