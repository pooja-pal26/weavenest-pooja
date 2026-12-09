import React, { useEffect, useState } from 'react';
import { getProductRoute, storeService } from '../services/storeService';
import InvoiceModal from './InvoiceModal';
import { buildInvoiceDataFromOrder } from '../utils/invoiceGenerator';
import {
  ChevronRightIcon,
  PackageIcon,
  SearchIcon,
  TruckIcon,
  LocationPinIcon,
  ShieldCheckIcon,
} from './Icons';

const TRACKING_STAGES = [
  { key: 'pending', label: 'Order Placed' },
  { key: 'processing', label: 'Packed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

function getStageIndex(status) {
  const s = String(status || '').trim().toLowerCase();
  if (s.includes('cancel')) return -1;
  if (s.includes('deliver')) return 3;
  if (s.includes('ship')) return 2;
  if (s.includes('process')) return 1;
  return 0;
}

function formatDateTime(val) {
  if (!val) return '';
  const dt = new Date(val);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatShortDate(val) {
  if (!val) return '';
  const dt = new Date(val);
  if (Number.isNaN(dt.getTime())) return String(val);
  return dt.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function OrderTrackingPage({
  initialOrderNumber = '',
  currentUser = null,
  orders = [],
  onNavigate,
}) {
  const [searchInput, setSearchInput] = useState(initialOrderNumber || '');
  const [activeOrderNumber, setActiveOrderNumber] = useState(initialOrderNumber || '');
  const [trackingData, setTrackingData] = useState(null);
  const [loading, setLoading] = useState(Boolean(initialOrderNumber));
  const [error, setError] = useState('');
  const [activeInvoice, setActiveInvoice] = useState(null);

  useEffect(() => {
    setSearchInput(initialOrderNumber || '');
    setActiveOrderNumber(initialOrderNumber || '');
  }, [initialOrderNumber]);

  const loadTracking = async (orderNumber) => {
    const clean = String(orderNumber || '').trim();
    if (!clean) {
      setTrackingData(null);
      setError('');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const live = await storeService.trackOrder(clean);
      setTrackingData(live);
    } catch (err) {
      const localMatch = (orders || []).find(
        (o) => String(o.id || '').toLowerCase() === clean.toLowerCase()
      );
      if (localMatch) {
        setTrackingData({
          orderNumber: localMatch.id,
          status: localMatch.status || 'pending',
          paymentStatus: localMatch.paymentStatus || 'pending',
          paymentMethod: localMatch.paymentMethod || 'COD',
          total: localMatch.total || 0,
          shippingAddress: localMatch.shippingAddress || '',
          courierPartner: 'WeaveNest Express',
          trackingNumber: '',
          currentLocation: 'WeaveNest Loom Studio',
          estimatedDelivery: '',
          createdAt: localMatch.createdAt,
          updatedAt: localMatch.updatedAt || localMatch.createdAt,
          items: localMatch.items || [],
          trackingHistory: [
            {
              status: localMatch.status || 'pending',
              title: 'Order Placed',
              location: 'WeaveNest Studio',
              note: 'Your handcrafted weave order has been received.',
              timestamp: localMatch.createdAt,
            },
          ],
        });
      } else {
        setTrackingData(null);
        setError(err?.message || `No order found with ID "${clean}".`);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTracking(activeOrderNumber);
  }, [activeOrderNumber]);

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    const clean = searchInput.trim();
    if (!clean) {
      setError('Please enter an Order Number (e.g., WN-20261205-1623).');
      return;
    }
    if (clean !== activeOrderNumber) {
      onNavigate(`/track-order/${encodeURIComponent(clean)}`);
    } else {
      loadTracking(clean);
    }
  };

  const stageIdx = getStageIndex(trackingData?.status);
  const isCancelled = stageIdx === -1;
  const historyList = Array.isArray(trackingData?.trackingHistory)
    ? [...trackingData.trackingHistory].reverse()
    : [];

  return (
    <div className="page-view account-page-shell">
      <div className="container track-page-wrap">
        <nav className="orders-breadcrumb" aria-label="Breadcrumb">
          <button type="button" onClick={() => onNavigate('/')}>
            Home
          </button>
          <ChevronRightIcon size={13} />
          {currentUser && (
            <>
              <button type="button" onClick={() => onNavigate('/account/orders')}>
                My Orders
              </button>
              <ChevronRightIcon size={13} />
            </>
          )}
          <span>Track Order</span>
        </nav>

        <div className="track-lookup-card">
          <div className="track-lookup-head">
            <div>
              <span className="hero-eyebrow">LIVE SHIPMENT STATUS</span>
              <h1 className="page-heading-serif">Track Your Order</h1>
            </div>
            {currentUser && (
              <button
                type="button"
                className="btn-outline-espresso"
                onClick={() => onNavigate('/account/orders')}
              >
                Back to My Orders
              </button>
            )}
          </div>

          <form className="orders-search-bar track-search-form" onSubmit={handleTrackSubmit}>
            <input
              type="text"
              className="orders-search-input"
              placeholder="Enter Order Number (e.g. WN-20261205-1623)"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <button type="submit" className="orders-search-btn" disabled={loading}>
              <SearchIcon size={16} />
              <span>{loading ? 'Tracking...' : 'Track Order'}</span>
            </button>
          </form>

          {!activeOrderNumber && orders.length > 0 && (
            <div className="track-recent-pills">
              <span>Your recent orders:</span>
              {orders.slice(0, 4).map((ord) => (
                <button
                  key={ord.id}
                  type="button"
                  className="collection-chip"
                  onClick={() => onNavigate(`/track-order/${encodeURIComponent(ord.id)}`)}
                >
                  {ord.id}
                </button>
              ))}
            </div>
          )}
        </div>

        {error && (
          <div className="track-error-card" role="alert">
            <p>{error}</p>
          </div>
        )}

        {loading && activeOrderNumber && (
          <div className="track-loading-card">
            <p>Fetching live shipment updates for {activeOrderNumber}...</p>
          </div>
        )}

        {!loading && trackingData && (
          <div className="track-result-stack">
            <section className="track-status-card">
              <div className="track-order-top">
                <div>
                  <span className="track-order-kicker">ORDER ID</span>
                  <h2>{trackingData.orderNumber}</h2>
                  <p className="track-order-date">
                    Ordered on {formatDateTime(trackingData.createdAt) || 'Recently'}
                  </p>
                </div>

                <div className="track-order-top-right">
                  <span
                    className={`track-status-badge ${
                      isCancelled
                        ? 'is-cancelled'
                        : stageIdx === 3
                        ? 'is-delivered'
                        : 'is-transit'
                    }`}
                  >
                    {String(trackingData.status || 'Pending').toUpperCase()}
                  </span>
                  <button
                    type="button"
                    className="btn-link-underline"
                    onClick={() => loadTracking(trackingData.orderNumber)}
                  >
                    Refresh Status
                  </button>
                  {stageIdx === 3 && (
                    <button
                      type="button"
                      className="order-detail-invoice-btn"
                      onClick={() =>
                        setActiveInvoice(buildInvoiceDataFromOrder(trackingData, currentUser))
                      }
                    >
                      Download Invoice
                    </button>
                  )}
                </div>
              </div>

              <div className="track-meta-strip">
                <div className="track-meta-cell">
                  <TruckIcon size={18} />
                  <div>
                    <small>Courier Partner</small>
                    <strong>{trackingData.courierPartner || 'WeaveNest Express'}</strong>
                    {trackingData.trackingNumber && (
                      <span>AWB: {trackingData.trackingNumber}</span>
                    )}
                  </div>
                </div>
                <div className="track-meta-cell">
                  <LocationPinIcon size={18} />
                  <div>
                    <small>Current Location</small>
                    <strong>
                      {trackingData.currentLocation ||
                        (isCancelled
                          ? 'Order Cancelled'
                          : stageIdx === 3
                          ? 'Delivered to Recipient'
                          : 'WeaveNest Fulfillment Hub')}
                    </strong>
                  </div>
                </div>
                <div className="track-meta-cell">
                  <ShieldCheckIcon size={18} />
                  <div>
                    <small>{stageIdx === 3 ? 'Delivered On' : 'Estimated Delivery'}</small>
                    <strong>
                      {isCancelled
                        ? 'Cancelled'
                        : stageIdx === 3
                        ? formatShortDate(trackingData.updatedAt)
                        : trackingData.estimatedDelivery
                        ? formatShortDate(trackingData.estimatedDelivery)
                        : '3–5 Business Days'}
                    </strong>
                  </div>
                </div>
              </div>

              {isCancelled ? (
                <div className="track-cancelled-banner">
                  <strong>This order was cancelled.</strong>
                  <span>
                    Last updated on {formatDateTime(trackingData.updatedAt) || 'recently'}.
                  </span>
                </div>
              ) : (
                <div className="track-stepper" aria-label="Order progress">
                  {TRACKING_STAGES.map((stage, idx) => {
                    const isCompleted = idx <= stageIdx;
                    const isCurrent = idx === stageIdx;
                    return (
                      <div
                        key={stage.key}
                        className={`track-step ${isCompleted ? 'is-completed' : ''} ${
                          isCurrent ? 'is-current' : ''
                        }`}
                      >
                        <div className="track-step-node">
                          <span>{isCompleted ? '✓' : idx + 1}</span>
                        </div>
                        <div className="track-step-label">{stage.label}</div>
                        {idx < TRACKING_STAGES.length - 1 && (
                          <div
                            className={`track-step-line ${idx < stageIdx ? 'is-filled' : ''}`}
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <div className="track-bottom-grid">
              <section className="track-history-card">
                <h3>Shipment Updates</h3>
                {historyList.length === 0 ? (
                  <p className="account-muted-note">Order confirmed and awaiting dispatch.</p>
                ) : (
                  <ol className="track-history-list">
                    {historyList.map((evt, idx) => (
                      <li
                        key={`${evt.status}-${evt.timestamp || idx}`}
                        className={`track-history-item ${idx === 0 ? 'is-latest' : ''}`}
                      >
                        <span className="track-history-dot" aria-hidden="true" />
                        <div className="track-history-body">
                          <div className="track-history-top">
                            <strong>{evt.title || evt.status}</strong>
                            <span>{formatDateTime(evt.timestamp)}</span>
                          </div>
                          {evt.location && (
                            <small className="track-history-loc">{evt.location}</small>
                          )}
                          {evt.note && <p>{evt.note}</p>}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </section>

              <aside className="track-summary-card">
                <h3>Order Items &amp; Delivery</h3>
                {Array.isArray(trackingData.items) && trackingData.items.length > 0 && (
                  <div className="track-items-list">
                    {trackingData.items.map((item, idx) => (
                      <div key={`${item.id || idx}`} className="track-item-row">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.title}
                            className="track-item-thumb"
                            onClick={() => item.id && onNavigate(getProductRoute(item))}
                          />
                        ) : (
                          <div className="track-item-thumb-fallback" aria-hidden="true">
                            <PackageIcon size={18} />
                          </div>
                        )}
                        <div className="track-item-info">
                          <strong>{item.title}</strong>
                          <span>
                            Qty: {item.qty || 1} &bull; &#8377;
                            {Number(item.price || 0).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {trackingData.shippingAddress && (
                  <div className="track-address-box">
                    <strong>Delivery Address</strong>
                    <p>{trackingData.shippingAddress}</p>
                  </div>
                )}

                <div className="track-total-row">
                  <span>
                    Total ({String(trackingData.paymentMethod || 'COD').toUpperCase()})
                  </span>
                  <strong>&#8377;{Number(trackingData.total || 0).toLocaleString('en-IN')}</strong>
                </div>
              </aside>
            </div>
          </div>
        )}
      </div>
      <InvoiceModal invoice={activeInvoice} onClose={() => setActiveInvoice(null)} />
    </div>
  );
}
