// Copyright (c) dendr000. MIT License.
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, cleanup } from '@testing-library/react';

vi.mock('../../../api/axiosCore', () => ({ default: { get: vi.fn(), put: vi.fn() } }));
import api from '../../../api/axiosCore';
import { useHomeActions } from './useHomeActions';

beforeEach(() => {
  api.get.mockReset();
  api.put.mockReset();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('useHomeActions 진행 상태 바꾸기', () => {
  it('목록의 항목은 본문이 없으므로, 전체 작품을 받아 상태만 바꿔 저장한다(본문이 지워지지 않는다)', async () => {
    const works = [{ id: 7, title: '작품', status: '진행 전', description: '[META_DATA:{}]', metaInfo: {} }];
    const setWorks = vi.fn();
    api.get.mockResolvedValue({ data: { id: 7, title: '작품', status: '진행 전', description: '[META_DATA:{}]\n긴 본문' } });
    api.put.mockResolvedValue({});
    const { result } = renderHook(() => useHomeActions({ works, setWorks }));
    await act(async () => { await result.current.toggleStatus({ stopPropagation() {} }, 7); });
    expect(api.get).toHaveBeenCalledWith('/api/works/7');
    expect(api.put).toHaveBeenCalledWith('/api/works/7', expect.objectContaining({ status: '진행 중', description: '[META_DATA:{}]\n긴 본문' }));
  });

  it('전체 작품을 받지 못하면 저장하지 않는다', async () => {
    const works = [{ id: 7, status: '진행 전' }];
    api.get.mockRejectedValue(new Error('fail'));
    const { result } = renderHook(() => useHomeActions({ works, setWorks: vi.fn() }));
    await act(async () => { await result.current.toggleStatus({ stopPropagation() {} }, 7); });
    expect(api.put).not.toHaveBeenCalled();
  });
});
