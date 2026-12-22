import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { productCategorySchema } from "@/lib/validations/productCategory";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  const categories = await prisma.productCategory.findMany({ orderBy: { order: "asc" } });
  return NextResponse.json({ categories });
}

export async function POST(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = productCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Form bilgileri geçersiz." },
      { status: 400 }
    );
  }

  const existing = await prisma.productCategory.findUnique({ where: { slug: parsed.data.slug } });
  if (existing) {
    return NextResponse.json({ error: "Bu isimde bir kategori zaten var." }, { status: 409 });
  }

  const last = await prisma.productCategory.findFirst({ orderBy: { order: "desc" } });
  const category = await prisma.productCategory.create({
    data: { name: parsed.data.name, slug: parsed.data.slug, order: (last?.order ?? -1) + 1 },
  });
  return NextResponse.json({ category }, { status: 201 });
}
