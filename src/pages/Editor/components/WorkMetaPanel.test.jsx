// Copyright (c) dendr000. MIT License.
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, waitFor, cleanup } from '@testing-library/react';

vi.mock('../../../api/axiosCore', () => ({
  default: { get: vi.fn() },
}));

import api from '../../../api/axiosCore';
import WorkMetaPanel from './WorkMetaPanel';

const work = (creator, meta) => ({ creator, description: `[META_DATA:${JSON.stringify(meta)}]\n본문` });

const WORKS = [
  work('하엣', { charExt: 'webp', coverExt: 'png' }),
  work('하엣', { charExt: 'webp', coverExt: 'png' }),
  work('하엣', { charExt: 'png', coverExt: 'webp' }),
  work('다른작가', { charExt: 'gif', coverExt: 'gif' }),
];

const baseMeta = (over = {}) => ({
  creator: '하엣', genre: '', status: '진행 전', alias: '', coverExt: '', charExt: 'png',
  groupOrderStr: '', imgVariants: [], ...over,
});

// setWorkMeta로 전달된 갱신 함수들을 순서대로 prev에 적용해 최종 결과를 계산한다.
const applyUpdates = (spy, prev) =>
  spy.mock.calls.reduce((acc, [arg]) => (typeof arg === 'function' ? arg(acc) : arg), prev);

const renderPanel = (workMeta) => {
  const setWorkMeta = vi.fn();
  render(<WorkMetaPanel workMeta={workMeta} setWorkMeta={setWorkMeta} />);
  // 제작자 입력칸: 자동완성 목록(datalist)이 연결된 입력칸이라 role이 textbox가 아니라 combobox다.
  const creatorInput = document.querySelector('input[list="creator-suggestions"]');
  return { setWorkMeta, creatorInput };
};

beforeEach(() => {
  api.get.mockReset();
  api.get.mockResolvedValue({ data: WORKS });
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('WorkMetaPanel - 제작자 Tab으로 확장자 자동 적용', () => {
  it('Tab을 누르면 같은 제작자의 최다 캐릭터 확장자와 대문 확장자를 함께 채운다', async () => {
    const { setWorkMeta, creatorInput } = renderPanel(baseMeta());
    fireEvent.keyDown(creatorInput, { key: 'Tab' });
    await waitFor(() => expect(setWorkMeta).toHaveBeenCalled());
    expect(applyUpdates(setWorkMeta, baseMeta())).toMatchObject({ charExt: 'webp', coverExt: 'png' });
  });

  it('이미 골라 둔 대문 확장자는 덮어쓰지 않는다', async () => {
    const { setWorkMeta, creatorInput } = renderPanel(baseMeta({ coverExt: 'gif' }));
    fireEvent.keyDown(creatorInput, { key: 'Tab' });
    await waitFor(() => expect(setWorkMeta).toHaveBeenCalled());
    expect(applyUpdates(setWorkMeta, baseMeta({ coverExt: 'gif' }))).toMatchObject({ charExt: 'webp', coverExt: 'gif' });
  });

  it('캐릭터 확장자는 기존 동작대로 제작자의 최다값으로 맞춘다', async () => {
    const { setWorkMeta, creatorInput } = renderPanel(baseMeta({ charExt: 'gif' }));
    fireEvent.keyDown(creatorInput, { key: 'Tab' });
    await waitFor(() => expect(setWorkMeta).toHaveBeenCalled());
    expect(applyUpdates(setWorkMeta, baseMeta({ charExt: 'gif' })).charExt).toBe('webp');
  });

  it('제작자의 다른 작품에 대문이 하나도 없으면 대문 확장자는 그대로 둔다', async () => {
    api.get.mockResolvedValue({ data: [work('하엣', { charExt: 'webp' })] });
    const { setWorkMeta, creatorInput } = renderPanel(baseMeta());
    fireEvent.keyDown(creatorInput, { key: 'Tab' });
    await waitFor(() => expect(setWorkMeta).toHaveBeenCalled());
    expect(applyUpdates(setWorkMeta, baseMeta())).toMatchObject({ charExt: 'webp', coverExt: '' });
  });

  it('처음 보는 제작자면 아무것도 바꾸지 않는다', async () => {
    const { setWorkMeta, creatorInput } = renderPanel(baseMeta({ creator: '새작가' }));
    fireEvent.keyDown(creatorInput, { key: 'Tab' });
    await waitFor(() => expect(api.get).toHaveBeenCalledWith('/api/works/summary'));
    await new Promise((r) => setTimeout(r, 50));
    expect(setWorkMeta).not.toHaveBeenCalled();
  });

  it('Tab이 아닌 키에서는 동작하지 않는다', async () => {
    const { setWorkMeta, creatorInput } = renderPanel(baseMeta());
    await waitFor(() => expect(api.get).toHaveBeenCalled());
    api.get.mockClear();
    fireEvent.keyDown(creatorInput, { key: 'a' });
    await new Promise((r) => setTimeout(r, 30));
    expect(api.get).not.toHaveBeenCalled();
    expect(setWorkMeta).not.toHaveBeenCalled();
  });

  it('제작자가 비어 있으면 조회하지 않는다', async () => {
    const { creatorInput } = renderPanel(baseMeta({ creator: '' }));
    await waitFor(() => expect(api.get).toHaveBeenCalled());
    api.get.mockClear();
    fireEvent.keyDown(creatorInput, { key: 'Tab' });
    await new Promise((r) => setTimeout(r, 30));
    expect(api.get).not.toHaveBeenCalled();
  });

  it('작품 목록 조회가 실패해도 오류 없이 아무것도 바꾸지 않는다', async () => {
    const { setWorkMeta, creatorInput } = renderPanel(baseMeta());
    await waitFor(() => expect(api.get).toHaveBeenCalled());
    api.get.mockRejectedValue(new Error('down'));
    fireEvent.keyDown(creatorInput, { key: 'Tab' });
    await new Promise((r) => setTimeout(r, 50));
    expect(setWorkMeta).not.toHaveBeenCalled();
  });
});

describe('WorkMetaPanel 등급 설정 칸', () => {
  it('판정 축과 기준표 입력칸이 있고 값이 workMeta 에서 채워진다', () => {
    renderPanel(baseMeta({ ratingAxesStr: '위험도:R', ratingScaleStr: '0:무해' }));
    expect(document.querySelector('textarea[aria-label="등급 판정 축"]').value).toBe('위험도:R');
    expect(document.querySelector('textarea[aria-label="등급 기준표"]').value).toBe('0:무해');
  });

  it('입력하면 setWorkMeta 로 각 필드에 반영한다', () => {
    const { setWorkMeta } = renderPanel(baseMeta());
    fireEvent.change(document.querySelector('textarea[aria-label="등급 판정 축"]'), { target: { value: '유용성:U' } });
    fireEvent.change(document.querySelector('textarea[aria-label="등급 기준표"]'), { target: { value: '1:미미' } });
    expect(setWorkMeta).toHaveBeenNthCalledWith(1, expect.objectContaining({ ratingAxesStr: '유용성:U' }));
    expect(setWorkMeta).toHaveBeenNthCalledWith(2, expect.objectContaining({ ratingScaleStr: '1:미미' }));
  });

  it('workMeta 에 등급 필드가 없는 예전 상태여도 오류 없이 빈 칸으로 그린다', () => {
    renderPanel(baseMeta());
    expect(document.querySelector('textarea[aria-label="등급 판정 축"]').value).toBe('');
  });
});

describe('WorkMetaPanel 여러 값일 때 그룹 표시', () => {
  const select = () => document.querySelector('select[aria-label="여러 값일 때 그룹 표시"]');

  it('선택칸이 있고 모두, 첫 번째만, 마지막만 세 가지를 고를 수 있다', () => {
    renderPanel(baseMeta({ multiGroupMode: 'first' }));
    expect(select().value).toBe('first');
    expect([...select().options].map((o) => o.value)).toEqual(['all', 'first', 'last']);
  });

  it('workMeta 에 값이 없는 예전 상태면 모두(all)로 보인다', () => {
    renderPanel(baseMeta());
    expect(select().value).toBe('all');
  });

  it('고르면 setWorkMeta 로 multiGroupMode 에 반영한다', () => {
    const { setWorkMeta } = renderPanel(baseMeta());
    fireEvent.change(select(), { target: { value: 'last' } });
    expect(setWorkMeta).toHaveBeenCalledWith(expect.objectContaining({ multiGroupMode: 'last' }));
  });
});

describe('WorkMetaPanel 그룹에서 숨길 값', () => {
  const box = () => document.querySelector('textarea[aria-label="그룹에서 숨길 값"]');

  it('입력 칸에 저장된 내용이 보이고, 없는 예전 상태면 빈 칸', () => {
    renderPanel(baseMeta({ groupHideStr: '소속: 1조\n' }));
    expect(box().value).toBe('소속: 1조\n');
    cleanup();
    renderPanel(baseMeta());
    expect(box().value).toBe('');
  });

  it('쓰면 setWorkMeta 로 groupHideStr 에 반영한다', () => {
    const { setWorkMeta } = renderPanel(baseMeta());
    fireEvent.change(box(), { target: { value: '소속: 2조' } });
    expect(setWorkMeta).toHaveBeenCalledWith(expect.objectContaining({ groupHideStr: '소속: 2조' }));
  });
});

describe('WorkMetaPanel avif 확장자', () => {
  it('대문과 캐릭터 확장자 목록에 avif 가 있다', () => {
    renderPanel(baseMeta({ coverExt: 'avif', charExt: 'avif' }));
    const lists = [...document.querySelectorAll('select')].filter((s) => [...s.options].some((o) => o.value === 'webp'));
    expect(lists).toHaveLength(2);
    lists.forEach((s) => {
      expect([...s.options].map((o) => o.value)).toContain('avif');
      expect(s.value).toBe('avif');
    });
  });
});

describe('WorkMetaPanel - 제작자 입력칸을 마우스로 빠져나올 때', () => {
  const renderRerender = (initial) => {
    const setWorkMeta = vi.fn();
    const view = render(<WorkMetaPanel workMeta={initial} setWorkMeta={setWorkMeta} />);
    const input = document.querySelector('input[list="creator-suggestions"]');
    return { setWorkMeta, input, rerender: (m) => view.rerender(<WorkMetaPanel workMeta={m} setWorkMeta={setWorkMeta} />) };
  };

  it('값을 바꾼 뒤 Tab 없이 빠져나와도 확장자를 채운다', async () => {
    const { setWorkMeta, input, rerender } = renderRerender(baseMeta({ creator: '' }));
    fireEvent.focus(input);
    rerender(baseMeta({ creator: '하엣' }));
    fireEvent.blur(input);
    await waitFor(() => expect(setWorkMeta).toHaveBeenCalled());
    expect(applyUpdates(setWorkMeta, baseMeta())).toMatchObject({ charExt: 'webp', coverExt: 'png' });
  });

  it('값을 바꾸지 않고 눌렀다 나오면 건드리지 않는다', async () => {
    const { setWorkMeta, input } = renderRerender(baseMeta());
    fireEvent.focus(input);
    fireEvent.blur(input);
    await new Promise((r) => setTimeout(r, 30));
    expect(setWorkMeta).not.toHaveBeenCalled();
  });
});
