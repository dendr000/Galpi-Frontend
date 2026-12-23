// Copyright (c) dendr000. MIT License.
import { describe, it, expect } from 'vitest';
import { keepUnsentMemos, selectionMemo } from './selectionMemo';

describe('선택 문구 메모', () => {
  it('긴 제목은 줄이고, 태그 글자는 글자 그대로 남기며 줄바꿈을 지킨다', () => {
    const m = selectionMemo('<b>굵게</b>\n다음 줄입니다 정말로');
    expect(m.title.endsWith('...')).toBe(true);
    expect(m.content).toBe('&lt;b&gt;굵게&lt;/b&gt;<br>다음 줄입니다 정말로');
    expect(m.id).toBeUndefined();
  });

  it('서버에 없는 새 메모와 옛 선택 메모는 지키고, 서버에서 지운 메모는 뺀다', () => {
    const local = [{ id: 'local_1' }, { id: 1798000000000, title: '선택' }, { id: 5 }, { id: 6 }];
    expect(keepUnsentMemos(local, [{ id: 5 }])).toEqual([{ id: 'local_1' }, { id: 'local_1798000000000', title: '선택' }]);
  });
});
