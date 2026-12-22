import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import DiscountCodeDesigner from "@/components/admin/DiscountCodeDesigner";

export default async function DiscountCodeDesignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const discountCode = await prisma.discountCode.findUnique({ where: { id } });
  if (!discountCode) notFound();

  return (
    <div>
      <Link href="/admin/discount-codes" className="inline-flex items-center gap-1 text-sm text-burgundy hover:underline">
        <ArrowLeft size={14} /> İndirim Kodları
      </Link>
      <h1 className="mt-2 font-heading text-2xl font-semibold text-burgundy-dark">
        İndirim Kodu Tasarımı: <span className="font-mono">{discountCode.code}</span>
      </h1>
      <p className="mt-1 text-sm text-charcoal/60">
        Kod otomatik olarak tasarıma yerleşir. İsterseniz kendi fotoğrafınızı ekleyin, ardından PNG olarak indirin veya
        yazdırın.
      </p>
      <div className="mt-6">
        <DiscountCodeDesigner
          code={discountCode.code}
          type={discountCode.type}
          value={discountCode.value}
          expiresAt={discountCode.expiresAt ? discountCode.expiresAt.toISOString() : null}
          maxUses={discountCode.maxUses}
          siteUrl="anikalsin.com.tr"
        />
      </div>
    </div>
  );
}
