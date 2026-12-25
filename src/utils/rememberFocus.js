// Copyright (c) dendr000. MIT License.
// 창을 열기 전의 커서 자리를 기억한다. 돌려준 함수를 부르면 그 자리로 되돌린다.
export const rememberFocus = () => {
  const element = document.activeElement;
  if (!element || element === document.body) return () => {};
  const selection = window.getSelection();
  // 입력 칸은 선택 영역을 스스로 기억하지만, 메모 같은 편집 영역은 따로 적어 두어야 한다
  const range = element.isContentEditable && selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null;

  return () => {
    if (!element.isConnected) return;
    element.focus({ preventScroll: true });
    if (range && element.contains(range.commonAncestorContainer)) {
      selection.removeAllRanges();
      selection.addRange(range);
    }
  };
};
