// Copyright (c) dendr000. MIT License.
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act, cleanup } from '@testing-library/react';

vi.mock('../../../api/axiosCore', () => ({ default: { get: vi.fn(), put: vi.fn() } }));

import api from '../../../api/axiosCore';
import ThemeGalleryModal from './ThemeGalleryModal';
import { openThemeGallery } from '../menuBar/menuActions';

const WORK = { id: 3, title: '작품', genre: '무협', description: '본문' };

const open = async () => {
  render(<ThemeGalleryModal />);
  act(() => openThemeGallery('3'));
  await screen.findByText('작품 테마 고르기');
};

describe('ThemeGalleryModal', () => {
  beforeEach(() => {
    api.get.mockReset(); api.put.mockReset();
    api.get.mockResolvedValue({ data: WORK });
    api.put.mockResolvedValue({});
  });

  afterEach(() => cleanup());

  it('열기 전에는 아무것도 그리지 않는다', () => {
    const { container } = render(<ThemeGalleryModal />);
    expect(container.firstChild).toBeNull();
  });

  it('분류가 맞는 테마가 위에, 다른 장르는 접힌 목록에 있다', async () => {
    await open();
    await screen.findByText('무협 · 먹물 붓그림');
    expect(screen.getByText('아카데미 (7)')).toBeTruthy();
  });

  it('테마 카드를 누르면 저장하고 이벤트를 알린다', async () => {
    const heard = vi.fn();
    window.addEventListener('galpi-theme-cycled', heard);
    await open();
    fireEvent.click((await screen.findByText('무협 · 묵향')).closest('button'));
    await waitFor(() => expect(api.put).toHaveBeenCalledTimes(1));
    expect(api.put.mock.calls[0][1].description).toContain('wuxia');
    await waitFor(() => expect(heard).toHaveBeenCalled());
    expect(screen.getByText('사용 중')).toBeTruthy();
    window.removeEventListener('galpi-theme-cycled', heard);
  });

  it('분위기 태그로 거르면 맞는 테마만 남는다', async () => {
    await open();
    await screen.findByText('무협 · 묵향');
    fireEvent.click(screen.getByRole('button', { name: '차분', pressed: false }));
    expect(screen.queryByText('무협 · 묵향')).toBeNull();
    expect(screen.getByText('무협 · 먹물 붓그림')).toBeTruthy();
  });

  it('아무거나 추천을 누르면 추천 3개가 나온다', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: '아무거나 추천' }));
    expect(screen.getByText('이런 건 어때요')).toBeTruthy();
  });

  it('저장이 실패하면 안내 문구를 보여 준다', async () => {
    api.put.mockRejectedValue(new Error('x'));
    await open();
    fireEvent.click((await screen.findByText('무협 · 묵향')).closest('button'));
    expect(await screen.findByRole('alert')).toBeTruthy();
  });
});
