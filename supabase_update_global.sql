-- 1. Добавляем колонки в таблицу products для сохранения Цены и ДРР
ALTER TABLE products ADD COLUMN retail_price NUMERIC(10, 2) DEFAULT 500;
ALTER TABLE products ADD COLUMN drr_percent NUMERIC(5, 2) DEFAULT 0;

-- 2. Создаем таблицу для глобальных настроек калькулятора
CREATE TABLE calculator_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  is_active BOOLEAN UNIQUE DEFAULT true, -- гарантия, что запись одна на всех
  electricity_tariff NUMERIC(10, 2) DEFAULT 11.5,
  printer_power NUMERIC(10, 2) DEFAULT 0.2,
  amortization_rate NUMERIC(10, 2) DEFAULT 3.0,
  tax_system TEXT DEFAULT 'usn15',
  work_mode TEXT DEFAULT 'fbo'
);

-- 3. Создаем базовую конфигурацию, которая будет общей для всех
INSERT INTO calculator_settings (is_active, electricity_tariff, printer_power, amortization_rate, tax_system, work_mode) 
VALUES (true, 11.5, 0.2, 3.0, 'usn15', 'fbo');
