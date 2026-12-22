import { z } from "zod";

export const productCategorySchema = z.object({
  name: z.string().trim().min(2, "Kategori adı giriniz.").max(60, "Kategori adı çok uzun."),
  slug: z
    .string()
    .min(2, "Slug giriniz.")
    .regex(/^[a-z0-9-]+$/, "Slug yalnızca küçük harf, rakam ve tire içerebilir."),
});

export type ProductCategoryInput = z.infer<typeof productCategorySchema>;
