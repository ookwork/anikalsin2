import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, hashPassword } from "@/lib/auth";
import { generateAccessToken, generatePassword } from "@/lib/voiceDelivery";
import { voiceDeliveryCreateSchema } from "@/lib/validations/voiceDelivery";

async function generateUniqueAccessToken() {
  for (let attempt = 0; attempt < 5; attempt++) {
    const token = generateAccessToken();
    const existing = await prisma.voiceDelivery.findUnique({ where: { accessToken: token } });
    if (!existing) return token;
  }
  throw new Error("Erişim kodu üretilemedi.");
}

/** Yeni ses teslim sayfası oluşturur: rezervasyona bağlı (reservationId) veya rezervasyonsuz kişi (customerName). */
export async function POST(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = voiceDeliveryCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Form bilgileri geçersiz." },
      { status: 400 }
    );
  }

  const reservationId = parsed.data.reservationId || null;
  if (reservationId) {
    const reservation = await prisma.reservation.findUnique({ where: { id: reservationId } });
    if (!reservation) {
      return NextResponse.json({ error: "Rezervasyon bulunamadı." }, { status: 404 });
    }
    const existing = await prisma.voiceDelivery.findUnique({ where: { reservationId } });
    if (existing) {
      return NextResponse.json({ error: "Bu rezervasyon için ses teslim sayfası zaten var." }, { status: 409 });
    }
  }

  const plainPassword = generatePassword();
  const voiceDelivery = await prisma.voiceDelivery.create({
    data: {
      reservationId,
      customerName: reservationId ? null : parsed.data.customerName!.trim(),
      accessToken: await generateUniqueAccessToken(),
      passwordHash: await hashPassword(plainPassword),
      driveUrl: parsed.data.driveUrl || null,
      message: parsed.data.message || null,
      isActive: parsed.data.isActive ?? true,
    },
  });

  return NextResponse.json({ voiceDelivery, plainPassword }, { status: 201 });
}
