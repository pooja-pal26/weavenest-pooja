import React, { useCallback, useEffect, useMemo, useState } from 'react';
import AdminModal from './AdminModal';
import { storeService } from '../../services/storeService';
import { resolveMediaUrl } from '../../services/apiClient';

function isVideoMediaUrl(url) {
  return /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(String(url || '').trim());
}

export default function AdminGallery({ createTrigger = 0 }) {
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(''); // '' = All Events
  const [mediaTypeFilter, setMediaTypeFilter] = useState('all'); // 'all' | 'image' | 'video'
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState({ type: '', text: '' });

  // Modal state (matches AdminProducts media upload + server picker pattern)
  const [modalOpen, setModalOpen] = useState(false);
  const [targetEventId, setTargetEventId] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [queuedUrls, setQueuedUrls] = useState([]);
  const [formError, setFormError] = useState('');
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [saving, setSaving] = useState(false);

  // Server uploads picker state
  const [serverPickerOpen, setServerPickerOpen] = useState(false);
  const [serverMedia, setServerMedia] = useState([]);
  const [serverFolders, setServerFolders] = useState([]);
  const [serverFolderFilter, setServerFolderFilter] = useState('');
  const [serverSearch, setServerSearch] = useState('');
  const [loadingServerMedia, setLoadingServerMedia] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await storeService.fetchAdminEvents();
      setEvents(rows);
      setTargetEventId((prev) => {
        if (prev && rows.some((ev) => String(ev.event_id) === String(prev))) return prev;
        return rows[0] ? String(rows[0].event_id) : '';
      });
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Failed to load events for gallery.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const openModal = useCallback(() => {
    setTargetEventId((prev) => selectedEventId || prev || (events[0] ? String(events[0].event_id) : ''));
    setUrlInput('');
    setQueuedUrls([]);
    setFormError('');
    setServerPickerOpen(false);
    setModalOpen(true);
  }, [events, selectedEventId]);

  useEffect(() => {
    if (!createTrigger) return;
    openModal();
  }, [createTrigger, openModal]);

  const loadServerMediaList = async () => {
    setLoadingServerMedia(true);
    try {
      const { files, folders } = await storeService.listUploadedMedia();
      setServerMedia(files || []);
      setServerFolders(folders || []);
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Failed to load server uploads.' });
    } finally {
      setLoadingServerMedia(false);
    }
  };

  const toggleServerPicker = async () => {
    const next = !serverPickerOpen;
    setServerPickerOpen(next);
    if (next && serverMedia.length === 0) {
      await loadServerMediaList();
    }
  };

  useEffect(() => {
    if (serverPickerOpen && !serverFolderFilter && serverFolders.includes('events')) {
      setServerFolderFilter('events');
    }
  }, [serverPickerOpen, serverFolders, serverFolderFilter]);

  const filteredServerMedia = useMemo(() => {
    const q = serverSearch.trim().toLowerCase();
    return serverMedia.filter((item) => {
      if (serverFolderFilter === 'root' && item.folder) return false;
      if (serverFolderFilter && serverFolderFilter !== 'root' && item.folder !== serverFolderFilter) {
        return false;
      }
      if (q && !String(item.name || item.url || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [serverMedia, serverFolderFilter, serverSearch]);

  const handleAddPath = () => {
    const clean = urlInput.trim();
    if (!clean) return;
    setQueuedUrls((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    setUrlInput('');
  };

  const handleUploadFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingFiles(true);
    setFormError('');
    try {
      const uploadedUrls = await Promise.all(files.map((file) => storeService.uploadImage(file)));
      setQueuedUrls((prev) => {
        const merged = [...prev];
        uploadedUrls.forEach((url) => {
          const clean = String(url || '').trim();
          if (clean && !merged.includes(clean)) merged.push(clean);
        });
        return merged;
      });
    } catch (err) {
      setFormError(err?.message || 'File upload failed. Please try a smaller file.');
    } finally {
      e.target.value = '';
      setUploadingFiles(false);
    }
  };

  const handlePickServerMedia = (item) => {
    setQueuedUrls((prev) =>
      prev.includes(item.url) ? prev.filter((u) => u !== item.url) : [...prev, item.url]
    );
  };

  const handleSelectAllFilteredServerMedia = () => {
    const visibleUrls = filteredServerMedia.slice(0, 60).map((item) => item.url);
    if (!visibleUrls.length) return;
    setQueuedUrls((prev) => {
      const merged = [...prev];
      visibleUrls.forEach((url) => {
        if (!merged.includes(url)) merged.push(url);
      });
      return merged;
    });
  };

  const handleRemoveQueuedUrl = (idx) => {
    setQueuedUrls((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveGallery = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!targetEventId) {
      setFormError('Please create an event in Events first, then select it here.');
      return;
    }
    if (!queuedUrls.length) {
      setFormError('Please upload or select at least one image or video.');
      return;
    }
    setSaving(true);
    try {
      const items = queuedUrls.map((url) => ({
        media_type: isVideoMediaUrl(url) ? 'video' : 'image',
        media_url: url,
      }));
      await storeService.addEventMedia(targetEventId, items);
      setModalOpen(false);
      setQueuedUrls([]);
      setNotice({ type: 'success', text: `Added ${items.length} media item(s) to gallery.` });
      await loadEvents();
    } catch (err) {
      setFormError(err?.message || 'Could not save gallery media.');
    } finally {
      setSaving(false);
    }
  };

  const displayedItems = useMemo(() => {
    const items = [];
    for (const ev of events) {
      if (selectedEventId && String(ev.event_id) !== String(selectedEventId)) continue;
      const mediaList = Array.isArray(ev.media) ? ev.media : [];
      for (const m of mediaList) {
        if (mediaTypeFilter !== 'all' && m.media_type !== mediaTypeFilter) continue;
        items.push({
          ...m,
          event_id: ev.event_id,
          event_title: ev.title,
          venue_name: ev.venue?.name || '',
        });
      }
    }
    return items;
  }, [events, selectedEventId, mediaTypeFilter]);

  const activeEventMedia = useMemo(() => {
    if (!selectedEventId) return [];
    const ev = events.find((item) => String(item.event_id) === String(selectedEventId));
    return Array.isArray(ev?.media) ? ev.media : [];
  }, [events, selectedEventId]);

  const handleMove = async (mediaId, direction) => {
    if (!selectedEventId) return;
    const list = [...activeEventMedia];
    const index = list.findIndex((m) => m.media_id === mediaId);
    const targetIdx = index + direction;
    if (index < 0 || targetIdx < 0 || targetIdx >= list.length) return;
    const [moved] = list.splice(index, 1);
    list.splice(targetIdx, 0, moved);
    try {
      await storeService.reorderEventMedia(
        selectedEventId,
        list.map((m) => m.media_id)
      );
      await loadEvents();
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Could not reorder media.' });
    }
  };

  const handleDelete = async (mediaId) => {
    if (!window.confirm('Remove this photo/video from the gallery?')) return;
    try {
      await storeService.deleteEventMedia(mediaId);
      setNotice({ type: 'success', text: 'Media removed from gallery.' });
      await loadEvents();
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Could not delete media.' });
    }
  };

  return (
    <div className="admin-events">
      {notice.text && (
        <div className={`admin-events__notice admin-events__notice--${notice.type || 'info'}`}>
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice({ type: '', text: '' })} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}

      {/* Filter & Upload Toolbar */}
      <div className="admin-events__toolbar" style={{ justifyContent: 'flex-end' }}>
        <div className="admin-events__actions">
          <div className="admin-gallery__filter-select">
            <select
              aria-label="Filter gallery by event"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
            >
              <option value="">All Events</option>
              {events.map((ev) => (
                <option key={ev.event_id} value={String(ev.event_id)}>
                  {ev.title} ({Array.isArray(ev.media) ? ev.media.length : 0})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="admin-events__btn admin-events__btn--primary"
            onClick={openModal}
          >
            + Upload Photos / Videos
          </button>
        </div>
      </div>

      {loading ? (
        <div className="admin-events__empty">Loading gallery media...</div>
      ) : displayedItems.length === 0 ? (
        <div className="admin-events__empty">
          No photos or videos uploaded yet. Click <strong>+ Upload Photos / Videos</strong> (or the <strong>+</strong> icon above) to upload or select files from server.
        </div>
      ) : (
        <div className="admin-events__table-wrap">
          <table className="admin-events__table">
            <thead>
              <tr>
                <th>{selectedEventId ? 'Order' : '#'}</th>
                <th>Preview</th>
                <th>Type</th>
                <th>Event</th>
                <th>File</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {displayedItems.map((item, idx) => {
                const eventPos = selectedEventId
                  ? activeEventMedia.findIndex((m) => m.media_id === item.media_id)
                  : -1;
                const fileName = String(item.media_url || '').split('/').pop() || item.media_url;
                return (
                  <tr key={item.media_id}>
                    <td>
                      {selectedEventId ? (
                        <div className="admin-events__gallery-btns">
                          <button
                            type="button"
                            disabled={eventPos <= 0}
                            onClick={() => handleMove(item.media_id, -1)}
                            title="Move earlier"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            disabled={eventPos < 0 || eventPos >= activeEventMedia.length - 1}
                            onClick={() => handleMove(item.media_id, 1)}
                            title="Move later"
                          >
                            ↓
                          </button>
                        </div>
                      ) : (
                        idx + 1
                      )}
                    </td>
                    <td>
                      {item.media_type === 'video' ? (
                        <video
                          src={resolveMediaUrl(item.media_url)}
                          className="admin-events__thumb"
                          muted
                          preload="metadata"
                        />
                      ) : (
                        <img
                          src={resolveMediaUrl(item.media_url)}
                          alt={item.caption || item.event_title}
                          className="admin-events__thumb"
                        />
                      )}
                    </td>
                    <td>
                      <span className="admin-events__media-type">
                        {item.media_type === 'video' ? 'VIDEO' : 'PHOTO'}
                      </span>
                    </td>
                    <td>
                      <strong>{item.event_title}</strong>
                      {item.venue_name && <div className="admin-events__sub">{item.venue_name}</div>}
                    </td>
                    <td>
                      <div className="admin-events__sub" title={item.media_url}>
                        {fileName}
                      </div>
                    </td>
                    <td>
                      <div className="admin-events__row-actions">
                        <button
                          type="button"
                          className="is-danger"
                          onClick={() => handleDelete(item.media_id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* PRODUCT-STYLE MEDIA UPLOAD & SERVER PICKER MODAL */}
      <AdminModal
        open={modalOpen}
        title="Add Gallery Images & Videos"
        wide
        onClose={() => !saving && setModalOpen(false)}
      >
        <form className="admin-crud-form is-in-modal" onSubmit={handleSaveGallery}>
          {formError && (
            <p className="auth-error-msg admin-error-box" role="alert">
              {formError}
            </p>
          )}
          <div className="admin-form-grid">
            <div className="auth-field admin-field-full">
              <label htmlFor="gallery-target-event">Event *</label>
              {events.length === 0 ? (
                <p className="admin-events__sub">
                  No events created yet. Please create an event in the <strong>Events</strong> tab first.
                </p>
              ) : (
                <select
                  id="gallery-target-event"
                  className="admin-select-input"
                  value={targetEventId}
                  onChange={(e) => setTargetEventId(e.target.value)}
                  required
                >
                  {events.map((ev) => (
                    <option key={ev.event_id} value={String(ev.event_id)}>
                      {ev.title}{ev.venue?.name ? ` (${ev.venue.name})` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="auth-field admin-field-full">
              <label htmlFor="gallery-url-input">Upload Images / Videos or Select from Server</label>
              <div className="admin-upload-row">
                <input
                  id="gallery-url-input"
                  type="text"
                  placeholder="Paste image/video URL or path"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddPath();
                    }
                  }}
                />
                <button
                  type="button"
                  className="admin-upload-btn admin-upload-btn-secondary"
                  onClick={handleAddPath}
                >
                  Add Path
                </button>
                <label className="admin-upload-btn" htmlFor="gallery-multi-upload">
                  {uploadingFiles ? 'Uploading...' : 'Upload Files'}
                  <input
                    id="gallery-multi-upload"
                    type="file"
                    accept="image/*,video/mp4,video/webm,video/quicktime"
                    multiple
                    hidden
                    onChange={handleUploadFiles}
                    disabled={uploadingFiles}
                  />
                </label>
                <button
                  type="button"
                  className="admin-upload-btn admin-upload-btn-secondary"
                  onClick={toggleServerPicker}
                >
                  {serverPickerOpen ? 'Close Server Uploads' : 'Select from Server'}
                </button>
              </div>

              {serverPickerOpen && (
                <div className="admin-server-picker" aria-label="Server uploads media picker">
                  <div className="admin-server-picker-toolbar">
                    <strong>Select Images / Videos from Server (/uploads)</strong>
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
                        onClick={handleSelectAllFilteredServerMedia}
                        disabled={loadingServerMedia || filteredServerMedia.length === 0}
                      >
                        Select All ({Math.min(filteredServerMedia.length, 60)})
                      </button>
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
                      No matching media files found in /uploads. Upload files using Upload Files above.
                    </p>
                  ) : (
                    <div className="admin-server-picker-grid">
                      {filteredServerMedia.slice(0, 60).map((item) => {
                        const isSelected = queuedUrls.includes(item.url);
                        const isVid = item.is_video || isVideoMediaUrl(item.url);
                        return (
                          <button
                            key={item.url}
                            type="button"
                            className={`admin-server-picker-card${isSelected ? ' is-selected' : ''}`}
                            onClick={() => handlePickServerMedia(item)}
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

              {queuedUrls.length > 0 && (
                <div className="admin-image-preview-grid" aria-label="Selected gallery media preview">
                  {queuedUrls.map((url, idx) => {
                    const isVid = isVideoMediaUrl(url);
                    return (
                      <div key={`${url}-${idx}`} className="admin-image-preview-item">
                        {isVid ? (
                          <video
                            src={resolveMediaUrl(url)}
                            className="admin-image-preview-thumb"
                            muted
                            preload="metadata"
                          />
                        ) : (
                          <img
                            src={resolveMediaUrl(url)}
                            alt={`Gallery upload ${idx + 1}`}
                            className="admin-image-preview-thumb"
                          />
                        )}
                        <span className="admin-image-primary-badge">{isVid ? 'Video' : 'Photo'}</span>
                        <button
                          type="button"
                          className="admin-image-remove-btn"
                          aria-label={`Remove media ${idx + 1}`}
                          onClick={() => handleRemoveQueuedUrl(idx)}
                          disabled={saving}
                        >
                          &times;
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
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
              disabled={saving || uploadingFiles || !targetEventId || queuedUrls.length === 0}
            >
              {saving
                ? 'Saving...'
                : `Upload & Save ${queuedUrls.length || ''} File${queuedUrls.length === 1 ? '' : 's'}`}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
