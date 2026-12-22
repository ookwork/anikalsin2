"use client";

import { Fragment, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2, Loader2, Wallet, Send, Copy, Check, Truck, Headphones, Phone, MessageCircle, Mail, StickyNote } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { StatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import { formatDate, formatDateTime, formatPrice } from "@/lib/format";
import ConfirmDialog from "@/components/admin/ConfirmDialog";

function formatDateInput(d: Date | string | null | undefined) {
  if (!d) return "";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

function ShippingEditor({
  reservation,
  onSaved,
}: {
  reservation: ReservationWithProduct;
  onSaved: () => void;
}) {
  const [carrier, setCarrier] = useState(reservation.shippingCarrier ?? "");
  const [trackingNumber, setTrackingNumber] = useState(reservation.shippingTrackingNumber ?? "");
  const [date, setDate] = useState(formatDateInput(reservation.shippingDate));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const save = async () => {
    setSaving(true);
    setSaved(false);
    await fetch(`/api/admin/reservations/${reservation.id}/shipping`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shippingCarrier: carrier,
        shippingTrackingNumber: trackingNumber,
        shippingDate: date ? new Date(date).toISOString() : "",
      }),
    });
    setSaving(false);
    setSaved(true);
    onSaved();
  };

  return (
    <div className="mt-3 rounded-xl border border-burgundy/10 bg-ivory p-3 sm:col-span-2">
      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-charcoal/50">
        <Truck size={13} /> Kargo Takibi
      </p>
      <div className="grid gap-2 sm:grid-cols-3">
        <input
          value={carrier}
          onChange={(e) => setCarrier(e.target.value)}
          placeholder="Kargo Firması"
          className="rounded-lg border border-burgundy/15 bg-ivory px-3 py-1.5 text-xs focus:border-burgundy focus:outline-none"
        />
        <input
          value={trackingNumber}
          onChange={(e) => setTrackingNumber(e.target.value)}
          placeholder="Takip Numarası"
          className="rounded-lg border border-burgundy/15 bg-ivory px-3 py-1.5 text-xs focus:border-burgundy focus:outline-none"
        />
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg border border-burgundy/15 bg-ivory px-3 py-1.5 text-xs focus:border-burgundy focus:outline-none"
        />
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="flex items-center gap-1 rounded-lg bg-burgundy px-3 py-1.5 text-xs font-medium text-ivory hover:bg-burgundy-dark cursor-pointer disabled:opacity-60"
        >
          {saving && <Loader2 size={12} className="animate-spin" />}
          Kaydet
        </button>
        {saved && !saving && <span className="text-xs text-emerald-700">Kaydedildi.</span>}
      </div>
    </div>
  );
}

function CopyLinkButton({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async (e) => {
        e.stopPropagation();
        await navigator.clipboard.writeText(`${window.location.origin}${path}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="flex shrink-0 items-center gap-1 rounded-full border border-burgundy/20 px-2.5 py-1 text-xs font-medium text-burgundy hover:bg-rose-pale cursor-pointer"
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
      {copied ? "Kopyalandı" : "Kopyala"}
    </button>
  );
}

type ReservationWithProduct = {
  id: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  eventCity: string | null;
  deliveryAddress: string | null;
  note: string | null;
  adminNote?: string | null;
  eventDate: Date | null;
  eventTime?: string | null;
  rentalStart: Date;
  rentalEnd: Date;
  status: string;
  createdAt?: Date;
  updatedAt?: Date;
  framePriceAtBooking?: number | null;
  discountAmount?: number | null;
  shippingCarrier?: string | null;
  shippingTrackingNumber?: string | null;
  shippingDate?: Date | null;
  product: { name: string; price?: number };
  payment?: { id: string; referenceCode: string; status: string; amount: number } | null;
  frame?: { name: string } | null;
  addOns?: { id: string; priceAtBooking: number; addOn: { name: string } }[];
  discountCode?: { code: string } | null;
  voiceDelivery?: { id: string } | null;
};

/** 0555 123 45 67 → https://wa.me/905551234567 */
function whatsappLink(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = `90${digits.slice(1)}`;
  else if (digits.length === 10) digits = `90${digits}`;
  return `https://wa.me/${digits}`;
}

function InfoBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-burgundy/10 bg-ivory p-3.5">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-charcoal/50">{title}</p>
      <div className="space-y-1.5 text-sm text-charcoal/80">{children}</div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="shrink-0 text-charcoal/55">{label}</span>
      <span className="text-right font-medium text-charcoal">{children}</span>
    </div>
  );
}

function AdminNoteEditor({
  reservation,
  onSaved,
}: {
  reservation: ReservationWithProduct;
  onSaved: () => void;
}) {
  const [value, setValue] = useState(reservation.adminNote ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setSaving(true);
    setSaved(false);
    setError(null);
    const res = await fetch(`/api/admin/reservations/${reservation.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: reservation.status, adminNote: value }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Not kaydedilemedi.");
      return;
    }
    setSaved(true);
    onSaved();
  };

  return (
    <div>
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Sadece yöneticilerin göreceği not..."
        className="min-h-20 w-full rounded-lg border border-burgundy/15 bg-ivory px-3 py-2 text-xs focus:border-burgundy focus:outline-none"
      />
      <div className="mt-1.5 flex items-center gap-2">
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="flex items-center gap-1 rounded-lg bg-burgundy px-3 py-1.5 text-xs font-medium text-ivory hover:bg-burgundy-dark cursor-pointer disabled:opacity-60"
        >
          {saving && <Loader2 size={12} className="animate-spin" />}
          Notu Kaydet
        </button>
        {saved && !saving && <span className="text-xs text-emerald-700">Kaydedildi.</span>}
        {error && <span className="text-xs text-red-700">{error}</span>}
      </div>
    </div>
  );
}

const FILTERS = [
  { value: "ALL", label: "Tümü" },
  { value: "PENDING", label: "Beklemede" },
  { value: "CONFIRMED", label: "Onaylandı" },
  { value: "REJECTED", label: "Reddedildi" },
  { value: "CANCELLED", label: "İptal" },
  { value: "EXPIRED", label: "Süresi Doldu" },
];

const STATUS_OPTIONS = [
  { value: "PENDING", label: "Beklemede" },
  { value: "CONFIRMED", label: "Onaylandı" },
  { value: "REJECTED", label: "Reddedildi" },
  { value: "CANCELLED", label: "İptal" },
  { value: "EXPIRED", label: "Süresi Doldu" },
];

export default function ReservationsTable({
  reservations,
  initialFilter = "ALL",
}: {
  reservations: ReservationWithProduct[];
  initialFilter?: string;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState(initialFilter);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ReservationWithProduct | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filtered = useMemo(
    () => (filter === "ALL" ? reservations : reservations.filter((r) => r.status === filter)),
    [reservations, filter]
  );

  const updateStatus = async (id: string, status: string) => {
    setLoadingId(id);
    setActionError(null);
    const res = await fetch(`/api/admin/reservations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setLoadingId(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setActionError(data.error ?? "İşlem başarısız.");
      return;
    }
    router.refresh();
  };

  const sendPaymentInfo = async (id: string) => {
    setLoadingId(id);
    setActionError(null);
    const res = await fetch(`/api/admin/reservations/${id}/send-payment`, { method: "POST" });
    setLoadingId(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setActionError(data.error ?? "Ödeme bilgisi oluşturulamadı.");
      return;
    }
    setExpanded(id);
    router.refresh();
  };

  const markPaid = async (paymentId: string) => {
    setLoadingId(paymentId);
    setActionError(null);
    const res = await fetch(`/api/admin/payments/${paymentId}/mark-paid`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ method: "EFT_HAVALE" }),
    });
    setLoadingId(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setActionError(data.error ?? "Ödeme işaretlenemedi.");
      return;
    }
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setLoadingId(deleteTarget.id);
    await fetch(`/api/admin/reservations/${deleteTarget.id}`, { method: "DELETE" });
    setLoadingId(null);
    setDeleteTarget(null);
    router.refresh();
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
              filter === f.value ? "bg-burgundy text-ivory" : "bg-ivory text-charcoal/60 hover:bg-rose-pale"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {actionError && (
        <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{actionError}</p>
      )}

      <Card className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-burgundy/10 text-xs uppercase tracking-wide text-charcoal/50">
              <th className="px-5 py-3">Müşteri</th>
              <th className="px-5 py-3">Ürün</th>
              <th className="px-5 py-3">Etkinlik Tarihi</th>
              <th className="px-5 py-3">Talep Zamanı</th>
              <th className="px-5 py-3">Durum</th>
              <th className="px-5 py-3">Ödeme</th>
              <th className="px-5 py-3 text-right">İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-charcoal/50">
                  Bu filtrede rezervasyon bulunmuyor.
                </td>
              </tr>
            )}
            {filtered.map((r) => (
              <Fragment key={r.id}>
                <tr
                  onClick={() => setExpanded(expanded === r.id ? null : r.id)}
                  className="cursor-pointer border-b border-burgundy/5 last:border-0 hover:bg-cream/60"
                >
                  <td className="px-5 py-3 font-medium text-burgundy-dark">{r.customerName}</td>
                  <td className="px-5 py-3 text-charcoal/70">{r.product.name}</td>
                  <td className="px-5 py-3 text-charcoal/70">
                    {formatDate(r.eventDate ?? r.rentalStart)}
                    {r.eventTime && <span className="ml-1.5 font-medium text-burgundy-dark">{r.eventTime}</span>}
                  </td>
                  <td className="px-5 py-3 text-xs text-charcoal/60">
                    {r.createdAt ? formatDateTime(r.createdAt) : "—"}
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-5 py-3">
                    {r.payment ? <PaymentStatusBadge status={r.payment.status} /> : <span className="text-xs text-charcoal/40">—</span>}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                      {loadingId === r.id || loadingId === r.payment?.id ? (
                        <Loader2 size={16} className="animate-spin text-burgundy" />
                      ) : (
                        <>
                          {r.status === "CONFIRMED" && !r.payment && (
                            <button
                              onClick={() => sendPaymentInfo(r.id)}
                              className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-burgundy hover:bg-rose-pale cursor-pointer"
                              title="Ödeme Bilgilerini İlet"
                            >
                              <Send size={14} /> Ödeme Bilgilerini İlet
                            </button>
                          )}
                          {r.payment && r.payment.status === "PENDING" && (
                            <button
                              onClick={() => markPaid(r.payment!.id)}
                              className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                              title="Ödemeyi Alındı Olarak İşaretle"
                            >
                              <Wallet size={14} /> Ödemeyi Al
                            </button>
                          )}
                          <select
                            value={r.status}
                            onChange={(e) => updateStatus(r.id, e.target.value)}
                            className="rounded-lg border border-burgundy/15 bg-ivory px-2 py-1.5 text-xs focus:border-burgundy focus:outline-none cursor-pointer"
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <button
                            onClick={() => setDeleteTarget(r)}
                            className="rounded-lg p-2 text-charcoal/50 hover:bg-cream cursor-pointer"
                            title="Sil"
                          >
                            <Trash2 size={16} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
                {expanded === r.id && (
                  <tr className="border-b border-burgundy/5 bg-cream/40">
                    <td colSpan={7} className="px-5 py-5 text-sm text-charcoal/70">
                      {(() => {
                        const addOnsTotal = (r.addOns ?? []).reduce((sum, a) => sum + a.priceAtBooking, 0);
                        const framePrice = r.framePriceAtBooking ?? 0;
                        const discount = r.discountAmount ?? 0;
                        const total = Math.max(0, (r.product.price ?? 0) + addOnsTotal + framePrice - discount);
                        return (
                          <div className="grid gap-3 lg:grid-cols-3">
                            <InfoBlock title="Müşteri">
                              <p className="font-semibold text-burgundy-dark">{r.customerName}</p>
                              <p className="flex flex-wrap items-center gap-2">
                                <a href={`tel:${r.customerPhone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1 text-burgundy hover:underline">
                                  <Phone size={13} /> {r.customerPhone}
                                </a>
                                <a
                                  href={whatsappLink(r.customerPhone)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                                >
                                  <MessageCircle size={12} /> WhatsApp
                                </a>
                              </p>
                              {r.customerEmail && (
                                <p>
                                  <a href={`mailto:${r.customerEmail}`} className="inline-flex items-center gap-1 text-burgundy hover:underline">
                                    <Mail size={13} /> {r.customerEmail}
                                  </a>
                                </p>
                              )}
                            </InfoBlock>

                            <InfoBlock title="Etkinlik">
                              <Row label="Tarih">{formatDate(r.eventDate ?? r.rentalStart)}</Row>
                              <Row label="Saat">{r.eventTime ?? "Belirtilmedi"}</Row>
                              <Row label="Şehir">{r.eventCity ?? "—"}</Row>
                              {r.deliveryAddress && <Row label="Adres">{r.deliveryAddress}</Row>}
                              {r.status === "CONFIRMED" && (
                                <Row label="Kapalı aralık">
                                  {formatDate(r.rentalStart)} – {formatDate(new Date(new Date(r.rentalEnd).getTime() - 1))}
                                </Row>
                              )}
                            </InfoBlock>

                            <InfoBlock title="Talep Bilgisi">
                              <Row label="Talep zamanı">{r.createdAt ? formatDateTime(r.createdAt) : "—"}</Row>
                              <Row label="Son güncelleme">{r.updatedAt ? formatDateTime(r.updatedAt) : "—"}</Row>
                              <Row label="Durum"><StatusBadge status={r.status} /></Row>
                            </InfoBlock>

                            <InfoBlock title="Sipariş Özeti">
                              <Row label={r.product.name}>{formatPrice(r.product.price ?? 0)}</Row>
                              {r.frame && (
                                <Row label={`Çerçeve: ${r.frame.name}`}>{framePrice > 0 ? `+${formatPrice(framePrice)}` : "Ücretsiz"}</Row>
                              )}
                              {(r.addOns ?? []).map((a) => (
                                <Row key={a.id} label={a.addOn.name}>
                                  {a.priceAtBooking > 0 ? `+${formatPrice(a.priceAtBooking)}` : "Dahil"}
                                </Row>
                              ))}
                              {discount > 0 && (
                                <Row label={`İndirim${r.discountCode ? ` (${r.discountCode.code})` : ""}`}>
                                  <span className="text-emerald-700">-{formatPrice(discount)}</span>
                                </Row>
                              )}
                              <div className="mt-1 border-t border-burgundy/10 pt-1.5">
                                <Row label="Toplam"><span className="text-base font-semibold text-burgundy">{formatPrice(total)}</span></Row>
                              </div>
                            </InfoBlock>

                            <InfoBlock title="Ödeme">
                              {r.payment ? (
                                <>
                                  <Row label="Durum"><PaymentStatusBadge status={r.payment.status} /></Row>
                                  <Row label="Tutar">{formatPrice(r.payment.amount)}</Row>
                                  <Row label="Referans">{r.payment.referenceCode}</Row>
                                  <div className="flex flex-wrap items-center gap-2 pt-1">
                                    <span className="truncate text-xs text-burgundy-dark">/odeme/{r.payment.referenceCode}</span>
                                    <CopyLinkButton path={`/odeme/${r.payment.referenceCode}`} />
                                  </div>
                                </>
                              ) : (
                                <p className="text-charcoal/50">Henüz ödeme bilgisi oluşturulmadı.</p>
                              )}
                            </InfoBlock>

                            <InfoBlock title="Sesler">
                              <p>{r.voiceDelivery ? "Ses teslim sayfası oluşturuldu." : "Henüz ses teslimi yapılmadı."}</p>
                              <Link
                                href={`/admin/voice-deliveries?reservationId=${r.id}`}
                                className="inline-flex items-center gap-1.5 font-medium text-burgundy hover:underline"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Headphones size={14} /> {r.voiceDelivery ? "Sesleri Yönet" : "Sesleri Gönder"}
                              </Link>
                            </InfoBlock>

                            <InfoBlock title="Müşteri Notu">
                              <p className="whitespace-pre-line">{r.note || <span className="text-charcoal/40">Not bırakılmamış.</span>}</p>
                            </InfoBlock>

                            <div className="rounded-xl border border-burgundy/10 bg-ivory p-3.5">
                              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-charcoal/50">
                                <StickyNote size={13} /> Yönetici Notu
                              </p>
                              <AdminNoteEditor reservation={r} onSaved={() => router.refresh()} />
                            </div>

                            <ShippingEditor reservation={r} onSaved={() => router.refresh()} />
                          </div>
                        );
                      })()}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </Card>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Rezervasyonu Sil"
        description={`"${deleteTarget?.customerName}" adlı müşterinin rezervasyonunu kalıcı olarak silmek istediğinize emin misiniz?`}
        confirmLabel="Sil"
        loading={loadingId === deleteTarget?.id}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
