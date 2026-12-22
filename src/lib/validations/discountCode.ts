import { z } from "zod";

const validityFields = {
  validityMode: z.enum(["NONE", "DURATION", "DATE"]).optional(),
  validityAmount: z.number().int().min(1, "Süre 1 veya üzeri olmalıdır.").max(3650).optional(),
  validityUnit: z.enum(["DAY", "WEEK", "MONTH"]).optional(),
  validityDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Geçerli bir tarih seçin.")
    .optional(),
  /** null / boş = sınırsız kullanım */
  maxUses: z.number().int().min(1, "Kullanım sayısı 1 veya üzeri olmalıdır.").max(100000).nullable().optional(),
};

function checkValidity(
  data: { validityMode?: string; validityAmount?: number; validityUnit?: string; validityDate?: string },
  ctx: z.RefinementCtx
) {
  if (data.validityMode === "DURATION" && (!data.validityAmount || !data.validityUnit)) {
    ctx.addIssue({ code: "custom", message: "Süre ve birim seçin.", path: ["validityAmount"] });
  }
  if (data.validityMode === "DATE") {
    if (!data.validityDate) {
      ctx.addIssue({ code: "custom", message: "Bitiş tarihini seçin.", path: ["validityDate"] });
    } else if (data.validityDate < new Date().toISOString().slice(0, 10)) {
      ctx.addIssue({ code: "custom", message: "Bitiş tarihi bugünden önce olamaz.", path: ["validityDate"] });
    }
  }
}

export const discountCodeSchema = z
  .object({
    type: z.enum(["PERCENTAGE", "FIXED_AMOUNT"]),
    value: z.coerce.number().int().min(1, "Değer 1 veya üzeri olmalıdır."),
    isActive: z.boolean().optional(),
    ...validityFields,
  })
  .refine((data) => data.type !== "PERCENTAGE" || data.value <= 100, {
    message: "Yüzde değeri 100'ü geçemez.",
    path: ["value"],
  })
  .superRefine(checkValidity);

/** Mevcut kodun düzenlenmesi: aktif/pasif, kullanım sınırı ve geçerlilik süresi (hepsi opsiyonel). */
export const discountCodeUpdateSchema = z
  .object({
    isActive: z.boolean().optional(),
    ...validityFields,
  })
  .superRefine(checkValidity);

export type DiscountCodeInput = z.infer<typeof discountCodeSchema>;
