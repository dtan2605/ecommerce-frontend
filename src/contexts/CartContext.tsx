"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from "react";
import { cartApi, recommendApi } from "@/lib/api";
import type { Cart } from "@/types";

interface CartState {
  itemCount: number;
  cart: Cart | null;
  loading: boolean;
  refreshCart: () => Promise<void>;
  addToCart: (data: {
    productId: string;
    variantId?: string;
    productName: string;
    thumbnailUrl?: string;
    unitPrice: number;
    quantity?: number;
    sellerId?: string;
  }) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
}

const CartContext = createContext<CartState | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshCart = useCallback(async () => {
    try {
      const data = await cartApi.getCart();
      setCart(data);
    } catch {
      // guest — no cart yet
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = useCallback(
    async (data: {
      productId: string;
      variantId?: string;
      productName: string;
      thumbnailUrl?: string;
      unitPrice: number;
      quantity?: number;
      sellerId?: string;
    }) => {
      await cartApi.addItem({ ...data, quantity: data.quantity ?? 1 });
      recommendApi.track({ productId: data.productId, actionType: "AddToCart" });
      await refreshCart();
    },
    [refreshCart]
  );

  const updateQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      if (!cart) return;
      await cartApi.updateItem(itemId, quantity, cart.id);
      await refreshCart();
    },
    [cart, refreshCart]
  );

  const removeItem = useCallback(
    async (itemId: string) => {
      if (!cart) return;
      await cartApi.removeItem(itemId, cart.id);
      await refreshCart();
    },
    [cart, refreshCart]
  );

  const clearCart = useCallback(async () => {
    if (!cart) return;
    await cartApi.clearCart(cart.id);
    setCart(null);
  }, [cart]);

  const itemCount =
    cart?.items?.reduce((sum, i) => sum + i.quantity, 0) ?? 0;

  return (
    <CartContext.Provider
      value={{
        itemCount,
        cart,
        loading,
        refreshCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
