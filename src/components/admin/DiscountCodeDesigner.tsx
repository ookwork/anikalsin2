"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Printer, ImagePlus, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Input, Textarea, FieldWrap } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { formatDate } from "@/lib/format";

interface Props {
  code: string;
  type: "PERCENTAGE" | "FIXED_AMOUNT";
  value: number;
  expiresAt: string | null;
  maxUses: number | null;
  siteUrl: string;
}

const FORMATS = {
  square: { label: "Kare (Instagram gönderi) 1080×1080", w: 1080, h: 1080 },
  story: { label: "Hikaye (Instagram / WhatsApp) 1080×1920", w: 1080, h: 1920 },
  card: { label: "Baskı kartı (yatay, A5) 1748×1240", w: 1748, h: 1240 },
} as const;
type FormatKey = keyof typeof FORMATS;

interface Theme {
  label: string;
  bgFrom: string;
  bgTo: string;
  text: string;
  accent: string;
  codeBg: string;
  codeText: string;
}

const THEMES: Record<string, Theme> = {
  burgundy: {
    label: "Bordo - Altın",
    bgFrom: "#5c2a3a",
    bgTo: "#401d29",
    text: "#fffdf9",
    accent: "#e4ce9c",
    codeBg: "#fffdf9",
    codeText: "#401d29",
  },
  dark: {
    label: "Koyu",
    bgFrom: "#24201d",
    bgTo: "#0f0d0c",
    text: "#ffffff",
    accent: "#c6a15b",
    codeBg: "#c6a15b",
    codeText: "#1a1512",
  },
  pastel: {
    label: "Pastel",
    bgFrom: "#fdf5f7",
    bgTo: "#f3dde4",
    text: "#6b3f57",
    accent: "#c98a9e",
    codeBg: "#ffffff",
    codeText: "#6b3f57",
  },
  red: {
    label: "Canlı Kırmızı",
    bgFrom: "#dc2626",
    bgTo: "#991b1b",
    text: "#ffffff",
    accent: "#fde68a",
    codeBg: "#ffffff",
    codeText: "#991b1b",
  },
};

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let line = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = `${line} ${words[i]}`;
      if (ctx.measureText(test).width > maxWidth) {
        lines.push(line);
        line = words[i];
      } else {
        line = test;
      }
    }
    lines.push(line);
  }
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export default function DiscountCodeDesigner({ code, type, value, expiresAt, maxUses, siteUrl }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fontProbeRef = useRef<HTMLSpanElement>(null);
  const [format, setFormat] = useState<FormatKey>("square");
  const [themeKey, setThemeKey] = useState<keyof typeof THEMES>("burgundy");
  const [title, setTitle] = useState("Size Özel İndirim");
  const [subtitle, setSubtitle] = useState("Rezervasyonunuzda aşağıdaki kodu kullanın");
  const [showExpiry, setShowExpiry] = useState(true);
  const [showUses, setShowUses] = useState(true);
  const [showSite, setShowSite] = useState(true);
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [dim, setDim] = useState(40);
  const [fontFamily, setFontFamily] = useState("Georgia, serif");
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    if (fontProbeRef.current) {
      const family = getComputedStyle(fontProbeRef.current).fontFamily;
      if (family) setFontFamily(`${family}, Georgia, serif`);
    }
    document.fonts.ready.then(() => setFontsReady(true));
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { w: W, h: H } = FORMATS[format];
    const theme = THEMES[themeKey];
    canvas.width = W;
    canvas.height = H;
    const u = Math.min(W, H) / 1080;
    const cx = W / 2;

    // Arka plan
    if (photo) {
      const scale = Math.max(W / photo.naturalWidth, H / photo.naturalHeight);
      const dw = photo.naturalWidth * scale;
      const dh = photo.naturalHeight * scale;
      ctx.drawImage(photo, (W - dw) / 2, (H - dh) / 2, dw, dh);
      ctx.fillStyle = `rgba(0,0,0,${dim / 100})`;
      ctx.fillRect(0, 0, W, H);
    } else {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, theme.bgFrom);
      g.addColorStop(1, theme.bgTo);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    // Foto üstünde yazılar her zaman açık renk olsun
    const textColor = photo ? "#ffffff" : theme.text;
    const accent = photo ? "#f3dfa6" : theme.accent;

    // Çerçeve
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 4 * u;
    const inset = 40 * u;
    roundRect(ctx, inset, inset, W - inset * 2, H - inset * 2, 24 * u);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";

    // Dikey akış: blokların toplam yüksekliğini hesapla, ortala.
    const maxW = W - 220 * u;
    const discountText = type === "PERCENTAGE" ? `%${value}` : `${value} TL`;

    ctx.font = `600 ${56 * u}px ${fontFamily}`;
    const titleLines = wrapLines(ctx, title, maxW);
    const titleLH = 68 * u;

    ctx.font = `400 ${34 * u}px ${fontFamily}`;
    const subLines = subtitle.trim() ? wrapLines(ctx, subtitle, maxW) : [];
    const subLH = 46 * u;

    const bigSize = 230 * u;
    const bigH = bigSize * 0.8;
    const labelH = 76 * u;
    const codeBoxH = 150 * u;

    const infoLines: string[] = [];
    if (showExpiry) infoLines.push(expiresAt ? `Son kullanma tarihi: ${formatDate(expiresAt)}` : "Süresiz geçerli");
    if (showUses && maxUses !== null) infoLines.push(`${maxUses} kullanım hakkı`);
    const infoLH = 40 * u;

    const gap = 34 * u;
    const blocks =
      titleLines.length * titleLH +
      (subLines.length ? gap * 0.5 + subLines.length * subLH : 0) +
      gap +
      bigH +
      labelH +
      gap +
      codeBoxH +
      (infoLines.length ? gap + infoLines.length * infoLH : 0);

    let y = (H - blocks) / 2;

    // Başlık
    ctx.fillStyle = accent;
    ctx.font = `600 ${56 * u}px ${fontFamily}`;
    for (const line of titleLines) {
      y += titleLH;
      ctx.fillText(line, cx, y - 14 * u);
    }

    // Alt metin
    if (subLines.length) {
      y += gap * 0.5;
      ctx.fillStyle = textColor;
      ctx.font = `400 ${34 * u}px ${fontFamily}`;
      for (const line of subLines) {
        y += subLH;
        ctx.fillText(line, cx, y - 12 * u);
      }
    }

    // Büyük indirim yazısı
    y += gap;
    ctx.fillStyle = textColor;
    ctx.font = `700 ${bigSize}px ${fontFamily}`;
    y += bigH;
    ctx.fillText(discountText, cx, y);

    ctx.fillStyle = accent;
    ctx.font = `600 ${40 * u}px ${fontFamily}`;
    try {
      ctx.letterSpacing = `${10 * u}px`;
    } catch {}
    y += labelH * 0.8;
    ctx.fillText("İNDİRİM", cx, y);
    y += labelH * 0.2;
    try {
      ctx.letterSpacing = "0px";
    } catch {}

    // Kod kutusu
    y += gap;
    ctx.font = `700 ${84 * u}px ${fontFamily}`;
    try {
      ctx.letterSpacing = `${8 * u}px`;
    } catch {}
    const codeW = Math.min(maxW, ctx.measureText(code).width + 140 * u);
    const boxX = cx - codeW / 2;
    ctx.fillStyle = photo ? "#ffffff" : theme.codeBg;
    roundRect(ctx, boxX, y, codeW, codeBoxH, 28 * u);
    ctx.fill();
    ctx.setLineDash([16 * u, 12 * u]);
    ctx.strokeStyle = photo ? "#8a6d2b" : theme.accent;
    ctx.lineWidth = 4 * u;
    roundRect(ctx, boxX + 10 * u, y + 10 * u, codeW - 20 * u, codeBoxH - 20 * u, 20 * u);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = photo ? "#401d29" : theme.codeText;
    ctx.fillText(code, cx + 4 * u, y + codeBoxH / 2 + 28 * u);
    try {
      ctx.letterSpacing = "0px";
    } catch {}
    y += codeBoxH;

    // Bilgi satırları
    if (infoLines.length) {
      y += gap;
      ctx.fillStyle = textColor;
      ctx.globalAlpha = 0.9;
      ctx.font = `400 ${30 * u}px ${fontFamily}`;
      for (const line of infoLines) {
        y += infoLH;
        ctx.fillText(line, cx, y - 8 * u);
      }
      ctx.globalAlpha = 1;
    }

    // Site adresi
    if (showSite) {
      ctx.fillStyle = accent;
      ctx.font = `600 ${32 * u}px ${fontFamily}`;
      try {
        ctx.letterSpacing = `${2 * u}px`;
      } catch {}
      ctx.fillText(siteUrl, cx, H - 78 * u);
      try {
        ctx.letterSpacing = "0px";
      } catch {}
    }
  }, [
    format, themeKey, title, subtitle, showExpiry, showUses, showSite, photo, dim,
    fontFamily, code, type, value, expiresAt, maxUses, siteUrl,
  ]);

  useEffect(() => {
    draw();
    // Yazı tipi yüklendikten sonra yeniden çiz
  }, [draw, fontsReady]);

  const onPickPhoto = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setPhoto(img);
      setPhotoName(file.name);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  };

  const download = () => {
    canvasRef.current?.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `indirim-kodu-${code}-${format}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }, "image/png");
  };

  const print = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    const { w, h } = FORMATS[format];
    const landscape = w > h;
    const win = window.open("", "_blank");
    if (!win) {
      window.alert("Yazdırma penceresi engellendi. Lütfen tarayıcıda açılır pencerelere izin verin ya da PNG indirip yazdırın.");
      return;
    }
    win.document.write(
      `<!doctype html><html><head><meta charset="utf-8"><title>${code}</title>
<style>@page{size:${landscape ? "A5 landscape" : "A5 portrait"};margin:0}
html,body{margin:0;height:100%}body{display:flex;align-items:center;justify-content:center}
img{max-width:100%;max-height:100vh;object-fit:contain}</style></head>
<body><img src="${dataUrl}" onload="setTimeout(function(){window.print()},200)"></body></html>`
    );
    win.document.close();
  };

  const selectClass =
    "w-full rounded-xl border border-burgundy/15 bg-ivory px-4 py-2.5 text-sm focus:border-burgundy focus:outline-none";

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <span ref={fontProbeRef} className="font-heading sr-only">
        .
      </span>

      <Card className="flex items-start justify-center bg-rose-pale/40 p-4">
        <canvas
          ref={canvasRef}
          className="h-auto max-h-[80vh] w-auto max-w-full rounded-lg shadow-lg"
          style={{ aspectRatio: `${FORMATS[format].w} / ${FORMATS[format].h}` }}
        />
      </Card>

      <div className="space-y-4">
        <Card className="space-y-4 p-5">
          <FieldWrap label="Boyut / Kullanım">
            <select value={format} onChange={(e) => setFormat(e.target.value as FormatKey)} className={selectClass}>
              {Object.entries(FORMATS).map(([k, f]) => (
                <option key={k} value={k}>
                  {f.label}
                </option>
              ))}
            </select>
          </FieldWrap>

          <FieldWrap label="Renk Teması">
            <select value={themeKey} onChange={(e) => setThemeKey(e.target.value)} className={selectClass}>
              {Object.entries(THEMES).map(([k, t]) => (
                <option key={k} value={k}>
                  {t.label}
                </option>
              ))}
            </select>
          </FieldWrap>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-burgundy-dark">Fotoğraf (isteğe bağlı)</span>
            {photo ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-burgundy/15 bg-ivory px-3 py-2 text-sm">
                  <span className="truncate">{photoName}</span>
                  <button
                    onClick={() => {
                      setPhoto(null);
                      setPhotoName(null);
                    }}
                    className="ml-2 rounded-lg p-1 text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Fotoğrafı kaldır"
                  >
                    <X size={14} />
                  </button>
                </div>
                <label className="block text-xs text-charcoal/70">
                  Karartma: %{dim}
                  <input
                    type="range"
                    min={0}
                    max={80}
                    value={dim}
                    onChange={(e) => setDim(Number(e.target.value))}
                    className="mt-1 w-full accent-burgundy"
                  />
                </label>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-burgundy/30 px-4 py-4 text-sm text-burgundy hover:bg-rose-pale/50">
                <ImagePlus size={16} /> Fotoğraf Seç
                <input type="file" accept="image/*" className="hidden" onChange={(e) => onPickPhoto(e.target.files?.[0])} />
              </label>
            )}
            <p className="mt-1 text-xs text-charcoal/55">
              Fotoğraf yalnızca tarayıcınızda işlenir, sunucuya yüklenmez. Yazıların okunması için karartmayı ayarlayın.
            </p>
          </div>

          <Input label="Başlık" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} />
          <Textarea
            label="Alt Metin"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            maxLength={140}
            className="min-h-20"
          />

          <div className="space-y-2 text-sm text-charcoal/80">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={showExpiry} onChange={(e) => setShowExpiry(e.target.checked)} className="h-4 w-4 accent-burgundy" />
              Geçerlilik tarihini göster
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={showUses}
                onChange={(e) => setShowUses(e.target.checked)}
                disabled={maxUses === null}
                className="h-4 w-4 accent-burgundy"
              />
              Kullanım hakkını göster {maxUses === null && <span className="text-xs text-charcoal/50">(sınırsız)</span>}
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={showSite} onChange={(e) => setShowSite(e.target.checked)} className="h-4 w-4 accent-burgundy" />
              Site adresini göster
            </label>
          </div>
        </Card>

        <div className="flex flex-wrap gap-2">
          <Button onClick={download}>
            <Download size={16} /> PNG İndir
          </Button>
          <Button variant="outline" onClick={print}>
            <Printer size={16} /> Yazdır
          </Button>
        </div>
      </div>
    </div>
  );
}
