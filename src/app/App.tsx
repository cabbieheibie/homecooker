import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './Layout';
import { HomePage } from '../features/home/HomePage';
import { ReportsPage } from '../features/reports/ReportsPage';
import { NewPurchasePage } from '../features/purchase/NewPurchasePage';
import { MarketFormPage } from '../features/purchase/MarketFormPage';
import { CostcoFormPage } from '../features/purchase/CostcoFormPage';
import { EditPurchasePage } from '../features/purchase/EditPurchasePage';
import { HistoryPage } from '../features/history/HistoryPage';
import { PurchaseDetailPage } from '../features/history/PurchaseDetailPage';
import { PricesPage } from '../features/prices/PricesPage';
import { PriceDetailPage } from '../features/prices/PriceDetailPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { IngredientsPage } from '../features/ingredients/IngredientsPage';
import { IngredientEditPage } from '../features/ingredients/IngredientEditPage';
import { BackupPage } from '../features/backup/BackupPage';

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
          <Route path="reports" element={<ReportsPage />} />

          <Route path="new" element={<NewPurchasePage />} />
          <Route path="new/market" element={<MarketFormPage purchaseId={null} />} />
          <Route path="new/costco" element={<CostcoFormPage purchaseId={null} />} />

          <Route path="history" element={<HistoryPage />} />
          <Route path="purchases/:id" element={<PurchaseDetailPage />} />
          <Route path="purchases/:id/edit" element={<EditPurchasePage />} />

          <Route path="prices" element={<PricesPage />} />
          <Route path="prices/:ingredientId" element={<PriceDetailPage />} />

          <Route path="settings" element={<SettingsPage />} />
          <Route path="settings/ingredients" element={<IngredientsPage />} />
          <Route path="settings/ingredients/new" element={<IngredientEditPage />} />
          <Route path="settings/ingredients/:id" element={<IngredientEditPage />} />
          <Route path="settings/backup" element={<BackupPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
