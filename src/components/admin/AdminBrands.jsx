import React, { useEffect, useState } from 'react';
import { storeService } from '../../services/storeService';
import { resolveMediaUrl } from '../../services/apiClient';
import AdminDataTable from './AdminDataTable';
import { EditIcon, TrashIcon } from '../Icons';

const INITIAL_FORM = {
  brand_name: '',
  description: '',
  logo_url: '',
  is_active: true,
};

export default function AdminBrands({ createTrigger = 0 }) {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadBrands = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await storeService.fetchAdminBrands();
      setBrands(list);
    } catch (err) {
      setError(err?.message || 'Failed to load brands.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBrands();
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
    setEditingId(row.brand_id);
    setForm({
      brand_name: row.brand_name || '',
      description: row.description || '',
      logo_url: row.logo_url || '',
      is_active: row.is_active !== false,
    });
    setError('');
    setFormOpen(true);
  };

  const handleToggleStatus = async (row) => {
    try {
      await storeService.toggleBrandStatus(row.brand_id);
      await loadBrands();
    } catch (err) {
      setError(err?.message || 'Could not toggle brand status.');
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete brand "${row.brand_name}"?`)) return;
    try {
      await storeService.deleteBrand(row.brand_id);
      await loadBrands();
    } catch (err) {
      setError(err?.message || 'Could not delete brand.');
    }
  };

  const handlePicUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const url = await storeService.uploadImage(file);
      setForm((prev) => ({ ...prev, logo_url: url }));
    } catch (err) {
      setError(err?.message || 'Logo upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!form.brand_name.trim()) {
      setError('Brand name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        brand_name: form.brand_name.trim(),
        description: form.description.trim() || null,
        logo_url: form.logo_url.trim() || null,
        is_active: Boolean(form.is_active),
      };
      if (editingId) {
        await storeService.updateBrand(editingId, payload);
      } else {
        await storeService.createBrand(payload);
      }
      setFormOpen(false);
      setEditingId(null);
      setForm(INITIAL_FORM);
      await loadBrands();
    } catch (err) {
      setError(err?.message || 'Could not save brand.');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'brand_id', label: 'ID', sortable: true },
    {
      key: 'brand_name',
      label: 'Name',
      sortable: true,
      render: (row) => (
        <div>
          <strong>{row.brand_name}</strong>
          {row.description && <div className="admin-cell-sub">{row.description}</div>}
        </div>
      ),
    },
    {
      key: 'logo_url',
      label: 'Pic',
      sortable: false,
      render: (row) =>
        row.logo_url ? (
          <img
            src={resolveMediaUrl(row.logo_url)}
            alt={row.brand_name}
            className="admin-table-thumb"
          />
        ) : (
          <span className="admin-no-pic">No image</span>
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
          title="Click to toggle status"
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
          aria-label={`Edit ${row.brand_name}`}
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
          aria-label={`Delete ${row.brand_name}`}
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
            <h3>{editingId ? 'Edit Brand' : 'Add Brand'}</h3>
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
              <label htmlFor="brand-name">Brand Name *</label>
              <input
                id="brand-name"
                type="text"
                placeholder="WeaveNest Atelier"
                value={form.brand_name}
                onChange={(e) => setForm((p) => ({ ...p, brand_name: e.target.value }))}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="brand-logo">Logo (Upload or URL)</label>
              <div className="admin-upload-row">
                <input
                  id="brand-logo"
                  type="text"
                  placeholder="/uploads/..."
                  value={form.logo_url}
                  onChange={(e) => setForm((p) => ({ ...p, logo_url: e.target.value }))}
                />
                <label className="admin-upload-btn">
                  {uploading ? 'Uploading...' : 'Upload Logo'}
                  <input type="file" accept="image/*" hidden onChange={handlePicUpload} />
                </label>
              </div>
            </div>

            <div className="auth-field admin-field-full">
              <label htmlFor="brand-desc">Description (Optional)</label>
              <input
                id="brand-desc"
                type="text"
                placeholder="Artisan handloom weaves"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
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
              <span>Active on storefront</span>
            </label>
            <button type="submit" className="btn-primary-espresso" disabled={saving || uploading}>
              {saving ? 'Saving...' : editingId ? 'Update Brand' : 'Create Brand'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="admin-loading-note">Loading brands...</p>
      ) : (
        <AdminDataTable
          columns={columns}
          rows={brands}
          searchFields={['brand_id', 'brand_name', 'description']}
          emptyText="No data available in table"
        />
      )}
    </div>
  );
}
