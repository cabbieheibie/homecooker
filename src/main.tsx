import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { initDatabase, requestPersistentStorage } from './db/db';
import { seedIngredients } from './db/ingredientRepo';
import './index.css';

async function bootstrap() {
  const rootEl = document.getElementById('root')!;
  try {
    sessionStorage.removeItem('hc-reloaded');
  } catch {
    /* 無痕模式等情況可忽略 */
  }
  // 資料庫遲遲打不開（例如其他分頁正在清除或升級資料）時給提示，不要整頁空白
  const slow = setTimeout(() => {
    rootEl.insertAdjacentHTML(
      'beforeend',
      '<p style="padding:0 24px;text-align:center;font-size:13px;color:#e0603f">資料庫被其他分頁占用中，請關閉這個網站的其他分頁後重新整理。</p>',
    );
  }, 8000);
  const root = createRoot(rootEl);
  try {
    await initDatabase();
    clearTimeout(slow);
    await seedIngredients();
    void requestPersistentStorage();
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  } catch (err) {
    clearTimeout(slow);
    console.error(err);
    root.render(
      <div style={{ padding: 24, fontFamily: 'sans-serif' }}>
        <h2>資料庫無法開啟</h2>
        <p>請確認瀏覽器沒有開啟「無痕瀏覽」，或儲存空間是否已滿。</p>
        <p style={{ color: '#888', fontSize: 13 }}>{String(err)}</p>
      </div>,
    );
  }
}

void bootstrap();
