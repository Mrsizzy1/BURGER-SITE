"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CartLine, MenuOption, MenuProduct } from "@/lib/types";

type CartContextValue = {
  lines: CartLine[];
  itemCount: number;
  subtotal: number;
  addItem: (product: MenuProduct, options?: MenuOption[]) => void;
  changeQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  lineKey: (line: Pick<CartLine, "product" | "options">) => string;
};

const CartContext = createContext<CartContextValue | null>(null);
const storageKey = "tbk-cart-v1";

function stableKey(line: Pick<CartLine, "product" | "options">) {
  return `${line.product.id}:${line.options.map((option) => option.id).sort().join(",")}`;
}

function isCartLine(value: unknown): value is CartLine {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<CartLine>;
  return (
    typeof candidate.quantity === "number" &&
    Number.isInteger(candidate.quantity) &&
    candidate.quantity > 0 &&
    !!candidate.product &&
    typeof candidate.product.id === "string" &&
    typeof candidate.product.price === "string" &&
    Array.isArray(candidate.options) &&
    candidate.options.every(
      (option) =>
        !!option &&
        typeof option.id === "string" &&
        typeof option.name === "string" &&
        typeof option.priceDelta === "string",
    )
  );
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.every(isCartLine)) {
            setLines(parsed);
          } else {
            localStorage.removeItem(storageKey);
          }
        }
      } catch (error) {
        console.error("Le panier enregistré ne peut pas être lu.", error);
        localStorage.removeItem(storageKey);
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(storageKey, JSON.stringify(lines));
  }, [hydrated, lines]);

  const addItem = useCallback((product: MenuProduct, options: MenuOption[] = []) => {
    setLines((current) => {
      const candidate = { product, options };
      const key = stableKey(candidate);
      const existing = current.find((line) => stableKey(line) === key);
      if (existing) {
        return current.map((line) =>
          stableKey(line) === key
            ? { ...line, quantity: Math.min(line.quantity + 1, 20) }
            : line,
        );
      }
      return [...current, { ...candidate, quantity: 1 }];
    });
  }, []);

  const changeQuantity = useCallback((key: string, quantity: number) => {
    setLines((current) =>
      quantity < 1
        ? current.filter((line) => stableKey(line) !== key)
        : current.map((line) =>
            stableKey(line) === key
              ? { ...line, quantity: Math.min(Math.floor(quantity), 20) }
              : line,
          ),
    );
  }, []);

  const removeItem = useCallback((key: string) => {
    setLines((current) => current.filter((line) => stableKey(line) !== key));
  }, []);

  const clearCart = useCallback(() => setLines([]), []);

  const value = useMemo(
    () => ({
      lines,
      itemCount: lines.reduce((total, line) => total + line.quantity, 0),
      subtotal: lines.reduce(
        (total, line) =>
          total +
          (Number(line.product.price) +
            line.options.reduce((sum, option) => sum + Number(option.priceDelta), 0)) *
            line.quantity,
        0,
      ),
      addItem,
      changeQuantity,
      removeItem,
      clearCart,
      lineKey: stableKey,
    }),
    [addItem, changeQuantity, clearCart, lines, removeItem],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart doit être utilisé dans un CartProvider.");
  return context;
}
