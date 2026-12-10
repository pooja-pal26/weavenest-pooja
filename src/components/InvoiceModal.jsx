import React from 'react';
import { CloseIcon } from './Icons';
import { downloadInvoiceHtmlFile, formatInvoiceDate } from '../utils/invoiceGenerator';

export default function InvoiceModal({ invoice, onClose }) {
  if (!invoice) return null;

  const fmtInr = (val) =>
    `₹${Number(val || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  return (
    <div className="invoice-modal-backdrop" role="dialog" aria-modal="true" aria-label="Order Invoice">
      <div className="invoice-modal-dialog">
        <div className="invoice-modal-toolbar">
          <div className="invoice-modal-toolbar-title">
            <strong>Tax Invoice</strong>
            <span>{invoice.invoiceNumber}</span>
          </div>
          <div className="invoice-modal-toolbar-actions">
            <button
              type="button"
              className="btn-primary-espresso"
              onClick={() => window.print()}
            >
              Print / Save as PDF
            </button>
            <button
              type="button"
              className="btn-outline-espresso"
              onClick={() => downloadInvoiceHtmlFile(invoice)}
            >
              Download Invoice
            </button>
            <button
              type="button"
              className="invoice-modal-close-btn"
              aria-label="Close invoice"
              onClick={onClose}
            >
              <CloseIcon size={18} />
            </button>
          </div>
        </div>

        <div className="invoice-sheet" id="weavenest-printable-invoice">
          <div className="invoice-sheet-head">
            <div>
              <h2>THE WEAVENEST</h2>
              <p>Tax Invoice / Retail Invoice &bull; {invoice.seller.address}</p>
            </div>
            <div className="invoice-sheet-meta">
              <div>
                <strong>Invoice No:</strong> {invoice.invoiceNumber}
              </div>
              <div>
                <strong>Invoice Date:</strong> {formatInvoiceDate(invoice.invoiceDate)}
              </div>
              <div>
                <strong>Order No:</strong> {invoice.orderNumber}
              </div>
              <div>
                <strong>Order Date:</strong> {formatInvoiceDate(invoice.orderDate)}
              </div>
            </div>
          </div>

          <div className="invoice-sheet-parties">
            <div>
              <h3>Sold By</h3>
              <strong>{invoice.seller.name}</strong>
              <p>{invoice.seller.address}</p>
              <p>{invoice.seller.email}</p>
            </div>
            <div>
              <h3>Billed &amp; Shipped To</h3>
              <strong>{invoice.customer.name}</strong>
              <p>{invoice.customer.shippingAddress}</p>
              {invoice.customer.phone && <p>Phone: {invoice.customer.phone}</p>}
              {invoice.customer.email && <p>Email: {invoice.customer.email}</p>}
            </div>
          </div>

          <div className="invoice-table-wrap">
            <table className="invoice-sheet-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Product Description</th>
                  <th className="is-center">Qty</th>
                  <th className="is-right">Unit Price</th>
                  <th className="is-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {(invoice.items || []).map((item) => (
                  <tr key={`${item.sku}-${item.srNo}`}>
                    <td>{item.srNo}</td>
                    <td>
                      <div className="invoice-item-cell">
                        {item.image && (
                          <img
                            src={item.image}
                            alt={item.title}
                            className="invoice-item-thumb"
                          />
                        )}
                        <div className="invoice-item-meta">
                          <strong>{item.title}</strong>
                          {item.variant && <div className="invoice-item-sub">{item.variant}</div>}
                          <div className="invoice-item-sku">SKU: {item.sku}</div>
                        </div>
                      </div>
                    </td>
                    <td className="is-center">{item.qty}</td>
                    <td className="is-right">{fmtInr(item.unitPrice)}</td>
                    <td className="is-right">{fmtInr(item.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="invoice-sheet-totals">
            {invoice.totals.listingPrice > invoice.totals.subtotal && (
              <div className="invoice-totals-row">
                <span>Listing Price (MRP)</span>
                <span className="is-strike">{fmtInr(invoice.totals.listingPrice)}</span>
              </div>
            )}
            <div className="invoice-totals-row">
              <span>Selling Subtotal</span>
              <span>{fmtInr(invoice.totals.subtotal)}</span>
            </div>
            <div className="invoice-totals-row">
              <span>Shipping &amp; Handling</span>
              <span>{invoice.totals.shipping === 0 ? 'FREE' : fmtInr(invoice.totals.shipping)}</span>
            </div>
            {invoice.totals.discount > 0 && (
              <div className="invoice-totals-row is-discount">
                <span>Discount</span>
                <span>-{fmtInr(invoice.totals.discount)}</span>
              </div>
            )}
            <div className="invoice-totals-row is-grand">
              <span>Grand Total</span>
              <span>{fmtInr(invoice.totals.totalAmount)}</span>
            </div>
            <div className="invoice-totals-row is-payment">
              <span>Payment Method</span>
              <span>
                {invoice.paymentMethod} ({invoice.paymentStatus})
              </span>
            </div>
            {invoice.razorpayPaymentId && (
              <div className="invoice-totals-row is-payment">
                <span>Transaction ID</span>
                <span>{invoice.razorpayPaymentId}</span>
              </div>
            )}
          </div>

          <p className="invoice-sheet-footer">
            This is a computer-generated invoice for your delivered WeaveNest order.
          </p>
        </div>
      </div>
    </div>
  );
}
