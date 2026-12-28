import React, { useCallback, useEffect, useState } from 'react';
import AdminModal from './AdminModal';
import { storeService } from '../../services/storeService';
import { resolveMediaUrl } from '../../services/apiClient';

const EMPTY_FORM = {
  heading: '',
  subtitle: '',
  description: '',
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
    setPickerOpen(false);
    setModalOpen(true);
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const url = await storeService.uploadImage(file);
      setForm((prev) => ({ ...prev, image_url: url }));
      setNotice({ type: 'success', text: 'Slide image uploaded.' });
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Image upload failed.' });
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
    if (!form.heading.trim()) {
      setNotice({ type: 'error', text: 'Slide heading is required.' });
      return;
    }
    if (!form.image_url.trim()) {
      setNotice({ type: 'error', text: 'Slide image is required.' });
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
      setNotice({ type: 'error', text: err?.message || 'Could not save slide.' });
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
                <th>Heading &amp; Subtitle</th>
                <th>CTA</th>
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
                    <img
                      src={resolveMediaUrl(slide.image_url)}
                      alt={slide.heading}
                      className="admin-events__thumb"
                    />
                  </td>
                  <td>
                    <strong>{slide.heading}</strong>
                    {slide.subtitle && <div className="admin-events__sub">{slide.subtitle}</div>}
                  </td>
                  <td>
                    {slide.cta_text ? (
                      <>
                        <span>{slide.cta_text}</span>
                        {slide.cta_url && <div className="admin-events__sub">{slide.cta_url}</div>}
                      </>
                    ) : (
                      '—'
                    )}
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
          <div className="admin-form-grid">
            <div className="auth-field admin-field-full">
              <label htmlFor="sandook-heading">Slide Heading *</label>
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
              <label htmlFor="sandook-subtitle">Subtitle / Tagline</label>
              <input
                id="sandook-subtitle"
                type="text"
                value={form.subtitle}
                onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
                placeholder="A Treasure of Tradition, Delivered to Your Doorstep."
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

            <div className="auth-field">
              <label htmlFor="sandook-cta-text">CTA Button Text</label>
              <input
                id="sandook-cta-text"
                type="text"
                value={form.cta_text}
                onChange={(e) => setForm((p) => ({ ...p, cta_text: e.target.value }))}
                placeholder="Discover Our Story"
              />
            </div>

            <div className="auth-field">
              <label htmlFor="sandook-cta-url">CTA Destination URL</label>
              <input
                id="sandook-cta-url"
                type="text"
                value={form.cta_url}
                onChange={(e) => setForm((p) => ({ ...p, cta_url: e.target.value }))}
                placeholder="/our-story or https://..."
              />
            </div>

            <div className="auth-field admin-field-full">
              <label htmlFor="sandook-image-url">Slide Image (WebP Landscape Recommended) *</label>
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
                  {uploadingImage ? 'Uploading...' : 'Upload Image'}
                  <input
                    id="sandook-image-file"
                    type="file"
                    accept="image/*"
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
                          if (item.is_video) return false;
                          if (serverFolderFilter === 'root' && item.folder) return false;
                          if (serverFolderFilter && serverFolderFilter !== 'root' && item.folder !== serverFolderFilter) {
                            return false;
                          }
                          return true;
                        })
                        .slice(0, 60)
                        .map((item) => (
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
                            <img
                              src={resolveMediaUrl(item.url)}
                              alt={item.name}
                              className="admin-server-picker-thumb"
                              loading="lazy"
                            />
                            <span className="admin-server-picker-name">{item.name}</span>
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              )}

              {form.image_url.trim() && (
                <div className="admin-image-preview-grid" aria-label="Slide image preview">
                  <div className="admin-image-preview-item">
                    <img
                      src={resolveMediaUrl(form.image_url)}
                      alt="Sandook slide preview"
                      className="admin-image-preview-thumb"
                    />
                    <span className="admin-image-primary-badge">Slide</span>
                  </div>
                </div>
              )}
            </div>

            <div className="auth-field admin-field-full">
              <label className="admin-events__inline-check">
                <input
                  type="checkbox"
                  checked={form.is_published}
                  onChange={(e) => setForm((p) => ({ ...p, is_published: e.target.checked }))}
                />
                Publish on homepage immediately
              </label>
            </div>
          </div>

          <div className="admin-form-actions">
            <button
              type="button"
              className="btn-secondary-outline"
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
