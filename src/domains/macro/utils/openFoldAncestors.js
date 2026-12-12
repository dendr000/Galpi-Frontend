// Copyright (c) dendr000. MIT License.
// 파일 위치: src/domains/macro/utils/openFoldAncestors.js
// 기능 요약: 접힌 [접기] 블록 안에 있는 요소로 이동(목차 클릭, 찾기 결과)해야 할 때, 그 요소를 감싼 접기를 모두 펼친다.
// 접힌 채로 scrollIntoView 를 부르면 숨은 요소라 아무 데도 가지 않기 때문이다.
export const openFoldAncestors = (el) => {
  let node = el && (el.nodeType === 1 ? el : el.parentElement);
  while (node) {
    const fold = node.closest && node.closest('details.galpi-fold');
    if (!fold) break;
    if (!fold.open) fold.open = true;
    node = fold.parentElement;
  }
};
