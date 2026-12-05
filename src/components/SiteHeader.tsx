"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/CartProvider";

export function SiteHeader() {
  const { itemCount } = useCart();
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link aria-label="The Burger King, accueil" className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">TBK</span>
          <span className="brand-name">THE BURGER <strong>KING</strong></span>
        </Link>
        <button
          aria-expanded={open}
          aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
          className="nav-toggle"
          onClick={() => setOpen(!open)}
          type="button"
        >
          <span /><span />
        </button>
        <nav aria-label="Navigation principale" className={open ? "main-nav is-open" : "main-nav"}>
          <Link href="/menu" onClick={() => setOpen(false)}>La carte</Link>
          <Link href="/restaurant" onClick={() => setOpen(false)}>Le restaurant</Link>
          <Link href="/contact" onClick={() => setOpen(false)}>Contact</Link>
          <Link className="mobile-cart-link" href="/panier" onClick={() => setOpen(false)}>
            Mon panier {itemCount > 0 ? `(${itemCount})` : ""}
          </Link>
        </nav>
        <Link aria-label={`Panier, ${itemCount} article${itemCount > 1 ? "s" : ""}`} className="header-cart" href="/panier">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 1.9-1.4L21 9H7" /><circle cx="10" cy="20" r="1" /><circle cx="18" cy="20" r="1" /></svg>
          <span>Panier</span>
          {itemCount > 0 && <span className="cart-count">{itemCount}</span>}
        </Link>
      </div>
    </header>
  );
}
