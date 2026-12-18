export const FREE_SHIPPING_THRESHOLD = 0;
export const STANDARD_SHIPPING_FEE = 0;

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
  const shipping = 0;
  const total = roundedSubtotal;
  const freeShippingRemaining = 0;

  return {
    subtotal: roundedSubtotal,
    shipping,
    total,
    totalCount,
    freeShippingRemaining,
  };
}
