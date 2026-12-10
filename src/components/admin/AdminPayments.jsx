import React, { useEffect, useMemo, useState } from 'react';
import { storeService } from '../../services/storeService';
import AdminDataTable from './AdminDataTable';
import AdminModal from './AdminModal';

function formatDateTime(val) {
  if (!val) return '—';
  const dt = new Date(val);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isCashPayment(row) {
  const gw = String(row.gateway || '').toLowerCase();
  const gm = String(row.gateway_method || '').toLowerCase();
  const pm = String(row.payment_method || '').toLowerCase();
  return gw === 'cod' || gm === 'cash' || /cod|cash\s*on\s*delivery/.test(pm);
}

function isPaidStatus(status) {
  return ['captured', 'paid', 'authorized', 'verified_signature'].includes(
    String(status || '').toLowerCase()
  );
}

function getChannelSummary(row) {
  if (isCashPayment(row)) {
    return row.payment_method || 'Cash on Delivery';
  }
  const parts = [];
  if (row.gateway_method) parts.push(String(row.gateway_method).toUpperCase());
  else if (row.payment_method) parts.push(String(row.payment_method));
  if (row.vpa) parts.push(row.vpa);
  if (row.bank) parts.push(row.bank);
  if (row.wallet) parts.push(row.wallet);
  if (row.card_network || row.card_last4) {
    parts.push(`${row.card_network || 'Card'} •••• ${row.card_last4 || ''}`.trim());
  }
  if (row.acquirer_rrn) parts.push(`RRN: ${row.acquirer_rrn}`);
  return parts.length > 0 ? parts.join(' • ') : 'Online';
}

export default function AdminPayments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedPayment, setSelectedPayment] = useState(null);

  const loadPayments = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await storeService.fetchAdminPayments({ limit: 200 });
      setPayments(list);
    } catch (err) {
      setError(err?.message || 'Failed to load payment history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, []);

  const filteredPayments = useMemo(() => {
    if (activeFilter === 'all') return payments;
    if (activeFilter === 'online') return payments.filter((p) => !isCashPayment(p));
    if (activeFilter === 'cash') return payments.filter((p) => isCashPayment(p));
    if (activeFilter === 'paid') return payments.filter((p) => isPaidStatus(p.status));
    if (activeFilter === 'pending') {
      return payments.filter((p) => String(p.status || '').toLowerCase() === 'pending');
    }
    if (activeFilter === 'failed') {
      return payments.filter((p) => String(p.status || '').toLowerCase() === 'failed');
    }
    return payments;
  }, [payments, activeFilter]);

  const summary = useMemo(() => {
    const onlineRows = payments.filter((p) => !isCashPayment(p));
    const cashRows = payments.filter((p) => isCashPayment(p));
    const paidRows = payments.filter((p) => isPaidStatus(p.status));
    const pendingRows = payments.filter(
      (p) => String(p.status || '').toLowerCase() === 'pending'
    );
    const failedRows = payments.filter(
      (p) => String(p.status || '').toLowerCase() === 'failed'
    );
    const totalCollected = paidRows.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    return {
      total: payments.length,
      onlineCount: onlineRows.length,
      cashCount: cashRows.length,
      paidCount: paidRows.length,
      pendingCount: pendingRows.length,
      failedCount: failedRows.length,
      totalCollected,
    };
  }, [payments]);

  const columns = [
    { key: 'payment_id', label: 'ID', sortable: true },
    {
      key: 'order_number',
      label: 'Order',
      sortable: true,
      render: (row) => (
        <div>
          <strong>{row.order?.order_number || '—'}</strong>
          <div className="admin-cell-sub">
            {row.order?.order_status ? `Order: ${row.order.order_status}` : 'Attempt only'}
          </div>
        </div>
      ),
    },
    {
      key: 'customer',
      label: 'Customer',
      sortable: false,
      render: (row) => (
        <div>
          <strong>{row.user?.full_name || (row.user_id ? `User #${row.user_id}` : 'Guest')}</strong>
          <div className="admin-cell-sub">
            {row.payer_email || row.user?.email || row.payer_contact || row.user?.phone || '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'mode_label',
      label: 'Mode',
      sortable: true,
      render: (row) => {
        const cash = isCashPayment(row);
        return (
          <span
            style={{
              display: 'inline-block',
              padding: '3px 9px',
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: 600,
              backgroundColor: cash ? '#f4ece0' : '#eaf2fb',
              color: cash ? '#5e4436' : '#1b4f8a',
            }}
          >
            {cash ? 'Cash (COD)' : 'Online'}
          </span>
        );
      },
    },
    {
      key: 'razorpay_payment_id',
      label: 'Transaction IDs',
      sortable: true,
      render: (row) => {
        if (isCashPayment(row)) {
          return (
            <div>
              <strong>COD-{row.order?.order_number || row.payment_id}</strong>
              <div className="admin-cell-sub">Pay on delivery</div>
            </div>
          );
        }
        return (
          <div>
            <strong>{row.razorpay_payment_id || '—'}</strong>
            <div className="admin-cell-sub">{row.razorpay_order_id || '—'}</div>
          </div>
        );
      },
    },
    {
      key: 'gateway_method',
      label: 'Channel / Ref',
      sortable: false,
      render: (row) => <div className="admin-cell-sub">{getChannelSummary(row)}</div>,
    },
    {
      key: 'amount',
      label: 'Amount',
      sortable: true,
      render: (row) => (
        <strong>&#8377;{Number(row.amount || 0).toLocaleString('en-IN')}</strong>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (row) => {
        const st = String(row.status || 'pending').toLowerCase();
        const isOk = isPaidStatus(st);
        const isFailed = st === 'failed';
        return (
          <span
            style={{
              display: 'inline-block',
              padding: '3px 9px',
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: 600,
              backgroundColor: isOk ? '#e7f6ec' : isFailed ? '#fdecec' : '#fff4db',
              color: isOk ? '#1f7a3e' : isFailed ? '#a82222' : '#8a5a00',
            }}
          >
            {row.status || 'pending'}
          </span>
        );
      },
    },
    {
      key: 'paid_at',
      label: 'Date',
      sortable: true,
      render: (row) => (
        <div className="admin-cell-sub">{formatDateTime(row.paid_at || row.created_at)}</div>
      ),
    },
    {
      key: 'details',
      label: 'Details',
      sortable: false,
      render: (row) => (
        <button
          type="button"
          className="admin-row-action-btn"
          onClick={() => setSelectedPayment(row)}
        >
          View
        </button>
      ),
    },
  ];

  const tableRows = filteredPayments.map((p) => ({
    ...p,
    id: p.payment_id,
    order_number: p.order?.order_number || '',
    mode_label: isCashPayment(p) ? 'Cash (COD)' : 'Online',
    search_blob: [
      p.payment_id,
      p.order?.order_number,
      isCashPayment(p) ? 'cash cod' : 'online razorpay',
      p.razorpay_payment_id,
      p.razorpay_order_id,
      p.acquirer_rrn,
      p.vpa,
      p.bank,
      p.payment_method,
      p.gateway_method,
      p.status,
      p.user?.full_name,
      p.user?.email,
      p.payer_email,
      p.payer_contact,
    ]
      .filter(Boolean)
      .join(' '),
  }));

  return (
    <div className="admin-module-wrap">
      {error && (
        <p className="auth-error-msg admin-error-box" role="alert">
          {error}
        </p>
      )}

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '14px',
          padding: '10px 14px',
          background: '#faf6ef',
          border: '1px solid #e5d8c6',
          borderRadius: '8px',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', fontSize: '13px', color: '#3a1c10' }}>
          <span>
            Total: <strong>{summary.total}</strong>
          </span>
          <span>
            Online: <strong>{summary.onlineCount}</strong>
          </span>
          <span>
            Cash (COD): <strong>{summary.cashCount}</strong>
          </span>
          <span>
            Paid: <strong>{summary.paidCount}</strong>
          </span>
          <span>
            Pending: <strong>{summary.pendingCount}</strong>
          </span>
          <span>
            Failed: <strong>{summary.failedCount}</strong>
          </span>
          <span>
            Total Collected:{' '}
            <strong>&#8377;{summary.totalCollected.toLocaleString('en-IN')}</strong>
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          {[
            { id: 'all', label: 'All' },
            { id: 'online', label: 'Online' },
            { id: 'cash', label: 'Cash (COD)' },
            { id: 'paid', label: 'Paid / Collected' },
            { id: 'pending', label: 'Pending' },
            { id: 'failed', label: 'Failed' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={activeFilter === tab.id ? 'btn-primary-espresso' : 'btn-outline-espresso'}
              style={{ padding: '6px 12px', fontSize: '12px' }}
              onClick={() => setActiveFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
          <button
            type="button"
            className="btn-outline-espresso"
            style={{ padding: '6px 12px', fontSize: '12px' }}
            onClick={loadPayments}
          >
            Refresh
          </button>
        </div>
      </div>

      <AdminModal
        open={Boolean(selectedPayment)}
        title={
          selectedPayment
            ? `Payment Details • ${selectedPayment.razorpay_payment_id || selectedPayment.order?.order_number || `#${selectedPayment.payment_id}`}`
            : 'Payment Details'
        }
        onClose={() => setSelectedPayment(null)}
      >
        {selectedPayment && (
          <div style={{ display: 'grid', gap: '10px', fontSize: '13px', color: '#2b1810' }}>
            {[
              ['Payment Record ID', selectedPayment.payment_id],
              ['Payment Mode', isCashPayment(selectedPayment) ? 'Cash on Delivery (COD)' : 'Online'],
              ['Order Number', selectedPayment.order?.order_number || '—'],
              ['Order Status', selectedPayment.order?.order_status || '—'],
              ['Gateway', selectedPayment.gateway || '—'],
              ['Payment Status', selectedPayment.status || '—'],
              ['Razorpay Payment ID', selectedPayment.razorpay_payment_id || '—'],
              ['Razorpay Order ID', selectedPayment.razorpay_order_id || '—'],
              ['Razorpay Signature', selectedPayment.razorpay_signature || '—'],
              ['Selected Method', selectedPayment.payment_method || '—'],
              ['Channel Method', selectedPayment.gateway_method || '—'],
              ['UPI VPA', selectedPayment.vpa || '—'],
              ['Bank', selectedPayment.bank || '—'],
              ['Wallet', selectedPayment.wallet || '—'],
              [
                'Card',
                selectedPayment.card_network || selectedPayment.card_last4
                  ? `${selectedPayment.card_network || ''} •••• ${selectedPayment.card_last4 || ''}`.trim()
                  : '—',
              ],
              ['Acquirer RRN / UTR', selectedPayment.acquirer_rrn || '—'],
              [
                'Amount',
                `₹${Number(selectedPayment.amount || 0).toLocaleString('en-IN')} (${selectedPayment.currency || 'INR'})`,
              ],
              [
                'Gateway Fee / Tax',
                selectedPayment.gateway_fee != null
                  ? `₹${selectedPayment.gateway_fee} (Tax: ₹${selectedPayment.gateway_tax ?? 0})`
                  : '—',
              ],
              ['Payer Email', selectedPayment.payer_email || selectedPayment.user?.email || '—'],
              ['Payer Contact', selectedPayment.payer_contact || selectedPayment.user?.phone || '—'],
              ['Error Code', selectedPayment.error_code || '—'],
              ['Error Description', selectedPayment.error_description || '—'],
              ['Paid At', formatDateTime(selectedPayment.paid_at)],
              ['Recorded At', formatDateTime(selectedPayment.created_at)],
            ].map(([label, val]) => (
              <div
                key={label}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '6px 16px',
                  borderBottom: '1px solid #efe6d8',
                  paddingBottom: '6px',
                }}
              >
                <span style={{ color: '#6e5344', minWidth: 'min(150px, 100%)' }}>{label}</span>
                <strong style={{ wordBreak: 'break-all', textAlign: 'right' }}>{String(val)}</strong>
              </div>
            ))}
          </div>
        )}
      </AdminModal>

      {loading ? (
        <p className="admin-cell-sub">Loading payment history from PostgreSQL...</p>
      ) : (
        <AdminDataTable
          columns={columns}
          rows={tableRows}
          searchFields={['search_blob']}
          emptyText="No payment transactions found for this filter"
        />
      )}
    </div>
  );
}
