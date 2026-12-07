import React, { useEffect, useState } from 'react';
import { isAdminUser, storeService } from '../../services/storeService';
import AdminDataTable from './AdminDataTable';
import { EditIcon, TrashIcon } from '../Icons';

const INITIAL_FORM = {
  full_name: '',
  email: '',
  phone: '',
  password: '',
  role: 'customer',
  is_active: true,
};

export default function AdminUsers({ currentUser, createTrigger = 0 }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await storeService.fetchAdminUsers();
      setUsers(list);
    } catch (err) {
      setError(err?.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    if (createTrigger > 0) {
      setEditingId(null);
      setForm(INITIAL_FORM);
      setError('');
      setFormOpen(true);
    }
  }, [createTrigger]);

  const handleEditClick = (row) => {
    setEditingId(row.user_id);
    setForm({
      full_name: row.full_name || '',
      email: row.email || '',
      phone: row.phone || '',
      password: '',
      role: row.role || 'customer',
      is_active: row.is_active !== false,
    });
    setError('');
    setFormOpen(true);
  };

  const handleToggleStatus = async (row) => {
    try {
      await storeService.updateAdminUser(row.user_id, { is_active: !row.is_active });
      await loadUsers();
    } catch (err) {
      setError(err?.message || 'Could not toggle user status.');
    }
  };

  const handleDelete = async (row) => {
    if (String(row.user_id) === String(currentUser?.id || currentUser?.user_id)) {
      setError('You cannot delete the currently logged-in admin account.');
      return;
    }
    if (!window.confirm(`Delete user "${row.email}"?`)) return;
    try {
      await storeService.deleteAdminUser(row.user_id);
      await loadUsers();
    } catch (err) {
      setError(err?.message || 'Could not delete user.');
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim() || !form.email.trim()) {
      setError('Full name and email are required.');
      return;
    }
    if (!editingId && form.password.length < 6) {
      setError('Password must be at least 6 characters for a new user.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        full_name: form.full_name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim() || null,
        role: form.role,
        is_active: Boolean(form.is_active),
      };
      if (form.password) {
        payload.password = form.password;
      }

      if (editingId) {
        await storeService.updateAdminUser(editingId, payload);
      } else {
        await storeService.createAdminUser(payload);
      }
      setFormOpen(false);
      setEditingId(null);
      setForm(INITIAL_FORM);
      await loadUsers();
    } catch (err) {
      setError(err?.message || 'Could not save user.');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'user_id', label: 'ID', sortable: true },
    {
      key: 'full_name',
      label: 'Name',
      sortable: true,
      render: (row) => <strong>{row.full_name}</strong>,
    },
    { key: 'email', label: 'Email', sortable: true },
    {
      key: 'phone',
      label: 'Phone',
      sortable: true,
      render: (row) => row.phone || '—',
    },
    {
      key: 'role',
      label: 'Role',
      sortable: true,
      render: (row) => (
        <span className={`admin-role-badge ${isAdminUser(row) ? 'is-admin' : ''}`}>
          {row.role}
        </span>
      ),
    },
    {
      key: 'is_active',
      label: 'Status',
      sortable: true,
      render: (row) => (
        <button
          type="button"
          className={`admin-status-pill ${row.is_active ? 'is-active' : 'is-inactive'}`}
          onClick={() => handleToggleStatus(row)}
        >
          {row.is_active ? 'Active' : 'Inactive'}
        </button>
      ),
    },
    {
      key: 'edit',
      label: 'Edit',
      sortable: false,
      render: (row) => (
        <button
          type="button"
          className="admin-row-action-btn"
          aria-label={`Edit ${row.email}`}
          title="Edit"
          onClick={() => handleEditClick(row)}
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

      {formOpen && (
        <form className="admin-crud-form" onSubmit={handleFormSubmit}>
          <div className="admin-crud-form-head">
            <h3>{editingId ? 'Edit User' : 'Add User'}</h3>
            <button
              type="button"
              className="btn-link-underline"
              onClick={() => {
                setFormOpen(false);
                setEditingId(null);
              }}
            >
              Close
            </button>
          </div>

          <div className="admin-form-grid">
            <div className="auth-field">
              <label htmlFor="usr-name">Full Name *</label>
              <input
                id="usr-name"
                type="text"
                value={form.full_name}
                onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="usr-email">Email *</label>
              <input
                id="usr-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="usr-phone">Phone</label>
              <input
                id="usr-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="usr-role">Role</label>
              <select
                id="usr-role"
                className="admin-select-input"
                value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
              >
                <option value="customer">customer</option>
                <option value="admin">admin</option>
              </select>
            </div>

            <div className="auth-field admin-field-full">
              <label htmlFor="usr-pwd">
                {editingId ? 'New Password (leave blank to keep unchanged)' : 'Password *'}
              </label>
              <input
                id="usr-pwd"
                type="password"
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              />
            </div>
          </div>

          <div className="admin-crud-form-foot">
            <label className="admin-checkbox-label">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
              />
              <span>Active account</span>
            </label>

            <button type="submit" className="btn-primary-espresso" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update User' : 'Create User'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="admin-loading-note">Loading users...</p>
      ) : (
        <AdminDataTable
          columns={columns}
          rows={users}
          searchFields={['user_id', 'full_name', 'email', 'phone', 'role']}
          emptyText="No data available in table"
        />
      )}
    </div>
  );
}
