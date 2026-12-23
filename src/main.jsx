import './utils/installConsoleGate'
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { startSettingsSync } from './settingsSync/startSettingsSync'
import './styles/global.css'

// 추후 기존 common.css 역할을 할 전역 CSS를 여기에 연결합니다.
// import './styles/global.css'

// Gnb.jsx의 테마 토글은 localStorage('wiki-theme')에 저장만 하고 아무도 다시 읽지 않아서,
// 앱을 새로 열 때마다(특히 exe 재시작 시) 항상 기본값(라이트)으로 돌아가는 문제가 있었다.
// React가 첫 렌더를 하기 전에 여기서 미리 body에 적용해 깜빡임 없이 복원한다.
const applyTheme = () => {
  if (localStorage.getItem('wiki-theme') === 'dark') document.body.setAttribute('data-theme', 'dark');
  else document.body.removeAttribute('data-theme');
};
applyTheme();

// 화면 코드는 불러오는 순간 설정을 읽으므로, DB의 설정을 먼저 받은 다음에 불러온다.
const start = async () => {
  await startSettingsSync().catch((e) => console.error('[main] 설정을 맞추지 못해 이 브라우저의 값으로 시작합니다', e));
  applyTheme();
  const { default: App } = await import('./App.jsx');
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </React.StrictMode>,
  );
};
start();
