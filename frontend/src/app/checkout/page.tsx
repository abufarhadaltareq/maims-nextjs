"use client";

import { useState, useEffect } from "react";
import { useCartStore } from "@/store/useCartStore";
import Link from "next/link";
import { CreditCard, Banknote, CheckCircle2, ShoppingBag } from "lucide-react";

export default function CheckoutPage() {
  const { items, totalPrice, fetchCart } = useCartStore();

  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    address: "",
    zipcode: "",
    place: "",
  });

  const [paymentMethod, setPaymentMethod] = useState<"stripe" | "cod">("cod");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [completedOrder, setCompletedOrder] = useState<any>(null);

  // Auto-fill logged in user
  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;

      try {
        const res = await fetch("http://localhost:8000/api/v1/profile/", {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Token ${token}`,
          },
          credentials: "include",
        });

        if (res.ok) {
          const profile = await res.json();
          setFormData((prev) => ({
            ...prev,
            phone: profile.phone || "",
            address: profile.address || "",
            zipcode: profile.zipcode || "",
            place: profile.place || "",
          }));
        }
      } catch (err) {
        console.error("Profile fetch error:", err);
      }
    };

    fetchProfile();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      // 1. Create Order in Django
      const payload = {
        ...formData,
        total_amount: totalPrice,
        items: items.map((item: any) => ({
          product_id: item.product || item.product_id,
          selectedSize: item.size || "M",
          stitching: item.stitching_selected || "unstitched",
          price: item.unit_price,
          quantity: item.quantity,
        })),
      };

      const token = localStorage.getItem("token");
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Token ${token}`;

      const res = await fetch("http://localhost:8000/api/v1/checkout/", {
        method: "POST",
        headers,
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const orderData = await res.json();

      if (!res.ok) {
        throw new Error(orderData.error || "Failed to create order.");
      }

      // 2. Confirm Order
      const confirmRes = await fetch("http://localhost:8000/api/v1/confirm-checkout/", {
        method: "POST",
        headers,
        credentials: "include",
        body: JSON.stringify({
          order_id: orderData.order_id,
          payment_method: paymentMethod,
          payment_intent_id: orderData.client_secret || "cod_paid",
        }),
      });

      const confirmData = await confirmRes.json();

      if (!confirmRes.ok) {
        throw new Error(confirmData.error || "Failed to confirm order.");
      }

      // 3. Wipe Cart & Show Success Screen
      await fetchCart();
      setCompletedOrder(confirmData.order);
    } catch (err: any) {
      console.error("Checkout Error:", err);
      setErrorMessage(err.message || "Failed to place order.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // 🎉 ORDER SUCCESS SCREEN
  if (completedOrder) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
        <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 size={36} />
        </div>

        <h1 className="text-2xl font-black uppercase tracking-widest text-slate-900 mb-2">
          Order Confirmed!
        </h1>
        
        <p className="text-slate-500 font-medium text-sm mb-6">
          Thank you <span className="font-bold text-slate-900">{completedOrder.first_name}</span>! Your order <span className="font-bold text-slate-900">#{completedOrder.id}</span> has been received and is being processed.
        </p>

        <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl w-full text-xs text-slate-600 mb-8 space-y-2 text-left">
          <p>📧 <b>Confirmation email:</b> Sent to {completedOrder.email}</p>
          <p>🚚 <b>Shipping to:</b> {completedOrder.address}, {completedOrder.place}</p>
          <p>💰 <b>Total Amount:</b> {completedOrder.total_amount} SEK ({paymentMethod === "cod" ? "Cash on Delivery" : "Paid by Card"})</p>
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

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-black mb-2">Your Bag is Empty</h1>
        <p className="text-slate-500 mb-6">Add items to your bag before checking out.</p>
        <Link href="/" className="bg-black text-white px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-widest">
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 md:p-12">
      <h1 className="text-2xl font-black uppercase tracking-widest mb-8">Checkout</h1>

      {errorMessage && (
        <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 text-sm font-bold">
          {errorMessage}
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Shipping Form & Payment Selector (Left Column) */}
        <div className="lg:col-span-7 space-y-8">
          <div className="space-y-6">
            <h2 className="text-lg font-bold border-b pb-3">1. Shipping Information</h2>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">First Name</label>
                <input
                  type="text"
                  name="first_name"
                  required
                  value={formData.first_name}
                  onChange={handleChange}
                  className="w-full border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Last Name</label>
                <input
                  type="text"
                  name="last_name"
                  required
                  value={formData.last_name}
                  onChange={handleChange}
                  className="w-full border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:border-black"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Email</label>
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Phone</label>
                <input
                  type="text"
                  name="phone"
                  required
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:border-black"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Street Address</label>
              <input
                type="text"
                name="address"
                required
                value={formData.address}
                onChange={handleChange}
                className="w-full border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:border-black"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">City / Place</label>
                <input
                  type="text"
                  name="place"
                  required
                  value={formData.place}
                  onChange={handleChange}
                  className="w-full border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Zip Code</label>
                <input
                  type="text"
                  name="zipcode"
                  required
                  value={formData.zipcode}
                  onChange={handleChange}
                  className="w-full border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:border-black"
                />
              </div>
            </div>
          </div>

          {/* 2. Payment Method Selector */}
          <div className="space-y-4 border-t pt-6">
            <h2 className="text-lg font-bold">2. Payment Method</h2>

            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setPaymentMethod("cod")}
                className={`p-4 rounded-xl border flex flex-col items-center gap-2 text-center transition ${
                  paymentMethod === "cod"
                    ? "border-black bg-slate-900 text-white font-bold"
                    : "border-slate-200 hover:border-slate-400 text-slate-700"
                }`}
              >
                <Banknote size={24} />
                <span className="text-xs">Cash on Delivery</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("stripe")}
                className={`p-4 rounded-xl border flex flex-col items-center gap-2 text-center transition ${
                  paymentMethod === "stripe"
                    ? "border-black bg-slate-900 text-white font-bold"
                    : "border-slate-200 hover:border-slate-400 text-slate-700"
                }`}
              >
                <CreditCard size={24} />
                <span className="text-xs">Credit / Debit Card</span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-black text-white py-4 rounded-xl font-black uppercase tracking-widest text-xs hover:bg-neutral-800 transition disabled:opacity-50"
          >
            {isSubmitting
              ? "Placing Order..."
              : paymentMethod === "cod"
              ? "Confirm Order (Cash on Delivery)"
              : "Pay Now with Card"}
          </button>
        </div>

        {/* Order Summary (Right Column) */}
        <div className="lg:col-span-5 bg-slate-50 p-6 rounded-2xl h-fit space-y-6 border border-slate-100">
          <h2 className="text-lg font-bold border-b pb-3">Order Summary</h2>

          <div className="space-y-4 max-h-80 overflow-y-auto pr-2">
            {items.map((item: any) => (
              <div key={item.id} className="flex justify-between items-center text-sm">
                <div>
                  <p className="font-bold text-slate-900">{item.product_name || item.product?.name}</p>
                  <p className="text-xs text-slate-500">Qty: {item.quantity}</p>
                </div>
                <span className="font-bold text-slate-900">
                  {(parseFloat(String(item.unit_price || 0)) * item.quantity).toFixed(2)} SEK
                </span>
              </div>
            ))}
          </div>

          <div className="border-t pt-4 flex justify-between items-center text-lg font-black">
            <span>Total</span>
            <span>{totalPrice} SEK</span>
          </div>
        </div>
      </form>
    </div>
  );
}