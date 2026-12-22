"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, Trash2, Plus, Loader2, Check, Pencil, Palette, X, Save } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Input, FieldWrap } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { formatDate, formatPrice } from "@/lib/format";
import type { DiscountCode, DiscountType } from "@/generated/prisma/client";

export type DiscountCodeRow = DiscountCode & { usedCount: number };

interface ValidityState {
  mode: "NONE" | "DURATION" | "DATE";
  amount: string;
  unit: "DAY" | "WEEK" | "MONTH";
  date: string;
  unlimited: boolean;
  maxUses: string;
}

const emptyValidity: ValidityState = {
  mode: "NONE",
  amount: "1",
  unit: "WEEK",
  date: "",
  unlimited: true,
  maxUses: "10",
};

function validityPayload(v: ValidityState) {
  return {
    validityMode: v.mode,
    ...(v.mode === "DURATION" && { validityAmount: Number(v.amount), validityUnit: v.unit }),
    ...(v.mode === "DATE" && { validityDate: v.date }),
    maxUses: v.unlimited ? null : Number(v.maxUses),
  };
}

const selectClass =
  "w-full rounded-xl border border-burgundy/15 bg-ivory px-4 py-2.5 text-sm focus:border-burgundy focus:outline-none";

function ValidityFields({ value, onChange }: { value: ValidityState; onChange: (v: ValidityState) => void }) {
  const set = (patch: Partial<ValidityState>) => onChange({ ...value, ...patch });
  return (
    <div className="space-y-3">
      <FieldWrap label="Geçerlilik Süresi">
        <select value={value.mode} onChange={(e) => set({ mode: e.target.value as ValidityState["mode"] })} className={selectClass}>
          <option value="NONE">Süresiz</option>
          <option value="DURATION">Süreli (gün / hafta / ay)</option>
          <option value="DATE">Belirli bir tarihe kadar</option>
        </select>
      </FieldWrap>
      {value.mode === "DURATION" && (
        <div className="grid grid-cols-2 gap-2">
          <Input type="number" min={1} value={value.amount} onChange={(e) => set({ amount: e.target.value })} aria-label="Süre" />
          <select value={value.unit} onChange={(e) => set({ unit: e.target.value as ValidityState["unit"] })} className={selectClass}>
            <option value="DAY">Gün</option>
            <option value="WEEK">Hafta</option>
            <option value="MONTH">Ay</option>
          </select>
          <p className="col-span-2 text-xs text-charcoal/60">Süre, kodun oluşturulduğu andan itibaren başlar.</p>
        </div>
      )}
      {value.mode === "DATE" && (
        <Input
          type="date"
          min={new Date().toISOString().slice(0, 10)}
          value={value.date}
          onChange={(e) => set({ date: e.target.value })}
          hint="Seçtiğiniz günün sonuna kadar (23:59) geçerli olur."
        />
      )}

      <div>
        <span className="mb-1.5 block text-sm font-medium text-burgundy-dark">Kullanım Hakkı</span>
        <label className="mb-2 flex items-center gap-2 text-sm text-charcoal/80">
          <input
            type="checkbox"
            checked={value.unlimited}
            onChange={(e) => set({ unlimited: e.target.checked })}
            className="h-4 w-4 accent-burgundy"
          />
          Sınırsız kullanım
        </label>
        {!value.unlimited && (
          <Input
            type="number"
            min={1}
            value={value.maxUses}
            onChange={(e) => set({ maxUses: e.target.value })}
            hint="Toplam kaç rezervasyonda kullanılabilir? (iptal edilenler hakkı geri verir)"
          />
        )}
      </div>
    </div>
  );
}

function getStatus(d: DiscountCodeRow) {
  if (!d.isActive) return { label: "Pasif", cls: "bg-gray-200 text-gray-600" };
  if (d.expiresAt && new Date(d.expiresAt).getTime() < Date.now()) return { label: "Süresi doldu", cls: "bg-red-100 text-red-700" };
  if (d.maxUses !== null && d.usedCount >= d.maxUses) return { label: "Hakkı doldu", cls: "bg-amber-100 text-amber-800" };
  return { label: "Aktif", cls: "bg-emerald-100 text-emerald-800" };
}

function stateFromCode(d: DiscountCodeRow): ValidityState {
  return {
    ...emptyValidity,
    mode: d.expiresAt ? "DATE" : "NONE",
    date: d.expiresAt ? new Date(d.expiresAt).toISOString().slice(0, 10) : "",
    unlimited: d.maxUses === null,
    maxUses: d.maxUses !== null ? String(d.maxUses) : "10",
  };
}

export default function DiscountCodesManager({ discountCodes }: { discountCodes: DiscountCodeRow[] }) {
  const router = useRouter();
  const [type, setType] = useState<DiscountType>("PERCENTAGE");
  const [value, setValue] = useState("");
  const [validity, setValidity] = useState<ValidityState>(emptyValidity);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValidity, setEditValidity] = useState<ValidityState>(emptyValidity);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/admin/discount-codes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, value: Number(value), ...validityPayload(validity) }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Kod üretilemedi.");
      return;
    }
    setValue("");
    setValidity(emptyValidity);
    router.refresh();
  };

  const onToggleActive = async (d: DiscountCode) => {
    await fetch(`/api/admin/discount-codes/${d.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !d.isActive }),
    });
    router.refresh();
  };

  const startEdit = (d: DiscountCodeRow) => {
    setEditingId(d.id);
    setEditError(null);
    setEditValidity(stateFromCode(d));
  };

  const saveEdit = async (id: string) => {
    setEditSaving(true);
    setEditError(null);
    const res = await fetch(`/api/admin/discount-codes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validityPayload(editValidity)),
    });
    setEditSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setEditError(data.error ?? "Kaydedilemedi.");
      return;
    }
    setEditingId(null);
    router.refresh();
  };

  const onDelete = async (id: string) => {
    if (!window.confirm("Bu indirim kodu silinsin mi?")) return;
    await fetch(`/api/admin/discount-codes/${id}`, { method: "DELETE" });
    router.refresh();
  };

  const copyCode = (d: DiscountCode) => {
    navigator.clipboard.writeText(d.code);
    setCopiedId(d.id);
    setTimeout(() => setCopiedId((id) => (id === d.id ? null : id)), 1500);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="space-y-3">
        {discountCodes.length === 0 && <p className="text-charcoal/50">Henüz indirim kodu üretilmemiş.</p>}
        {discountCodes.map((d) => {
          const status = getStatus(d);
          return (
            <Card key={d.id} className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-rose-pale px-2.5 py-1 font-mono text-sm font-semibold tracking-wide text-burgundy-dark">
                      {d.code}
                    </span>
                    <button
                      onClick={() => copyCode(d)}
                      className="rounded-lg p-1.5 text-burgundy/60 hover:bg-rose-pale hover:text-burgundy cursor-pointer"
                      title="Kodu kopyala"
                    >
                      {copiedId === d.id ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                  <p className="mt-1 text-sm text-charcoal/70">
                    {d.type === "PERCENTAGE" ? `%${d.value} indirim` : `${formatPrice(d.value)} indirim`}
                  </p>
                  <p className="mt-0.5 text-xs text-charcoal/55">
                    {d.expiresAt ? `Son geçerlilik: ${formatDate(d.expiresAt)}` : "Süresiz"} ·{" "}
                    {d.maxUses !== null
                      ? `Kullanım: ${d.usedCount}/${d.maxUses} (kalan ${Math.max(0, d.maxUses - d.usedCount)})`
                      : `Sınırsız kullanım (${d.usedCount} kez kullanıldı)`}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${status.cls}`}>{status.label}</span>
                    <button
                      onClick={() => onToggleActive(d)}
                      className="rounded-full border border-burgundy/20 px-2.5 py-1 text-xs font-medium text-burgundy hover:bg-rose-pale cursor-pointer"
                    >
                      {d.isActive ? "Pasife Al" : "Aktif Et"}
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <Link
                      href={`/admin/discount-codes/${d.id}/design`}
                      className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-burgundy hover:bg-rose-pale"
                      title="Tasarla / Yazdır / İndir"
                    >
                      <Palette size={14} /> Tasarım
                    </Link>
                    <button
                      onClick={() => (editingId === d.id ? setEditingId(null) : startEdit(d))}
                      className="rounded-lg p-1.5 text-burgundy hover:bg-rose-pale cursor-pointer"
                      title="Süre / kullanım hakkını düzenle"
                    >
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => onDelete(d.id)} className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 cursor-pointer">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>

              {editingId === d.id && (
                <div className="mt-4 space-y-3 border-t border-burgundy/10 pt-4">
                  <ValidityFields value={editValidity} onChange={setEditValidity} />
                  {editError && <p className="text-xs text-red-700">{editError}</p>}
                  <div className="flex items-center gap-2">
                    <Button size="sm" onClick={() => saveEdit(d.id)} disabled={editSaving}>
                      {editSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                      Kaydet
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>
                      <X size={14} /> İptal
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <Card className="h-fit p-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-burgundy-dark">
          <Plus size={16} /> Yeni İndirim Kodu Üret
        </h3>
        <form onSubmit={onCreate} className="mt-4 space-y-3">
          <FieldWrap label="İndirim Türü">
            <select value={type} onChange={(e) => setType(e.target.value as DiscountType)} className={selectClass}>
              <option value="PERCENTAGE">Yüzde (%)</option>
              <option value="FIXED_AMOUNT">Doğrudan Fiyat (TL)</option>
            </select>
          </FieldWrap>
          <Input
            label={type === "PERCENTAGE" ? "İndirim Oranı (%)" : "İndirim Tutarı (TL)"}
            type="number"
            min={1}
            max={type === "PERCENTAGE" ? 100 : undefined}
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <ValidityFields value={validity} onChange={setValidity} />
          {error && <p className="text-xs text-red-700">{error}</p>}
          <Button type="submit" size="sm" disabled={submitting} className="w-full">
            {submitting && <Loader2 size={14} className="animate-spin" />}
            Kod Üret
          </Button>
        </form>
      </Card>
    </div>
  );
}
