import React, { useCallback, useEffect, useState } from 'react';
import AdminModal from './AdminModal';
import { storeService } from '../../services/storeService';
import { resolveMediaUrl } from '../../services/apiClient';

function isVideoMediaUrl(url) {
  return /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(String(url || '').trim());
}

const EMPTY_FORM = {
  heading: 'Sandook by WeaveNest',
  subtitle: 'A Treasure of Tradition, Delivered to Your Doorstep.',
  description:
    'A timeless treasure of Indian craftsmanship, bringing generations of handloom heritage and exquisite sarees to your doorstep.',
  image_url: '',
  cta_text: 'Discover Our Story',
  cta_url: '/our-story',
  is_published: true,
};

export default function AdminSandook({ createTrigger = 0 }) {
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState({ type: '', text: '' });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Server picker state
  const [pickerOpen, setPickerOpen] = useState(false);
  const [serverMedia, setServerMedia] = useState([]);
  const [serverFolders, setServerFolders] = useState([]);
  const [serverFolderFilter, setServerFolderFilter] = useState('');
  const [loadingServerMedia, setLoadingServerMedia] = useState(false);

  const loadSlides = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await storeService.fetchAdminSandookSlides();
      setSlides(rows);
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Failed to load Sandook slides.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSlides();
  }, [loadSlides]);

  const openCreate = useCallback(() => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setPickerOpen(false);
    setModalOpen(true);
  }, []);

  useEffect(() => {
    if (!createTrigger) return;
    openCreate();
  }, [createTrigger, openCreate]);

  function openEdit(slide) {
    setEditingId(slide.slide_id);
    setForm({
      heading: slide.heading || '',
      subtitle: slide.subtitle || '',
      description: slide.description || '',
      image_url: slide.image_url || '',
      cta_text: slide.cta_text || '',
      cta_url: slide.cta_url || '',
      is_published: Boolean(slide.is_published),
    });
    setFormError('');
    setPickerOpen(false);
    setModalOpen(true);
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setFormError('');
    try {
      const url = await storeService.uploadImage(file);
      setForm((prev) => ({ ...prev, image_url: url }));
      setNotice({ type: 'success', text: 'Slide media uploaded.' });
    } catch (err) {
      setFormError(err?.message || 'Media upload failed. Please try a smaller file.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  }

  async function openServerPicker() {
    const next = !pickerOpen;
    setPickerOpen(next);
    if (next && serverMedia.length === 0) {
      setLoadingServerMedia(true);
      try {
        const { files, folders } = await storeService.listUploadedMedia();
        setServerMedia(files || []);
        setServerFolders(folders || []);
        if ((folders || []).includes('sandook')) {
          setServerFolderFilter('sandook');
        }
      } catch (err) {
        setNotice({ type: 'error', text: err?.message || 'Failed to load server uploads.' });
      } finally {
        setLoadingServerMedia(false);
      }
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setFormError('');
    if (!form.heading.trim()) {
      setFormError('Slide heading is required.');
      return;
    }
    if (!form.image_url.trim()) {
      setFormError('Slide image or video is required.');
      return;
    }

    const payload = {
      heading: form.heading.trim(),
      subtitle: form.subtitle.trim() || null,
      description: form.description.trim() || null,
      image_url: form.image_url.trim(),
      cta_text: form.cta_text.trim() || null,
      cta_url: form.cta_url.trim() || null,
      is_published: Boolean(form.is_published),
    };

    setSaving(true);
    try {
      if (editingId) {
        await storeService.updateAdminSandookSlide(editingId, payload);
        setNotice({ type: 'success', text: 'Sandook slide updated.' });
      } else {
        await storeService.createAdminSandookSlide({
          ...payload,
          display_order: slides.length + 1,
        });
        setNotice({ type: 'success', text: 'Sandook slide added.' });
      }
      setModalOpen(false);
      await loadSlides();
    } catch (err) {
      setFormError(err?.message || 'Could not save slide.');
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(slide) {
    try {
      await storeService.toggleSandookSlidePublish(slide.slide_id, !slide.is_published);
      setNotice({
        type: 'success',
        text: !slide.is_published ? 'Slide published.' : 'Slide unpublished.',
      });
      await loadSlides();
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Could not update publish status.' });
    }
  }

  async function handleMove(index, direction) {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= slides.length) return;
    const next = [...slides];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    try {
      const updated = await storeService.reorderAdminSandookSlides(next.map((s) => s.slide_id));
      setSlides(updated);
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Could not reorder slides.' });
    }
  }

  async function handleDelete(slide) {
    if (!window.confirm(`Delete slide "${slide.heading}"?`)) return;
    try {
      await storeService.deleteAdminSandookSlide(slide.slide_id);
      setNotice({ type: 'success', text: 'Slide deleted.' });
      await loadSlides();
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Could not delete slide.' });
    }
  }

  return (
    <div className="admin-events">
      <div className="admin-events__toolbar">
        <div className="admin-events__sub">
          Manage slides for the &ldquo;Sandook by WeaveNest&rdquo; homepage section (recommend WebP landscape images).
        </div>
        <div className="admin-events__actions">
          <button type="button" className="admin-events__btn admin-events__btn--primary" onClick={openCreate}>
            + Add Sandook Slide
          </button>
        </div>
      </div>

      {notice.text && (
        <div className={`admin-events__notice admin-events__notice--${notice.type || 'info'}`}>
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice({ type: '', text: '' })} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}

      {loading ? (
        <div className="admin-events__empty">Loading Sandook slides...</div>
      ) : slides.length === 0 ? (
        <div className="admin-events__empty">
          No Sandook slides added yet. Click <strong>+ Add Sandook Slide</strong> to create your first slide.
        </div>
      ) : (
        <div className="admin-events__table-wrap">
          <table className="admin-events__table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Image</th>
                  <th>Title &amp; Description</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {slides.map((slide, idx) => (
                  <tr key={slide.slide_id}>
                    <td>
                      <div className="admin-events__gallery-btns">
                        <button type="button" disabled={idx === 0} onClick={() => handleMove(idx, -1)} title="Move up">
                          ↑
                        </button>
                        <button
                          type="button"
                          disabled={idx === slides.length - 1}
                          onClick={() => handleMove(idx, 1)}
                          title="Move down"
                        >
                          ↓
                        </button>
                      </div>
                    </td>
                    <td>
                      {isVideoMediaUrl(slide.image_url) ? (
                        <video
                          src={resolveMediaUrl(slide.image_url)}
                          className="admin-events__thumb"
                          muted
                          preload="metadata"
                        />
                      ) : (
                        <img
                          src={resolveMediaUrl(slide.image_url)}
                          alt={slide.heading}
                          className="admin-events__thumb"
                        />
                      )}
                    </td>
                    <td>
                      <strong>{slide.heading}</strong>
                      {slide.description && <div className="admin-events__sub">{slide.description}</div>}
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`admin-events__status ${slide.is_published ? 'is-published' : 'is-draft'}`}
                        onClick={() => handleTogglePublish(slide)}
                      >
                        {slide.is_published ? 'Published' : 'Draft'}
                      </button>
                    </td>
                    <td>
                      <div className="admin-events__row-actions">
                        <button type="button" onClick={() => openEdit(slide)}>Edit</button>
                        <button type="button" className="is-danger" onClick={() => handleDelete(slide)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
          </table>
        </div>
      )}

      <AdminModal
        open={modalOpen}
        title={editingId ? 'Edit Sandook Slide' : 'Add Sandook Slide'}
        wide
        onClose={() => !saving && setModalOpen(false)}
      >
        <form className="admin-crud-form is-in-modal" onSubmit={handleSave}>
          {formError && (
            <p className="auth-error-msg admin-error-box" role="alert">
              {formError}
            </p>
          )}
          <div className="admin-form-grid">
            <div className="auth-field admin-field-full">
              <label htmlFor="sandook-heading">Title *</label>
              <input
                id="sandook-heading"
                type="text"
                required
                value={form.heading}
                onChange={(e) => setForm((p) => ({ ...p, heading: e.target.value }))}
                placeholder="Sandook by WeaveNest"
              />
            </div>

            <div className="auth-field admin-field-full">
              <label htmlFor="sandook-description">Description</label>
              <textarea
                id="sandook-description"
                rows={3}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Describe the heritage story or ritual featured on this slide"
              />
            </div>

            <div className="auth-field admin-field-full">
              <label htmlFor="sandook-image-url">Slide Image or Video (WebP / MP4) *</label>
              <div className="admin-upload-row">
                <input
                  id="sandook-image-url"
                  type="text"
                  value={form.image_url}
                  onChange={(e) => setForm((p) => ({ ...p, image_url: e.target.value }))}
                  placeholder="/uploads/sandook/..."
                  required
                />
                <label className="admin-upload-btn" htmlFor="sandook-image-file">
                  {uploadingImage ? 'Uploading...' : 'Upload Image / Video'}
                  <input
                    id="sandook-image-file"
                    type="file"
                    accept="image/*,video/mp4,video/webm,video/quicktime"
                    hidden
                    onChange={handleImageUpload}
                    disabled={uploadingImage}
                  />
                </label>
                <button
                  type="button"
                  className="admin-upload-btn admin-upload-btn-secondary"
                  onClick={openServerPicker}
                >
                  {pickerOpen ? 'Close Server Uploads' : 'Select from Server'}
                </button>
              </div>

              {pickerOpen && (
                <div className="admin-server-picker" aria-label="Server uploads Sandook image picker">
                  <div className="admin-server-picker-toolbar">
                    <strong>Choose Slide Image from Server (/uploads)</strong>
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
                    </div>
                  </div>
                  {loadingServerMedia ? (
                    <p className="admin-server-picker-empty">Loading files from /uploads...</p>
                  ) : (
                    <div className="admin-server-picker-grid">
                      {serverMedia
                        .filter((item) => {
                          if (serverFolderFilter === 'root' && item.folder) return false;
                          if (serverFolderFilter && serverFolderFilter !== 'root' && item.folder !== serverFolderFilter) {
                            return false;
                          }
                          return true;
                        })
                        .slice(0, 60)
                        .map((item) => {
                          const isVid = item.is_video || isVideoMediaUrl(item.url);
                          return (
                            <button
                              key={item.url}
                              type="button"
                              className={`admin-server-picker-card${form.image_url === item.url ? ' is-selected' : ''}`}
                              onClick={() => {
                                setForm((p) => ({ ...p, image_url: item.url }));
                                setPickerOpen(false);
                              }}
                              title={item.url}
                            >
                              {isVid ? (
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

              {form.image_url.trim() && (
                <div className="admin-image-preview-grid" aria-label="Slide media preview">
                  <div className="admin-image-preview-item">
                    {isVideoMediaUrl(form.image_url) ? (
                      <video
                        src={resolveMediaUrl(form.image_url)}
                        className="admin-image-preview-thumb"
                        muted
                        controls
                        preload="metadata"
                      />
                    ) : (
                      <img
                        src={resolveMediaUrl(form.image_url)}
                        alt="Sandook slide preview"
                        className="admin-image-preview-thumb"
                      />
                    )}
                    <span className="admin-image-primary-badge">
                      {isVideoMediaUrl(form.image_url) ? 'Video' : 'Slide'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="admin-form-checks admin-field-full">
              <label className="admin-checkbox-label">
                <input
                  type="checkbox"
                  checked={form.is_published}
                  onChange={(e) => setForm((p) => ({ ...p, is_published: e.target.checked }))}
                />
                <span>Publish on homepage immediately</span>
              </label>
            </div>
          </div>

          <div
            className="admin-form-actions"
            style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}
          >
            <button
              type="button"
              className="admin-upload-btn admin-upload-btn-secondary"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary-espresso"
              disabled={saving || uploadingImage}
            >
              {saving ? 'Saving...' : editingId ? 'Update Slide' : 'Create Slide'}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
