// Copyright (c) dendr000. MIT License.
// 알리기만 하는 공용 함수. 앱 안의 알림 창(ConfirmModal)이 떠 있으면 그것을 쓰고,
// 없는 환경(테스트 등)에서만 window.alert 로 되돌아간다. 창을 닫으면 끝나는 Promise 를 돌려준다.
export const showAlert = (message) => {
  if (typeof window.openAlertModal === 'function') return window.openAlertModal(message);
  window.alert(message);
  return Promise.resolve();
};
