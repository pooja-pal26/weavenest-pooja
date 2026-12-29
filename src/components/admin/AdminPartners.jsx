import React, { useCallback, useEffect, useState } from 'react';
import { storeService } from '../../services/storeService';
import { resolveMediaUrl } from '../../services/apiClient';

const ASSOCIATION_TYPES = ['Client', 'Partner', 'Collaborator'];

const EMPTY_FORM = {
  name: '',
  association_type: 'Partner',
  logo_url: '',
  description: '',
  website_url: '',
  is_published: false,
};

function isValidHttpUrl(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function AdminPartners({ createTrigger = 0 }) {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState({ type: '', text: '' });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Server picker state
  const [logoPickerOpen, setLogoPickerOpen] = useState(false);
  const [serverMedia, setServerMedia] = useState([]);
  const [serverFolders, setServerFolders] = useState([]);
  const [serverFolderFilter, setServerFolderFilter] = useState('');
  const [loadingServerMedia, setLoadingServerMedia] = useState(false);

  const loadPartners = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await storeService.fetchAdminPartners();
      setPartners(rows);
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Failed to load clients & partners.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPartners();
  }, [loadPartners]);

  useEffect(() => {
    if (!createTrigger) return;
    openCreate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createTrigger]);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setLogoPickerOpen(false);
    setModalOpen(true);
  }

  function openEdit(item) {
    setEditingId(item.partner_id);
    setForm({
      name: item.name || '',
      association_type: item.association_type || 'Partner',
      logo_url: item.logo_url || '',
      description: item.description || '',
      website_url: item.website_url || '',
      is_published: Boolean(item.is_published),
    });
    setFormError('');
    setLogoPickerOpen(false);
    setModalOpen(true);
  }

  async function openLogoServerPicker() {
    const next = !logoPickerOpen;
    setLogoPickerOpen(next);
    if (next && serverMedia.length === 0) {
      setLoadingServerMedia(true);
      try {
        const { files, folders } = await storeService.listUploadedMedia();
        setServerMedia(files || []);
        setServerFolders(folders || []);
        if ((folders || []).includes('clients')) {
          setServerFolderFilter('clients');
        }
      } catch (err) {
        setNotice({ type: 'error', text: err?.message || 'Failed to load server uploads.' });
      } finally {
        setLoadingServerMedia(false);
      }
    }
  }

  async function handleLogoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!String(file.type || '').startsWith('image/')) {
      setFormError('Please select a valid image file (PNG, JPG, WebP, SVG).');
      e.target.value = '';
      return;
    }
    setUploadingLogo(true);
    setFormError('');
    try {
      const url = await storeService.uploadImage(file);
      setForm((prev) => ({ ...prev, logo_url: url }));
      setNotice({ type: 'success', text: 'Logo uploaded.' });
    } catch (err) {
      setFormError(err?.message || 'Logo upload failed. Please try a smaller file.');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim()) {
      setFormError('Client or organization name is required.');
      return;
    }
    if (!isValidHttpUrl(form.website_url)) {
      setFormError('Website URL must start with http:// or https://.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      association_type: form.association_type,
      logo_url: form.logo_url.trim() || null,
      description: form.description.trim() || null,
      website_url: form.website_url.trim() || null,
      is_published: Boolean(form.is_published),
    };

    setSaving(true);
    try {
      if (editingId) {
        await storeService.updateAdminPartner(editingId, payload);
        setNotice({ type: 'success', text: 'Client/partner updated.' });
      } else {
        await storeService.createAdminPartner({
          ...payload,
          display_order: partners.length + 1,
        });
        setNotice({ type: 'success', text: 'Client/partner added.' });
      }
      setModalOpen(false);
      await loadPartners();
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Could not save entry.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(item) {
    try {
      await storeService.togglePartnerPublish(item.partner_id, !item.is_published);
      setNotice({
        type: 'success',
        text: !item.is_published ? 'Entry published.' : 'Entry unpublished.',
      });
      await loadPartners();
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Could not update publish status.' });
    }
  }

  async function handleMove(index, direction) {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= partners.length) return;
    const next = [...partners];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    try {
      const updated = await storeService.reorderAdminPartners(next.map((p) => p.partner_id));
      setPartners(updated);
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Could not reorder logos.' });
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await storeService.deleteAdminPartner(item.partner_id);
      setNotice({ type: 'success', text: 'Entry deleted.' });
      await loadPartners();
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Could not delete entry.' });
    }
  }

  return (
    <div className="admin-events">
      <div className="admin-events__toolbar">
        <div className="admin-events__sub">
          Manage clients, partners, and collaborators displayed on the homepage.
        </div>
        <div className="admin-events__actions">
          <button type="button" className="admin-events__btn admin-events__btn--primary" onClick={openCreate}>
            + Add Client / Partner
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
        <div className="admin-events__empty">Loading clients &amp; partners...</div>
      ) : partners.length === 0 ? (
        <div className="admin-events__empty">
          No clients or partners added yet. Click <strong>+ Add Client / Partner</strong> to add your first entry.
        </div>
      ) : (
        <div className="admin-events__table-wrap">
          <table className="admin-events__table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Logo</th>
                <th>Organization</th>
                <th>Type</th>
                <th>Website</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {partners.map((item, idx) => (
                <tr key={item.partner_id}>
                  <td>
                    <div className="admin-events__gallery-btns">
                      <button type="button" disabled={idx === 0} onClick={() => handleMove(idx, -1)} title="Move up">
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={idx === partners.length - 1}
                        onClick={() => handleMove(idx, 1)}
                        title="Move down"
                      >
                        ↓
                      </button>
                    </div>
                  </td>
                  <td>
                    {item.logo_url ? (
                      <img
                        src={resolveMediaUrl(item.logo_url)}
                        alt={item.name}
                        className="admin-partners__logo-thumb"
                      />
                    ) : (
                      <div className="admin-events__thumb admin-events__thumb--empty">No Logo</div>
                    )}
                  </td>
                  <td>
                    <strong>{item.name}</strong>
                    {item.description && <div className="admin-events__sub">{item.description}</div>}
                  </td>
                  <td>{item.association_type}</td>
                  <td>
                    {item.website_url ? (
                      <a href={item.website_url} target="_blank" rel="noopener noreferrer" className="admin-events__link-btn">
                        Visit
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`admin-events__status ${item.is_published ? 'is-published' : 'is-draft'}`}
                      onClick={() => handleTogglePublish(item)}
                    >
                      {item.is_published ? 'Published' : 'Draft'}
                    </button>
                  </td>
                  <td>
                    <div className="admin-events__row-actions">
                      <button type="button" onClick={() => openEdit(item)}>Edit</button>
                      <button type="button" className="is-danger" onClick={() => handleDelete(item)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="admin-events__modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="admin-events__modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-events__modal-head">
              <h3>{editingId ? 'Edit Client / Partner' : 'Add Client / Partner'}</h3>
              <button type="button" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSave} className="admin-events__form">
              {formError && (
                <p className="auth-error-msg admin-error-box" role="alert">
                  {formError}
                </p>
              )}
              <label>
                Client / Organization Name *
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Enter organization name"
                />
              </label>

              <label>
                Association Type *
                <select
                  value={form.association_type}
                  onChange={(e) => setForm((p) => ({ ...p, association_type: e.target.value }))}
                >
                  {ASSOCIATION_TYPES.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </label>

              <div className="admin-events__cover-row">
                <label>
                  Upload Logo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    disabled={uploadingLogo}
                  />
                </label>
                <button
                  type="button"
                  className="admin-upload-btn admin-upload-btn-secondary"
                  onClick={openLogoServerPicker}
                >
                  {logoPickerOpen ? 'Close Server Uploads' : 'Select from Server'}
                </button>
                {uploadingLogo && <span className="admin-events__sub">Uploading logo...</span>}
                {form.logo_url && (
                  <img
                    src={resolveMediaUrl(form.logo_url)}
                    alt="Logo preview"
                    className="admin-partners__logo-preview"
                  />
                )}
              </div>

              {logoPickerOpen && (
                <div className="admin-server-picker" aria-label="Server uploads logo picker">
                  <div className="admin-server-picker-toolbar">
                    <strong>Choose Logo from Server (/uploads)</strong>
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
                            className={`admin-server-picker-card${form.logo_url === item.url ? ' is-selected' : ''}`}
                            onClick={() => {
                              setForm((p) => ({ ...p, logo_url: item.url }));
                              setLogoPickerOpen(false);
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

              <label>
                Short Description
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Brief note about the collaboration or relationship"
                />
              </label>

              <label>
                Website URL (Optional)
                <input
                  type="text"
                  value={form.website_url}
                  onChange={(e) => setForm((p) => ({ ...p, website_url: e.target.value }))}
                  placeholder="https://example.com"
                />
              </label>

              <label className="admin-events__inline-check">
                <input
                  type="checkbox"
                  checked={form.is_published}
                  onChange={(e) => setForm((p) => ({ ...p, is_published: e.target.checked }))}
                />
                Publish on homepage
              </label>

              <div className="admin-events__modal-foot">
                <button type="button" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="admin-events__btn--primary" disabled={saving || uploadingLogo}>
                  {saving ? 'Saving...' : editingId ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
