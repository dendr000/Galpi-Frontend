// Copyright (c) dendr000. MIT License.
// 선택한 글로 만드는 메모와, 아직 서버에 없는 메모를 골라내는 규칙.
const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// 메모 본문은 HTML 로 다뤄지므로 글자를 바꿔 넣는다(선택한 글의 < > 가 태그로 실행되지 않게).
export const selectionMemo = (text) => ({
  folder: '기타',
  title: text.length > 12 ? `${text.replace(/\s+/g, ' ').substring(0, 12)}...` : text.replace(/\s+/g, ' '),
  content: escapeHtml(text).replace(/\r?\n/g, '<br>'),
  updatedAt: Date.now(),
  sortOrder: -1,
});

// 예전 "선택 문구 새 메모로"는 시각을 번호로 써서 브라우저에만 저장했다. 서버 번호는 이렇게 크지 않다.
const isOldSelection = (id) => Number(id) > 1e12;

export const keepUnsentMemos = (local, server) => {
  const known = new Set(server.map((m) => String(m.id)));
  return local
    .filter((m) => !known.has(String(m.id)) && (String(m.id).startsWith('local_') || isOldSelection(m.id)))
    .map((m) => (isOldSelection(m.id) ? { ...m, id: `local_${m.id}` } : m)); // 저장하면 새 메모로 서버에 들어간다
};
