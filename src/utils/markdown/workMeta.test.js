// Copyright (c) dendr000. MIT License.
import { describe, it, expect, vi } from 'vitest';
import { readWork, workFields } from './workMeta';

describe('작품 설정 읽고 쓰기', () => {
  it('설정은 meta 칸에서, 본문은 description 에서 읽는다', () => {
    expect(readWork({ meta: '{"alias":"가"}', description: ' 본문 ' })).toEqual({ meta: { alias: '가' }, clean: '본문' });
  });

  it('본문에 적힌 META 글자는 설정으로 보지 않고 그대로 둔다', () => {
    const text = '[META_DATA:{"alias":"예시"}]\n설명';
    expect(readWork({ meta: '{}', description: text })).toEqual({ meta: {}, clean: text });
  });

  it('아직 옮기지 않은 작품은 본문 첫 줄에서 읽는다', () => {
    expect(readWork({ meta: null, description: '[META_DATA:{"alias":"가"}]\n본문' })).toEqual({ meta: { alias: '가' }, clean: '본문' });
  });

  it('값이 없거나 깨져도 멈추지 않는다', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(readWork(undefined)).toEqual({ meta: {}, clean: '' });
    expect(readWork({ meta: 'null', description: null })).toEqual({ meta: {}, clean: '' });
    expect(readWork({ meta: '{깨짐', description: '본문' })).toEqual({ meta: {}, clean: '본문' });
  });

  it('쓰고 다시 읽으면 같다', () => {
    const meta = { overview: '[대괄호]\n줄바꿈', _groupOrder: { 관계: ['연인'] } };
    expect(readWork(workFields(meta, '본문'))).toEqual({ meta, clean: '본문' });
    expect(workFields(null, null)).toEqual({ meta: '{}', description: '' });
  });
});
