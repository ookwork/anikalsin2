"use client";

import { useState } from "react";
import ProductCard from "@/components/products/ProductCard";
import type { Product } from "@/generated/prisma/client";

interface CatalogCategory {
  id: string;
  name: string;
}

interface ProductCatalogProps {
  products: Product[];
  categories: CatalogCategory[];
}

export default function ProductCatalog({ products, categories }: ProductCatalogProps) {
  const [active, setActive] = useState<string>("all");

  // Sadece içinde ürün bulunan kategoriler filtre olarak gösterilir.
  const usedCategories = categories.filter((c) => products.some((p) => p.categoryId === c.id));
  const visible = active === "all" ? products : products.filter((p) => p.categoryId === active);

  const buttonClass = (isActive: boolean) =>
    `rounded-full border px-5 py-2 text-sm font-medium transition-colors cursor-pointer ${
      isActive
        ? "border-burgundy bg-burgundy text-on-brand"
        : "border-burgundy/20 bg-ivory text-burgundy hover:bg-rose-pale"
    }`;

  return (
    <div>
      {usedCategories.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2" role="tablist" aria-label="Ürün kategorileri">
          <button role="tab" aria-selected={active === "all"} onClick={() => setActive("all")} className={buttonClass(active === "all")}>
            Tümü
          </button>
          {usedCategories.map((c) => (
            <button
              key={c.id}
              role="tab"
              aria-selected={active === c.id}
              onClick={() => setActive(c.id)}
              className={buttonClass(active === c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      <div className={`grid gap-8 sm:grid-cols-2 lg:grid-cols-3 ${usedCategories.length > 0 ? "mt-10" : ""}`}>
        {visible.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}
