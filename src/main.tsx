import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { initDatabase, requestPersistentStorage } from './db/db';
import { seedIngredients } from './db/ingredientRepo';
import './index.css';

async function bootstrap() {
  const root = createRoot(document.getElementById('root')!);
  try {
    await initDatabase();
    await seedIngredients();
    void requestPersistentStorage();
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  } catch (err) {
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
