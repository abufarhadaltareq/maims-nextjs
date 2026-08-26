"use client";

import Link from "next/link";
import { CheckCircle2, ShoppingBag } from "lucide-react";
import { useParams } from "next/navigation";

export default function OrderSuccessPage() {
  const params = useParams();
  const orderId = params.id;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
      <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6">
        <CheckCircle2 size={36} />
      </div>

      <h1 className="text-2xl font-black uppercase tracking-widest text-slate-900 mb-2">
        Order Confirmed!
      </h1>
      
      <p className="text-slate-500 font-medium text-sm mb-6">
        Thank you for your purchase. Your order <span className="font-bold text-slate-900">#{orderId}</span> has been received and is being processed.
      </p>

      <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl w-full text-xs text-slate-600 mb-8 space-y-1">
        <p>📧 A confirmation email has been sent to your inbox.</p>
        <p>🚚 Our team is preparing your package for dispatch.</p>
      </div>

      <Link 
        href="/" 
        className="w-full bg-black text-white py-4 rounded-xl font-black uppercase tracking-widest text-xs hover:bg-neutral-800 transition flex items-center justify-center gap-2"
      >
        <ShoppingBag size={16} />
        Continue Shopping
      </Link>
    </div>
  );
}