import React, { useEffect, useState } from 'react';
import { storeService } from '../../services/storeService';
import AdminDataTable from './AdminDataTable';
import AdminModal from './AdminModal';
import { EditIcon, TrashIcon } from '../Icons';

const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded'];

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [trackingOrder, setTrackingOrder] = useState(null);
  const [trackingForm, setTrackingForm] = useState({
    order_status: 'pending',
    courier_partner: '',
    tracking_number: '',
    current_location: '',
    estimated_delivery: '',
    note: '',
  });
  const [savingTracking, setSavingTracking] = useState(false);

  const loadOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await storeService.fetchAdminOrders({ limit: 100 });
      setOrders(list);
    } catch (err) {
      setError(err?.message || 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleOrderStatusChange = async (row, nextStatus) => {
    setBusyId(row.order_id);
    setError('');
    try {
      await storeService.updateOrderStatus(row.order_id, nextStatus);
      await loadOrders();
    } catch (err) {
      setError(err?.message || 'Could not update order status.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePaymentStatusChange = async (row, nextStatus) => {
    setBusyId(row.order_id);
    setError('');
    try {
      await storeService.updateOrderPaymentStatus(row.order_id, nextStatus);
      await loadOrders();
    } catch (err) {
      setError(err?.message || 'Could not update payment status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete order "${row.order_number}"?`)) return;
    setError('');
    try {
      await storeService.deleteOrder(row.order_id);
      await loadOrders();
    } catch (err) {
      setError(err?.message || 'Could not delete order.');
    }
  };

  const handleOpenTracking = (row) => {
    setTrackingOrder(row);
    setTrackingForm({
      order_status: row.order_status || 'pending',
      courier_partner: row.courier_partner || 'WeaveNest Express',
      tracking_number: row.tracking_number || '',
      current_location: row.current_location || '',
      estimated_delivery: row.estimated_delivery
        ? String(row.estimated_delivery).slice(0, 10)
        : '',
      note: '',
    });
    setError('');
  };

  const handleSaveTracking = async (e) => {
    e.preventDefault();
    if (!trackingOrder) return;
    setSavingTracking(true);
    setError('');
    try {
      await storeService.updateOrderTracking(trackingOrder.order_id, trackingForm);
      setTrackingOrder(null);
      await loadOrders();
    } catch (err) {
      setError(err?.message || 'Could not update tracking details.');
    } finally {
      setSavingTracking(false);
    }
  };

  const columns = [
    { key: 'order_id', label: 'ID', sortable: true },
    {
      key: 'order_number',
      label: 'Order',
      sortable: true,
      render: (row) => {
        const payMeta = row.payment_details || row.payments?.[0] || null;
        const payChannel = payMeta?.gateway_method
          ? String(payMeta.gateway_method).toUpperCase()
          : '';
        return (
          <div>
            <strong>{row.order_number}</strong>
            <div className="admin-cell-sub">
              {row.payment_method || 'COD'}
              {payChannel ? ` (${payChannel})` : ''}
            </div>
            {row.razorpay_payment_id && (
              <div className="admin-cell-sub" title={`Razorpay Order: ${row.razorpay_order_id || ''}`}>
                Pay ID: {row.razorpay_payment_id}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'customer',
      label: 'Customer',
      sortable: false,
      render: (row) => (
        <div>
          <strong>{row.user?.full_name || `User #${row.user_id}`}</strong>
          <div className="admin-cell-sub">{row.user?.email || row.shipping_address}</div>
        </div>
      ),
    },
    {
      key: 'items',
      label: 'Items',
      sortable: false,
      render: (row) => {
        const list = Array.isArray(row.items) ? row.items : [];
        if (list.length === 0) return '—';
        return (
          <div className="admin-cell-sub">
            {list.map((it) => `${it.product?.product_name || `#${it.product_id}`} (${it.quantity})`).join(', ')}
          </div>
        );
      },
    },
    {
      key: 'total_amount',
      label: 'Total',
      sortable: true,
      render: (row) => (
        <strong>&#8377;{Number(row.total_amount || 0).toLocaleString('en-IN')}</strong>
      ),
    },
    {
      key: 'order_status',
      label: 'Order Status',
      sortable: true,
      render: (row) => (
        <select
          className="admin-inline-select"
          value={row.order_status || 'pending'}
          disabled={busyId === row.order_id}
          aria-label={`Order status for ${row.order_number}`}
          onChange={(e) => handleOrderStatusChange(row, e.target.value)}
        >
          {ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'payment_status',
      label: 'Payment',
      sortable: true,
      render: (row) => (
        <select
          className="admin-inline-select"
          value={row.payment_status || 'pending'}
          disabled={busyId === row.order_id}
          aria-label={`Payment status for ${row.order_number}`}
          onChange={(e) => handlePaymentStatusChange(row, e.target.value)}
        >
          {PAYMENT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'tracking',
      label: 'Tracking',
      sortable: false,
      render: (row) => (
        <button
          type="button"
          className="admin-row-action-btn"
          aria-label={`Update tracking for ${row.order_number}`}
          title="Update shipment tracking"
          onClick={() => handleOpenTracking(row)}
        >
          <EditIcon size={15} />
        </button>
      ),
    },
    {
      key: 'delete',
      label: 'Delete',
      sortable: false,
      render: (row) => (
        <button
          type="button"
          className="admin-row-delete-btn"
          aria-label={`Delete ${row.order_number}`}
          onClick={() => handleDelete(row)}
        >
          <TrashIcon size={16} />
        </button>
      ),
    },
  ];

  const tableRows = orders.map((o) => ({
    ...o,
    id: o.order_id,
    customer_search: `${o.user?.full_name || ''} ${o.user?.email || ''} ${o.shipping_address || ''} ${o.razorpay_payment_id || ''} ${o.razorpay_order_id || ''}`,
  }));

  return (
    <div className="admin-module-wrap">
      {error && (
        <p className="auth-error-msg admin-error-box" role="alert">
          {error}
        </p>
      )}

      <AdminModal
        open={Boolean(trackingOrder)}
        title={
          trackingOrder
            ? `Update Shipment Tracking • ${trackingOrder.order_number}`
            : 'Update Shipment Tracking'
        }
        onClose={() => setTrackingOrder(null)}
      >
        {trackingOrder && (
          <form className="admin-crud-form is-in-modal" onSubmit={handleSaveTracking}>
            <div className="admin-form-grid">
            <div className="auth-field">
              <label htmlFor="trk-status">Order Status</label>
              <select
                id="trk-status"
                className="admin-select-input"
                value={trackingForm.order_status}
                onChange={(e) =>
                  setTrackingForm((p) => ({ ...p, order_status: e.target.value }))
                }
              >
                {ORDER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div className="auth-field">
              <label htmlFor="trk-courier">Courier Partner</label>
              <input
                id="trk-courier"
                type="text"
                placeholder="WeaveNest Express / BlueDart / Delhivery"
                value={trackingForm.courier_partner}
                onChange={(e) =>
                  setTrackingForm((p) => ({ ...p, courier_partner: e.target.value }))
                }
              />
            </div>
            <div className="auth-field">
              <label htmlFor="trk-awb">Tracking / AWB Number</label>
              <input
                id="trk-awb"
                type="text"
                placeholder="WNTRK123456"
                value={trackingForm.tracking_number}
                onChange={(e) =>
                  setTrackingForm((p) => ({ ...p, tracking_number: e.target.value }))
                }
              />
            </div>
            <div className="auth-field">
              <label htmlFor="trk-loc">Current Hub / Location</label>
              <input
                id="trk-loc"
                type="text"
                placeholder="Varanasi Loom Hub / Lucknow Dispatch Center"
                value={trackingForm.current_location}
                onChange={(e) =>
                  setTrackingForm((p) => ({ ...p, current_location: e.target.value }))
                }
              />
            </div>
            <div className="auth-field">
              <label htmlFor="trk-eta">Estimated Delivery Date</label>
              <input
                id="trk-eta"
                type="date"
                value={trackingForm.estimated_delivery}
                onChange={(e) =>
                  setTrackingForm((p) => ({ ...p, estimated_delivery: e.target.value }))
                }
              />
            </div>
            <div className="auth-field">
              <label htmlFor="trk-note">Tracking Update Note</label>
              <input
                id="trk-note"
                type="text"
                placeholder="Dispatched from Varanasi sorting facility"
                value={trackingForm.note}
                onChange={(e) => setTrackingForm((p) => ({ ...p, note: e.target.value }))}
              />
            </div>
          </div>
          <div className="admin-crud-form-foot">
            <span className="admin-cell-sub">
              Customer sees these updates live on /track-order/{trackingOrder.order_number}
            </span>
            <button type="submit" className="btn-primary-espresso" disabled={savingTracking}>
              {savingTracking ? 'Saving...' : 'Save Tracking Update'}
            </button>
          </div>
        </form>
        )}
      </AdminModal>

      {loading ? (
        <p className="admin-loading-note">Loading orders...</p>
      ) : (
        <AdminDataTable
          columns={columns}
          rows={tableRows}
          searchFields={['order_id', 'order_number', 'order_status', 'payment_status', 'customer_search']}
          emptyText="No orders available in table"
        />
      )}
    </div>
  );
}
