// Copyright (c) dendr000. MIT License.
// DB에도 저장하는 브라우저 설정의 이름. 새 설정을 DB에 남기려면 여기에 더한다.
// 로그인 토큰(galpi-auth), 임시 글(galpi-draft-*), DB 자료의 사본(galpi-memos 등)은 넣지 않는다.
const KEYS = new Set([
  'galpi-settings', 'wiki-theme', 'wiki-view', 'wiki-favs',
  'galpi-recent-works', 'galpi-recent-excluded', 'galpi-search-include-hidden', 'galpi-prevent-save',
  'galpi.charView', 'galpi-viewer-config', 'galpi-default-font', 'galpi-recent-fonts',
  'galpi-memo-folders', 'galpi-memo-sort-map', 'galpi-last-active-memo',
  'galpi-bp-folders', 'galpi-bp-active-folder', 'galpi-bp-auto', 'galpi-bp-preview', 'galpi-bp-reset-on-close',
]);

// 작품마다 하나씩 있는 설정(이름 뒤에 작품 번호가 붙는다)
const PER_WORK = /^galpi-(char-group|variants|swaps|tree-open|tree-icons|char-sort|classified-mask)-\d+$/;

export const isSyncedKey = (key) => KEYS.has(key) || PER_WORK.test(key);
