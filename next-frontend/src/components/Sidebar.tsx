"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronDown, LogIn, LayoutGrid, User } from "lucide-react";

interface CategoryNode {
  id: number;
  name: string;
  slug: string;
  children?: CategoryNode[];
}

export default function Animated3DSidebar() {
  const { slug: activeSlug } = useParams();
  const [categories, setCategories] = useState<CategoryNode[]>([]);
  const [openDropdowns, setOpenDropdowns] = useState<Record<number, boolean>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSidebarMenu() {
      try {
        const res = await fetch("http://127.0.0.1:8000/api/v1/categories/");
        const data = await res.json();
        setCategories(data);
        
        const initialState: Record<number, boolean> = {};
        const findAndExpand = (nodes: CategoryNode[]) => {
          nodes.forEach(node => {
            if (node.slug === activeSlug) initialState[node.id] = true;
            if (node.children) {
              if (findAndExpand(node.children)) initialState[node.id] = true;
            }
          });
          return Object.values(initialState).includes(true);
        };
        findAndExpand(data);
        setOpenDropdowns(initialState);
      } catch (err) {
        console.error("Error loading sidebar navigation:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchSidebarMenu();
  }, [activeSlug]);

  const toggleDropdown = (id: number) => {
    setOpenDropdowns((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderCategoryTree = (nodes: CategoryNode[], depth = 0) => {
    return nodes.map((node) => {
      const hasChildren = node.children && node.children.length > 0;
      const isOpen = !!openDropdowns[node.id];
      const isActive = activeSlug === node.slug;

      return (
        <div key={node.id} className="w-full">
          <div className="flex items-center justify-between py-1.5 px-3 rounded-lg hover:bg-slate-100 transition-all cursor-pointer">
            <Link
              href={`/category/${node.slug}`}
              className={`text-sm font-medium ${isActive ? "text-indigo-600 font-bold" : "text-slate-600 hover:text-slate-900"}`}
              style={{ paddingLeft: `${depth * 10}px` }}
            >
              {node.name}
            </Link>
            {hasChildren && (
              <ChevronDown 
                onClick={() => toggleDropdown(node.id)}
                className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} 
              />
            )}
          </div>
          {hasChildren && isOpen && (
            <div className="border-l border-slate-200 ml-5 my-1">
              {renderCategoryTree(node.children!, depth + 1)}
            </div>
          )}
        </div>
      );
    });
  };

  if (loading) return <aside className="w-64 border-r border-slate-200 bg-white p-6 animate-pulse" />;

  return (
    <aside className="w-64 border-r border-slate-200 bg-white flex flex-col h-screen">
      <div className="p-6 flex-1 overflow-y-auto">
        <div className="flex items-center gap-2 mb-8 px-2">
          <div className="bg-slate-900 p-1.5 rounded-lg text-white"><LayoutGrid size={18} /></div>
          <span className="font-bold text-slate-800">Maims Browse</span>
        </div>

        <nav className="space-y-6">
          <div>
            <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Catalog & Inventory</p>
            {renderCategoryTree(categories)}
          </div>
        </nav>
      </div>

      <div className="p-4 border-t border-slate-100 bg-slate-50/50">
        <Link href="/login" className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white hover:shadow-sm transition-all text-slate-700 mb-4">
          <LogIn size={18} />
          <span className="text-sm font-semibold">Login / Signup</span>
        </Link>
        <div className="flex items-center gap-3 px-3">
          <div className="bg-slate-800 text-white p-2 rounded-full text-xs font-bold"><User size={14} /></div>
          <div>
            <p className="text-xs font-bold text-slate-900">farhad</p>
            <p className="text-[10px] text-slate-500">farhadaltareq@gmail.com</p>
          </div>
        </div>
      </div>
    </aside>
  );
}