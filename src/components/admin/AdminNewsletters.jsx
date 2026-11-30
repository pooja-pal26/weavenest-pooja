import React, { useEffect, useState } from 'react';
import { storeService } from '../../services/storeService';
import AdminDataTable from './AdminDataTable';
import { TrashIcon } from '../Icons';

export default function AdminNewsletters() {
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSubscribers = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await storeService.fetchAdminNewsletters();
      setSubscribers(list);
    } catch (err) {
      setError(err?.message || 'Failed to load newsletter subscribers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubscribers();
  }, []);

  const handleDelete = async (row) => {
    if (!window.confirm(`Remove subscriber "${row.email}"?`)) return;
    try {
      await storeService.deleteNewsletterSubscriber(row.id);
      await loadSubscribers();
    } catch (err) {
      setError(err?.message || 'Could not remove subscriber.');
    }
  };

  const columns = [
    { key: 'id', label: 'ID', sortable: true },
    {
      key: 'email',
      label: 'Email',
      sortable: true,
      render: (row) => <strong>{row.email}</strong>,
    },
    {
      key: 'createdAt',
      label: 'Subscribed On',
      sortable: true,
      render: (row) =>
        row.createdAt ? new Date(row.createdAt).toLocaleDateString('en-IN') : '—',
    },
    {
      key: 'isActive',
      label: 'Status',
      sortable: true,
      render: (row) => (
        <span className={`admin-status-pill ${row.isActive !== false ? 'is-active' : 'is-inactive'}`}>
          {row.isActive !== false ? 'Subscribed' : 'Inactive'}
        </span>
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
          aria-label={`Delete ${row.email}`}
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
      {loading ? (
        <p className="admin-loading-note">Loading newsletter subscribers...</p>
      ) : (
        <AdminDataTable
          columns={columns}
          rows={subscribers}
          searchFields={['id', 'email']}
          emptyText="No subscribers available in table"
        />
      )}
    </div>
  );
}
