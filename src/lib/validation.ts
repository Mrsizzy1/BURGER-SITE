import { z } from "zod";

const phone = z
  .string()
  .trim()
  .min(7, "Saisissez un numéro de téléphone valide.")
  .max(24, "Le numéro de téléphone est trop long.")
  .regex(/^\+?[0-9\s().-]+$/, "Saisissez un numéro de téléphone valide.")
  .refine((value) => {
    const digits = value.replace(/\D/g, "");
    return digits.length >= 7 && digits.length <= 15;
  }, "Saisissez un numéro de téléphone valide.");

export const orderInputSchema = z
  .object({
    customerName: z.string().trim().min(2).max(100),
    phone,
    type: z.enum(["DELIVERY", "PICKUP"]),
    paymentMethod: z.enum(["CASH_ON_DELIVERY", "CASH_ON_PICKUP"]),
    deliveryAddress: z.string().trim().max(300).optional(),
    deliveryZoneName: z.string().trim().max(100).optional(),
    instructions: z.string().trim().max(500).optional(),
    items: z
      .array(
        z
          .object({
            productId: z.string().min(1).max(100),
            quantity: z.number().int().min(1).max(20),
            optionIds: z.array(z.string().min(1).max(100)).max(10),
          })
          .strict(),
      )
      .min(1, "Votre panier est vide.")
      .max(25, "Votre panier contient trop de lignes."),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.type === "DELIVERY") {
      if (!value.deliveryAddress || value.deliveryAddress.length < 8) {
        context.addIssue({
          code: "custom",
          path: ["deliveryAddress"],
          message: "Saisissez une adresse de livraison complète.",
        });
      }
      if (!value.deliveryZoneName) {
        context.addIssue({
          code: "custom",
          path: ["deliveryZoneName"],
          message: "Choisissez votre zone de livraison.",
        });
      }
      if (value.paymentMethod !== "CASH_ON_DELIVERY") {
        context.addIssue({
          code: "custom",
          path: ["paymentMethod"],
          message: "Choisissez le paiement à la livraison.",
        });
      }
    } else if (value.paymentMethod !== "CASH_ON_PICKUP") {
      context.addIssue({
        code: "custom",
        path: ["paymentMethod"],
        message: "Choisissez le paiement au retrait.",
      });
    }

    for (const item of value.items) {
      if (new Set(item.optionIds).size !== item.optionIds.length) {
        context.addIssue({
          code: "custom",
          path: ["items"],
          message: "Une option ne peut être choisie qu'une fois par produit.",
        });
        break;
      }
    }
  });

export const productInputSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(1000).default(""),
    imageUrl: z.string().trim().max(500).nullable().optional(),
    price: z.string().regex(/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/).nullable(),
    categoryId: z.string().min(1),
    available: z.boolean(),
    published: z.boolean(),
    popular: z.boolean(),
    preparationMinutes: z.number().int().min(1).max(240).nullable(),
    options: z
      .array(
        z.object({
          name: z.string().trim().min(1).max(100),
          priceDelta: z.string().regex(/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/),
          active: z.boolean(),
        }),
      )
      .max(15)
      .default([]),
  })
  .strict();

export const orderUpdateSchema = z
  .object({
    status: z
      .enum([
        "PENDING",
        "CONFIRMED",
        "PREPARING",
        "READY",
        "OUT_FOR_DELIVERY",
        "COMPLETED",
        "CANCELLED",
      ])
      .optional(),
    paymentStatus: z.enum(["UNPAID", "PAID", "REFUNDED"]).optional(),
    cancellationReason: z.string().trim().min(3).max(500).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Aucune modification fournie.");
