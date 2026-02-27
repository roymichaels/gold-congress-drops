import React, { createContext, useContext, useState, useCallback } from "react";

export interface CartItem {
  productId: string;
  storeId: string;
  name: string;
  image: string;
  quantity: number;
  unitPrice: number;
  tierLabel: string;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number, unitPrice: number, tierLabel: string) => void;
  clearCart: () => void;
  getStoreItems: (storeId: string) => CartItem[];
  getStoreTotal: (storeId: string) => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>([]);

  const addItem = useCallback((item: CartItem) => {
    setItems(prev => {
      const existing = prev.find(i => i.productId === item.productId);
      if (existing) {
        return prev.map(i =>
          i.productId === item.productId
            ? { ...i, quantity: i.quantity + item.quantity, unitPrice: item.unitPrice, tierLabel: item.tierLabel }
            : i
        );
      }
      return [...prev, item];
    });
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems(prev => prev.filter(i => i.productId !== productId));
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number, unitPrice: number, tierLabel: string) => {
    if (quantity <= 0) {
      setItems(prev => prev.filter(i => i.productId !== productId));
      return;
    }
    setItems(prev => prev.map(i =>
      i.productId === productId ? { ...i, quantity, unitPrice, tierLabel } : i
    ));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const getStoreItems = useCallback((storeId: string) => {
    return items.filter(i => i.storeId === storeId);
  }, [items]);

  const getStoreTotal = useCallback((storeId: string) => {
    return items
      .filter(i => i.storeId === storeId)
      .reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
  }, [items]);

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateQuantity, clearCart, getStoreItems, getStoreTotal }}>
      {children}
    </CartContext.Provider>
  );
};
