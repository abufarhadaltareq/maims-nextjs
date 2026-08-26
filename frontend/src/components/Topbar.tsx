"use client";

import SearchBar from "./SearchBar";
import Link from "next/link";
import { BRAND_STATIC } from "../config/brand.config";
import { useCartStore } from "@/store/useCartStore";

interface TopbarProps {
  onToggleSidebar: () => void;
  onOpenCart: () => void;
}

export default function Topbar({ onToggleSidebar, onOpenCart }: TopbarProps) {
  // Grab totalQuantity directly from the Zustand store
  const totalQuantity = useCartStore((state) => state.totalQuantity);

  return (
    <header className="h-16 border-b border-slate-100 bg-white sticky top-0 z-40 w-full px-4 flex items-center justify-between">
      
      {/* Left side actions */}
      <div className="flex items-center gap-4">
        {/* Sidebar Toggle Hamburger Button */}
        <button 
          type="button"
          onClick={onToggleSidebar}
          className="p-2 text-slate-600 hover:text-black rounded-xl hover:bg-slate-50 transition"
          aria-label="Toggle Sidebar"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
          </svg>
        </button>

        {/* Brand / Logo */}
        <Link href="/" className="flex items-center gap-2">
          {BRAND_STATIC.logo_url && (
            <img 
              src={BRAND_STATIC.logo_url} 
              alt={BRAND_STATIC.brand_name} 
              className="h-7 w-auto object-contain max-w-[40px] rounded" 
            />
          )}
          <div className="flex items-baseline gap-1">
            <span className="text-lg font-black tracking-tighter text-black uppercase">
              {BRAND_STATIC.brand_name}
            </span>
          </div>
        </Link>
      </div>

      {/* Center Search */}
      <SearchBar />

      {/* Right side utilities */}
      <div className="flex items-center gap-4">
        {/* Cart / Bag Button */}
        <button 
          onClick={onOpenCart}
          className="bg-slate-900 text-white rounded-xl px-4 py-2 text-xs font-black tracking-wide flex items-center gap-2 shadow-sm hover:bg-black transition"
        >
          <span>Bag</span>
          <span className="bg-red-500 text-white font-bold text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
            {totalQuantity}
          </span>
        </button>
      </div>
    </header>
  );
}