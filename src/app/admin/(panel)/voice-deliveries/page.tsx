import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getContent } from "@/lib/content";
import { formatDate, formatDateTime } from "@/lib/format";
import { StatusBadge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import VoiceDeliverySearchBox from "@/components/admin/VoiceDeliverySearchBox";
import VoiceDeliveryEditor from "@/components/admin/VoiceDeliveryEditor";
import StandaloneVoiceCreate from "@/components/admin/StandaloneVoiceCreate";

interface Props {
  searchParams: Promise<{ q?: string; reservationId?: string; deliveryId?: string }>;
}

export default async function AdminVoiceDeliveriesPage({ searchParams }: Props) {
  const { q, reservationId, deliveryId } = await searchParams;

  const [reservations, standalone, defaultMessage] = await Promise.all([
    prisma.reservation.findMany({
      where: q ? { OR: [{ customerName: { contains: q } }, { customerPhone: { contains: q } }] } : undefined,
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { product: { select: { name: true } }, voiceDelivery: { select: { id: true } } },
    }),
    prisma.voiceDelivery.findMany({
      where: { reservationId: null, ...(q ? { customerName: { contains: q } } : {}) },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    getContent(
      "voiceDelivery.defaultMessage",
      "Özel gününüzde sevdiklerinizin size bıraktığı sesli anılar hazır! Aşağıdaki butona tıklayarak kayıtlarınızı indirebilirsiniz."
    ),
  ]);

  const selectedDelivery = deliveryId
    ? await prisma.voiceDelivery.findUnique({ where: { id: deliveryId }, include: { reservation: true } })
    : null;
  const selectedReservation =
    !selectedDelivery && reservationId
      ? await prisma.reservation.findUnique({ where: { id: reservationId }, include: { voiceDelivery: true } })
      : null;

  const editorDelivery = selectedDelivery ?? selectedReservation?.voiceDelivery ?? null;
  const editorName = selectedDelivery
    ? (selectedDelivery.reservation?.customerName ?? selectedDelivery.customerName ?? "İsimsiz")
    : (selectedReservation?.customerName ?? "");

  return (
    <div>
      <h1 className="font-heading text-2xl font-semibold text-burgundy-dark">Sesler</h1>
      <p className="mt-1 text-sm text-charcoal/60">
        Bir rezervasyon seçin ya da rezervasyonsuz bir kişi ekleyin; Google Drive linkini girince şifreli, kişiye
        özel bir teslim sayfası oluşur.
      </p>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_440px]">
        <div className="space-y-6">
          <StandaloneVoiceCreate />

          <div>
            <VoiceDeliverySearchBox />

            <p className="mb-2 mt-4 text-sm font-semibold text-burgundy-dark">Rezervasyonlar</p>
            <Card className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-burgundy/10 text-xs uppercase tracking-wide text-charcoal/50">
                    <th className="px-5 py-3">Müşteri</th>
                    <th className="px-5 py-3">Ürün</th>
                    <th className="px-5 py-3">Tarih</th>
                    <th className="px-5 py-3">Durum</th>
                    <th className="px-5 py-3">Sesler</th>
                  </tr>
                </thead>
                <tbody>
                  {reservations.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-charcoal/50">
                        Rezervasyon bulunamadı.
                      </td>
                    </tr>
                  )}
                  {reservations.map((r) => (
                    <tr
                      key={r.id}
                      className={`border-b border-burgundy/5 last:border-0 hover:bg-cream/60 ${
                        reservationId === r.id ? "bg-rose-pale/60" : ""
                      }`}
                    >
                      <td className="px-5 py-3">
                        <Link href={`/admin/voice-deliveries?reservationId=${r.id}`} className="block font-medium text-burgundy-dark">
                          {r.customerName}
                        </Link>
                      </td>
                      <td className="px-5 py-3 text-charcoal/70">{r.product.name}</td>
                      <td className="px-5 py-3 text-charcoal/70">{formatDate(r.eventDate ?? r.rentalStart)}</td>
                      <td className="px-5 py-3">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="px-5 py-3">
                        {r.voiceDelivery ? (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                            Gönderildi
                          </span>
                        ) : (
                          <span className="text-xs text-charcoal/40">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold text-burgundy-dark">Rezervasyonsuz Kayıtlar</p>
            <Card className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-burgundy/10 text-xs uppercase tracking-wide text-charcoal/50">
                    <th className="px-5 py-3">İsim</th>
                    <th className="px-5 py-3">Oluşturulma</th>
                    <th className="px-5 py-3">Drive Linki</th>
                    <th className="px-5 py-3">Durum</th>
                  </tr>
                </thead>
                <tbody>
                  {standalone.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-charcoal/50">
                        Henüz rezervasyonsuz kayıt yok.
                      </td>
                    </tr>
                  )}
                  {standalone.map((d) => (
                    <tr
                      key={d.id}
                      className={`border-b border-burgundy/5 last:border-0 hover:bg-cream/60 ${
                        deliveryId === d.id ? "bg-rose-pale/60" : ""
                      }`}
                    >
                      <td className="px-5 py-3">
                        <Link href={`/admin/voice-deliveries?deliveryId=${d.id}`} className="block font-medium text-burgundy-dark">
                          {d.customerName ?? "İsimsiz"}
                        </Link>
                      </td>
                      <td className="px-5 py-3 text-xs text-charcoal/60">{formatDateTime(d.createdAt)}</td>
                      <td className="px-5 py-3">
                        {d.driveUrl ? (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">Eklendi</span>
                        ) : (
                          <span className="text-xs text-charcoal/40">Bekliyor</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-xs">
                        {d.isActive ? "Aktif" : <span className="text-charcoal/40">Pasif</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>
        </div>

        <div>
          {selectedDelivery || selectedReservation ? (
            <VoiceDeliveryEditor
              key={selectedDelivery?.id ?? selectedReservation?.id}
              reservationId={selectedReservation?.id}
              displayName={editorName}
              initial={editorDelivery}
              defaultMessagePlaceholder={defaultMessage}
            />
          ) : (
            <Card className="p-6 text-sm text-charcoal/50">Soldan bir rezervasyon ya da rezervasyonsuz kayıt seçin.</Card>
          )}
        </div>
      </div>
    </div>
  );
}
