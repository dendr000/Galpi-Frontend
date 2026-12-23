// Copyright (c) dendr000. MIT License.
// 이 브라우저를 DB와 처음 맞출 때 두 값을 하나로 만든다.
// 목록은 합치고, 묶음(객체)은 빠진 것을 채우고, 하나만 고를 수 있는 값은 DB 것을 쓴다.
const parse = (text) => {
  try { return JSON.parse(text); } catch { return undefined; }
};
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export const mergeSetting = (local, server) => {
  if (server === undefined || server === null) return local;
  if (local === null || local === server) return server;
  const a = parse(local);
  const b = parse(server);
  if (Array.isArray(a) && Array.isArray(b)) return JSON.stringify([...new Set([...b, ...a])]);
  if (isObject(a) && isObject(b)) return JSON.stringify({ ...a, ...b });
  return server;
};
