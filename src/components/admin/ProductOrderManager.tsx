"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ArrowDown, ArrowUp, Loader2, Save } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export interface OrderProduct {
  id: string;
  name: string;
  colorName: string | null;
  featuredImageUrl: string | null;
  categoryName: string | null;
  isActive: boolean;
}

export default function ProductOrderManager({ products }: { products: OrderProduct[] }) {
  const router = useRouter();
  const [items, setItems] = useState(products);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const move = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    setItems(next);
    setDirty(true);
    setMessage(null);
  };

  const moveToEdge = (index: number, edge: "top" | "bottom") => {
    const next = [...items];
    const [item] = next.splice(index, 1);
    if (edge === "top") next.unshift(item);
    else next.push(item);
    setItems(next);
    setDirty(true);
    setMessage(null);
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    const res = await fetch("/api/admin/products/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: items.map((p) => p.id) }),
    });
    setSaving(false);
    if (!res.ok) {
      setMessage({ ok: false, text: "Sıralama kaydedilemedi." });
      return;
    }
    setDirty(false);
    setMessage({ ok: true, text: "Sıralama kaydedildi. Anasayfa ve Ürünler sayfasında yansıdı." });
    router.refresh();
  };

  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={save} disabled={!dirty || saving}>
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          Sıralamayı Kaydet
        </Button>
        {dirty && <span className="text-sm text-amber-700">Kaydedilmemiş değişiklikler var.</span>}
        {message && <span className={`text-sm ${message.ok ? "text-emerald-700" : "text-red-700"}`}>{message.text}</span>}
      </div>

      <Card>
        <ol className="divide-y divide-burgundy/5">
          {items.map((p, i) => (
            <li key={p.id} className="flex items-center gap-3 px-4 py-3">
              <span className="w-6 text-center text-sm font-semibold text-charcoal/40">{i + 1}</span>
              <div className="flex flex-col">
                <button
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  className="rounded p-0.5 text-burgundy hover:bg-rose-pale disabled:opacity-30 cursor-pointer"
                  title="Yukarı taşı"
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  onClick={() => move(i, 1)}
                  disabled={i === items.length - 1}
                  className="rounded p-0.5 text-burgundy hover:bg-rose-pale disabled:opacity-30 cursor-pointer"
                  title="Aşağı taşı"
                >
                  <ArrowDown size={16} />
                </button>
              </div>
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-rose-pale">
                {p.featuredImageUrl && <Image src={p.featuredImageUrl} alt={p.name} fill className="object-cover" sizes="48px" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-burgundy-dark">
                  {p.name}
                  {p.colorName && <span className="ml-2 text-xs font-normal text-charcoal/60">{p.colorName}</span>}
                </p>
                <p className="text-xs text-charcoal/50">
                  {p.categoryName ?? "Kategorisiz"}
                  {!p.isActive && " · Pasif (sitede görünmez)"}
                </p>
              </div>
              <div className="flex shrink-0 gap-1 text-xs">
                <button
                  onClick={() => moveToEdge(i, "top")}
                  disabled={i === 0}
                  className="rounded-lg px-2 py-1 text-burgundy hover:bg-rose-pale disabled:opacity-30 cursor-pointer"
                >
                  En başa
                </button>
                <button
                  onClick={() => moveToEdge(i, "bottom")}
                  disabled={i === items.length - 1}
                  className="rounded-lg px-2 py-1 text-burgundy hover:bg-rose-pale disabled:opacity-30 cursor-pointer"
                >
                  En sona
                </button>
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
