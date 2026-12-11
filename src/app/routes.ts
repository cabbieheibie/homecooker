/** 所有頁面路徑（集中管理，避免字串散落各處） */
export const routes = {
  home: '/',
  reports: '/reports',
  newPurchase: '/new',
  newMarket: '/new/market',
  newCostco: '/new/costco',
  history: '/history',
  purchase: (id: string) => `/purchases/${id}`,
  editPurchase: (id: string) => `/purchases/${id}/edit`,
  prices: '/prices',
  priceDetail: (ingredientId: string) => `/prices/${ingredientId}`,
  settings: '/settings',
  ingredients: '/settings/ingredients',
  newIngredient: '/settings/ingredients/new',
  editIngredient: (id: string) => `/settings/ingredients/${id}`,
  backup: '/settings/backup',
} as const;
