import React, { useEffect, useState } from 'react';
import { storeService } from '../../services/storeService';
import { resolveMediaUrl } from '../../services/apiClient';
import AdminDataTable from './AdminDataTable';
import AdminModal from './AdminModal';
import { EditIcon, TrashIcon } from '../Icons';

const INITIAL_FORM = {
  product_name: '',
  subtitle: '',
  category_id: '',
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
  related_images: [],
  description: '',
  occasions: [],
  is_featured: false,
  is_active: true,
};

export default function AdminProducts({ createTrigger = 0 }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingRelated, setUploadingRelated] = useState(false);
  const [relatedUrlInput, setRelatedUrlInput] = useState('');
  const [mediaPickerTarget, setMediaPickerTarget] = useState(null);
  const [serverMedia, setServerMedia] = useState([]);
  const [serverFolders, setServerFolders] = useState([]);
  const [serverFolderFilter, setServerFolderFilter] = useState('');
  const [serverSearch, setServerSearch] = useState('');
  const [loadingServerMedia, setLoadingServerMedia] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [prodList, catList] = await Promise.all([
        storeService.fetchAdminProducts({ limit: 100 }),
        storeService.fetchAdminCategories(),
      ]);
      setProducts(prodList);
      setCategories(catList);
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
    const sortedImages = [...(Array.isArray(row.images) ? row.images : [])].sort((a, b) => {
      if (Boolean(a?.is_primary) !== Boolean(b?.is_primary)) {
        return a?.is_primary ? -1 : 1;
      }
      return Number(a?.display_order || 0) - Number(b?.display_order || 0);
    });
    const existingUrls = sortedImages
      .map((img) => String(img?.image_url || '').trim())
      .filter(Boolean);
    const primaryImg = existingUrls[0] || '';
    setEditingId(row.product_id);
    setForm({
      product_name: row.product_name || '',
      subtitle: row.subtitle || '',
      category_id: row.category_id ? String(row.category_id) : '',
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
      related_images: existingUrls.slice(1),
      description: row.description || '',
      occasions: Array.isArray(row.occasions)
        ? row.occasions.map((o) => String(o || '').trim().toLowerCase()).filter(Boolean)
        : [],
      is_featured: Boolean(row.is_featured),
      is_active: row.is_active !== false,
    });
    setError('');
    setRelatedUrlInput('');
    setMediaPickerTarget(null);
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

  const isVideoMediaUrl = (url) => /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(String(url || '').trim());

  const getVideoDurationSeconds = (file) =>
    new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.onloadedmetadata = () => {
        const duration = Number(video.duration);
        URL.revokeObjectURL(objectUrl);
        resolve(duration);
      };
      video.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error(`Unable to read video metadata for "${file.name}".`));
      };
      video.src = objectUrl;
    });

  const handleFeaturePicUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const uploadedUrl = await storeService.uploadImage(file);
      const clean = String(uploadedUrl || '').trim();
      if (clean) {
        setForm((prev) => ({
          ...prev,
          image_url: clean,
          related_images: (Array.isArray(prev.related_images) ? prev.related_images : []).filter(
            (u) => String(u || '').trim() !== clean
          ),
        }));
      }
    } catch (err) {
      setError(err?.message || 'Feature image upload failed.');
    } finally {
      e.target.value = '';
      setUploading(false);
    }
  };

  const handleRemoveFeatureImage = () => {
    setForm((prev) => ({ ...prev, image_url: '' }));
  };

  const handleRelatedMediaUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingRelated(true);
    setError('');
    try {
      for (const file of files) {
        if (file.type?.startsWith('video/') || isVideoMediaUrl(file.name)) {
          const duration = await getVideoDurationSeconds(file);
          if (!Number.isFinite(duration) || duration > 30) {
            throw new Error(`Video "${file.name}" exceeds the 30-second maximum limit.`);
          }
        }
      }
      const uploadedUrls = await Promise.all(files.map((file) => storeService.uploadImage(file)));
      setForm((prev) => {
        const featureUrl = prev.image_url.trim();
        const merged = [...(Array.isArray(prev.related_images) ? prev.related_images : [])];
        uploadedUrls.forEach((url) => {
          const clean = String(url || '').trim();
          if (clean && clean !== featureUrl && !merged.includes(clean)) {
            merged.push(clean);
          }
        });
        return {
          ...prev,
          related_images: merged,
        };
      });
    } catch (err) {
      setError(err?.message || 'Related media upload failed.');
    } finally {
      e.target.value = '';
      setUploadingRelated(false);
    }
  };

  const handleRemoveRelatedMedia = (indexToRemove) => {
    setForm((prev) => ({
      ...prev,
      related_images: (Array.isArray(prev.related_images) ? prev.related_images : []).filter(
        (_, idx) => idx !== indexToRemove
      ),
    }));
  };

  const handleAddRelatedPath = () => {
    const clean = relatedUrlInput.trim();
    if (!clean) return;
    setForm((prev) => {
      const featureUrl = prev.image_url.trim();
      const existing = Array.isArray(prev.related_images) ? prev.related_images : [];
      if (clean === featureUrl || existing.includes(clean)) {
        return prev;
      }
      return { ...prev, related_images: [...existing, clean] };
    });
    setRelatedUrlInput('');
  };

  const loadServerMediaList = async () => {
    setLoadingServerMedia(true);
    try {
      const { files, folders } = await storeService.listUploadedMedia();
      setServerMedia(files);
      setServerFolders(folders);
    } catch (err) {
      setError(err?.message || 'Failed to load server uploads.');
    } finally {
      setLoadingServerMedia(false);
    }
  };

  const openServerMediaPicker = async (target) => {
    if (mediaPickerTarget === target) {
      setMediaPickerTarget(null);
      return;
    }
    setMediaPickerTarget(target);
    await loadServerMediaList();
  };

  const handlePickServerMedia = (item) => {
    if (mediaPickerTarget === 'feature') {
      if (item.is_video) {
        setError('Feature Image must be an image file, not a video.');
        return;
      }
      setForm((prev) => ({
        ...prev,
        image_url: item.url,
        related_images: (Array.isArray(prev.related_images) ? prev.related_images : []).filter(
          (u) => String(u || '').trim() !== item.url
        ),
      }));
      setMediaPickerTarget(null);
      return;
    }
    if (mediaPickerTarget === 'related') {
      setForm((prev) => {
        const featureUrl = prev.image_url.trim();
        const existing = Array.isArray(prev.related_images) ? prev.related_images : [];
        if (existing.includes(item.url)) {
          return { ...prev, related_images: existing.filter((u) => u !== item.url) };
        }
        if (item.url === featureUrl) {
          return prev;
        }
        return { ...prev, related_images: [...existing, item.url] };
      });
    }
  };

  const filteredServerMedia = serverMedia.filter((item) => {
    if (mediaPickerTarget === 'feature' && item.is_video) return false;
    if (serverFolderFilter && item.folder !== serverFolderFilter) return false;
    if (serverSearch.trim()) {
      const q = serverSearch.trim().toLowerCase();
      return item.name.toLowerCase().includes(q) || item.url.toLowerCase().includes(q);
    }
    return true;
  });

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
    const featureUrl = form.image_url.trim();
    const cleanRelated = [...(Array.isArray(form.related_images) ? form.related_images : [])]
      .map((u) => String(u || '').trim())
      .filter((u) => u && u !== featureUrl);
    if (form.is_active && !featureUrl) {
      setError('Active products must include a feature image URL.');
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
        image_url: featureUrl || null,
        related_images: cleanRelated,
        description: form.description.trim(),
        occasions: Array.isArray(form.occasions) ? form.occasions : [],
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
            {row.category?.category_name || 'Category'} • SKU: {row.sku}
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

      <AdminModal
        open={formOpen}
        title={editingId ? 'Edit Product' : 'Add Product'}
        wide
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
              <label htmlFor="prod-cat">Category *</label>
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

            <div className="auth-field admin-field-full">
              <label htmlFor="prod-pic">Feature Image (Upload, Server Uploads, or URL){form.is_active ? ' *' : ''}</label>
              <div className="admin-upload-row">
                <input
                  id="prod-pic"
                  type="text"
                  placeholder="/uploads/products/..."
                  value={form.image_url}
                  onChange={(e) => setForm((p) => ({ ...p, image_url: e.target.value }))}
                />
                <label className="admin-upload-btn">
                  {uploading ? 'Uploading...' : 'Upload Feature'}
                  <input type="file" accept="image/*" hidden onChange={handleFeaturePicUpload} />
                </label>
                <button
                  type="button"
                  className="admin-upload-btn admin-upload-btn-secondary"
                  onClick={() => openServerMediaPicker('feature')}
                >
                  {mediaPickerTarget === 'feature' ? 'Close Server Uploads' : 'Select from Server'}
                </button>
              </div>
              {form.image_url.trim() && (
                <div className="admin-image-preview-grid" aria-label="Feature image preview">
                  <div className="admin-image-preview-item">
                    <img
                      src={resolveMediaUrl(form.image_url)}
                      alt={`${form.product_name || 'Product'} feature preview`}
                      className="admin-image-preview-thumb"
                    />
                    <span className="admin-image-primary-badge">Feature</span>
                    <button
                      type="button"
                      className="admin-image-remove-btn"
                      aria-label="Remove feature image"
                      onClick={handleRemoveFeatureImage}
                    >
                      &times;
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="auth-field admin-field-full">
              <label htmlFor="prod-related-media">Related Images &amp; Video (Max 30s)</label>
              <div className="admin-upload-row">
                <input
                  type="text"
                  placeholder="/uploads/products/... or /uploads/video.mp4"
                  value={relatedUrlInput}
                  onChange={(e) => setRelatedUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddRelatedPath();
                    }
                  }}
                />
                <button
                  type="button"
                  className="admin-upload-btn admin-upload-btn-secondary"
                  onClick={handleAddRelatedPath}
                >
                  Add Path
                </button>
                <label className="admin-upload-btn" htmlFor="prod-related-media">
                  {uploadingRelated ? 'Uploading...' : 'Upload Files'}
                  <input
                    id="prod-related-media"
                    type="file"
                    accept="image/*,video/mp4,video/webm,video/quicktime"
                    multiple
                    hidden
                    onChange={handleRelatedMediaUpload}
                  />
                </label>
                <button
                  type="button"
                  className="admin-upload-btn admin-upload-btn-secondary"
                  onClick={() => openServerMediaPicker('related')}
                >
                  {mediaPickerTarget === 'related' ? 'Close Server Uploads' : 'Select from Server'}
                </button>
              </div>
              {mediaPickerTarget && (
                <div className="admin-server-picker" aria-label="Server uploads media picker">
                  <div className="admin-server-picker-toolbar">
                    <strong>
                      {mediaPickerTarget === 'feature'
                        ? 'Choose Feature Image from Server (/uploads)'
                        : 'Select Related Images / Videos from Server (/uploads)'}
                    </strong>
                    <div className="admin-server-picker-filters">
                      <select
                        aria-label="Filter uploads folder"
                        value={serverFolderFilter}
                        onChange={(e) => setServerFolderFilter(e.target.value)}
                      >
                        <option value="">All folders</option>
                        <option value="root">/uploads (root)</option>
                        {serverFolders.map((folder) => (
                          <option key={folder} value={folder}>
                            /uploads/{folder}
                          </option>
                        ))}
                      </select>
                      <input
                        type="search"
                        placeholder="Search filename..."
                        value={serverSearch}
                        onChange={(e) => setServerSearch(e.target.value)}
                      />
                      <button
                        type="button"
                        className="admin-upload-btn admin-upload-btn-secondary"
                        onClick={loadServerMediaList}
                        disabled={loadingServerMedia}
                      >
                        {loadingServerMedia ? 'Refreshing...' : 'Refresh'}
                      </button>
                    </div>
                  </div>
                  {loadingServerMedia ? (
                    <p className="admin-server-picker-empty">Loading files from /uploads...</p>
                  ) : filteredServerMedia.length === 0 ? (
                    <p className="admin-server-picker-empty">
                      No matching media files found in /uploads. Upload files via WinSCP or the Upload button above.
                    </p>
                  ) : (
                    <div className="admin-server-picker-grid">
                      {filteredServerMedia.slice(0, 60).map((item) => {
                        const isSelected =
                          mediaPickerTarget === 'feature'
                            ? form.image_url.trim() === item.url
                            : (form.related_images || []).includes(item.url);
                        return (
                          <button
                            key={item.url}
                            type="button"
                            className={`admin-server-picker-card${isSelected ? ' is-selected' : ''}`}
                            onClick={() => handlePickServerMedia(item)}
                            title={item.url}
                          >
                            {item.is_video ? (
                              <video
                                src={resolveMediaUrl(item.url)}
                                className="admin-server-picker-thumb"
                                muted
                                playsInline
                                preload="metadata"
                              />
                            ) : (
                              <img
                                src={resolveMediaUrl(item.url)}
                                alt={item.name}
                                className="admin-server-picker-thumb"
                                loading="lazy"
                              />
                            )}
                            <span className="admin-server-picker-name">{item.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
              {form.related_images?.length > 0 && (
                <div className="admin-image-preview-grid" aria-label="Uploaded related media">
                  {form.related_images.map((mediaUrl, idx) => {
                    const isVideo = isVideoMediaUrl(mediaUrl);
                    return (
                      <div key={`${mediaUrl}-${idx}`} className="admin-image-preview-item">
                        {isVideo ? (
                          <video
                            src={resolveMediaUrl(mediaUrl)}
                            className="admin-image-preview-thumb"
                            muted
                            playsInline
                            preload="metadata"
                          />
                        ) : (
                          <img
                            src={resolveMediaUrl(mediaUrl)}
                            alt={`${form.product_name || 'Product'} related ${idx + 1}`}
                            className="admin-image-preview-thumb"
                          />
                        )}
                        {isVideo && <span className="admin-image-primary-badge">Video</span>}
                        <button
                          type="button"
                          className="admin-image-remove-btn"
                          aria-label={`Remove related media ${idx + 1}`}
                          onClick={() => handleRemoveRelatedMedia(idx)}
                        >
                          &times;
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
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
              <label className="admin-checkbox-label">
                <input
                  type="checkbox"
                  checked={(form.occasions || []).includes('new_arrival')}
                  onChange={(e) =>
                    setForm((p) => {
                      const next = (p.occasions || []).filter(
                        (o) => o !== 'new_arrival' && (e.target.checked ? o !== 'festive' : true)
                      );
                      if (e.target.checked) next.push('new_arrival');
                      return { ...p, occasions: next };
                    })
                  }
                />
                <span>New Arrival</span>
              </label>
              <label className="admin-checkbox-label">
                <input
                  type="checkbox"
                  checked={(form.occasions || []).includes('festive')}
                  onChange={(e) =>
                    setForm((p) => {
                      const next = (p.occasions || []).filter(
                        (o) => o !== 'festive' && (e.target.checked ? o !== 'new_arrival' : true)
                      );
                      if (e.target.checked) next.push('festive');
                      return { ...p, occasions: next };
                    })
                  }
                />
                <span>Festive Edit</span>
              </label>
            </div>

            <button type="submit" className="btn-primary-espresso" disabled={saving || uploading}>
              {saving ? 'Saving...' : editingId ? 'Update Product' : 'Create Product'}
            </button>
          </div>
        </form>
      </AdminModal>

      {loading ? (
        <p className="admin-loading-note">Loading products...</p>
      ) : (
        <AdminDataTable
          columns={columns}
          rows={products}
          searchFields={['product_id', 'product_name', 'sku', 'category.category_name', 'fabric', 'color']}
          emptyText="No data available in table"
        />
      )}
    </div>
  );
}
