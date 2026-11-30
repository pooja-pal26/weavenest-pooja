import React, { useEffect, useState } from 'react';
import { storeService } from '../../services/storeService';
import { resolveMediaUrl } from '../../services/apiClient';
import AdminDataTable from './AdminDataTable';
import { EditIcon, TrashIcon } from '../Icons';

const INITIAL_FORM = {
  title: '',
  filterKey: '',
  subtitle: '',
  imageUrl: '',
  order: 0,
  isActive: true,
};

export default function AdminOccasions({ createTrigger = 0 }) {
  const [occasions, setOccasions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadOccasions = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await storeService.fetchAdminOccasions();
      setOccasions(list);
    } catch (err) {
      setError(err?.message || 'Failed to load occasions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOccasions();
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
    setEditingId(row.id);
    setForm({
      title: row.title || '',
      filterKey: row.filterKey || '',
      subtitle: row.subtitle || '',
      imageUrl: row.imageUrl || '',
      order: row.order ?? 0,
      isActive: row.isActive !== false,
    });
    setError('');
    setFormOpen(true);
  };

  const handleToggleStatus = async (row) => {
    try {
      await storeService.updateOccasion(row.id, { isActive: !row.isActive });
      await loadOccasions();
    } catch (err) {
      setError(err?.message || 'Could not update occasion status.');
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete subcategory "${row.title}"?`)) return;
    try {
      await storeService.deleteOccasion(row.id);
      await loadOccasions();
    } catch (err) {
      setError(err?.message || 'Could not delete subcategory.');
    }
  };

  const handlePicUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const url = await storeService.uploadImage(file);
      setForm((prev) => ({ ...prev, imageUrl: url }));
    } catch (err) {
      setError(err?.message || 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.filterKey.trim() || !form.imageUrl.trim()) {
      setError('Title, Filter Key, and Image URL are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        title: form.title.trim(),
        filterKey: form.filterKey.trim().toLowerCase(),
        subtitle: form.subtitle.trim() || null,
        imageUrl: form.imageUrl.trim(),
        order: Number(form.order) || 0,
        isActive: Boolean(form.isActive),
      };
      if (editingId) {
        await storeService.updateOccasion(editingId, payload);
      } else {
        await storeService.createOccasion(payload);
      }
      setFormOpen(false);
      setEditingId(null);
      setForm(INITIAL_FORM);
      await loadOccasions();
    } catch (err) {
      setError(err?.message || 'Could not save subcategory.');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'id', label: 'ID', sortable: true },
    {
      key: 'title',
      label: 'Name',
      sortable: true,
      render: (row) => (
        <div>
          <strong>{row.title}</strong>
          <div className="admin-cell-sub">
            Key: {row.filterKey} {row.subtitle ? `• ${row.subtitle}` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'imageUrl',
      label: 'Pic',
      sortable: false,
      render: (row) =>
        row.imageUrl ? (
          <img src={resolveMediaUrl(row.imageUrl)} alt={row.title} className="admin-table-thumb" />
        ) : (
          <span className="admin-no-pic">No image</span>
        ),
    },
    {
      key: 'isActive',
      label: 'Status',
      sortable: true,
      render: (row) => (
        <button
          type="button"
          className={`admin-status-pill ${row.isActive ? 'is-active' : 'is-inactive'}`}
          onClick={() => handleToggleStatus(row)}
          title="Click to toggle status"
        >
          {row.isActive ? 'Active' : 'Inactive'}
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
          aria-label={`Edit ${row.title}`}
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
          aria-label={`Delete ${row.title}`}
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
            <h3>{editingId ? 'Edit Subcategory / Occasion' : 'Add Subcategory / Occasion'}</h3>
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
              <label htmlFor="occ-title">Title *</label>
              <input
                id="occ-title"
                type="text"
                placeholder="Wedding Guest"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="occ-key">Filter Key *</label>
              <input
                id="occ-key"
                type="text"
                placeholder="wedding"
                value={form.filterKey}
                onChange={(e) => setForm((p) => ({ ...p, filterKey: e.target.value }))}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="occ-order">Display Order</label>
              <input
                id="occ-order"
                type="number"
                min={0}
                value={form.order}
                onChange={(e) => setForm((p) => ({ ...p, order: e.target.value }))}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="occ-pic">Image (Upload or URL) *</label>
              <div className="admin-upload-row">
                <input
                  id="occ-pic"
                  type="text"
                  placeholder="/uploads/..."
                  value={form.imageUrl}
                  onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                />
                <label className="admin-upload-btn">
                  {uploading ? 'Uploading...' : 'Upload Pic'}
                  <input type="file" accept="image/*" hidden onChange={handlePicUpload} />
                </label>
              </div>
            </div>

            <div className="auth-field admin-field-full">
              <label htmlFor="occ-sub">Subtitle</label>
              <input
                id="occ-sub"
                type="text"
                placeholder="Silk & Zari Statement Sarees"
                value={form.subtitle}
                onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
              />
            </div>
          </div>

          <div className="admin-crud-form-foot">
            <label className="admin-checkbox-label">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
              />
              <span>Active on storefront</span>
            </label>
            <button type="submit" className="btn-primary-espresso" disabled={saving || uploading}>
              {saving ? 'Saving...' : editingId ? 'Update Subcategory' : 'Create Subcategory'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="admin-loading-note">Loading subcategories...</p>
      ) : (
        <AdminDataTable
          columns={columns}
          rows={occasions}
          searchFields={['id', 'title', 'filterKey', 'subtitle']}
          emptyText="No data available in table"
        />
      )}
    </div>
  );
}
