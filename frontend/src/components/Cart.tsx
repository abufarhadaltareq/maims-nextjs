import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCartStore } from '../store/useCartStore';

export const CartList = () => {
  const { items, fetchCart, removeItem, updateQuantity } = useCartStore();

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  return (
    <ul className="space-y-4">
      <AnimatePresence>
        {items.map((item) => (
          <motion.li
            key={item.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            layout
            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
          >
            <div className="flex items-center gap-3">
              {item.product_image && (
                <img 
                  src={item.product_image} 
                  alt={item.product_name} 
                  className="w-12 h-14 object-cover rounded"
                />
              )}
              <div>
                <span className="font-medium text-sm">{item.product_name}</span>
                <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
              </div>
            </div>

            <button
              onClick={() => removeItem(item.id)}
              className="text-xs text-red-500 hover:underline"
            >
              Remove
            </button>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
};