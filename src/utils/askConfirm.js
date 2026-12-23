// Copyright (c) dendr000. MIT License.
// 예/아니요를 묻는 공용 함수. 앱 안의 확인 창(ConfirmModal)이 떠 있으면 그것을 쓰고,
// 없는 환경(테스트 등)에서만 window.confirm 으로 되돌아간다. 결과: true / false (Promise).
export const askConfirm = (message, confirmLabel = '확인') => {
  if (typeof window.openConfirmModal === 'function') return window.openConfirmModal(message, confirmLabel);
  return Promise.resolve(window.confirm(message));
};
