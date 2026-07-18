"use client";

import SearchBar from "./SearchBar";
import Link from "next/link";
import { BRAND_STATIC } from "../config/brand.config";

interface TopbarProps {
  onToggleSidebar: () => void;
}

export default function Topbar({ onToggleSidebar }: TopbarProps) {
  return (
    <header className="h-16 border-b border-slate-100 bg-white sticky top-0 z-40 w-full px-4 flex items-center justify-between">
      
      {/* Left side actions & Dynamic Brand Layout Frame */}
      <div className="flex items-center gap-4">
        <button 
          type="button"
          onClick={onToggleSidebar}
          className="p-2 text-slate-600 hover:text-black rounded-xl hover:bg-slate-50 transition"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
          </svg>
        </button>

        <Link href="/" className="flex items-center gap-2">
          {BRAND_STATIC.logo_url && (
            <img 
              src={BRAND_STATIC.logo_url} 
              alt={BRAND_STATIC.brand_name} 
              className="h-7 w-auto object-contain max-w-[40px] rounded" 
              onError={(e) => {
                // Safe visual fallback if Django server is suspended
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          )}
          <div className="flex items-baseline gap-1">
            <span className="text-lg font-black tracking-tighter text-black uppercase">
              {BRAND_STATIC.brand_name}
            </span>
            {BRAND_STATIC.brand_tagline && (
              <span className="text-[8px] font-black tracking-widest uppercase text-red-500 bg-red-50 px-1.5 py-0.5 rounded">
                {BRAND_STATIC.brand_tagline}
              </span>
            )}
          </div>
        </Link>
      </div>

      {/* Responsive Search Input Bar */}
      <SearchBar />

      {/* Right side utilities */}
      <div className="flex items-center gap-4">
        <div className="h-8 w-12 bg-slate-50 rounded-lg hidden sm:block border border-slate-100" />
        
        <button className="bg-slate-900 text-white rounded-xl px-4 py-2 text-xs font-black tracking-wide flex items-center gap-2 shadow-sm hover:bg-black transition">
          <span>Bag</span>
          <span className="bg-red-500 text-white font-bold text-[10px] w-4 h-4 rounded-full flex items-center justify-center">0</span>
        </button>
      </div>

    </header>
  );
}