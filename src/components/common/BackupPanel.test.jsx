// Copyright (c) dendr000. MIT License.
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';

const apiMock = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('../../api/axiosCore', () => ({ default: apiMock }));

import BackupPanel from './BackupPanel';

const state = (over = {}) => ({ lastAt: '2026-12-23T17:09:08', count: 1, dirs: ['D:\\가짜'], lastError: null, ...over });
beforeEach(() => { apiMock.get.mockReset(); apiMock.post.mockReset(); });
afterEach(cleanup);

describe('백업 탭', () => {
  it('마지막 백업 시각과 저장 위치를 보여 준다', async () => {
    apiMock.get.mockResolvedValue({ data: state() });
    render(<BackupPanel />);
    expect(await screen.findByText('2026-12-23 17:09 (보관 1개)')).toBeTruthy();
    expect(screen.getByText('D:\\가짜')).toBeTruthy();
  });

  it('지금 백업을 누르면 새 상태로 바뀐다', async () => {
    apiMock.get.mockResolvedValue({ data: state({ lastAt: null, count: 0 }) });
    apiMock.post.mockResolvedValue({ data: state() });
    render(<BackupPanel />);
    await screen.findByText('아직 없음');
    fireEvent.click(screen.getByText('지금 백업'));
    expect(await screen.findByText('2026-12-23 17:09 (보관 1개)')).toBeTruthy();
  });

  it('백업이 실패하면 서버가 보낸 이유를 알린다', async () => {
    apiMock.get.mockResolvedValue({ data: state() });
    apiMock.post.mockRejectedValue({ response: { data: state({ lastError: '백업 프로그램이 없습니다' }) } });
    render(<BackupPanel />);
    fireEvent.click(screen.getByText('지금 백업'));
    expect((await screen.findByRole('alert')).textContent).toBe('백업 프로그램이 없습니다');
  });

  it('서버와 연결되지 않으면 확인하지 못했다고 알린다', async () => {
    apiMock.get.mockRejectedValue(new Error('끊김'));
    render(<BackupPanel />);
    expect(await screen.findByText('확인하지 못함')).toBeTruthy();
  });
});
