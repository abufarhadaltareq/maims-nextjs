"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";

interface SearchResultItem {
  id: number;
  name: string;
  slug: string;
  brand_name?: string;
  get_thumbnail?: string;
}

export default function SearchBar() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setQuery("");
        setResults([]);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`http://127.0.0.1:8000/api/v1/products/?search=${query}`);
        const data = await res.json();
        setResults(Array.isArray(data) ? data.slice(0, 5) : []);
      } catch (err) {
        console.error("Search fetch failed:", err);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  return (
    <div ref={searchRef} className="flex-1 max-w-md mx-4 md:mx-8 relative">
      {/* Desktop Search */}
      <div className="hidden md:block relative w-full">
        <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
          <svg className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </span>
        <input
          type="text"
          placeholder="Search for clothes, designer collections..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full text-xs font-semibold bg-slate-50 border border-slate-100/80 rounded-xl pl-10 pr-4 py-2.5 text-slate-800 placeholder-slate-400 outline-none focus:bg-white focus:border-black/40 transition duration-200"
        />
      </div>

      {/* Mobile Trigger */}
      <div className="md:hidden flex justify-end">
        <button onClick={() => setIsMobileOpen(true)} className="p-2 text-slate-600 hover:text-black rounded-xl">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </button>
      </div>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 bg-white z-50 p-4 flex flex-col md:hidden">
          <div className="flex items-center gap-3 mb-4">
            <button onClick={() => { setIsMobileOpen(false); setQuery(""); setResults([]); }} className="p-2 text-slate-500">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <input
              type="text"
              autoFocus
              placeholder="Search items..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-1 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none"
            />
          </div>
          <div className="flex-1 overflow-y-auto">
            {loading && <div className="p-4 text-xs font-bold text-slate-400">Searching...</div>}
            {results.map((item) => (
              <Link
                key={item.id}
                href={`/products/${item.slug}`}
                onClick={() => { setIsMobileOpen(false); setQuery(""); setResults([]); }}
                className="flex items-center gap-4 py-3 border-b border-slate-50"
              >
                <div className="w-10 h-12 bg-slate-50 rounded-lg overflow-hidden flex-shrink-0">
                  <img src={item.get_thumbnail ? (item.get_thumbnail.startsWith("http") ? item.get_thumbnail : `http://127.0.0.1:8000${item.get_thumbnail}`) : "https://placehold.co/100x120"} alt="" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-800">{item.name}</h4>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">{item.brand_name || "Maims Studio"}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Desktop Dropdown Panel */}
      {query.trim().length >= 2 && results.length > 0 && (
        <div className="hidden md:block absolute left-0 right-0 top-full mt-2 bg-white border border-slate-100 rounded-2xl shadow-xl z-50 overflow-hidden divide-y divide-slate-50">
          {results.map((item) => (
            <Link
              key={item.id}
              href={`/products/${item.slug}`}
              onClick={() => { setQuery(""); setResults([]); }}
              className="flex items-center gap-4 p-3 hover:bg-slate-50 transition"
            >
              <div className="w-8 h-10 bg-slate-100 rounded-md overflow-hidden flex-shrink-0 border">
                <img 
                  src={item.get_thumbnail ? (item.get_thumbnail.startsWith("http") ? item.get_thumbnail : `http://127.0.0.1:8000${item.get_thumbnail}`) : "https://placehold.co/100x120"} 
                  alt="" 
                  className="w-full h-full object-cover" 
                />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-xs font-black text-slate-800 truncate">{item.name}</h4>
                <span className="text-[9px] font-black text-slate-400 uppercase block mt-0.5">{item.brand_name || "Maims Original"}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}