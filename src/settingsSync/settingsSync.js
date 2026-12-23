// Copyright (c) dendr000. MIT License.
// 브라우저 저장소(localStorage)의 설정을 DB와 맞춘다. DB가 원본이고 브라우저 저장소는 빠르게 읽는 사본이다.
import { isSyncedKey } from './syncedKeys';
import { mergeSetting } from './mergeSetting';

export const DONE_KEY = 'galpi-settings-synced'; // 이 브라우저를 한 번이라도 맞췄는지
export const DIRTY_KEY = 'galpi-settings-dirty'; // 바뀌었지만 아직 DB에 보내지 못한 이름들
export const BEFORE_KEY = 'galpi-settings-before-sync'; // 처음 맞추기 전 이 브라우저의 값

const SEND_DELAY = 800;
const RETRY_DELAY = 30000;

// load(): DB 설정 전부 { 이름: 값|null } / save(values): 바뀐 것만 저장. 둘 다 Promise.
export const createSettingsSync = ({ storage, load, save }) => {
  const proto = Object.getPrototypeOf(storage);
  const rawSet = proto.setItem;
  const rawRemove = proto.removeItem;
  const write = (key, value) => (value === null ? rawRemove.call(storage, key) : rawSet.call(storage, key, value));

  let timer = null;
  let sending = null;

  const readDirty = () => {
    try { return new Set(JSON.parse(storage.getItem(DIRTY_KEY) || '[]')); } catch { return new Set(); }
  };
  const writeDirty = (set) => write(DIRTY_KEY, set.size ? JSON.stringify([...set]) : null);

  const localKeys = () => Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter(isSyncedKey);

  const schedule = (delay) => {
    clearTimeout(timer);
    timer = setTimeout(flush, delay);
  };

  const pending = () => Object.fromEntries([...readDirty()].map((k) => [k, storage.getItem(k)]));

  async function flush() {
    clearTimeout(timer);
    if (sending) { await sending; }
    // 한 번도 맞추지 않은 브라우저의 값으로 DB를 덮지 않는다
    if (!storage.getItem(DONE_KEY)) return;
    const values = pending();
    if (Object.keys(values).length === 0) return;
    sending = (async () => {
      try {
        await save(values);
        const left = readDirty();
        // 보내는 사이 다시 바뀐 것은 남겨 둔다
        Object.entries(values).forEach(([k, v]) => { if (storage.getItem(k) === v) left.delete(k); });
        writeDirty(left);
        if (left.size) schedule(SEND_DELAY);
      } catch {
        schedule(RETRY_DELAY);
      }
    })();
    await sending;
    sending = null;
  }

  const markChanged = (key) => {
    writeDirty(readDirty().add(key));
    schedule(SEND_DELAY);
  };

  // 화면을 그리기 전에 부른다. 서버에 닿지 않으면 브라우저의 값으로 시작한다.
  const pull = async () => {
    let server;
    try {
      server = await load();
    } catch {
      return false;
    }
    const first = !storage.getItem(DONE_KEY);
    const dirty = first ? new Set() : readDirty();
    const keys = new Set([...localKeys(), ...Object.keys(server).filter(isSyncedKey)]);
    if (first) {
      const before = Object.fromEntries(localKeys().map((k) => [k, storage.getItem(k)]));
      if (Object.keys(before).length) write(BEFORE_KEY, JSON.stringify(before));
    }
    for (const key of keys) {
      const local = storage.getItem(key);
      const remote = server[key];
      let next;
      if (first) next = mergeSetting(local, remote);
      else if (dirty.has(key) || remote === undefined) next = local;
      else next = remote;
      if (next !== local) write(key, next);
      if (next !== (remote ?? null)) dirty.add(key);
      else dirty.delete(key);
    }
    writeDirty(dirty);
    write(DONE_KEY, '1');
    return true;
  };

  // 정해 둔 이름이 바뀌면 DB로도 보낸다. 저장소를 쓰는 화면 코드는 그대로 둔다.
  const watch = () => {
    proto.setItem = function setItem(key, value) {
      const before = this === storage ? storage.getItem(key) : null;
      rawSet.call(this, key, value);
      if (this === storage && isSyncedKey(String(key)) && before !== String(value)) markChanged(String(key));
    };
    proto.removeItem = function removeItem(key) {
      const existed = this === storage && storage.getItem(key) !== null;
      rawRemove.call(this, key);
      if (existed && isSyncedKey(String(key))) markChanged(String(key));
    };
    if (readDirty().size) schedule(0);
    return () => {
      clearTimeout(timer);
      proto.setItem = rawSet;
      proto.removeItem = rawRemove;
    };
  };

  return { pull, watch, flush, pending };
};
