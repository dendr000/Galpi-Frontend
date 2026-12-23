// Copyright (c) dendr000. MIT License.
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createSettingsSync, BEFORE_KEY, DIRTY_KEY, DONE_KEY } from './settingsSync';
import { isSyncedKey } from './syncedKeys';
import { mergeSetting } from './mergeSetting';

let db;
let save;
let stop;

const make = (load = async () => ({ ...db })) => createSettingsSync({ storage: localStorage, load, save });
const begin = async (load) => {
  const sync = make(load);
  await sync.pull();
  stop = sync.watch();
  return sync;
};

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  db = {};
  save = vi.fn(async (values) => { Object.assign(db, values); });
  stop = null;
});
afterEach(() => {
  stop?.();
  vi.useRealTimers();
});

describe('DB에 저장하는 이름', () => {
  it('즐겨찾기와 작품별 설정은 넣고, 토큰과 임시 글과 사본은 뺀다', () => {
    ['wiki-favs', 'galpi-memo-folders', 'galpi-variants-12', 'galpi.charView'].forEach((k) => expect(isSyncedKey(k)).toBe(true));
    ['galpi-auth', 'galpi-draft-bp', 'galpi-memos', 'galpi-clipboard-history', 'galpi.debug', DIRTY_KEY, DONE_KEY, BEFORE_KEY, 'galpi-variants-']
      .forEach((k) => expect(isSyncedKey(k)).toBe(false));
  });
});

describe('처음 맞출 때 합치기', () => {
  it('목록은 합치고 묶음은 채우고 하나뿐인 값은 DB를 따른다', () => {
    expect(mergeSetting('[1,2]', '[2,3]')).toBe('[2,3,1]');
    expect(mergeSetting('{"a":1,"b":1}', '{"b":2}')).toBe('{"a":1,"b":2}');
    expect(mergeSetting('dark', 'light')).toBe('light');
    expect(mergeSetting('dark', undefined)).toBe('dark');
    expect(mergeSetting(null, 'light')).toBe('light');
    expect(mergeSetting('깨진{', '[1]')).toBe('[1]');
  });
});

describe('설정 맞추기', () => {
  it('DB가 비어 있으면 이 브라우저의 설정을 모두 올리고, 토큰은 올리지 않는다', async () => {
    localStorage.setItem('wiki-favs', '[1,2]');
    localStorage.setItem('galpi-auth', '비밀');
    await begin();
    await vi.advanceTimersByTimeAsync(10);
    expect(db).toEqual({ 'wiki-favs': '[1,2]' });
    expect(localStorage.getItem(DIRTY_KEY)).toBeNull();
    expect(JSON.parse(localStorage.getItem(BEFORE_KEY))).toEqual({ 'wiki-favs': '[1,2]' });
  });

  it('빈 브라우저는 DB의 설정을 그대로 받고 되돌려 보내지 않는다', async () => {
    db = { 'wiki-favs': '[7]', 'galpi-char-sort-3': null };
    await begin();
    await vi.advanceTimersByTimeAsync(5000);
    expect(localStorage.getItem('wiki-favs')).toBe('[7]');
    expect(localStorage.getItem('galpi-char-sort-3')).toBeNull();
    expect(save).not.toHaveBeenCalled();
  });

  it('두 번째부터는 DB 값이 우선이고, 지운 설정은 여기서도 지운다', async () => {
    localStorage.setItem(DONE_KEY, '1');
    localStorage.setItem('wiki-favs', '[1,2]');
    localStorage.setItem('galpi-char-sort-3', '{}');
    db = { 'wiki-favs': '[2]', 'galpi-char-sort-3': null };
    await begin();
    expect(localStorage.getItem('wiki-favs')).toBe('[2]');
    expect(localStorage.getItem('galpi-char-sort-3')).toBeNull();
  });

  it('DB에 아예 없는 설정은 지우지 않고 다시 올린다', async () => {
    localStorage.setItem(DONE_KEY, '1');
    localStorage.setItem('wiki-favs', '[1]');
    await begin();
    await vi.advanceTimersByTimeAsync(10);
    expect(db['wiki-favs']).toBe('[1]');
  });

  it('바뀐 설정만 모아서 한 번에 보내고, 같은 값이나 다른 이름은 보내지 않는다', async () => {
    db = { 'wiki-theme': 'dark' };
    await begin();
    localStorage.setItem('wiki-theme', 'dark');
    localStorage.setItem('galpi-memos', '[]');
    sessionStorage.setItem('wiki-favs', '[9]');
    await vi.advanceTimersByTimeAsync(5000);
    expect(save).not.toHaveBeenCalled();
    localStorage.setItem('wiki-favs', '[1]');
    localStorage.setItem('wiki-favs', '[1,2]');
    localStorage.removeItem('wiki-theme');
    await vi.advanceTimersByTimeAsync(5000);
    expect(save.mock.calls).toEqual([[{ 'wiki-favs': '[1,2]', 'wiki-theme': null }]]);
  });

  it('보내지 못하면 적어 두었다가 다시 보내고, 껐다 켜도 옛 DB 값에 덮이지 않는다', async () => {
    db = { 'wiki-favs': '[1]' };
    await begin();
    save.mockRejectedValueOnce(new Error('끊김'));
    localStorage.setItem('wiki-favs', '[1,2]');
    await vi.advanceTimersByTimeAsync(1000);
    expect(JSON.parse(localStorage.getItem(DIRTY_KEY))).toEqual(['wiki-favs']);
    stop();
    await begin(); // 다시 켬
    expect(localStorage.getItem('wiki-favs')).toBe('[1,2]');
    await vi.advanceTimersByTimeAsync(10);
    expect(db['wiki-favs']).toBe('[1,2]');
  });

  it('보내는 사이 또 바뀐 값도 빠뜨리지 않는다', async () => {
    await begin();
    save.mockImplementationOnce(async (v) => { Object.assign(db, v); localStorage.setItem('wiki-favs', '[2]'); });
    localStorage.setItem('wiki-favs', '[1]');
    await vi.advanceTimersByTimeAsync(5000);
    expect(db['wiki-favs']).toBe('[2]');
    expect(localStorage.getItem(DIRTY_KEY)).toBeNull();
  });

  it('서버에 닿지 않으면 가진 값으로 시작하고, 맞춘 적 없는 브라우저는 DB를 덮지 않는다', async () => {
    localStorage.setItem('wiki-favs', '[1]');
    await begin(async () => { throw new Error('꺼짐'); });
    localStorage.setItem('wiki-favs', '[]');
    await vi.advanceTimersByTimeAsync(60000);
    expect(save).not.toHaveBeenCalled();
    expect(localStorage.getItem('wiki-favs')).toBe('[]');
  });
});
