// Copyright (c) dendr000. MIT License.
// 입력칸의 start~end 글자를 바꾸고 커서를 바뀐 글자 뒤에 둔다.
// input.value 에 직접 넣으면 React 가 변화를 알아채지 못해 저장되지 않으므로, 사용자가 친 것처럼 넣는다.
export const replaceInputText = (input, start, end, text) => {
  input.focus();
  input.setSelectionRange(start, end);
  // execCommand 는 실행 취소(Ctrl+Z) 기록도 남긴다.
  if (document.execCommand?.('insertText', false, text)) return;

  const proto = input.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const next = input.value.slice(0, start) + text + input.value.slice(end);
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(input, next);
  input.setSelectionRange(start + text.length, start + text.length);
  input.dispatchEvent(new Event('input', { bubbles: true }));
};
