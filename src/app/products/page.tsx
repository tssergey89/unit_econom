"use client";

import React, { useState, useEffect } from "react";

type Material = {
  id: string;
  type: string;
  name: string;
  cost_per_unit: number; 
};

type Component = {
  id?: string;
  material_id: string;
  type: string;
  name: string;
  amount: number;
  costPerUnit: number;
};

export type Product = {
  id: string;
  article: string;
  name: string;
  ozonCategory: string;
  printTime: number;
  components: Component[];
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [allCategories, setAllCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [debugInfo, setDebugInfo] = useState<string>("Инициализация [v.3.1]...");

  // Form State
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  
  const [formArticle, setFormArticle] = useState("");
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("");
  const [formPrintTime, setFormPrintTime] = useState("");
  const [formComponents, setFormComponents] = useState<Component[]>([]);

  // Search State for Category
  const [categorySearch, setCategorySearch] = useState("");
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);

  // Загрузка категорий по запросу
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (categorySearch.length < 2) {
        setAllCategories([]);
        return;
      }
      try {
        const res = await fetch(`/api/ozon-categories?q=${encodeURIComponent(categorySearch)}`, {
          headers: { 'ngrok-skip-browser-warning': 'true' }
        });
        const data = await res.json();
        if (Array.isArray(data)) setAllCategories(data);
      } catch (e) {
        console.error("Category fetch error", e);
      }
    }, 300);
    
    return () => clearTimeout(timer);
  }, [categorySearch]);

  const fetchInitialData = async () => {
    setLoading(true);
    setDebugInfo("Загрузка данных [v2 API]... 📡");
    
    try {
      // 1. Загрузка материалов (используем v2-materials)
      const mRes = await fetch('/api/v2-materials', {
        headers: { 'ngrok-skip-browser-warning': 'true' }
      });
      const mats = await mRes.json();
      if (Array.isArray(mats)) setMaterials(mats);
      setDebugInfo(`Материалы загружены: ${mats?.length || 0}`);

      // 2. Загрузка товаров
      const pRes = await fetch('/api/products', {
        headers: { 'ngrok-skip-browser-warning': 'true' }
      });
      const prods = await pRes.json();
      setDebugInfo(`Товары загружены: ${prods?.length || 0}`);

      if (Array.isArray(prods)) {
        const formattedProducts = prods.map((p: any) => ({
          id: p.id,
          article: p.article,
          name: p.name,
          ozonCategory: p.ozon_category,
          printTime: p.print_time_hours || 0,
          components: (p.product_components || []).map((pc: any) => ({
            id: pc.id,
            material_id: pc.materials?.id,
            type: pc.materials?.type || 'PLA',
            name: pc.materials?.name || 'Неизвестно',
            amount: parseFloat(pc.amount) || 0,
            costPerUnit: pc.materials?.cost_per_unit || 0
          }))
        }));
        setProducts(formattedProducts);
      }
    } catch (e: any) {
      console.error("ProductsPage ERROR:", e);
      setDebugInfo(`Критическая ошибка: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  const resetForm = () => {
    setEditingProductId(null);
    setFormArticle("");
    setFormName("");
    setFormCategory("");
    setCategorySearch("");
    setFormPrintTime("");
    setFormComponents([]);
  };

  const loadProductIntoForm = (product: Product) => {
    setEditingProductId(product.id);
    setFormArticle(product.article);
    setFormName(product.name);
    setFormCategory(product.ozonCategory);
    setCategorySearch(product.ozonCategory);
    setFormPrintTime(product.printTime.toString());
    setFormComponents(JSON.parse(JSON.stringify(product.components))); 
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const saveProduct = async () => {
    if (!formArticle || !formName) return alert("Введите артикул и название");
    if (!formCategory) return alert("Выберите категорию Ozon");
    
    try {
      setLoading(true);
      const body = {
        id: editingProductId,
        article: formArticle,
        name: formName,
        ozon_category: formCategory,
        print_time_hours: Number(formPrintTime) || 0,
        components: formComponents
      };

      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify(body)
      });

      if (!res.ok) throw new Error("Ошибка сохранения через API");

      await fetchInitialData(); 
      resetForm();
    } catch (e: any) {
       console.error(e);
       alert("Ошибка сохранения: " + e.message);
    } finally {
       setLoading(false);
    }
  };

  const deleteProduct = async (id: string) => {
    if(!confirm("Удалить этот товар?")) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/products?id=${id}`, { 
        method: 'DELETE',
        headers: { 'ngrok-skip-browser-warning': 'true' }
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      await fetchInitialData();
    } catch (e: any) {
      console.error(e);
      alert("Ошибка удаления: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  // ----- Component Handlers -----
  const addComponentRow = () => {
    if (materials.length === 0) return alert("Сначала добавьте сырье");
    const mat = materials[0];
    setFormComponents([...formComponents, { 
      material_id: mat.id, 
      type: mat.type, 
      name: mat.name, 
      amount: 0, 
      costPerUnit: mat.cost_per_unit 
    }]);
  };

  const updateComponent = (compIdx: number, field: string, val: any) => {
    const newComps = [...formComponents];
    
    if (field === "material_id") {
      const match = materials.find(m => m.id === val);
      if (match) {
        newComps[compIdx].material_id = match.id;
        newComps[compIdx].name = match.name;
        newComps[compIdx].type = match.type;
        newComps[compIdx].costPerUnit = match.cost_per_unit;
      }
    } else {
      (newComps[compIdx] as any)[field] = val;
    }
    
    setFormComponents(newComps);
  };

  const removeComponent = (compIdx: number) => {
    const newComps = [...formComponents];
    newComps.splice(compIdx, 1);
    setFormComponents(newComps);
  };

  const isPlastic = (type: string) => !['Метизы', 'Упаковка', 'hardware', 'packaging'].includes(type);

  const getComponentPrice = (c: Component) => {
    const unitPrice = isPlastic(c.type) ? (c.costPerUnit / 1000) : c.costPerUnit;
    return (c.amount || 0) * unitPrice;
  };

  const calcTotalCOGS = (components: Component[]) => {
    return components.reduce((acc, c) => acc + getComponentPrice(c), 0);
  };

  const filteredCategories = allCategories
    .filter(c => c.toLowerCase().includes(categorySearch.toLowerCase()))
    .slice(0, 50);

  return (
    <div className="w-full max-w-[1240px] mx-auto py-4 px-2">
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

      <div className="flex justify-between items-center mb-6">
        <div>
           <h1 className="text-3xl font-bold text-gray-900 tracking-tight">База данных Товаров [v.3.2]</h1>
           <p className="text-sm text-gray-500 mt-1">Подключено к серверу через ngrok</p>
        </div>
      </div>

      {loading && <div className="text-center py-4 bg-white rounded-2xl shadow-sm mb-6 font-bold text-gray-500 animate-pulse uppercase text-[10px]">Синхронизация... ☁️</div>}

      {/* PRODUCT FORM */}
      <div className={`bg-white rounded-2xl p-6 border ${editingProductId ? 'border-blue-300 shadow-[0_0_15px_-3px_rgba(59,130,246,0.3)]' : 'border-gray-200'} shadow-sm mb-8 transition-all`}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-bold text-gray-900">
            {editingProductId ? `⚙️ Редактирование изделия` : "➕ Добавление нового изделия"}
          </h2>
          {editingProductId && (
            <button onClick={resetForm} className="text-sm font-semibold text-gray-400 hover:text-gray-600"> Отмена </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-bold text-gray-500 uppercase">Артикул</label>
            <input value={formArticle} onChange={e => setFormArticle(e.target.value)} className="px-3 py-2 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-500 font-semibold" placeholder="SKU-1" />
          </div>
          <div className="flex flex-col gap-1.5 md:col-span-2">
            <label className="text-[12px] font-bold text-gray-500 uppercase">Наименование</label>
            <input value={formName} onChange={e => setFormName(e.target.value)} className="px-3 py-2 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-500" placeholder="Название товара" />
          </div>
          
          <div className="flex flex-col gap-1.5 relative">
            <label className="text-[12px] font-bold text-gray-500 uppercase">Категория Ozon</label>
            <div className="relative">
              <input 
                type="text"
                value={categorySearch} 
                onChange={e => {
                  setCategorySearch(e.target.value);
                  setShowCategoryDropdown(true);
                }}
                onFocus={() => setShowCategoryDropdown(true)}
                placeholder="Поиск категории..."
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-500 bg-white pr-8 outline-none"
              />
              <div className="absolute right-2 top-2.5 text-gray-400 pointer-events-none text-[10px]">▼</div>
              
              {showCategoryDropdown && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-[200] max-h-[300px] overflow-y-auto custom-scrollbar">
                  {filteredCategories.length > 0 ? (
                    filteredCategories.map(cat => (
                      <button 
                        key={cat} 
                        onClick={() => {
                          setFormCategory(cat);
                          setCategorySearch(cat);
                          setShowCategoryDropdown(false);
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs hover:bg-emerald-50 hover:text-emerald-700 font-medium border-b border-gray-50 last:border-0 transition-colors"
                      >
                        {cat}
                      </button>
                    ))
                  ) : (
                    <div className="px-4 py-8 text-center text-gray-400 text-xs italic">Ничего не найдено</div>
                  )}
                </div>
              )}
            </div>
            {showCategoryDropdown && <div className="fixed inset-0 z-[190]" onClick={() => setShowCategoryDropdown(false)}></div>}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-bold text-gray-500 uppercase">Печать (часов)</label>
            <input type="number" step="0.1" value={formPrintTime} onChange={e => setFormPrintTime(e.target.value)} className="px-3 py-2 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-500" placeholder="0.0" />
          </div>
        </div>

        <div className="mb-6 bg-gray-50 rounded-xl p-4 border border-gray-100">
          <div className="flex justify-between items-center mb-4">
             <label className="text-[12px] font-bold text-gray-500 uppercase tracking-wide">Спецификация комплектующих</label>
             <button onClick={addComponentRow} className="text-[11px] font-bold bg-gray-900 text-white px-3 py-1.5 rounded-lg hover:bg-gray-800 transition-colors">+ Добавить материал</button>
          </div>
          
          <div className="flex flex-col gap-2">
            {formComponents.map((comp, idx) => {
              const plastic = isPlastic(comp.type);
              return (
                <div key={idx} className="flex flex-wrap sm:flex-nowrap gap-3 items-center bg-white p-3 rounded-lg border border-gray-200 shadow-sm">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-white font-bold text-xs ${plastic ? 'bg-blue-500' : 'bg-gray-500'}`}>
                    {plastic ? 'PL' : 'HW'}
                  </div>
                  <div className="flex-1 min-w-[200px]">
                    <select value={comp.material_id} onChange={e => updateComponent(idx, 'material_id', e.target.value)} className="w-full px-2 py-1.5 text-sm border border-gray-200 rounded bg-gray-50 outline-none focus:ring-1 focus:ring-blue-400">
                      {materials.map(m => <option key={m.id} value={m.id}>[{m.type}] {m.name}</option>)}
                    </select>
                  </div>
                  <div className="w-24">
                    <span className="text-[10px] text-gray-400 font-bold block mb-0.5">{plastic ? 'Граммы' : 'Шт.'}</span>
                    <input type="number" value={comp.amount} onChange={e => updateComponent(idx, 'amount', Number(e.target.value))} className="w-full px-2 py-1 text-sm border border-gray-200 rounded outline-none" placeholder="0" />
                  </div>
                  <div className="w-32 text-right">
                    <span className="text-[10px] text-gray-400 font-bold block mb-0.5">Итого</span>
                    <span className="text-[14px] font-extrabold text-gray-800">{getComponentPrice(comp).toFixed(2)} ₽</span>
                  </div>
                  <button onClick={() => removeComponent(idx)} className="text-red-400 hover:text-red-600 w-8 h-8 rounded-full hover:bg-red-50 flex items-center justify-center font-bold pb-0.5 transition-colors">✖</button>
                </div>
              );
            })}
            
            <div className="flex justify-end pr-4 py-2 mt-2">
              <span className="text-sm font-semibold text-gray-500 mr-4">Суммарная себестоимость:</span>
              <span className="text-xl font-extrabold text-emerald-600">{calcTotalCOGS(formComponents).toFixed(2)} ₽</span>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-100 pt-5">
           <button onClick={saveProduct} className="px-6 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-semibold shadow-sm hover:bg-emerald-700 transition-colors">
            {editingProductId ? "💾 Сохранить" : "➕ Добавить в БД"}
           </button>
        </div>
      </div>

      <h2 className="text-xl font-bold text-gray-800 mb-4 px-1">Ваши товары</h2>
      <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 mb-6 overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
             <thead>
              <tr className="border-b border-gray-200 bg-gray-50/50">
                <th className="py-4 px-5 text-[11px] font-bold text-gray-400 uppercase tracking-wider w-[15%]">Артикул</th>
                <th className="py-4 px-5 text-[11px] font-bold text-gray-400 uppercase tracking-wider w-[25%]">Наименование</th>
                <th className="py-4 px-5 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Материалы</th>
                <th className="py-4 px-5 text-[11px] font-bold text-emerald-700 uppercase tracking-wider text-right w-[15%]">Себестоимость</th>
                <th className="py-4 px-5 text-[11px] font-bold text-gray-400 uppercase tracking-wider text-right w-[15%]">Действия</th>
              </tr>
            </thead>
            <tbody>
              {products.map(prod => (
                <tr key={prod.id} className="border-b border-gray-100 hover:bg-gray-50/80 transition-colors group">
                  <td className="py-4 px-5">
                    <span className="px-2 py-1 bg-gray-900 text-white text-[11px] font-bold rounded-md block w-fit shadow-sm">{prod.article}</span>
                    <span className="px-1.5 py-0.5 mt-2 bg-blue-50 text-blue-600 text-[9px] font-bold rounded-md block w-fit border border-blue-100 truncate max-w-[120px]">{prod.ozonCategory}</span>
                  </td>
                  <td className="py-4 px-5">
                    <p className="text-sm font-bold text-gray-800 leading-tight">{prod.name}</p>
                    <p className="text-[10px] font-semibold text-gray-400 mt-1">🕒 Печать: {prod.printTime} ч</p>
                  </td>
                  <td className="py-4 px-5">
                    <div className="flex flex-col gap-1">
                      {prod.components.map((c, i) => (
                         <div key={i} className="flex gap-2 items-center text-[10px]">
                           <span className={`w-1.5 h-1.5 rounded-full ${isPlastic(c.type) ? 'bg-blue-500' : 'bg-orange-500'}`}></span>
                           <span className="font-semibold text-gray-700 truncate max-w-[120px]">{c.name}</span>
                           <span className="text-gray-400">({c.amount})</span>
                         </div>
                      ))}
                    </div>
                  </td>
                  <td className="py-4 px-5 text-right font-extrabold text-emerald-700 text-base">
                    {calcTotalCOGS(prod.components).toFixed(2)} ₽
                  </td>
                  <td className="py-4 px-5 text-right opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => loadProductIntoForm(prod)} className="text-blue-500 hover:text-blue-700 text-xs font-bold transition-colors">Изменить</button>
                      <button onClick={() => deleteProduct(prod.id)} className="text-red-400 hover:text-red-600 text-xs font-bold transition-colors ml-2">✖</button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && products.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-gray-400 text-sm italic">В базе нет товаров</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
