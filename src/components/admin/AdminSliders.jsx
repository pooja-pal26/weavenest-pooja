import React, { useEffect, useState } from 'react';
import { storeService } from '../../services/storeService';
import { resolveMediaUrl } from '../../services/apiClient';
import AdminDataTable from './AdminDataTable';
import { EditIcon, TrashIcon } from '../Icons';

const INITIAL_FORM = {
  title: '',
  description: '',
  mediaType: 'image',
  mediaUrl: '',
  thumbnailUrl: '',
  order: 0,
  isActive: true,
};

export default function AdminSliders({ createTrigger = 0 }) {
  const [sliders, setSliders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadSliders = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await storeService.fetchAdminSliders();
      setSliders(list);
    } catch (err) {
      setError(err?.message || 'Failed to load home sliders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSliders();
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
      description: row.description || '',
      mediaType: row.mediaType || 'image',
      mediaUrl: row.mediaUrl || '',
      thumbnailUrl: row.thumbnailUrl || '',
      order: row.order ?? 0,
      isActive: row.isActive !== false,
    });
    setError('');
    setFormOpen(true);
  };

  const handleToggleStatus = async (row) => {
    try {
      await storeService.updateHomeSlider(row.id, { isActive: !row.isActive });
      await loadSliders();
    } catch (err) {
      setError(err?.message || 'Could not toggle slider status.');
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete slider "${row.title}"?`)) return;
    try {
      await storeService.deleteHomeSlider(row.id);
      await loadSliders();
    } catch (err) {
      setError(err?.message || 'Could not delete slider.');
    }
  };

  const handlePicUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const url = await storeService.uploadImage(file);
      setForm((prev) => ({ ...prev, mediaUrl: url }));
    } catch (err) {
      setError(err?.message || 'Media upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.mediaUrl.trim()) {
      setError('Title and Media URL are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        mediaType: form.mediaType,
        mediaUrl: form.mediaUrl.trim(),
        thumbnailUrl: form.thumbnailUrl.trim() || null,
        order: Number(form.order) || 0,
        isActive: Boolean(form.isActive),
      };
      if (editingId) {
        await storeService.updateHomeSlider(editingId, payload);
      } else {
        await storeService.createHomeSlider(payload);
      }
      setFormOpen(false);
      setEditingId(null);
      setForm(INITIAL_FORM);
      await loadSliders();
    } catch (err) {
      setError(err?.message || 'Could not save slider.');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'id', label: 'ID', sortable: true },
    {
      key: 'title',
      label: 'Title',
      sortable: true,
      render: (row) => (
        <div>
          <strong>{row.title}</strong>
          {row.description && <div className="admin-cell-sub">{row.description}</div>}
        </div>
      ),
    },
    {
      key: 'mediaUrl',
      label: 'Pic',
      sortable: false,
      render: (row) => {
        const preview = row.mediaType === 'video' ? row.thumbnailUrl : row.mediaUrl;
        return preview ? (
          <img src={resolveMediaUrl(preview)} alt={row.title} className="admin-table-thumb" />
        ) : (
          <span className="admin-no-pic">{row.mediaType}</span>
        );
      },
    },
    { key: 'mediaType', label: 'Type', sortable: true },
    { key: 'order', label: 'Order', sortable: true },
    {
      key: 'isActive',
      label: 'Status',
      sortable: true,
      render: (row) => (
        <button
          type="button"
          className={`admin-status-pill ${row.isActive ? 'is-active' : 'is-inactive'}`}
          onClick={() => handleToggleStatus(row)}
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
            <h3>{editingId ? 'Edit Home Slider' : 'Add Home Slider'}</h3>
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
              <label htmlFor="sld-title">Slide Title *</label>
              <input
                id="sld-title"
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="sld-type">Media Type</label>
              <select
                id="sld-type"
                className="admin-select-input"
                value={form.mediaType}
                onChange={(e) => setForm((p) => ({ ...p, mediaType: e.target.value }))}
              >
                <option value="image">image</option>
                <option value="video">video</option>
              </select>
            </div>

            <div className="auth-field">
              <label htmlFor="sld-order">Order</label>
              <input
                id="sld-order"
                type="number"
                min={0}
                value={form.order}
                onChange={(e) => setForm((p) => ({ ...p, order: e.target.value }))}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="sld-media">Media URL / Image Upload *</label>
              <div className="admin-upload-row">
                <input
                  id="sld-media"
                  type="text"
                  value={form.mediaUrl}
                  onChange={(e) => setForm((p) => ({ ...p, mediaUrl: e.target.value }))}
                />
                <label className="admin-upload-btn">
                  {uploading ? 'Uploading...' : 'Upload Pic'}
                  <input type="file" accept="image/*" hidden onChange={handlePicUpload} />
                </label>
              </div>
            </div>

            <div className="auth-field admin-field-full">
              <label htmlFor="sld-desc">Description</label>
              <input
                id="sld-desc"
                type="text"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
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
              {saving ? 'Saving...' : editingId ? 'Update Slider' : 'Create Slider'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="admin-loading-note">Loading home sliders...</p>
      ) : (
        <AdminDataTable
          columns={columns}
          rows={sliders}
          searchFields={['id', 'title', 'description', 'mediaType']}
          emptyText="No data available in table"
        />
      )}
    </div>
  );
}
