import React, { useCallback, useEffect, useState } from 'react';
import { storeService } from '../../services/storeService';
import { resolveMediaUrl } from '../../services/apiClient';

const EMPTY_VENUE_FORM = {
  name: '',
  city: '',
  address: '',
  description: '',
};

const EMPTY_EVENT_FORM = {
  title: '',
  venue_mode: 'existing', // 'existing' | 'new'
  venue_id: '',
  new_venue_name: '',
  new_venue_city: '',
  new_venue_address: '',
  event_date: '',
  description: '',
  cover_image_url: '',
  is_published: true,
  display_order: 0,
};

function formatShortDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function isVideoFile(file) {
  const type = String(file?.type || '').toLowerCase();
  if (type.startsWith('video/')) return true;
  return /\.(mp4|webm|mov|m4v)$/i.test(file?.name || '');
}

export default function AdminEvents({ createTrigger = 0 }) {
  const [activeTab, setActiveTab] = useState('events'); // 'events' | 'venues'
  const [venues, setVenues] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [eventFormError, setEventFormError] = useState('');

  // Event modal state
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState(null);
  const [eventForm, setEventForm] = useState(EMPTY_EVENT_FORM);
  const [savingEvent, setSavingEvent] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  // Venue modal state
  const [venueModalOpen, setVenueModalOpen] = useState(false);
  const [editingVenueId, setEditingVenueId] = useState(null);
  const [venueForm, setVenueForm] = useState(EMPTY_VENUE_FORM);
  const [savingVenue, setSavingVenue] = useState(false);

  // Safe venue delete / reassign modal state
  const [deleteVenueTarget, setDeleteVenueTarget] = useState(null);
  const [reassignVenueId, setReassignVenueId] = useState('');

  // Cover server picker state
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const [serverMedia, setServerMedia] = useState([]);
  const [serverFolders, setServerFolders] = useState([]);
  const [serverFolderFilter, setServerFolderFilter] = useState('');
  const [loadingServerMedia, setLoadingServerMedia] = useState(false);

  // Gallery modal state
  const [galleryEvent, setGalleryEvent] = useState(null);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [mediaCaption, setMediaCaption] = useState('');

  const showNotice = (type, text) => {
    setNotice({ type, text });
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [venueRows, eventRows] = await Promise.all([
        storeService.fetchAdminVenues(),
        storeService.fetchAdminEvents(),
      ]);
      setVenues(venueRows);
      setEvents(eventRows);
      setGalleryEvent((prev) => {
        if (!prev) return null;
        return eventRows.find((ev) => ev.event_id === prev.event_id) || null;
      });
    } catch (err) {
      showNotice('error', err?.message || 'Failed to load events and venues.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Respond to AdminLayout header '+' button
  useEffect(() => {
    if (!createTrigger) return;
    if (activeTab === 'venues') {
      openCreateVenue();
    } else {
      openCreateEvent();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createTrigger]);

  // ---------------------------------------------------------------------------
  // VENUE HANDLERS
  // ---------------------------------------------------------------------------
  function openCreateVenue() {
    setEditingVenueId(null);
    setVenueForm(EMPTY_VENUE_FORM);
    setVenueModalOpen(true);
  }

  function openEditVenue(v) {
    setEditingVenueId(v.venue_id);
    setVenueForm({
      name: v.name || '',
      city: v.city || '',
      address: v.address || '',
      description: v.description || '',
    });
    setVenueModalOpen(true);
  }

  async function handleSaveVenue(e) {
    e.preventDefault();
    if (!venueForm.name.trim()) {
      showNotice('error', 'Venue name is required.');
      return;
    }
    setSavingVenue(true);
    try {
      if (editingVenueId) {
        await storeService.updateAdminVenue(editingVenueId, venueForm);
        showNotice('success', 'Venue updated successfully.');
      } else {
        await storeService.createAdminVenue(venueForm);
        showNotice('success', 'Venue created successfully.');
      }
      setVenueModalOpen(false);
      await loadData();
    } catch (err) {
      showNotice('error', err?.message || 'Could not save venue.');
    } finally {
      setSavingVenue(false);
    }
  }

  async function handleDeleteVenue(v) {
    if (Number(v.event_count || 0) > 0) {
      const otherVenues = venues.filter((item) => item.venue_id !== v.venue_id);
      setDeleteVenueTarget(v);
      setReassignVenueId(otherVenues[0] ? String(otherVenues[0].venue_id) : '');
      return;
    }
    if (!window.confirm(`Delete venue "${v.name}"?`)) return;
    try {
      await storeService.deleteAdminVenue(v.venue_id);
      showNotice('success', 'Venue deleted.');
      await loadData();
    } catch (err) {
      showNotice('error', err?.message || 'Could not delete venue.');
    }
  }

  async function handleConfirmReassignDelete(e) {
    e.preventDefault();
    if (!deleteVenueTarget) return;
    if (!reassignVenueId) {
      showNotice('error', 'Please select a venue to reassign existing events to.');
      return;
    }
    try {
      await storeService.deleteAdminVenue(deleteVenueTarget.venue_id, reassignVenueId);
      showNotice('success', 'Events reassigned and venue deleted.');
      setDeleteVenueTarget(null);
      await loadData();
    } catch (err) {
      showNotice('error', err?.message || 'Could not reassign and delete venue.');
    }
  }

  // ---------------------------------------------------------------------------
  // EVENT HANDLERS
  // ---------------------------------------------------------------------------
  function openCreateEvent() {
    setEditingEventId(null);
    setEventForm({
      ...EMPTY_EVENT_FORM,
      venue_mode: venues.length > 0 ? 'existing' : 'new',
      venue_id: venues[0] ? String(venues[0].venue_id) : '',
    });
    setEventModalOpen(true);
  }

  function openEditEvent(ev) {
    setEditingEventId(ev.event_id);
    setEventForm({
      title: ev.title || '',
      venue_mode: 'existing',
      venue_id: ev.venue_id ? String(ev.venue_id) : '',
      new_venue_name: '',
      new_venue_city: '',
      new_venue_address: '',
      event_date: ev.event_date ? String(ev.event_date).slice(0, 10) : '',
      description: ev.description || '',
      cover_image_url: ev.cover_image_url || '',
      is_published: Boolean(ev.is_published),
      display_order: Number(ev.display_order || 0),
    });
    setEventModalOpen(true);
  }

  async function handleCoverUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setEventFormError('');
    try {
      const url = await storeService.uploadImage(file);
      setEventForm((prev) => ({ ...prev, cover_image_url: url }));
      showNotice('success', 'Cover image uploaded.');
    } catch (err) {
      setEventFormError(err?.message || 'Cover image upload failed. Please try a smaller file.');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  }

  async function openCoverServerPicker() {
    const next = !coverPickerOpen;
    setCoverPickerOpen(next);
    if (next && serverMedia.length === 0) {
      setLoadingServerMedia(true);
      try {
        const { files, folders } = await storeService.listUploadedMedia();
        setServerMedia(files || []);
        setServerFolders(folders || []);
        if ((folders || []).includes('events')) {
          setServerFolderFilter('events');
        }
      } catch (err) {
        showNotice('error', err?.message || 'Failed to load server uploads.');
      } finally {
        setLoadingServerMedia(false);
      }
    }
  }

  async function handleSaveEvent(e) {
    e.preventDefault();
    if (!eventForm.title.trim()) {
      showNotice('error', 'Event title is required.');
      return;
    }

    const payload = {
      title: eventForm.title.trim(),
      event_date: eventForm.event_date || null,
      description: eventForm.description.trim() || null,
      cover_image_url: eventForm.cover_image_url.trim() || null,
      is_published: Boolean(eventForm.is_published),
      display_order: Number(eventForm.display_order) || 0,
    };

    if (eventForm.venue_mode === 'new') {
      if (!eventForm.new_venue_name.trim()) {
        showNotice('error', 'New venue name is required.');
        return;
      }
      payload.new_venue = {
        name: eventForm.new_venue_name.trim(),
        city: eventForm.new_venue_city.trim() || null,
        address: eventForm.new_venue_address.trim() || null,
      };
    } else {
      if (!eventForm.venue_id) {
        showNotice('error', 'Please select a venue or create a new one.');
        return;
      }
      payload.venue_id = Number(eventForm.venue_id);
    }

    setSavingEvent(true);
    try {
      if (editingEventId) {
        await storeService.updateAdminEvent(editingEventId, payload);
        showNotice('success', 'Event updated successfully.');
      } else {
        await storeService.createAdminEvent(payload);
        showNotice('success', 'Event created successfully.');
      }
      setEventModalOpen(false);
      await loadData();
    } catch (err) {
      showNotice('error', err?.message || 'Could not save event.');
    } finally {
      setSavingEvent(false);
    }
  }

  async function handleTogglePublish(ev) {
    try {
      await storeService.toggleEventPublish(ev.event_id, !ev.is_published);
      showNotice('success', !ev.is_published ? 'Event published.' : 'Event moved to draft.');
      await loadData();
    } catch (err) {
      showNotice('error', err?.message || 'Could not update publish status.');
    }
  }

  async function handleDeleteEvent(ev) {
    if (!window.confirm(`Delete event "${ev.title}" and all its gallery media?`)) return;
    try {
      await storeService.deleteAdminEvent(ev.event_id);
      showNotice('success', 'Event deleted.');
      await loadData();
    } catch (err) {
      showNotice('error', err?.message || 'Could not delete event.');
    }
  }

  // ---------------------------------------------------------------------------
  // GALLERY MEDIA HANDLERS
  // ---------------------------------------------------------------------------
  async function handleUploadGalleryFiles(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length || !galleryEvent) return;

    setUploadingGallery(true);
    try {
      const uploadedItems = [];
      for (const file of files) {
        const url = await storeService.uploadImage(file);
        uploadedItems.push({
          media_type: isVideoFile(file) ? 'video' : 'image',
          media_url: url,
          caption: mediaCaption.trim() || null,
        });
      }
      await storeService.addEventMedia(galleryEvent.event_id, uploadedItems);
      setMediaCaption('');
      showNotice('success', `${uploadedItems.length} media item(s) added to gallery.`);
      await loadData();
    } catch (err) {
      showNotice('error', err?.message || 'Failed to upload gallery media.');
    } finally {
      setUploadingGallery(false);
      e.target.value = '';
    }
  }

  async function handleMoveMedia(index, direction) {
    if (!galleryEvent?.media) return;
    const list = [...galleryEvent.media];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const [moved] = list.splice(index, 1);
    list.splice(targetIdx, 0, moved);
    const orderedIds = list.map((m) => m.media_id);

    try {
      await storeService.reorderEventMedia(galleryEvent.event_id, orderedIds);
      await loadData();
    } catch (err) {
      showNotice('error', err?.message || 'Could not reorder media.');
    }
  }

  async function handleDeleteMedia(mediaId) {
    if (!window.confirm('Remove this item from the event gallery?')) return;
    try {
      await storeService.deleteEventMedia(mediaId);
      showNotice('success', 'Media item removed.');
      await loadData();
    } catch (err) {
      showNotice('error', err?.message || 'Could not delete media item.');
    }
  }

  return (
    <div className="admin-events">
      <div className="admin-events__toolbar">
        <div className="admin-events__tabs">
          <button
            type="button"
            className={`admin-events__tab ${activeTab === 'events' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('events')}
          >
            Events ({events.length})
          </button>
          <button
            type="button"
            className={`admin-events__tab ${activeTab === 'venues' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('venues')}
          >
            Venues ({venues.length})
          </button>
        </div>

        <div className="admin-events__actions">
          <button type="button" className="admin-events__btn admin-events__btn--secondary" onClick={openCreateVenue}>
            + Add Venue
          </button>
          <button type="button" className="admin-events__btn admin-events__btn--primary" onClick={openCreateEvent}>
            + Add Event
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
        <div className="admin-events__empty">Loading events and venues...</div>
      ) : activeTab === 'events' ? (
        events.length === 0 ? (
          <div className="admin-events__empty">
            No events created yet. Click <strong>+ Add Event</strong> to create your first event and upload photos or videos.
          </div>
        ) : (
          <div className="admin-events__table-wrap">
            <table className="admin-events__table">
              <thead>
                <tr>
                  <th>Cover</th>
                  <th>Event</th>
                  <th>Venue</th>
                  <th>Date</th>
                  <th>Gallery</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => {
                  const mediaCount = Array.isArray(ev.media) ? ev.media.length : 0;
                  return (
                    <tr key={ev.event_id}>
                      <td>
                        {ev.cover_image_url ? (
                          <img
                            src={resolveMediaUrl(ev.cover_image_url)}
                            alt={ev.title}
                            className="admin-events__thumb"
                          />
                        ) : (
                          <div className="admin-events__thumb admin-events__thumb--empty">No Cover</div>
                        )}
                      </td>
                      <td>
                        <strong>{ev.title}</strong>
                        <div className="admin-events__sub">/events/{ev.slug}</div>
                      </td>
                      <td>
                        {ev.venue ? (
                          <>
                            <span>{ev.venue.name}</span>
                            {ev.venue.city && <div className="admin-events__sub">{ev.venue.city}</div>}
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>{formatShortDate(ev.event_date)}</td>
                      <td>
                        <button
                          type="button"
                          className="admin-events__link-btn"
                          onClick={() => setGalleryEvent(ev)}
                        >
                          Manage Media ({mediaCount})
                        </button>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`admin-events__status ${ev.is_published ? 'is-published' : 'is-draft'}`}
                          onClick={() => handleTogglePublish(ev)}
                        >
                          {ev.is_published ? 'Published' : 'Draft'}
                        </button>
                      </td>
                      <td>
                        <div className="admin-events__row-actions">
                          <button type="button" onClick={() => openEditEvent(ev)}>Edit</button>
                          <button type="button" onClick={() => setGalleryEvent(ev)}>Gallery</button>
                          <button type="button" className="is-danger" onClick={() => handleDeleteEvent(ev)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : venues.length === 0 ? (
        <div className="admin-events__empty">
          No venues added yet. Click <strong>+ Add Venue</strong> to add your first venue.
        </div>
      ) : (
        <div className="admin-events__table-wrap">
          <table className="admin-events__table">
            <thead>
              <tr>
                <th>Venue Name</th>
                <th>City</th>
                <th>Address</th>
                <th>Events</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {venues.map((v) => (
                <tr key={v.venue_id}>
                  <td><strong>{v.name}</strong></td>
                  <td>{v.city || '—'}</td>
                  <td>{v.address || '—'}</td>
                  <td>{v.event_count ?? 0}</td>
                  <td>
                    <div className="admin-events__row-actions">
                      <button type="button" onClick={() => openEditVenue(v)}>Edit</button>
                      <button type="button" className="is-danger" onClick={() => handleDeleteVenue(v)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* VENUE MODAL */}
      {venueModalOpen && (
        <div className="admin-events__modal-backdrop" onClick={() => setVenueModalOpen(false)}>
          <div className="admin-events__modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-events__modal-head">
              <h3>{editingVenueId ? 'Edit Venue' : 'Add New Venue'}</h3>
              <button type="button" onClick={() => setVenueModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSaveVenue} className="admin-events__form">
              <label>
                Venue Name *
                <input
                  type="text"
                  required
                  value={venueForm.name}
                  onChange={(e) => setVenueForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Enter venue name"
                />
              </label>
              <label>
                City
                <input
                  type="text"
                  value={venueForm.city}
                  onChange={(e) => setVenueForm((p) => ({ ...p, city: e.target.value }))}
                  placeholder="Enter city"
                />
              </label>
              <label>
                Address
                <input
                  type="text"
                  value={venueForm.address}
                  onChange={(e) => setVenueForm((p) => ({ ...p, address: e.target.value }))}
                  placeholder="Full venue address"
                />
              </label>
              <label>
                Description
                <textarea
                  rows={3}
                  value={venueForm.description}
                  onChange={(e) => setVenueForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Optional venue notes"
                />
              </label>
              <div className="admin-events__modal-foot">
                <button type="button" onClick={() => setVenueModalOpen(false)}>Cancel</button>
                <button type="submit" className="admin-events__btn--primary" disabled={savingVenue}>
                  {savingVenue ? 'Saving...' : editingVenueId ? 'Update Venue' : 'Create Venue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EVENT MODAL */}
      {eventModalOpen && (
        <div className="admin-events__modal-backdrop" onClick={() => setEventModalOpen(false)}>
          <div className="admin-events__modal admin-events__modal--wide" onClick={(e) => e.stopPropagation()}>
            <div className="admin-events__modal-head">
              <h3>{editingEventId ? 'Edit Event' : 'Add New Event'}</h3>
              <button type="button" onClick={() => setEventModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSaveEvent} className="admin-events__form">
              {eventFormError && (
                <p className="auth-error-msg admin-error-box" role="alert">
                  {eventFormError}
                </p>
              )}
              <label>
                Event Name *
                <input
                  type="text"
                  required
                  value={eventForm.title}
                  onChange={(e) => setEventForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Enter event title"
                />
              </label>

              <div className="admin-events__venue-switch">
                <span>Venue *</span>
                <div className="admin-events__radio-row">
                  <label className="admin-events__inline-check">
                    <input
                      type="radio"
                      name="venue_mode"
                      checked={eventForm.venue_mode === 'existing'}
                      onChange={() => setEventForm((p) => ({ ...p, venue_mode: 'existing' }))}
                    />
                    Select existing venue
                  </label>
                  <label className="admin-events__inline-check">
                    <input
                      type="radio"
                      name="venue_mode"
                      checked={eventForm.venue_mode === 'new'}
                      onChange={() => setEventForm((p) => ({ ...p, venue_mode: 'new' }))}
                    />
                    Create new venue
                  </label>
                </div>
              </div>

              {eventForm.venue_mode === 'existing' ? (
                <label>
                  Choose Venue
                  <select
                    value={eventForm.venue_id}
                    onChange={(e) => setEventForm((p) => ({ ...p, venue_id: e.target.value }))}
                  >
                    <option value="">-- Select a venue --</option>
                    {venues.map((v) => (
                      <option key={v.venue_id} value={String(v.venue_id)}>
                        {v.name}{v.city ? ` (${v.city})` : ''}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <div className="admin-events__grid-2">
                  <label>
                    New Venue Name *
                    <input
                      type="text"
                      value={eventForm.new_venue_name}
                      onChange={(e) => setEventForm((p) => ({ ...p, new_venue_name: e.target.value }))}
                      placeholder="Venue name"
                    />
                  </label>
                  <label>
                    City
                    <input
                      type="text"
                      value={eventForm.new_venue_city}
                      onChange={(e) => setEventForm((p) => ({ ...p, new_venue_city: e.target.value }))}
                      placeholder="City"
                    />
                  </label>
                  <label className="admin-events__span-2">
                    Venue Address
                    <input
                      type="text"
                      value={eventForm.new_venue_address}
                      onChange={(e) => setEventForm((p) => ({ ...p, new_venue_address: e.target.value }))}
                      placeholder="Address"
                    />
                  </label>
                </div>
              )}

              <div className="admin-events__grid-2">
                <label>
                  Event Date
                  <input
                    type="date"
                    value={eventForm.event_date}
                    onChange={(e) => setEventForm((p) => ({ ...p, event_date: e.target.value }))}
                  />
                </label>
                <label>
                  Display Order
                  <input
                    type="number"
                    value={eventForm.display_order}
                    onChange={(e) => setEventForm((p) => ({ ...p, display_order: e.target.value }))}
                  />
                </label>
              </div>

              <label>
                Description
                <textarea
                  rows={3}
                  value={eventForm.description}
                  onChange={(e) => setEventForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe the event, highlights, and collections showcased"
                />
              </label>

              <div className="admin-events__cover-row">
                <label>
                  Cover Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    disabled={uploadingCover}
                  />
                </label>
                <button
                  type="button"
                  className="admin-upload-btn admin-upload-btn-secondary"
                  onClick={openCoverServerPicker}
                >
                  {coverPickerOpen ? 'Close Server Uploads' : 'Select from Server'}
                </button>
                {uploadingCover && <span className="admin-events__sub">Uploading cover...</span>}
                {eventForm.cover_image_url && (
                  <img
                    src={resolveMediaUrl(eventForm.cover_image_url)}
                    alt="Cover preview"
                    className="admin-events__cover-preview"
                  />
                )}
              </div>

              {coverPickerOpen && (
                <div className="admin-server-picker" aria-label="Server uploads cover picker">
                  <div className="admin-server-picker-toolbar">
                    <strong>Choose Cover Image from Server (/uploads)</strong>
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
                            className={`admin-server-picker-card${eventForm.cover_image_url === item.url ? ' is-selected' : ''}`}
                            onClick={() => {
                              setEventForm((p) => ({ ...p, cover_image_url: item.url }));
                              setCoverPickerOpen(false);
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

              <label className="admin-events__inline-check">
                <input
                  type="checkbox"
                  checked={eventForm.is_published}
                  onChange={(e) => setEventForm((p) => ({ ...p, is_published: e.target.checked }))}
                />
                Publish on storefront immediately
              </label>

              <div className="admin-events__modal-foot">
                <button type="button" onClick={() => setEventModalOpen(false)}>Cancel</button>
                <button type="submit" className="admin-events__btn--primary" disabled={savingEvent}>
                  {savingEvent ? 'Saving...' : editingEventId ? 'Update Event' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REASSIGN & DELETE VENUE MODAL */}
      {deleteVenueTarget && (
        <div className="admin-events__modal-backdrop" onClick={() => setDeleteVenueTarget(null)}>
          <div className="admin-events__modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-events__modal-head">
              <h3>Reassign Events Before Deleting Venue</h3>
              <button type="button" onClick={() => setDeleteVenueTarget(null)}>×</button>
            </div>
            <form onSubmit={handleConfirmReassignDelete} className="admin-events__form">
              <p>
                <strong>{deleteVenueTarget.name}</strong> has {deleteVenueTarget.event_count} associated event(s).
                Select another venue to move them to before deleting:
              </p>
              <label>
                Reassign Events To
                <select value={reassignVenueId} onChange={(e) => setReassignVenueId(e.target.value)} required>
                  <option value="">-- Select target venue --</option>
                  {venues
                    .filter((item) => item.venue_id !== deleteVenueTarget.venue_id)
                    .map((item) => (
                      <option key={item.venue_id} value={String(item.venue_id)}>
                        {item.name}{item.city ? ` (${item.city})` : ''}
                      </option>
                    ))}
                </select>
              </label>
              <div className="admin-events__modal-foot">
                <button type="button" onClick={() => setDeleteVenueTarget(null)}>Cancel</button>
                <button type="submit" className="admin-events__btn--danger" disabled={!reassignVenueId}>
                  Reassign &amp; Delete Venue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GALLERY MANAGER MODAL */}
      {galleryEvent && (
        <div className="admin-events__modal-backdrop" onClick={() => setGalleryEvent(null)}>
          <div className="admin-events__modal admin-events__modal--wide" onClick={(e) => e.stopPropagation()}>
            <div className="admin-events__modal-head">
              <h3>Gallery: {galleryEvent.title}</h3>
              <button type="button" onClick={() => setGalleryEvent(null)}>×</button>
            </div>

            <div className="admin-events__gallery-upload">
              <input
                type="text"
                value={mediaCaption}
                onChange={(e) => setMediaCaption(e.target.value)}
                placeholder="Optional caption for uploaded photos/videos"
              />
              <label className="admin-events__upload-btn">
                {uploadingGallery ? 'Uploading...' : '+ Upload Photos / Videos'}
                <input
                  type="file"
                  accept="image/*,video/mp4,video/webm,video/quicktime"
                  multiple
                  onChange={handleUploadGalleryFiles}
                  disabled={uploadingGallery}
                  hidden
                />
              </label>
            </div>

            <div className="admin-events__gallery-list">
              {(!galleryEvent.media || galleryEvent.media.length === 0) ? (
                <div className="admin-events__empty">No photos or videos uploaded for this event yet.</div>
              ) : (
                galleryEvent.media.map((item, idx) => (
                  <div key={item.media_id} className="admin-events__gallery-item">
                    <div className="admin-events__gallery-preview">
                      {item.media_type === 'video' ? (
                        <video src={resolveMediaUrl(item.media_url)} controls preload="metadata" />
                      ) : (
                        <img src={resolveMediaUrl(item.media_url)} alt={item.caption || 'Event media'} />
                      )}
                    </div>
                    <div className="admin-events__gallery-meta">
                      <span className="admin-events__media-type">{item.media_type.toUpperCase()}</span>
                      {item.caption && <p>{item.caption}</p>}
                    </div>
                    <div className="admin-events__gallery-btns">
                      <button type="button" disabled={idx === 0} onClick={() => handleMoveMedia(idx, -1)}>↑</button>
                      <button
                        type="button"
                        disabled={idx === galleryEvent.media.length - 1}
                        onClick={() => handleMoveMedia(idx, 1)}
                      >
                        ↓
                      </button>
                      <button type="button" className="is-danger" onClick={() => handleDeleteMedia(item.media_id)}>
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
