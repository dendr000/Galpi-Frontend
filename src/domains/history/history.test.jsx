// Copyright (c) dendr000. MIT License.
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';

const apiMock = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), delete: vi.fn() }));
vi.mock('../../api/axiosCore', () => ({ default: apiMock }));

import ConfirmModal from '../../components/common/ConfirmModal';
import HistoryButton from './HistoryButton';
import HistoryModal from './HistoryModal';
import TrashPanel from './TrashPanel';
import { previewText } from './snapshotText';

const entry = (id, over = {}) => ({ id, type: 'PAGE', targetId: 5, workId: 9, title: `문서 ${id}`, summary: '', createdAt: `2026-12-2${id}T10:00:00`, ...over });

beforeEach(() => Object.values(apiMock).forEach((f) => f.mockReset()));
afterEach(cleanup);

describe('previewText', () => {
  it('작품은 개요와 본문, 하위 문서는 본문만 보여 준다', () => {
    expect(previewText('WORK', { description: '[META_DATA:{"overview":"개요"}]\n본문' })).toBe('개요\n\n본문');
    expect(previewText('PAGE', { content: null })).toBe('');
  });
  it('캐릭터는 한글 속성과 상세 글을 보여 주고, 두 번 감싼 자료와 깨진 자료도 견딘다', () => {
    const props = { 소속: '가짜단', themeColor: '#fff', pageBody: { rawText: '상세' } };
    expect(previewText('CHARACTER', { age: '20', dynamic_properties: JSON.stringify(JSON.stringify(props)) })).toBe('나이: 20\n소속: 가짜단\n\n상세');
    expect(previewText('CHARACTER', { dynamic_properties: '{깨짐' })).toBe('');
  });
});

describe('ConfirmModal', () => {
  it('확인 버튼에 커서가 있어 Enter 한 번으로 확인되고, Esc 는 취소다', async () => {
    render(<ConfirmModal />);
    let p = window.openConfirmModal('지울까요?', '삭제');
    const ok = await screen.findByText('삭제');
    expect(document.activeElement).toBe(ok);
    fireEvent.click(ok);
    expect(await p).toBe(true);
    p = window.openConfirmModal('지울까요?', '삭제');
    fireEvent.keyDown(await screen.findByText('삭제'), { key: 'Escape' });
    expect(await p).toBe(false);
  });
});

describe('수정 이력 창', () => {
  const setup = () => {
    apiMock.get.mockImplementation(async (url) => url === '/api/history'
      ? { data: [entry(3), entry(2)] }
      : { data: { entry: entry(Number(url.split('/').pop())), row: { content: `내용 ${url.split('/').pop()}` } } });
  };

  it('가장 최근 이력을 먼저 보여 주고, 고른 것으로 되돌린다', async () => {
    setup();
    apiMock.post.mockResolvedValue({});
    const onRestored = vi.fn();
    render(<><ConfirmModal /><HistoryModal type="PAGE" targetId={5} title="문서" onClose={() => {}} onRestored={onRestored} /></>);
    await waitFor(() => expect(screen.getByTestId('history-text').textContent).toBe('내용 3'));
    fireEvent.click(screen.getByText('2026-12-22 10:00'));
    await waitFor(() => expect(screen.getByTestId('history-text').textContent).toBe('내용 2'));
    fireEvent.click(screen.getByText('이 내용으로 되돌리기'));
    fireEvent.click(await screen.findByText('되돌리기'));
    await waitFor(() => expect(onRestored).toHaveBeenCalled());
    expect(apiMock.post).toHaveBeenCalledWith('/api/history/2/restore');
  });

  it('되돌리지 못하면 이유를 보여 주고 창을 그대로 둔다', async () => {
    setup();
    apiMock.post.mockRejectedValue({ response: { data: { message: '지워진 문서입니다' } } });
    const onRestored = vi.fn();
    render(<><ConfirmModal /><HistoryModal type="PAGE" targetId={5} title="문서" onClose={() => {}} onRestored={onRestored} /></>);
    fireEvent.click(await screen.findByText('이 내용으로 되돌리기'));
    fireEvent.click(await screen.findByText('되돌리기'));
    expect((await screen.findByRole('alert')).textContent).toBe('지워진 문서입니다');
    expect(onRestored).not.toHaveBeenCalled();
  });

  it('버튼으로 열고 Esc 로 닫으며, 이력이 없으면 안내한다', async () => {
    apiMock.get.mockResolvedValue({ data: [] });
    render(<HistoryButton type="PAGE" targetId={5} title="문서" />);
    fireEvent.click(screen.getByText('이력'));
    expect(await screen.findByText(/아직 이력이 없습니다/)).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('휴지통', () => {
  it('되살리면 목록에서 빠지고 작품을 열 수 있다', async () => {
    apiMock.get.mockResolvedValue({ data: [entry(3), entry(2)] });
    apiMock.post.mockResolvedValue({ data: { workId: 9 } });
    render(<TrashPanel />);
    fireEvent.click((await screen.findAllByText('되살리기'))[0]);
    expect(await screen.findByText('작품 열기')).toBeTruthy();
    expect(apiMock.post).toHaveBeenCalledWith('/api/trash/3/restore');
    expect(screen.queryByText('문서 3')).toBeNull();
    expect(screen.getByText('문서 2')).toBeTruthy();
  });

  it('되살리지 못하면 이유를 보여 주고 목록에 남긴다', async () => {
    apiMock.get.mockResolvedValue({ data: [entry(3)] });
    apiMock.post.mockRejectedValue({ response: { data: { message: '작품을 먼저 되살리세요.' } } });
    render(<TrashPanel />);
    fireEvent.click(await screen.findByText('되살리기'));
    expect((await screen.findByRole('alert')).textContent).toBe('작품을 먼저 되살리세요.');
    expect(screen.getByText('문서 3')).toBeTruthy();
  });

  it('완전히 지우기 전에 묻고, 취소하면 지우지 않는다', async () => {
    apiMock.get.mockResolvedValue({ data: [entry(3)] });
    apiMock.delete.mockResolvedValue({});
    render(<><ConfirmModal /><TrashPanel /></>);
    fireEvent.click(await screen.findByText('휴지통 비우기'));
    fireEvent.click(await screen.findByText('취소'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(apiMock.delete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('휴지통 비우기'));
    fireEvent.click(await screen.findByText('모두 삭제'));
    expect(await screen.findByText('휴지통이 비어 있습니다.')).toBeTruthy();
    expect(apiMock.delete).toHaveBeenCalledWith('/api/trash');
  });
});
