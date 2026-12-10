import { resolveMediaUrl } from '../services/apiClient';

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatInvoiceDate(dateVal) {
  if (!dateVal) return new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const dt = new Date(dateVal);
  if (Number.isNaN(dt.getTime())) return String(dateVal);
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatPaymentMethodLabel(method) {
  const m = String(method || 'cod').trim().toLowerCase();
  if (m === 'cod' || m === 'cash_on_delivery') return 'Cash On Delivery';
  if (m === 'upi') return 'UPI';
  if (m === 'card' || m === 'cards') return 'Credit / Debit Card';
  if (m === 'netbanking') return 'Net Banking';
  return String(method || 'Cash On Delivery').toUpperCase();
}

export function buildInvoiceDataFromOrder(orderLike, currentUser = null) {
  const orderNumber = orderLike?.orderId || orderLike?.orderNumber || orderLike?.id || 'WN-ORDER';
  const rawItems = Array.isArray(orderLike?.allItems) && orderLike.allItems.length > 0
    ? orderLike.allItems
    : Array.isArray(orderLike?.items) && orderLike.items.length > 0
    ? orderLike.items
    : [
        {
          id: orderLike?.productId || '1',
          title: orderLike?.title || `Order ${orderNumber}`,
          qty: orderLike?.qty || 1,
          price: orderLike?.unitPrice ?? orderLike?.displayPrice ?? orderLike?.orderTotal ?? 0,
          mrpPrice: orderLike?.mrpUnitPrice ?? orderLike?.unitPrice ?? orderLike?.displayPrice ?? 0,
          color: orderLike?.color || '',
          fabric: orderLike?.fabric || '',
          image: orderLike?.image || '',
        },
      ];

  const items = rawItems.map((it, idx) => {
    const qty = Math.max(1, Number(it?.qty ?? it?.quantity ?? 1));
    const unitPrice = Number(it?.price ?? it?.unit_price ?? 0);
    const mrpPrice = Number(it?.mrpPrice ?? it?.mrp_price ?? unitPrice);
    const variant = [it?.color, it?.fabric].filter(Boolean).join(', ');
    const rawImage =
      it?.image ||
      it?.image_url ||
      it?.product?.images?.[0]?.image_url ||
      (idx === 0 ? orderLike?.image : '') ||
      '';
    return {
      srNo: idx + 1,
      sku: it?.sku || `WN-${it?.id || it?.product_id || idx + 1}`,
      title: it?.title || it?.product?.product_name || `Product #${idx + 1}`,
      variant,
      image: resolveMediaUrl(rawImage),
      qty,
      unitPrice,
      mrpPrice: mrpPrice > unitPrice ? mrpPrice : unitPrice,
      lineTotal: Number(it?.line_total ?? unitPrice * qty),
    };
  });

  const computedSubtotal = items.reduce((s, it) => s + it.lineTotal, 0);
  const subtotal = Number(orderLike?.subtotal ?? orderLike?.totals?.subtotal ?? (computedSubtotal || orderLike?.orderTotal || orderLike?.total || 0));
  const shipping = Number(orderLike?.shipping ?? orderLike?.totals?.shipping_charge ?? 0);
  const discount = Number(orderLike?.discount ?? orderLike?.totals?.discount_amount ?? 0);
  const totalAmount = Number(
    orderLike?.orderTotal ??
      orderLike?.total ??
      orderLike?.totals?.total_amount ??
      Math.max(0, subtotal + shipping - discount)
  );
  const listingPrice = items.reduce((s, it) => s + it.mrpPrice * it.qty, 0);

  return {
    invoiceNumber: orderLike?.invoice_number || `INV-${orderNumber}`,
    invoiceDate: orderLike?.invoice_date || orderLike?.updatedAt || orderLike?.createdAt || new Date().toISOString(),
    orderNumber,
    orderDate: orderLike?.order_date || orderLike?.createdAt || new Date().toISOString(),
    paymentMethod: formatPaymentMethodLabel(orderLike?.paymentMethod || orderLike?.payment_method),
    paymentStatus: String(orderLike?.paymentStatus || orderLike?.payment_status || 'paid').toUpperCase(),
    razorpayPaymentId: orderLike?.razorpay_payment_id || orderLike?.razorpayPaymentId || '',
    razorpayOrderId: orderLike?.razorpay_order_id || orderLike?.razorpayOrderId || '',
    seller: {
      name: orderLike?.seller?.name || orderLike?.brandName || 'The WeaveNest Atelier',
      address: orderLike?.seller?.address || 'Varanasi Handloom Cluster, Uttar Pradesh, India',
      email: orderLike?.seller?.support_email || 'care@theweavenest.in',
    },
    customer: {
      name: orderLike?.customer?.name || currentUser?.name || 'Valued Customer',
      email: orderLike?.customer?.email || currentUser?.email || '',
      phone: orderLike?.customer?.phone || currentUser?.phone || '',
      shippingAddress:
        orderLike?.customer?.shipping_address ||
        orderLike?.shippingAddress ||
        'Saved delivery address',
    },
    items,
    totals: {
      listingPrice: listingPrice > subtotal ? listingPrice : subtotal,
      subtotal,
      shipping,
      discount,
      totalAmount,
    },
  };
}

export function generateInvoiceHtml(invoice) {
  const fmtInr = (n) =>
    `&#8377;${Number(n || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const rowsHtml = (invoice.items || [])
    .map(
      (it) => `<tr>
        <td>${it.srNo}</td>
        <td>
          <div style="display:flex;align-items:center;gap:10px;">
            ${
              it.image
                ? `<img src="${escapeHtml(it.image)}" alt="${escapeHtml(it.title)}" style="width:46px;height:52px;object-fit:cover;border-radius:4px;border:1px solid #e2d6c4;flex-shrink:0;" onerror="this.style.display='none'" />`
                : ''
            }
            <div>
              <strong>${escapeHtml(it.title)}</strong>
              ${it.variant ? `<div style="color:#6e5344;font-size:12px;">${escapeHtml(it.variant)}</div>` : ''}
              <div style="color:#8b7060;font-size:11px;">SKU: ${escapeHtml(it.sku)}</div>
            </div>
          </div>
        </td>
        <td style="text-align:center;">${it.qty}</td>
        <td style="text-align:right;">${fmtInr(it.unitPrice)}</td>
        <td style="text-align:right;">${fmtInr(it.lineTotal)}</td>
      </tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Invoice ${escapeHtml(invoice.invoiceNumber)}</title>
<style>
  body { font-family: Georgia, 'Times New Roman', serif; color: #2b1810; background: #faf6ef; margin: 0; padding: 28px; }
  .inv-box { max-width: 780px; margin: auto; background: #fff; border: 1px solid #e2d6c4; padding: 32px; }
  .inv-head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #3a1c10; padding-bottom: 16px; margin-bottom: 20px; }
  .inv-brand h1 { margin: 0; font-size: 24px; letter-spacing: 1px; color: #3a1c10; }
  .inv-brand p { margin: 4px 0 0; font-size: 12px; color: #6e5344; font-family: sans-serif; }
  .inv-meta { text-align: right; font-family: sans-serif; font-size: 13px; line-height: 1.6; }
  .inv-parties { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 22px; font-family: sans-serif; font-size: 13px; }
  .inv-parties h3 { margin: 0 0 6px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #7a5c4b; }
  table { width: 100%; border-collapse: collapse; font-family: sans-serif; font-size: 13px; margin-bottom: 20px; }
  th { background: #f4ece0; color: #3a1c10; text-align: left; padding: 10px 12px; border: 1px solid #e2d6c4; }
  td { padding: 10px 12px; border: 1px solid #e2d6c4; vertical-align: top; }
  .inv-totals { width: 300px; margin-left: auto; font-family: sans-serif; font-size: 13px; }
  .inv-totals-row { display: flex; justify-content: space-between; padding: 5px 0; }
  .inv-totals-grand { border-top: 2px solid #3a1c10; margin-top: 6px; padding-top: 8px; font-weight: 700; font-size: 15px; }
  .inv-foot { margin-top: 28px; padding-top: 12px; border-top: 1px solid #e2d6c4; font-family: sans-serif; font-size: 11px; color: #6e5344; text-align: center; }
</style>
</head>
<body>
  <div class="inv-box">
    <div class="inv-head">
      <div class="inv-brand">
        <h1>THE WEAVENEST</h1>
        <p>Tax Invoice / Retail Invoice &bull; ${escapeHtml(invoice.seller.address)}</p>
      </div>
      <div class="inv-meta">
        <div><strong>Invoice No:</strong> ${escapeHtml(invoice.invoiceNumber)}</div>
        <div><strong>Invoice Date:</strong> ${escapeHtml(formatInvoiceDate(invoice.invoiceDate))}</div>
        <div><strong>Order No:</strong> ${escapeHtml(invoice.orderNumber)}</div>
        <div><strong>Order Date:</strong> ${escapeHtml(formatInvoiceDate(invoice.orderDate))}</div>
      </div>
    </div>
    <div class="inv-parties">
      <div>
        <h3>Sold By</h3>
        <strong>${escapeHtml(invoice.seller.name)}</strong><br />
        ${escapeHtml(invoice.seller.address)}<br />
        ${escapeHtml(invoice.seller.email)}
      </div>
      <div style="max-width: 340px;">
        <h3>Billed &amp; Shipped To</h3>
        <strong>${escapeHtml(invoice.customer.name)}</strong><br />
        ${escapeHtml(invoice.customer.shippingAddress)}<br />
        ${invoice.customer.phone ? `Phone: ${escapeHtml(invoice.customer.phone)}<br />` : ''}
        ${invoice.customer.email ? `Email: ${escapeHtml(invoice.customer.email)}` : ''}
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th style="width:40px;">#</th>
          <th>Product Description</th>
          <th style="width:60px;text-align:center;">Qty</th>
          <th style="width:110px;text-align:right;">Unit Price</th>
          <th style="width:120px;text-align:right;">Total</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="inv-totals">
      <div class="inv-totals-row"><span>Selling Subtotal</span><span>${fmtInr(invoice.totals.subtotal)}</span></div>
      <div class="inv-totals-row"><span>Shipping &amp; Handling</span><span>${invoice.totals.shipping === 0 ? 'FREE' : fmtInr(invoice.totals.shipping)}</span></div>
      ${invoice.totals.discount > 0 ? `<div class="inv-totals-row" style="color:#1f7a3e;"><span>Discount</span><span>-${fmtInr(invoice.totals.discount)}</span></div>` : ''}
      <div class="inv-totals-row inv-totals-grand"><span>Grand Total</span><span>${fmtInr(invoice.totals.totalAmount)}</span></div>
      <div class="inv-totals-row" style="color:#6e5344;font-size:12px;"><span>Payment</span><span>${escapeHtml(invoice.paymentMethod)} (${escapeHtml(invoice.paymentStatus)})</span></div>
      ${invoice.razorpayPaymentId ? `<div class="inv-totals-row" style="color:#6e5344;font-size:11px;"><span>Transaction ID</span><span>${escapeHtml(invoice.razorpayPaymentId)}</span></div>` : ''}
    </div>
    <div class="inv-foot">This is a computer-generated invoice for your delivered WeaveNest order.</div>
  </div>
</body>
</html>`;
}

export function downloadInvoiceHtmlFile(invoice) {
  const html = generateInvoiceHtml(invoice);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `WeaveNest-Invoice-${invoice.orderNumber}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
