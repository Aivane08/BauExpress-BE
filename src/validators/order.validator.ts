
import { z } from "zod";

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1, "Product ID is required."),
        size: z.string().min(1, "Product size is required."),
        quantity: z
          .number()
          .int()
          .min(1, "Quantity must be at least 1.")
          .max(99, "Maximum quantity per item is 99."),
      })
    )
    .min(1, "Your order must contain at least one item.")
    .max(50, "Your order contains too many items."),
});
