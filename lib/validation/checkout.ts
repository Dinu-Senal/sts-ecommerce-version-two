import { z } from "zod";

export const CartItemSchema = z.object({
  id: z.string().uuid(),
  quantity: z.number().int().positive(),
});

export const CheckoutBodySchema = z.object({
  items: z.array(CartItemSchema).min(1),
});

export type CheckoutBody = z.infer<typeof CheckoutBodySchema>;
