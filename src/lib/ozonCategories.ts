export type FeeMatrix = {
  fbo: number[]; // <100, 100-300, 300-1500, 1500-5000, 5000-10000, >10000
  fbs: number[];
};

export const OZON_CATEGORIES: Record<string, FeeMatrix> = {
  "Сверло": {
    fbo: [14, 20, 41, 41, 42, 42],
    fbs: [14, 20, 47, 47, 48, 48],
  },
  "Держатель (Кухня)": {
    fbo: [14, 20, 35, 35, 36, 36],
    fbs: [14, 20, 45, 45, 46, 46],
  },
  "Товары для дома": {
    fbo: [14, 20, 39, 40, 40, 40],
    fbs: [14, 20, 48, 49, 49, 49],
  },
  "Декоративные средства": {
    fbo: [14, 20, 41, 41, 41, 41],
    fbs: [14, 20, 47, 47, 47, 47],
  }
};

export const CATEGORY_NAMES = Object.keys(OZON_CATEGORIES);

export function calculateCommission(fees: number[], price: number): number {
  if (!fees || fees.length === 0) return 0;
  
  if (price <= 100) return fees[0];
  if (price <= 300) return fees[1];
  if (price <= 1500) return fees[2];
  if (price <= 5000) return fees[3];
  if (price <= 10000) return fees[4];
  return fees[5];
}

export function getCommissionPercent(category: string, price: number, mode: 'fbo' | 'fbs'): number {
  const matrix = OZON_CATEGORIES[category] || OZON_CATEGORIES["Товары для дома"];
  const fees = matrix[mode];
  return calculateCommission(fees, price);
}
