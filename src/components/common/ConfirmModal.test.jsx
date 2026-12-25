// Copyright (c) dendr000. MIT License.
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import ConfirmModal from './ConfirmModal';
import TextPromptModal from './TextPromptModal';
import { askConfirm } from '../../utils/askConfirm';
import { askText } from '../../utils/askText';
import { showAlert } from '../../utils/showAlert';

const open = (fn) => { let promise; act(() => { promise = fn(); }); return promise; };
const button = (name) => screen.getByRole('button', { name });

beforeEach(() => {
  render(<><textarea data-testid="editor" defaultValue="본문 글자" /><ConfirmModal /><TextPromptModal /></>);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('앱 알림 창', () => {
  it('기본 창 대신 앱 창이 뜨고 버튼은 확인 하나다', async () => {
    const native = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const closed = open(() => showAlert('저장했습니다.'));
    expect(screen.getByRole('dialog').textContent).toContain('저장했습니다.');
    expect(screen.getAllByRole('button')).toHaveLength(1);
    fireEvent.click(button('확인'));
    await closed;
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(native).not.toHaveBeenCalled();
  });

  it('연달아 뜨면 앞의 것이 사라지지 않고 차례로 나온다', async () => {
    const first = open(() => showAlert('첫째'));
    const second = open(() => askConfirm('둘째', '삭제'));
    expect(screen.getByRole('dialog').textContent).toContain('첫째');
    fireEvent.click(button('확인'));
    await first;
    expect(screen.getByRole('dialog').textContent).toContain('둘째');
    expect(document.activeElement).toBe(button('삭제'));
    fireEvent.click(button('삭제'));
    expect(await second).toBe(true);
  });
});

describe('창을 닫은 뒤의 커서', () => {
  it('열기 전 입력 칸과 선택 영역으로 돌아간다', async () => {
    const editor = screen.getByTestId('editor');
    editor.focus();
    editor.setSelectionRange(1, 3);
    const closed = open(() => showAlert('안내'));
    expect(document.activeElement).toBe(button('확인'));
    fireEvent.click(button('확인'));
    await closed;
    expect(document.activeElement).toBe(editor);
    expect([editor.selectionStart, editor.selectionEnd]).toEqual([1, 3]);
  });

  it('글자 입력 창도 닫으면 돌아간다', async () => {
    const editor = screen.getByTestId('editor');
    editor.focus();
    const answer = open(() => askText('이름', '기본'));
    fireEvent.keyDown(document.activeElement, { key: 'Enter' });
    expect(await answer).toBe('기본');
    expect(document.activeElement).toBe(editor);
  });

  it('열기 전 칸이 사라졌어도 오류가 없다', async () => {
    const temp = document.body.appendChild(document.createElement('input'));
    temp.focus();
    const closed = open(() => showAlert('안내'));
    temp.remove();
    fireEvent.click(button('확인'));
    await expect(closed).resolves.toBe(true);
  });
});

describe('창 안의 키', () => {
  it('Tab 과 Shift+Tab 은 창 안의 버튼만 오간다', () => {
    open(() => askConfirm('지울까요?', '삭제'));
    fireEvent.keyDown(document.activeElement, { key: 'Tab' });
    expect(document.activeElement).toBe(button('취소'));
    fireEvent.keyDown(document.activeElement, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(button('삭제'));
  });

  it('창을 띄운 Enter 는 막고 새로 누른 Enter 만 받는다', () => {
    open(() => showAlert('검색 결과 없음'));
    const press = () => fireEvent.keyPress(button('확인'), { key: 'Enter', charCode: 13 });
    expect(press()).toBe(false); // false = 기본 동작(버튼 누름)이 막힘
    expect(fireEvent.keyDown(button('확인'), { key: 'Enter', repeat: true })).toBe(false);
    fireEvent.keyDown(button('확인'), { key: 'Enter' });
    expect(press()).toBe(true);
  });

  it('Esc 는 취소이고 뒤 화면의 단축키로 이어지지 않는다', async () => {
    const behind = vi.fn();
    document.addEventListener('keydown', behind);
    const answer = open(() => askConfirm('지울까요?', '삭제'));
    fireEvent.keyDown(button('삭제'), { key: 'Escape' });
    document.removeEventListener('keydown', behind);
    expect(await answer).toBe(false);
    expect(behind).not.toHaveBeenCalled();
  });
});
