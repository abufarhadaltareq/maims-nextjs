"use client";

import { useEffect } from "react";
import { useCartStore } from "@/store/useCartStore";
import { X, Trash2, Plus, Minus, ShoppingBag } from "lucide-react";
import Link from "next/link";

export const CartDrawer = () => {
  const { 
    items, 
    totalPrice, 
    removeItem, 
    updateQuantity, 
    closeCart, 
    isOpen, 
    isLoading,
    fetchCart
  } = useCartStore();

  // Automatically sync cart items with backend when drawer opens
  useEffect(() => {
    if (isOpen) {
      fetchCart();
    }
  }, [isOpen, fetchCart]);

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 z-40 transition-opacity" 
        onClick={closeCart} 
      />
      
      {/* Slide-over Panel */}
      <div className="fixed inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl z-50 flex flex-col">
        
        {/* Header */}
        <div className="p-6 border-b flex justify-between items-center">
          <h2 className="text-lg font-black uppercase tracking-widest text-slate-900">
            Your Bag ({items.length})
          </h2>
          <button 
            type="button"
            onClick={closeCart} 
            className="p-2 hover:bg-slate-100 rounded-full transition"
            aria-label="Close cart"
          >
            <X size={20} />
          </button>
        </div>

        {/* Cart Item List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-4">
              <ShoppingBag size={48} strokeWidth={1} />
              <p className="font-bold">Your bag is empty.</p>
            </div>
          ) : (
            items.map((item: any) => {
              // Extract fields with fallbacks for flat or nested Django models
              const title = item.product_name || item.product?.name || "Product Item";
              
              // Handle image URL
              let rawImg = item.product_image || item.product?.media?.[0]?.url || "";
              const imageSrc = rawImg ? (rawImg.startsWith("http") ? rawImg : `http://localhost:8000${rawImg}`) : "";

              // Extract price value (flat unit_price, nested price list, or item total)
              const rawPrice = 
                item.unit_price ?? 
                item.product?.prices?.[0]?.price ?? 
                item.total_cost ?? 
                0;
                
              const unitPriceNum = parseFloat(String(rawPrice));
              const lineTotal = (unitPriceNum * item.quantity).toFixed(2);

              return (
                <div key={item.id} className="flex gap-4 items-center border-b pb-4 border-slate-100 last:border-0">
                  {/* Thumbnail */}
                  {imageSrc ? (
                    <img 
                      src={imageSrc} 
                      alt={title} 
                      className="w-16 h-20 bg-slate-100 rounded-lg object-cover shrink-0" 
                    />
                  ) : (
                    <div className="w-16 h-20 bg-slate-100 rounded-lg shrink-0 flex items-center justify-center text-slate-300 font-bold text-xs p-2 text-center">
                      <ShoppingBag size={20} />
                    </div>
                  )}

                  {/* Info */}
                  <div className="flex-1 flex flex-col justify-between h-full py-1">
                    <div>
                      <p className="font-bold text-sm text-slate-900 line-clamp-1">
                        {title}
                      </p>
                      <p className="text-xs text-slate-500 font-medium mt-0.5">
                        {item.size || 'M'} • {item.stitching_selected || 'unstitched'}
                      </p>
                      <p className="text-xs font-black text-slate-900 mt-1">
                        {lineTotal} SEK
                      </p>
                    </div>

                    {/* Quantity Controls & Delete */}
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center border border-slate-200 rounded-lg">
                        <button 
                          type="button"
                          onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))} 
                          className="px-2 py-1 text-slate-600 hover:bg-slate-100 rounded-l-lg transition active:bg-slate-200 disabled:opacity-40"
                          disabled={isLoading}
                        >
                          <Minus size={12} />
                        </button>
                        <span className="text-xs font-bold w-6 text-center">{item.quantity}</span>
                        <button 
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)} 
                          className="px-2 py-1 text-slate-600 hover:bg-slate-100 rounded-r-lg transition active:bg-slate-200 disabled:opacity-40"
                          disabled={isLoading}
                        >
                          <Plus size={12} />
                        </button>
                      </div>

                      <button 
                        type="button"
                        onClick={() => removeItem(item.id)} 
                        className="text-slate-400 hover:text-red-600 transition p-1 disabled:opacity-40"
                        disabled={isLoading}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t bg-slate-50">
          <div className="flex justify-between items-center mb-6">
            <span className="font-bold text-slate-500">Subtotal</span>
            <span className="text-xl font-black text-slate-900">
              {totalPrice} SEK
            </span>
          </div>
          
          <Link
            href="/checkout"
            onClick={closeCart}
            className={`w-full text-center block bg-black text-white py-4 rounded-xl font-black uppercase tracking-widest text-xs hover:bg-neutral-800 transition ${
              items.length === 0 ? "pointer-events-none opacity-50" : ""
            }`}
          >
            Proceed to Checkout
          </Link>
        </div>
      </div>
    </>
  );
};