import React, { useEffect, useState } from 'react';
import { storeService } from '../../services/storeService';
import AdminDataTable from './AdminDataTable';
import { TrashIcon } from '../Icons';

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');

  const loadReviews = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await storeService.fetchAdminReviews(statusFilter);
      setReviews(list);
    } catch (err) {
      setError(err?.message || 'Failed to load reviews.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, [statusFilter]);

  const handleStatusChange = async (row, nextStatus) => {
    try {
      await storeService.updateReviewStatus(row.review_id, nextStatus);
      await loadReviews();
    } catch (err) {
      setError(err?.message || 'Could not update review status.');
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete review #${row.review_id}?`)) return;
    try {
      await storeService.deleteReview(row.review_id);
      await loadReviews();
    } catch (err) {
      setError(err?.message || 'Could not delete review.');
    }
  };

  const columns = [
    { key: 'review_id', label: 'ID', sortable: true },
    {
      key: 'product',
      label: 'Product',
      sortable: false,
      render: (row) => <strong>{row.product?.product_name || `#${row.product_id}`}</strong>,
    },
    {
      key: 'user',
      label: 'Customer',
      sortable: false,
      render: (row) => (
        <div>
          <div>{row.user?.full_name || `User #${row.user_id}`}</div>
          {row.user?.email && <div className="admin-cell-sub">{row.user.email}</div>}
        </div>
      ),
    },
    {
      key: 'rating',
      label: 'Rating',
      sortable: true,
      render: (row) => <span className="product-rating-pill">{row.rating} &#9733;</span>,
    },
    {
      key: 'comment',
      label: 'Review',
      sortable: false,
      render: (row) => (
        <div>
          {row.review_title && <strong>{row.review_title}</strong>}
          <div className="admin-cell-sub">{row.comment || row.review_comment || '—'}</div>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (row) => (
        <span
          className={`admin-status-pill ${
            row.status === 'approved' ? 'is-active' : 'is-inactive'
          }`}
        >
          {row.status || (row.is_approved ? 'approved' : 'pending')}
        </span>
      ),
    },
    {
      key: 'moderate',
      label: 'Actions',
      sortable: false,
      render: (row) => (
        <div style={{ display: 'flex', gap: '6px' }}>
          {row.status !== 'approved' && (
            <button
              type="button"
              className="admin-row-action-btn"
              onClick={() => handleStatusChange(row, 'approved')}
            >
              Approve
            </button>
          )}
          {row.status !== 'rejected' && (
            <button
              type="button"
              className="admin-row-action-btn"
              onClick={() => handleStatusChange(row, 'rejected')}
            >
              Reject
            </button>
          )}
        </div>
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
          aria-label={`Delete review ${row.review_id}`}
          onClick={() => handleDelete(row)}
        >
          <TrashIcon size={16} />
        </button>
      ),
    },
  ];

  return (
    <div className="admin-module-wrap">
      {error && (
        <p className="auth-error-msg admin-error-box" role="alert">
          {error}
        </p>
      )}

      <div style={{ display: 'flex', gap: '8px', marginBottom: '14px', flexWrap: 'wrap' }}>
        {['', 'pending', 'approved', 'rejected'].map((st) => (
          <button
            key={st || 'all'}
            type="button"
            className={`admin-upload-btn ${statusFilter === st ? '' : 'admin-upload-btn-secondary'}`}
            onClick={() => setStatusFilter(st)}
          >
            {st ? st.charAt(0).toUpperCase() + st.slice(1) : 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="admin-loading-note">Loading reviews...</p>
      ) : (
        <AdminDataTable
          columns={columns}
          rows={reviews}
          searchFields={['review_id', 'status', 'review_title', 'comment']}
          emptyText="No reviews found"
        />
      )}
    </div>
  );
}
