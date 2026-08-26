"use client";

import { useState, useEffect } from "react";
import Topbar from "../components/Topbar";
import Animated3DSidebar from "../components/Sidebar";
import { CartDrawer } from "../components/CartDrawer";
import { useCartStore } from "../store/useCartStore";
import "./globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  
  // Zustand store actions
  const fetchCart = useCartStore((state) => state.fetchCart);
  const toggleCart = useCartStore((state) => state.toggleCart);

  // Fetch cart items from Django on app load
  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  return (
    <html lang="en">
      <body className="bg-white text-slate-900 antialiased min-h-screen flex flex-col">
        <Topbar 
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} 
          onOpenCart={toggleCart} 
        />

        {/* CartDrawer now reads state directly from useCartStore */}
        <CartDrawer />

        <div className="flex flex-1 w-full">
          <div className={`${sidebarOpen ? 'w-64' : 'w-0'} transition-all duration-300 overflow-hidden`}>
            <Animated3DSidebar />
          </div>
          
          <main className="flex-1 p-8 transition-all duration-300">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}