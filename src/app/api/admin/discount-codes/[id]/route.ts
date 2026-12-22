import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { computeExpiresAt } from "@/lib/discountCodes";
import { discountCodeUpdateSchema } from "@/lib/validations/discountCode";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = discountCodeUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Form bilgileri geçersiz." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  try {
    const discountCode = await prisma.discountCode.update({
      where: { id },
      data: {
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        // validityMode gönderildiyse süre yeniden hesaplanır (NONE = süresiz).
        ...(data.validityMode !== undefined && { expiresAt: computeExpiresAt(data) }),
        // maxUses: undefined = dokunma, null = sınırsız, sayı = yeni limit
        ...(data.maxUses !== undefined && { maxUses: data.maxUses }),
      },
    });
    return NextResponse.json({ discountCode });
  } catch {
    return NextResponse.json({ error: "İndirim kodu bulunamadı." }, { status: 404 });
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  const { id } = await params;
  await prisma.discountCode.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
