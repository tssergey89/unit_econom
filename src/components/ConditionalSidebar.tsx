"use client";

import { usePathname } from "next/navigation";
import { Sidebar } from "./Sidebar";

// Список путей без сайдбара
const NO_SIDEBAR_PATHS = ['/login'];

export function ConditionalSidebar({ userEmail }: { userEmail: string | null }) {
  const pathname = usePathname();
  
  if (NO_SIDEBAR_PATHS.includes(pathname)) {
    return null;
  }

  return <Sidebar userEmail={userEmail} />;
}
