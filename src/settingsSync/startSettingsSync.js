// Copyright (c) dendr000. MIT License.
// 앱이 시작될 때 설정을 DB와 맞추고, 그 뒤 바뀌는 설정을 DB에 남긴다.
import api from '../api/axiosCore';
import useAuthStore from '../store/useAuthStore';
import { createSettingsSync } from './settingsSync';

const URL = '/api/settings';

export const startSettingsSync = async () => {
  const token = useAuthStore.getState().token;
  if (!token) {
    // 로그인 전에는 설정을 받을 수 없다. 로그인하면 새로고침해 DB의 설정으로 시작한다.
    const stop = useAuthStore.subscribe((s) => {
      if (!s.token) return;
      stop();
      setTimeout(() => window.location.reload(), 0);
    });
    return;
  }

  const sync = createSettingsSync({
    storage: window.localStorage,
    load: async () => (await api.get(URL, { timeout: 4000 })).data,
    save: (values) => api.put(URL, values),
  });
  await sync.pull();
  sync.watch();

  // 창을 닫는 순간의 변경. 못 보내도 이름이 적혀 있어 다음에 켤 때 다시 보낸다.
  window.addEventListener('pagehide', () => {
    const values = sync.pending();
    const now = useAuthStore.getState().token;
    if (!now || Object.keys(values).length === 0) return;
    fetch(URL, {
      method: 'PUT', keepalive: true,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${now}` },
      body: JSON.stringify(values),
    }).catch(() => {});
  });
};
