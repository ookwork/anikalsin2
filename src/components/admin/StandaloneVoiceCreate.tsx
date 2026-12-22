"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, UserPlus } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

/** Rezervasyonu olmayan (örn. Instagram'dan gelen) kişiler için sadece isimle ses teslim sayfası açar. */
export default function StandaloneVoiceCreate() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ id: string; name: string; password: string } | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/admin/voice-deliveries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerName: name.trim() }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Oluşturulamadı.");
      return;
    }
    const data = await res.json();
    setCreated({ id: data.voiceDelivery.id, name: data.voiceDelivery.customerName, password: data.plainPassword });
    setName("");
    router.refresh();
  };

  return (
    <Card className="p-5">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-burgundy-dark">
        <UserPlus size={16} /> Rezervasyonsuz Kişi Ekle
      </h3>
      <p className="mt-1 text-xs text-charcoal/60">
        Instagram gibi kanallardan gelen, sitede rezervasyonu olmayan kişiler için sadece isim yazın.
      </p>
      <form onSubmit={onSubmit} className="mt-3 flex items-start gap-2">
        <div className="flex-1">
          <Input
            placeholder="Ad Soyad (örn. Ayşe & Mehmet)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={error ?? undefined}
          />
        </div>
        <Button type="submit" size="sm" disabled={submitting || !name.trim()} className="mt-0.5">
          {submitting && <Loader2 size={14} className="animate-spin" />}
          Ekle
        </Button>
      </form>

      {created && (
        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm">
          <p className="font-medium text-emerald-800">
            {created.name} için sayfa oluşturuldu. Şifre:{" "}
            <span className="font-mono text-base tracking-wide">{created.password}</span>
          </p>
          <p className="mt-1 text-xs text-emerald-700">
            Bu şifreyi bir daha göremezsiniz (gerekirse &quot;Şifreyi Yenile&quot; ile yenisini üretebilirsiniz).
          </p>
          <Link
            href={`/admin/voice-deliveries?deliveryId=${created.id}`}
            className="mt-2 inline-block text-xs font-semibold text-burgundy hover:underline"
          >
            Drive linkini ekle / sayfayı düzenle →
          </Link>
        </div>
      )}
    </Card>
  );
}
