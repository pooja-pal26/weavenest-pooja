import React, { useEffect, useState } from 'react';
import { storeService } from '../../services/storeService';
import { resolveMediaUrl } from '../../services/apiClient';
import AdminDataTable from './AdminDataTable';
import AdminModal from './AdminModal';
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

const isVideoMediaUrl = (url) => /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(String(url || '').trim());

export default function AdminSliders({ createTrigger = 0 }) {
  const [sliders, setSliders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [mediaPickerTarget, setMediaPickerTarget] = useState(null);
  const [serverMedia, setServerMedia] = useState([]);
  const [serverFolders, setServerFolders] = useState([]);
  const [serverFolderFilter, setServerFolderFilter] = useState('');
  const [serverSearch, setServerSearch] = useState('');
  const [loadingServerMedia, setLoadingServerMedia] = useState(false);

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
      setMediaPickerTarget(null);
      setServerSearch('');
      setServerFolderFilter('');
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
    setMediaPickerTarget(null);
    setServerSearch('');
    setServerFolderFilter('');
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
      const isVideo = Boolean(file.type?.startsWith('video/') || isVideoMediaUrl(file.name));
      const url = await storeService.uploadImage(file);
      setForm((prev) => ({
        ...prev,
        mediaUrl: url,
        mediaType: isVideo || isVideoMediaUrl(url) ? 'video' : 'image',
      }));
    } catch (err) {
      setError(err?.message || 'Media upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleThumbUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type?.startsWith('video/') || isVideoMediaUrl(file.name)) {
      setError('Thumbnail must be an image file, not a video.');
      e.target.value = '';
      return;
    }
    setUploadingThumb(true);
    setError('');
    try {
      const url = await storeService.uploadImage(file);
      setForm((prev) => ({ ...prev, thumbnailUrl: url }));
    } catch (err) {
      setError(err?.message || 'Thumbnail upload failed.');
    } finally {
      setUploadingThumb(false);
      e.target.value = '';
    }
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
    if (mediaPickerTarget === 'thumbnail') {
      if (item.is_video) {
        setError('Thumbnail must be an image file, not a video.');
        return;
      }
      setForm((prev) => ({ ...prev, thumbnailUrl: item.url }));
      setMediaPickerTarget(null);
      return;
    }
    if (mediaPickerTarget === 'media') {
      const isVideo = Boolean(item.is_video || isVideoMediaUrl(item.url));
      setForm((prev) => ({
        ...prev,
        mediaUrl: item.url,
        mediaType: isVideo ? 'video' : 'image',
      }));
      setMediaPickerTarget(null);
    }
  };

  const filteredServerMedia = serverMedia.filter((item) => {
    if (mediaPickerTarget === 'thumbnail' && item.is_video) return false;
    if (serverFolderFilter && item.folder !== serverFolderFilter) return false;
    if (serverSearch.trim()) {
      const q = serverSearch.trim().toLowerCase();
      return item.name.toLowerCase().includes(q) || item.url.toLowerCase().includes(q);
    }
    return true;
  });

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

      <AdminModal
        open={formOpen}
        title={editingId ? 'Edit Home Slider' : 'Add Home Slider'}
        onClose={() => {
          setFormOpen(false);
          setEditingId(null);
          setMediaPickerTarget(null);
        }}
      >
        <form className="admin-crud-form is-in-modal" onSubmit={handleFormSubmit}>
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

            <div className="auth-field admin-field-full">
              <label htmlFor="sld-media">Media URL / Image or Video Upload *</label>
              <div className="admin-upload-row">
                <input
                  id="sld-media"
                  type="text"
                  placeholder="Paste URL, upload image/video, or select from server"
                  value={form.mediaUrl}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((p) => ({
                      ...p,
                      mediaUrl: val,
                      mediaType: isVideoMediaUrl(val) ? 'video' : p.mediaType,
                    }));
                  }}
                />
                <label className="admin-upload-btn" htmlFor="sld-media-upload">
                  {uploading ? 'Uploading...' : 'Upload Media'}
                  <input
                    id="sld-media-upload"
                    type="file"
                    accept="image/*,video/mp4,video/webm,video/quicktime,video/x-m4v"
                    hidden
                    onChange={handlePicUpload}
                  />
                </label>
                <button
                  type="button"
                  className="admin-upload-btn admin-upload-btn-secondary"
                  onClick={() => openServerMediaPicker('media')}
                >
                  {mediaPickerTarget === 'media' ? 'Close Server Uploads' : 'Select from Server'}
                </button>
              </div>
              {form.mediaUrl.trim() && (
                <div className="admin-image-preview-grid" aria-label="Slider media preview">
                  <div className="admin-image-preview-item">
                    {form.mediaType === 'video' || isVideoMediaUrl(form.mediaUrl) ? (
                      <video
                        src={resolveMediaUrl(form.mediaUrl)}
                        controls
                        muted
                        playsInline
                        preload="metadata"
                      />
                    ) : (
                      <img src={resolveMediaUrl(form.mediaUrl)} alt={form.title || 'Slider preview'} />
                    )}
                    {(form.mediaType === 'video' || isVideoMediaUrl(form.mediaUrl)) && (
                      <span className="admin-image-primary-badge">Video</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {form.mediaType === 'video' && (
              <div className="auth-field admin-field-full">
                <label htmlFor="sld-thumb">Video Poster / Thumbnail Image (Optional)</label>
                <div className="admin-upload-row">
                  <input
                    id="sld-thumb"
                    type="text"
                    placeholder="Optional poster image URL for video"
                    value={form.thumbnailUrl}
                    onChange={(e) => setForm((p) => ({ ...p, thumbnailUrl: e.target.value }))}
                  />
                  <label className="admin-upload-btn" htmlFor="sld-thumb-upload">
                    {uploadingThumb ? 'Uploading...' : 'Upload Thumbnail'}
                    <input
                      id="sld-thumb-upload"
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={handleThumbUpload}
                    />
                  </label>
                  <button
                    type="button"
                    className="admin-upload-btn admin-upload-btn-secondary"
                    onClick={() => openServerMediaPicker('thumbnail')}
                  >
                    {mediaPickerTarget === 'thumbnail' ? 'Close Server Uploads' : 'Select from Server'}
                  </button>
                </div>
              </div>
            )}

            {mediaPickerTarget && (
              <div className="auth-field admin-field-full">
                <div className="admin-server-picker" aria-label="Server uploads media picker">
                  <div className="admin-server-picker-toolbar">
                    <strong>
                      {mediaPickerTarget === 'thumbnail'
                        ? 'Choose Video Thumbnail from Server (/uploads)'
                        : 'Select Slide Image or Video from Server (/uploads)'}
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
                          mediaPickerTarget === 'thumbnail'
                            ? form.thumbnailUrl.trim() === item.url
                            : form.mediaUrl.trim() === item.url;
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
              </div>
            )}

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
            <button type="submit" className="btn-primary-espresso" disabled={saving || uploading || uploadingThumb}>
              {saving ? 'Saving...' : editingId ? 'Update Slider' : 'Create Slider'}
            </button>
          </div>
        </form>
      </AdminModal>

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
