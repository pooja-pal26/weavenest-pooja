import React, { useEffect, useState } from 'react';
import { storeService } from '../../services/storeService';
import { resolveMediaUrl } from '../../services/apiClient';
import AdminDataTable from './AdminDataTable';
import { EditIcon, TrashIcon } from '../Icons';

const INITIAL_FORM = {
  product_name: '',
  subtitle: '',
  category_id: '',
  brand_id: '',
  sku: '',
  price: '',
  discount_price: '',
  stock_quantity: 1,
  collection_group: '',
  fabric: '',
  color: '',
  weave: '',
  length: '',
  care: '',
  image_url: '',
  description: '',
  is_featured: false,
  is_active: true,
};

export default function AdminProducts({ createTrigger = 0 }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [prodList, catList, brandList] = await Promise.all([
        storeService.fetchAdminProducts({ limit: 100 }),
        storeService.fetchAdminCategories(),
        storeService.fetchAdminBrands(),
      ]);
      setProducts(prodList);
      setCategories(catList);
      setBrands(brandList);
    } catch (err) {
      setError(err?.message || 'Failed to load products.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (createTrigger > 0) {
      setEditingId(null);
      setForm({
        ...INITIAL_FORM,
        category_id: categories[0]?.category_id ? String(categories[0].category_id) : '',
      });
      setError('');
      setFormOpen(true);
    }
  }, [createTrigger, categories]);

  const handleEditClick = (row) => {
    const primaryImg =
      row.images?.find((img) => img.is_primary)?.image_url || row.images?.[0]?.image_url || '';
    setEditingId(row.product_id);
    setForm({
      product_name: row.product_name || '',
      subtitle: row.subtitle || '',
      category_id: row.category_id ? String(row.category_id) : '',
      brand_id: row.brand_id ? String(row.brand_id) : '',
      sku: row.sku || '',
      price: row.price ?? '',
      discount_price: row.discount_price ?? '',
      stock_quantity: row.stock_quantity ?? 1,
      collection_group: row.collection_group || '',
      fabric: row.fabric || '',
      color: row.color || '',
      weave: row.weave || '',
      length: row.length || '',
      care: row.care || '',
      image_url: primaryImg,
      description: row.description || '',
      is_featured: Boolean(row.is_featured),
      is_active: row.is_active !== false,
    });
    setError('');
    setFormOpen(true);
  };

  const handleToggleStatus = async (row) => {
    try {
      await storeService.toggleProductStatus(row.product_id);
      await loadData();
    } catch (err) {
      setError(err?.message || 'Could not toggle product status.');
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete product "${row.product_name}"?`)) return;
    try {
      await storeService.deleteProduct(row.product_id);
      await loadData();
    } catch (err) {
      setError(err?.message || 'Could not delete product.');
    }
  };

  const handlePicUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const url = await storeService.uploadImage(file);
      setForm((prev) => ({ ...prev, image_url: url }));
    } catch (err) {
      setError(err?.message || 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (
      !form.product_name.trim() ||
      !form.category_id ||
      !form.sku.trim() ||
      form.price === '' ||
      !form.fabric.trim() ||
      !form.color.trim() ||
      !form.weave.trim() ||
      !form.length.trim() ||
      !form.care.trim() ||
      !form.description.trim()
    ) {
      setError(
        'Product Name, Category, SKU, Price, Fabric, Color, Weave, Length, Care Instructions, and Description are required.'
      );
      return;
    }
    if (form.is_active && !form.image_url.trim()) {
      setError('Active products must include a primary product image URL.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const selectedCategory = categories.find(
        (cat) => String(cat.category_id) === String(form.category_id)
      );
      const payload = {
        product_name: form.product_name.trim(),
        subtitle: form.subtitle.trim() || null,
        category_id: Number(form.category_id),
        brand_id: form.brand_id ? Number(form.brand_id) : null,
        sku: form.sku.trim().toUpperCase(),
        price: Number(form.price),
        discount_price:
          form.discount_price !== '' && form.discount_price !== null
            ? Number(form.discount_price)
            : null,
        stock_quantity: Math.max(0, parseInt(form.stock_quantity, 10) || 0),
        collection_group:
          form.collection_group.trim() || selectedCategory?.category_name || null,
        fabric: form.fabric.trim(),
        color: form.color.trim(),
        weave: form.weave.trim(),
        length: form.length.trim(),
        care: form.care.trim(),
        image_url: form.image_url.trim() || null,
        description: form.description.trim(),
        is_featured: Boolean(form.is_featured),
        is_active: Boolean(form.is_active),
      };
      if (editingId) {
        await storeService.updateProduct(editingId, payload);
      } else {
        await storeService.createProduct(payload);
      }
      setFormOpen(false);
      setEditingId(null);
      setForm(INITIAL_FORM);
      await loadData();
    } catch (err) {
      setError(err?.message || 'Could not save product.');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'product_id', label: 'ID', sortable: true },
    {
      key: 'product_name',
      label: 'Name',
      sortable: true,
      render: (row) => (
        <div>
          <strong>{row.product_name}</strong>
          <div className="admin-cell-sub">
            {row.brand?.brand_name || 'No Brand'} • {row.category?.category_name || 'Category'} • SKU: {row.sku}
          </div>
        </div>
      ),
    },
    {
      key: 'image',
      label: 'Pic',
      sortable: false,
      render: (row) => {
        const url =
          row.images?.find((i) => i.is_primary)?.image_url || row.images?.[0]?.image_url;
        return url ? (
          <img src={resolveMediaUrl(url)} alt={row.product_name} className="admin-table-thumb" />
        ) : (
          <span className="admin-no-pic">No image</span>
        );
      },
    },
    {
      key: 'price',
      label: 'Price',
      sortable: true,
      render: (row) => (
        <span>
          &#8377;{Number(row.discount_price ?? row.price ?? 0).toLocaleString('en-IN')}
        </span>
      ),
    },
    { key: 'stock_quantity', label: 'Stock', sortable: true },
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
          aria-label={`Edit ${row.product_name}`}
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
          aria-label={`Delete ${row.product_name}`}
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
            <h3>{editingId ? 'Edit Product' : 'Add Product'}</h3>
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
              <label htmlFor="prod-name">Product Name *</label>
              <input
                id="prod-name"
                type="text"
                placeholder="Banarasi Silk Saree"
                value={form.product_name}
                onChange={(e) => setForm((p) => ({ ...p, product_name: e.target.value }))}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="prod-cat">Main Category *</label>
              <select
                id="prod-cat"
                className="admin-select-input"
                value={form.category_id}
                onChange={(e) => setForm((p) => ({ ...p, category_id: e.target.value }))}
              >
                <option value="">Select Category</option>
                {categories.map((cat) => (
                  <option key={cat.category_id} value={cat.category_id}>
                    {cat.category_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="auth-field">
              <label htmlFor="prod-brand">Brand</label>
              <select
                id="prod-brand"
                className="admin-select-input"
                value={form.brand_id}
                onChange={(e) => setForm((p) => ({ ...p, brand_id: e.target.value }))}
              >
                <option value="">Select Brand (Optional)</option>
                {brands.map((b) => (
                  <option key={b.brand_id} value={b.brand_id}>
                    {b.brand_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="auth-field">
              <label htmlFor="prod-sku">SKU *</label>
              <input
                id="prod-sku"
                type="text"
                placeholder="WN-SAR-018"
                value={form.sku}
                onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="prod-price">MRP / Price (INR) *</label>
              <input
                id="prod-price"
                type="number"
                min={0}
                value={form.price}
                onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="prod-discount">Discount Price (INR)</label>
              <input
                id="prod-discount"
                type="number"
                min={0}
                value={form.discount_price}
                onChange={(e) => setForm((p) => ({ ...p, discount_price: e.target.value }))}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="prod-stock">Stock Quantity</label>
              <input
                id="prod-stock"
                type="number"
                min={0}
                value={form.stock_quantity}
                onChange={(e) => setForm((p) => ({ ...p, stock_quantity: e.target.value }))}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="prod-fabric">Fabric *</label>
              <input
                id="prod-fabric"
                type="text"
                placeholder="Silk / Cotton"
                value={form.fabric}
                onChange={(e) => setForm((p) => ({ ...p, fabric: e.target.value }))}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="prod-color">Color *</label>
              <input
                id="prod-color"
                type="text"
                placeholder="Maroon"
                value={form.color}
                onChange={(e) => setForm((p) => ({ ...p, color: e.target.value }))}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="prod-weave">Weave *</label>
              <input
                id="prod-weave"
                type="text"
                placeholder="Kadwa Zari Brocade & Temple Border"
                value={form.weave}
                onChange={(e) => setForm((p) => ({ ...p, weave: e.target.value }))}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="prod-length">Length *</label>
              <input
                id="prod-length"
                type="text"
                placeholder="5.5m Saree + 0.85m Blouse Piece"
                value={form.length}
                onChange={(e) => setForm((p) => ({ ...p, length: e.target.value }))}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="prod-pic">Product Pic (Upload or URL){form.is_active ? ' *' : ''}</label>
              <div className="admin-upload-row">
                <input
                  id="prod-pic"
                  type="text"
                  placeholder="/uploads/products/..."
                  value={form.image_url}
                  onChange={(e) => setForm((p) => ({ ...p, image_url: e.target.value }))}
                />
                <label className="admin-upload-btn">
                  {uploading ? 'Uploading...' : 'Upload Pic'}
                  <input type="file" accept="image/*" hidden onChange={handlePicUpload} />
                </label>
              </div>
            </div>

            <div className="auth-field admin-field-full">
              <label htmlFor="prod-care">Care Instructions *</label>
              <input
                id="prod-care"
                type="text"
                placeholder="Dry clean only. Store wrapped in muslin away from direct sunlight."
                value={form.care}
                onChange={(e) => setForm((p) => ({ ...p, care: e.target.value }))}
              />
            </div>

            <div className="auth-field admin-field-full">
              <label htmlFor="prod-sub">Subtitle</label>
              <input
                id="prod-sub"
                type="text"
                placeholder="Crimson & Antique Gold Brocade"
                value={form.subtitle}
                onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
              />
            </div>

            <div className="auth-field admin-field-full">
              <label htmlFor="prod-desc">Description *</label>
              <input
                id="prod-desc"
                type="text"
                placeholder="Handwoven heritage saree details..."
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
          </div>

          <div className="admin-crud-form-foot">
            <div className="admin-checkbox-group">
              <label className="admin-checkbox-label">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
                />
                <span>Active</span>
              </label>
              <label className="admin-checkbox-label">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) => setForm((p) => ({ ...p, is_featured: e.target.checked }))}
                />
                <span>Featured on Homepage</span>
              </label>
            </div>

            <button type="submit" className="btn-primary-espresso" disabled={saving || uploading}>
              {saving ? 'Saving...' : editingId ? 'Update Product' : 'Create Product'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="admin-loading-note">Loading products...</p>
      ) : (
        <AdminDataTable
          columns={columns}
          rows={products}
          searchFields={['product_id', 'product_name', 'sku', 'brand.brand_name', 'category.category_name', 'fabric', 'color']}
          emptyText="No data available in table"
        />
      )}
    </div>
  );
}
