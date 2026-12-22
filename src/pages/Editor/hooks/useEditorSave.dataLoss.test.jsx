// Copyright (c) dendr000. MIT License.
// @vitest-environment jsdom
// 편집기에서 글이나 설정, 문서 위치를 잃지 않는지: 하위 문서의 부모 유지, 비운 설정 지우기, 편집 직후 나가기.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';

const apiMock = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), post: vi.fn() }));
vi.mock('../../../api/axiosCore', () => ({ default: apiMock }));

import { useEditorData } from './useEditorData';

const WORK_META = { overview: '개요', imgVariants: ['A', 'B'], _groupOrder: { 소속: ['가', '나'] }, coverY: 30 };
let page;

beforeEach(() => {
  page = { id: 7, workId: 5, parentId: 3, title: '하위', content: '처음 글' };
  Object.values(apiMock).forEach((f) => f.mockReset());
  apiMock.get.mockImplementation(async (url) => {
    if (url === '/api/wikipages/7') return { data: { ...page } };
    if (url === '/api/works/5') {
      return { data: { id: 5, title: '작품', description: `[META_DATA:${JSON.stringify(WORK_META)}]\n본문` } };
    }
    return { data: [] };
  });
  apiMock.put.mockImplementation(async (url, body) => { if (url === '/api/wikipages/7') page = { ...page, ...body }; return { data: body }; });
});
afterEach(cleanup);

const open = async (query) => {
  const view = renderHook(() => ({ ed: useEditorData(), path: useLocation().pathname }), {
    wrapper: ({ children }) => <MemoryRouter initialEntries={[`/edit?${query}`]}>{children}</MemoryRouter>,
  });
  await waitFor(() => expect(view.result.current.ed.loading).toBe(false));
  return view;
};
const PAGE = 'type=page&action=edit&workId=5&id=7';
const WORK = 'type=work&action=edit&id=5';
const savedMeta = () => JSON.parse(apiMock.put.mock.calls[0][1].description.split('\n')[0].replace(/^\[META_DATA:/, '').replace(/\]$/, ''));

describe('하위 문서의 위치', () => {
  it('자동 저장해도 부모 문서가 유지된다', async () => {
    const { result } = await open(PAGE);
    await act(async () => { await result.current.ed.handleSave(true); });
    expect(apiMock.put.mock.calls[0][1].parentId).toBe(3);
  });

  it('맨 위 문서는 부모 없이 저장한다', async () => {
    page.parentId = null;
    const { result } = await open(PAGE);
    await act(async () => { await result.current.ed.handleSave(true); });
    expect(apiMock.put.mock.calls[0][1].parentId ?? null).toBe(null);
  });
});

describe('작품 설정 비우기', () => {
  it('그룹 순서와 이미지 변형을 모두 비우면 저장값에서도 사라지고 다른 설정은 남는다', async () => {
    const { result } = await open(WORK);
    act(() => result.current.ed.setWorkMeta((m) => ({ ...m, groupOrderStr: '', imgVariants: [''] })));
    await act(async () => { await result.current.ed.handleSave(true); });
    const meta = savedMeta();
    expect(meta).not.toHaveProperty('_groupOrder');
    expect(meta).not.toHaveProperty('imgVariants');
    expect(meta.coverY).toBe(30);
  });

  it('건드리지 않으면 그대로 남는다', async () => {
    const { result } = await open(WORK);
    await act(async () => { await result.current.ed.handleSave(true); });
    expect(savedMeta()).toMatchObject({ _groupOrder: { 소속: ['가', '나'] }, imgVariants: ['A', 'B'] });
  });
});

describe('편집 직후 나가기', () => {
  it('자동 저장 전에 다른 화면으로 가도(화면이 사라져도) 마지막 글을 저장한다', async () => {
    const view = await open(PAGE);
    act(() => view.result.current.ed.setRawText('새 글'));
    view.unmount();
    await waitFor(() => expect(page.content).toBe('새 글'));
  });

  it('돌아가기는 저장이 끝난 뒤에 이동한다', async () => {
    const { result } = await open(PAGE);
    let finish;
    apiMock.put.mockImplementation(() => new Promise((r) => { finish = () => r({ data: {} }); }));
    act(() => result.current.ed.setRawText('새 글'));
    act(() => { result.current.ed.handleGoBack(); });
    await waitFor(() => expect(apiMock.put).toHaveBeenCalledTimes(1));
    expect(result.current.path).toBe('/edit');
    await act(async () => finish());
    await waitFor(() => expect(result.current.path).toBe('/work/5'));
    expect(apiMock.put).toHaveBeenCalledTimes(1);
  });

  it('저장에 실패하면 머무르고, 한 번 더 누르면 나간다', async () => {
    const { result } = await open(PAGE);
    apiMock.put.mockRejectedValue(new Error('끊김'));
    act(() => result.current.ed.setRawText('새 글'));
    await act(async () => { await result.current.ed.handleGoBack(); });
    expect(result.current.path).toBe('/edit');
    expect(result.current.ed.saveStatus).toBe('leave-blocked');
    await act(async () => { await result.current.ed.handleGoBack(); });
    expect(result.current.path).toBe('/work/5');
  });

  it('돌아가기가 저장하는 사이에 더 쓴 글도 저장한다', async () => {
    const { result } = await open(PAGE);
    act(() => result.current.ed.setRawText('새 글'));
    let first = true;
    apiMock.put.mockImplementation(async (url, body) => {
      if (first) { first = false; await new Promise((r) => { setTimeout(r, 30); }); }
      page = { ...page, ...body };
      return { data: body };
    });
    act(() => { result.current.ed.handleGoBack(); });
    act(() => result.current.ed.setRawText('새 글 더'));
    await waitFor(() => expect(result.current.path).toBe('/work/5'));
    cleanup(); // 실제 앱에서는 경로가 바뀌며 편집기가 사라진다
    await waitFor(() => expect(page.content).toBe('새 글 더'));
  });

  it('열어만 보고 나가면 저장하지 않는다', async () => {
    const view = await open(WORK);
    await act(async () => { await view.result.current.ed.handleGoBack(); });
    view.unmount();
    await act(async () => {});
    expect(apiMock.put).not.toHaveBeenCalled();
  });

  it('나가자마자 다시 열면 저장이 끝난 새 글을 불러온다', async () => {
    const view = await open(PAGE);
    act(() => view.result.current.ed.setRawText('새 글'));
    view.unmount();
    const again = await open(PAGE);
    expect(again.result.current.ed.rawText).toBe('새 글');
  });
});
