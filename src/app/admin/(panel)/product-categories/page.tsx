import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import ProductCategoriesManager from "@/components/admin/ProductCategoriesManager";

export default async function AdminProductCategoriesPage() {
  const categories = await prisma.productCategory.findMany({
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    include: { _count: { select: { products: true } } },
  });

  return (
    <div>
      <Link href="/admin/products" className="inline-flex items-center gap-1 text-sm text-burgundy hover:underline">
        <ArrowLeft size={14} /> Ürünler
      </Link>
      <h1 className="mt-2 font-heading text-2xl font-semibold text-burgundy-dark">Ürün Kategorileri</h1>
      <p className="mt-1 text-sm text-charcoal/60">
        Kategoriler sitede filtre butonları olarak görünür. Oklarla sıralarını değiştirebilirsiniz. Ürünü kategoriye
        bağlamak için ürünün düzenleme sayfasını kullanın.
      </p>
      <div className="mt-6">
        <ProductCategoriesManager
          categories={categories.map((c) => ({ id: c.id, name: c.name, productCount: c._count.products }))}
        />
      </div>
    </div>
  );
}
