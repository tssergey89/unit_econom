"use client";

import React, { useState, useEffect } from "react";

type Material = {
  id: string;
  name: string;
  type: string;
  cost_per_unit: number; 
};

export default function MaterialsPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<string>("Инициализация [v.3.0]...");

  // Состояния для формы добавления
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState("PLA");
  const [newPrice, setNewPrice] = useState("");

  const fetchMaterials = async (isManual = false) => {
    try {
      setLoading(true);
      setError(null);
      console.log("MaterialsPage: Запуск fetchMaterials...");
      setDebugInfo(`${isManual ? "[MANUAL] " : ""}Запрос к API отправлен... 📡`);
      
      const startTime = Date.now();
      const res = await fetch('/api/v2-materials', {
        headers: { 
          'Accept': 'application/json',
          'ngrok-skip-browser-warning': 'true' 
        },
        cache: 'no-store'
      });
      
      const endTime = Date.now();
      setDebugInfo(`Ответ сервера получен (${endTime - startTime}ms): ${res.status} ${res.statusText}`);
      
      if (!res.ok) {
        const text = await res.text();
        setDebugInfo(`Ошибка сервера: ${text.substring(0, 50)}`);
        throw new Error(`HTTP ${res.status}: ${text.substring(0, 50)}`);
      }

      const data = await res.json();
      setDebugInfo(`Данные декодированы. Получено объектов: ${data?.length || 0}`);
      
      if (Array.isArray(data)) {
        setMaterials(data as Material[]);
      } else {
        throw new Error("API вернул не массив");
      }
    } catch (e: any) {
      console.error("MaterialsPage: Fetch Error", e);
      setDebugInfo(`Критическая ошибка: ${e.message}`);
      setError(e.message || "Ошибка загрузки");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    console.log("MaterialsPage: useEffect mounted");
    fetchMaterials();
  }, []);

  const handleDelete = async (id: string) => {
    if(!confirm("Удалить этот материал?")) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/v2-materials?id=${id}`, { 
        method: 'DELETE',
        headers: { 'ngrok-skip-browser-warning': 'true' }
      });
      const data = await res.json();
      if (data.success) {
        setMaterials(materials.filter(m => m.id !== id));
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleAdd = async () => {
    if (!newName || !newPrice) return;
    setLoading(true);
    try {
      const res = await fetch('/api/v2-materials', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify({
          name: newName,
          type: newType, 
          cost_per_unit: Number(newPrice) 
        })
      });
      const data = await res.json();
      if (data && !data.error) {
        setMaterials([data as Material, ...materials]);
        setNewName("");
        setNewPrice("");
      } else {
        alert("Ошибка: " + data.error);
      }
    } catch (e) {
       console.error(e);
       alert("Ошибка сохранения");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[1240px] mx-auto py-4 px-2">
      <div className="mb-4 p-3 bg-black text-lime-400 font-monospace text-[10px] rounded-lg shadow-inner flex justify-between items-center uppercase tracking-wider opacity-90">
        <div><span className="opacity-50">[SYSTEM DEBUG]:</span> {debugInfo}</div>
        <button 
          onClick={() => {
            console.log("Manual Refresh Clicked!");
            fetchMaterials(true);
          }} 
          className="bg-lime-900 border border-lime-500 px-3 py-1 rounded text-[9px] hover:bg-lime-700 active:scale-95 transition-all font-bold"
        >
          ОБНОВИТЬ ДАННЫЕ ↻
        </button>
      </div>

      <div className="flex justify-between items-center mb-8">
        <div>
           <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Сырье (Версия 3.0)</h1>
           <p className="text-sm text-gray-500 mt-1">Редактирование цен через ngrok туннель</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm mb-6">
        <h2 className="text-lg font-bold text-gray-900 mb-6 uppercase">Добавить новый материал</h2>
        <div className="flex flex-wrap gap-4 items-end bg-gray-50 p-4 rounded-xl mb-8">
           <div className="flex flex-col gap-1.5 flex-1 min-w-[200px]">
            <label className="text-[11px] font-bold text-gray-500 uppercase">Название</label>
            <input value={newName} onChange={e => setNewName(e.target.value)} className="px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-emerald-500" placeholder="Например: PLA Red" />
          </div>
          <div className="flex flex-col gap-1.5 w-full sm:w-auto">
            <label className="text-[11px] font-bold text-gray-500 uppercase">Тип</label>
            <select value={newType} onChange={e => setNewType(e.target.value)} className="px-3 py-2 rounded-lg border border-gray-200 text-sm bg-white">
              <option value="PLA">PLA</option>
              <option value="PETG">PETG</option>
              <option value="ABS">ABS</option>
              <option value="Упаковка">Упаковка</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5 w-full sm:w-[150px]">
             <label className="text-[11px] font-bold text-gray-500 uppercase">Цена</label>
            <input type="number" value={newPrice} onChange={e => setNewPrice(e.target.value)} className="px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-emerald-500" placeholder="0" />
          </div>
          <button onClick={handleAdd} className="px-5 py-2.5 bg-gray-900 text-white rounded-lg text-sm font-semibold shadow-sm hover:bg-gray-800 transition-colors w-full sm:w-auto h-fit">Добавить</button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="py-3 px-4 text-xs font-bold text-gray-400 uppercase tracking-wider w-[40%]">Материал</th>
                <th className="py-3 px-4 text-xs font-bold text-gray-400 uppercase tracking-wider w-[15%]">Тип</th>
                <th className="py-3 px-4 text-xs font-bold text-gray-400 uppercase tracking-wider w-[25%]">Стоимость</th>
                <th className="py-3 px-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-right w-[20%]">Действия</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={4} className="py-10 text-center text-sm font-medium text-gray-400 animate-pulse">Загрузка данных... 📡</td></tr>}
              {!loading && error && (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-red-500 text-xs font-bold uppercase">{error}</td>
                </tr>
              )}
              {!loading && !error && materials.length === 0 && (
                <tr><td colSpan={4} className="py-10 text-center text-gray-400 text-sm">База пуста. Добавьте первый материал выше.</td></tr>
              )}
              {!loading && !error && materials.map(mat => (
                <tr key={mat.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                  <td className="py-3 px-4 font-semibold text-gray-800 text-sm">{mat.name}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-1 bg-gray-100 text-gray-600 text-[10px] font-bold uppercase rounded-md">{mat.type}</span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-gray-800 text-sm">{mat.cost_per_unit} ₽</td>
                  <td className="py-3 px-4 text-right">
                    <button onClick={() => handleDelete(mat.id)} className="text-red-400 hover:text-red-600 text-xs font-bold">✖ Удалить</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
