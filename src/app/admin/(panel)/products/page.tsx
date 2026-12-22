import { prisma } from "@/lib/prisma";
import { Plus, Folders, ListOrdered } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import ProductsTable from "@/components/admin/ProductsTable";

export default async function AdminProductsPage() {
  const products = await prisma.product.findMany({
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    include: { model: true, category: true },
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-burgundy-dark">Ürünler</h1>
          <p className="mt-1 text-sm text-charcoal/60">Kiralık anı kayıt telefonu modellerinizi yönetin.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/admin/product-categories" size="sm" variant="outline">
            <Folders size={16} /> Kategoriler
          </ButtonLink>
          <ButtonLink href="/admin/products/order" size="sm" variant="outline">
            <ListOrdered size={16} /> Sıralamayı Düzenle
          </ButtonLink>
          <ButtonLink href="/admin/products/new" size="sm">
            <Plus size={16} /> Yeni Ürün
          </ButtonLink>
        </div>
      </div>

      <div className="mt-6">
        <ProductsTable products={products} />
      </div>
    </div>
  );
}
