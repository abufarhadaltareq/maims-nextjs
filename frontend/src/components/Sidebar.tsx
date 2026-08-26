"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { 
  ChevronDown, 
  LogIn, 
  User, 
  Sparkles, 
  Flame, 
  Compass, 
  ShoppingBag, 
  LogOut 
} from "lucide-react";

export default function Sidebar() {
  const { slug: activeSlug } = useParams();
  const searchParams = useSearchParams();
  const activeFilter = searchParams.get("filter");
  const router = useRouter();
  
  const [categories, setCategories] = useState<any[]>([]);
  const [openDropdowns, setOpenDropdowns] = useState<Record<number, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<{ username: string; token: string } | null>(null);

  // Timeouts for smooth hover mouse leave handling
  const hoverTimeouts = useRef<Record<number, NodeJS.Timeout>>({});

  useEffect(() => {
    // 1. Check Auth in localStorage
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("token");
      const username = localStorage.getItem("username");
      if (token) {
        setUser({ token, username: username || "Customer" });
      }
    }

    // 2. Fetch Categories from Django
    async function fetchSidebarMenu() {
      try {
        const res = await fetch("http://localhost:8000/api/v1/categories/", {
          credentials: "include",
        });
        if (!res.ok) return;
        const data = await res.json();
        setCategories(data);
        
        // Auto-expand parent category if active subcategory matches current URL
        if (activeSlug && Array.isArray(data)) {
          data.forEach((parent) => {
            if (parent.children?.some((child: any) => child.slug === activeSlug)) {
              setOpenDropdowns((prev) => ({ ...prev, [parent.id]: true }));
            }
          });
        }
      } catch (err) {
        console.error("Error loading sidebar navigation:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchSidebarMenu();
  }, [activeSlug]);

  // 🌟 Smooth Hover Handlers
  const handleMouseEnter = (id: number) => {
    if (hoverTimeouts.current[id]) {
      clearTimeout(hoverTimeouts.current[id]);
    }
    setOpenDropdowns((prev) => ({ ...prev, [id]: true }));
  };

  const handleMouseLeave = (id: number) => {
    // Small delay so moving cursor to child links doesn't abruptly collapse the menu
    hoverTimeouts.current[id] = setTimeout(() => {
      setOpenDropdowns((prev) => ({ ...prev, [id]: false }));
    }, 150);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    setUser(null);
    router.push("/login");
  };

  // 🌟 Recursive Category Tree with Hover Triggers
  const renderCategoryTree = (nodes: any[], depth = 0) => {
    return nodes.map((node) => {
      const hasChildren = node.children && node.children.length > 0;
      const isOpen = !!openDropdowns[node.id];
      const isActive = activeSlug === node.slug;

      return (
        <div 
          key={node.id} 
          className="w-full"
          onMouseEnter={() => hasChildren && handleMouseEnter(node.id)}
          onMouseLeave={() => hasChildren && handleMouseLeave(node.id)}
        >
          <div
            className={`group flex items-center justify-between py-2.5 px-3 rounded-xl transition-all duration-200 cursor-pointer ${
              isActive 
                ? "bg-black text-white font-bold shadow-xs" 
                : "text-slate-700 hover:bg-slate-100/90 hover:text-slate-900"
            }`}
          >
            <Link
              href={`/category/${node.slug}`}
              className="flex-1 flex items-center gap-2 text-xs uppercase tracking-wider font-semibold"
              style={{ paddingLeft: `${depth * 8}px` }}
            >
              {depth > 0 && (
                <span className="w-1.5 h-1.5 rounded-full bg-slate-300 group-hover:bg-slate-600 transition-colors" />
              )}
              {node.name}
            </Link>

            {hasChildren && (
              <div className="p-1 rounded-md text-slate-400 group-hover:text-slate-700">
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-300 ${
                    isOpen ? "rotate-180 text-black font-bold" : ""
                  }`}
                />
              </div>
            )}
          </div>

          {/* 🌟 Smooth Height Transition on Hover */}
          {hasChildren && (
            <div
              className={`grid transition-all duration-300 ease-in-out ${
                isOpen ? "grid-rows-[1fr] opacity-100 my-1" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden border-l-2 border-slate-200 ml-4 pl-1 space-y-1">
                {renderCategoryTree(node.children, depth + 1)}
              </div>
            </div>
          )}
        </div>
      );
    });
  };

  if (loading) {
    return (
      <aside className="w-64 border-r border-slate-200/80 bg-white p-6 space-y-6 animate-pulse h-screen shrink-0">
        <div className="h-4 bg-slate-100 rounded w-1/2" />
        <div className="space-y-3 pt-4">
          <div className="h-8 bg-slate-100 rounded-xl w-full" />
          <div className="h-8 bg-slate-100 rounded-xl w-full" />
          <div className="h-8 bg-slate-100 rounded-xl w-full" />
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-64 border-r border-slate-200/80 bg-white flex flex-col h-screen shrink-0 select-none shadow-xs">
      {/* 1. Header (Clean Catalog Title) */}
      <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-slate-900" />
          <span className="text-[11px] font-black uppercase tracking-widest text-slate-900">
            Catalog Navigation
          </span>
        </div>
      </div>

      <div className="p-4 flex-1 overflow-y-auto space-y-6 scrollbar-thin">
        {/* 2. Functional Quick Discover Highlights */}
        <div>
          <p className="px-3 text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
            Quick Discover
          </p>
          <div className="space-y-1">
            <Link
              href="/products?filter=new"
              className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                activeFilter === "new" 
                  ? "bg-amber-500 text-white shadow-xs" 
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span className="flex items-center gap-2">
                <Sparkles className={`w-3.5 h-3.5 ${activeFilter === "new" ? "text-white" : "text-amber-500"}`} />
                New Arrivals
              </span>
              <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase ${
                activeFilter === "new" ? "bg-white text-amber-800" : "bg-amber-100 text-amber-800"
              }`}>
                New
              </span>
            </Link>

            <Link
              href="/products?filter=trending"
              className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                activeFilter === "trending" 
                  ? "bg-rose-600 text-white shadow-xs" 
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span className="flex items-center gap-2">
                <Flame className={`w-3.5 h-3.5 ${activeFilter === "trending" ? "text-white" : "text-rose-500"}`} />
                Trending Now
              </span>
              <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase ${
                activeFilter === "trending" ? "bg-white text-rose-800" : "bg-rose-100 text-rose-800"
              }`}>
                Hot
              </span>
            </Link>
          </div>
        </div>

        {/* 3. Hover-Enabled Category Tree */}
        <nav className="space-y-1">
          <p className="px-3 text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
            Catalog & Collections
          </p>
          {categories.length === 0 ? (
            <p className="px-3 text-xs text-slate-400 italic">No categories found.</p>
          ) : (
            renderCategoryTree(categories)
          )}
        </nav>
      </div>

      {/* 4. Bottom Footer (User Auth & Cart Link) */}
      <div className="p-4 border-t border-slate-100 bg-slate-50/80">
        {user ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-xs">
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
                  {user.username.charAt(0).toUpperCase()}
                </div>
                <div className="overflow-hidden">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {user.username}
                  </p>
                  <p className="text-[10px] text-slate-400 font-medium">Logged in</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                title="Logout"
              >
                <LogOut size={14} />
              </button>
            </div>

            <Link
              href="/checkout"
              className="flex items-center justify-center gap-2 text-slate-600 hover:text-slate-900 text-xs font-semibold py-1 transition-colors"
            >
              <ShoppingBag size={13} />
              <span>View Cart & Checkout</span>
            </Link>
          </div>
        ) : (
          <Link
            href="/login"
            className="flex items-center justify-center gap-2 bg-slate-900 text-white font-bold py-3 px-4 rounded-xl text-xs hover:bg-neutral-800 transition-all shadow-sm active:scale-98"
          >
            <LogIn size={15} />
            <span>Login / Register</span>
          </Link>
        )}
      </div>
    </aside>
  );
}