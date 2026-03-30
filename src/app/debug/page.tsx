"use client";
import React, { useEffect, useState } from "react";

export default function DebugPage() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.log("DebugPage: Fetching...");
    fetch('/api/materials')
      .then(async (res) => {
        if (!res.ok) {
          const text = await res.text();
          throw new Error(`HTTP ${res.status}: ${text}`);
        }
        return res.json();
      })
      .then(d => {
        console.log("DebugPage: Success", d);
        setData(d);
      })
      .catch(e => {
        console.error("DebugPage: Error", e);
        setError(e.message);
      });
  }, []);

  return (
    <div style={{ padding: 40, background: 'white', color: 'black', minHeight: '100vh', fontFamily: 'monospace' }}>
      <h1 style={{ fontSize: '24px', marginBottom: '20px' }}>🌐 База Данных: Тест подключения</h1>
      
      <div style={{ marginBottom: '20px', padding: '15px', border: '1px solid #ccc', borderRadius: '8px' }}>
        <p><strong>Статус:</strong> {data ? '✅ Данные получены' : (error ? '❌ Ошибка' : '⏳ Загрузка...')}</p>
        <p><strong>URL запроса:</strong> /api/materials</p>
      </div>

      {error && (
        <div style={{ background: '#fee2e2', color: '#991b1b', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
          <strong>Текст ошибки:</strong> {error}
        </div>
      )}

      <div>
        <h2 style={{ fontSize: '18px', marginBottom: '10px' }}>Ответ от сервера:</h2>
        <pre style={{ background: '#f4f4f4', padding: '15px', borderRadius: '8px', overflowX: 'auto' }}>
          {data ? JSON.stringify(data, null, 2) : 'Ожидание данных...'}
        </pre>
      </div>

      <div style={{ marginTop: '40px', fontSize: '12px', color: '#666' }}>
        <p>Если здесь пусто, но локально работает — значит Ngrok блокирует JSON-запросы или сервер Next.js отклоняет Host-заголовок.</p>
      </div>
    </div>
  );
}
