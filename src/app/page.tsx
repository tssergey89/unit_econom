"use client";

import React, { useState, useEffect } from "react";
import Link from 'next/link';

export default function DashboardPage() {
  const [stats, setStats] = useState({
     materialsCount: 0,
     productsCount: 0,
     categoriesCount: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
     async function fetchStats() {
        setLoading(true);
        console.log("Dashboard: Загрузка статистики...");
        try {
           const res = await fetch('/api/stats');
           const data = await res.json();
           console.log("Dashboard: Получены данные:", data);
           
           if (data && !data.error) {
             setStats({
                materialsCount: data.materialsCount || 0,
                productsCount: data.productsCount || 0,
                categoriesCount: data.categoriesCount || 0
             });
           }
        } catch(e) {
           console.error("Dashboard error:", e);
        }
        setLoading(false);
     }
     fetchStats();
  }, []);

  return (
    <div className="w-full max-w-[1240px] mx-auto py-4 px-2">
      <div className="mb-8">
         <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Главная сводка</h1>
         <p className="text-sm text-gray-500 mt-1">Оцифрованный центр управления производством и Юнит-Экономикой Ozon</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-center transition-all hover:shadow-md">
           <p className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Всего товаров (SKU)</p>
           {loading ? <div className="h-10 w-20 bg-gray-100 animate-pulse rounded"></div> : <p className="text-5xl font-extrabold text-blue-900">{stats.productsCount}</p>}
        </div>
        
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-center transition-all hover:shadow-md">
           <p className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Сырье в базе</p>
           {loading ? <div className="h-10 w-20 bg-gray-100 animate-pulse rounded"></div> : <p className="text-5xl font-extrabold text-teal-700">{stats.materialsCount}</p>}
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-center transition-all hover:shadow-md">
           <p className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Тарифы в БД</p>
           {loading ? <div className="h-10 w-20 bg-gray-100 animate-pulse rounded"></div> : <p className="text-5xl font-extrabold text-orange-600">{stats.categoriesCount}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
         <div className="bg-gradient-to-br from-blue-900 to-indigo-900 rounded-2xl p-8 shadow-md text-white relative overflow-hidden">
            <div className="absolute -right-10 -top-10 text-9xl opacity-10">🚀</div>
            <h2 className="text-2xl font-bold mb-4 relative z-10">Начать расчеты</h2>
            <p className="text-blue-200 mb-8 max-w-[400px] relative z-10">Перейдите в Калькулятор, чтобы смоделировать цены и увидеть чистую прибыль с учетом стоимости сырья и комиссий Озона.</p>
            <Link href="/calculator" className="inline-block bg-white text-blue-900 px-6 py-3 rounded-xl font-extrabold shadow-lg hover:shadow-xl hover:scale-105 transition-all relative z-10">Открыть Калькулятор →</Link>
         </div>

         <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
            <h2 className="text-xl font-bold text-gray-800 mb-6">Быстрые действия</h2>
            <div className="flex flex-col gap-4">
               <Link href="/products" className="flex items-center gap-4 p-4 rounded-xl border border-gray-100 hover:bg-gray-50 transition-all hover:border-blue-200 group">
                  <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-2xl group-hover:bg-blue-200 group-hover:scale-110 transition-all">📦</div>
                  <div>
                     <p className="font-bold text-gray-800 text-sm group-hover:text-blue-700 transition-colors">Добавить новый товар</p>
                     <p className="text-[12px] text-gray-400 mt-0.5">Сборка изделия из комплектующих</p>
                  </div>
               </Link>

               <Link href="/materials" className="flex items-center gap-4 p-4 rounded-xl border border-gray-100 hover:bg-gray-50 transition-all hover:border-teal-200 group">
                  <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center text-2xl group-hover:bg-teal-200 group-hover:scale-110 transition-all">🧵</div>
                  <div>
                     <p className="font-bold text-gray-800 text-sm group-hover:text-teal-700 transition-colors">Пополнить базу сырья</p>
                     <p className="text-[12px] text-gray-400 mt-0.5">Настройка цен на пластик и упаковку</p>
                  </div>
               </Link>
            </div>
         </div>
      </div>
    </div>
  );
}
