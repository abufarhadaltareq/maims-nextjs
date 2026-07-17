"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

interface ProductMedia {
  id: number;
  media_type: "image" | "video";
  title: string;
  url: string;
  order: number;
}

interface CurrencyPrice {
  currency: string;
  price: string;
  original_price: string | null;
  discount_percentage: number;
}

interface ProductDetail {
  id: number;
  name: string;
  slug: string;
  brand_name?: string;
  description?: string;
  fabric_type?: string;
  stitching_type?: string;
  color_type?: string;
  product_id_sku?: string;
  lining_attached?: string;
  disclaimer?: string;
  // Dynamic Shipping Data from Admin Panel
  shipping_badge_text?: string; 
  shipping_est_days?: number;   
  prices: CurrencyPrice[];
  media: ProductMedia[];
}

export default function ProductDetailPage() {
  const { slug } = useParams();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [recommendations, setRecommendations] = useState<ProductDetail[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Interactive States
  const [activeImage, setActiveImage] = useState<string>("");
  const [selectedSize, setSelectedSize] = useState<string>("M");
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    async function loadProductData() {
      try {
        setLoading(true);
        const res = await fetch(`http://127.0.0.1:8000/api/v1/products/${slug}/`);
        const data = await res.json();
        setProduct(data);

        const primaryImg = data.media?.find((m: ProductMedia) => m.media_type === "image")?.url;
        if (primaryImg) {
          setActiveImage(primaryImg.startsWith("http") ? primaryImg : `http://127.0.0.1:8000${primaryImg}`);
        }

        const recsRes = await fetch(`http://127.0.0.1:8000/api/v1/products/`);
        const recsData = await recsRes.json();
        setRecommendations(recsData.filter((p: ProductDetail) => p.slug !== slug).slice(0, 4));
      } catch (err) {
        console.error("Failed gathering product details:", err);
      } finally {
        setLoading(false);
      }
    }
    if (slug) loadProductData();
  }, [slug]);

  // Dynamic Shipping Date Calculator
  const getEstimatedArrivalDate = (daysAhead: number = 2) => {
    const current = new Date();
    current.setDate(current.getDate() + daysAhead);
    return current.toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric"
    });
  };

  if (loading) {
    return (
      <div className="flex-1 p-8 animate-pulse space-y-8 w-full max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="aspect-[3/4] bg-gray-100 rounded-2xl"></div>
          <div className="space-y-4"><div className="h-8 bg-gray-100 rounded w-3/4"></div></div>
        </div>
      </div>
    );
  }

  if (!product) {
    return <div className="p-8 text-center text-xs font-bold text-slate-400">Exquisite piece could not be located.</div>;
  }

  const priceInfo = product.prices?.[0] || { currency: "PKR", price: "0.00", original_price: null, discount_percentage: 0 };
  const baseImages = product.media?.filter(m => m.media_type === "image") || [];
  const stylingVideos = product.media?.filter(m => m.media_type === "video") || [];

  return (
    <main className="flex-1 min-h-screen bg-white text-slate-900 font-brand w-full overflow-x-hidden px-4 md:px-12 py-8 space-y-16">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        
        {/* LEFT: GALLERY LAYER */}
        <div className="lg:col-span-7 flex flex-col-reverse md:flex-row gap-4 sticky top-6">
          <div className="flex md:flex-col flex-row gap-3 overflow-x-auto md:overflow-x-visible md:w-20 flex-shrink-0 scrollbar-none">
            {baseImages.map((img) => {
              const fullUrl = img.url.startsWith("http") ? img.url : `http://127.0.0.1:8000${img.url}`;
              return (
                <button
                  key={img.id}
                  onClick={() => setActiveImage(fullUrl)}
                  className={`w-16 h-20 md:w-20 md:h-24 rounded-xl overflow-hidden bg-slate-50 flex-shrink-0 border transition-all ${activeImage === fullUrl ? "border-black ring-1 ring-black" : "border-slate-100"}`}
                >
                  <img src={fullUrl} alt={img.title} className="w-full h-full object-cover object-top" />
                </button>
              );
            })}
          </div>

          <div className="flex-1 aspect-[3/4] rounded-2xl bg-slate-50 overflow-hidden border border-slate-100 relative">
            <img src={activeImage || "https://placehold.co/600x800"} alt={product.name} className="w-full h-full object-cover object-top" />
            {priceInfo.original_price && (
              <span className="absolute top-4 left-4 bg-red-600 text-white font-black text-[11px] px-2.5 py-1 rounded-md shadow-sm">
                -{priceInfo.discount_percentage}% OFF
              </span>
            )}
          </div>
        </div>

        {/* RIGHT: DETAILED METADATA CONTROLS */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <span className="text-xs font-black tracking-widest text-slate-400 uppercase block mb-1">
              {product.brand_name || "Maims Original"}
            </span>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-tight mb-2">
              {product.name}
            </h1>
            
            <div className="flex items-baseline gap-3 mt-3">
              <span className="text-xl font-black text-red-600">
                {parseFloat(priceInfo.price).toFixed(2)} {priceInfo.currency}
              </span>
              {priceInfo.original_price && (
                <span className="text-sm font-medium text-slate-400 line-through">
                  {parseFloat(priceInfo.original_price).toFixed(2)} {priceInfo.currency}
                </span>
              )}
            </div>
          </div>

          {/* DYNAMIC SHIPPING PANEL */}
          <div className="p-4 border border-slate-100 bg-slate-50/50 rounded-2xl space-y-3">
            <div className="flex items-center gap-2">
              <span className="bg-blue-600 text-white text-[9px] font-black tracking-wider uppercase px-2 py-0.5 rounded">
                {product.shipping_badge_text || "Express"}
              </span>
              <span className="text-xs font-bold text-slate-700">Instant dispatch, no delays</span>
            </div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 border-t border-slate-100/70 pt-2.5">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg>
                <span>Est. shipping by <strong className="text-slate-900 font-black">{getEstimatedArrivalDate(product.shipping_est_days)}</strong></span>
              </div>
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* SIZING MODULE */}
          <div className="space-y-3">
            <div className="flex justify-between items-center text-[11px] font-black tracking-widest text-slate-400 uppercase">
              <span>Select Available Size</span>
              <button className="text-slate-900 underline font-black lowercase tracking-normal">Size Chart</button>
            </div>
            <div className="flex gap-2">
              {["S", "M", "L", "XL"].map((size) => (
                <button
                  key={size}
                  onClick={() => setSelectedSize(size)}
                  className={`w-10 h-10 text-xs font-bold rounded-xl border transition-all ${selectedSize === size ? "bg-black border-black text-white shadow-sm" : "bg-white border-slate-200 text-slate-700 hover:border-black"}`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* DYNAMIC QUANTITY INCREMENT SELECTOR */}
          <div className="space-y-2">
            <span className="text-[11px] font-black tracking-widest text-slate-400 uppercase block">Quantity</span>
            <div className="flex items-center border border-slate-200 w-32 justify-between rounded-xl px-2 py-1 bg-white">
              <button 
                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                className="p-2 text-slate-400 hover:text-black font-bold transition text-sm"
              >
                —
              </button>
              <span className="text-xs font-black text-slate-900 w-6 text-center">{quantity}</span>
              <button 
                onClick={() => setQuantity(q => q + 1)}
                className="p-2 text-slate-400 hover:text-black font-bold transition text-sm"
              >
                +
              </button>
            </div>
          </div>

          {/* ADD TO BAG TRIGGER ACTION MODULE */}
          <div className="pt-2 space-y-3">
            <button className="w-full bg-black text-white py-4 rounded-xl text-xs font-black tracking-widest uppercase hover:bg-neutral-900 transition shadow-sm">
              Add To Bag — {(parseFloat(priceInfo.price) * quantity).toFixed(2)} {priceInfo.currency}
            </button>
            <button className="w-full bg-slate-50 text-slate-900 py-4 rounded-xl text-xs font-black tracking-widest uppercase border border-slate-100 hover:bg-slate-100 transition">
              Buy It Now
            </button>
          </div>

          {/* PRODUCT DATA SPECIFICATIONS ARRAY */}
          <div className="border border-slate-100 rounded-2xl overflow-hidden bg-slate-50/50">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-100">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Product Details</h3>
            </div>
            <table className="w-full border-collapse text-left text-xs font-bold text-slate-600">
              <tbody>
                <tr className="border-b border-slate-100/60"><td className="p-3 text-slate-400 font-medium w-1/3">Bottom Style</td><td className="p-3 text-slate-900 capitalize">{product.stitching_type || "Standard"}</td></tr>
                <tr className="border-b border-slate-100/60"><td className="p-3 text-slate-400 font-medium">Color Type</td><td className="p-3 text-slate-900 capitalize">{product.color_type || "Default"}</td></tr>
                <tr className="border-b border-slate-100/60"><td className="p-3 text-slate-400 font-medium">Lining Attached</td><td className="p-3 text-slate-900 capitalize">{product.lining_attached || "As shown in picture"}</td></tr>
                <tr className="border-b border-slate-100/60"><td className="p-3 text-slate-400 font-medium">Fabric Type</td><td className="p-3 text-slate-900 capitalize">{product.fabric_type || "Cotton"}</td></tr>
                <tr><td className="p-3 text-slate-400 font-medium">Product ID</td><td className="p-3 text-slate-900 font-mono text-[11px]">{product.product_id_sku || `EKY0${product.id}`}</td></tr>
              </tbody>
            </table>
          </div>

          {/* ADDITIONAL DESCRIPTION MODULE */}
          {product.description && (
            <div className="space-y-2 pt-2">
              <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Additional Description:</h4>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">{product.description}</p>
            </div>
          )}

          {/* DISCLAIMER REGION */}
          <div className="space-y-1.5 pt-2">
            <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Disclaimer:</h4>
            <p className="text-xs text-slate-400 font-medium leading-relaxed italic">
              {product.disclaimer || "Actual product color may vary slightly from the image."}
            </p>
          </div>
        </div>
      </section>

      {/* REEL TRAY MODULE */}
      {stylingVideos.length > 0 && (
        <section className="space-y-4 pt-4 border-t border-slate-100">
          <h2 className="text-sm font-black uppercase tracking-widest text-slate-400">Styling Videos</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {stylingVideos.map((vid) => (
              <div key={vid.id} className="aspect-[9/16] w-full bg-slate-900 rounded-2xl overflow-hidden border border-slate-100 relative group">
                <video src={vid.url.startsWith("http") ? vid.url : `http://127.0.0.1:8000${vid.url}`} controls className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}