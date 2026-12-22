import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, hashPassword } from "@/lib/auth";
import { generatePassword } from "@/lib/voiceDelivery";
import { voiceDeliverySchema } from "@/lib/validations/voiceDelivery";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  const { id } = await params;
  const voiceDelivery = await prisma.voiceDelivery.findUnique({ where: { id } });
  if (!voiceDelivery) {
    return NextResponse.json({ error: "Kayıt bulunamadı." }, { status: 404 });
  }
  return NextResponse.json({ voiceDelivery });
}

export async function PUT(request: NextRequest, { params }: Params) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  const { id } = await params;
  const existing = await prisma.voiceDelivery.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Kayıt bulunamadı." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = voiceDeliverySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Form bilgileri geçersiz." }, { status: 400 });
  }

  let plainPassword: string | undefined;
  let passwordHash: string | undefined;
  if (parsed.data.resetPassword) {
    plainPassword = generatePassword();
    passwordHash = await hashPassword(plainPassword);
  }

  const voiceDelivery = await prisma.voiceDelivery.update({
    where: { id },
    data: {
      driveUrl: parsed.data.driveUrl || null,
      message: parsed.data.message || null,
      ...(parsed.data.isActive !== undefined && { isActive: parsed.data.isActive }),
      // Rezervasyona bağlı kayıtlarda isim rezervasyondan gelir; sadece rezervasyonsuz kayıtlarda düzenlenir.
      ...(!existing.reservationId && parsed.data.customerName?.trim() && { customerName: parsed.data.customerName.trim() }),
      ...(passwordHash && { passwordHash }),
    },
  });

  return NextResponse.json({ voiceDelivery, plainPassword });
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  const { id } = await params;
  try {
    await prisma.voiceDelivery.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Kayıt bulunamadı." }, { status: 404 });
  }
}
