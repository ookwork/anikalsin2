import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import ProductOrderManager from "@/components/admin/ProductOrderManager";

export default async function AdminProductOrderPage() {
  const products = await prisma.product.findMany({
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    include: { category: true },
  });

  return (
    <div>
      <Link href="/admin/products" className="inline-flex items-center gap-1 text-sm text-burgundy hover:underline">
        <ArrowLeft size={14} /> Ürünler
      </Link>
      <h1 className="mt-2 font-heading text-2xl font-semibold text-burgundy-dark">Ürün Sıralaması</h1>
      <p className="mt-1 text-sm text-charcoal/60">
        Ürünlerin anasayfada ve Ürünler sayfasında görünme sırasını oklarla değiştirin, sonra kaydedin.
      </p>
      <div className="mt-6">
        <ProductOrderManager
          products={products.map((p) => ({
            id: p.id,
            name: p.name,
            colorName: p.colorName,
            featuredImageUrl: p.featuredImageUrl,
            categoryName: p.category?.name ?? null,
            isActive: p.isActive,
          }))}
        />
      </div>
    </div>
  );
}
