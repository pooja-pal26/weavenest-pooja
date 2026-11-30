import React, { useEffect, useState } from 'react';
import { storeService } from '../../services/storeService';
import AdminDataTable from './AdminDataTable';
import { TrashIcon } from '../Icons';

const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded'];

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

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

  const columns = [
    { key: 'order_id', label: 'ID', sortable: true },
    {
      key: 'order_number',
      label: 'Order',
      sortable: true,
      render: (row) => (
        <div>
          <strong>{row.order_number}</strong>
          <div className="admin-cell-sub">{row.payment_method || 'COD'}</div>
        </div>
      ),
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
    customer_search: `${o.user?.full_name || ''} ${o.user?.email || ''} ${o.shipping_address || ''}`,
  }));

  return (
    <div className="admin-module-wrap">
      {error && (
        <p className="auth-error-msg admin-error-box" role="alert">
          {error}
        </p>
      )}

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
