"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const SvgIcon = ({ d, size = 20 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const Icons = {
  Dashboard: "M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z",
  Products: "M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z",
  Materials: "M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z",
  Calculator: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  Settings: "M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z",
  LogOut: "M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
};

export function Sidebar({ userEmail: serverUserEmail }: { userEmail: string | null }) {
  const userEmail = "Администратор";
  const userInitial = "A";

  return (
    <div className="h-screen bg-[#F8F9FA] sticky top-0" style={{ zIndex: 100 }}>
      <div className="flex flex-col h-full py-6 px-4">
        <div className="flex items-center gap-2 mb-8 px-2 pl-3">
          <span className="font-extrabold text-[19px] text-emerald-800 tracking-tight flex items-center gap-2">
            Unit Econom <span className="text-gray-300 text-sm">◀</span>
          </span>
        </div>

        <div className="mb-8">
          <p className="text-[10px] font-bold text-gray-400 tracking-[0.15em] mb-3 px-3 uppercase">Учет изделий</p>
          <nav className="flex flex-col gap-0.5">
            <Link href="/" className="flex items-center gap-3 px-3 py-2.5 text-gray-500 hover:text-gray-900 font-semibold text-[13px] rounded-lg hover:bg-white transition-colors">
              <span className="opacity-80"><SvgIcon d={Icons.Dashboard} size={16} /></span>
              Главная сводка
            </Link>
            <Link href="/products" className="flex items-center gap-3 px-3 py-2.5 text-gray-500 hover:text-gray-900 font-semibold text-[13px] rounded-lg hover:bg-white transition-colors">
              <span className="opacity-70"><SvgIcon d={Icons.Products} size={16} /></span>
              БД Товаров
            </Link>
            <Link href="/materials" className="flex items-center gap-3 px-3 py-2.5 text-gray-500 hover:text-gray-900 font-semibold text-[13px] rounded-lg hover:bg-white transition-colors">
              <span className="opacity-70"><SvgIcon d={Icons.Materials} size={16} /></span>
              Сырье (Пластик)
            </Link>
          </nav>
        </div>

        <div className="mb-8">
          <p className="text-[10px] font-bold text-gray-400 tracking-[0.15em] mb-3 px-3 uppercase">Финансы Ozon</p>
          <nav className="flex flex-col gap-0.5">
            <Link href="/calculator" className="flex items-center gap-3 px-3 py-2.5 text-gray-500 hover:text-gray-900 font-semibold text-[13px] rounded-lg hover:bg-white transition-colors">
              <span className="opacity-70"><SvgIcon d={Icons.Calculator} size={16} /></span>
              Калькулятор прибыли
            </Link>
          </nav>
        </div>

        <div className="mt-auto mb-4">
          <p className="text-[10px] font-bold text-emerald-600 tracking-[0.15em] mb-3 px-3 uppercase">Система</p>
          <nav className="flex flex-col gap-0.5">
            <Link href="/settings" className="flex items-center gap-3 px-3 py-2.5 text-emerald-700 hover:text-emerald-900 font-semibold text-[13px] rounded-lg hover:bg-emerald-50 transition-colors">
              <span className="opacity-70">⚙️</span>
              Загрузка Excel тарифов
            </Link>
          </nav>
        </div>

        <div className="pt-4 border-t border-[#E5E7EB]">
          <div className="flex items-center gap-3 px-3 py-2 hover:bg-white rounded-lg transition-colors">
            <div className="w-9 h-9 border border-emerald-200 rounded-full bg-emerald-100 flex items-center justify-center font-bold text-emerald-700 text-sm flex-shrink-0">
              {userInitial}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-bold text-gray-800 leading-tight truncate">{userEmail}</p>
              <p className="text-[10px] text-emerald-600 font-medium tracking-wide">Система активна ✅</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
