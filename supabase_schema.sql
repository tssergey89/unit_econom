-- 1. Справочник сырья и материалов (Пластик, Метизы, Упаковка)
CREATE TABLE materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL, -- 'plastic' (пластик), 'hardware' (фурнитура), 'packaging' (упаковка)
  name TEXT NOT NULL,
  cost_per_unit NUMERIC(10, 2) NOT NULL, -- цена за грамм или за штуку
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Справочник продуктов
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  ozon_category TEXT NOT NULL, -- категория: "Сверло", "Держатель"
  print_time_hours NUMERIC(5, 2) DEFAULT 0,
  weight_volumetric NUMERIC(6, 2) DEFAULT 0.1, -- объемный вес в кг
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Состав продукта (Пластик, метизы, упаковка внутри конкретного товара)
CREATE TABLE product_components (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  material_id UUID REFERENCES materials(id) ON DELETE CASCADE,
  amount NUMERIC(10, 2) NOT NULL -- вес в граммах или количество в штуках
);

-- 4. Матрица комиссий Ozon (Специально подготовлена под парсинг вашего Excel)
CREATE TABLE ozon_fee_matrix (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_name TEXT NOT NULL UNIQUE,
  fbo_fees JSONB NOT NULL, -- массив процентов для разных ценовых сегментов
  fbs_fees JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now()
);
