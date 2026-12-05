import { z } from "zod";
import {
  apiError,
  apiSuccess,
  hasSameOrigin,
  requireStaff,
} from "@/lib/api";
import { canTransitionOrderStatus } from "@/lib/order-domain";
import { orderUpdateSchema } from "@/lib/validation";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!hasSameOrigin(request)) return apiError("Requête non autorisée.", 403);
  const user = await requireStaff();
  if (!user) return apiError("Authentification requise.", 401);

  const { id } = await context.params;
  let input: z.infer<typeof orderUpdateSchema>;
  try {
    input = orderUpdateSchema.parse(await request.json());
  } catch (error) {
    return apiError(
      error instanceof z.ZodError
        ? error.issues[0]?.message || "Modification invalide."
        : "Impossible de lire la modification.",
    );
  }
  if (input.status === "CANCELLED" && !input.cancellationReason) {
    return apiError("Indiquez le motif d'annulation.");
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const current = await tx.order.findUnique({ where: { id } });
      if (!current) throw new Error("ORDER_NOT_FOUND");
      if (
        input.status &&
        input.status !== current.status &&
        !canTransitionOrderStatus(current.status, input.status)
      ) {
        throw new Error("INVALID_STATUS_TRANSITION");
      }
      if (input.paymentStatus === "PAID" && current.status === "CANCELLED") {
        throw new Error("CANCELLED_ORDER");
      }
      if (input.paymentStatus === "REFUNDED" && current.paymentStatus !== "PAID") {
        throw new Error("PAYMENT_NOT_CONFIRMED");
      }

      const order = await tx.order.update({
        where: { id },
        data: {
          ...(input.status ? { status: input.status } : {}),
          ...(input.paymentStatus ? { paymentStatus: input.paymentStatus } : {}),
          ...(input.cancellationReason
            ? { cancellationReason: input.cancellationReason }
            : {}),
        },
      });

      if (input.status && input.status !== current.status) {
        await tx.orderStatusHistory.create({
          data: {
            orderId: id,
            status: input.status,
            note:
              input.status === "CANCELLED"
                ? input.cancellationReason
                : `Statut mis à jour par ${user.name}.`,
            changedBy: user.id,
          },
        });
      }
      if (input.paymentStatus && input.paymentStatus !== current.paymentStatus) {
        await tx.payment.create({
          data: {
            orderId: id,
            provider: "MANUAL_CASH_CONFIRMATION",
            amount: current.total,
            currency: current.currency,
            status: input.paymentStatus,
            confirmedAt: input.paymentStatus === "PAID" ? new Date() : null,
          },
        });
      }
      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: "ORDER_UPDATED",
          entity: "Order",
          entityId: id,
          details: input,
        },
      });
      return order;
    });

    return apiSuccess({
      order: {
        ...updated,
        subtotal: updated.subtotal.toString(),
        deliveryFee: updated.deliveryFee.toString(),
        total: updated.total.toString(),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "ORDER_NOT_FOUND") return apiError("Commande introuvable.", 404);
    if (message === "INVALID_STATUS_TRANSITION") {
      return apiError("Cette transition de statut n'est pas autorisée.", 409);
    }
    if (message === "CANCELLED_ORDER") {
      return apiError("Une commande annulée ne peut pas être déclarée payée.", 409);
    }
    if (message === "PAYMENT_NOT_CONFIRMED") {
      return apiError("Seul un paiement confirmé peut être remboursé.", 409);
    }
    console.error("Échec de mise à jour de la commande.", error);
    return apiError("La commande n'a pas pu être mise à jour.", 500);
  }
}
