export const FREE_SHIPPING_THRESHOLD = 1999;
export const STANDARD_SHIPPING_FEE = 120;

export function toPriceNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

export function toQuantityNumber(value, min = 0) {
  const qty = Math.floor(Number(value));
  if (!Number.isFinite(qty)) return min;
  return Math.max(min, qty);
}

export function formatInr(amount) {
  return `₹${toPriceNumber(amount).toLocaleString('en-IN')}`;
}

/**
 * Computes consistent subtotal, shipping, total, and item count for any cart/order item list.
 */
export function calculateCartTotals(items = []) {
  const safeItems = Array.isArray(items) ? items : [];
  let subtotal = 0;
  let totalCount = 0;

  for (const item of safeItems) {
    const unitPrice = toPriceNumber(item?.price);
    const qty = toQuantityNumber(item?.qty ?? item?.quantity, 0);
    subtotal += unitPrice * qty;
    totalCount += qty;
  }

  const roundedSubtotal = Math.round(subtotal * 100) / 100;
  const shipping =
    safeItems.length === 0 || totalCount === 0 || roundedSubtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_FEE;
  const total = Math.round((roundedSubtotal + shipping) * 100) / 100;
  const freeShippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - roundedSubtotal);

  return {
    subtotal: roundedSubtotal,
    shipping,
    total,
    totalCount,
    freeShippingRemaining,
  };
}
