"use client";

import { useState } from "react";
import { useCart } from "@/components/CartProvider";
import type { MenuProduct } from "@/lib/types";

export function AddToCartButton({ product, options = [] }: {
  product: MenuProduct;
  options?: MenuProduct["options"];
}) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  return (
    <button
      className="button button-dark"
      onClick={() => {
        addItem(product, options);
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1400);
      }}
      type="button"
    >
      {added ? "Ajouté au panier" : "Ajouter au panier"}
      <span aria-hidden="true">{added ? "✓" : "+"}</span>
    </button>
  );
}
