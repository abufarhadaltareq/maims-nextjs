import { create } from "zustand";

interface CurrencyPrice {
  currency?: string;
  price?: string | number;
}

export interface CartItem {
  id: number; // Cart Item ID in Django
  product: number; // Product ID
  product_name?: string;
  product_slug?: string;
  product_image?: string;
  unit_price?: string | number;
  total_cost?: string | number;
  quantity: number;
  size?: string;
  stitching_selected?: string;
}

interface CartStore {
  items: CartItem[];
  isOpen: boolean;
  isLoading: boolean;
  totalPrice: string;
  totalQuantity: number;
  
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  
  fetchCart: () => Promise<void>;
  addItem: (productId: number, size: string, stitching: string, quantity: number) => Promise<void>;
  updateQuantity: (itemId: number, newQuantity: number) => Promise<void>;
  removeItem: (itemId: number) => Promise<void>;
}

// Helper to get auth headers + session credentials
const getFetchOptions = (method = "GET", body?: any): RequestInit => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers["Authorization"] = `Token ${token}`;
  }

  return {
    method,
    headers,
    credentials: "include", // 🔑 CRITICAL: Allows browser to persist Django sessionid cookies
    body: body ? JSON.stringify(body) : undefined,
  };
};

export const useCartStore = create<CartStore>((set, get) => ({
  items: [],
  isOpen: false,
  isLoading: false,
  totalPrice: "0.00",
  totalQuantity: 0,

  openCart: () => set({ isOpen: true }),
  closeCart: () => set({ isOpen: false }),
  toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),

  fetchCart: async () => {
    try {
      const res = await fetch("http://localhost:8000/api/v1/cart/", getFetchOptions("GET"));
      if (!res.ok) return;
      const data = await res.json();
      
      set({ 
        items: data.items || [], 
        totalPrice: data.total_price || "0.00", 
        totalQuantity: data.total_quantity || 0 
      });
    } catch (err) {
      console.error("Failed to fetch cart:", err);
    }
  },

  addItem: async (productId, size, stitching, quantity) => {
    set({ isLoading: true });
    try {
      const res = await fetch(
        "http://localhost:8000/api/v1/cart/", 
        getFetchOptions("POST", {
          product_id: productId,
          size,
          stitching_selected: stitching,
          quantity,
        })
      );

      if (res.ok) {
        const data = await res.json();
        set({ 
          items: data.items || [], 
          totalPrice: data.total_price || "0.00", 
          totalQuantity: data.total_quantity || 0,
          isOpen: true 
        });
      } else {
        const errText = await res.text();
        console.error(`Add to cart failed (${res.status}):`, errText);
      }
    } catch (err) {
      console.error("Error adding item:", err);
    } finally {
      set({ isLoading: false });
    }
  },

  updateQuantity: async (itemId, newQuantity) => {
    if (newQuantity < 1) {
      return get().removeItem(itemId);
    }

    // 🚀 OPTIMISTIC UPDATE: Update local state immediately before API responds
    const previousItems = get().items;
    const updatedItems = previousItems.map(item => 
      item.id === itemId ? { ...item, quantity: newQuantity } : item
    );
    set({ items: updatedItems });

    try {
      const res = await fetch(
        `http://localhost:8000/api/v1/cart/item/${itemId}/`, 
        getFetchOptions("PATCH", { quantity: newQuantity })
      );

      if (res.ok) {
        const data = await res.json();
        set({ 
          items: data.items || [], 
          totalPrice: data.total_price || "0.00", 
          totalQuantity: data.total_quantity || 0 
        });
      } else {
        // Rollback on error
        set({ items: previousItems });
      }
    } catch (err) {
      console.error("Error updating quantity:", err);
      set({ items: previousItems });
    }
  },

  removeItem: async (itemId) => {
    // 🚀 OPTIMISTIC DELETE
    const previousItems = get().items;
    const updatedItems = previousItems.filter(item => item.id !== itemId);
    set({ items: updatedItems });

    try {
      const res = await fetch(
        `http://localhost:8000/api/v1/cart/item/${itemId}/`, 
        getFetchOptions("DELETE")
      );

      if (res.ok) {
        const data = await res.json();
        set({ 
          items: data.items || [], 
          totalPrice: data.total_price || "0.00", 
          totalQuantity: data.total_quantity || 0 
        });
      } else {
        set({ items: previousItems });
      }
    } catch (err) {
      console.error("Error removing item:", err);
      set({ items: previousItems });
    }
  },
}));