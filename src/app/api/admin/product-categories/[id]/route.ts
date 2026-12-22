import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { productCategorySchema } from "@/lib/validations/productCategory";
import { requireAdmin } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

const updateSchema = productCategorySchema.partial().extend({
  // yön: -1 = yukarı, 1 = aşağı (komşu kategoriyle yer değiştirir)
  move: z.union([z.literal(-1), z.literal(1)]).optional(),
});

export async function PATCH(request: NextRequest, { params }: Params) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Form bilgileri geçersiz." },
      { status: 400 }
    );
  }
  const data = parsed.data;

  if (data.move) {
    const all = await prisma.productCategory.findMany({ orderBy: [{ order: "asc" }, { createdAt: "asc" }] });
    const index = all.findIndex((c) => c.id === id);
    const target = index + data.move;
    if (index === -1 || target < 0 || target >= all.length) {
      return NextResponse.json({ ok: true });
    }
    const reordered = [...all];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    await prisma.$transaction(
      reordered.map((c, i) => prisma.productCategory.update({ where: { id: c.id }, data: { order: i } }))
    );
    return NextResponse.json({ ok: true });
  }

  if (data.slug) {
    const existing = await prisma.productCategory.findFirst({ where: { slug: data.slug, NOT: { id } } });
    if (existing) {
      return NextResponse.json({ error: "Bu isimde bir kategori zaten var." }, { status: 409 });
    }
  }

  try {
    const category = await prisma.productCategory.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.slug !== undefined && { slug: data.slug }),
      },
    });
    return NextResponse.json({ category });
  } catch {
    return NextResponse.json({ error: "Kategori bulunamadı." }, { status: 404 });
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  const { id } = await params;
  // Kategoriye bağlı ürünlerin categoryId'si şemadaki SetNull ile otomatik boşalır.
  await prisma.productCategory.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
