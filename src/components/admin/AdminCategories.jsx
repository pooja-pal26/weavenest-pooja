import React, { useEffect, useState } from 'react';
import { storeService } from '../../services/storeService';
import { resolveMediaUrl } from '../../services/apiClient';
import AdminDataTable from './AdminDataTable';
import AdminModal from './AdminModal';
import { EditIcon, TrashIcon } from '../Icons';

const INITIAL_FORM = {
  category_name: '',
  description: '',
  image_url: '',
  is_active: true,
};

export default function AdminCategories({ createTrigger = 0 }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingPic, setUploadingPic] = useState(false);

  const loadCategories = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await storeService.fetchAdminCategories();
      const sorted = [...list].sort(
        (a, b) => Number(b.category_id || 0) - Number(a.category_id || 0)
      );
      setCategories(sorted);
    } catch (err) {
      setError(err?.message || 'Failed to load categories.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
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
    setEditingId(row.category_id);
    setForm({
      category_name: row.category_name || '',
      description: row.description || '',
      image_url: row.image_url || '',
      is_active: row.is_active !== false,
    });
    setError('');
    setFormOpen(true);
  };

  const handleToggleStatus = async (row) => {
    try {
      await storeService.toggleCategoryStatus(row.category_id);
      await loadCategories();
    } catch (err) {
      setError(err?.message || 'Could not toggle category status.');
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete category "${row.category_name}"?`)) return;
    try {
      await storeService.deleteCategory(row.category_id);
      await loadCategories();
    } catch (err) {
      setError(err?.message || 'Could not delete category.');
    }
  };

  const handlePicUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPic(true);
    setError('');
    try {
      const url = await storeService.uploadImage(file);
      setForm((prev) => ({ ...prev, image_url: url }));
    } catch (err) {
      setError(err?.message || 'Image upload failed.');
    } finally {
      setUploadingPic(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!form.category_name.trim()) {
      setError('Category name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        category_name: form.category_name.trim(),
        description: form.description.trim() || null,
        image_url: form.image_url.trim() || null,
        is_active: Boolean(form.is_active),
      };
      if (editingId) {
        await storeService.updateCategory(editingId, payload);
      } else {
        await storeService.createCategory(payload);
      }
      setFormOpen(false);
      setEditingId(null);
      setForm(INITIAL_FORM);
      await loadCategories();
    } catch (err) {
      setError(err?.message || 'Could not save category.');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'category_id', label: 'ID', sortable: true },
    {
      key: 'category_name',
      label: 'Name',
      sortable: true,
      render: (row) => (
        <div>
          <strong>{row.category_name}</strong>
          {row.description && <div className="admin-cell-sub">{row.description}</div>}
        </div>
      ),
    },
    {
      key: 'image_url',
      label: 'Pic',
      sortable: true,
      render: (row) =>
        row.image_url ? (
          <img
            src={resolveMediaUrl(row.image_url)}
            alt={row.category_name}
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
          aria-label={`Edit ${row.category_name}`}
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
          aria-label={`Delete ${row.category_name}`}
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

      <AdminModal
        open={formOpen}
        title={editingId ? 'Edit Category' : 'Add Category'}
        onClose={() => {
          setFormOpen(false);
          setEditingId(null);
        }}
      >
        <form className="admin-crud-form is-in-modal" onSubmit={handleFormSubmit}>
          {error && (
            <p className="auth-error-msg admin-error-box" role="alert">
              {error}
            </p>
          )}
          <div className="admin-form-grid">
            <div className="auth-field">
              <label htmlFor="cat-name">Category Name *</label>
              <input
                id="cat-name"
                type="text"
                placeholder="Silk Sarees"
                value={form.category_name}
                onChange={(e) => setForm((p) => ({ ...p, category_name: e.target.value }))}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="cat-pic">Category Image (Upload or URL)</label>
              <div className="admin-upload-row">
                <input
                  id="cat-pic"
                  type="text"
                  placeholder="/uploads/..."
                  value={form.image_url}
                  onChange={(e) => setForm((p) => ({ ...p, image_url: e.target.value }))}
                />
                <label className="admin-upload-btn">
                  {uploadingPic ? 'Uploading...' : 'Upload Pic'}
                  <input type="file" accept="image/*" hidden onChange={handlePicUpload} />
                </label>
              </div>
              {form.image_url && (
                <div className="admin-modal-img-preview">
                  <img
                    src={resolveMediaUrl(form.image_url)}
                    alt={form.category_name || 'Category preview'}
                    className="admin-table-thumb"
                  />
                </div>
              )}
            </div>

            <div className="auth-field admin-field-full">
              <label htmlFor="cat-desc">Description (Optional)</label>
              <input
                id="cat-desc"
                type="text"
                placeholder="Handwoven heritage weaves..."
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

            <button type="submit" className="btn-primary-espresso" disabled={saving || uploadingPic}>
              {saving ? 'Saving...' : editingId ? 'Update Category' : 'Create Category'}
            </button>
          </div>
        </form>
      </AdminModal>

      {loading ? (
        <p className="admin-loading-note">Loading categories...</p>
      ) : (
        <AdminDataTable
          columns={columns}
          rows={categories}
          searchFields={['category_id', 'category_name', 'description']}
          emptyText="No data available in table"
        />
      )}
    </div>
  );
}
