import type { Prisma } from "@prisma/client";
import { D, str } from "../nest/common/money.js";

export const ORDER_STOCK_REVERSAL_REASON = "ORDER_REVERSAL";

export function orderStockReversalReason(orderId: string): string {
  return `${ORDER_STOCK_REVERSAL_REASON}:${orderId}`;
}

interface RecipeBackedOrder {
  id: string;
  branchId: string;
  items: Array<{
    quantity: Prisma.Decimal | number;
    menuItem: {
      recipes: Array<{
        items: Array<{ ingredientId: string; quantity: Prisma.Decimal }>;
      }>;
    } | null;
  }>;
}

/**
 * Return recipe consumption to inventory once per order. A StockAdjustment row keyed by
 * `ORDER_REVERSAL:<orderId>` acts as the idempotency marker, so repeated cancellations,
 * refunds, or retries cannot double-credit stock.
 */
export async function reverseOrderStock(
  tx: Prisma.TransactionClient,
  order: RecipeBackedOrder,
  userId?: string | null
): Promise<boolean> {
  const reason = orderStockReversalReason(order.id);
  if (await tx.stockAdjustment.findFirst({ where: { reason } })) return false;

  const consumption = new Map<string, Prisma.Decimal>();
  for (const item of order.items) {
    for (const recipe of item.menuItem?.recipes ?? []) {
      for (const recipeItem of recipe.items) {
        const quantity = D(recipeItem.quantity).times(D(item.quantity));
        const previous = consumption.get(recipeItem.ingredientId) ?? D(0);
        consumption.set(recipeItem.ingredientId, previous.plus(quantity));
      }
    }
  }

  for (const [ingredientId, quantity] of consumption) {
    await tx.inventory.upsert({
      where: { branchId_ingredientId: { branchId: order.branchId, ingredientId } },
      update: { quantity: { increment: str(quantity) } },
      create: { branchId: order.branchId, ingredientId, quantity: str(quantity) },
    });
    await tx.stockAdjustment.create({
      data: {
        branchId: order.branchId,
        ingredientId,
        type: "REVERSAL",
        quantity: str(quantity),
        reason,
        userId: userId ?? null,
      },
    });
  }

  return consumption.size > 0;
}
