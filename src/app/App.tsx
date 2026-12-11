import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './Layout';
import { HomePage } from '../features/home/HomePage';
import { NewPurchasePage } from '../features/purchase/NewPurchasePage';
import { PricesPage } from '../features/prices/PricesPage';
import { HistoryPage } from '../features/history/HistoryPage';
import { SettingsPage } from '../features/settings/SettingsPage';

/**
 * 使用 HashRouter：GitHub Pages 是純靜態主機，沒有伺服器端路由，
 * 用 #/ 路徑可以避免重新整理或從主畫面開啟時出現 404。
 */
export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="new" element={<NewPurchasePage />} />
          <Route path="prices" element={<PricesPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
