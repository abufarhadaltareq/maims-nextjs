"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useCartStore } from "@/store/useCartStore";
import { Sparkles, Flame, ShoppingBag } from "lucide-react";

function ProductsView() {
  const searchParams = useSearchParams();
  const filterParam = searchParams.get("filter");
  const { addItem } = useCartStore();

  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      try {
        const res = await fetch("http://localhost:8000/api/v1/latest-products/", {
          credentials: "include",
        });
        if (!res.ok) return;
        const data = await res.json();
        
        if (filterParam === "new") {
          setProducts(data.slice(0, 8));
        } else if (filterParam === "trending") {
          setProducts([...data].reverse());
        } else {
          setProducts(data);
        }
      } catch (err) {
        console.error("Error fetching products:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, [filterParam]);

  const pageTitle = filterParam === "new" 
    ? "New Arrivals" 
    : filterParam === "trending" 
    ? "Trending Collection" 
    : "All Catalog Products";

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-10 space-y-8">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white p-8 md:p-12 rounded-3xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-amber-300">
            {filterParam === "new" ? (
              <><Sparkles size={14} /> Fresh Drop</>
            ) : filterParam === "trending" ? (
              <><Flame size={14} /> High Demand</>
            ) : (
              "Maims Studio Catalog"
            )}
          </div>
          <h1 className="text-3xl md:text-5xl font-black uppercase tracking-widest">{pageTitle}</h1>
          <p className="text-slate-400 text-sm max-w-md font-medium">
            Explore handcrafted fashion, designer festive wear, and signature collections.
          </p>
        </div>
      </div>

      {/* Products Grid */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="bg-slate-100 rounded-2xl h-80 animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 bg-slate-50 rounded-3xl border border-slate-100">
          <p className="text-slate-500 font-bold mb-4">No products found for this selection.</p>
          <Link href="/" className="inline-flex items-center gap-2 bg-black text-white px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-widest">
            Back to Home
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {products.map((product) => {
            const rawImg = product.get_thumbnail || product.get_image || product.media?.[0]?.url || "";
            const imageSrc = rawImg ? (rawImg.startsWith("http") ? rawImg : `http://localhost:8000${rawImg}`) : "https://placehold.co/400x500?text=MAIMS";
            
            const price = product.prices?.[0]?.price || "19.99";
            const currency = product.prices?.[0]?.currency || "SEK";

            return (
              <div 
                key={product.id} 
                className="group border border-slate-100 rounded-2xl p-3 bg-white hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
              >
                {/* Product Image & Link */}
                <Link href={`/products/${product.slug}`} className="block relative overflow-hidden rounded-xl bg-slate-100 aspect-3/4 mb-3">
                  <img
                    src={imageSrc}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  {filterParam === "new" && (
                    <span className="absolute top-2 left-2 bg-amber-500 text-white text-[9px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider shadow-xs">
                      New
                    </span>
                  )}
                </Link>

                {/* Info */}
                <div className="space-y-1 mb-4 px-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    {product.brand_name || "Maims"}
                  </p>
                  <Link href={`/products/${product.slug}`}>
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-amber-600 transition-colors line-clamp-1">
                      {product.name}
                    </h3>
                  </Link>
                  <p className="text-sm font-black text-slate-900 pt-1">
                    {price} {currency}
                  </p>
                </div>

                {/* Add To Bag */}
                <button
                  type="button"
                  onClick={() => addItem(product.id, "M", "unstitched", 1)}
                  className="w-full bg-slate-900 text-white hover:bg-black py-2.5 rounded-xl font-black uppercase text-[10px] tracking-wider transition-all flex items-center justify-center gap-2 active:scale-98"
                >
                  <ShoppingBag size={14} />
                  Add To Bag
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center font-bold">Loading Catalog...</div>}>
      <ProductsView />
    </Suspense>
  );
}