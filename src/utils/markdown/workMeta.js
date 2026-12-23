// Copyright (c) dendr000. MIT License.
// 작품의 설정(meta 칸의 JSON)과 본문(description)을 읽고 쓰는 유일한 통로.
import { extractMeta } from './metaUtils';

// 돌려주는 값: { meta: 설정 객체, clean: 본문 }
export const readWork = (work) => {
  // 아직 meta 칸으로 옮기지 못한 작품은 예전처럼 본문 첫 줄에서 읽는다
  if (typeof work?.meta !== 'string') return extractMeta(work?.description || '');
  let meta = null;
  try { meta = JSON.parse(work.meta); } catch (e) { console.error('[workMeta] 설정을 읽을 수 없습니다', e); }
  return { meta: meta && typeof meta === 'object' ? meta : {}, clean: (work.description || '').trim() };
};

// 서버에 보낼 두 칸. 저장할 때는 항상 둘을 함께 보낸다.
export const workFields = (meta, body) => ({ meta: JSON.stringify(meta || {}), description: (body || '').trim() });
