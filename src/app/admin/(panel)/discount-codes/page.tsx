import { prisma } from "@/lib/prisma";
import { NON_COUNTING_STATUSES } from "@/lib/discountCodes";
import DiscountCodesManager from "@/components/admin/DiscountCodesManager";

export default async function AdminDiscountCodesPage() {
  const [discountCodes, usage] = await Promise.all([
    prisma.discountCode.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.reservation.groupBy({
      by: ["discountCodeId"],
      where: { discountCodeId: { not: null }, status: { notIn: [...NON_COUNTING_STATUSES] } },
      _count: { _all: true },
    }),
  ]);

  const usedById = new Map(usage.map((u) => [u.discountCodeId, u._count._all]));
  const rows = discountCodes.map((d) => ({ ...d, usedCount: usedById.get(d.id) ?? 0 }));

  return (
    <div>
      <h1 className="font-heading text-2xl font-semibold text-burgundy-dark">İndirim Kodları</h1>
      <p className="mt-1 text-sm text-charcoal/60">
        Oran veya tutar belirleyip kod üretin; isterseniz geçerlilik süresi ve kullanım hakkı (örn. 20 kez, 3 kez)
        tanımlayın. Her kod için baskıya/paylaşıma hazır görsel tasarlayabilirsiniz.
      </p>
      <div className="mt-6">
        <DiscountCodesManager discountCodes={rows} />
      </div>
    </div>
  );
}
