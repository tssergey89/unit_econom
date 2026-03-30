"use client";

import React, { useState, useEffect } from "react";
import { calculateCommission } from "../../lib/ozonCategories";

type CalcProduct = {
  id: string; // db uuid
  article: string;
  name: string;
  cogs_materials: number; // себестоимость только материалов
  printTime: number; // время печати в часах
  ozonCategory: string; 
  weightVolumetric: number; 
};

type FeeMatrix = {
  fbo_fees: number[];
  fbs_fees: number[];
};

export default function CalculatorPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<CalcProduct[]>([]);
  const [feeMatrix, setFeeMatrix] = useState<Record<string, FeeMatrix>>({});
  const [debugInfo, setDebugInfo] = useState<string>("Инициализация [v.3.3]...");

  // Раздел "Настройки Режимов" (с localStorage) — 'usn15' по умолчанию
  const [workMode, setWorkMode] = useState<'fbo'|'fbs'>('fbo');
  const [taxSystem, setTaxSystem] = useState<'usn6'|'usn15'>('usn15');

  // Раздел "Глобальные переменные себестоимости" (с localStorage)
  const [electricityTariff, setElectricityTariff] = useState(11.5); // руб/кВтч
  const [printerPower, setPrinterPower] = useState(0.2); // потребление в кВтч
  const [amortizationRate, setAmortizationRate] = useState(3.0); // руб. в час

  // Раздел "Индивидуальные настройки товара: Цена и ДРР" (с localStorage)
  const [itemSettings, setItemSettings] = useState<Record<string, { retailPrice: number, drrPercent: number }>>({});

  // Фиксированные расходы по просьбе
  const ACQUIRING_RATE = 1.1;
  const AGENT_RATE = 3.7;
  const FBO_RATE = 2.0; 
  const OTHER_RATE = 0.5;

  // 1. Загрузка данных через API прокси
  const fetchInitialData = async () => {
    setLoading(true);
    setDebugInfo("Загрузка данных... 📡");
    try {
      console.log("CalcPage: Загружаю настройки и товары через API...");
      
      // Параллельная загрузка настроек и товаров
      const [settingsRes, prodsRes] = await Promise.all([
        fetch('/api/settings', { headers: { 'ngrok-skip-browser-warning': 'true' } }),
        fetch('/api/products', { headers: { 'ngrok-skip-browser-warning': 'true' } })
      ]);

      const settings = await settingsRes.json();
      const prods = await prodsRes.json();

      setDebugInfo(`Сервер ответил. Настройки: ${settings?.error ? 'ОШИБКА' : 'OK'}, Товары: ${prods?.length || 0}`);

      // Безопасно применяем настройки (если есть ошибка в settings, оставляем дефолты)
      if (settings && !settings.error && Object.keys(settings).length > 0) {
        setElectricityTariff(Number(settings.electricity_tariff) || 11.5);
        setPrinterPower(Number(settings.printer_power) || 0.2);
        setAmortizationRate(Number(settings.amortization_rate) || 3.0);
        if (settings.tax_system) setTaxSystem(settings.tax_system);
        if (settings.work_mode) setWorkMode(settings.work_mode);
      }

      if (Array.isArray(prods)) {
        const newSettings: Record<string, { retailPrice: number, drrPercent: number }> = {};
        const usedCategories = new Set<string>();

        const calcProds: CalcProduct[] = prods.map((p: any) => {
          newSettings[p.id] = { retailPrice: Number(p.retail_price) || 0, drrPercent: Number(p.drr_percent) || 0 };
          if (p.ozon_category) usedCategories.add(p.ozon_category);

          const cogs_materials = (p.product_components || []).reduce((acc: number, pc: any) => {
             const type = pc.materials?.type || '';
             const isPlastic = !['Метизы', 'Упаковка', 'hardware', 'packaging'].includes(type);
             const materialPrice = Number(pc.materials?.cost_per_unit) || 0;
             const unitPrice = isPlastic ? (materialPrice / 1000) : materialPrice;
             return acc + ((Number(pc.amount) || 0) * unitPrice);
          }, 0);
          
          return {
            id: p.id,
            article: p.article,
            name: p.name,
            ozonCategory: p.ozon_category,
            weightVolumetric: p.weight_volumetric || 0.1,
            printTime: Number(p.print_time_hours) || 0,
            cogs_materials: cogs_materials
          };
        });

        setItemSettings(newSettings);
        setItems(calcProds);

        // Fetch only relevant fee matrix rows via API
        if (usedCategories.size > 0) {
          const matrixRes = await fetch('/api/ozon-fees', {
            method: 'POST',
            headers: { 
              'Content-Type': 'application/json',
              'ngrok-skip-browser-warning': 'true'
            },
            body: JSON.stringify({ categories: Array.from(usedCategories) })
          });
          const matrixMap = await matrixRes.json();
          if (matrixMap && !matrixMap.error) setFeeMatrix(matrixMap);
        }
      }
    } catch (e: any) {
       console.error("Ошибка загрузки данных в калькулятор:", e);
       setDebugInfo(`Критическая ошибка: ${e.message}`);
    } finally {
       setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  // 2. Обновление глобальных настроек через API (с дебаунсом)
  useEffect(() => {
    if (loading) return;

    const timer = setTimeout(async () => {
      try {
        await fetch('/api/settings', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'ngrok-skip-browser-warning': 'true'
          },
          body: JSON.stringify({
            electricity_tariff: Number(electricityTariff), 
            printer_power: Number(printerPower), 
            amortization_rate: Number(amortizationRate), 
            tax_system: taxSystem, 
            work_mode: workMode,
            is_active: true
          })
        });
      } catch (e) {
        console.error("Ошибка сохранения настроек через API:", e);
      }
    }, 1000); 
    
    return () => clearTimeout(timer);
  }, [electricityTariff, printerPower, amortizationRate, taxSystem, workMode, loading]);

  const calcLogistics = (price: number, weightKg: number, mode: 'fbo' | 'fbs') => {
    const sborska = mode === 'fbo' ? 50 : 25; 
    const magistralBase = mode === 'fbo' ? 25 : 35; 
    const magistral = Math.max(weightKg * magistralBase, 10); 
    const lastMile = price * 0.055; 
    return sborska + magistral + lastMile;
  };

  const updateItemField = async (id: string, field: 'retailPrice' | 'drrPercent', val: number) => {
    // 1. Оптимистичное обновление UI
    const previousSettings = itemSettings[id] || { retailPrice: 500, drrPercent: 0 };
    const newSettings = {
      ...itemSettings,
      [id]: {
         ...previousSettings,
         [field]: val
      }
    };
    setItemSettings(newSettings);
    
    // 2. Дебаунс сохранение в Supabase через API прокси
    try {
      const dbField = field === 'retailPrice' ? 'retail_price' : 'drr_percent';
      await fetch('/api/products', {
        method: 'POST', 
        headers: { 
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify({ id, [dbField]: val })
      });
    } catch (e) {
      console.error("Ошибка обновления товара через API", e);
    }
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto py-4 px-2">
      {/* ПАНЕЛЬ ОТЛАДКИ */}
      <div className="mb-4 p-3 bg-black text-lime-400 font-monospace text-[10px] rounded-lg shadow-inner flex justify-between items-center uppercase tracking-wider opacity-90">
        <div><span className="opacity-50">[SYSTEM DEBUG]:</span> {debugInfo}</div>
        <button 
          onClick={() => fetchInitialData()} 
          className="bg-lime-900 border border-lime-500 px-3 py-1 rounded text-[9px] hover:bg-lime-700 active:scale-95 transition-all font-bold"
        >
          ОБНОВИТЬ ↻
        </button>
      </div>

      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-4">
        <div>
           <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Калькулятор Прибыли [v.3.3]</h1>
           <p className="text-sm text-gray-500 mt-1">Версия с исправленными ошибками NaN</p>
        </div>
        
        <div className="flex flex-wrap gap-4">
           {/* Блок Настроек Производства */}
           <div className="flex gap-4 p-2 bg-blue-50/50 border border-blue-100 rounded-xl shadow-sm">
              <div className="flex flex-col justify-center px-1">
                 <label className="text-[9px] uppercase font-bold text-blue-500 mb-0.5">Тариф ЭЭ (₽/кВт·ч)</label>
                 <input type="number" step="0.5" value={electricityTariff} onChange={e => setElectricityTariff(Number(e.target.value))} className="w-24 px-2 py-1 border border-blue-200 rounded text-[13px] text-blue-900 font-bold bg-white outline-none focus:ring-1 focus:ring-blue-400" />
              </div>
              <div className="flex flex-col justify-center px-1 border-l border-blue-100 pl-3">
                 <label className="text-[9px] uppercase font-bold text-blue-500 mb-0.5">Принтер (кВт·ч)</label>
                 <input type="number" step="0.05" value={printerPower} onChange={e => setPrinterPower(Number(e.target.value))} className="w-20 px-2 py-1 border border-blue-200 rounded text-[13px] text-blue-900 font-bold bg-white outline-none focus:ring-1 focus:ring-blue-400" />
              </div>
              <div className="flex flex-col justify-center px-1 border-l border-blue-100 pl-3">
                 <label className="text-[9px] uppercase font-bold text-teal-600 mb-0.5">Амортизация (₽/ч)</label>
                 <input type="number" step="0.5" value={amortizationRate} onChange={e => setAmortizationRate(Number(e.target.value))} className="w-20 px-2 py-1 border border-teal-200 rounded text-[13px] text-teal-900 font-bold bg-teal-50 outline-none focus:ring-1 focus:ring-teal-400" />
              </div>
           </div>

           {/* Блок Настроек Режимов */}
           <div className="flex gap-4 p-2 bg-white border border-gray-200 rounded-xl shadow-sm">
              <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg h-full">
                 <button onClick={() => setWorkMode('fbo')} className={`px-4 py-1.5 text-[12px] font-bold rounded-md transition-all h-full ${workMode === 'fbo' ? 'bg-orange-500 text-white shadow' : 'text-gray-500 hover:text-gray-800'}`}>FBO</button>
                 <button onClick={() => setWorkMode('fbs')} className={`px-4 py-1.5 text-[12px] font-bold rounded-md transition-all h-full ${workMode === 'fbs' ? 'bg-orange-500 text-white shadow' : 'text-gray-500 hover:text-gray-800'}`}>FBS</button>
              </div>
              
              <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg h-full">
                 <button onClick={() => setTaxSystem('usn6')} className={`px-3 py-1.5 text-[12px] font-bold rounded-md transition-all h-full ${taxSystem === 'usn6' ? 'bg-indigo-500 text-white shadow' : 'text-gray-500 hover:text-gray-800'}`}>УСН 6%</button>
                 <button onClick={() => setTaxSystem('usn15')} className={`px-3 py-1.5 text-[12px] font-bold rounded-md transition-all h-full ${taxSystem === 'usn15' ? 'bg-indigo-500 text-white shadow' : 'text-gray-500 hover:text-gray-800'}`}>УСН 15%</button>
              </div>
           </div>
        </div>
      </div>

      <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden ${loading ? 'opacity-50 pointer-events-none' : ''}`}>
        <div className="overflow-x-auto custom-scrollbar">
          {loading && <div className="text-center py-6 font-bold text-gray-500">Синхронизация с базой данных... ☁️</div>}
          
          <table className="w-full text-left border-collapse min-w-[1500px]">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/80">
                <th className="py-3 px-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider w-[12%]">Товар</th>
                <th className="py-3 px-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider bg-gray-100/50">Себестоимость. Изгот.</th>
                <th className="py-3 px-3 text-[10px] font-bold text-blue-600 bg-blue-50/50 uppercase tracking-wider border-b-2 border-blue-500 w-[8%]">Цена (Ввод)</th>
                <th className="py-3 px-3 text-[10px] font-bold text-orange-600 bg-orange-50/40 uppercase tracking-wider">Озон (Комис + Лог)</th>
                
                {/* Фиксированные колонки */}
                <th className="py-3 px-2 text-[10px] font-bold text-purple-600/70 bg-purple-50/20 uppercase tracking-wider text-center">Экв.<br/>1.1%</th>
                <th className="py-3 px-2 text-[10px] font-bold text-purple-600/70 bg-purple-50/20 uppercase tracking-wider text-center">Агенты<br/>3.7%</th>
                <th className="py-3 px-2 text-[10px] font-bold text-purple-600/70 bg-purple-50/20 uppercase tracking-wider text-center">FBO<br/>2%</th>
                <th className="py-3 px-2 text-[10px] font-bold text-purple-600/70 bg-purple-50/20 uppercase tracking-wider text-center">Прочее<br/>0.5%</th>
                
                <th className="py-3 px-2 text-[10px] font-bold text-red-600 bg-red-50/50 uppercase tracking-wider border-b-2 border-red-400 w-[6%]">ДРР (Ввод %)</th>
                <th className="py-3 px-3 text-[10px] font-bold text-indigo-600 bg-indigo-50/40 uppercase tracking-wider">Налог ({taxSystem === 'usn6' ? '6%' : '15%'})</th>
                <th className="py-3 px-4 text-[11px] font-bold text-emerald-700 bg-emerald-50/40 uppercase tracking-wider border-b-2 border-emerald-500 text-right">Чистая Прибыль</th>
                <th className="py-3 px-3 text-[11px] font-bold text-emerald-700 bg-emerald-50/40 uppercase tracking-wider text-right">Маржа / ROI</th>
              </tr>
            </thead>
            <tbody>
              {!loading && items.map(item => {
                // Берем персональные данные (с защитой от NaN)
                const retailPrice = Number(itemSettings[item.id]?.retailPrice) || 0;
                const drrPercent = Number(itemSettings[item.id]?.drrPercent) || 0;

                // Прямая производственная себестоимость (с защитой от NaN)
                const electricityPerHour = (Number(electricityTariff) || 0) * (Number(printerPower) || 0);
                const electricityCost = (Number(item.printTime) || 0) * electricityPerHour;
                const amortizationCost = (Number(item.printTime) || 0) * (Number(amortizationRate) || 0);
                const totalProductionCogs = (Number(item.cogs_materials) || 0) + electricityCost + amortizationCost;

                // Озон расходы (с динамическими матрицами из БД)
                const matrix = feeMatrix[item.ozonCategory];
                const fees = workMode === 'fbo' ? matrix?.fbo_fees : matrix?.fbs_fees;
                const feePercent = calculateCommission(fees || [], retailPrice);
                
                const commissionRub = retailPrice * (feePercent / 100);
                const logisticsRub = calcLogistics(retailPrice, Number(item.weightVolumetric) || 0.1, workMode);
                
                // Сторонние % от цены товара
                const acquiringRub = retailPrice * (ACQUIRING_RATE / 100);
                const agentRub = retailPrice * (AGENT_RATE / 100);
                const fboServiceRub = retailPrice * (FBO_RATE / 100);
                const otherRub = retailPrice * (OTHER_RATE / 100);
                
                // Реклама
                const drrRub = retailPrice * (drrPercent / 100);

                // Налоги (опираются на доходы и общие расходы)
                let taxRub = 0;
                if (taxSystem === 'usn6') {
                  taxRub = retailPrice * 0.06;
                } else {
                  // Для УСН 15 считаются вообще все издержки продавца
                  const allExpensesBeforeTax = totalProductionCogs + commissionRub + logisticsRub + acquiringRub + agentRub + fboServiceRub + otherRub + drrRub; 
                  const netBeforeTax = retailPrice - allExpensesBeforeTax;
                  taxRub = netBeforeTax > 0 ? Math.max(netBeforeTax * 0.15, retailPrice * 0.01) : (retailPrice * 0.01);
                }

                // Итоги
                const totalExpensesWithTaxes = totalProductionCogs + commissionRub + logisticsRub + acquiringRub + agentRub + fboServiceRub + otherRub + drrRub + taxRub;
                const profit = retailPrice - totalExpensesWithTaxes;
                
                const marginPercent = retailPrice > 0 ? (profit / retailPrice) * 100 : 0;
                const roiPercent = totalProductionCogs > 0 ? (profit / totalProductionCogs) * 100 : 0; 
                
                return (
                  <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50/80 transition-colors">
                    <td className="py-2 px-3">
                      <span className="px-1.5 py-0.5 mb-1 bg-gray-200 text-gray-700 text-[8px] font-bold rounded block w-fit border border-gray-300 truncate max-w-[120px]">{item.ozonCategory}</span>
                      <p className="text-xs font-bold text-gray-800 leading-tight line-clamp-2">{item.name}</p>
                      <p className="text-[9px] font-semibold text-gray-400 mt-0.5 uppercase">{item.article}</p>
                    </td>
                    
                    <td className="py-2 px-3 bg-gray-50/50 border-r border-gray-100">
                      <div className="flex flex-col gap-0.5">
                         <span className="font-bold text-gray-800 text-[13px] border-b border-gray-200 pb-1 mb-0.5" title="Полная себестоимость изготовления">
                           {totalProductionCogs.toFixed(2)} ₽
                         </span>
                         <span className="text-[9px] text-gray-500 whitespace-nowrap">Сырье: {item.cogs_materials.toFixed(2)} ₽</span>
                         <span className="text-[9px] text-blue-500 whitespace-nowrap">ЭЭ: {electricityCost.toFixed(2)} ₽</span>
                         <span className="text-[9px] text-teal-600 whitespace-nowrap">Аморт: {amortizationCost.toFixed(2)} ₽</span>
                      </div>
                    </td>
                    
                    <td className="py-2 px-2 bg-blue-50/20 align-top pt-3">
                      <input 
                         type="number" 
                         value={retailPrice} 
                         onChange={e => updateItemField(item.id, 'retailPrice', Number(e.target.value) || 0)}
                         className="w-full px-2 py-1.5 text-sm font-extrabold text-blue-900 border border-blue-200 rounded focus:ring-1 focus:ring-blue-500 outline-none bg-white shadow-sm text-center"
                      />
                    </td>
                    
                    <td className="py-2 px-3 bg-orange-50/20 border-r border-orange-100/50">
                      <div className="flex flex-col gap-0.5 text-[11px] mt-1">
                         <div className="flex justify-between w-[130px]">
                            <span className="text-orange-900/60 font-semibold text-[10px]">Комиссия ({feePercent}%)</span>
                            <span className="font-bold text-orange-800">-{commissionRub.toFixed(1)} ₽</span>
                         </div>
                         <div className="flex justify-between w-[130px]">
                            <span className="text-orange-900/60 font-semibold text-[10px]">Логистика</span>
                            <span className="font-bold text-orange-800">-{logisticsRub.toFixed(1)} ₽</span>
                         </div>
                      </div>
                    </td>

                    <td className="py-2 px-2 bg-purple-50/10 text-center font-semibold text-purple-900/70 text-[11px] align-middle border-x border-purple-50/30">
                       -{acquiringRub.toFixed(1)}
                    </td>
                    <td className="py-2 px-2 bg-purple-50/10 text-center font-semibold text-purple-900/70 text-[11px] align-middle border-r border-purple-50/30">
                       -{agentRub.toFixed(1)}
                    </td>
                    <td className="py-2 px-2 bg-purple-50/10 text-center font-semibold text-purple-900/70 text-[11px] align-middle border-r border-purple-50/30">
                       -{fboServiceRub.toFixed(1)}
                    </td>
                    <td className="py-2 px-2 bg-purple-50/10 text-center font-semibold text-purple-900/70 text-[11px] align-middle border-r border-purple-100/50">
                       -{otherRub.toFixed(1)}
                    </td>

                    <td className="py-2 px-2 bg-red-50/20 align-top pt-3 border-r border-red-100/50">
                      <div className="flex flex-col items-center">
                        <div className="flex items-center">
                           <input 
                             type="number" 
                             min="0"
                             value={drrPercent} 
                             onChange={e => {
                               const val = Number(e.target.value);
                               updateItemField(item.id, 'drrPercent', val >= 0 ? val : 0);
                             }}
                             className="w-[45px] px-1 py-1 text-xs font-bold text-red-900 border border-red-200 rounded focus:ring-1 focus:ring-red-500 outline-none bg-white text-center"
                           />
                           <span className="text-[10px] text-red-800 font-bold ml-1">%</span>
                        </div>
                        <span className="text-[10px] font-semibold text-red-800/70 mt-1">-{drrRub.toFixed(1)} ₽</span>
                      </div>
                    </td>

                    <td className="py-2 px-3 bg-indigo-50/20 align-middle">
                       <span className="font-bold text-indigo-800 text-[13px] block">-{taxRub.toFixed(1)} ₽</span>
                    </td>

                    <td className="py-3 px-4 bg-emerald-50/40 text-right border-l border-emerald-200 align-middle">
                       <span className={`text-lg font-extrabold ${profit > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                         {profit > 0 ? '+' : ''}{profit.toFixed(1)} ₽
                       </span>
                    </td>

                    <td className="py-3 px-3 bg-emerald-50/40 text-right align-middle">
                       <div className="flex flex-col items-end gap-1.5">
                         <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${marginPercent > 20 ? 'bg-emerald-100 text-emerald-800' : marginPercent > 0 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>
                           {marginPercent.toFixed(1)}% МРЖ
                         </span>
                         <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${roiPercent > 100 ? 'bg-blue-100 text-blue-800' : roiPercent > 0 ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-800'}`}>
                           {roiPercent.toFixed(0)}% ROI
                         </span>
                       </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && items.length === 0 && (
                <tr>
                   <td colSpan={12} className="py-10 text-center text-gray-500 text-sm">В базе нет товаров. Добавьте товары в "БД Товаров".</td>
                </tr>
              )}
            </tbody>
          </table>
          
        </div>
      </div>
    </div>
  );
}
