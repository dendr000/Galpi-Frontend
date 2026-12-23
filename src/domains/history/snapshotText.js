// Copyright (c) dendr000. MIT License.
// 휴지통과 수정 이력에서 쓰는 글자: 종류 이름, 시각, 보관된 행에서 읽을 본문 뽑기.
import { extractMeta } from '../../utils/markdownParser';

export const TYPE_LABEL = { WORK: '작품', CHARACTER: '캐릭터', PAGE: '하위 문서' };

export const formatTime = (iso) => String(iso || '').slice(0, 16).replace('T', ' ');

export const errorMessage = (e, fallback) => e?.response?.data?.message || fallback;

const parseProps = (raw) => {
  try {
    let v = JSON.parse(raw || '{}');
    if (typeof v === 'string') v = JSON.parse(v); // 두 번 감싸 저장된 옛 자료
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
};

export const previewText = (type, row) => {
  if (type === 'PAGE') return row.content || '';
  if (type === 'WORK') {
    const { meta, clean } = extractMeta(row.description || '');
    return [meta?.overview, clean].filter(Boolean).join('\n\n');
  }
  const props = parseProps(row.dynamic_properties);
  const lines = [['나이', row.age], ['생일', row.birthday], ['성별', row.gender], ['종족', row.species], ...Object.entries(props)]
    .filter(([k, v]) => /[가-힣]/.test(k) && v !== null && v !== undefined && v !== '' && typeof v !== 'object') // 화면용 설정(영어 이름)은 뺀다
    .map(([k, v]) => `${k}: ${v}`);
  return [[...new Set(lines)].join('\n'), props.pageBody?.rawText || props.pageBodyRaw].filter(Boolean).join('\n\n');
};
