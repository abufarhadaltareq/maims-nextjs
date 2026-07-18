"use client";

import { useState, useEffect } from "react";

interface CurrencyPriceData {
  currency: string;
  price: string;
  original_price: string | null;
  discount_percentage: number;
}

interface ProductMediaData {
  id: number;
  media_type: string;
  title: string;
  url: string; // Matches 'url' from your ProductMediaSerializer
  order: number;
}

interface ProductCatalogItem {
  id: number;
  name: string;
  slug: string;
  brand_name?: string;
  get_thumbnail: string; // Matches your serializer
  get_image: string;     // Matches your serializer
  fabric_type?: string;
  stitching_type?: string;
  prices: CurrencyPriceData[]; // 🌟 Matches 'prices' from ProductSerializer
  media: ProductMediaData[];   // 🌟 Matches 'media' from ProductSerializer
}

export default function HomeNewArrivalsPage() {
  const [products, setProducts] = useState<ProductCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Helper to extract prices safely matching your Serializer layer data structure
  const getDisplayPriceInfo = (product: ProductCatalogItem, targetCurrency: string = "USD") => {
    let tier = product.prices?.find(
      (p) => p.currency.toUpperCase() === targetCurrency.toUpperCase()
    );
    
    // Fallback to first available pricing tier if chosen currency isn't defined yet
    if (!tier && product.prices && product.prices.length > 0) {
      tier = product.prices[0];
    }

    if (tier) {
      return {
        currency: tier.currency.toUpperCase(),
        price: parseFloat(tier.price).toFixed(2),
        original_price: tier.original_price ? parseFloat(tier.original_price).toFixed(2) : null,
        discount_percentage: tier.discount_percentage,
      };
    }

    return { currency: targetCurrency.toUpperCase(), price: "0.00", original_price: null, discount_percentage: 0 };
  };

  // Helper to resolve product image from gallery or thumbnails safely
  const getDisplayImage = (product: ProductCatalogItem) => {
    // 1. Try primary gallery media array first (matching serializer field 'media')
    const primaryMedia = product.media?.find((m) => m.media_type === "image" || m.order === 0);
    if (primaryMedia?.url) {
      return primaryMedia.url.startsWith("http") ? primaryMedia.url : `http://127.0.0.1:8000${primaryMedia.url}`;
    }

    // 2. Fall back to your main thumbnail/image properties
    if (product.get_thumbnail) {
      return product.get_thumbnail.startsWith("http") ? product.get_thumbnail : `http://127.0.0.1:8000${product.get_thumbnail}`;
    }
    if (product.get_image) {
      return product.get_image.startsWith("http") ? product.get_image : `http://127.0.0.1:8000${product.get_image}`;
    }

    return "https://placehold.co/400x533?text=No+Image";
  };

  useEffect(() => {
    async function fetchNewArrivals() {
      try {
        setLoading(true);
        const res = await fetch("http://127.0.0.1:8000/api/v1/products/");
        const data = await res.json();
        setProducts(data);
      } catch (err) {
        console.error("Home product loader issue:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchNewArrivals();
  }, []);

  if (loading) {
    return (
      <div className="p-8 animate-pulse grid grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-80 bg-gray-50 rounded-2xl"></div>
        ))}
      </div>
    );
  }

  return (
    <main className="flex-1 bg-white px-8 py-8 text-slate-900">
      {/* 🌟 HERO/BANNER CONTAINER ROW */}
      <div className="w-full h-[300px] bg-slate-100 rounded-3xl overflow-hidden mb-10 relative border border-slate-200/60 shadow-sm flex items-center px-12">
        <div className="z-10 max-w-md space-y-2">
          <span className="text-[10px] font-bold text-red-600 uppercase tracking-widest bg-red-50 px-2 py-1 rounded-md">
            Maims Design Studio
          </span>
          <h2 className="text-4xl font-black tracking-tight text-slate-950">The Luxury Edit</h2>
          <p className="text-xs text-slate-500 font-medium">Experience exquisite fabrics and tailored fits crafted meticulously for the modern lifestyle.</p>
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/40 to-transparent mix-blend-multiply" />
      </div>

      <div className="mb-8">
        <h1 className="text-3xl font-black tracking-tight">New Arrivals</h1>
        <p className="text-xs text-slate-400 font-medium mt-1">Freshly added pieces from our design room.</p>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
        {products.map((product) => {
          const targetPrice = getDisplayPriceInfo(product, "USD");
          const targetImage = getDisplayImage(product);

          return (
            <a key={product.id} href={`/products/${product.slug}`} className="group relative flex flex-col cursor-pointer">
              
              <div className="aspect-[3/4] w-full rounded-2xl bg-slate-50 overflow-hidden mb-3 relative border border-slate-100">
                <img 
                  src={targetImage} 
                  alt={product.name} 
                  className="w-full h-full object-cover object-top transition duration-500 group-hover:scale-[1.03]"
                />
                
                {targetPrice.original_price && targetPrice.discount_percentage > 0 && (
                  <span className="absolute top-3 left-3 bg-red-500 text-white font-black text-[10px] px-2 py-0.5 rounded-md shadow-sm">
                    -{targetPrice.discount_percentage}% OFF
                  </span>
                )}
              </div>

              <div className="px-1 flex-1 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">
                    {product.brand_name || "Maims Original"}
                  </span>
                  <h3 className="text-xs font-bold text-slate-800 group-hover:text-black tracking-wide leading-tight line-clamp-1 mb-2">
                    {product.name}
                  </h3>
                </div>

                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-sm font-black text-slate-950">
                    {targetPrice.currency} {targetPrice.price}
                  </span>
                  {targetPrice.original_price && (
                    <span className="text-xs font-medium text-slate-400 line-through">
                      {targetPrice.currency} {targetPrice.original_price}
                    </span>
                  )}
                </div>
              </div>

            </a>
          );
        })}
      </section>
    </main>
  );
}