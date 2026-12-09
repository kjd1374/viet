import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { loadCatalog } from './data/catalog';
import './styles.css';

// 카탈로그를 먼저 확정한 뒤 앱을 불러온다 (상품 목록을 쓰는 모듈이 바뀐 목록을 보게)
loadCatalog().then(async () => {
  // 트렌드가 있으면 첫 화면은 트렌드 목록 (주소를 직접 연 경우는 그대로)
  const { TRENDS } = await import('./data/trends');
  if (TRENDS.length && (location.hash === '' || location.hash === '#/') && !history.state)
    history.replaceState(null, '', '#/trends');
  const { App } = await import('./App');
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
