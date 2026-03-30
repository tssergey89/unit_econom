"use client";

import React, { useState } from "react";
import Script from "next/script";
import { supabase } from "../../lib/supabase";

export default function SettingsPage() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Проверка, успел ли подгрузиться скрипт из CDN
    // @ts-ignore
    if (!window.XLSX) {
       setStatus("❌ Ошибка: Библиотека чтения Excel еще загружается в фоне. Подождите 3 секунды и попробуйте снова.");
       return;
    }

    setLoading(true);
    setStatus("Чтение локального Excel файла...");

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = event.target?.result;
        // @ts-ignore
        const workbook = window.XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0]; // Берем первый лист
        const worksheet = workbook.Sheets[sheetName];
        // @ts-ignore
        const json = window.XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        setStatus(`Файл успешно прочитан. Строк: ${json.length}. Ищем категории...`);
        
        // Используем Map для дедупликации, так как Ozon иногда повторяет категории
        const uniqueCategories = new Map();
        
        // Согласно официальному формату Озона
        for (let i = 2; i < json.length; i++) {
          const row = json[i] as any[];
          if (!row || row.length < 15) continue; 
          
          const catName = row[1];
          if (typeof catName !== 'string' || catName.trim() === '' || catName.includes('Категория')) continue;

          const parsePct = (val: any) => {
            if (typeof val === 'number') return val < 1 ? val * 100 : val;
            if (typeof val === 'string') return parseFloat(val.replace(',', '.').replace('%', ''));
            return 0;
          };

          const fbo = [ parsePct(row[2]), parsePct(row[3]), parsePct(row[4]), parsePct(row[5]), parsePct(row[6]), parsePct(row[7]) ];
          
          let fbs = [ parsePct(row[13]), parsePct(row[14]), parsePct(row[15]), parsePct(row[16]), parsePct(row[17]), parsePct(row[18]) ];
          // Если 13 колонка пуста, возможно FBS сдвинут на 14
          if (fbs[0] === 0 && row.length > 19) {
             fbs = [ parsePct(row[14]), parsePct(row[15]), parsePct(row[16]), parsePct(row[17]), parsePct(row[18]), parsePct(row[19]) ];
          }

          if (fbo[0] > 0 || fbs[0] > 0) {
            const cleanName = catName.trim();
            uniqueCategories.set(cleanName, {
              category_name: cleanName,
              fbo_fees: fbo,
              fbs_fees: fbs
            });
          }
        }
        
        const validCategories = Array.from(uniqueCategories.values());

        if (validCategories.length === 0) {
           setStatus("❌ Не найдено актуальных категорий товаров. Убедитесь, что загружен правильный файл Ozon!");
           setLoading(false);
           return;
        }

        setStatus(`Найдено ${validCategories.length} уникальных категорий. Проталкиваем в БД через API...`);

        // Запись в базу (Upsert) через API прокси
        const res = await fetch('/api/ozon-fees/upsert', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(validCategories)
        });
        const result = await res.json();
        
        if (!res.ok || result.error) throw new Error(result.error || "Ошибка при сохранении в БД");
        
        setStatus(`✅ Успех! База тарифов обновлена (${validCategories.length} категорий). Калькулятор теперь считает по новым ставкам!`);
      } catch (err: any) {
        console.error(err);
        setStatus(`❌ Критическая ошибка: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="w-full max-w-[1240px] mx-auto py-4 px-2">
      <Script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js" strategy="afterInteractive" />
      
      <div className="flex justify-between items-center mb-6">
        <div>
           <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Настройки и Управление</h1>
           <p className="text-sm text-gray-500 mt-1">Верховный центр управления системой 🛡️</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {/* ИМПОРТ */}
        <div className="space-y-8">
          <div className="bg-white rounded-2xl p-8 border border-gray-200 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900 mb-2">Обновление тарифов Ozon (Комиссии FBO / FBS)</h2>
            <p className="text-sm text-gray-500 mb-6">1. Скачайте официальную Excel-таблицу ("Размер вознаграждения") из кабинета продавца Ozon.<br/>2. Перетащите файл прямо в это окно.<br/>3. База данных навсегда обновит проценты для калькулятора!</p>
            
            <div className={`border-2 border-dashed border-emerald-400 bg-emerald-50/50 rounded-2xl p-10 flex flex-col items-center justify-center relative transition-colors ${loading ? 'opacity-50' : 'hover:bg-emerald-50'}`}>
              <input 
                type="file" 
                accept=".xlsx, .xls"
                onChange={handleFileUpload}
                title="Загрузите Excel файл"
                disabled={loading}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-wait" 
              />
              <div className="text-5xl mb-4">{loading ? '⌛' : '🛠️'}</div>
              <p className="text-lg font-bold text-emerald-800">{loading ? 'Обработка и загрузка...' : 'Перетащите сюда Excel таблицу от Ozon'}</p>
              <p className="text-sm text-emerald-600/70 mt-1">или кликните, чтобы выбрать файл .xlsx / .xls</p>
            </div>

            {status && (
              <div className={`mt-6 p-4 rounded-xl border font-semibold tracking-tight ${status.includes('Успех') ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : status.includes('❌') ? 'bg-red-50 border-red-200 text-red-700' : 'bg-blue-50 border-blue-200 text-blue-700'}`}>
                {status}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

}
