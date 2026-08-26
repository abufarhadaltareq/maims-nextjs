"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useCartStore } from "@/store/useCartStore";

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
  shipping_badge_text?: string; 
  shipping_est_days?: number;   
  prices: CurrencyPrice[];
  media: ProductMedia[];
}

export default function ProductDetailPage() {
  const { slug } = useParams();
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [recommendations, setRecommendations] = useState<ProductDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [activeImage, setActiveImage] = useState<string>("");
  const [selectedSize, setSelectedSize] = useState<string>("M");
  const [quantity, setQuantity] = useState<number>(1);

  const priceInfo = product?.prices?.[0] || { currency: "PKR", price: "0.00", original_price: null, discount_percentage: 0 };

  useEffect(() => {
    async function loadProductData() {
      try {
        setLoading(true);

        // 1. Safe Product Fetch
        const res = await fetch(`http://localhost:8000/api/v1/products/${slug}/`);
        if (!res.ok) {
          const text = await res.text();
          console.error(`Product API Error (${res.status}):`, text);
          setProduct(null);
          return;
        }
        const data = await res.json();
        setProduct(data);

        const primaryImg = data.media?.find((m: ProductMedia) => m.media_type === "image")?.url;
        if (primaryImg) {
          setActiveImage(primaryImg.startsWith("http") ? primaryImg : `http://localhost:8000${primaryImg}`);
        }

        // 2. Safe Recommendations Fetch
        const recsRes = await fetch(`http://localhost:8000/api/v1/products/`);
        if (recsRes.ok) {
          const recsData = await recsRes.json();
          if (Array.isArray(recsData)) {
            setRecommendations(recsData.filter((p: ProductDetail) => p.slug !== slug).slice(0, 4));
          }
        } else {
          console.warn(`Recommendations API returned status: ${recsRes.status}`);
        }

      } catch (err) {
        console.error("Failed gathering product details:", err);
      } finally {
        setLoading(false);
      }
    }
    if (slug) loadProductData();
  }, [slug]);

  // Handle Add to Bag
  const handleAddToCart = async () => {
    if (!product || isSubmitting) return;

    try {
      setIsSubmitting(true);
      await addItem(product.id, selectedSize, "unstitched", quantity);
    } catch (err) {
      console.error("Error adding to cart:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Buy It Now -> Add to Cart + Redirect directly to Checkout
  const handleBuyNow = async () => {
    if (!product || isSubmitting) return;

    try {
      setIsSubmitting(true);
      await addItem(product.id, selectedSize, "unstitched", quantity);
      router.push("/checkout");
    } catch (err) {
      console.error("Error during Buy Now execution:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getEstimatedArrivalDate = (daysAhead: number = 2) => {
    const current = new Date();
    current.setDate(current.getDate() + daysAhead);
    return current.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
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

  if (!product) return <div className="p-8 text-center text-xs font-bold text-slate-400">Exquisite piece could not be located.</div>;

  const baseImages = product.media?.filter(m => m.media_type === "image") || [];

  return (
    <main className="flex-1 min-h-screen bg-white text-slate-900 font-brand w-full overflow-x-hidden px-4 md:px-12 py-8 space-y-16">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Media / Image Gallery */}
        <div className="lg:col-span-7 flex flex-col-reverse md:flex-row gap-4 sticky top-6">
          <div className="flex md:flex-col flex-row gap-3 overflow-x-auto md:overflow-x-visible md:w-20 flex-shrink-0 scrollbar-none">
            {baseImages.map((img) => {
              const fullUrl = img.url.startsWith("http") ? img.url : `http://localhost:8000${img.url}`;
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

        {/* Product Details & Actions */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <span className="text-xs font-black tracking-widest text-slate-400 uppercase block mb-1">{product.brand_name || "Maims Original"}</span>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-tight mb-2">{product.name}</h1>
            <div className="flex items-baseline gap-3 mt-3">
              <span className="text-xl font-black text-red-600">{parseFloat(priceInfo.price).toFixed(2)} {priceInfo.currency}</span>
              {priceInfo.original_price && <span className="text-sm font-medium text-slate-400 line-through">{parseFloat(priceInfo.original_price).toFixed(2)} {priceInfo.currency}</span>}
            </div>
          </div>

          <div className="p-4 border border-slate-100 bg-slate-50/50 rounded-2xl space-y-3">
            <div className="flex items-center gap-2">
              <span className="bg-blue-600 text-white text-[9px] font-black tracking-wider uppercase px-2 py-0.5 rounded">{product.shipping_badge_text || "Express"}</span>
              <span className="text-xs font-bold text-slate-700">Instant dispatch, no delays</span>
            </div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 border-t border-slate-100/70 pt-2.5">
              <span>Est. shipping by <strong className="text-slate-900 font-black">{getEstimatedArrivalDate(product.shipping_est_days)}</strong></span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-center text-[11px] font-black tracking-widest text-slate-400 uppercase">
              <span>Select Available Size</span>
              <button className="text-slate-900 underline font-black lowercase">Size Chart</button>
            </div>
            <div className="flex gap-2">
              {["S", "M", "L", "XL"].map((size) => (
                <button 
                  key={size} 
                  onClick={() => setSelectedSize(size)} 
                  className={`w-10 h-10 text-xs font-bold rounded-xl border ${selectedSize === size ? "bg-black text-white" : "bg-white border-slate-200"}`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-[11px] font-black tracking-widest text-slate-400 uppercase">Quantity</span>
            <div className="flex items-center border border-slate-200 w-32 justify-between rounded-xl px-2 py-1 bg-white">
              <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="p-2 text-slate-400">—</button>
              <span className="text-xs font-black w-6 text-center">{quantity}</span>
              <button onClick={() => setQuantity(q => q + 1)} className="p-2 text-slate-400">+</button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 space-y-3">
            <button 
              type="button"
              onClick={handleAddToCart} 
              disabled={isSubmitting}
              className="w-full bg-black text-white py-4 rounded-xl text-xs font-black tracking-widest uppercase hover:bg-neutral-900 transition shadow-sm disabled:opacity-50"
            >
              {isSubmitting ? "Updating Bag..." : `Add To Bag — ${(parseFloat(priceInfo.price) * quantity).toFixed(2)} ${priceInfo.currency}`}
            </button>
            
            <button 
              type="button"
              onClick={handleBuyNow}
              disabled={isSubmitting}
              className="w-full bg-slate-50 text-slate-900 py-4 rounded-xl text-xs font-black tracking-widest uppercase border border-slate-100 hover:bg-slate-100 transition disabled:opacity-50"
            >
              {isSubmitting ? "Redirecting..." : "Buy It Now"}
            </button>
          </div>

          {/* Meta Info */}
          <div className="border border-slate-100 rounded-2xl overflow-hidden bg-slate-50/50">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-100">
              <h3 className="text-xs font-black uppercase text-slate-800">Product Details</h3>
            </div>
            <table className="w-full text-left text-xs font-bold text-slate-600">
              <tbody>
                <tr>
                  <td className="p-3 text-slate-400">Bottom Style</td>
                  <td className="p-3 text-slate-900">{product.stitching_type || "Standard"}</td>
                </tr>
                <tr>
                  <td className="p-3 text-slate-400">Fabric Type</td>
                  <td className="p-3 text-slate-900">{product.fabric_type || "Cotton"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}