"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Check, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { slugify } from "@/lib/format";

export interface CategoryRow {
  id: string;
  name: string;
  productCount: number;
}

export default function ProductCategoriesManager({ categories }: { categories: CategoryRow[] }) {
  const router = useRouter();
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  const call = async (key: string, url: string, init: RequestInit) => {
    setBusy(key);
    setError(null);
    const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...init });
    setBusy(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "İşlem başarısız.");
      return false;
    }
    router.refresh();
    return true;
  };

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    const ok = await call("create", "/api/admin/product-categories", {
      method: "POST",
      body: JSON.stringify({ name, slug: slugify(name) }),
    });
    if (ok) setNewName("");
  };

  const onRename = async (id: string) => {
    const name = editName.trim();
    if (!name) return;
    const ok = await call(`edit-${id}`, `/api/admin/product-categories/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ name, slug: slugify(name) }),
    });
    if (ok) setEditingId(null);
  };

  const onMove = (id: string, move: -1 | 1) =>
    call(`move-${id}`, `/api/admin/product-categories/${id}`, { method: "PATCH", body: JSON.stringify({ move }) });

  const onDelete = (c: CategoryRow) => {
    const info =
      c.productCount > 0
        ? `"${c.name}" kategorisi silinsin mi? Bu kategorideki ${c.productCount} ürün silinmez, sadece kategorisiz kalır.`
        : `"${c.name}" kategorisi silinsin mi?`;
    if (!window.confirm(info)) return;
    call(`del-${c.id}`, `/api/admin/product-categories/${c.id}`, { method: "DELETE" });
  };

  return (
    <div className="max-w-2xl space-y-4">
      <Card className="p-4">
        <form onSubmit={onCreate} className="flex gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Yeni kategori adı (Örn. Düğün Paketleri)"
            className="w-full rounded-xl border border-burgundy/15 bg-ivory px-4 py-2.5 text-sm focus:border-burgundy focus:outline-none focus:ring-2 focus:ring-burgundy/20"
          />
          <Button type="submit" size="sm" disabled={busy === "create"}>
            {busy === "create" ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
            Ekle
          </Button>
        </form>
        {error && <p className="mt-2 text-xs text-red-700">{error}</p>}
      </Card>

      {categories.length === 0 ? (
        <p className="text-sm text-charcoal/50">Henüz kategori yok. Yukarıdan ekleyebilirsiniz.</p>
      ) : (
        <Card>
          <ul className="divide-y divide-burgundy/5">
            {categories.map((c, i) => (
              <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                <div className="flex flex-col">
                  <button
                    onClick={() => onMove(c.id, -1)}
                    disabled={i === 0 || busy !== null}
                    className="rounded p-0.5 text-burgundy hover:bg-rose-pale disabled:opacity-30 cursor-pointer"
                    title="Yukarı taşı"
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    onClick={() => onMove(c.id, 1)}
                    disabled={i === categories.length - 1 || busy !== null}
                    className="rounded p-0.5 text-burgundy hover:bg-rose-pale disabled:opacity-30 cursor-pointer"
                    title="Aşağı taşı"
                  >
                    <ArrowDown size={15} />
                  </button>
                </div>

                {editingId === c.id ? (
                  <input
                    autoFocus
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") onRename(c.id);
                      if (e.key === "Escape") setEditingId(null);
                    }}
                    className="w-full rounded-lg border border-burgundy/20 bg-ivory px-3 py-1.5 text-sm focus:border-burgundy focus:outline-none"
                  />
                ) : (
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-burgundy-dark">{c.name}</p>
                    <p className="text-xs text-charcoal/50">{c.productCount} ürün</p>
                  </div>
                )}

                <div className="ml-auto flex shrink-0 items-center gap-1">
                  {editingId === c.id ? (
                    <>
                      <button onClick={() => onRename(c.id)} className="rounded-lg p-2 text-emerald-700 hover:bg-emerald-50 cursor-pointer">
                        <Check size={16} />
                      </button>
                      <button onClick={() => setEditingId(null)} className="rounded-lg p-2 text-charcoal/60 hover:bg-gray-100 cursor-pointer">
                        <X size={16} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          setEditingId(c.id);
                          setEditName(c.name);
                        }}
                        className="rounded-lg p-2 text-burgundy hover:bg-rose-pale cursor-pointer"
                        title="Yeniden adlandır"
                      >
                        <Pencil size={16} />
                      </button>
                      <button onClick={() => onDelete(c)} className="rounded-lg p-2 text-red-600 hover:bg-red-50 cursor-pointer" title="Sil">
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
