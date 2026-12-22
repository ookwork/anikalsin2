import { z } from "zod";

export const voiceDeliverySchema = z.object({
  driveUrl: z.string().optional().or(z.literal("")),
  message: z.string().optional().or(z.literal("")),
  customerName: z.string().max(120).optional().or(z.literal("")),
  isActive: z.boolean().optional(),
  resetPassword: z.boolean().optional(),
});

/** Yeni teslim sayfası: ya bir rezervasyona bağlanır ya da rezervasyonsuz kişi için sadece isimle açılır. */
export const voiceDeliveryCreateSchema = voiceDeliverySchema
  .extend({
    reservationId: z.string().optional().or(z.literal("")),
  })
  .refine((data) => !!data.reservationId || !!data.customerName?.trim(), {
    message: "Rezervasyon seçin veya bir isim girin.",
    path: ["customerName"],
  });

export const voiceUnlockSchema = z.object({
  password: z.string().min(1, "Şifre giriniz."),
});
