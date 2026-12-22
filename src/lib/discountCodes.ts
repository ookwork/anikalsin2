import { addDays, addMonths, addWeeks, endOfDay, parse } from "date-fns";
import { prisma } from "@/lib/prisma";
import { generateReferenceCode } from "@/lib/payments";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";

type DbClient = PrismaClient | Prisma.TransactionClient;

export async function generateUniqueDiscountCode(client: DbClient = prisma) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateReferenceCode(8);
    const existing = await client.discountCode.findUnique({ where: { code } });
    if (!existing) return code;
  }
  throw new Error("İndirim kodu üretilemedi.");
}

/** Kullanım hakkından sayılmayan (iptal/red/süresi dolan) rezervasyon durumları. */
export const NON_COUNTING_STATUSES = ["REJECTED", "CANCELLED", "EXPIRED"] as const;

export type DiscountProblem = "INACTIVE" | "EXPIRED" | "USED_UP";

export const DISCOUNT_PROBLEM_MESSAGES: Record<DiscountProblem, string> = {
  INACTIVE: "Bu indirim kodu geçerli değil.",
  EXPIRED: "Bu indirim kodunun süresi dolmuş.",
  USED_UP: "Bu indirim kodunun kullanım hakkı dolmuş.",
};

export function countDiscountCodeUses(discountCodeId: string, client: DbClient = prisma) {
  return client.reservation.count({
    where: { discountCodeId, status: { notIn: [...NON_COUNTING_STATUSES] } },
  });
}

/** Kodun neden kullanılamadığını döner; kullanılabilirse null. */
export async function getDiscountCodeProblem(
  code: { id: string; isActive: boolean; expiresAt: Date | null; maxUses: number | null },
  client: DbClient = prisma
): Promise<DiscountProblem | null> {
  if (!code.isActive) return "INACTIVE";
  if (code.expiresAt && code.expiresAt.getTime() < Date.now()) return "EXPIRED";
  if (code.maxUses !== null && code.maxUses !== undefined) {
    const used = await countDiscountCodeUses(code.id, client);
    if (used >= code.maxUses) return "USED_UP";
  }
  return null;
}

export interface ValidityInput {
  validityMode?: "NONE" | "DURATION" | "DATE";
  validityAmount?: number;
  validityUnit?: "DAY" | "WEEK" | "MONTH";
  validityDate?: string;
}

/**
 * Süresiz → null; Süreli → şu andan itibaren gün/hafta/ay; Tarihe kadar → seçilen günün sonu (23:59:59).
 */
export function computeExpiresAt(input: ValidityInput, now = new Date()): Date | null {
  switch (input.validityMode) {
    case "DURATION": {
      const amount = input.validityAmount ?? 0;
      if (input.validityUnit === "WEEK") return addWeeks(now, amount);
      if (input.validityUnit === "MONTH") return addMonths(now, amount);
      return addDays(now, amount);
    }
    case "DATE": {
      if (!input.validityDate) return null;
      return endOfDay(parse(input.validityDate, "yyyy-MM-dd", new Date()));
    }
    default:
      return null;
  }
}

export { computeDiscountAmount } from "@/lib/pricing";
